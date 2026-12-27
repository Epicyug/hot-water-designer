// One tankless heater with everything that hangs below it.
import { along, scale, makeFrame, add } from './vec.js';
import { placeAt, placeShapes, recordJoint, runChain } from './assembly.js';
import { jointOverlap } from './joints.js';
import { arc, tube } from './prims.js';
import { ab, pipeStep, pipeFill, threadToPress, PIPE, UP, DOWN, FRONT, BACK, RIGHT } from './steps.js';

export const heaterPort = (ctx, name) => ctx.part('heater').ports.find((p) => p.name === name).position;

/** The flex line hangs straight down at its real length. Its male end screws right into the isolation valve. */
function straightFlex(asm, from, meta) {
  const { length, extra } = asm.ctx.part('flex');
  const thread = jointOverlap(from, { kind: 'npt-m', size: '3/4' }, asm.ctx.npt);
  const top = along(from.p, from.d, -thread);
  const pts = [along(top, from.d, thread + extra.nut_height), along(top, from.d, length - extra.nut_height)];
  const ends = { top, topDir: scale(from.d, -1), bottom: along(top, from.d, length), bottomDir: from.d };
  const inst = placeAt(asm, 'flex', makeFrame([0, 0, 0], RIGHT, UP), meta, { pts, ends });
  recordJoint(asm, from, inst.ports.top);
  return inst;
}

/** Under the adapter: a corner toward the middle of the pair, then a shutoff. */
const cornerAndShutoff = (s, { drop, side, stem, mat }) => [pipeStep('cu_1', drop, mat), ab('ell_1', { up: side }), pipeStep('cu_1', s.valve_exposed, mat), ab('ball_1p', { up: stem })];

/** Heater port, isolation valve, flex line, adapter, then the given steps. */
function waterLine(asm, name, port, valve, steps, meta) {
  const upper = runChain(asm, name, port, [{ part: valve, entry: 'heater_union', exit: 'pipe', up: FRONT }], { meta });
  const flex = straightFlex(asm, upper.end, { ...meta, line: name });
  const rest = runChain(asm, name, flex.ports.bottom, [threadToPress('adapt_1x34'), ...steps], { meta });
  return { from: port, parts: [...upper.parts, flex, ...rest.parts], valve: upper.parts[0], end: rest.end };
}

/** Plastic drain: a short offset toward the viewer keeps it clear of the big pipes. Drawn, not a real cut. */
function condensateDrain(asm, heater, meta) {
  const s = asm.ctx.layout.heaters;
  const adapter = runChain(asm, 'Condensate drain', heater.ports.condensate, [{ part: 'pvc_adapt', entry: 'thread', exit: 'slip' }], { meta }).last;
  const start = adapter.ports.slip.p;
  const r = 1.2;
  const forward = s.drain_forward + heaterPort(asm.ctx, 'hot_out').from_back - heaterPort(asm.ctx, 'condensate').from_back;
  const first = arc(add(start, [0, -1, r]), [0, 0, -1], DOWN, r);
  const second = arc(add(start, [0, -1 - 2 * r, forward - r]), UP, FRONT, r);
  const end = [start[0], s.drain_above_floor, start[2] + forward];
  const inst = placeShapes(asm, `condensate-${heater.id}`, [tube(PIPE.condensate, [add(start, [0, 0.6, 0]), ...first, ...second, end], asm.ctx.od('1/2 PVC') / 2)], {
    name: 'Heater drain pipe, 1/2 in PVC', note: 'Open end over the floor drain. Drawn as one bent pipe.', line: 'Condensate drain', near: [adapter.id], ...meta,
  });
  return { inst: inst.id, end };
}

function gasLine(asm, heater, meta) {
  const drip = runChain(asm, 'Gas drip leg', heater.ports.gas, [
    { part: 'gas_tee', entry: 'run_a', exit: 'run_b', up: RIGHT }, ab('gas_nipple'), { part: 'gas_cap', entry: 'a' },
  ], { meta });
  return runChain(asm, 'Gas supply', drip.parts[0].ports.branch, [ab('gas_nipple'), ab('gas_valve', { up: FRONT })], { meta });
}

/** Relief valve on the hot isolation valve, and its own drain pipe in front of the mains. */
function reliefLine(asm, valve, meta) {
  return runChain(asm, 'Heater relief', valve.ports.relief, [
    { part: 'heater_relief', entry: 'inlet', exit: 'outlet', up: DOWN }, threadToPress('adapt_m34'), pipeFill('cu_34', PIPE.relief),
  ], { endHeight: asm.ctx.layout.heaters.drain_above_floor, meta });
}

/**
 * `side` points from this heater to the middle of its pair. `coldDepth` is how far forward its cold port stands.
 * Individual Combo gives its own case height and its own steps under the flex lines.
 */
export function placeHeaterUnit(asm, index, x, coldDepth, side, { bottom, coldSteps, hotSteps } = {}) {
  const s = asm.ctx.layout.heaters;
  const meta = { unit: `Heater ${index + 1}` };
  const o = [x, bottom ?? s.case_bottom_height, coldDepth - heaterPort(asm.ctx, 'cold_in').from_back];
  const heater = placeAt(asm, 'heater', makeFrame(o, RIGHT, UP), { line: 'Heater', ...meta });
  const cold = waterLine(asm, 'Heater, cold side', heater.ports.cold_in, 'isolation_cold', coldSteps ?? cornerAndShutoff(s, { drop: s.cold_exposed, side, stem: BACK, mat: PIPE.cold }), meta);
  const hot = waterLine(asm, 'Heater, hot side', heater.ports.hot_out, 'isolation_hot', hotSteps ?? cornerAndShutoff(s, { drop: s.hot_exposed, side, stem: FRONT, mat: PIPE.hot }), meta);
  const vent = (name, port) => runChain(asm, name, heater.ports[port], [{ part: 'pvc_2', exposed: s.vent_exposed, opts: { size: '2', kind: 'pvc' } }], { meta });
  return {
    heater, cold, hot, relief: reliefLine(asm, hot.valve, meta), gas: gasLine(asm, heater, meta), drain: condensateDrain(asm, heater, meta),
    exhaust: vent('Exhaust', 'exhaust'), intake: vent('Air intake', 'air_intake'),
  };
}
