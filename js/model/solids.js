// Distance tests on the drawn shapes, used to find overlaps.
import { add, sub, scale, dot, len, along, perp, cross, dist } from './vec.js';
import { radiusAt } from './prims.js';

const SPACING = 0.3;
const AROUND = 12;

const profileOf = (p) => (p.t === 'turned' ? p.profile : [[0, p.t === 'hex' ? p.af / 2 : p.r], [p.L, p.t === 'hex' ? p.af / 2 : p.r]]);

function roundDistance(p, q) {
  const profile = profileOf(p);
  const v = sub(q, p.o);
  const t = dot(v, p.d);
  const r = len(sub(v, scale(p.d, t)));
  const [t0, t1] = [profile[0][0], profile[profile.length - 1][0]];
  const clamped = Math.min(t1, Math.max(t0, t));
  const dr = r - radiusAt(profile, clamped);
  const dt = Math.max(t0 - t, t - t1);
  return dr > 0 && dt > 0 ? Math.hypot(dr, dt) : Math.max(dr, dt);
}

function boxDistance(p, q) {
  const v = sub(q, p.c);
  const e = p.axes.map((a, i) => Math.abs(dot(v, a)) - p.h[i]);
  const outside = len(e.map((k) => Math.max(k, 0)));
  return outside > 0 ? outside : Math.max(...e);
}

function tubeDistance(p, q) {
  const nearest = p.pts.slice(1).reduce((best, b, i) => {
    const a = p.pts[i];
    const ab = sub(b, a);
    const t = Math.min(1, Math.max(0, dot(sub(q, a), ab) / dot(ab, ab)));
    return Math.min(best, dist(q, along(a, ab, t)));
  }, Infinity);
  return nearest - p.r;
}

/** Inches from point q to the surface of a shape. Negative = inside it. */
export function distanceTo(p, q) {
  if (p.t === 'box') return boxDistance(p, q);
  if (p.t === 'tube') return tubeDistance(p, q);
  return roundDistance(p, q);
}

const ring = (c, d, r) => {
  const u = perp(d);
  const w = cross(d, u);
  return Array.from({ length: AROUND }, (_, i) => {
    const a = (i / AROUND) * 2 * Math.PI;
    return add(c, add(scale(u, r * Math.cos(a)), scale(w, r * Math.sin(a))));
  });
};
const steps = (a, b, gap = SPACING) => {
  const n = Math.max(1, Math.ceil((b - a) / gap));
  return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
};

function boxPoints(p) {
  const gap = Math.max(SPACING, Math.max(...p.h) / 12);
  const [x, y, z] = p.h.map((h) => steps(-h, h, gap));
  const at = (a, b, c) => add(p.c, add(add(scale(p.axes[0], a), scale(p.axes[1], b)), scale(p.axes[2], c)));
  const faces = [];
  x.forEach((a) => y.forEach((b) => [-1, 1].forEach((s) => faces.push(at(a, b, s * p.h[2])))));
  x.forEach((a) => z.forEach((c) => [-1, 1].forEach((s) => faces.push(at(a, s * p.h[1], c)))));
  y.forEach((b) => z.forEach((c) => [-1, 1].forEach((s) => faces.push(at(s * p.h[0], b, c)))));
  return faces;
}

/** Points spread over the surface of a shape. */
export function surfacePoints(p) {
  if (p.t === 'box') return boxPoints(p);
  if (p.t === 'tube') {
    return p.pts.slice(1).flatMap((b, i) => {
      const a = p.pts[i];
      const L = dist(a, b);
      if (L < 1e-9) return [];
      const d = scale(sub(b, a), 1 / L);
      return steps(0, L).flatMap((t) => ring(along(a, d, t), d, p.r));
    });
  }
  const profile = profileOf(p);
  const [t0, t1] = [profile[0][0], profile[profile.length - 1][0]];
  const gap = Math.max(SPACING, (t1 - t0) / 60);
  return [...steps(t0, t1, gap), ...profile.map(([t]) => t)].flatMap((t) => ring(along(p.o, p.d, t), p.d, radiusAt(profile, t)));
}

export function bounds(p) {
  const pts = p.t === 'box' || p.t === 'tube' ? surfacePoints(p) : [along(p.o, p.d, profileOf(p)[0][0]), along(p.o, p.d, profileOf(p).at(-1)[0])];
  const r = p.t === 'box' || p.t === 'tube' ? 0 : Math.max(...profileOf(p).map(([, q]) => q));
  const reach = [0, 1, 2].map((k) => (r ? r * Math.sqrt(Math.max(0, 1 - p.d[k] ** 2)) : 0));
  return [0, 1, 2].map((k) => pts.reduce(([lo, hi], q) => [Math.min(lo, q[k] - reach[k]), Math.max(hi, q[k] + reach[k])], [Infinity, -Infinity]));
}
export const boundsMeet = (a, b, pad = 0) => a.every(([lo, hi], k) => lo <= b[k][1] + pad && hi >= b[k][0] - pad);
