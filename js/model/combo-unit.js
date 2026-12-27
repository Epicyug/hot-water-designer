// Individual Combo, one unit: a heater with its own pump, straight to its own tank in 1 in pipe.
import { createAssembly, runChain } from './assembly.js';
import { bridge, reach, smallCornerAt } from './mains.js';
import { ab, pipeStep, FRONT, LEFT, PIPE, RIGHT, UP } from './steps.js';
import { directLine, finishTank, standTank } from './tank-lines.js';
import { heaterPort, placeHeaterUnit } from './heater-lines.js';
import { pumpLine } from './pump-lines.js';

/** One corner, then one shutoff on the level pipe. */
const hotSteps = ({ heaters, combo }, side) => [
  pipeStep('cu_1', heaters.hot_exposed, PIPE.hot), ab('ell_1', { up: side }), pipeStep('cu_1', combo.hot_valve_exposed, PIPE.hot), ab('ball_1p', { up: FRONT }),
];
const cornerOf = (line) => line.parts.find((p) => p.partId === 'ell_1');

/** The heater hangs at the height that makes its hot pipe run level into the tank. Found by hanging one and measuring. */
function levelBottom(ctx, height, steps) {
  const start = ctx.layout.heaters.case_bottom_height;
  const trial = placeHeaterUnit(createAssembly(ctx), 0, 0, 0, RIGHT, { bottom: start, coldSteps: [], hotSteps: steps });
  return start + height - cornerOf(trial.hot).frame.o[1];
}

/**
 * `tankX` and `heaterX` are their center lines. The pipes run whichever way the heater is; the heater and the tank
 * themselves are never mirrored, so their ports stay in their real places.
 */
export function placeUnit(asm, index, { tankX, heaterX }) {
  const { ctx } = asm;
  const { layout } = ctx;
  const n = index + 1;
  const toHeater = heaterX < tankX ? LEFT : RIGHT;
  const toTank = heaterX < tankX ? RIGHT : LEFT;
  const meta = { unit: `Tank ${n}` };
  const tank = standTank(asm, [tankX, 0, 0], meta);
  const port = (name, line, level, mat) => runChain(asm, line, tank.ports[name], directLine(level, mat, toHeater), { meta });
  const spread = heaterPort(ctx, 'hot_out').from_back - heaterPort(ctx, 'cold_in').from_back;
  const fromTank = port('to_pump', 'Tank, water to pump', layout.combo.front_exposed, PIPE.cold);
  const heated = port('hot_return', 'Tank, heated water in', layout.combo.front_exposed + spread, PIPE.hot);
  const extras = finishTank(asm, tank, meta);

  const pumpMeta = { unit: `Pump ${n}` };
  const pump = pumpLine(asm, fromTank.end, pumpMeta);
  const steps = hotSteps(layout, toTank);
  const bottom = levelBottom(ctx, heated.last.frame.o[1], steps);
  const heater = placeHeaterUnit(asm, index, heaterX, fromTank.last.frame.o[2], toTank, { bottom, coldSteps: [], hotSteps: steps });
  const line = { ...pumpMeta, line: 'Cooler water to heater' };
  const corner = smallCornerAt(asm, pump.end, reach(pump.end, heater.cold.end.p), UP, PIPE.cold, line);
  const riser = bridge(asm, corner.ports.b, heater.cold.end, 'cu_1', PIPE.cold, line);
  const level = bridge(asm, heater.hot.end, heated.end, 'cu_1', PIPE.hot, { unit: `Heater ${n}`, line: 'Heated water to tank' });
  return { tank, fromTank, heated, ...extras, pump, corner, riser, level, heater, toHeater, toTank, meta };
}
