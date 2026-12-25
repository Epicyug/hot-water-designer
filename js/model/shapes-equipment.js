// Shapes and ports for the tank, heater, pump and other equipment.
import { turned, rod, bar, hex, box } from './prims.js';
import { nominal, kindOf } from './sizes.js';
import { add, scale } from './vec.js';
import { lever } from './shapes-fittings.js';

const NX = [-1, 0, 0];
const PX = [1, 0, 0];
const PY = [0, 1, 0];
const NY = [0, -1, 0];

const spec = (part, name) => part.ports.find((p) => p.name === name);
const port = (part, name, p, d) => {
  const s = spec(part, name);
  return { name, p, d, size: nominal(s.size), kind: kindOf(s) };
};

/** Where a tank port sits: front faces -x, "right" (seen from the front) is +z. */
function tankPort(part, s) {
  const R = part.diameter / 2 - part.extra.port_face_recess_from_jacket;
  const { side, height, x } = s.position;
  if (side === 'top') return port(part, s.name, [0, height, x], PY);
  const a = Math.asin(x / (part.diameter / 2));
  const face = side === 'front' ? -1 : 1;
  const d = [face * Math.cos(a), 0, -face * Math.sin(a)];
  return port(part, s.name, add(scale(d, R), [0, height, 0]), d);
}

export function tank(part, ctx) {
  const H = part.height;
  const R = part.diameter / 2;
  const ports = Object.fromEntries(part.ports.map((s) => [s.name, tankPort(part, s)]));
  const boss = (p) => {
    const r = ctx.od(p.size) / 2;
    return bar('steelDark', add(p.p, scale(p.d, -0.4)), p.d, 0.4, r + 0.32, { boss: true });
  };
  const list = Object.values(ports);
  const anode = ports.anode;
  return {
    prims: [
      turned('plinth', [[0, R * 0.94], [1.2, R * 0.94]], [0, 0, 0], PY),
      turned('jacket', [[1.2, R], [H - 2.6, R]], [0, 0, 0], PY),
      turned('jacketTop', [[H - 2.6, R], [H - 0.9, R], [H - 0.35, R - 0.25], [H - 0.02, R - 1]], [0, 0, 0], PY),
      ...list.map(boss),
      hex('brass', anode.p, PY, 0.5, ctx.od(anode.size)),
    ],
    ports,
    path: [],
  };
}

export function heater(part, ctx) {
  const [W, H, D] = [part.width, part.height, part.length];
  const at = (s) => [s.position.x, s.position.side === 'top' ? H : 0, s.position.from_back];
  const bottom = part.ports.filter((s) => s.position.side === 'bottom');
  const top = part.ports.filter((s) => s.position.side === 'top');
  const stubR = (s) => ctx.od(nominal(s.size)) / 2;
  const pvcR = ctx.od('2 PVC') / 2;
  const ports = Object.fromEntries([
    ...bottom.map((s) => [s.name, port(part, s.name, add(at(s), [0, -s.position.drop, 0]), NY)]),
    ...top.map((s) => [
      s.name,
      { ...port(part, s.name, add(at(s), [0, s.position.rise, 0]), PY), insertion: ctx.layout.allowances.vent_socket_depth },
    ]),
  ]);
  const front = 0.35;
  return {
    prims: [
      box('heaterBody', [0, H / 2, (D - front) / 2], [W / 2, H / 2, (D - front) / 2], { round: 0.5 }),
      box('heaterFront', [0, H / 2, D - front], [W / 2 - 0.35, H / 2 - 0.35, front], { round: 0.3 }),
      box('display', [0, H * 0.24, D + 0.01], [W * 0.13, H * 0.035, 0.03], { round: 0.02 }),
      ...bottom.map((s) => bar(s.name === 'condensate' ? 'pvc' : 'brassThread', at(s), NY, s.position.drop, stubR(s))),
      ...top.map((s) => bar('collar', at(s), PY, s.position.rise, pvcR + 0.3)),
    ],
    ports,
    path: [],
  };
}

/** Local x = flow, motor along -z. */
export function pump(part, ctx) {
  const { B_flange_to_flange: B, C_motor_end_to_flange_center: C, A_overall: A, D, E, conduit_box_above_center: boxTop, flange_thickness: ft } = part.extra;
  const f = B / 2;
  const plate = ctx.part('pump_flange').extra;
  const back = A - C;
  const NZ = [0, 0, -1];
  const gasket = plate.gasket_thickness;
  const flange = (x) => box('bronze', [x, 0, 0], [ft / 2, plate.flange_width / 2, plate.bolt_spacing * 0.36], { round: 0.2 });
  const motorR = D / 2;
  return {
    prims: [
      turned('bronze', [[0, E * 0.34], [0.35, E / 2], [back + 0.9, E / 2], [back + 1.25, E * 0.42]], [0, 0, back], NZ),
      turned('pumpRed', [[1.25, motorR * 0.72], [1.9, motorR * 0.72], [2.1, motorR], [C - 0.7, motorR], [C - 0.15, motorR * 0.86], [C, motorR * 0.5]], [0, 0, 0], NZ),
      rod('bronze', -f + ft / 2, f - ft / 2, ctx.od('1') / 2 + 0.3),
      flange(-f + ft / 2),
      flange(f - ft / 2),
      box('pumpBox', [0, (motorR * 0.8 + boxTop) / 2, -C * 0.55], [1.35, (boxTop - motorR * 0.8) / 2, 1.2], { round: 0.15 }),
      box('arrow', [-0.25, 0, back + 0.01], [0.7, 0.13, 0.03], { mark: true }),
      turned('arrow', [[0, 0.34], [0.6, 0.01]], [0.45, 0, back + 0.01], PX, { mark: true }),
    ],
    ports: {
      suction: { ...port(part, 'suction', [-f, 0, 0], NX), size: 'pump flange', gasket },
      discharge: { ...port(part, 'discharge', [f, 0, 0], PX), size: 'pump flange', gasket },
    },
    path: [[-f, 0, 0], [f, 0, 0]],
    conduit: [0, boxTop, -C * 0.55],
  };
}

export function pumpFlange(part, ctx, { side = 1 }) {
  const L = part.length;
  const { flange_width: W, flange_thickness: th, bolt_spacing: bs, gasket_thickness: g } = part.extra;
  const grip = ctx.part('pump').extra.flange_thickness;
  const R = part.diameter / 2;
  const { bolt_radius: br } = ctx.look;
  const bolt = (s) => [
    bar('steel', [L - th - 0.25, (s * bs) / 2, 0], PX, th + g + grip + 0.6, br * 0.8, { fastener: true }),
    hex('steel', [L - th - 0.3, (s * bs) / 2, 0], PX, 0.3, br * 3, { fastener: true }),
    hex('steel', [L + g + grip, (s * bs) / 2, 0], PX, 0.3, br * 3, { fastener: true }),
  ];
  return {
    prims: [
      hex('bronze', [0, 0, 0], PX, L * 0.27, R * 1.72),
      turned('bronze', [[L * 0.27, R * 0.86], [L * 0.36, R], [L * 0.7, R], [L - th, R * 0.92]]),
      box('steel', [L - th / 2, 0, 0], [th / 2, W / 2, bs * 0.36], { round: 0.12 }),
      turned('gasket', [[L, R * 0.86], [L + g, R * 0.86]], [0, 0, 0], PX, { fastener: true }),
      bar('steel', [L * 0.5, 0, 0], [0, 0, side], R + 0.35, 0.3),
      box('leverBlack', [L * 0.5, 0, side * (R + 0.4)], [0.62, 0.13, 0.12], { round: 0.05 }),
      ...bolt(1),
      ...bolt(-1),
    ],
    ports: { pipe: port(part, 'pipe', [0, 0, 0], NX), pump: { ...port(part, 'pump', [L, 0, 0], PX), size: 'pump flange', gasket: g } },
    path: [[0, 0, 0], [L, 0, 0]],
  };
}

/** Local x runs from the heater union to the pipe end, center of the ball at 0. */
export function isolationValve(part, ctx, { mat }) {
  const u = spec(part, 'heater_union').position.from_center;
  const p = spec(part, 'pipe').position.from_center;
  const side = spec(part, 'relief');
  const R = part.diameter / 2;
  const grip = lever(ctx, { height: part.height, length: part.extra.handle_length, stem: side ? [0, 0, -1] : PY, mat });
  return {
    prims: [
      hex('brass', [-u, 0, 0], PX, u * 0.42, R * 2),
      rod('brass', -u * 0.58, -R * 0.9, R * 0.8),
      turned('brass', [[-R, R * 0.8], [-R * 0.6, R], [R * 0.6, R], [R, R * 0.85]]),
      hex('brass', [p * 0.5, 0, 0], PX, p * 0.5, R * 1.8),
      ...(side ? [bar('brass', [0, 0, 0], PY, side.position.from_center, R * 0.92)] : []),
      ...grip.prims,
    ],
    ports: {
      heater_union: port(part, 'heater_union', [-u, 0, 0], NX),
      pipe: port(part, 'pipe', [p, 0, 0], PX),
      ...(side ? { relief: port(part, 'relief', [0, side.position.from_center, 0], PY) } : {}),
    },
    path: [[-u, 0, 0], [p, 0, 0]],
    handle: grip.handle,
  };
}

/** Local x = inlet to cap, outlet on +y. Used for both relief valves. */
function reliefBody(ctx, { inlet, outlet, top, R, cap, size = '3/4' }) {
  const thread = ctx.npt.sizes[size].engagement;
  const r = ctx.od(size) / 2;
  return [
    turned('brassThread', [[-inlet, r * 0.955], [-inlet + thread, r]]),
    hex('brass', [-inlet + thread, 0, 0], PX, Math.max(0.2, inlet - thread - R * 0.7), R * 1.7),
    turned('brass', [[-R * 0.75, R * 0.85], [-R * 0.4, R], [R * 0.7, R], [R, R * 0.8]]),
    bar('brass', [0, 0, 0], PY, outlet, R * 0.88),
    turned(cap, [[R, R * 0.66], [top - 0.25, R * 0.6], [top, R * 0.4]]),
    box('steel', [top - 0.18, -R * 0.55, 0], [0.05, R * 0.75, 0.22], { round: 0.03 }),
  ];
}

export function heaterRelief(part, ctx) {
  const inlet = spec(part, 'inlet').position.from_center;
  const outlet = spec(part, 'outlet').position.from_center;
  return {
    prims: reliefBody(ctx, { inlet, outlet, top: part.height - inlet, R: part.diameter / 2, cap: 'leverRed' }),
    ports: { inlet: port(part, 'inlet', [-inlet, 0, 0], NX), outlet: port(part, 'outlet', [0, outlet, 0], PY) },
    path: [[-inlet, 0, 0], [0, 0, 0], [0, outlet, 0]],
  };
}

export function tankRelief(part, ctx) {
  const { A, B, C, probe_diameter: pd } = part.extra;
  const inlet = spec(part, 'inlet').position.from_center;
  return {
    prims: [
      ...reliefBody(ctx, { inlet, outlet: A, top: B, R: part.diameter / 2, cap: 'brass', size: '1' }),
      rod('copper', -C, -inlet, pd / 2, { inside: true }),
    ],
    ports: { inlet: port(part, 'inlet', [-inlet, 0, 0], NX), outlet: port(part, 'outlet', [0, A, 0], PY) },
    path: [[-inlet, 0, 0], [0, 0, 0], [0, A, 0]],
  };
}

/** Local x points out of the tank. */
export function well(part, ctx) {
  const { insertion, overall_length: L, shell_od: od } = part.extra;
  const e = ctx.npt.sizes['3/4'].engagement;
  const r = ctx.od('3/4') / 2;
  const out = Math.max(L - insertion, e + 0.6);
  return {
    prims: [
      rod('copper', -insertion, 0, od / 2, { inside: true }),
      turned('brassThread', [[0, r * 0.955], [e, r]]),
      hex('brass', [e, 0, 0], PX, 0.55, r * 2.1),
      rod('brass', e + 0.55, out, od / 2 + 0.12),
    ],
    ports: { tank: port(part, 'tank', [0, 0, 0], NX) },
    path: [],
    mouth: [out, 0, 0],
  };
}

export function drainValve(part, ctx) {
  const L = part.length;
  const e = ctx.npt.sizes['3/4'].engagement;
  const r = ctx.od('3/4') / 2;
  const R = part.diameter / 2;
  return {
    prims: [
      turned('brassThread', [[0, r * 0.955], [e, r]]),
      hex('brass', [e, 0, 0], PX, L * 0.16, R * 2),
      rod('brass', e, L, R * 0.8),
      bar('brass', [L * 0.52, 0, 0], PY, R + 0.7, R * 0.6),
      bar('leverRed', [L * 0.52, R + 0.7, 0], PY, 0.35, R * 1.25),
      turned('brassThread', [[L * 0.8, R * 0.81], [L, R * 0.81]]),
    ],
    ports: { tank: port(part, 'tank', [0, 0, 0], NX), hose: port(part, 'hose', [L, 0, 0], PX) },
    path: [],
  };
}

/** Boxes on a thin post. Origin on the floor, front faces +z. */
export function post(size, base, height) {
  return [
    box('stand', [0, 0.15, 0], [base / 2, 0.15, base / 2], { round: 0.1 }),
    box('stand', [0, height / 2 + 0.15, 0], [size / 2, height / 2 - 0.15, size / 2]),
  ];
}

export function control(part) {
  const [W, H, D] = [part.width, part.height, part.length];
  return {
    prims: [
      box('controlBody', [0, H / 2, D / 2], [W / 2, H / 2, D / 2], { round: 0.18 }),
      box('display', [0, H * 0.7, D + 0.01], [W * 0.32, H * 0.09, 0.03], { round: 0.02 }),
      ...[-1, 0, 1].map((i) => box('leverBlack', [i * W * 0.22, H * 0.52, D + 0.02], [W * 0.075, H * 0.025, 0.05], { round: 0.03 })),
    ],
    ports: {},
    path: [],
    glands: { power: [-W * 0.3, 0, D / 2], pump: [0, 0, D / 2], sensor: [W * 0.3, 0, D / 2] },
  };
}

export function outlet(part) {
  const [W, H, D] = [part.width, part.height, part.length];
  const socket = (y) => box('socket', [0, y, D + 0.02], [W * 0.24, H * 0.13, 0.05], { round: 0.1 });
  return {
    prims: [
      box('outletBox', [0, H / 2, D / 2 - 0.05], [W / 2 - 0.15, H / 2 - 0.15, D / 2 - 0.05]),
      box('outletPlate', [0, H / 2, D - 0.05], [W / 2, H / 2, 0.06], { round: 0.05 }),
      socket(H * 0.72),
      socket(H * 0.28),
    ],
    ports: {},
    path: [],
    sockets: { top: [0, H * 0.72, D + 0.07], bottom: [0, H * 0.28, D + 0.07] },
  };
}

