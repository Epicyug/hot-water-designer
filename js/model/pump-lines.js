// The pumps, one above the other between two upright pipes. One pump per heater, the last is the spare.
import { sub } from './vec.js';
import { runChain } from './assembly.js';
import { bridge, cornerAt, fittingAt, joinTees, reach } from './mains.js';
import { ab, pipeStep, pressToThread, threadToPress, teeOnBranch, PIPE, UP, LEFT } from './steps.js';

function pumpLine(asm, tee, meta) {
  const s = asm.ctx.layout.pumps;
  const copper = (exposed) => pipeStep('cu_1', exposed, PIPE.cold);
  return runChain(asm, 'Pump line', tee.ports.branch, [
    copper(s.tee_exposed), pressToThread('adapt_1c'),
    { part: 'pump_flange', entry: 'pipe', exit: 'pump', up: UP, opts: { side: -1 } },
    { part: 'pump', entry: 'suction', exit: 'discharge', up: UP },
    { part: 'pump_flange', entry: 'pump', exit: 'pipe', up: UP, opts: { side: 1 } },
    threadToPress('adapt_1c'), copper(s.to_check_exposed),
    { part: 'check_1', entry: 'in', exit: 'out', up: UP }, copper(s.check_exposed), teeOnBranch('tee_221', UP),
  ], { meta });
}

const capOff = (asm, port, meta) => runChain(asm, meta.line, port, [pipeStep('cu_2', asm.ctx.layout.pumps.header_stub, PIPE.cold), { part: 'cap_p2', entry: 'a' }], { meta });

/** From the first tank's tee: corner, upright with one tee per pump, then each pump across to the second upright. */
export function placePumps(asm, plan, tankTee) {
  const s = asm.ctx.layout.pumps;
  const from = { line: 'From tanks' };
  const to = { line: 'Tank water to heaters' };
  const start = tankTee.ports.run_a;
  const corner = cornerAt(asm, start, reach(start, [-s.header_left_of_tank, 0, 0]), UP, PIPE.cold, from);
  const tees = Array.from({ length: plan.pumps }).reduce((list, _, i) => {
    const port = i ? list[i - 1].ports.run_b : corner.ports.b;
    const height = corner.frame.o[1] + s.first_above_main + i * s.spacing;
    const tee = fittingAt(asm, port, height - port.p[1], { part: 'tee_221', entry: 'run_a', exit: 'run_b', up: LEFT }, PIPE.cold, from);
    return [...list, tee];
  }, []);
  capOff(asm, tees.at(-1).ports.run_b, from);
  const pumps = tees.map((tee, i) => pumpLine(asm, tee, { unit: `Pump ${i + 1}${plan.spare && i === tees.length - 1 ? ' (spare)' : ''}` }));
  const outTees = pumps.map((p) => p.last);
  joinTees(asm, outTees, PIPE.cold, to);
  capOff(asm, outTees.at(-1).ports.run_b, to);
  return { corner, tees, pumps, outTees };
}

/** Second upright down to the main under the heaters, then across to the nearest heater. */
export function joinHeaters(asm, outTees, coldTee) {
  const meta = { line: 'Tank water to heaters' };
  const port = outTees[0].ports.run_a;
  const drop = -sub(coldTee.frame.o, port.p)[1];
  const corner = cornerAt(asm, port, drop, LEFT, PIPE.cold, meta);
  bridge(asm, corner.ports.b, coldTee.ports.run_b, 'cu_2', PIPE.cold, meta);
  return corner;
}
