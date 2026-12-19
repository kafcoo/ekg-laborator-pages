import { leads, clamp } from "./model.js";
import { channels } from "./engine.js";
const palette = ["#63e1cf", "#ffa05e"];
// A single ceiling per channel and computed frame keeps A/B and successive
// samples comparable while avoiding flat, clipped high-flow peaks.
const extrema = new WeakMap();
function peak(r, k) {
  let maxima = extrema.get(r);
  if (!maxima) {
    maxima = [];
    extrema.set(r, maxima);
  }
  if (maxima[k] == null)
    maxima[k] = r.data[k].reduce((v, x) => Math.max(v, Math.abs(x)), 0);
  return maxima[k];
}
export function hemoRanges(frames) {
  function top(keys, min, step) {
    let high = 0;
    for (const r of frames)
      for (const k of keys) high = Math.max(high, peak(r, k));
    return Math.max(min, step * Math.ceil((high * 1.12) / step));
  }
  return {
    ecg: top([1], 1.5, 0.1),
    flow: top([35, 36], 650, 100),
    left: top([30, 31], 180, 20),
    right: top([29], 65, 10),
    atrial: top([28], 30, 5),
    volume: top([25, 26], 190, 20),
  };
}
export function paint(canvas, rs, time, o) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (!w || !h) return;
  const dpr = Math.min(devicePixelRatio, 2);
  if (
    canvas.width !== Math.round(w * dpr) ||
    canvas.height !== Math.round(h * dpr)
  ) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const g = canvas.getContext("2d");
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = "#101a27";
  g.fillRect(0, 0, w, h);
  g.font = "600 12px system-ui";
  const hits = [];
  const paper = !!o.paper && !["hemo", "vector"].includes(o.tab);
  let span = o.span;
  function windowAt(duration) {
    if (o.relative && duration >= rs[0].end) return [0, rs[0].end];
    const first =
      rs[0].start === 0 ? -Math.min(200, duration * 0.15) : rs[0].start;
    const l = clamp(time - duration * 0.57, first, rs[0].end - duration);
    return [l, l + duration];
  }
  let [start, end] = windowAt(span);
  function line(x, y, a, b, color, width = 1) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(a, b);
    g.stroke();
  }
  function cell(
    x,
    y,
    W,
    H,
    key,
    label,
    lo,
    hi,
    xkey = null,
    xlo = 0,
    xhi = 180,
  ) {
    g.save();
    g.beginPath();
    g.rect(x, y, W, H);
    g.clip();
    if (xkey === null) hits.push({ x, y, W, H, start, end, key });
    // Keep the 3 px cursor dot clear of the header, even at full scale.
    const plotHeight = H - (o.tab === "hemo" ? 31 : 26);
    const X = (t) => x + ((t - start) / (end - start)) * W,
      Y = (v) => y + H - 9 - ((v - lo) / (hi - lo)) * plotHeight;
    if (paper) {
      const dt = 1000 / o.paper;

      const dy = Y(0) - Y(1 / o.sensitivity);
      for (let big = 0; big < 2; big++) {
        g.beginPath();
        for (let n = Math.ceil(start / dt); n * dt < end; n++) {
          if ((n % 5 === 0) !== !!big) continue;
          const u = X(n * dt);
          g.moveTo(u, y + 20);
          g.lineTo(u, y + H);
        }
        for (let n = -Math.ceil(H / dy); n <= H / dy; n++) {
          if ((n % 5 === 0) !== !!big) continue;
          const v = Y(0) + n * dy;
          if (v < y + 20 || v >= y + H) continue;
          g.moveTo(x, v);
          g.lineTo(x + W, v);
        }
        g.strokeStyle = big ? "#33475a" : "#1c2b3a";
        g.lineWidth = big ? 1 : 0.65;
        g.stroke();
      }
      line(x, Y(0), x + W, Y(0), "#4c6076", 0.9);
      g.fillStyle = "#132231";
      g.fillRect(x, y, W, 20);
    } else {
      for (let j = 0; j <= H; j += 14) line(x, y + j, x + W, y + j, "#223142");
      const dx = xkey === null ? (200 * W) / (end - start) : W / 6;
      for (let j = 0; j < W; j += dx) line(x + j, y, x + j, y + H, "#273749");
      if (xkey === null) line(x, Y(0), x + W, Y(0), "#425166");
    }
    if (xkey === null) {
      // The time cursor stays solid. CT frames have no rhythm changes.
      g.setLineDash([3, 4]);
      for (const r of rs)
        for (const boundary of r.resets ?? [])
          if (start <= boundary && boundary <= end)
            line(X(boundary), y + 18, X(boundary), y + H, "#ff9977", 1.5);
      g.setLineDash([]);
    }
    let clipped = false;
    g.save();
    g.beginPath();
    g.rect(x, y + 18, W, H - 18);
    g.clip();
    rs.forEach((r, b) => {
      const pos = (i) => [
        xkey === null
          ? X(r.start + i * 2)
          : x + 5 + ((r.data[xkey][i] - xlo) / (xhi - xlo)) * (W - 10),
        Y(r.data[key][i]),
      ];
      g.strokeStyle = palette[b];
      g.setLineDash(rs.length > 1 && !b ? [4, 3] : []);
      g.lineWidth = paper ? 1.55 : 1.65;
      g.lineJoin = "round";
      g.beginPath();
      for (
        let i = Math.max(0, Math.ceil((start - r.start) / 2));
        i <= (end - r.start) / 2;
        i++
      ) {
        const [px, py] = pos(i);
        if (py < y + 19 || py > y + H) clipped = true;
        g.lineTo(px, py);
      }
      g.stroke();
      g.setLineDash([]);
      const index = Math.round((time - r.start) / 2),
        [u, v] = pos(index);
      g.beginPath();
      g.arc(u, v, 3, 0, Math.PI * 2);
      g.fillStyle = palette[b];
      g.fill();
    });
    g.restore();
    const room = W - 8 - g.measureText(label).width;
    const showValues = room >= 48 * rs.length + (clipped ? 16 : 0);
    if (showValues)
      rs.forEach((r, b) => {
        const val = r.data[key][Math.round((time - r.start) / 2)];
        g.fillStyle = palette[b];
        g.fillText(
          (Math.abs(val) < 0.005 ? 0 : val).toFixed(key < 23 ? 2 : 1),
          x + W - (b + 1) * 48,
          y + 14,
        );
      });
    if (clipped && room >= 16) {
      g.fillStyle = "#ffc375";
      g.fillText("↕", x + W - 12 - (showValues ? rs.length * 48 : 0), y + 14);
    }
    if (
      xkey === null &&
      key < leads.length &&
      o.anchorTime >= start &&
      o.anchorTime <= end
    ) {
      const a = X(o.anchorTime),
        b = X(time);
      g.fillStyle = "#bc9cff18";
      g.fillRect(Math.min(a, b), y + 20, Math.abs(b - a), H - 20);
      g.setLineDash([4, 3]);
      line(a, y + 20, a, y + H, "#d4b8ff", 1.5);
      g.setLineDash([]);
    }
    if (xkey === null) line(X(time), y + 18, X(time), y + H, "#ffe899a8");
    if (xkey !== null) {
      // Numeric axes for pressure–volume loops: volume (mL) on x, pressure (mmHg) on y.
      g.save();
      g.font = "10px system-ui";
      g.fillStyle = "#9fb3c8";
      const nice = (a, b, n) => {
        const raw = (b - a) / n,
          p = 10 ** Math.floor(Math.log10(raw)),
          step = [1, 2, 5, 10].find((m) => m * p >= raw) * p,
          out = [];
        for (let v = Math.ceil(a / step) * step; v <= b + 1e-9; v += step)
          out.push(v);
        return out;
      };
      g.textBaseline = "alphabetic";
      // Units are in the panel title (mmHg / ml); ticks near the edges are dropped so no label is clipped.
      g.textAlign = "center";
      nice(xlo, xhi, 4).forEach((v) => {
        const u = x + 5 + ((v - xlo) / (xhi - xlo)) * (W - 10);
        if (u < x + 16 || u > x + W - 16) return;
        line(u, y + H - 9, u, y + H - 6, "#6d819a");
        g.fillText(Math.round(v), u, y + H - 0.5);
      });
      g.textAlign = "left";
      const ys = nice(lo, hi, 3).filter((v) => Y(v) >= y + 24 && Y(v) <= y + H - 11);
      ys.forEach((v) => {
        line(x, Y(v), x + 4, Y(v), "#6d819a");
        g.fillText(Math.round(v), x + 6, Y(v) + 3);
      });
      // Axis titles: volume along x, pressure along y.
      g.fillStyle = "#c3d3e6";
      g.textAlign = "right";
      g.fillText("V [ml]", x + W - 6, y + H - 12);
      g.fillText("P [mmHg]", x + W - 6, y + 15);
      g.restore();
    }
    g.fillStyle = "#e3edf8";
    g.fillText(label, x + 8, y + 15);
    g.restore();
  }
  if (o.tab === "hemo") {
    const keys = [1, 30, 31, 28, 26, 36, 35];
    const scale = hemoRanges(rs);
    const ecg = o.relative ? o.gain : scale.ecg;
    keys.forEach((k, i) =>
      cell(
        0,
        (i * h) / 7,
        w * 0.59,
        h / 7 - 2,
        k,
        i === 0
          ? o.relative
            ? "II · rel."
            : "II · ±" + ecg.toFixed(1) + " mV"
          : i >= 5
            ? channels[k] + " · 0–" + scale.flow
            : channels[k],
        i === 0 ? -ecg : 0,
        [
          ecg,
          scale.left,
          scale.left,
          scale.atrial,
          scale.volume,
          scale.flow,
          scale.flow,
        ][i],
      ),
    );
    cell(
      w * 0.6,
      0,
      w * 0.4,
      h * 0.5 - 2,
      30,
      "LV · mmHg / ml",
      0,
      scale.left,
      26,
      0,
      scale.volume,
    );
    cell(
      w * 0.6,
      h * 0.5,
      w * 0.4,
      h * 0.5,
      29,
      "RV · mmHg / ml",
      0,
      scale.right,
      25,
      0,
      scale.volume,
    );
  } else if (o.tab === "vector") {
    for (let j = 0; j < 3; j++) {
      cell(0, (j * h) / 3, w * 0.48, h / 3 - 2, 20 + j, "XYZ"[j], -1.6, 1.6);
      cell(
        w * 0.49,
        (j * h) / 3,
        w * 0.51,
        h / 3 - 2,
        20 + ((j + 1) % 3),
        ["XY", "YZ", "ZX"][j],
        -1.6,
        1.6,
        20 + j,
        -1.6,
        1.6,
      );
    }
  } else {
    const all = o.tab === "ecg",
      columns = all ? (w > 680 ? 4 : 2) : 1;
    const list = all
      ? o.extended
        ? leads.map((_, i) => i)
        : columns === 4
          ? [0, 3, 6, 9, 1, 4, 7, 10, 2, 5, 8, 11]
          : leads.slice(0, 12).map((_, i) => i)
      : o.selected;
    const rows = Math.ceil(list.length / columns) + (all ? 1 : 0),
      H = h / rows;
    // One screen unit represents a virtual paper millimetre. At 25/10,
    // a 200 ms interval is always as wide as a 0.5 mV step is high.
    const unit = Math.max(w / 320, Math.min(6, (H - 28) / 29));
    const range = paper ? (H - 28) / (2 * unit * o.sensitivity) : o.gain;
    const width = w / columns - 2;
    span = paper ? (width * 1000) / (unit * o.paper) : o.span;
    [start, end] = windowAt(span);
    list.forEach((k, i) =>
      cell(
        ((i % columns) * w) / columns,
        Math.floor(i / columns) * H,
        width,
        H - 2,
        k,
        o.ranges ? leads[k] + " ±" + o.ranges[k].toFixed(1) : leads[k],
        -(o.ranges?.[k] ?? range),
        o.ranges?.[k] ?? range,
      ),
    );
    if (all) {
      const long = paper
        ? (w * 1000) / (unit * o.paper)
        : Math.min(o.relative ? rs[0].end : 5000, 2 * o.span);
      [start, end] = windowAt(long);
      cell(
        0,
        h - H,
        w,
        H - 2,
        1,
        "II · " + (long / 1000).toFixed(1) + " s",
        -range,
        range,
      );
    }
  }
  canvas.onclick = (e) => {
    const ref = hits.find(
      (v) =>
        e.offsetX >= v.x &&
        e.offsetX < v.x + v.W &&
        e.offsetY >= v.y &&
        e.offsetY < v.y + v.H,
    );
    if (ref && ref.key < leads.length && o.tab !== "hemo") o.inspect(ref.key);
    if (ref)
      o.seek(ref.start + ((e.offsetX - ref.x) / ref.W) * (ref.end - ref.start));
  };
  return span;
}
