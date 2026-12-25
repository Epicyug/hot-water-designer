// Small vector helpers on plain [x, y, z] arrays. Nothing here changes its inputs.
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const along = (p, d, t) => add(p, scale(d, t));
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const dist = (a, b) => len(sub(a, b));
export const norm = (a) => scale(a, 1 / len(a));
export const neg = (a) => scale(a, -1);
export const lerp = (a, b, t) => add(scale(a, 1 - t), scale(b, t));
export const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
/** Any unit vector at right angles to d. */
export const perp = (d) => norm(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));

export const pathLength = (pts) => pts.slice(1).reduce((s, p, i) => s + dist(p, pts[i]), 0);

/** Frame = where a part's own axes point in the world: {o, x, y, z}. */
export const makeFrame = (o, x, y) => ({ o, x, y, z: cross(x, y) });
export const dirToWorld = (f, d) =>
  add(add(scale(f.x, d[0]), scale(f.y, d[1])), scale(f.z, d[2]));
export const toWorld = (f, p) => add(f.o, dirToWorld(f, p));
