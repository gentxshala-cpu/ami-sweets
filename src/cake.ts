import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { StageObject } from "../parts/ObjectStage";

export type Kind = "monaco" | "rafaello" | "karrota";
type Slice = { group: THREE.Group; angle: number; out: number; vel: number; home: number };
export type Cake = StageObject & { cut: (n: number, kind: Kind) => void };
const R = 2, OUT = 0.8, GAP = 0.03;

let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const sector = (r: number, a: number, inner = 0) => {
  const s = new THREE.Shape(), m = a / 2;
  // absarc drops a lone moveTo, so draw the first edge by hand.
  s.moveTo(Math.cos(-m) * inner, Math.sin(-m) * inner);
  s.lineTo(Math.cos(-m) * r, Math.sin(-m) * r);
  s.absarc(0, 0, r, -m, m, false);
  if (inner) s.absarc(0, 0, inner, m, -m, true); else s.lineTo(0, 0);
  return s;
};
const slab = (shape: THREE.Shape, h: number, y: number) => {
  const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 24 });
  g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
  return g;
};

// Pores and crumbs for every cut face.
const grain = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const x = c.getContext("2d")!; x.fillStyle = "#999"; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const v = rnd() * 255 | 0; x.fillStyle = `rgba(${v},${v},${v},.5)`;
    x.beginPath(); x.arc(rnd() * 256, rnd() * 256, 0.6 + rnd() * 3, 0, 7); x.fill();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.9, 0.9);
  return t;
})();
const mat = (color: string, roughness: number, bump = 0, clearcoat = 0) =>
  new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat, clearcoatRoughness: 0.2, bumpMap: bump ? grain : null, bumpScale: bump });
const M = {
  cocoa: mat("#43200f", 1, 9), vanilla: mat("#d9ab6e", 1, 8), white: mat("#f6e6c4", 1, 6),
  cream: mat("#fff6e6", 0.65, 1.5), nutcream: mat("#dcc3a0", 0.85, 5), glaze: mat("#32120a", 0.16, 0, 1),
  crumb: mat("#e9ad3f", 0.8, 3), base: mat("#a8703a", 1, 9), walnut: mat("#8f5c33", 0.6, 4), coconut: mat("#fffdf6", 0.8),
  pink: mat("#e6a4bc", 0.25, 0, 1),
};

// Crumbs sprinkled over one slice, kept inside its edges.
const sprinkle = (a: number, count: number, y: number, size: number, flat: boolean, from = 0.1, to = R) => {
  const bits: THREE.BufferGeometry[] = [];
  for (let i = 0; i < count; i++) {
    const r = Math.sqrt(from * from + rnd() * (to * to - from * from)), s = size * (0.5 + rnd());
    const g = new THREE.OctahedronGeometry(s, 0);
    if (flat) g.scale(1.9, 0.3, 0.5);
    g.rotateX(rnd() * (flat ? 0.5 : 6)); g.rotateY(rnd() * 6);
    const edge = Math.max(0, a / 2 - s / r), b = (rnd() * 2 - 1) * edge;
    g.translate(Math.cos(b) * r, y + s * 0.25, -Math.sin(b) * r);
    bits.push(g);
  }
  return mergeGeometries(bits);
};
const walnut = (() => {
  const g = new THREE.SphereGeometry(0.2, 40, 26), p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const x = v.x / 0.2, z = v.z / 0.2;
    const folds = Math.sin(x * 9 + Math.sin(z * 7) * 1.6) * Math.cos(z * 8 + x * 3) * 0.12;
    const seam = -0.3 * Math.exp(-(z * z) / 0.02);
    v.multiplyScalar(1 + folds + (v.y > 0 ? seam : 0));
    p.setXYZ(i, v.x * 1.2, Math.max(v.y, -0.03) * 0.75, v.z);
  }
  g.computeVertexNormals();
  return g;
})();

// The exact heart from Ami's logo file, as a little solid sign.
const heart = (() => {
  const outer = "390.047,7.226 395.128,6.523 399.083,9.634 403.945,10.071 411.269,10.729 416.452,4.866 423.701,10.399 425.780,11.986 427.389,14.219 428.232,16.693 433.133,31.062 425.239,45.736 413.257,53.676 409.905,55.898 405.702,58.654 401.575,58.906 393.304,59.412 382.456,47.695 378.520,41.257 370.994,28.948 373.242,9.552 390.047,7.226";
  const inner = "388.893,16.113 398.971,13.122 398.842,30.014 404.624,27.824 407.697,26.660 409.005,22.074 410.979,19.701 417.828,11.469 430.323,21.212 418.004,38.343 410.968,48.127 400.620,54.707 390.508,44.659 388.153,42.319 386.027,39.589 384.700,36.527 382.138,30.616 380.937,18.474 388.893,16.113";
  const trace = <T extends THREE.Path>(path: T, d: string) => {
    const p = d.split(" ").map(q => { const [x, y] = q.split(",").map(Number); return [(x - 402) / 58, (59 - y) / 58]; });
    path.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i + 2 < p.length; i += 3) path.bezierCurveTo(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], p[i + 2][0], p[i + 2][1]);
    return path;
  };
  const s = trace(new THREE.Shape(), outer); s.holes.push(trace(new THREE.Path(), inner));
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 4, curveSegments: 16 });
  g.translate(0, 0, -0.035); g.scale(0.5, 0.5, 0.5);
  const m = new THREE.Mesh(g, M.pink); m.castShadow = true;
  return m;
})();

const layers: Record<Kind, [THREE.Material, number][]> = {
  monaco: [[M.base, 0.2], [M.nutcream, 0.36], [M.vanilla, 0.13], [M.nutcream, 0.36], [M.glaze, 0.09]],
  rafaello: [[M.white, 0.28], [M.cream, 0.12], [M.white, 0.28], [M.cream, 0.12], [M.white, 0.28], [M.cream, 0.12]],
  karrota: [[M.cocoa, 0.3], [M.cream, 0.05], [M.cocoa, 0.3], [M.cream, 0.05], [M.cocoa, 0.3], [M.cream, 0.15]],
};

export function makeCake(): Cake {
  const root = new THREE.Group();
  root.rotation.y = -0.95;
  const turned = (pts: number[][], m: THREE.Material) => {
    const o = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 96), m);
    o.castShadow = o.receiveShadow = true; root.add(o);
  };
  turned([[0, 0], [1.15, 0], [1.2, 0.08], [1.05, 0.3], [0.75, 0.48], [0.6, 0.6], [0, 0.6]], new THREE.MeshPhysicalMaterial({ color: "#4a2614", roughness: 0.4, clearcoat: 0.5 }));
  turned([[0, 0.6], [2.7, 0.6], [2.8, 0.63], [2.82, 0.76], [2.78, 0.8], [0, 0.8]], new THREE.MeshStandardMaterial({ color: "#d5d8dc", metalness: 0.9, roughness: 0.32 }));
  turned([[0, 0.8], [2.28, 0.8], [2.28, 0.83], [0, 0.83]], new THREE.MeshStandardMaterial({ color: "#d9b27a", metalness: 0.5, roughness: 0.45 }));
  const body = new THREE.Group(); body.position.y = 0.83; root.add(body);
  let slices: Slice[] = [], trash: THREE.BufferGeometry[] = [], top = 0;

  const pull = (s: Slice) => { s.home = OUT; heart.position.set(1.0, top + 0.1, 0); s.group.add(heart); };

  const cake: Cake = {
    root,
    cut(n, kind) {
      body.clear(); trash.forEach(g => g.dispose());
      trash = []; slices = []; seed = 7;
      const a = (Math.PI * 2) / n, parts: [THREE.BufferGeometry, THREE.Material][] = [];
      let h = 0;
      for (const [m, t] of layers[kind]) { parts.push([slab(sector(m === M.glaze ? R + 0.03 : R, a), t, h), m]); h += t; }
      if (kind === "monaco") {
        parts.push([sprinkle(a, Math.ceil(420 / n), 0.02, 0.045, false, R, R + 0.07), M.base]);
        const nuts = Math.max(1, Math.round(13 / n));
        for (let i = 0; i < nuts; i++) {
          const b = ((i + 0.5) / nuts - 0.5) * a, g = walnut.clone();
          g.rotateY(0.5 + i * 1.3); g.translate(Math.cos(b) * 1.62, h + 0.03, -Math.sin(b) * 1.62);
          parts.push([g, M.walnut]);
        }
      } else if (kind === "rafaello") {
        parts.push([slab(sector(R + 0.07, a, R), h, 0), M.cream], [sprinkle(a, Math.ceil(1100 / n), h, 0.04, true), M.coconut]);
        const ball = new THREE.SphereGeometry(0.2, 28, 18); ball.translate(1.6, h + 0.16, 0);
        const fuzz: THREE.BufferGeometry[] = [];
        for (let i = 0; i < 70; i++) {
          const v = new THREE.Vector3(rnd() - 0.5, rnd() - 0.4, rnd() - 0.5).normalize().multiplyScalar(0.2);
          const g = new THREE.OctahedronGeometry(0.03, 0); g.scale(1.7, 0.4, 0.5); g.rotateY(rnd() * 6); g.rotateZ(rnd() * 6);
          g.translate(v.x + 1.6, v.y + h + 0.16, v.z); fuzz.push(g);
        }
        parts.push([ball, M.cream], [mergeGeometries(fuzz), M.coconut]);
      } else parts.push([sprinkle(a, Math.ceil(1500 / n), h, 0.055, false), M.crumb]);
      top = h;
      trash = parts.map(p => p[0]);
      for (let i = 0; i < n; i++) {
        const group = new THREE.Group();
        for (const [g, m] of parts) { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; group.add(o); }
        group.rotation.y = i * a; body.add(group);
        slices.push({ group, angle: i * a, out: 0, vel: 4, home: GAP });
      }
      pull(slices[0]);
      cake.wake?.();
    },
    tap(hit) {
      const s = slices.find(q => q.group === hit.parent);
      if (!s) return;
      if (s.home === OUT) s.home = GAP; else { slices.forEach(q => (q.home = GAP)); pull(s); }
      cake.wake?.();
    },
    tick(dt, reduced) {
      let busy = false;
      for (const s of slices) {
        if (reduced) { s.out = s.home; s.vel = 0; }
        else {
          s.vel += ((s.home - s.out) * 190 - s.vel * 17) * dt; s.out += s.vel * dt;
          if (Math.abs(s.vel) > 0.004 || Math.abs(s.home - s.out) > 0.002) busy = true;
        }
        s.group.position.set(Math.cos(s.angle) * s.out, 0, -Math.sin(s.angle) * s.out);
      }
      // The heart sign always faces the visitor.
      if (heart.parent) heart.rotation.y = -(root.rotation.y + heart.parent.rotation.y);
      return busy;
    },
  };
  return cake;
}
