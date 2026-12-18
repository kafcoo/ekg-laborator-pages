import os
os.environ['OPENBLAS_NUM_THREADS']='1'
os.environ['VECLIB_MAXIMUM_THREADS']='1'
import json
import numpy as np
from scipy.optimize import differential_evolution
from pathlib import Path
import sys
src=json.loads(Path(sys.argv[1]).read_text())
p=np.array(src['electrodes'][:10])
pos=np.array([list(zip(*x))[0] for x in src['models']])
mom=np.array([list(zip(*x))[1] for x in src['models']])
time=np.array([list(zip(*x))[2] for x in src['models']])
obs=np.array([[l['observed'][20:126] for l in g['byLead']] for g in src['groups']])/1000
pa = np.array([[l['measuredAmp'] for l in g['byLead']] for g in src['groups']])/1000
d0=p[None,None,:,:]-pos[:,:,None,:]
def spatial(d,sq,radius=1500):
    return 16000*np.sum(d*mom[:,:,None,:]*sq,axis=-1)*(radius+np.sum(d*d*sq, axis=-1))**-1.5
f0=spatial(d0,1.0)
def smooth(t):
    t=np.clip(t,0,1)
    return t*t*(3-2*t)
a,b,c,_,*ch=range(10)
def evaluate(par):
    dx,dy,dz,sx,sy,sz,width,amp,x0,soft=par
    x,y,z=p.T
    envelope=smooth((z-65)/30)*smooth((110-abs(y))/80)*np.exp(-.5*((x-x0)/width)**2)
    d=d0+np.array([dx,dy,-dz])*envelope[None,None,:,None]
    coeff=(1-envelope)*f0+envelope*amp*spatial(d,np.array([sx,sy,sz]),soft)
    f=np.einsum('gde,gdt->get',coeff,time, optimize=True)
    ref=(f[:,a]+f[:,b]+f[:,c])/3
    lead=np.stack([f[:,b]-f[:,a],f[:,c]-f[:,a],f[:,c]-f[:,b],1.5*(f[:,a]-ref),1.5*(f[:,b]-ref),1.5*(f[:,c]-ref),*[f[:,k]-ref for k in ch]],axis=1)
    energy=np.sum((lead[:,:,6:]-lead[:,:,:-6])**2,axis=1)
    peak=np.argmax(energy[:,60:150],axis=1)+63
    center=np.array([round(sum(energy[g,j-3]*j for j in range(p-45,p+46))/sum(energy[g,j-3] for j in range(p-45,p+46))) for g,p in enumerate(peak)])
    sim=np.concatenate([np.stack([lead[g,:,p-50:p+56] for g,p in enumerate(anchor)]) for anchor in (peak,center)])
    sim0=sim-sim.mean(axis=2,keepdims=True)
    obs0=obs-obs.mean(axis=2,keepdims=True)
    r=(sim0*obs0).sum(axis=2)/(np.linalg.norm(sim0,axis=2)*np.linalg.norm(obs0,axis=2))
    simulated=np.ptp(sim,axis=2)
    errors=abs(simulated-pa)
    flags=np.array([0,1,2,3,4,5,6,7,8,9])
    return errors,r,simulated,peak,center
base=(0,0,0,1,1,1,70,1,10,1500)
err0,r0,amp0,p0,c0=evaluate(base)
def objective(par):
    err,r,amp,peak,cent=evaluate(par)
    sl=np.s_[:,6:9]
    shapes=(r-r0)[sl]
    shapes[:,1]*=1.4
    shapePenalty=np.maximum(-shapes-.04,0).mean()
    limb=np.maximum((r0-r)[:,:6]-.015,0).mean()
    weights=np.array([1,1.25,1,1,1.25,1])[:,None]
    lateral = err[:,9].mean()
    return np.mean(weights*err[sl])-0.7*np.mean(weights*shapes)+.5*shapePenalty+.9*limb+.8*lateral
for use in ('basic',):
    lim=[(-30,30),(-24,24),(0,56),(.65,1.8),(.65,1.8),(.6,1.8),(20,95),(.8,2),(-35,20),(950,1750)]
    if use=='basic':
        lim[3:6]=[(1,1)]*3
        lim[9:]=[(1500,1500)]
    res=differential_evolution(objective,lim,popsize=7,maxiter=70,seed=821,polish=False)
    par=tuple(round(float(x),1 if i not in (3,4,5,7) else 2) for i,x in enumerate(res.x))
    print(use,par,res.fun,flush=True)
    err,r,amp,peak,ctr=evaluate(par)
    for arr in (err[:,6:],r[:,6:]-r0[:,6:],amp[:,6:],peak-p0,ctr-c0):
        print(np.round(arr,3),flush=True)
