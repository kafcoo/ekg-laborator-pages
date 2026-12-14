import { language } from "../shared/i18n.js";

const tr=(a,b)=>language==="en"?b:a;
// Coordinates follow the anterior cutaway in assets/heart-cutaway.svg.
// Schematic projection of the two left fascicles into the same plane.
const nodes=[
  ["SA",tr("Sinoatriální uzel","Sinoatrial node"),0,[94,284],[44,253],
    "M94 284 Q99 289 104 298",
    tr("U ústí horní duté žíly do pravé síně vzniká impulz. Samotné spuštění SA uzlu na povrchovém EKG neuvidíš.","The impulse starts where the superior vena cava enters the right atrium. The SA node itself produces no visible surface wave.")],
  ["BB",tr("Bachmannův svazek","Bachmann’s bundle"),150,[241,250],[264,189],
    "M94 284 C148 227 221 239 274 259 S350 286 375 258 M94 284 Q163 298 193 375 M94 284 Q81 371 139 403 Q171 400 193 375",
    tr("Horní oblouk vede aktivaci z pravé síně do levé. Dolní oblouky znázorňují šíření pravou síní k AV uzlu. Vlna P shrnuje aktivitu obou síní.","The upper arc carries activation to the left atrium. The lower arcs show spread through the right atrium to the AV node. Both atria contribute to the P wave.")],
  ["AV",tr("Atrioventrikulární uzel","Atrioventricular node"),220,[193,375],[35,375],
    "M193 375 L201 378",
    tr("V dolní části mezisíňové přepážky se vedení zpomalí. Na EKG sleduj krátkou mezeru mezi koncem P a začátkem QRS. Celý interval PQ zahrnuje i vlnu P.","Conduction slows at the lower interatrial septum. Look at the gap between the end of P and the start of QRS. The full PR interval also includes P.")],
  ["His",tr("Hisův svazek","Bundle of His"),263,[239,385],[35,441],
    "M201 378 Q227 379 263 395",
    tr("Společný kmen prochází vazivovým skeletem k hornímu okraji mezikomorové přepážky. Odtud se vzruch rozdělí do obou ramének.","The common trunk traverses the fibrous skeleton to the top of the ventricular septum, where conduction splits into two branches.")],
  ["R",tr("Pravé Tawarovo raménko","Right bundle branch"),284,[275,452],[137,560],
    "M263 395 C252 425 280 466 316 498 Q336 517 333 544",
    tr("Sleduj stranu přepážky obrácenou do pravé komory. Raménko míří k hrotu a přes síť vláken aktivuje i volnou stěnu. Na obrázku je pravá komora vlevo.","Follow the right ventricular side of the septum toward the apex. The terminal network also activates the free wall. The right ventricle is on your left.")],
  ["L",tr("Levé Tawarovo raménko","Left bundle branch"),284,[299,410],[483,310],
    "M263 395 Q292 397 311 424",
    tr("Na levé straně přepážky se kmen vějířovitě větví. Vyber přední nebo zadní fascikl a porovnej, kam směruje vzruch.","The left branch fans out on the left side of the septum. Select the anterior or posterior fascicle and compare their territories.")],
  ["LAF",tr("Levý přední fascikl","Left anterior fascicle"),298,[386,387],[518,380],
    "M311 424 Q347 416 386 387 Q399 375 414 373",
    tr("Přední fascikl míří k přední a horní části levé komory. Obě větve na mapě pracují souběžně.","The anterior fascicle supplies the upper anterior left ventricle. Both fascicles conduct in parallel.")],
  ["LPF",tr("Levý zadní fascikl","Left posterior fascicle"),298,[364,484],[518,468],
    "M311 424 Q332 464 382 505 M311 424 Q337 446 394 493 M311 424 Q327 476 372 516",
    tr("Zadní fascikl tvoří širší skupina snopců pro dolní a zadní oblasti levé komory. Na předním pohledu je jejich hloubka promítnuta do roviny.","The posterior fascicle is a broader group supplying inferior and posterior regions of the left ventricle. Depth is projected onto this frontal view.")],
  ["PF",tr("Purkyňova vlákna","Purkinje fibres"),337,[427,531],[478,575],
    "M333 544 Q308 561 265 540 T170 485 M304 549 L270 516 L236 504 M278 545 L240 548 L205 525 M242 527 L206 495 L188 473 M316 498 Q287 496 257 466 T206 414 M251 459 L222 450 M275 482 L257 490 M382 505 Q421 573 446 505 Q466 460 433 402 M402 531 L390 550 M428 532 L458 505 M446 501 L420 469 L412 443 M451 469 L464 437 M414 373 Q440 385 449 433 M414 373 L399 343 M415 374 L417 407 L433 429 M394 493 L403 459 L389 433",
    tr("Koncová síť pod endokardem předává vzruch pracovní svalovině obou komor. QRS zachycuje depolarizaci komorové svaloviny, nikoli izolovaný signál vláken.","The subendocardial network delivers impulses to working muscle in both ventricles. QRS reflects ventricular depolarisation, not a separate signal from the fibres.")],
];
const palette=["#ffd457","#ffd457","#ffab77","#ffab77","#61e4ff","#e7acff","#fbace0","#d3afff","#a4ffd0"];
const network=nodes.map(([code,label,,[x,y],[cx,cy],d],i)=>
  `<g data-node="${i}" style="--wire:${palette[i]}">
    <path d="${d}" class="wire-border"/><path d="${d}" class="wire"/>
    <path class="wire-hit" d="${d}"/><circle cx="${x}" cy="${y}" r="${i===0||i===2?10:4}" class="wire-node"/>
    <g class="wire-pin"><path d="M${x} ${y} L${cx} ${cy}" class="wire-leader"/>
    <circle cx="${cx}" cy="${cy}" r="22"/><text x="${cx}" y="${cy+7}" text-anchor="middle">${code}</text><title>${label}</title></g>
  </g>`).join("");

export function conductionMap(){
  return `<div class="wire-box">
    <svg id="conduction-map" viewBox="0 137 550 487" role="img" aria-label="${tr("Převodní dráhy v řezu srdcem, pravá komora vlevo","Conduction pathways in cutaway, right ventricle on the left")}">
      <image href="assets/heart-cutaway.svg" width="533" height="641" opacity=".8"/>
      <g id="tissue-layer" aria-hidden="true"></g>
      <g id="wire-paths">${network}</g>
    </svg>
    <div class="wire-caption">${tr("Pravé srdce","Right heart")} <span>· ${tr("pohled zepředu","front view")} ·</span> ${tr("Levé srdce","Left heart")}</div>
  </div><div class="callout" id="wire-info" aria-live="polite"></div>`;
}

export function conductionGuide(){
  return `<h3>${tr("Prozkoumej dráhu","Explore a pathway")}</h3>
    <div id="wire-options">${nodes.map(([code,label],i)=>`<button data-wire="${i}"><b>${code}</b> ${label}</button>`).join("")}</div>

    <p class="source">${tr("Výuková projekce drah na přední řez. Začátky fází jsou modelové. Přední a zadní fascikl ve skutečnosti leží v různých rovinách.","Teaching projection on a frontal cutaway. Phase timings are illustrative. The two left fascicles lie in different planes.")} ·
    <a href="https://commons.wikimedia.org/wiki/File:Diagram_of_the_human_heart_(no_labels).svg">Wapcaplet, Stenemo, Jmarchn</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></p>`;
}

// Dots follow myocardial contours instead of filling the blood cavities.
function myocardium(layer){
  const paths=[
    [0,"M94 281 Q40 364 98 451 L126 477 M106 288 Q142 251 183 309 L192 368"],
    [1,"M267 251 Q322 176 391 267 L404 298 M270 273 Q304 312 342 319"],
    [2,"M135 496 Q184 553 285 570 T423 576 Q494 550 473 417 Q465 358 418 313"],
    [2,"M157 494 Q199 538 292 557 T416 562 Q477 540 459 424 Q454 367 412 327"],
    [2,"M276 396 Q305 463 365 546 M302 401 Q335 454 386 535 M161 464 Q236 483 281 542"],
  ];
  const dots=[];
  for(const [region,d] of paths){
    const path=document.createElementNS(layer.namespaceURI,"path");
    path.setAttribute("d",d);
    layer.append(path);
    const length=path.getTotalLength();
    for(let i=0;i<length;i+=11){
      const {x,y}=path.getPointAtLength(i);
      const start=region===2?Math.min(369,Math.min(...[[276,407,280],[337,533,306],[416,525,317],[402,382,317]].map(([u,v,t])=>t+Math.hypot(u-x,v-y)*.34)))
        :Math.min(205,region===0?120+Math.hypot(x-94,y-284)*.42:150+Math.hypot(x-273,y-248)*.36);
      const end=region===2?Math.min(628,455+Math.abs(y-547)*.52+Math.abs(x-451)*.28):282;
      dots.push({x,y,start,end});
    }
    path.remove();
  }
  layer.innerHTML=dots.map(({x,y})=>`<circle cx="${x}" cy="${y}" r="3.9"/>`).join("");
  const elements=[...layer.children];
  return ms=>dots.forEach(({start,end},i)=>{
    const state=ms<start||ms>=end+12?"":ms<start+15?"wave-front":ms<end?"wave-active":"wave-recovery";
    if(elements[i].getAttribute("class")!==state)elements[i].setAttribute("class",state);
  });
}

export function mountConduction(root,seek){
  const tissue=root.querySelector("#tissue-layer"), draw=myocardium(tissue);
  const groups=[...root.querySelectorAll("[data-node]")], buttons=[...root.querySelectorAll("[data-wire]")];
  const info=root.querySelector("#wire-info"), show=root.querySelector("#show-pathway");
  let selected=-1,previous="";
  function select(i){
    show.checked=true;
    show.onchange();
    seek(nodes[i][2]);
    selected=i;
    update(nodes[i][2]);
  }
  groups.forEach((g,i)=>{g.onclick=buttons[i].onclick=()=>select(i)});
  root.querySelector("#show-tissue").onchange=e=>tissue.toggleAttribute("hidden",!e.target.checked);
  show.onchange=()=>root.querySelector("#wire-paths").toggleAttribute("hidden",!show.checked);
  function update(ms){
    draw(ms);
    if(selected>=0 && nodes[selected][2]!==ms)selected=-1;
    const active=selected>=0?[selected]:ms<120?[0]:ms<211?[1]:ms<257?[2]:ms<280?[3]:ms<296?[4,5]:ms<329?[4,6,7]:ms<370?[8]:[];
    const key=active.join(",")+"-"+(ms>=640?3:ms>=452?2:ms>=370?1:0);
    if(previous===key)return;
    previous=key;
    groups.forEach((g,i)=>{
      g.classList.toggle("lit",active.includes(i));
      buttons[i].setAttribute("aria-pressed",active.includes(i));
    });
    const text=active.length===1?nodes[active[0]][6]:active.length>1?
      tr("Obě komory dostávají vzruch souběžně. Vyber R, L, LAF nebo LPF a sleduj každou větev zvlášť.","Both ventricles receive impulses in parallel. Choose R, L, LAF or LPF to isolate one branch."):
      ms>=640?tr("Do dalšího cyklu je síť v klidu.","The network rests until the next cycle."):
      ms>=452?tr("Vlna T odpovídá obnově elektrického stavu svaloviny komor.","The T wave reflects recovery of the ventricular myocardium."):
      tr("Během ST jsou komory z větší části depolarizované.","Most ventricular muscle is depolarised during ST.");
    const heading=document.createElement("strong");
    heading.textContent=active.map(i=>nodes[i][1]).join(" · ");
    info.replaceChildren();
    if(active.length) info.append(heading,document.createElement("br"));
    info.append(text);
  }
  return update;
}
