// Individual Combo, the pipes the units share. One unit has none, two join at one tee in the
// exact middle, three or four share a cold main fed at the left and a hot main that leaves at the right.
import { runChain } from './assembly.js';
import { bridge, cappedEnd, cornerAt, fittingAt, joinTees, reach } from './mains.js';
import { ab, pipeStep, FRONT, LEFT, PIPE, RIGHT, UP } from './steps.js';
import { MAIN_TEE, unionEnd } from './tank-lines.js';

const SMALL = Object.freeze({ elbow: 'ell_112', pipe: 'cu_112' });
const COLD = { line: 'Cold in main' };
const HOT = { line: 'Hot out main' };
const copper = (exposed, mat) => pipeStep('cu_112', exposed, mat);

/** City water from the tank side outward: recirculating tee, check valve, shutoff, open end. `up` is square to the pipe. */
const citySteps = ({ combo, city_line: s }, { branch, up }) => [
  copper(combo.city_exposed, PIPE.cold), { part: 'tee_112', entry: 'run_a', exit: 'run_b', up: branch }, copper(combo.city_exposed, PIPE.cold),
  { part: 'check_112', entry: 'out', exit: 'in', up }, copper(s.check_to_valve_exposed, PIPE.cold), ab('ball_112', { up }), copper(s.stub_exposed, PIPE.cold),
];

/** Straight up from the tank: nipples, union and shutoff, then `end`. */
function hotLine(asm, unit, end) {
  const s = asm.ctx.layout.tanks;
  return runChain(asm, 'Tank, hot out', unit.tank.ports.hot_out, [...unionEnd, copper(s.valve_exposed, PIPE.hot), ab('ball_112', { up: FRONT }), ...end], { meta: unit.meta });
}
/** Straight back from the tank: nipples and union, then `end`. */
const coldLine = (asm, unit, end) => runChain(asm, 'Tank, cold in', unit.tank.ports.cold_in, [...unionEnd, copper(asm.ctx.layout.tanks.rear_exposed, PIPE.cold), ...end], { meta: unit.meta });
const expansionTee = (unit) => ({ part: 'tee_exp', entry: 'run_a', exit: 'run_b', up: unit.expansionSide });
/** With two or more units each has its expansion tank next to the tank, then its shutoff, and a corner up. A unit that is shut off keeps its expansion tank. */
function unitCold(asm, unit) {
  const s = asm.ctx.layout.tanks;
  return coldLine(asm, unit, [expansionTee(unit), copper(s.valve_exposed, PIPE.cold), ab('ball_112', { up: UP }), copper(s.valve_exposed, PIPE.cold), ab('ell_112', { up: UP })]);
}
const cityUp = (asm, tee) => runChain(asm, 'City water in', tee.ports.branch, citySteps(asm.ctx.layout, { branch: FRONT, up: FRONT }), { meta: {} });

function oneUnit(asm, [unit]) {
  const { layout } = asm.ctx;
  const hot = hotLine(asm, unit, [copper(layout.mains.stub_exposed, PIPE.hot)]);
  const cold = coldLine(asm, unit, [expansionTee(unit), ...citySteps(layout, { branch: UP, up: UP })]);
  return { hot: [hot], cold: [cold], out: hot, city: cold };
}

/** Both units join here. The tee sits in the exact middle, so both pipes are the same length. */
function middleTee(asm, [left, right], mat, meta) {
  const x = (left.p[0] + right.p[0]) / 2;
  const tee = fittingAt(asm, left, reach(left, [x, 0, 0]), { part: 'tee_15', entry: 'run_a', exit: 'run_b', up: UP }, mat, meta, SMALL.pipe);
  bridge(asm, tee.ports.run_b, right, SMALL.pipe, mat, meta);
  return tee;
}

function twoUnits(asm, units) {
  const { layout } = asm.ctx;
  const inward = [RIGHT, LEFT];
  const hot = units.map((u, i) => hotLine(asm, u, [copper(layout.tanks.hot_exposed, PIPE.hot), ab('ell_112', { up: inward[i] })]));
  const cold = units.map((u) => unitCold(asm, u));
  const tops = cold.map(({ end }, i) => cornerAt(asm, end, layout.combo.cold_main_height - end.p[1], inward[i], PIPE.cold, { ...units[i].meta, line: 'Tank, cold in' }, SMALL));
  const hotTee = middleTee(asm, hot.map((h) => h.end), PIPE.hot, HOT);
  const coldTee = middleTee(asm, tops.map((t) => t.ports.b), PIPE.cold, COLD);
  const out = runChain(asm, 'Hot water to rooms', hotTee.ports.branch, [copper(layout.mains.stub_exposed, PIPE.hot)], { meta: {} });
  return { hot, cold, tops, hotTee, coldTee, out, city: cityUp(asm, coldTee) };
}

/** Cold comes in at the left and hot leaves at the right, so hot and cold pipe together are equal for every unit. */
function manyUnits(asm, units) {
  const { layout } = asm.ctx;
  const hot = units.map((u) => hotLine(asm, u, [copper(layout.tanks.hot_exposed, PIPE.hot), MAIN_TEE]));
  const cold = units.map((u) => unitCold(asm, u));
  const coldTees = cold.map(({ end }, i) => fittingAt(asm, end, layout.combo.cold_main_height - end.p[1], MAIN_TEE, PIPE.cold, { ...units[i].meta, line: 'Tank, cold in' }, SMALL.pipe));
  const hotTees = hot.map((h) => h.last);
  joinTees(asm, hotTees, PIPE.hot, HOT);
  joinTees(asm, coldTees, PIPE.cold, COLD);
  const cityTee = fittingAt(asm, coldTees[0].ports.run_a, layout.combo.city_tee_left_of_tank, { part: 'tee_221_5', entry: 'run_b', exit: 'run_a', up: UP }, PIPE.cold, COLD);
  cappedEnd(asm, cityTee.ports.run_a, PIPE.cold, COLD);
  cappedEnd(asm, coldTees.at(-1).ports.run_b, PIPE.cold, COLD);
  cappedEnd(asm, hotTees[0].ports.run_a, PIPE.hot, HOT);
  const out = runChain(asm, 'Hot water to rooms', hotTees.at(-1).ports.run_b, [pipeStep('cu_2', layout.mains.stub_exposed, PIPE.hot)], { meta: {} });
  return { hot, cold, hotTees, coldTees, cityTee, out, city: cityUp(asm, cityTee) };
}

export const joinUnits = (asm, units) => (units.length === 1 ? oneUnit : units.length === 2 ? twoUnits : manyUnits)(asm, units);
