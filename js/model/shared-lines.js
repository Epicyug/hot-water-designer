// Lines the whole system shares: hot and cold mains, mixing valve,
// city water, expansion tank and the recirculating line.
import { dist, sub, makeFrame } from './vec.js';
import { placeAt, placeShapes, runChain } from './assembly.js';
import { bridge, cornerAt, fittingAt, reach } from './mains.js';
import { arc, tube } from './prims.js';
import { ab, pipeStep, pressToThread, threadToPress, PIPE, UP, DOWN, RIGHT, LEFT, FRONT, BACK } from './steps.js';

/** The city water tee, met from its left end. */
const teeAfter = (asm, from, x, meta) => fittingAt(asm, from, reach(from, [x, 0, 0]), { part: 'tee_221_5', entry: 'run_a', exit: 'run_b', up: FRONT }, PIPE.cold, meta);
/** The city water tee, joined to the cold main on its right and to `low` on its left. */
function teeBefore(asm, low, start, x, meta) {
  const tee = fittingAt(asm, start, reach(start, [x, 0, 0]), { part: 'tee_221_5', entry: 'run_b', exit: 'run_a', up: FRONT }, PIPE.cold, meta);
  bridge(asm, low, tee.ports.run_a, 'cu_2', PIPE.cold, meta);
  return tee;
}

/** Hot main to the mixing valve, and the cold pipe that feeds its other side. `many` tanks: the cold main is fed from its far end (see cold-feed.js). */
export function mixingLines(asm, hotTee, coldTee, many) {
  const s = asm.ctx.layout.mains;
  const hot = { line: 'Hot out main' };
  const cold = { line: 'Cold in main' };
  const supply = runChain(asm, hot.line, hotTee.ports.run_a, [
    pipeStep('cu_2', s.mixing_exposed, PIPE.hot), pressToThread('adapt_2'), { part: 'mixing', entry: 'hot', exit: 'mixed', up: UP },
  ], { meta: hot });
  const valve = supply.last;
  const out = runChain(asm, 'Hot water to rooms', valve.ports.mixed, [threadToPress('adapt_2'), pipeStep('cu_2', s.stub_exposed, PIPE.hot)], { meta: { line: 'Hot water to rooms' } });
  const first = runChain(asm, cold.line, valve.ports.cold, [threadToPress('adapt_2'), pipeStep('cu_2', many ? s.many_mixing_cold_exposed : s.mixing_cold_exposed, PIPE.cold), ab('ell_2', { up: BACK })], { meta: cold });
  const back = cornerAt(asm, first.end, first.end.p[2] - coldTee.frame.o[2], DOWN, PIPE.cold, cold);
  const low = cornerAt(asm, back.ports.b, back.ports.b.p[1] - coldTee.frame.o[1], RIGHT, PIPE.cold, cold);
  const cityTee = many ? teeAfter(asm, low.ports.b, -s.many_city_tee_left_of_tank, cold) : teeBefore(asm, low.ports.b, coldTee.ports.run_a, -s.city_tee_left_of_tank, cold);
  return { valve, out, corners: [first.last, back, low], cityTee };
}

/** Built from the cold main outward. The water runs the other way. */
export function cityLine(asm, cityTee) {
  const s = asm.ctx.layout.city_line;
  const copper = (exposed) => pipeStep('cu_112', exposed, PIPE.cold);
  const corner = asm.ctx.part('ell_112').extra.L_center_to_end;
  const port = cityTee.ports.branch;
  const forward = s.forward - sub(port.p, cityTee.frame.o)[2] - corner;
  return runChain(asm, 'City water in', port, [
    copper(forward), ab('ell_112', { up: LEFT }), copper(s.elbow_to_recirc_exposed),
    { part: 'tee_112', entry: 'run_a', exit: 'run_b', up: FRONT }, copper(s.tee_to_tee_exposed),
    { part: 'tee_exp', entry: 'run_a', exit: 'run_b', up: DOWN }, copper(s.tee_to_check_exposed),
    { part: 'check_112', entry: 'out', exit: 'in', up: UP }, copper(s.check_to_valve_exposed), ab('ball_112', { up: UP }), copper(s.stub_exposed),
  ], { meta: {} });
}

/** The ST-42V stands on the floor and takes its pipe through the base, so a drawn pipe links it to the shutoff. */
export function expansionLine(asm, tee) {
  const s = asm.ctx.layout.expansion;
  const meta = { line: 'Expansion tank' };
  const chain = runChain(asm, meta.line, tee.ports.branch, [ab('nip_34x2'), ab('ball_34', { up: LEFT })], { meta });
  const p = chain.end.p;
  const tank = placeAt(asm, 'expansion_20', makeFrame([p[0] + s.right, 0, p[2] + s.forward], RIGHT, UP), meta);
  const r = 1.5;
  const low = 1.6;
  const dir = [s.right, 0, s.forward].map((v) => v / Math.hypot(s.right, s.forward));
  const turn = arc([p[0] + dir[0] * r, low + r, p[2] + dir[2] * r], dir.map((v) => -v), DOWN, r);
  const inside = asm.ctx.part('expansion_20').diameter / 2 - 2;
  const end = [tank.frame.o[0] - dir[0] * inside, low, tank.frame.o[2] - dir[2] * inside];
  const link = placeShapes(asm, 'expansion-pipe', [tube(PIPE.cold, [[p[0], p[1] + 0.55, p[2]], ...turn, end], asm.ctx.od('3/4 tube') / 2)], {
    name: 'Pipe to the expansion tank, 3/4 in', note: 'Not in your PDFs. This tank stands on the floor and its connection is in the base, so it needs this extra pipe.', ...meta, near: [chain.last.id, tank.id],
  });
  return { chain, tank, link };
}

/** Built from the tee back to the building. The water runs the other way. */
export function recircLine(asm, tee) {
  const s = asm.ctx.layout.recirculating_line;
  const copper = (exposed) => pipeStep('cu_34', exposed, PIPE.hot);
  const corner = asm.ctx.part('ell_34').extra.L_center_to_end;
  const port = tee.ports.branch;
  return runChain(asm, 'Recirculating line', port, [
    copper(s.forward - dist(port.p, tee.frame.o) - corner), ab('ell_34', { up: LEFT }), copper(s.elbow_to_check_exposed),
    { part: 'check_34', entry: 'out', exit: 'in', up: UP }, copper(s.check_to_pump_exposed), pressToThread('adapt_m34'),
    { part: 'flange_34', entry: 'pipe', exit: 'pump', up: UP }, { part: 'recirc_pump', entry: 'discharge', exit: 'suction', up: UP },
    { part: 'flange_drain', entry: 'pump', exit: 'pipe', up: UP }, threadToPress('adapt_m34'), copper(s.stub_exposed),
  ], { meta: {} });
}
