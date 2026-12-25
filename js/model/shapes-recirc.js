// Shapes for the recirculating line: the stainless pump, its two flange valves,
// and the threaded tee for the expansion line.
import { turned, rod, bar, hex, box } from './prims.js';
import { nominal, kindOf } from './sizes.js';
import { lever, pressSocket } from './shapes-fittings.js';

const NX = [-1, 0, 0];
const PX = [1, 0, 0];
const PY = [0, 1, 0];
const NY = [0, -1, 0];
const PZ = [0, 0, 1];
const NZ = [0, 0, -1];

function specOf(part, name) {
  const spec = part.ports.find((q) => q.name === name);
  if (!spec) throw new Error(`${part.part} has no port called ${name} in dimensions.json`);
  return spec;
}
const port = (part, name, p, d) => {
  const spec = specOf(part, name);
  return { name, p, d, size: nominal(spec.size), kind: kindOf(spec) };
};
const flangePort = (part, name, p, d, gasket) => ({ ...port(part, name, p, d), size: 'circulator flange', gasket });

/** Local x = flow, motor along -z (level), wiring box up. */
export function recircPump(part, ctx) {
  const { B_center_to_flange: out, E_center_to_motor_end: E, F_overall_depth: F, H_width: H, I_center_to_box_top: top, flange_width: W, bolt_spacing: bs, flange_thickness: ft } = part.extra;
  const inn = part.extra.A_overall - out;
  const front = F - E;
  const { gasket_thickness: gasket } = ctx.part('flange_34').extra;
  const R = H / 2;
  const flange = (x) => box('stainless', [x, 0, 0], [ft / 2, W / 2, bs * 0.3], { round: 0.15 });
  return {
    prims: [
      turned('stainless', [[0, R * 0.5], [0.3, R * 0.86], [front + 0.8, R * 0.9], [front + 1.1, R * 0.8]], [0, 0, front], NZ),
      turned('pumpDark', [[1.1, R * 0.92], [1.5, R], [E - 0.35, R], [E, R * 0.8]], [0, 0, 0], NZ),
      turned('display', [[E, R * 0.55], [E + 0.02, R * 0.55]], [0, 0, 0], NZ, { mark: true }),
      rod('stainless', ft / 2 - inn, out - ft / 2, ctx.od('1') / 2 + 0.15),
      flange(ft / 2 - inn),
      flange(out - ft / 2),
      box('pumpBox', [0, (R * 0.8 + top) / 2, -E * 0.66], [R, (top - R * 0.8) / 2, E * 0.26], { round: 0.15 }),
      box('arrow', [-0.25, 0, front + 0.01], [0.55, 0.11, 0.03], { mark: true }),
      turned('arrow', [[0, 0.3], [0.5, 0.01]], [0.3, 0, front + 0.01], PX, { mark: true }),
    ],
    ports: { suction: flangePort(part, 'suction', [-inn, 0, 0], NX, gasket), discharge: flangePort(part, 'discharge', [out, 0, 0], PX, gasket) },
    path: [[-inn, 0, 0], [out, 0, 0]],
    conduit: [0, top, -E * 0.66],
  };
}

/** The drain points down, closed with a cap, with its own small yellow handle. */
function drainArm(part, x) {
  const r = part.extra.drain_diameter / 2;
  const reach = part.extra.drain_reach;
  const body = part.diameter / 2;
  return [
    bar('brass', [x, 0, 0], NY, reach - 0.55, r),
    bar('brassThread', [x, 0.55 - reach, 0], NY, 0.55, r + 0.12),
    bar('steel', [x, -body - 0.5, 0], PZ, r + 0.3, 0.16),
    box('leverYellow', [x, -body - 0.5, r + 0.36], [0.17, 0.62, 0.08], { round: 0.05 }),
  ];
}

/** Local x runs from the threaded end to the pump flange. Lever on +y. */
export function flangeBallValve(part, ctx, { drain = false }) {
  const L = part.length;
  const R = part.diameter / 2;
  const { flange_width: W, flange_thickness: th, bolt_spacing: bs, gasket_thickness: g, handle_length } = part.extra;
  const grip = ctx.part('recirc_pump').extra.flange_thickness;
  const { bolt_radius: br } = ctx.look;
  const mid = (L - th) / 2;
  const handle = lever(ctx, { center: mid, height: part.height, length: handle_length, dir: -1, mat: 'leverYellow' });
  const bolt = (s) => [
    bar('steel', [L - th - 0.2, (s * bs) / 2, 0], PX, th + g + grip + 0.5, br * 0.8, { fastener: true }),
    hex('steel', [L - th - 0.25, (s * bs) / 2, 0], PX, 0.25, br * 3, { fastener: true }),
    hex('steel', [L + g + grip, (s * bs) / 2, 0], PX, 0.25, br * 3, { fastener: true }),
  ];
  return {
    prims: [
      hex('brass', [0, 0, 0], PX, L * 0.3, R * 1.8),
      turned('brass', [[L * 0.3, R * 0.9], [L * 0.36, R], [L * 0.7, R], [L - th, R * 0.9]]),
      box('brass', [L - th / 2, 0, 0], [th / 2, W / 2, bs * 0.3], { round: 0.12 }),
      turned('gasket', [[L, R * 0.95], [L + g, R * 0.95]], [0, 0, 0], PX, { fastener: true }),
      ...handle.prims,
      ...(drain ? drainArm(part, mid) : []),
      ...bolt(1),
      ...bolt(-1),
    ],
    ports: { pipe: port(part, 'pipe', [0, 0, 0], NX), pump: flangePort(part, 'pump', [L, 0, 0], PX, g) },
    path: [[0, 0, 0], [L, 0, 0]],
    handle: handle.handle,
  };
}

/** Press on both straight ends, 3/4 female thread on the branch. */
export function threadedTee(part, ctx) {
  const run = part.length / 2;
  const { insertion_run: inside } = part.extra;
  const branch = specOf(part, 'branch').position.from_center;
  const big = nominal(part.ports[0].size);
  const r = ctx.od(`${big} tube`) / 2 + ctx.look.press_wall;
  return {
    prims: [
      pressSocket(ctx, 'bronze', big, [-run, 0, 0], PX, inside),
      pressSocket(ctx, 'bronze', big, [run, 0, 0], NX, inside),
      rod('bronze', inside - run, run - inside, r),
      bar('bronze', [0, 0, 0], PY, branch, part.diameter / 2),
    ],
    ports: {
      run_a: { ...port(part, 'run_a', [-run, 0, 0], NX), insertion: inside },
      run_b: { ...port(part, 'run_b', [run, 0, 0], PX), insertion: inside },
      branch: port(part, 'branch', [0, branch, 0], PY),
    },
    path: [[-run, 0, 0], [run, 0, 0]],
    branchPath: [[0, 0, 0], [0, branch, 0]],
  };
}
