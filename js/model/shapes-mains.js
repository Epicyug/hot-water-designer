// Shapes used only by the bigger systems: mixing valve, balancing valve, 2 in cap,
// floor-standing expansion tank and drain pan.
import { turned, rod, bar, hex, box } from './prims.js';
import { nominal, kindOf } from './sizes.js';
import { pressSocket } from './shapes-fittings.js';

const NX = [-1, 0, 0];
const PX = [1, 0, 0];
const PY = [0, 1, 0];
const NY = [0, -1, 0];
const PZ = [0, 0, 1];
const NZ = [0, 0, -1];

const port = (part, name, p, d) => {
  const spec = part.ports.find((q) => q.name === name);
  if (!spec) throw new Error(`${part.id} has no port "${name}" in dimensions.json`);
  return { name, p, d, size: nominal(spec.size), kind: kindOf(spec) };
};

/** Local x runs from the hot inlet to the cold inlet, y up. The mixed outlet is higher and faces -z. */
export function mixingValve(part) {
  const { B_inlet_to_inlet: B, D_inlet_axis_to_outlet_axis: up, F_center_to_outlet: out, G_outlet_axis_to_top: top, H_outlet_axis_to_bottom: low } = part.extra;
  const h = B / 2;
  const R = part.diameter / 2;
  const base = up - low;
  return {
    prims: [
      turned('bronze', [[0, R * 0.7], [0.35, R * 0.85], [low * 0.75, R * 0.85], [low + 1.2, R * 0.72], [low + top * 0.55, R * 0.66]], [0, base, 0], PY),
      turned('leverBlack', [[low + top * 0.55, R * 0.5], [low + top - 0.2, R * 0.5], [low + top, R * 0.4]], [0, base, 0], PY),
      hex('bronze', [-h, 0, 0], PX, 0.9, 3),
      hex('bronze', [h, 0, 0], NX, 0.9, 3),
      rod('bronze', 0.9 - h, h - 0.9, 1.35),
      hex('bronze', [0, up, -out], PZ, 0.8, 3),
      bar('bronze', [0, up, 0], NZ, out - 0.8, 1.35),
    ],
    ports: { hot: port(part, 'hot', [-h, 0, 0], NX), cold: port(part, 'cold', [h, 0, 0], PX), mixed: port(part, 'mixed', [0, up, -out], NZ) },
    path: [[-h, 0, 0], [0, 0, 0], [0, up, 0], [0, up, -out]],
  };
}

/** Knob on +y. */
export function balancingValve(part) {
  const L = part.length;
  const R = part.diameter / 2;
  return {
    prims: [
      hex('brass', [0, 0, 0], PX, L * 0.24, R * 1.9),
      turned('brass', [[L * 0.24, R * 0.85], [L * 0.36, R], [L * 0.64, R], [L * 0.76, R * 0.85]]),
      hex('brass', [L * 0.76, 0, 0], PX, L * 0.24, R * 1.9),
      bar('leverBlack', [L / 2, R * 0.7, 0], PY, part.height - R * 0.7, 0.62),
    ],
    ports: { in: port(part, 'in', [0, 0, 0], NX), out: port(part, 'out', [L, 0, 0], PX) },
    path: [[0, 0, 0], [L, 0, 0]],
  };
}

export function pressCap(part, ctx) {
  const L = part.length;
  const { insertion } = part.extra;
  const r = ctx.od(`${nominal(part.ports[0].size)} tube`) / 2;
  return {
    prims: [pressSocket(ctx, 'copper', nominal(part.ports[0].size), [0, 0, 0], PX, insertion), bar('copper', [insertion, 0, 0], PX, L - insertion, r)],
    ports: { a: { ...port(part, 'a', [0, 0, 0], NX), insertion } },
    path: [[0, 0, 0], [L, 0, 0]],
  };
}

/** Stands on the floor, y up. The pipe goes in through its base. */
export function standingTank(part) {
  const H = part.height;
  const R = part.diameter / 2;
  const foot = 2.5;
  const k = R * 0.5;
  const dome = Array.from({ length: 9 }, (_, i) => (i / 8) * (Math.PI / 2));
  return {
    prims: [
      turned('stand', [[0, R * 0.8], [foot + 1, R * 0.8]], [0, 0, 0], PY),
      turned('expansionBlue', [
        ...dome.map((a) => [foot + k * (1 - Math.cos(a)), Math.max(0.5, R * Math.sin(a))]),
        ...dome.map((a) => [H - 0.4 - k * (1 - Math.sin(a)), R * Math.cos(a)]).filter(([, q]) => q > 0.01),
      ], [0, 0, 0], PY),
      bar('steel', [0, H - 0.6, 0], PY, 0.6, 0.35),
    ],
    ports: { inlet: port(part, 'inlet', [0, foot, 0], NY) },
    path: [],
  };
}

/** Round pan under the tank: a floor sheet and a low wall. Drawn around the tank's own base. */
export function drainPan(part) {
  const R = part.diameter / 2;
  const inside = part.extra.inside_diameter / 2;
  return {
    prims: [turned('steel', [[0, R], [0.08, R]], [0, 0, 0], PY), { t: 'pipe', mat: 'steel', o: [0, 0.08, 0], d: PY, L: part.height - 0.08, r: R, ri: inside }],
    ports: {},
    path: [],
  };
}

/** A plain wall box with two lights: the pump control. Size comes from layout.json. */
export const controlBox = ([W, H, D], [x, y, z]) => [
  box('controlBody', [x, y + H / 2, z + D / 2], [W / 2, H / 2, D / 2], { round: 0.2 }),
  box('outletPlate', [x, y + H * 0.5, z + D + 0.01], [W * 0.36, H * 0.32, 0.03], { round: 0.02 }),
  box('leverRed', [x - W * 0.16, y + H * 0.62, z + D + 0.06], [0.28, 0.28, 0.06], { round: 0.05 }),
  box('leverYellow', [x + W * 0.16, y + H * 0.62, z + D + 0.06], [0.28, 0.28, 0.06], { round: 0.05 }),
];
