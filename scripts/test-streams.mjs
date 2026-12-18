// Test the actual drawn instance matrices and indexed leaf meshes without a GPU.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as T from "../src/sim/three.js";
import { createFlow } from "../src/sim/flow3d.js";
import { strain, valves, opening } from "../src/sim/mechanics.js";
import { defaults, preset } from "../src/sim/model.js";
import { run } from "../src/sim/engine.js";
import { runCoupled } from "../src/sim/coupled.js";
const src = JSON.parse(await readFile(new URL("../assets/sim/sources.json",import.meta.url)));
const scene = new T.Group(), draw = createFlow(scene, {}, new T.Plane());
const cells = scene.children.find(obj => obj.isInstancedMesh);
const gates = valves.map(([c,n,r,count],j) => ({
  center:new T.Vector3(...c), axis:new T.Vector3(...n).normalize(),
  r, count, hub:scene.children[j],
}));
const mat = new T.Matrix4(), pos = new T.Vector3(), delta = pos.clone();
const tri = new T.Triangle(), point = pos.clone(), nearest = pos.clone();
const options = {flow:true,motion:true,vessels:true,pulmonary:true};
let frames = 0, tested = 0;
const names = ["TV","MV","PV","AV"];
const touches = [0,0,0,0], crossings = [0,0,0,0];
const baseline = process.argv.includes("--baseline");
function checkFrame(f, i, o=options) {
  const val = k => f.data[k][i];
  const t = f.start + 2*i;
  draw(f,t,o,strain(val,o.motion));
  scene.updateMatrixWorld(true);
  frames++;
  assert(cells.count>0 && cells.count<=cells.instanceMatrix.count);
  for(const [j,g] of gates.entries()) {
    const {center,axis,r,hub,count} = g;
    const q=val(33+j), open=opening(q,j);
    assert.equal(hub.visible,true);
    const leaves=hub.children.slice(1);
    assert.equal(leaves.length,count);
    const geo=leaves[0].geometry, attr=geo.attributes.position, indices=geo.index.array;
    const tip=Math.hypot(attr.getX(114),attr.getY(114));
    assert(Math.abs(tip-r*0.83*open)<1e-5);
    assert.equal(tip>0,q>0);
    const inverse=leaves.map(leaf=>leaf.matrixWorld.clone().invert());
    for(let id=0;id<cells.count;id++){
      cells.getMatrixAt(id,mat);
      pos.setFromMatrixPosition(mat);
      const size=mat.getMaxScaleOnAxis();
      assert(Number.isFinite(pos.lengthSq()+size));
      if(pos.distanceToSquared(center)>(1.5*r+size)**2)continue;
      delta.copy(pos).sub(center);
      const z=delta.dot(axis);
      const rho=Math.sqrt(Math.max(0,delta.lengthSq()-z*z));
      if(z>r+size||z<-.26*r-size||rho>r+size+.6)continue;
      tested++;
      if(Math.abs(z)<1 && rho+size<r-.6) {
        crossings[j]++;
        if(!baseline)assert(q>0,"Closed annulus occupied at "+t+" "+names[j]);
      }
      // Conservative torus bound includes the sagitta of its 48 segments.
      let gap=Math.hypot(z,rho-r)-0.53-r*(1-Math.cos(Math.PI/48));
      if(rho+size>=tip*Math.cos(Math.PI/(count*18))-1e-5){
        for(const inv of inverse){
          point.copy(pos).applyMatrix4(inv);
          for(let k=0;k<indices.length;k+=3){
            tri.a.fromBufferAttribute(attr,indices[k]);
            tri.b.fromBufferAttribute(attr,indices[k+1]);
            tri.c.fromBufferAttribute(attr,indices[k+2]);
            // Closed free-edge vertices coincide. Their remaining edges
            // also belong to a nondegenerate neighbouring face.
            if(tri.getArea()<1e-12)continue;
            gap=Math.min(gap,tri.closestPointToPoint(point,nearest).distanceTo(point));
          }
        }
      }
      if(gap<size){
        touches[j]++;
        if(!baseline)assert.fail(JSON.stringify({j,t,q,size,gap,id,pos}));
      }
    }
  }
}
const simulate = c => run(src,[{t:0,c:{...defaults,...c}}],0,6200);
const sinus=simulate({});
for(let i=0;i<417;i++)checkFrame(sinus,i);
console.log("Sinus 0–832 ms", {frames,tested,touches,crossings});
if(baseline)process.exit(0);
assert(crossings.every(x=>x>0));
function checkExtremes(f) {
  const samples=new Set();
  for(const flow of f.data.slice(33,37)){
    const max=flow.indexOf(Math.max(...flow));
    samples.add(max);
    if(flow[max]<=0)continue;
    let a=max,b=max;
    while(a>0 && flow[a-1]>0)a--;
    while(b+1<flow.length && flow[b+1]>0)b++;
    for(const k of [a-1,a,b,b+1])if(k>=0 && k<flow.length)samples.add(k);
  }
  for(const i of samples)checkFrame(f,i);
}
for(const p of preset)checkExtremes(simulate(p));
for(const protocol of ["sinus","pvc","lbbb","rbbb"])checkExtremes(runCoupled({protocol}));
checkExtremes(simulate({extra:2,every:2,pesp:20,pulmonaryZ:30,force:150}));
const shot=()=>cells.instanceMatrix.array.slice(0,16*cells.count);
checkFrame(sinus,170);
const first=shot();
for(const opts of [{vessels:false},{pulmonary:false},{motion:false}]){
  for(let i=0;i<417;i+=9)checkFrame(sinus,i,{...options,...opts});
}
checkFrame(sinus,170);
assert.deepEqual(shot(),first);
draw(sinus,340,{...options,torso:true},null);
assert(!cells.visible && gates.every(g=>!g.hub.visible));
console.log("All checks",{frames,tested,touches,crossings});

// Follow the first (central) bright cell through a controlled constant-flow
// pulse. This isolates forward progress from changes in chamber strain.
for(const [j,g] of gates.entries()){
  const data=Array.from({length:37},()=>new Float32Array(150));
  data[33+j].fill(250);
  const f={data,start:0};
  const track=[];
  for(let i=1;i<150;i++){
    let first=0;
    for(const solo of [23,21,34,35].slice(0,j+1)){
      draw(f,i*2,{...options,solo},null);
      first+=cells.count;
    }
    draw(f,i*2,options,null);
    assert(first<cells.count);
    cells.getMatrixAt(first,mat);
    delta.setFromMatrixPosition(mat).sub(g.center);
    const z=delta.dot(g.axis);
    if(Math.abs(z)<0.93*g.r && delta.length()<g.r){
      track.push(z);
      if(z>0 && j>=2){
        draw(f,i*2,{...options,vessels:false},null);
        assert(cells.count>first);
        const hidden=new T.Matrix4();
        cells.getMatrixAt(first,hidden);
        assert(pos.setFromMatrixPosition(hidden).distanceTo(point.setFromMatrixPosition(mat))<1e-5);
      }
    }
  }
  assert(track[0]<0 && track.at(-1)>0);
  assert(track.every((z,i)=>!i || z>track[i-1]),names[j]+" reversed at annulus");
  console.log(names[j],"forward",track.length,"samples");
}
