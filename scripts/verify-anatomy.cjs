const assert = require("node:assert/strict");
const { launchWebKit } = require("./launch-webkit.cjs");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const target = pathToFileURL(path.resolve(process.argv[2] || "DVK-3D.html")).href;
(async () => {
  const b = await launchWebKit();
  try {
    for (const [width,lang] of [[320,"cs"],[390,"en"],[1440,"cs"]]) {
      const p = await b.newPage({viewport:{width,height:900}});
      const errors = [];
      p.on("pageerror", e => errors.push(e.message));
      p.on("console", m => { if (m.type()==="error") errors.push(m.text().slice(0,200)); });
      p.setDefaultTimeout(7500);
      await p.goto(target+"#"+lang);
      await p.waitForFunction(()=>document.querySelector("#s-status")?.textContent.includes("2 ms"));
      const button = k => p.locator("#s-"+k).evaluate(el=>el.click());
      const set = (k,value) => p.locator("#s-"+k).evaluate((el,val)=>{
        el.value=val;
        el.dispatchEvent(new Event("input",{bubbles:true}));
      },value);
      const settle = () => p.waitForTimeout(140);
      await button("tissue");
      await p.locator(".sCallouts text:visible").first().waitFor();
      let labels=0;
      for(let j=0;j<18;j++){
        if(j===9)await button("in");
        await button("right");
        await settle();
        const result=await p.locator(".sCallouts text:visible").evaluateAll(nodes=>{
          // WebKit can retain the old SVG text box after its parent is hidden.
          nodes=nodes.filter(el=>getComputedStyle(el.parentElement).display!=="none");
          const issues=[];
          const boxes=nodes.map(el=>el.getBoundingClientRect());
          const overlaps=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;
          const obstacles=Array.from(document.querySelectorAll(".sCam,#s-aName,#s-key")).filter(el=>el.offsetWidth);
          nodes.forEach((el,k)=>{
            const box=boxes[k], bounds=el.ownerSVGElement.getBoundingClientRect();
            if(box.left<bounds.left-1||box.right>bounds.right+1||box.top<bounds.top-1||box.bottom>bounds.bottom+1) issues.push("outside "+el.textContent);
            if(boxes.slice(0,k).some(other=>overlaps(box,other)))issues.push("pair "+el.textContent);
            for(const other of obstacles)if(overlaps(box,other.getBoundingClientRect()))issues.push("control "+el.textContent+" "+other.className);
          });
          return {n:nodes.length,issues};
        });
        labels+=result.n;
        if(result.issues.length)errors.push([j,...result.issues]);
      }
      assert(labels>0);
      await button("slice");
      for(const axis of ["x","y","z"]){
        await set("plane",axis);
        const shots=new Set();
        for(const depth of [-75,-40,0,40,74]){
          await set("depth",depth);
          await settle();
          assert.equal(await p.inputValue("#s-cut"),String(depth));
          assert.equal(await p.innerText("#s-offset"),depth+" mm");
          assert.equal(await p.locator(".sCallouts text:visible").count(),0);
          const frame=await p.locator("#s-a").evaluate(c=>c.toDataURL());
          shots.add(frame);
          if(depth===0 && process.env.SHOTS && width===1440)
            await p.locator("#s-a").screenshot({path:path.join(process.env.SHOTS,"slice-"+axis+".png")});
        }
        assert(shots.size>=4,axis+" sections not changing");
      }
      await button("solid");
      await settle();
      assert.equal(await p.inputValue("#s-cut"),"75");
      assert(await p.locator("#s-sliceBar").isHidden());
      console.log(width,lang,labels,"labels, 18 rotations, 15 sections",JSON.stringify(errors.slice(0,6)));
      assert.equal(errors.length,0);
      await p.close();
    }
  } finally { await b.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
