// Heaters in pairs, piped like the boiler PDF: one pump for each pair, and tees exactly
// in the middle so the pipe to and from both heaters is the same length.
import { runChain } from './assembly.js';
import { bridge, fittingAt, reach, smallCornerAt } from './mains.js';
import { pipeStep, pressToThread, threadToPress, PIPE, UP, DOWN, LEFT, RIGHT } from './steps.js';
import { heaterPort, placeHeaterUnit } from './heater-lines.js';

/** Off the main, a corner brings the water in line with the heaters. */
export const pumpStart = (asm, tee, meta) => smallCornerAt(asm, tee.ports.branch, asm.ctx.layout.pumps.line_in_front_of_main + tee.frame.o[2] - tee.ports.branch.p[2], LEFT, PIPE.cold, meta);

/** Level, pumping left: shutoff flange, pump, shutoff flange, straight pipe, check valve. */
export function pumpLine(asm, from, meta) {
  const s = asm.ctx.layout.pumps;
  const copper = (exposed) => pipeStep('cu_1', exposed, PIPE.cold);
  return runChain(asm, 'Pump line', from, [
    copper(s.start_exposed), pressToThread('adapt_1c'),
    { part: 'pump_flange', entry: 'pipe', exit: 'pump', up: UP, opts: { side: -1 } },
    { part: 'pump', entry: 'suction', exit: 'discharge', up: UP },
    { part: 'pump_flange', entry: 'pump', exit: 'pipe', up: UP, opts: { side: 1 } },
    threadToPress('adapt_1c'), copper(s.to_check_exposed), { part: 'check_1', entry: 'in', exit: 'out', up: UP },
  ], { meta });
}

/** The line between two heaters with its tee in the exact middle. One heater alone gets a corner there. */
function middleOf(asm, lines, x, turn, mat, meta) {
  const [left, right] = lines;
  const distance = x - left.end.p[0];
  if (!right) {
    const corner = smallCornerAt(asm, left.end, distance, turn, mat, meta);
    return { inst: corner, port: corner.ports.b };
  }
  const tee = fittingAt(asm, left.end, distance, { part: 'tee_1', entry: 'run_a', exit: 'run_b', up: turn }, mat, meta, 'cu_1');
  bridge(asm, tee.ports.run_b, right.end, 'cu_1', mat, meta);
  return { inst: tee, port: tee.ports.branch };
}

/** One or two heaters, and the pipe up from their pump. `first` counts the heaters to the left. `hotTurn`: which way the heated water leaves. */
export function placeGroup(asm, { size, hotTurn, first, middle, depth, pump, meta }) {
  const half = asm.ctx.layout.heaters.spacing / 2;
  const cold = heaterPort(asm.ctx, 'cold_in').x;
  const units = [-1, 1].slice(0, size).map((k, i) => placeHeaterUnit(asm, first + i, middle + k * half - cold, depth, k < 0 ? RIGHT : LEFT));
  const coldMiddle = middleOf(asm, units.map((u) => u.cold), middle, DOWN, PIPE.cold, { ...meta, line: 'Cooler water to heaters' });
  const hotMiddle = middleOf(asm, units.map((u) => u.hot), middle - cold + heaterPort(asm.ctx, 'hot_out').x, hotTurn, PIPE.hot, { ...meta, line: 'Heated water from heaters' });
  const line = { ...meta, line: 'Pump line' };
  const corner = smallCornerAt(asm, pump.end, reach(pump.end, [middle, 0, 0]), UP, PIPE.cold, line);
  bridge(asm, corner.ports.b, coldMiddle.port, 'cu_1', PIPE.cold, line);
  return { units, coldMiddle, hotMiddle, corner };
}

/** One pump and one tank: down from the middle, right, up, and into the tank, all in 1 in pipe. */
export function heatedDirect(asm, hotMiddle, tankCorner) {
  const meta = { line: 'Heated water to tank' };
  const height = asm.ctx.layout.mains.direct_heated_height;
  const top = tankCorner.ports.b;
  const right = smallCornerAt(asm, top, top.p[1] - height, LEFT, PIPE.hot, meta);
  const left = smallCornerAt(asm, right.ports.b, reach(right.ports.b, hotMiddle.port.p), UP, PIPE.hot, meta);
  bridge(asm, left.ports.b, hotMiddle.port, 'cu_1', PIPE.hot, meta);
  return [left, right];
}
