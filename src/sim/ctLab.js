import * as T from "./three.js";
import {
  ctGraph as graph,
  simulateCtNetwork,
  ctActivationAt,
  CT_NETWORK_DEFAULTS as base,
} from "./ctNetwork.js";
import { ctSignals, ctStep } from "./ctSignal.js";
import { leads } from "./model.js";
import { download } from "./library.js";

function scene(canvas, model, select, signal) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  const world = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 500);
  camera.position.z = 220;
  const body = new T.Group(),
    tissue = new T.Group(),
    shell = new T.Group();
  world.add(body);
  body.add(tissue, shell);
  tissue.position.fromArray(graph.centre).multiplyScalar(-1);
  shell.position.copy(tissue.position);
  const rest = new T.Quaternion().setFromUnitVectors(
    new T.Vector3(...graph.longAxis).normalize(),
    new T.Vector3(0, 0, 1),
  );
  body.quaternion.copy(rest);
  for (const [tag, v, f] of model.parts) {
    if (tag !== 35 && tag !== 34) continue;
    const mesh = new T.BufferGeometry();
    mesh.setIndex(new T.BufferAttribute(f, 1));
    mesh.setAttribute("position", new T.BufferAttribute(v, 3));
    mesh.computeVertexNormals();
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        tint: { value: new T.Color(tag === 35 ? 0xff7f89 : 0x709dcc) },
      },
      vertexShader:
        "varying vec3 n;void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 n;uniform vec3 tint;void main(){float a=abs(normalize(n).z);gl_FragColor=vec4(tint,0.038+0.20*pow(1.-a,2.));\n#include <colorspace_fragment>\n}`,
    });
    shell.add(new T.Mesh(mesh, mat));
  }
  const geo = new T.BufferGeometry(),
    color = new T.BufferAttribute(new Float32Array(graph.points.length * 3), 3);
  geo.setAttribute(
    "position",
    new T.Float32BufferAttribute(graph.points.flat(), 3),
  );
  geo.setAttribute("color", color);
  const points = new T.Points(
    geo,
    new T.PointsMaterial({
      vertexColors: true,
      size: 3.1,
      sizeAttenuation: false,
    }),
  );
  tissue.add(points);
  const lines = geo.clone();
  lines.setAttribute("color", color);
  lines.setIndex(graph.edges.flat());
  tissue.add(
    new T.LineSegments(
      lines,
      new T.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.66,
      }),
    ),
  );
  const gate = geo.clone();
  gate.setIndex(graph.gateEdges.flat());
  const scar = new T.LineSegments(
    gate,
    new T.LineBasicMaterial({
      color: 0xffffff,
      depthTest: false,
      transparent: true,
    }),
  );
  scar.renderOrder = 5;
  tissue.add(scar);
  function marker(radius, color, wireframe) {
    const dot = new T.Mesh(
      new T.SphereGeometry(radius, 16, 12),
      new T.MeshBasicMaterial({
        color,
        wireframe,
        transparent: true,
        depthTest: false,
      }),
    );
    dot.renderOrder = 7;
    tissue.add(dot);
    return dot;
  }
  const source = marker(1.05, 0xffffff, true),
    probe = marker(0.64, 0x21c8ff, false);
  source.position.fromArray(graph.points[graph.stimulus]);
  const colors = [0x39857e, 0xffdb77, 0xde5586, 0xffa4c5].map(
    (x) => new T.Color(x),
  );
  let zoom = 1,
    drag = null;
  function render() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    if (
      renderer.domElement.width !== Math.floor(w * renderer.getPixelRatio()) ||
      renderer.domElement.height !== Math.floor(h * renderer.getPixelRatio())
    )
      renderer.setSize(w, h, false);
    const y = zoom === 1 ? Math.max(58, (70 * h) / w) : 26 * Math.max(1, h / w);
    camera.position.x = zoom === 1 ? -12 : 0;
    camera.position.y = zoom === 1 ? 6 : 0;
    camera.top = y;
    camera.bottom = -y;
    camera.right = (y * w) / h;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    renderer.render(world, camera);
  }
  const ray = new T.Raycaster();
  ray.params.Points.threshold = 1;
  canvas.onpointerdown = (e) => {
    drag = [e.clientX, e.clientY, 0];
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!drag) return;
    const x = e.clientX - drag[0],
      y = e.clientY - drag[1];
    drag = [e.clientX, e.clientY, drag[2] + Math.hypot(x, y)];
    body.rotateOnWorldAxis(new T.Vector3(0, 1, 0), x * 0.01);
    body.rotateOnWorldAxis(new T.Vector3(1, 0, 0), y * 0.01);
    render();
  };
  canvas.onpointerup = (e) => {
    if (drag && drag[2] < 5) {
      const box = canvas.getBoundingClientRect();
      ray.setFromCamera(
        {
          x: (2 * (e.clientX - box.left)) / box.width - 1,
          y: 1 - (2 * (e.clientY - box.top)) / box.height,
        },
        camera,
      );
      const hit = ray
        .intersectObject(points)
        .sort((a, b) => a.distanceToRay - b.distanceToRay)[0];
      if (hit) select(hit.index);
    }
    drag = null;
  };
  canvas.onpointercancel = () => {
    drag = null;
  };
  const observer = new ResizeObserver(render);
  observer.observe(canvas);
  signal.addEventListener(
    "abort",
    () => {
      observer.disconnect();
      world.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
      renderer.dispose();
      renderer.forceContextLoss();
    },
    { once: true },
  );
  return {
    reset() {
      body.quaternion.copy(rest);
      render();
    },
    detail(on) {
      zoom = on ? 1.87 : 1;
      shell.visible = !on;
      points.material.size = on ? 5 : 3.1;
      render();
    },
    draw(r, time, id) {
      for (let j = 0; j < graph.points.length; j++) {
        const age = time - ctActivationAt(r, j, time);
        const c = colors[age < 15 ? 1 : age < r.erp[j] ? 2 : 0];
        color.setXYZ(j, c.r, c.g, c.b);
      }
      color.needsUpdate = true;
      scar.visible = r.cut != null && time >= r.cut;
      probe.position.fromArray(graph.points[id]);
      render();
    },
  };
}

export function mountCtLab(root, tr, model, signal) {
  const q = (s) => root.querySelector(s),
    fmt = (x, n = 1) => x.toFixed(n).replace(".", tr(",", "."));
  const modes = [
    tr("Jen S1", "S1 only"),
    tr("S1 + S2", "S1 + S2"),
    tr("Přerušení", "Interruption"),
  ];
  const opts = [
    ["s2", "S1 → S2", 100, 310, 5],
    ["baseErp", tr("Základní ERP", "Base ERP"), 100, 260, 5],
    ["gradient", tr("Prodloužení ERP", "Extra ERP"), 0, 150, 5],
    ["speed", tr("Rychlost vedení", "Conduction speed"), 0.2, 0.65, 0.05],
    ["cut", tr("Čas přerušení", "Interruption time"), 250, 1350, 10],
  ];
  root.innerHTML = `<header><div><small>KCL TORSO 3 · ${graph.points.length} ${tr("UZLŮ", "NODES")} · ${graph.edges.length} ${tr("HRAN", "EDGES")}</small>
 <h2>${tr("Vzruch na vnitřní stěně levé komory", "Excitation on the left ventricular inner wall")}</h2></div><button data-reset>${tr("Obnovit hodnoty", "Restore defaults")}</button></header>
 <div class="labSwitch">${modes.map((l, i) => `<button data-mode="${i}">${l}</button>`).join("")}</div>
 <div class="ctRows"><div class="ctView"><div class="ctCamera"><button data-rotate>↺ ${tr("Pohled", "View")}</button><button data-detail aria-pressed="false">${tr("Detail pásu", "Strip detail")}</button></div>
 <canvas aria-label="${tr("Otočná CT síť obou komor", "Rotatable CT mesh of both ventricles")}"></canvas>
 <div class="loopKey">${[tr("Připravená", "Ready"), tr("Čelo", "Front"), tr("Refrakterní", "Refractory"), tr("Podnět", "Stimulus"), tr("Sonda", "Probe")].map((l, i) => `<span><i style="background:${["#39857e", "#ffdb77", "#de5586", "#fff", "#21c8ff"][i]}"></i>${l}</span>`).join("")}</div>
 <div class="loopTransport"><button data-play></button><button data-start aria-label="${tr("Začátek", "Start")}">↺</button><input data-time type="range" min="0" max="${base.duration}" step="2" aria-label="${tr("Čas CT simulace", "CT time")}"><output></output></div>
 <small>${tr("Tažením otáčej. Klikni na uzel pásu pro časy jeho aktivací.", "Drag to rotate. Select a strip node for its activation times.")}</small>
 <p class="ctProbe"></p></div>
 <div class="loopControls"><p class="loopExplain"></p>${opts.map(([key, title, min, max, step]) => `<label>${title}<output></output><input type="range" data-param="${key}" min="${min}" max="${max}" step="${step}" value="${base[key]}"></label>`).join("")}
 <div class="loopEvents"></div><small>${tr("Časy událostí jsou v ms. Kurzor skočí na nejbližší následující vzorek po 2 ms.", "Event times in ms. The cursor moves to the first 2 ms sample at or after the event.")}</small></div></div>
 <section class="ctLeads"><header><b>${tr("Příspěvek pásu do 12 svodů", "Strip contribution to 12 leads")}</b>
 <label>${tr("Přenos", "Field")} <select><option value="0">${tr("Výchozí", "Baseline")}</option><option value="1">${tr("Upravený vpředu", "Adjusted anteriorly")}</option><option value="2">${tr("Upravený i po straně","Adjusted anteriorly and laterally")}</option></select></label><button data-csv>↓ CSV</button></header>
 <div class="ctMini">${leads
   .slice(0, 12)
   .map(
     (l, i) =>
       `<button data-k="${i}">${l}<svg viewBox="0 0 124 32" preserveAspectRatio="none"></svg></button>`,
   )
   .join("")}</div>
 <svg class="ctFull" role="img"></svg><output></output>
 <p>${tr("Kliknutím na křivku posuneš čas i ve 3D. Svislé čáry označují návraty do místa stimulace. Všechny svody mají společné relativní měřítko.", "Click the trace to seek in 3D. Vertical lines mark returns to the stimulation site. All leads share a relative scale.")}</p></section>
 <details><summary>${tr("Co přesně se počítá", "What is being computed")}</summary><p>${tr("Aktivace probíhá jen v pásu širokém 4,4 mm. Průchod po každé hraně závisí na její délce, rychlosti a místní refrakteritě. Změny ERP a přerušení jsou zadané experimentálně. Průsvitné komory slouží k orientaci.", "Only the 4.4 mm strip conducts. Traversal depends on edge length, speed and local refractoriness. ERP changes and interruption are experimental settings. The translucent chambers provide anatomical context.")}</p>
 <p>${tr("Rozdíl zjednodušeného stavu sousedních uzlů tvoří dipól ve směru hrany. Z potenciálů na výchozích elektrodách vznikají svody. Amplituda nemá kalibraci v mV. Chybí zbytek myokardu, skutečné membránové proudy a mechanika. Experiment má vlastní čas a nemění hlavní pokus. Hodnoty ERP a rychlosti jsou zvolené pro názornost a mezi pokusy se liší.", "Differences in the simplified state of adjacent nodes form edge dipoles. Potentials at default electrodes give the leads. Amplitudes are uncalibrated. The rest of the myocardium, membrane currents and mechanics are omitted. The experiment has its own clock and does not change the main experiment. ERP and conduction-speed values are chosen for clarity and differ between experiments.")}</p>
 <a href="https://doi.org/10.5281/zenodo.7253863" target="_blank" rel="noopener">Qian &amp; Bishop · KCL Torso 3 · CC BY 4.0</a></details>`;
  let mode = 1,
    time = 280,
    probe = graph.markers[1],
    lead = 1,
    playing = 0,
    last = 0,
    elapsed = 0,
    detail = false,
    r,
    traces;
  const view = scene(
    q("canvas"),
    model,
    (id) => {
      probe = id;
      paint();
    },
    signal,
  );
  const play = q("[data-play]"),
    slider = q("[data-time]"),
    big = q(".ctFull");
  function stop() {
    cancelAnimationFrame(playing);
    playing = 0;
    play.textContent = tr("▶ 0,25×", "▶ 0.25×");
  }
  function paint() {
    slider.value = time;
    q(".loopTransport output").textContent = time + " ms";
    q(".ctProbe").textContent =
      tr("Uzel ", "Node ") +
      graph.sourceIds[probe] +
      " · ERP " +
      fmt(r.erp[probe]) +
      " ms · " +
      tr("Aktivace ", "Activations ") +
      (r.histories[probe].map((x) => fmt(x)).join(" / ") || "—") +
      " ms";
    view.draw(r, time, probe);
    big
      .querySelector("line")
      .setAttribute("x1", 30 + (time / base.duration) * 800);
    big
      .querySelector("line")
      .setAttribute("x2", 30 + (time / base.duration) * 800);
    q(".ctLeads output").textContent =
      leads[lead] +
      " · " +
      time +
      " ms · " +
      fmt(1000 * traces[lead][time / 2], 3) +
      tr(" rel. j.", " rel. units");
  }
  function chart() {
    const scale =
      Math.max(0.005, ...traces.map((row) => Math.max(...row.map(Math.abs)))) *
      1.04;
    const path = (row, w, h, x0, y0) =>
      Array.from(
        row,
        (y, i) =>
          (i ? "L" : "M") +
          (x0 + (i * w) / (row.length - 1)).toFixed(2) +
          " " +
          (y0 - (h * y) / scale).toFixed(2),
      ).join("");
    for (const b of root.querySelectorAll("[data-k]")) {
      const k = +b.dataset.k;
      b.setAttribute("aria-pressed", k === lead);
      b.querySelector("svg").innerHTML =
        `<path d="${path(traces[k], 124, 15, 0, 16)}"/>`;
    }
    big.setAttribute("viewBox", "0 0 860 174");
    big.setAttribute("aria-label", leads[lead] + " · ms");
    big.innerHTML = `<g stroke="#324960"><path d="M30 74H830"/>${[0, 400, 800, 1200, 1600].map((t) => `<path d="M${30 + t / 2} 7V144"/><text x="${30 + t / 2}" text-anchor="middle" y="165" stroke="none" fill="#c6d9eb">${t}</text>`).join("")}</g>
 ${r.returns.map((t) => `<path d="M${30 + t / 2} 7V144" stroke="#dc7ba3" stroke-dasharray="4 5"/>`).join("")}
 <path d="${path(traces[lead], 800, 65, 30, 74)}" stroke="#74e4ce" stroke-width="2.4" fill="none"/><line stroke="#ffe18b" stroke-width="2" y1="5" y2="145"/>`;
    paint();
  }
  function seek(t) {
    stop();
    time = Math.max(0, Math.min(base.duration, 2 * Math.ceil(t / 2)));
    paint();
  }
  function refresh() {
    stop();
    const options = {};
    for (const [k] of opts) {
      const el = q('[data-param="' + k + '"]');
      options[k] = +el.value;
      el.parentElement.hidden =
        (k === "cut" && mode !== 2) || (k === "s2" && mode === 0);
      el.parentElement.querySelector("output").textContent =
        k === "speed" ? fmt(options[k], 2) + " m/s" : options[k] + " ms";
    }
    if (mode !== 2) options.cut = null;
    if (!mode) options.s2 = null;
    r = simulateCtNetwork(options);
    traces = ctSignals(r, +q("select").value);
    for (const b of root.querySelectorAll("[data-mode]"))
      b.setAttribute("aria-pressed", +b.dataset.mode === mode);
    q(".loopExplain").textContent =
      tr("Návraty po úplném oběhu", "Returns after a full lap") +
      " · " +
      r.returns.length +
      tr(" / 1,6 s. ", " / 1.6 s. ") +
      (r.stimuli[1]?.captured === false
        ? tr("S2 je blokovaný.", "S2 is blocked.")
        : mode === 2 && r.blocks.some((b) => b.reason === "cut")
          ? tr(
              "První vlna dorazila k přerušení v čase ",
              "First wave reached the interruption at ",
            ) +
            fmt(r.blocks.find((b) => b.reason === "cut").time) +
            " ms."
          : mode === 0
            ? tr(
                "Jedna stimulace, šíření oběma směry.",
                "One stimulus launches two fronts.",
              )
            : tr(
                "Změň odstup S2 nebo místní ERP a porovnej výsledek.",
                "Change S2 timing or local ERP and compare.",
              ));
    const marks = [
      ...r.stimuli.map((s) => [s.time, s.label]),
      ...r.returns.map((t, i) => [t, tr("Návrat ", "Return ") + (i + 1)]),
    ];
    if (r.cut != null) marks.push([r.cut, tr("Přerušení", "Cut")]);
    q(".loopEvents").innerHTML = marks
      .sort((a, b) => a[0] - b[0])
      .map(([t, n]) => `<button data-jump="${t}">${n} · ${fmt(t)}</button>`)
      .join("");
    chart();
  }
  function tick(now) {
    elapsed += Math.max(0, Math.min(120, now - last)) / 4;
    time = Math.min(base.duration, 2 * Math.round(elapsed / 2));
    last = now;
    paint();
    if (time >= base.duration) stop();
    else playing = requestAnimationFrame(tick);
  }
  root.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.mode != null) {
      mode = +b.dataset.mode;
      refresh();
    } else if (b.hasAttribute("data-reset")) {
      for (const [k] of opts) q('[data-param="' + k + '"]').value = base[k];
      mode = 1;
      q("select").value = 0;
      probe = graph.markers[1];
      lead = 1;
      time = 280;
      detail = false;
      q("[data-detail]").setAttribute("aria-pressed", "false");
      view.detail(false);
      view.reset();
      refresh();
    } else if (b.dataset.jump != null) seek(+b.dataset.jump);
    else if (b.dataset.k != null) {
      lead = +b.dataset.k;
      chart();
    } else if (b.hasAttribute("data-detail")) {
      detail = !detail;
      b.setAttribute("aria-pressed", detail);
      view.detail(detail);
    } else if (b.hasAttribute("data-rotate")) view.reset();
    else if (b.hasAttribute("data-start")) seek(0);
    else if (b === play) {
      if (playing) stop();
      else {
        if (time >= base.duration) time = 0;
        elapsed = time;
        last = performance.now();
        play.textContent = "Ⅱ";
        playing = requestAnimationFrame(tick);
      }
    } else if (b.hasAttribute("data-csv"))
      download(
        "CT-12.csv",
        [
          "time_ms," +
            leads
              .slice(0, 12)
              .map((l) => l + "_relative")
              .join(","),
          ...Array.from(traces[0], (_, i) =>
            [
              i * ctStep,
              ...traces.map((row) => (row[i] * 1000).toFixed(7)),
            ].join(","),
          ),
        ].join("\n"),
        "text/csv",
      );
  };
  for (const el of root.querySelectorAll("[data-param]")) el.oninput = refresh;
  q("select").onchange = () => {
    traces = ctSignals(r, +q("select").value);
    chart();
  };
  slider.oninput = () => seek(+slider.value);
  big.onclick = (e) => {
    const p = big.createSVGPoint();
    p.x = e.clientX;
    p.y = e.clientY;
    seek((p.matrixTransform(big.getScreenCTM().inverse()).x - 30) * 2);
  };
  signal.addEventListener("abort", stop, { once: true });
  refresh();
  return {
    show(on) {
      if (!on) stop();
      else paint();
    },
  };
}
