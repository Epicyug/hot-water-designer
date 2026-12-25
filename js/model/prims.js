// The few solid shapes every part is drawn from. The same shapes are used for
// drawing and for the overlap check, so what is tested is what is shown.
import { add, scale, dirToWorld, toWorld } from './vec.js';

const X = [1, 0, 0];

/** Round solid about an axis. profile = [[distance along axis, radius], ...] in rising order. */
export const turned = (mat, profile, o = [0, 0, 0], d = X, extra = {}) => ({ t: 'turned', mat, o, d, profile, ...extra });
export const rod = (mat, t0, t1, r, extra = {}) => turned(mat, [[t0, r], [t1, r]], [0, 0, 0], X, extra);
/** Round bar with softened edges between two points on an axis. */
export const bar = (mat, o, d, L, r, extra = {}) => {
  const c = Math.min(r * 0.12, L * 0.2);
  return turned(mat, [[0, r - c], [c, r], [L - c, r], [L, r - c]], o, d, extra);
};
/** Hollow pipe. */
export const pipe = (mat, o, d, L, r, wall) => ({ t: 'pipe', mat, o, d, L, r, ri: r - wall });
/** Hexagon bar, af = width across flats. */
export const hex = (mat, o, d, L, af, extra = {}) => ({ t: 'hex', mat, o, d, L, af, ...extra });
/** Box: c = center, h = half sizes along axes X, Y, Z. */
export const box = (mat, c, h, extra = {}) => ({ t: 'box', mat, c, h, axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], ...extra });
/** Round tube along a list of points. ridge = {pitch, depth} for corrugated hose. */
export const tube = (mat, pts, r, extra = {}) => ({ t: 'tube', mat, pts, r, ...extra });

export const arc = (center, from, to, radius, n = 14) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * (Math.PI / 2);
    return add(center, add(scale(from, Math.cos(a) * radius), scale(to, Math.sin(a) * radius)));
  });

export function primToWorld(f, p) {
  if (p.t === 'tube') return { ...p, pts: p.pts.map((q) => toWorld(f, q)) };
  if (p.t === 'box') return { ...p, c: toWorld(f, p.c), axes: p.axes.map((a) => dirToWorld(f, a)) };
  return { ...p, o: toWorld(f, p.o), d: dirToWorld(f, p.d) };
}

/** Radius of a turned solid at distance t along its axis, or null outside it. */
export function radiusAt(profile, t) {
  if (t < profile[0][0] || t > profile[profile.length - 1][0]) return null;
  for (let i = 1; i < profile.length; i += 1) {
    const [t0, r0] = profile[i - 1];
    const [t1, r1] = profile[i];
    if (t <= t1) return t1 === t0 ? Math.max(r0, r1) : r0 + ((r1 - r0) * (t - t0)) / (t1 - t0);
  }
  return null;
}
