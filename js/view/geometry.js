// Turns the model's shapes into Three.js geometry.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { add, sub, scale, dot, norm, cross, perp, along, dist } from '../model/vec.js';

const SMOOTH = 0.72; // corners flatter than this blend, sharper ones stay crisp

const sidesFor = (r) => Math.min(72, Math.max(14, Math.round(12 + r * 9)));

function toGeometry(positions, normals) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  return g;
}

/** Skin between rings. Each ring = {c, u, w, r, n0, n1}: normals as [out, forward] on each side of it. */
function skin(rings, sides, flip = false) {
  const pos = [];
  const nor = [];
  const at = (ring, a) => {
    const out = add(scale(ring.u, Math.cos(a)), scale(ring.w, Math.sin(a)));
    return { p: along(ring.c, out, ring.r), out };
  };
  const push = (v, ring, n) => {
    pos.push(...v.p);
    const dir = add(scale(v.out, n[0]), scale(ring.d, n[1]));
    nor.push(...(flip ? scale(dir, -1) : dir));
  };
  for (let i = 1; i < rings.length; i += 1) {
    const [r0, r1] = [rings[i - 1], rings[i]];
    for (let k = 0; k < sides; k += 1) {
      const [a, b] = [(k / sides) * 2 * Math.PI, ((k + 1) / sides) * 2 * Math.PI];
      const quad = [[at(r0, a), r0, r0.n1], [at(r0, b), r0, r0.n1], [at(r1, b), r1, r1.n0], [at(r1, a), r1, r1.n0]];
      const order = flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
      order.forEach((q) => push(...quad[q]));
    }
  }
  return toGeometry(pos, nor);
}

const slope = (a, b) => {
  const [dt, dr] = [b.t - a.t, b.r - a.r];
  const L = Math.hypot(dt, dr) || 1;
  return [dt / L, -dr / L];
};
/** Normals for a run of {t, r} points, blended where the surface is nearly smooth. */
function withNormals(run) {
  const segs = run.slice(1).map((q, i) => slope(run[i], q));
  return run.map((q, i) => {
    const before = segs[i - 1] ?? segs[i];
    const after = segs[i] ?? segs[i - 1];
    if (before[0] * after[0] + before[1] * after[1] < SMOOTH) return { ...q, n0: before, n1: after };
    const m = [before[0] + after[0], before[1] + after[1]];
    const L = Math.hypot(...m) || 1;
    const n = [m[0] / L, m[1] / L];
    return { ...q, n0: n, n1: n };
  });
}

const straightRings = (o, d, run) => {
  const u = perp(d);
  const w = cross(d, u);
  return withNormals(run).map((q) => ({ ...q, c: along(o, d, q.t), d, u, w }));
};
const disc = (o, d, t, r0, r1, sides, facing) => {
  const u = perp(d);
  const w = cross(d, u);
  const c = along(o, d, t);
  const n = [0, facing];
  return skin([{ c, d, u, w, r: r0, n0: n, n1: n }, { c, d, u, w, r: r1, n0: n, n1: n }], sides, false);
};
/** Flat end cap that always faces outward whichever way it is wound. */
function endCap(o, d, t, rIn, rOut, sides, facing) {
  return facing < 0 ? disc(o, d, t, rIn, rOut, sides, -1) : disc(o, d, t, rOut, rIn, sides, 1);
}

function turnedGeometry(p) {
  const run = p.profile.map(([t, r]) => ({ t, r }));
  const sides = sidesFor(Math.max(...run.map((q) => q.r)));
  const [first, last] = [run[0], run[run.length - 1]];
  return [
    skin(straightRings(p.o, p.d, run), sides),
    endCap(p.o, p.d, first.t, 0, first.r, sides, -1),
    endCap(p.o, p.d, last.t, 0, last.r, sides, 1),
  ];
}

function pipeGeometry(p) {
  const sides = sidesFor(p.r);
  const run = (r) => [{ t: 0, r }, { t: p.L, r }];
  return [
    skin(straightRings(p.o, p.d, run(p.r)), sides),
    skin(straightRings(p.o, p.d, run(p.ri)), sides, true),
    endCap(p.o, p.d, 0, p.ri, p.r, sides, -1),
    endCap(p.o, p.d, p.L, p.ri, p.r, sides, 1),
  ];
}

function hexGeometry(p) {
  const r = p.af / Math.sqrt(3);
  const run = [{ t: 0, r }, { t: p.L, r }];
  const side = skin(straightRings(p.o, p.d, run), 6);
  side.computeVertexNormals(); // flat faces
  return [side, endCap(p.o, p.d, 0, 0, r, 6, -1), endCap(p.o, p.d, p.L, 0, r, 6, 1)];
}

function boxGeometry(p) {
  const [w, h, d] = p.h.map((k) => k * 2);
  const round = Math.min(p.round ?? 0, Math.min(w, h, d) * 0.49);
  const g = round > 0.01 ? new RoundedBoxGeometry(w, h, d, 3, round) : new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Matrix4().makeBasis(...p.axes.map((a) => new THREE.Vector3(...a)));
  g.applyMatrix4(m.setPosition(...p.c));
  const flat = g.index ? g.toNonIndexed() : g;
  flat.deleteAttribute('uv');
  return [flat];
}

/** Points at even spacing along a line of points. */
function resample(pts, gap) {
  const lengths = pts.slice(1).map((q, i) => dist(q, pts[i]));
  const total = lengths.reduce((a, b) => a + b, 0);
  const n = Math.max(1, Math.round(total / gap));
  let seg = 0;
  let before = 0;
  return Array.from({ length: n + 1 }, (_, i) => {
    const s = (total * i) / n;
    while (seg < lengths.length - 1 && before + lengths[seg] < s) {
      before += lengths[seg];
      seg += 1;
    }
    return { s, p: along(pts[seg], sub(pts[seg + 1], pts[seg]), lengths[seg] ? (s - before) / lengths[seg] : 0) };
  });
}

function tubeGeometry(p) {
  const ridge = p.ridge;
  const line = ridge ? resample(p.pts, ridge.pitch / 6) : p.pts.map((q) => ({ s: 0, p: q }));
  const radius = (s) => (ridge ? p.r - ridge.depth * (0.5 + 0.5 * Math.cos((2 * Math.PI * s) / ridge.pitch)) : p.r);
  const grade = (s) => (ridge ? (ridge.depth * Math.PI * Math.sin((2 * Math.PI * s) / ridge.pitch)) / ridge.pitch : 0);
  let u = null;
  const rings = line.map(({ s, p: c }, i) => {
    const d = norm(sub(line[Math.min(i + 1, line.length - 1)].p, line[Math.max(i - 1, 0)].p));
    u = u ? norm(sub(u, scale(d, dot(u, d)))) : perp(d);
    const g = grade(s);
    const L = Math.hypot(1, g);
    const n = [1 / L, -g / L];
    return { c, d, u, w: cross(d, u), r: radius(s), n0: n, n1: n };
  });
  const sides = ridge ? 18 : sidesFor(p.r);
  const [a, b] = [rings[0], rings[rings.length - 1]];
  return [skin(rings, sides), endCap(a.c, a.d, 0, 0, a.r, sides, -1), endCap(b.c, b.d, 0, 0, b.r, sides, 1)];
}

const MAKERS = { turned: turnedGeometry, pipe: pipeGeometry, hex: hexGeometry, box: boxGeometry, tube: tubeGeometry };

/** One merged geometry per material for a placed part. */
export function geometriesFor(prims) {
  const byMat = prims.reduce((m, p) => m.set(p.mat, [...(m.get(p.mat) ?? []), ...MAKERS[p.t](p)]), new Map());
  return [...byMat].map(([mat, list]) => ({ mat, geometry: mergeGeometries(list) }));
}
