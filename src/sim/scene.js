import { bindMotion, movePoint, strain } from "./mechanics.js";
import { localActivation, pathProgress } from "./visualState.js";
import { diseaseAt, hypertrophyAt } from "./disease.js";
import { createFlow } from "./flow3d.js";
import { createSections } from "./sections.js";
import * as T from "./three.js";
import { clamp, dipoles, field, wave, configAt, sites } from "./model.js";
export async function geometry(signal) {
  const url = new URL("../../assets/sim/", import.meta.url);
  const get = (name) =>
    fetch(new URL(name, url), { signal }).then((r) => {
      if (!r.ok) throw Error(name);
      return r;
    });
  const meta = await (await get("mesh.json")).json();
  const src = await (await get("sources.json")).json();
  const parts = await Promise.all(
    Object.entries(meta).map(async ([tag, [n, m]]) => {
      const b = await (await get(tag + ".bin")).arrayBuffer();
      return [
        +tag,
        new Float32Array(b, 0, 3 * n),
        new Uint32Array(b, 12 * n, 3 * m),
        +tag > 20
          ? new Float32Array(await (await get(tag + ".times")).arrayBuffer())
          : null,
      ];
    }),
  );
  return { src, parts };
}
const paths = [
  [
    [-55, 23, -2],
    [-46, 12, 10],
    [-35, 3, 13],
    [-22, 0, -6],
    [-14, -4, -11],
  ],
  [
    [-55, 23, -2],
    [-31, 27, -19],
    [-5, 32, -28],
    [12, 18, -34],
  ],
  [
    [-14, -4, -11],
    [0, 2, 0],
    [6, 0, 6],
  ],
  [
    [6, 0, 6],
    [9, -14, 22],
    [22, -33, 34],
    [6, -32, 37],
    [-20, -18, 23],
  ],
  [
    [6, 0, 6],
    [25, -9, 12],
    [39, -27, 22],
    [53, -15, 14],
    [57, 8, -2],
  ],
  [
    [6, 0, 6],
    [24, 4, -10],
    [34, 16, -24],
  ],
  [
    [6, 0, 6],
    [17, -15, -9],
    [28, -27, -12],
    [47, -21, -9],
  ],
];
const coronary = [
  [
    [5, 32, 14],
    [20, 25, 24],
    [25, 8, 35],
    [35, -10, 42],
    [44, -27, 34],
    [40, -39, 28],
  ],
  [
    [18, 25, 24],
    [38, 16, 30],
    [54, 8, 18],
    [61, -7, 4],
  ],
  [
    [6, 24, 16],
    [-13, 17, 14],
    [-33, 0, 20],
    [-35, -21, 9],
    [-19, -35, 7],
  ],
];
// Render-only, bounded Taubin pass. The simulation keeps original CT coordinates.
export function surface(v, f, limit) {
  const x = v.slice(),
    sum = new Float32Array(v.length),
    count = new Uint32Array(v.length / 3);
  for (const i of f) count[i] += 2;
  for (const weight of [0.35, -0.36, 0.35, -0.36, 0.35, -0.36]) {
    sum.fill(0);
    for (let n = 0; n < f.length; n += 3) {
      const a = f[n] * 3,
        b = f[n + 1] * 3,
        c = f[n + 2] * 3;
      for (let j = 0; j < 3; j++) {
        sum[a + j] += x[b + j] + x[c + j];
        sum[b + j] += x[a + j] + x[c + j];
        sum[c + j] += x[a + j] + x[b + j];
      }
    }
    for (let j = 0; j < x.length; j++)
      x[j] += weight * (sum[j] / (count[Math.floor(j / 3)] || 1) - x[j]);
  }
  for (let i = 0; i < x.length; i += 3) {
    const n = Math.hypot(x[i] - v[i], x[i + 1] - v[i + 1], x[i + 2] - v[i + 2]);
    if (n > limit)
      for (let k = i; k < i + 3; k++) x[k] = v[k] + ((x[k] - v[k]) * limit) / n;
  }
  return x;
}
export function anatomicalSurface(tag, v, f) {
  if (tag === 2) return v;
  const x = surface(v, f, tag < 20 ? 0.7 : 0.45);
  // Full smoothing creates transverse intersections on the aortic mesh.
  if (tag === 13)
    for (let i = 0; i < x.length; i++) x[i] = v[i] + 0.6 * (x[i] - v[i]);
  return x;
}
// These four simplified CT meshes contain zero-thickness fins. Two faces
// with identical vertices and opposite winding have zero signed volume.
// Keep the original adjacency for smoothing, omit both from render and cuts.
const renderIndices = new WeakMap();
export function anatomicalIndex(tag, index) {
  if (![10, 12, 13, 21].includes(tag)) return index;
  if (renderIndices.has(index)) return renderIndices.get(index);
  const seen = new Map(), skip = new Set();
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2];
    const lo = Math.min(a, b, c), hi = Math.max(a, b, c);
    const key = lo + "/" + (a + b + c - lo - hi) + "/" + hi;
    const winding = (a - b) * (b - c) * (c - a) > 0;
    const previous = seen.get(key);
    if (previous && previous.winding !== winding) {
      skip.add(previous.i);
      skip.add(i);
      seen.delete(key);
    } else seen.set(key, { i, winding });
  }
  const clean = new Uint32Array(index.length - 3 * skip.size);
  for (let i = 0, j = 0; i < index.length; i += 3) {
    if (skip.has(i)) continue;
    clean[j++] = index[i];
    clean[j++] = index[i + 1];
    clean[j++] = index[i + 2];
  }
  renderIndices.set(index, clean);
  return clean;
}
function tissueSurface(m, tag) {
  const fade = { value: 0 };
  m.onBeforeCompile = (shader) => {
    shader.uniforms.attenuation = fade;
    shader.vertexShader =
      "varying vec3 ctLocal;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n ctLocal=position;",
      );
    shader.fragmentShader =
      "varying vec3 ctLocal; uniform float attenuation;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
 vec3 pt=ctLocal;
 float striation=pt.y*.87 + .37*pt.x + .39*pt.z + 1.8*sin(pt.x*.097-pt.y*.063);
 float micro=sin(4.0*striation+.68*sin(pt.x))*cos(pt.z*.27);
 float f=1.0-smoothstep(1.0,3.8,fwidth(striation*4.0));
 diffuseColor.rgb*=1.0+f*.023*micro+.036*sin(striation);
 float keep=smoothstep(-56.,-24.,pt.y)*(1.-smoothstep(95.,116.,pt.y));
 diffuseColor.a*=mix(1.,keep,attenuation);
 if(diffuseColor.a<.004)discard;`,
      );
  };
  return fade;
}
const vec = (a) => new T.Vector3(...a);
const curve = (a) => new T.CatmullRomCurve3(a.map(vec));
const baseColors = {
  34: 0x9e3848,
  35: 0xc34a4c,
  21: 0xcb6c64,
  23: 0x9f4e62,
  10: 0x527899,
  12: 0x677d9c,
  13: 0xbe5353,
  2: 0xb2cbe0,
};
const neutral = new T.Color(0x263855),
  hot = new T.Color(0xffcd52),
  active = new T.Color(0xe95962),
  recover = new T.Color(0x34e6d3);
export function stage(canvas, model, select) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    stencil: true,
    alpha: true,
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(Math.min(1.6, devicePixelRatio));
  renderer.localClippingEnabled = true;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(33, 1, 1, 2000),
    group = new T.Group();
  scene.add(group, new T.HemisphereLight(0xfffafa, 0x79849b, 1.08));
  const key = new T.DirectionalLight(0xfff2e7, 2.35);
  key.position.set(-80, 120, 160);
  scene.add(key);
  const rim = new T.DirectionalLight(0xa2d6ff, 2.45);
  rim.position.set(80, 40, -80);
  scene.add(rim);
  const plane = new T.Plane(new T.Vector3(0, 0, -1), 0);
  const organs = model.parts.map(([tag, v, original, times]) => {
    const f = anatomicalIndex(tag, original);
    const g = new T.BufferGeometry();
    g.setAttribute(
      "position",
      new T.BufferAttribute(anatomicalSurface(tag, v, original), 3),
    );
    g.setIndex(new T.BufferAttribute(f, 1));
    g.computeVertexNormals();
    // Smooth only lighting normals in a second pass.
    if (tag !== 2) {
      const a = g.attributes.normal.array,
        ave = new Float32Array(a.length);
      for (let j = 0; j < f.length; j += 3) {
        const x = f[j] * 3,
          y = f[j + 1] * 3,
          z = f[j + 2] * 3;
        for (let l = 0; l < 3; l++) {
          const q = a[x + l] + a[y + l] + a[z + l];
          ave[x + l] += q;
          ave[y + l] += q;
          ave[z + l] += q;
        }
      }
      for (let j = 0; j < a.length; j += 3) {
        const len = Math.hypot(ave[j], ave[j + 1], ave[j + 2]) || 1;
        for (let k = j; k < j + 3; k++)
          a[k] = 0.45 * a[k] + (0.55 * ave[k]) / len;
      }
      g.normalizeNormals();
    }
    g.setAttribute(
      "color",
      new T.BufferAttribute(new Float32Array(v.length).fill(1), 3),
    );
    const m = new T.MeshStandardMaterial({
      color: baseColors[tag],
      roughness: tag > 20 ? 0.45 : 0.54,
      side: T.DoubleSide,
      clippingPlanes: [plane],
    });
    const fade = tag === 2 ? null : tissueSurface(m, tag);
    const obj = new T.Mesh(g, m);
    group.add(obj);
    return {
      tag,
      obj,
      g,
      m,
      v,
      times,
      fade,
      deform: tag === 2 ? null : bindMotion(g),
    };
  });
  const sections = createSections(group, organs, plane, renderer);
  const blood = createFlow(group, model, plane);
  function ball(r, color) {
    const obj = new T.Mesh(
      new T.SphereGeometry(r, 12, 10),
      new T.MeshBasicMaterial({ color }),
    );
    group.add(obj);
    return obj;
  }
  function tube(a, r, color) {
    const obj = new T.Mesh(
      new T.TubeGeometry(curve(a), 40, r, 7, false),
      new T.MeshBasicMaterial({ color }),
    );
    group.add(obj);
    obj.userData.deform = bindMotion(obj.geometry);
    return obj;
  }
  const wires = paths.map((a, i) => ({
    line: tube(a, i < 3 ? 1.12 : 0.84, 0xffffff),
    dot: ball(2.2, 0xffffff),
    path: curve(a),
  }));
  const vessels = coronary.map((a) => tube(a, 1, 0xff9666));
  // X-ray overlay for the teaching paths. Keep electrode markers depth tested.
  const overlay = (mesh, order) => {
    mesh.renderOrder = order;
    mesh.material.transparent = true;
    mesh.material.depthTest = false;
    mesh.material.depthWrite = false;
  };
  wires.forEach(({ line, dot }) => {
    overlay(line, 5);
    overlay(dot, 6);
  });
  const nodes = [paths[0][0], paths[2][0], paths[2][2]].map((a) => {
    const dot = ball(2.4, 0xffdb72);
    dot.position.copy(vec(a));
    overlay(dot, 7);
    return dot;
  });
  vessels.forEach((obj) => overlay(obj, 4));
  const pins = sites.map(() => ball(4.5, 0xfce372));
  const arrow = new T.ArrowHelper(
    new T.Vector3(1, 0, 0),
    new T.Vector3(3, -1, 6),
    40,
    0xfff4a8,
    9,
    5,
  );
  group.add(arrow);
  overlay(arrow.line, 8);
  overlay(arrow.cone, 8);
  const probe = ball(1.7, 0xffffff);
  probe.material.clippingPlanes = [plane];
  const origin = ball(3, 0xfa7cff);
  overlay(origin, 8);
  const torso = organs.find((o) => o.tag === 2);
  let drag = null,
    lastOpt,
    table = null,
    tableMode = 0,
    prevMap = -1,
    previousFrame;
  const ray = new T.Raycaster();
  function pick(e) {
    const b = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - b.left) / b.width) * 2 - 1,
        1 - ((e.clientY - b.top) / b.height) * 2,
      ),
      camera,
    );
    if (lastOpt.torso) return ray.intersectObject(torso.obj)[0];
    return ray
      .intersectObjects(
        organs.filter((x) => x.tag > 30 && x.obj.visible).map((x) => x.obj),
        false, // Ignore stencil masks attached to the surface.
      )
      .find((hit) => plane.distanceToPoint(hit.point) >= 0);
  }
  canvas.onpointerdown = (e) => {
    if (!lastOpt) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, a: lastOpt.yaw, b: lastOpt.pitch };
  };
  canvas.onpointermove = (e) => {
    if (!drag) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5)
      return;
    drag.moved = true;
    lastOpt.yaw = drag.a + (e.clientX - drag.x) * 0.012;
    lastOpt.pitch = clamp(
      drag.b + (e.clientY - drag.y) * 0.012,
      -Math.PI / 2,
      Math.PI / 2,
    );
    lastOpt.onRotate?.();
  };
  canvas.onpointerup = (e) => {
    if (
      drag &&
      !drag.moved &&
      (lastOpt.torso || lastOpt.placeFocus) &&
      Math.hypot(drag.x - e.clientX, drag.y - e.clientY) < 5
    ) {
      const hit = pick(e);
      if (hit) {
        const point = (lastOpt.torso ? group : hit.object).worldToLocal(
          hit.point,
        );
        let tag = null,
          vertex = null;
        if (!lastOpt.torso) {
          const org = organs.find((x) => x.obj === hit.object);
          tag = org.tag;
          const { a, b, c } = hit.face;
          const v = new T.Vector3();
          const distance = (i) =>
            v
              .fromBufferAttribute(hit.object.geometry.attributes.position, i)
              .distanceToSquared(point);
          vertex = [a, b, c].sort((i, j) => distance(i) - distance(j))[0];
          // Store the selected PVC origin in reference CT coordinates.
          if (lastOpt.motion) {
            const tri = new T.Triangle().setFromAttributeAndIndices(
              org.g.attributes.position,
              a,
              b,
              c,
            );
            const bary = tri.getBarycoord(point, new T.Vector3());
            if (bary)
              point
                .fromArray(org.deform.rest, 3 * a)
                .multiplyScalar(bary.x)
                .addScaledVector(v.fromArray(org.deform.rest, 3 * b), bary.y)
                .addScaledVector(v.fromArray(org.deform.rest, 3 * c), bary.z);
          }
        }
        select(
          point.toArray().map((x) => +x.toFixed(2)),
          tag,
          vertex,
        );
      }
    }
    drag = null;
  };
  canvas.onpointercancel = () => (drag = null);
  function map(r, t, c) {
    const v = torso.v,
      out = torso.g.attributes.color;
    if (!table || tableMode !== (c.projection ?? 0)) {
      tableMode = c.projection ?? 0;
      table = model.src.map((s) => {
        const arr = new Float32Array(v.length);
        for (let i = 0; i < v.length; i += 3) {
          if (tableMode) {
            const pos = [v[i], v[i + 1], v[i + 2]];
            arr[i] = field(pos, s, [1, 0, 0], tableMode);
            arr[i + 1] = field(pos, s, [0, 1, 0], tableMode);
            arr[i + 2] = field(pos, s, [0, 0, 1], tableMode);
            continue;
          }
          const x = v[i] - s[1],
            y = v[i + 1] - s[2],
            z = v[i + 2] - s[3],
            w = 16000 / Math.pow(1500 + x * x + y * y + z * z, 1.5);
          arr[i] = x * w;
          arr[i + 1] = y * w;
          arr[i + 2] = z * w;
        }
        return arr;
      });
    }
    const volts = new Float32Array(v.length / 3);
    for (let e of r.ev) {
      const age = t - e.t;
      if (age < 0 || age >= 720 || t >= e.until) continue;
      const ec = r.log[e.idx].c;
      const kind = e.ectopic ? "pac" : e.kind;
      for (const d of dipoles(model.src, { ...ec, sigma: c.sigma }, kind)) {
        const k = wave(d, age, ec, kind, e.t % 4200, e.recovery);
        if (Math.abs(k) < 0.0001) continue;
        const a = table[model.src.indexOf(d.s)],
          u = d.v;
        for (let j = 0, i = 0; i < v.length; j++, i += 3)
          volts[j] += k * (a[i] * u[0] + a[i + 1] * u[1] + a[i + 2] * u[2]);
      }
    }
    for (let i = 0; i < volts.length; i++) {
      const a = clamp(volts[i] * 1.6, -1, 1);
      out.setXYZ(
        i,
        0.12 + Math.max(a, 0) * 0.88,
        0.18 + 0.12 * (1 - Math.abs(a)),
        0.3 + Math.max(-a, 0) * 0.7,
      );
    }
    out.needsUpdate = true;
  }
  // Label CT surface landmarks in screen space without changing the model.
  const overlayNames = document.createElementNS(
    "http://www.w3.org/2000/svg",
    "svg",
  );
  overlayNames.setAttribute("class", "sCallouts");
  overlayNames.setAttribute("aria-hidden", "true");
  canvas.parentNode.append(overlayNames);
  const anchors = {
    10: [-61, 49, -36],
    12: [12, 42, 6],
    13: [-23, 65, -16],
    23: [-52, 0, 9],
    21: [18, 25, -36],
    34: [-13, -15, 28],
    35: [48, -2, 23],
  };
  const labels = organs
    .filter((a) => anchors[a.tag])
    .map((org) => {
      const point = vec(anchors[org.tag]);
      const el = document.createElementNS(overlayNames.namespaceURI, "g");
      el.innerHTML =
        '<path fill="none" stroke="#a9d1db" stroke-opacity=".68" stroke-width="1"/><circle fill="#fae4aa" r="2.8"/><text fill="#eff8ff" font-family="system-ui" font-size="12" font-weight="550" />';
      overlayNames.append(el);
      return { org, point, el };
    });
  // Approximate surface visibility on a small depth grid. Suppress labels
  // for occluded structures instead of projecting them through other tissue.
  const cols = 148,
    rowsN = 114,
    depth = new Float32Array(cols * rowsN),
    ids = new Uint8Array(cols * rowsN);
  const viewProjection = new T.Matrix4(),
    localProjection = new T.Matrix4();
  function annotate(o, w, h, motion) {
    const enabled = o.names && !o.torso && !o.solo && o.cut === 220 && w >= 260;
    overlayNames.style.display = enabled ? "block" : "none";
    if (!enabled) return;
    overlayNames.setAttribute("viewBox", "0 0 " + w + " " + h);
    const rows = [[], []];
    depth.fill(2);
    ids.fill(0);
    viewProjection.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );
    const sx = Math.min(w / h, 1.3) * h,
      sy = h;
    for (const a of labels) {
      const { org } = a;
      a.el.style.display = "none";
      if (!org.obj.visible) continue;
      const m = localProjection.multiplyMatrices(
        viewProjection,
        org.obj.matrixWorld,
      ).elements;
      const v = org.g.attributes.position.array;
      for (let i = 0; i < v.length; i += 3) {
        const x = v[i],
          y = v[i + 1],
          z = v[i + 2];
        if (!o.fullVessels && org.tag < 20 && (y < -38 || y > 95)) continue;
        const k = 1 / (m[3] * x + m[7] * y + m[11] * z + m[15]);
        const ix = Math.floor(
          cols *
            (0.5 +
              ((0.5 * w) / sx) * k * (m[0] * x + m[4] * y + m[8] * z + m[12])),
        );
        const iy = Math.floor(
          rowsN * (0.5 - 0.5 * k * (m[1] * x + m[5] * y + m[9] * z + m[13])),
        );
        if (ix < 2 || ix >= cols - 2 || iy < 2 || iy >= rowsN - 2) continue;
        const d = k * (m[2] * x + m[6] * y + m[10] * z + m[14]);
        const at = iy * cols + ix;
        for (let b = at - cols; b <= at + cols; b += cols)
          for (let q = b - 1; q <= b + 1; q++) {
            if (depth[q] > d) {
              depth[q] = d;
              ids[q] = org.tag;
            }
          }
      }
    }
    for (const a of labels) {
      if (!a.org.obj.visible) continue;
      const p = movePoint(a.point.clone(), motion)
        .applyMatrix4(a.org.obj.matrixWorld)
        .project(camera);
      let best = Infinity,
        tag = a.org.tag,
        px = (w * p.x) / 2,
        py = (-h * p.y) / 2;
      for (let k = 3 * cols; k < ids.length - 3 * cols; k++) {
        if (ids[k] !== tag) continue;
        const x = (((k % cols) + 0.5) / cols - 0.5) * sx,
          y = ((Math.floor(k / cols) + 0.5) / rowsN - 0.5) * sy;
        let score = (x - px) ** 2 + (y - py) ** 2;
        if (score >= best) continue;
        let inner = true;
        for (const step of [1, -1, cols, -cols]) {
          if (ids[k + step] !== tag) {
            inner = false;
            break;
          }
          if (ids[k + step * 2] !== tag) score += 260;
          if (ids[k + step * 3] !== tag) score += 90;
        }
        if (inner && score < best) {
          best = score;
          a.x = x + w * 0.5;
          a.y = y + h * 0.5;
        }
      }
      if (isFinite(best)) rows[a.x > w / 2 ? 1 : 0].push(a);
    }
    rows.forEach((side, index) => {
      const dir = index ? 1 : -1;
      let next = w < 560 ? 74 : 58;
      side.sort((a, b) => a.y - b.y);
      side.forEach(({ x, y, el, org }, j) => {
        const [path, circle, label] = el.children;
        el.style.display = "";
        const yy = Math.min(
            h - 60 - 23 * (side.length - j - 1),
            Math.max(next, y),
          ),
          xx = w / 2 + dir * Math.min(w * 0.33, h * 0.55);
        next = yy + 23;
        path.setAttribute(
          "d",
          "M" +
            x +
            " " +
            y +
            " L" +
            (xx - dir * 12) +
            " " +
            yy +
            " h" +
            dir * 12,
        );
        circle.setAttribute("cx", x);
        circle.setAttribute("cy", y);
        label.setAttribute("x", xx + dir * 6);
        label.setAttribute("y", yy + 4);
        label.setAttribute("text-anchor", index ? "start" : "end");
        label.textContent =
          o.names[org.tag][
            w < 620 || w * 0.5 - Math.min(w * 0.33, h * 0.55) < 102 ? 1 : 0
          ];
      });
    });
  }
  function draw(r, t, o) {
    lastOpt = o;
    const W = canvas.clientWidth,
      H = canvas.clientHeight;
    if (!W || !H) return;
    if (
      canvas.width !== Math.floor(W * renderer.getPixelRatio()) ||
      canvas.height !== Math.floor(H * renderer.getPixelRatio())
    )
      renderer.setSize(W, H, false);
    const c = configAt(r.log, t),
      i = Math.round((t - r.start) / 2),
      val = (k) => r.data[k][i] || 0;
    camera.aspect = W / H;
    camera.position.z =
      ((o.torso ? 800 : o.fullVessels && o.vessels ? 535 : 362) *
        Math.max(1, 1 / camera.aspect)) /
      o.zoom;
    camera.updateProjectionMatrix();
    group.rotation.set(o.pitch, o.yaw, 0, "YXZ");
    group.position.set(
      0,
      o.torso ? 0 : o.fullVessels && o.vessels ? 4 : o.cut !== 220 ? 0 : -17,
      0,
    );
    plane.normal
      .set(
        o.axis === "x" ? -1 : 0,
        o.axis === "y" ? -1 : 0,
        o.axis === "z" ? -1 : 0,
      )
      .applyQuaternion(group.quaternion);
    plane.constant = (o.torso ? 220 : o.cut) - plane.normal.dot(group.position);
    const atrial = [],
      ventricular = [];
    for (const event of r.ev) {
      if (event.t > t) break;
      if (event.t >= t - 720 && !(t >= event.until))
        (event.kind === "p" || event.kind === "af" ? atrial : ventricular).push(
          event,
        );
    }
    const a = atrial.at(-1),
      b = ventricular.at(-1);
    const motion = strain(val, o.motion);
    const local = {};
    for (const { tag, obj, g, m, v, times, fade, deform } of organs) {
      const body = tag === 2,
        ch = tag > 20;
      obj.visible = body
        ? o.torso
        : ch
          ? !o.solo || o.solo === tag
          : o.vessels && !o.solo && (tag !== 12 || o.pulmonary);
      if (!obj.visible) continue;
      deform?.(motion);
      // In A/B the unaffected reference must use the same neutral map scale.
      const showDisease = tag > 30 && !!o.pathology;
      const color = body ? o.bspm : ch && (o.activity || showDisease);
      if (m.vertexColors !== color) {
        m.vertexColors = color;
        m.color.set(color ? 0xffffff : baseColors[tag]);
        m.needsUpdate = true;
      }
      const diminish = !body && !ch && !o.fullVessels && o.cut === 220;
      if (fade) fade.value = diminish ? 1 : 0;
      m.opacity = body
        ? o.bspm
          ? 0.97
          : 0.19
        : o.opacity *
          (o.flow && !o.torso && o.cut === 220
            ? 0.16
            : diminish
              ? tag === 12
                ? 1
                : 0.999
              : 1);
      if (m.transparent !== m.opacity < 1) {
        m.transparent = m.opacity < 1;
        m.needsUpdate = true;
      }
      const faceSide =
        !ch && !body && m.transparent ? T.FrontSide : T.DoubleSide;
      if (m.side !== faceSide) {
        m.side = faceSide;
        m.needsUpdate = true;
      }
      m.depthWrite = body
        ? o.bspm
        : !m.transparent || (diminish && o.opacity === 1 && !o.flow);
      m.clippingPlanes = body ? null : [plane];
      obj.renderOrder = body ? 3 : 0;
      if (body) {
        if (color && (prevMap !== t || previousFrame !== r)) {
          map(r, t, c);
          prevMap = t;
          previousFrame = r;
        }
        continue;
      }
      if (!ch) continue;
      if (!color) continue;
      const events = tag < 30 ? atrial : ventricular;
      const mapped = tag > 30 && r.volume?.surface[tag];
      const arr = g.attributes.color;
      for (let j = 0; j < v.length; j += 3) {
        const x = v[j],
          y = v[j + 1],
          z = v[j + 2];
        let rep,
          u,
          ec = c;
        if (mapped) {
          const id = mapped[j / 3],
            history = r.volume.history[id];
          let index = history.length - 1;
          while (index >= 0 && history[index] > t - r.volume.offset) index--;
          u = index < 0 ? -Infinity : t - r.volume.offset - history[index];
          rep = r.volume.erp[id];
        } else {
          localActivation(
            events,
            r.log,
            t,
            tag,
            x,
            y,
            z,
            times[(j / 3) * 2],
            times[(j / 3) * 2 + 1],
            local,
          );
          u = local.age;
          rep = local.recovery;
          ec = local.config ?? c;
        }
        // Blend transitions over a few milliseconds to keep wavefronts continuous.
        let hue = neutral,
          other = hot,
          q = 0;
        if (u >= 0) {
          hue = hot;
          other = active;
          q = clamp((u - 5) / 13);
        }
        if (u > rep - 43) {
          hue = active;
          other = recover;
          q = clamp((u - rep + 43) / 28);
        }
        if (u > rep + 10) {
          hue = recover;
          other = neutral;
          q = clamp((u - rep - 10) / 40);
        }
        q = q * q * (3 - 2 * q);
        let red = hue.r + (other.r - hue.r) * q,
          green = hue.g + (other.g - hue.g) * q,
          blue = hue.b + (other.b - hue.b) * q;
        if (showDisease) {
          const region = diseaseAt(tag, x, y, z, c),
            weight = hypertrophyAt(tag, x, y, z, c);
          const fraction = Math.min(1, Math.abs(weight));
          red = 0.055 + fraction * (weight >= 0 ? 0.87 : 0.08);
          green = 0.105 + fraction * 0.32;
          blue = 0.175 + fraction * (weight >= 0 ? -0.09 : 0.74);
          if (region > 0) {
            const rim = 4 * region * (1 - region);
            red =
              red * (1 - region) +
              (c.lesion === 2 ? 0.32 : 1) * region +
              0.55 * rim;
            green = green * (1 - region) + 0.09 * region + 0.21 * rim;
            blue =
              blue * (1 - region) + (c.lesion === 2 ? 0.78 : 0.08) * region;
          }
        } else if (tag > 30 && ec.lesion === 2) {
          const scar = diseaseAt(tag, x, y, z, ec);
          red += (0.22 - red) * scar;
          green += (0.095 - green) * scar;
          blue += (0.38 - blue) * scar;
        }
        arr.setXYZ(j / 3, red, green, blue);
      }
      arr.needsUpdate = true;
    }
    probe.visible = !!o.probe && !!r.volume;
    if (probe.visible) {
      const org = organs.find((x) => x.tag === o.probe.tag);
      probe.position
        .fromBufferAttribute(org.g.attributes.position, o.probe.vertex)
        .multiply(org.obj.scale);
    }
    origin.visible =
      !o.torso &&
      (!o.solo || o.solo === (c.focus ? 35 : 34)) &&
      (c.extra === 2 || c.rh === 3);
    origin.position.fromArray(c.origin ?? [c.focus ? 44 : -19, -22, 18]);
    movePoint(origin.position, motion);
    const showWires = !o.pathology && o.wires && !o.solo && !o.torso;
    for (const obj of [
      ...nodes,
      ...wires.flatMap((w) => [w.line, w.dot]),
      ...vessels,
      origin,
    ])
      obj.material.clippingPlanes = [plane];
    nodes.forEach((dot, j) => {
      dot.visible = showWires;
      if (showWires)
        movePoint(
          dot.position.fromArray([paths[0][0], paths[2][0], paths[2][2]][j]),
          motion,
        );
    });
    const progress = showWires ? pathProgress(r, t, a, b) : null;
    const branch =
      b?.kind === "v" && progress?.ventricular != null ? r.log[b.idx].c : c;
    wires.forEach(({ line, path, dot }, j) => {
      const blocked =
        (j === 3 && !branch.r) ||
        (j >= 4 && !branch.l) ||
        (j === 5 && branch.fasc === 1) ||
        (j === 6 && branch.fasc === 2);
      const u =
        j < 2
          ? progress?.atrial
          : j === 2
            ? progress?.av
            : progress?.ventricular;
      line.visible = showWires;
      if (showWires) line.userData.deform(motion);
      line.material.color.set(
        blocked ? 0xff395c : u != null ? 0xffce52 : 0x8de4f0,
      );
      dot.visible = showWires && !blocked && u != null;
      if (dot.visible) movePoint(dot.position.copy(path.getPointAt(u)), motion);
    });
    vessels.forEach((obj) => {
      obj.visible = o.coronary && !o.solo && !o.torso;
      if (obj.visible) obj.userData.deform(motion);
    });
    pins.forEach((obj, j) => {
      obj.visible = o.torso && (j < 10 || j === o.pin || o.extended);
      obj.position.fromArray(c.pos[j]);
      obj.material.color.set(j === o.pin ? 0xffffff : 0xffb534);
      obj.scale.setScalar(j === o.pin ? 1.6 : 1);
    });
    const d = new T.Vector3(val(20), val(21), val(22));
    arrow.visible = o.vector && d.length() > 0.02;
    if (arrow.visible) {
      arrow.setLength(42 + 36 * Math.min(1, d.length()), 9, 6);
      arrow.setDirection(d.normalize());
    }
    sections(o);
    blood(r, t, o, motion);
    renderer.render(scene, camera);
    annotate(o, W, H, motion);
  }
  return {
    draw,
    dispose() {
      scene.traverse((x) => {
        if (x.isInstancedMesh) x.dispose();
        x.geometry?.dispose();
        x.material?.dispose();
      });
      overlayNames.remove();
      renderer.dispose();
      renderer.forceContextLoss();
      table = null;
    },
  };
}
