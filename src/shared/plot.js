import { language, t, numberLocale } from "./i18n.js";
export const colors = {
  accent: "var(--accent)", alternate: "var(--chart-alt)", blue: "var(--chart-blue)",
  gold: "var(--chart-gold)", gray: "var(--muted)",
};
export const fmt = (x, digits = 1) => Number(x).toLocaleString(numberLocale, { maximumFractionDigits: digits });
export const select = (id, label, items) => `<label for="${id}">${label} <select id="${id}">${items.map(([value, name]) => `<option value="${value}">${name}</option>`).join("")}</select></label>`;
export const canvas = (id, label, size = "") => `<canvas id="${id}" class="plot ${size}" role="img" aria-label="${label}">${label}</canvas>`;
export const details = (title, copy) => `<details><summary>${title}</summary><p>${copy}</p></details>`;
// Záložky v .details-grid: otevřená je jen jedna a její obsah se zobrazí
// v panelu přes celou šířku pod řadou tlačítek (mřížka se tak nerozbije).
document.addEventListener("toggle", event => {
  const item = event.target;
  const grid = item instanceof HTMLDetailsElement ? item.parentElement : null;
  if (!grid?.classList.contains("details-grid")) return;
  if (item.open) for (const other of grid.querySelectorAll(":scope > details[open]")) if (other !== item) other.open = false;
  let panel = grid.nextElementSibling;
  if (!panel?.classList.contains("details-panel")) {
    panel = document.createElement("div");
    panel.className = "details-panel";
    panel.setAttribute("role", "region");
    grid.after(panel);
  }
  const current = grid.querySelector(":scope > details[open]");
  panel.hidden = !current;
  panel.innerHTML = current ? [...current.children].filter(child => child.tagName !== "SUMMARY").map(child => child.outerHTML).join("") : "";
  if (current) panel.setAttribute("aria-label", current.querySelector("summary").textContent.trim());
}, true);
export const metric = (label, value) => `<div class="metric"><strong>${value}</strong><span>${label}</span></div>`;
export const legend = items => `<div class="legend">${items.map(([color, label]) => `<span><i style="background:${color}"></i>${label}</span>`).join("")}</div>`;

let observer;
const plots = new Map();
let themeStyles;

export function redrawPlots() {
  themeStyles = undefined;
  for (const [element, config] of plots) draw(element, config);
}
export function clearPlots() {
  observer?.disconnect();
  plots.clear();
  cursors.clear();
}

function ticks(min, max, target) {
  const raw = (max - min) / target;
  const scale = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 2.5, 5, 10].find(value => value * scale >= raw) ?? 10) * scale;
  const result = [];
  for (let x = Math.ceil((min - step * 1e-8) / step) * step; x <= max + step * 1e-8; x += step) {
    result.push(Math.abs(x) < step * 1e-8 ? 0 : x);
  }
  return result;
}

export function plot(el, config) {
  observer ??= new ResizeObserver(entries => {
    for (const { target } of entries) {
      const current = plots.get(target);
      if (current) draw(target, current);
    }
  });
  if (!plots.has(el)) observer.observe(el);
  if (!el.isConnected) return;
  plots.set(el, config);
  enableReading(el);
  draw(el, config);
}

function draw(el, options) {
  const { series, x, y, xLabel = t("Čas [s]"), yLabel = t("Napětí [mV]"), events = [], bands = [], brackets = [], paper = false, yNames } = options;
  const width = el.clientWidth, height = el.clientHeight;
  if (width < 90 || height < 65) return;
  const ratio = Math.min(2, devicePixelRatio || 1);
  if (el.width !== Math.round(width * ratio) || el.height !== Math.round(height * ratio)) {
    el.width = Math.round(width * ratio);
    el.height = Math.round(height * ratio);
  }
  themeStyles ??= getComputedStyle(document.documentElement);
  const paint = color => color.startsWith("var(") ? themeStyles.getPropertyValue(color.slice(4, -1)).trim() : color;
  const ctx = el.getContext("2d");
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const left = yNames ? 72 : 55, top = 25, right = width - 13, bottom = height - 36;
  const px = value => left + (value - x[0]) / (x[1] - x[0]) * (right - left);
  const py = value => bottom - (value - y[0]) / (y[1] - y[0]) * (bottom - top);
  const line = (x1, y1, x2, y2, color) => {
    ctx.strokeStyle = paint(color);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };
  const xs = ticks(...x, width < 440 ? 4 : 8);
  const ys = yNames ? Object.keys(yNames).map(Number) : ticks(...y, 5);
  ctx.font = "11px system-ui";
  ctx.fillStyle = paint(colors.gray);
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(yLabel, 9, 11);
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, right - left, bottom - top);
  ctx.clip();
  if (paper) {
    const horizontal = width / (x[1] - x[0]) > 290 ? .04 : .2;
    for (let t = Math.ceil(x[0] / horizontal) * horizontal; t <= x[1] + 1e-8; t += horizontal) {
      line(px(t), top, px(t), bottom, "var(--plot-grid-fine)");
    }
    const voltageGrid = (bottom - top) / (y[1] - y[0]) >= 73 ? .1 : .2;
    for (let v = Math.ceil(y[0] / voltageGrid) * voltageGrid; v <= y[1] + 1e-8; v += voltageGrid) {
      line(left, py(v), right, py(v), "var(--plot-grid-fine)");
    }
  }
  for (const v of ys) line(left, py(v), right, py(v), "var(--plot-grid)");
  for (const t of xs) line(px(t), top, px(t), bottom, "var(--plot-grid)");
  for (const { from, to, color } of bands) {
    ctx.fillStyle = paint(color);
    ctx.fillRect(px(from), top, px(to) - px(from), bottom - top);
  }
  for (const trace of series) {
    const { values, times, step = 1, start = 0, color = colors.accent, dots, bars, dashed } = trace;
    ctx.strokeStyle = ctx.fillStyle = paint(color);
    ctx.lineWidth = trace.width ?? 1.65;
    ctx.setLineDash(dashed ? [5, 4] : []);
    ctx.beginPath();
    let started = false;
    values.forEach((value, i) => {
      const t = times?.[i] ?? start + i * step;
      if (t < x[0] - (times ? 0 : step) || t > x[1] + (times ? 0 : step) || value == null || !Number.isFinite(value)) {
        started = false;
        return;
      }
      const screenX = px(t), screenY = py(value);
      if (bars) ctx.fillRect(screenX - bars / 2, screenY, bars, bottom - screenY);
      else if (dots) {
        ctx.moveTo(screenX + 2.5, screenY);
        ctx.arc(screenX, screenY, 2.5, 0, 2 * Math.PI);
      } else if (started) ctx.lineTo(screenX, screenY);
      else ctx.moveTo(screenX, screenY);
      started = true;
    });
    if (dots) ctx.fill();
    else if (!bars) ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.lineWidth = 1;
  for (const { time, color = colors.gold, dash = true, lane = 0, partial, labelOnly } of events) {
    if (labelOnly || time < x[0] || time > x[1]) continue;
    const startY = top + lane * 14;
    ctx.setLineDash(dash ? [4, 4] : []);
    line(px(time), partial ? bottom - 12 - lane * 12 : startY, px(time), partial ? bottom - lane * 12 : bottom, color);
  }
  ctx.setLineDash([]);
  for (const { from, to, label, lane = 0, color = colors.gold } of brackets) {
    const yy = bottom - 14 - 19 * lane;
    line(px(from), yy, px(to), yy, color);
    for (const edge of [from, to]) line(px(edge), yy - 4, px(edge), yy + 4, color);
    if (label && px(to) - px(from) > ctx.measureText(label).width + 6) {
      ctx.fillStyle = paint(color);
      ctx.textAlign = "center";
      ctx.fillText(label, (px(from) + px(to)) / 2, yy - 8);
    }
  }
  ctx.restore();
  for (const { time, label, color = colors.gold, lane = 0 } of events) {
    if (!label || time < x[0] || time > x[1]) continue;
    ctx.fillStyle = paint(color);
    ctx.textAlign = "left";
    const textWidth = ctx.measureText(label).width;
    const tx = Math.max(left, Math.min(px(time) + 4, right - textWidth - 2));
    const ty = top + 8 + lane * 14;
    ctx.fillStyle = paint("var(--plot)");
    ctx.fillRect(tx - 2, ty - 6, textWidth + 4, 12);
    ctx.fillStyle = paint(color);
    ctx.fillText(label, tx, ty);
  }
  ctx.fillStyle = paint(colors.gray);
  ctx.textAlign = "right";
  for (const v of ys) ctx.fillText(yNames?.[v] ?? fmt(v, 5), left - 5, py(v));
  ctx.textAlign = "center";
  for (const t of xs) ctx.fillText(fmt(t, 3), px(t), bottom + 11);
  reading(el,options,(v,color)=>line(px(v),top,px(v),bottom,color));
  ctx.fillText(xLabel, (left + right) / 2, height - 8);
}

export function bounds(series, padding = .07) {
  let min = Infinity, max = -Infinity;
  for (const values of series) {
    for (const value of values) {
      if (value == null || !Number.isFinite(value)) continue;
      min = Math.min(min, value);
      max = Math.max(max, value);
    }
  }
  if (!Number.isFinite(min)) return [-1, 1];
  const margin = (max - min || 1) * padding;
  return [min - margin, max + margin];
}

// Compare only records that share an actual time base.
function timeGroup(id) {
  if (/^(case-|ref-)\d+$|^ladder$/.test(id)) return "atlas";
  if (/^acq-sim-(body|inputs|difference|output)$/.test(id)) return "acquisition";
  if (/^filter-(full|zoom|difference)$/.test(id)) return "filter";
  if (/^qrs-(in|mid)$/.test(id)) return "qrs";
  if (["hrv-r","tachogram"].includes(id)) return "rr";
  return id;
}
const cursors = new Map();
export function plotX(el,clientX) {
  const {x,yNames} = plots.get(el);
  const left = yNames ? 72 : 55;
  const fraction = (clientX-el.getBoundingClientRect().left-left)/(el.clientWidth-left-13);
  return x[0]+Math.min(1,Math.max(0,fraction))*(x[1]-x[0]);
}
function enableReading(el) {
  const group = timeGroup(el.id);
  if (!["atlas","filter","qrs","rr","acquisition","artifact-plot","adaptive-plot","amp","projection","cycle"].includes(group)) return;
  if (el.dataset.reading) return;
  el.dataset.reading = "true";
  const help = language==="en" ? "Move or use ← →. Click or press Enter twice for Δ. Esc clears." :
    "Pohyb nebo ← →. Dva kliky či dva stisky Enter změří Δ. Esc zruší měření.";
  const out = document.createElement("div");
  out.className="plot-readout";
  out.textContent=help;
  el.after(out);
  el.tabIndex=0;
  el.title=help;
  function show(x, pin=false) {
    const state = cursors.get(group) ?? {};
    if (x==null) cursors.delete(group);
    else {
      state.x=x;
      if(pin) {
        if(state.a==null || state.b!=null) {state.a=x;state.b=null;}
        else state.b=x;
      }
      cursors.set(group,state);
    }
    for (const [other,config] of plots) if (timeGroup(other.id)===group) draw(other,config);
  }
  el.addEventListener("pointermove",e=>show(plotX(el,e.clientX)));
  el.addEventListener("click",e=>show(plotX(el,e.clientX),true));
  el.addEventListener("keydown",e=>{
    const {x}=plots.get(el), current=cursors.get(group)?.x ?? x[0];
    const step = group==="opt-trace"?1:(x[1]-x[0])/(e.shiftKey?20:500);
    if(e.key==="Escape") show(null);
    else if(e.key==="Enter") show(current,true);
    else if(e.key==="ArrowLeft" || e.key==="ArrowRight") show(Math.min(x[1],Math.max(x[0],current+(e.key==="ArrowLeft"?-step:step))));
    else return;
    e.preventDefault();
  });
}
function reading(el,options,mark) {
  if (!el.dataset.reading) return;
  const group=timeGroup(el.id), state=cursors.get(group), out=el.nextElementSibling;
  if (!state) {out.textContent=el.title;return;}
  const {a,b,x}=state, inside=v=>v>=options.x[0] && v<=options.x[1];
  if(inside(a)) mark(a,colors.gold);
  if(inside(b)) mark(b,colors.gold);
  const unit=group==="opt-trace"?"":" s";
  const parts=[];
  if(inside(x)) {
    mark(x,colors.blue);
    parts.push((unit?"t = ":"#")+fmt(unit?x:Math.round(x),3)+unit);
    if(!options.yNames) for(const {values,times,start=0,step=1,dashed} of options.series){
      if((dashed && group!=="acquisition") || values.length<2 || (group==="acquisition" && values.length===2)) continue;
      let i=Math.round((x-start)/step);
      if(times){
        if(x<times[0] || x>times.at(-1)) continue;
        i=times.reduce((best,v,j)=>Math.abs(v-x)<Math.abs(times[best]-x)?j:best,0);
      }
      if(Number.isFinite(values[i])) parts.push(fmt(values[i],3)+" "+((options.yLabel??"[mV]").match(/\[(.+?)\]/)?.[1]??""));
    }
  }
  if(a!=null) parts.push("A = "+fmt(a,3)+unit,"Δ = "+fmt(Math.abs((b??x)-a),3)+unit);
  out.textContent=parts.join("  ·  ")||el.title;
}
