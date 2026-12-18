"""Generate lumen-specific illustrative streamlines and cell seeds from KCL Torso 3.
Requires numpy, scipy, scikit-image and fast-simplification. Pass KCL_torso3.zip
as argv[1], or run from the directory with preprocessed pts.npy and elem.npy.
The three "const" lines replace the matching declarations in src/sim/flow3d.js.
The data use the same coordinates as scripts/ct.py. Valve rings are fitted
from principal axes of 19,16,17,18. The illustrative streamlines do not solve
the momentum equations. Routes stay near the medial axis of pooled regions.
Adapted from Shuang Qian & Martin Bishop, KCL Torso 3, CC BY 4.0,
https://doi.org/10.5281/zenodo.7253863.
"""
import numpy as np
from scipy import ndimage as ndi
from skimage.graph import route_through_array
import json, sys, zipfile, hashlib

if len(sys.argv)>1:
    source=sys.argv[1]
    with open(source,"rb") as f:
        assert hashlib.md5(f.read()).hexdigest()=="78c506518cfee3bd5e7d210ad9918ed3"
    with zipfile.ZipFile(source) as archive:
        def array(ext,n,kind):
            with archive.open("KCL_torso3/KCL_torso3."+ext) as f:
                f.readline()
                return np.fromstring(f.read().replace(b"Tt ",b""),sep=" ",dtype=kind).reshape(-1,n)
        p=array("pts",3,"f4")
        e=array("elem",5,"i4")
else:
    p=np.load("pts.npy")
    e=np.load("elem.npy")
p=p[:,[0,2,1]]*[.001,.001,-.001]-[25,1305,214]
rng=np.random.default_rng(433)
start=np.array([-80,-55,-100])
size=(150,155,160)
def mask(tags):
    vox=np.zeros(size,bool)
    cells=p[e[np.isin(e[:,4],tags),:4]]
    q=np.round(np.vstack((cells.reshape(-1,3),cells.mean(1)))-start).astype(int)
    q=q[((q>=0)&(q<size)).all(1)]
    vox[tuple(q.T)]=1
    return ndi.binary_closing(vox, iterations=3)

seeds=[]
for tag,n in zip([22,20,24,25],[160,180,270,240]):
    vox=mask([tag])
    tissue=p[e[e[:,4]==tag,:4]].mean(1)
    dist=ndi.distance_transform_edt(vox)
    tissue=tissue[dist[tuple(np.rint(tissue-start).astype(int).T)]>2.6]
    seeds.append(np.rint(tissue[rng.choice(len(tissue),n,False)]*2).astype(int).ravel().tolist())
paths=[]
for tags,pts in [
    ([9,15,22,19,24],[[-60,62,-48],[-55,15,-30],[-43,-10,-11],[-25,-18,-6],[5,-32,23],[23,-36,27]]),
    ([20,16,25],[[-33,12,-53],[-8,4,-47],[12,-2,-34],[30,-16,-7],[39,-21,12]]),
    ([24,17,11],[[24,-33,29],[3,-12,27],[3,33,8],[6,55,-10],[2,62,-46],[32,50,-81]]),
    ([25,18,14],[[38,-21,12],[22,4,-8],[1,17,-19],[-20,32,-10],[-25,76,-40],[11,72,-90],[-1,1,-79]])]:
    vox=mask(tags)
    dist=ndi.distance_transform_edt(vox)
    cost=(dist+.5)**-1.6
    key=np.array(pts)-start
    q=[]
    for a,b in zip(key,key[1:]):
        x,_=route_through_array(cost,a,b)
        q.extend(x[:-1])
    v=ndi.gaussian_filter1d(np.array(q,dtype=float),2,axis=0)
    idx=np.unique(np.r_[np.arange(0,len(v),6),len(v)-1])
    assert vox[tuple(np.rint(v).astype(int).T)].all(), tags
    paths.append(np.column_stack([v[idx]+start,dist[tuple(np.rint(v[idx]).astype(int).T)]]).round(1).tolist())
print('const seeds = '+json.dumps(seeds,separators=(',',':'))+';')
print('const streams = '+json.dumps(paths,separators=(',',':'))+';')
# Smoothed low-poly hull for the four blood reservoirs, inset in the myocardium.
from skimage.measure import marching_cubes
import fast_simplification as fs
pools=[]
for tag in [22,20,24,25]:
    vol=mask([tag])
    verts,tri,_,_=marching_cubes(ndi.gaussian_filter(vol.astype(np.float32),1.25),level=.58)
    vv,ff=fs.simplify(verts.astype(float),tri.astype('i4').copy(),target_count=1550)
    pools.append([np.rint((vv+start)*2).astype(int).ravel().tolist(),ff.ravel().tolist()])
print('const pools = '+json.dumps(pools,separators=(',',':'))+';')
