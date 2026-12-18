// LUDB 1.0.1 (Kalyakulina et al., PhysioNet, ODC-By 1.0). Aggregate output only.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve,join } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const root=process.argv[2];
assert(root,"Expected path to LUDB 1.0.1 and optionally a simulator project");
const base=process.argv[3]?pathToFileURL(resolve(process.argv[3])+"/"):new URL("../",import.meta.url);
const {run}=await import(new URL("src/sim/engine.js",base));
const {leads,defaults,cases,preset}=await import(new URL("src/sim/model.js",base));
const src=JSON.parse(readFileSync(new URL("assets/sim/sources.json",base)));
const sums=new Map(readFileSync(join(root,"SHA256SUMS.txt"),"utf8").trim().split(/\r?\n/).map(x=>x.split(/\s+/).reverse()));
function read(file){
  const b=readFileSync(join(root,file));
  assert.equal(createHash("sha256").update(b).digest("hex"),sums.get(file),file);
  return b;
}
const median=values=>{
  assert(values.length);
  const a=[...values].sort((a,b)=>a-b);
  return (a[(a.length-1)>>1]+a[a.length>>1])/2;
};
const sign=x=>Math.abs(x)<.015?0:Math.sign(x);
const ids=[];
const rows=[];
for(let id=1;id<=200;id++){
  const path="data/"+id+".";
  const header=read(path+"hea").toString().trim().split(/\r?\n/);
  const type=header.join("\n").match(/^#Complete (left|right) bundle branch block\./m)?.[1];
  if(!type)continue;
  const name=type==="left"?"LBBB":"RBBB";
  ids.push(id);
  assert.equal(header[0].trim(),id+" 12 500 5000");
  const dat=read(path+"dat");
  assert.equal(dat.length,120000);
  const c={...defaults,...preset[cases.indexOf(name)]};
  const frame=run(src,[{t:0,c}],0,4000);
  const v=frame.ev.filter(e=>e.kind==="v")[2].t/2;
  for(let k=0;k<12;k++){
    const lead=leads[k], h=header[k+1].trim().split(/\s+/);
    assert.equal(h.at(-1),lead.toLowerCase());
    const [,gain,zero]=h[2].match(/^(\d+)\((-?\d+)\)\/mV$/);
    const mv=i=>(dat.readInt16LE(2*(12*i+k))-Number(zero))/Number(gain);
    const ann=read(path+lead.toLowerCase());
    let time=0;
    const marks=[];
    for(let i=0;i<ann.length;i+=2){
      const pair=ann.readUInt16LE(i);
      if(!pair)break;
      const code=pair>>10;
      assert([39,40,1,24,27].includes(code),code);
      time+=pair&1023;
      assert(time>=0 && time<5000);
      marks.push({time,code});
    }
    const heights=[],spans=[];
    for(let i=1;i<marks.length-1;i++){
      if(marks[i].code!==1 || marks[i-1].code!==39 || marks[i+1].code!==40)continue;
      const start=marks[i-1].time,end=marks[i+1].time;
      if(start<10)continue;
      const qrs=Array.from({length:end-start+1},(_,j)=>mv(start+j));
      spans.push(Math.max(...qrs)-Math.min(...qrs));
      const next=marks.slice(i+2).find(m=>m.code===1 || m.code===27);
      if(next?.code===27 && next.time-end<=250)
        heights.push(mv(next.time)-median(Array.from({length:10},(_,j)=>mv(start-j-1))));
    }
    const signal=frame.data[k],qrs=signal.slice(v,v+90);
    const t=signal.slice(v+125,v+241).reduce((x,y)=>Math.abs(x)>Math.abs(y)?x:y,0);
    rows.push({name,lead,id,observed:heights.length?sign(median(heights)):0,model:sign(t),
      amplitude:spans.length?median(spans):null,predicted:Math.max(...qrs)-Math.min(...qrs)});
  }
}
assert.deepEqual(ids,[10,23,24,44,51,83,108,116]);
console.log("scenario,lead,observed_T_nonzero,matching_T_polarity,model_T_sign,observed_QRS_mV,model_QRS_mV");
for(const name of ["LBBB","RBBB"])for(const lead of leads.slice(0,12)){
  const group=rows.filter(x=>x.name===name&&x.lead===lead);
  assert.equal(group.length,4);
  const usable=group.filter(x=>x.observed);
  const actual=group.map(x=>x.amplitude).filter(x=>x!=null);
  console.log([name,lead,usable.length,usable.filter(x=>x.model===x.observed).length,
    group[0].model,actual.length?median(actual).toFixed(3):"",group[0].predicted.toFixed(3)].join(","));
}
