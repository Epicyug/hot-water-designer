// Shapes and ports for pipe, nipples, fittings and valves, in the part's own axes:
// x runs along the pipe from port A, y points to the handle, branch or turn.
import { turned, rod, bar, pipe, hex, box, tube, arc } from './prims.js';
import { nominal, kindOf } from './sizes.js';

const NX = [-1, 0, 0];
const PX = [1, 0, 0];
const PY = [0, 1, 0];

const port = (part, name, p, d) => {
  const spec = part.ports.find((q) => q.name === name);
  if (!spec) throw new Error(`${part.id} has no port "${name}" in dimensions.json`);
  return { name, p, d, size: nominal(spec.size), kind: kindOf(spec) };
};
const straightPath = (L) => [[0, 0, 0], [L, 0, 0]];
const outerR = (ctx, size) => ctx.od(size) / 2;

/** Male thread band: slightly darker and tapered so threads read as threads. */
const thread = (ctx, mat, size, at, dir) => {
  const L = ctx.npt.sizes[size].engagement;
  const r = outerR(ctx, size);
  return { ...turned(`${mat}Thread`, [[0, r * 0.955], [L, r + 0.004]], at, dir), thread: true };
};

export function copper(part, ctx, { length, size, kind = 'tube', mat = 'copper' }) {
  const r = part.diameter / 2;
  const end = (name, p, d) => ({ name, p, d, size, kind });
  return {
    prims: [pipe(mat, [0, 0, 0], PX, length, r, part.extra.wall)],
    ports: { a: end('a', [0, 0, 0], NX), b: end('b', [length, 0, 0], PX) },
    path: straightPath(length),
    length,
  };
}

export function nipple(part, ctx, { mat = 'brass' }) {
  const L = part.length;
  const size = nominal(part.ports[0].size);
  const e = ctx.npt.sizes[size].engagement;
  return {
    prims: [rod(mat, e, L - e, part.diameter / 2), thread(ctx, mat, size, [0, 0, 0], PX), thread(ctx, mat, size, [L, 0, 0], NX)],
    ports: { a: port(part, 'a', [0, 0, 0], NX), b: port(part, 'b', [L, 0, 0], PX) },
    path: straightPath(L),
    length: L,
  };
}

export function reducer(part) {
  const L = part.length;
  const R = part.diameter / 2;
  const r = part.extra.small_end_diameter / 2;
  return {
    prims: [turned('brass', [[0, R - 0.05], [0.05, R], [L * 0.45, R], [L * 0.62, r], [L - 0.05, r], [L, r - 0.05]])],
    ports: { a: port(part, 'a', [0, 0, 0], NX), b: port(part, 'b', [L, 0, 0], PX) },
    path: straightPath(L),
  };
}

export function cap(part, ctx, { mat = 'brass' }) {
  const L = part.length;
  const R = part.diameter / 2;
  return {
    prims: [turned(mat, [[0, R - 0.05], [0.05, R], [L * 0.75, R], [L * 0.94, R * 0.8], [L, R * 0.45]])],
    ports: { a: port(part, 'a', [0, 0, 0], NX) },
    path: straightPath(L),
  };
}

export function bushing(part, ctx) {
  const { A, B_hex: hexL, C_hex_flats: af } = part.extra;
  return {
    prims: [turned('brassThread', [[0, outerR(ctx, '1') * 0.955], [A, outerR(ctx, '1')]]), hex('brass', [A, 0, 0], PX, hexL, af)],
    ports: { a: port(part, 'a', [0, 0, 0], NX), b: port(part, 'b', [part.length, 0, 0], PX) },
    path: straightPath(part.length),
  };
}

/** One press socket: a sleeve with the raised ring that holds the seal. from = open end, d = inward. */
export function pressSocket(ctx, mat, size, from, d, depth) {
  const r = outerR(ctx, `${size} tube`) + ctx.look.press_wall;
  const ring = r + ctx.look.press_bead;
  const w = depth * 0.3;
  return turned(mat, [[0, r + 0.02], [w * 0.25, ring], [w, ring], [w * 1.25, r], [depth, r]], from, d);
}

export function pressMaleAdapter(part, ctx) {
  const L = part.length;
  const { insertion } = part.extra;
  const size = nominal(part.ports.find((p) => p.name === 'thread').size);
  const e = ctx.npt.sizes[size].engagement;
  const hexL = L - e - insertion;
  return {
    prims: [
      pressSocket(ctx, 'bronze', nominal(part.ports[0].size), [0, 0, 0], PX, insertion),
      hex('bronze', [insertion, 0, 0], PX, hexL, part.diameter),
      thread(ctx, 'bronze', size, [L, 0, 0], NX),
    ],
    ports: { press: { ...port(part, 'press', [0, 0, 0], NX), insertion }, thread: port(part, 'thread', [L, 0, 0], PX) },
    path: straightPath(L),
  };
}

export function elbow(part, ctx) {
  const L = part.extra.L_center_to_end;
  const { insertion } = part.extra;
  const size = nominal(part.ports[0].size);
  const R = L - insertion;
  const r = outerR(ctx, `${size} tube`) + ctx.look.press_wall;
  const bend = arc([-R, R, 0], [0, -1, 0], [1, 0, 0], R);
  return {
    prims: [
      pressSocket(ctx, 'copper', size, [-L, 0, 0], PX, insertion),
      pressSocket(ctx, 'copper', size, [0, L, 0], [0, -1, 0], insertion),
      tube('copper', bend, r),
    ],
    ports: { a: { ...port(part, 'a', [-L, 0, 0], NX), insertion }, b: { ...port(part, 'b', [0, L, 0], PY), insertion } },
    path: [[-L, 0, 0], ...bend, [0, L, 0]],
  };
}

export function pressTee(part, ctx) {
  const run = part.length / 2;
  const branch = part.ports.find((p) => p.name === 'branch').position.from_center;
  const { insertion_run: iRun, insertion_branch: iBranch } = part.extra;
  const [big, small] = [nominal(part.ports[0].size), nominal(part.ports[2].size)];
  const r = outerR(ctx, `${big} tube`) + ctx.look.press_wall;
  return {
    prims: [
      pressSocket(ctx, 'copper', big, [-run, 0, 0], PX, iRun),
      pressSocket(ctx, 'copper', big, [run, 0, 0], NX, iRun),
      rod('copper', iRun - run, run - iRun, r),
      pressSocket(ctx, 'copper', small, [0, branch, 0], [0, -1, 0], branch),
    ],
    ports: {
      run_a: { ...port(part, 'run_a', [-run, 0, 0], NX), insertion: iRun },
      run_b: { ...port(part, 'run_b', [run, 0, 0], PX), insertion: iRun },
      branch: { ...port(part, 'branch', [0, branch, 0], PY), insertion: iBranch },
    },
    path: [[-run, 0, 0], [run, 0, 0]],
    branchPath: [[0, 0, 0], [0, branch, 0]],
  };
}

export function ironTee(part) {
  const c = part.ports[0].position.from_center;
  const R = part.diameter / 2;
  const r = R * 0.84;
  const collar = (o, d) => turned('iron', [[0, R - 0.04], [0.04, R], [0.34, R], [0.42, r], [c, r]], o, d);
  return {
    prims: [collar([-c, 0, 0], PX), collar([c, 0, 0], NX), collar([0, c, 0], [0, -1, 0])],
    ports: {
      run_a: port(part, 'run_a', [-c, 0, 0], NX),
      run_b: port(part, 'run_b', [c, 0, 0], PX),
      branch: port(part, 'branch', [0, c, 0], PY),
    },
    path: [[-c, 0, 0], [c, 0, 0]],
    branchPath: [[0, 0, 0], [0, c, 0]],
  };
}

/** Lever handle: stem up y (or +/-z), lever along the pipe when open. */
export function lever(ctx, { center = 0, height, length, stem = PY, dir = 1, mat }) {
  const { handle_width: w, handle_thickness: th, stem_radius: sr } = ctx.look;
  const top = height - th / 2;
  const at = (k) => stem.map((s) => s * k);
  const mid = at(top);
  const onZ = Math.abs(stem[2]) > 0.5;
  const L = length + w / 2;
  const h = onZ ? [L / 2, w / 2, th / 2] : [L / 2, th / 2, w / 2];
  return {
    prims: [
      bar('steel', [center, 0, 0], stem, height + 0.06, sr),
      box(mat, [center + dir * (L / 2 - w / 2), mid[1], mid[2]], h, { round: th * 0.45 }),
    ],
    handle: { pivot: [center, mid[1], mid[2]], stem, open: [dir, 0, 0], length, width: w, thickness: th },
  };
}

export function ballValveThreaded(part, ctx, { flip = false, mat = 'brass', leverMat = 'leverRed' }) {
  const L = part.length;
  const R = part.diameter / 2;
  const end = R * 0.94;
  const grip = lever(ctx, { center: L / 2, height: part.height, length: part.extra.handle_length, dir: flip ? -1 : 1, mat: leverMat });
  return {
    prims: [
      hex(mat, [0, 0, 0], PX, L * 0.24, end * 1.86),
      turned(mat, [[L * 0.24, R * 0.86], [L * 0.38, R], [L * 0.62, R], [L * 0.76, R * 0.86]]),
      hex(mat, [L * 0.76, 0, 0], PX, L * 0.24, end * 1.86),
      ...grip.prims,
    ],
    ports: { a: port(part, 'a', [0, 0, 0], NX), b: port(part, 'b', [L, 0, 0], PX) },
    path: straightPath(L),
    handle: grip.handle,
  };
}

export function ballValvePress(part, ctx, { flip = false }) {
  const L = part.length;
  const R = part.diameter / 2;
  const { insertion } = part.extra;
  const size = nominal(part.ports[0].size);
  const grip = lever(ctx, { center: L / 2, height: part.height, length: part.extra.handle_length, dir: flip ? -1 : 1, mat: 'leverRed' });
  const r = outerR(ctx, `${size} tube`) + ctx.look.press_wall;
  return {
    prims: [
      pressSocket(ctx, 'bronze', size, [0, 0, 0], PX, insertion),
      pressSocket(ctx, 'bronze', size, [L, 0, 0], NX, insertion),
      turned('bronze', [[insertion, r], [L * 0.5 - (L / 2 - insertion) * 0.55, R], [L * 0.5 + (L / 2 - insertion) * 0.55, R], [L - insertion, r]]),
      ...grip.prims,
    ],
    ports: { a: { ...port(part, 'a', [0, 0, 0], NX), insertion }, b: { ...port(part, 'b', [L, 0, 0], PX), insertion } },
    path: straightPath(L),
    handle: grip.handle,
  };
}

/** Raised arrows on the body that point from in (A) to out (B). */
function flowArrows(ctx, L, R) {
  const a = ctx.look.arrow_length;
  const s = L / 2 - a / 2;
  const w = a * 0.09;
  const at = (n) => [
    box('arrow', [s + a * 0.3, n[1] * R, n[2] * R], [a * 0.3, n[1] ? 0.05 : w, n[2] ? 0.05 : w], { mark: true }),
    turned('arrow', [[0, a * 0.2], [a * 0.4, 0.01]], [s + a * 0.6, n[1] * R, n[2] * R], PX, { mark: true }),
  ];
  return [...at([0, 1, 0]), ...at([0, 0, 1]), ...at([0, 0, -1])];
}

export function checkValve(part, ctx) {
  const L = part.length;
  const R = part.diameter / 2;
  const { insertion } = part.extra;
  const size = nominal(part.ports[0].size);
  const r = outerR(ctx, `${size} tube`) + ctx.look.press_wall;
  const span = L / 2 - insertion;
  return {
    prims: [
      pressSocket(ctx, 'bronze', size, [0, 0, 0], PX, insertion),
      pressSocket(ctx, 'bronze', size, [L, 0, 0], NX, insertion),
      turned('bronze', [[insertion, r], [insertion + span * 0.3, R], [L - insertion - span * 0.3, R], [L - insertion, r]]),
      ...(part.height ? [bar('bronze', [L / 2, 0, 0], PY, part.height, R * 0.7)] : []),
      ...flowArrows(ctx, L, R),
    ],
    ports: { in: { ...port(part, 'in', [0, 0, 0], NX), insertion }, out: { ...port(part, 'out', [L, 0, 0], PX), insertion } },
    path: straightPath(L),
  };
}

/** Steel thread end and union nut, an insulating ring, then a brass press end. */
export function dielectricUnion(part, ctx) {
  const L = part.length;
  const acrossFlats = part.diameter * Math.cos(Math.PI / 6); // the sheet measures corner to corner
  const { insertion } = part.extra;
  const nut = [L * 0.27, L * 0.54];
  return {
    prims: [
      hex('steel', [0, 0, 0], PX, nut[0], acrossFlats * 0.86),
      hex('steel', [nut[0], 0, 0], PX, nut[1] - nut[0], acrossFlats),
      turned('insulator', [[nut[1], acrossFlats * 0.42], [L - insertion, acrossFlats * 0.42]]),
      pressSocket(ctx, 'brass', nominal(part.ports[1].size), [L, 0, 0], NX, insertion),
    ],
    ports: { thread: port(part, 'thread', [0, 0, 0], NX), press: { ...port(part, 'press', [L, 0, 0], PX), insertion } },
    path: straightPath(L),
  };
}

export function pvcAdapter(part) {
  const L = part.length;
  const R = part.diameter / 2;
  return {
    prims: [hex('pvc', [0, 0, 0], PX, L * 0.45, R * 1.8), rod('pvc', L * 0.45, L, R)],
    ports: { thread: port(part, 'thread', [0, 0, 0], NX), slip: { ...port(part, 'slip', [L, 0, 0], PX), insertion: part.extra.insertion } },
    path: straightPath(L),
  };
}

/** Flex line drawn straight, or along `pts` (world points) when bent. */
export function flexLine(part, ctx, { pts = null, ends = null }) {
  const L = part.length;
  const { nut_height: n, nut_af: af } = part.extra;
  const ridge = { pitch: ctx.look.corrugation_pitch, depth: ctx.look.corrugation_depth };
  const spine = pts ?? [[n, 0, 0], [L - n, 0, 0]];
  const { bottom, top, bottomDir, topDir } = ends ?? { bottom: [0, 0, 0], top: [L, 0, 0], bottomDir: NX, topDir: PX };
  const inward = (d) => d.map((v) => -v);
  const topPort = port(part, 'top', top, topDir);
  const e = topPort.kind === 'npt-m' ? ctx.npt.sizes[topPort.size].engagement : 0;
  return {
    prims: [
      hex('nut', bottom, inward(bottomDir), n, af),
      hex('nut', top.map((v, i) => v - topDir[i] * e), inward(topDir), n, af),
      ...(e ? [thread(ctx, 'steel', topPort.size, top, inward(topDir))] : []),
      tube('stainless', spine, part.diameter / 2, { ridge }),
    ],
    ports: { bottom: port(part, 'bottom', bottom, bottomDir), top: topPort },
    path: pts ? [top, ...spine, bottom] : straightPath(L),
    length: L,
  };
}
