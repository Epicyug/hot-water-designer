// Builds the whole system for a plan: any number of heaters and tanks inside the limits.
// World axes: x = right, y = up, z = toward the viewer. The first tank stands at the origin,
// more tanks go to the right. The pumps are to its left, then the heaters.
import { scale, sub } from './vec.js';
import { createContext } from './context.js';
import { createAssembly } from './assembly.js';
import { placeTank } from './tank-lines.js';
import { placeHeaterUnit, heaterPort } from './heater-lines.js';
import { placePumps, joinHeaters } from './pump-lines.js';
import { cappedEnd, joinTees } from './mains.js';
import { heatedMain, mixingLines, cityLine, expansionLine, recircLine } from './shared-lines.js';
import { heaterPower, linkCable, controls } from './supports.js';
import { flowPaths, stubLabels } from './flows.js';
import { bounds } from './solids.js';
import { PIPE, UP } from './steps.js';

const range = (n) => Array.from({ length: n }, (_, i) => i);
const teeOf = (chain) => chain.parts.at(-1);

function tankMains(asm, tanks) {
  [['fromTank', PIPE.cold, 'From tanks'], ['heated', PIPE.hot, 'Heated water to tanks'], ['cold', PIPE.cold, 'Cold in main'], ['hot', PIPE.hot, 'Hot out main']].forEach(([key, mat, line]) => {
    const tees = tanks.map((t) => teeOf(t[key]));
    joinTees(asm, tees, mat, { line });
    cappedEnd(asm, tees.at(-1).ports.run_b, mat, { line }, UP);
  });
}

function heaterMains(asm, heaters) {
  [['cold', PIPE.cold, 'Tank water to heaters'], ['hot', PIPE.hot, 'Heated water to tanks']].forEach(([key, mat, line]) => {
    const tees = heaters.map((h) => h[key].last);
    joinTees(asm, tees, mat, { line });
    cappedEnd(asm, tees[0].ports.run_a, mat, { line }, UP);
  });
}

/** Everything moves away from the middle by the same share, so parts keep their places as they spread. */
function spread(asm) {
  const boxes = asm.instances.map((i) => i.prims.map(bounds).reduce((a, b) => a.map(([lo, hi], k) => [Math.min(lo, b[k][0]), Math.max(hi, b[k][1])])));
  const all = boxes.reduce((a, b) => a.map(([lo, hi], k) => [Math.min(lo, b[k][0]), Math.max(hi, b[k][1])]));
  const mid = all.map(([lo, hi]) => (lo + hi) / 2);
  const base = [mid[0], 0, mid[2]];
  return asm.instances.map((inst, i) => ({ ...inst, explode: scale(sub(boxes[i].map(([lo, hi]) => (lo + hi) / 2), base), asm.ctx.look.explode_scale) }));
}

/** A missing size shows up as a position that is not a number. */
function assertPlaced(instances) {
  const lost = instances.filter((i) => !i.prims.every((p) => (p.pts ?? [p.o ?? p.c]).flat().every(Number.isFinite)));
  if (lost.length) throw new Error(`These parts could not be placed, a size is missing in dimensions.json: ${lost.map((i) => i.id).join(', ')}`);
}

export function buildSystem(dims, layout, plan) {
  const ctx = createContext(dims, layout);
  const asm = createAssembly(ctx);
  const spreadOfPorts = heaterPort(ctx, 'hot_out').from_back - heaterPort(ctx, 'cold_in').from_back;
  const tanks = range(plan.tanks).map((i) => placeTank(asm, i, spreadOfPorts));
  tankMains(asm, tanks);
  const pumps = placePumps(asm, plan, teeOf(tanks[0].fromTank));
  const nearest = pumps.outTees[0].frame.o[0] - layout.heaters.gap_to_pumps;
  const depth = pumps.corner.frame.o[2];
  const heaters = range(plan.heaters).map((i) => placeHeaterUnit(asm, i, nearest - (plan.heaters - 1 - i) * layout.heaters.spacing, depth));
  heaterMains(asm, heaters);
  const joint = joinHeaters(asm, pumps.outTees, heaters.at(-1).cold.last);
  const heated = heatedMain(asm, heaters.at(-1).hot.last, teeOf(tanks[0].heated));
  const mix = mixingLines(asm, teeOf(tanks[0].hot), teeOf(tanks[0].cold));
  const city = cityLine(asm, mix.cityTee);
  const find = (id) => city.parts.find((p) => p.partId === id);
  const expansion = expansionLine(asm, find('tee_exp'));
  const back = recircLine(asm, find('tee_112'));
  heaters.forEach((h) => heaterPower(asm, h.heater));
  heaters.slice(1).forEach((h, i) => linkCable(asm, heaters[i].heater, h.heater));
  controls(asm, plan, pumps.pumps.map((p) => p.parts.find((q) => q.partId === 'pump')), tanks[0].well, back.parts.find((p) => p.partId === 'recirc_pump'));
  assertPlaced(asm.instances);
  const lines = { tanks, heaters, pumps, joint, heated, mix, city, back };
  const openByDesign = [
    { inst: expansion.chain.last.id, port: 'b' }, { inst: expansion.tank.id, port: 'inlet' },
    ...tanks.map((t) => ({ inst: t.relief.ids.at(-1), port: 'b' })),
    ...heaters.map((h) => ({ inst: h.relief.ids.at(-1), port: 'b' })),
    ...heaters.map((h) => ({ inst: asm.instances.find((i) => i.partId === 'pvc_adapt' && i.unit === h.heater.unit).id, port: 'slip' })),
  ];
  return { ctx, plan, instances: spread(asm), joints: asm.joints, chains: asm.chains, openByDesign, flows: flowPaths(plan, lines), stubs: stubLabels(lines) };
}
