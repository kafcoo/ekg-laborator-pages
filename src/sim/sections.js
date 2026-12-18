import * as T from "./three.js";

// A separate stencil bit for each tissue prevents intersections of adjacent
// chambers from cancelling. An odd crossing count through the retained half
// denotes tissue at the slice, an even count denotes a cavity or empty space.
const tissue = {
  21: 0xf6a093,
  23: 0xd88787,
  34: 0xe78476,
  35: 0xf18a76,
  10: 0xa2b4cb,
  12: 0xacb9ce,
  13: 0xf5b3a5,
};

// Only the exposed face is textured. The shader is a material cue and does
// not represent measured myocardial fibre directions.
function cutSurface(tag, bit) {
  const material = new T.MeshStandardMaterial({
    color: tissue[tag] ?? 0xe49d8a,
    roughness: 0.79,
    metalness: 0,
    stencilWrite: true,
    stencilWriteMask: 0,
    stencilFunc: T.EqualStencilFunc,
    stencilRef: bit,
    stencilFuncMask: bit,
  });
  material.emissive.copy(material.color).multiplyScalar(0.13);
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec2 sectionPoint;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n sectionPoint = position.xy;",
      );
    shader.fragmentShader =
      "varying vec2 sectionPoint;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
      vec2 p = sectionPoint;
      float weave = 2.45 * p.x + 3.8 * p.y + 1.8 * sin(0.26 * p.x + 0.22 * p.y);
      float band = sin(weave) * (1.0 - smoothstep(1.0, 3.0, fwidth(weave)));
      float fleck = sin(0.77 * p.x + 0.62 * p.y) * cos(1.37 * p.y - 0.5 * p.x);
      diffuseColor.rgb *= 0.93 + 0.09 * band + 0.07 * fleck;`,
      );
  };
  return material;
}

export function createSections(group, organs, plane, renderer) {
  const gl = renderer.getContext();
  const bits = gl.getParameter(gl.STENCIL_BITS);
  if (!bits) return () => {};
  const face = new T.PlaneGeometry(460, 460);
  const localPlane = new T.Plane();
  const inverse = new T.Matrix4();
  const direction = new T.Vector3(0, 0, 1);
  const outward = new T.Vector3();
  const sections = organs
    .filter(({ tag }) => tag !== 2)
    .slice(0, bits)
    .map(({ tag, obj }, index) => {
      const bit = 1 << index;
      // The mask inherits the animated tissue's complete transform and uses
      // its actual geometry; no CPU triangulation or per-frame mesh allocation.
      const parity = new T.Mesh(
        obj.geometry,
        new T.MeshBasicMaterial({
          colorWrite: false,
          depthWrite: false,
          depthTest: false,
          side: T.DoubleSide,
          clippingPlanes: [plane],
          stencilWrite: true,
          stencilWriteMask: bit,
          stencilFunc: T.AlwaysStencilFunc,
          stencilZPass: T.InvertStencilOp,
        }),
      );
      parity.renderOrder = -100;
      parity.visible = false;
      obj.add(parity);
      const cap = new T.Mesh(face, cutSurface(tag, bit));
      cap.visible = false;
      cap.renderOrder = 1;
      group.add(cap);
      return { obj, parity, cap };
    });

  return function updateSections(o) {
    const slicing = !o.torso && o.cut !== 220;
    if (slicing) {
      // Transform the actual clipping plane back into the heart frame, so
      // the exposed face remains fixed under camera rotations and translations.
      group.updateWorldMatrix(true, false);
      localPlane
        .copy(plane)
        .applyMatrix4(inverse.copy(group.matrixWorld).invert());
      outward.copy(localPlane.normal).negate();
    }
    for (const { obj, parity, cap } of sections) {
      parity.visible = cap.visible = slicing && obj.visible;
      if (!cap.visible) continue;
      localPlane.coplanarPoint(cap.position);
      cap.quaternion.setFromUnitVectors(direction, outward);
      cap.material.opacity = obj.material.opacity;
      cap.material.transparent = obj.material.transparent;
      cap.material.depthWrite = !obj.material.transparent;
    }
  };
}
