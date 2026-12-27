// Builds the whole system for a plan: any number of heaters and tanks inside the limits.
// World axes: x = right, y = up, z = toward the viewer. The first tank stands at the origin,
// standing.js says where the other tanks and the pairs of heaters go. Each pair has its pump below.
import { scale, sub } from './vec.js';
import { createContext } from './context.js';
import { createAssembly } from './assembly.js';
import { placeTank } from './tank-lines.js';
import { heaterPort } from './heater-lines.js';
import { heatedDirect, placeGroup, pumpLine, pumpStart } from './pump-lines.js';
import { cappedEnd, joinTees } from './mains.js';
import { coldRuns, heatedRuns } from './loop-mains.js';
import { coldFeed } from './cold-feed.js';
import { sharedPlaces } from './standing.js';
import { mixingLines, cityLine, expansionLine, recircLine } from './shared-lines.js';
import { heaterPower, linkCable, controls } from './supports.js';
import { heaterMain } from './main-parts.js';
import { flowPaths, stubLabels } from './flows.js';
import { bounds } from './solids.js';
import { BACK, DOWN, PIPE } from './steps.js';
import { comboSystem } from './combo.js';
import { HEATERS_PER_PUMP, isCombo } from '../plan/config.js';

const teeOf = (chain) => chain.parts.at(-1);

/** The hot and cold mains to the building. With two or more tanks the cold one is fed from the far end, so its capped end is at the first tank. */
function houseMains(asm, tanks) {
  [['cold', PIPE.cold, 'Cold in main', tanks.length > 1], ['hot', PIPE.hot, 'Hot out main', false]].forEach(([key, mat, line, cappedAtFirst]) => {
    const tees = tanks.map((t) => teeOf(t[key]));
    joinTees(asm, tees, mat, { line });
    cappedEnd(asm, cappedAtFirst ? tees[0].ports.run_a : tees.at(-1).ports.run_b, mat, { line });
  });
}

/** Heaters and pumps, group by group. `starts` are the corners where each pump line begins. */
function placeGroups(asm, plan, middles, starts) {
  return plan.groups.map((size, i) => {
    const meta = { unit: `Pump ${i + 1}` };
    const pump = pumpLine(asm, starts[i].ports.b, meta);
    const hotTurn = plan.direct ? DOWN : BACK; // straight down to the tank line, or back into the main
    return { ...placeGroup(asm, { size, hotTurn, first: i * HEATERS_PER_PUMP, middle: middles[i], depth: starts[i].frame.o[2], pump, meta }), pump, start: starts[i] };
  });
}

/** One pump and one tank: 1 in pipe all the way, exactly like the boiler PDF. */
function directLoop(asm, plan, tank, middles) {
  const groups = placeGroups(asm, plan, middles, [teeOf(tank.fromTank)]);
  return { groups, heated: heatedDirect(asm, groups[0].hotMiddle, teeOf(tank.heated)) };
}

/** More pumps or tanks: one loop of main pipe joins them, with capped ends for adding more. */
function mainsLoop(asm, plan, tanks, middles) {
  const main = heaterMain(plan);
  const cold = coldRuns(asm, tanks, middles, main);
  const groups = placeGroups(asm, plan, middles, cold.pumpTees.map((tee, i) => pumpStart(asm, tee, { unit: `Pump ${i + 1}`, line: 'Pump line' })));
  return { groups, cold, hot: heatedRuns(asm, tanks, groups, main) };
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

/** Shared: the heaters work together on all the tanks. */
function sharedSystem(asm, plan) {
  const { ctx } = asm;
  const { layout } = ctx;
  const spreadOfPorts = heaterPort(ctx, 'hot_out').from_back - heaterPort(ctx, 'cold_in').from_back;
  const at = sharedPlaces(plan, layout);
  const tanks = at.tanks.map((x, i) => placeTank(asm, i, x, plan.direct ? spreadOfPorts : 0, plan));
  houseMains(asm, tanks);
  const loop = plan.direct ? directLoop(asm, plan, tanks[0], at.middles) : mainsLoop(asm, plan, tanks, at.middles);
  const heaters = loop.groups.flatMap((g) => g.units);
  const many = plan.tanks > 1;
  const mix = mixingLines(asm, teeOf(tanks[0].hot), teeOf(tanks[0].cold), many);
  const feed = many ? coldFeed(asm, mix.cityTee, teeOf(tanks.at(-1).cold)) : [];
  const city = cityLine(asm, mix.cityTee);
  const find = (id) => city.parts.find((p) => p.partId === id);
  const expansion = expansionLine(asm, find('tee_exp'));
  const back = recircLine(asm, find('tee_112'));
  heaters.forEach((h) => heaterPower(asm, h.heater));
  heaters.slice(1).forEach((h, i) => linkCable(asm, heaters[i].heater, h.heater));
  controls(asm, plan, loop.groups.map((g) => g.pump.parts.find((q) => q.partId === 'pump')), tanks[0].well, back.parts.find((p) => p.partId === 'recirc_pump'));
  const lines = { tanks, heaters, loop, mix, feed, city, back };
  const openByDesign = [
    { inst: expansion.chain.last.id, port: 'b' }, { inst: expansion.tank.id, port: 'inlet' },
    ...tanks.map((t) => ({ inst: t.relief.ids.at(-1), port: 'b' })),
    ...heaters.map((h) => ({ inst: h.relief.ids.at(-1), port: 'b' })),
    ...heaters.map((h) => ({ inst: asm.instances.find((i) => i.partId === 'pvc_adapt' && i.unit === h.heater.unit).id, port: 'slip' })),
  ];
  return { openByDesign, flows: flowPaths(lines), stubs: stubLabels(lines) };
}

export function buildSystem(dims, layout, plan) {
  const ctx = createContext(dims, layout);
  const asm = createAssembly(ctx);
  const made = (isCombo(plan) ? comboSystem : sharedSystem)(asm, plan);
  assertPlaced(asm.instances);
  return { ctx, plan, instances: spread(asm), joints: asm.joints, chains: asm.chains, ...made };
}
