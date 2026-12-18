"""Rebuild KCL Torso 3 surfaces. Python 3, numpy, scipy, fast-simplification. Run from repository root with zip path."""
from pathlib import Path
import fast_simplification as fs
from scipy.spatial import cKDTree
import numpy as np, sys, zipfile, hashlib, json
out=Path('assets/sim')
archive=Path(sys.argv[1])
assert hashlib.md5(archive.read_bytes()).hexdigest()=='78c506518cfee3bd5e7d210ad9918ed3'
def load(ext,n,kind):
    with zipfile.ZipFile(archive).open('KCL_torso3/KCL_torso3.'+ext) as f:
        f.readline()
        return np.fromstring(f.read().replace(b'Tt ',b''),sep=' ',dtype=kind).reshape(-1,n)
p=load('pts',3,'f8')[:,[0,2,1]]*[.001,.001,-.001]-[25,1305,214]
e=load('elem',5,'i4')
def faces(t):
    f=t[:,[[1,2,3],[0,3,2],[0,1,3],[0,2,1]]].reshape(-1,3)
    a,b,c=np.sort(f,axis=1).T
    _,ii,n=np.unique((a.astype('u8')<<42)+(b.astype('u8')<<21)+c.astype('u8'),return_index=True,return_counts=True)
    ii=ii[n==1]
    a,b,c=p[f[ii]].transpose(1,0,2)
    flip=((np.cross(b-a,c-a)*(p[t[ii//4,ii%4]]-a)).sum(1)>0)
    f=f[ii];f[flip]=f[flip,::-1]
    return f
def mesh(f,h):
    ids,inv=np.unique(f,return_inverse=True)
    v=p[ids]
    g=inv.reshape(-1,3).astype('i4')
    xyz,g=fs.simplify(v,g,target_count=min(h,len(g)-1))
    print('nodes',len(v),len(xyz),'p95 nearest node',np.percentile(cKDTree(xyz).query(v)[0],95),flush=True)
    return xyz,g
parts={}
for tag,h in [(34,42000),(35,46000),(10,6000),(12,12000),(13,12000),(21,15500),(23,15000),(2,20000)]:
    f=faces(e[e[:,4]==tag,:4])
    print('tag',tag,'faces',len(f),flush=True)
    if tag==2:
        # Keep the outer boundary only.
        shared=np.zeros(len(p),bool)
        shared[e[e[:,4]!=2,:4].ravel()]=1
        f=f[~shared[f].all(1)]
        print("outer",len(f))
    v,g=mesh(f,h)
    parts[tag]=[len(v),len(g)]
    with open(out/f'{tag}.bin','wb') as file:
        v.astype('<f4').tofile(file);g.astype('<u4').tofile(file)
(out/'mesh.json').write_text(json.dumps(parts))
# Aggregate tetrahedra on a regular spatial grid, preserving relative volume.
src=[]
for t in [23,21,34,35]:
    x=p[e[e[:,4]==t,:4]]
    w=np.abs(np.linalg.det(x[:,1:]-x[:,:1]))
    q=x.mean(1)
    _,k=np.unique(np.floor(q/19),axis=0,return_inverse=True)
    b=np.bincount(k,weights=w)
    for i,(center,mass) in enumerate(zip(np.column_stack([np.bincount(k,w*c)/b for c in q.T]),b/b.sum())):
        if mass>.0005:src.append([t,*center.round(2),round(mass,6)])
(out/'sources.json').write_text(json.dumps(src))

# Approximate travel times on the original tissue graph. The origins and
# propagation constants are educational assumptions, not CT measurements.
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from itertools import combinations
fib=load('lon',3,'f4')[:,[0,2,1]]*[1,1,-1]
for tag in [23,21,34,35]:
    mask=e[:,4]==tag
    ids,inv=np.unique(e[mask,:4],return_inverse=True)
    t=inv.reshape(-1,4)
    v=p[ids]
    a,b=np.array(list(combinations(range(4),2))).T
    i,j=t[:,a],t[:,b]
    edge=v[i]-v[j]
    dist=np.linalg.norm(edge,axis=2)
    alignment=np.einsum('ijk,ik->ij',edge,fib[mask])/np.maximum(dist,1e-8)
    cost=dist/np.sqrt(1+1.6*alignment**2)
    # retain one cost per undirected edge
    lo,hi=np.minimum(i,j).ravel(),np.maximum(i,j).ravel()
    _,sel=np.unique(lo.astype('i8')*len(v)+hi,return_index=True)
    graph=coo_matrix((cost.ravel()[sel],(lo[sel],hi[sel])),shape=(len(v),len(v))).tocsr()
    tree=cKDTree(v)
    roots={23:[[-54,24,-3]],21:[[-29,30,-21]],34:[[4,0,9],[11,-17,24],[26,-34,32],[-15,-15,21]],35:[[7,0,0],[20,-10,8],[30,-28,10],[22,9,-14]]}
    baseline=tree.query(roots[tag])[1]
    seeds=[baseline]
    if tag in (34,35):
        other=35 if tag==34 else 34
        septum=np.flatnonzero(np.isin(ids,e[e[:,4]==other,:4]))
        seeds.append(septum)
    times=[]
    for seed in seeds:
        d=dijkstra(graph,directed=False,indices=seed,min_only=True)
        print('reach',tag,np.isfinite(d).mean(),flush=True)
        d=np.minimum(d/np.percentile(d[np.isfinite(d)],99.7),1)
        times.append(d)
    if len(times)==1:times.append(times[0])
    times=np.stack(times,axis=1)
    vv=np.fromfile(out/f'{tag}.bin','<f4',count=parts[tag][0]*3).reshape(-1,3)
    times[tree.query(vv)[1]].astype('<f4').tofile(out/f'{tag}.times')
    for s in src:
        if s[0]==tag:s.extend(times[tree.query(s[1:4])[1]].round(5).tolist())
(out/'sources.json').write_text(json.dumps(src))
