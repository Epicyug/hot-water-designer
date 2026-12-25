// One tankless heater with everything that hangs below it.
import { along, scale, makeFrame, add } from './vec.js';
import { placeAt, placeShapes, recordJoint, runChain } from './assembly.js';
import { jointOverlap } from './joints.js';
import { arc, tube } from './prims.js';
import { ab, pipeStep, pipeFill, threadToPress, teeOnBranch, PIPE, UP, DOWN, FRONT, RIGHT } from './steps.js';

export const heaterPort = (ctx, name) => ctx.part('heater').ports.find((p) => p.name === name).position;

/** Heater port, isolation valve, then 3/4 up to 1 in. Goes down. */
const topEnd = (valve) => [
  { part: valve, entry: 'heater_union', exit: 'pipe', up: FRONT }, ab('nip_34x2'), { part: 'coup_1x34', entry: 'b', exit: 'a' }, ab('nip_1x2'),
];

/** The flex line hangs straight down at its real length. */
function straightFlex(asm, from, meta) {
  const { length, extra } = asm.ctx.part('flex');
  const nut = extra.nut_height;
  const top = along(from.p, from.d, -jointOverlap(from, { kind: 'npt-f', size: '1' }, asm.ctx.npt));
  const pts = [along(top, from.d, nut), along(top, from.d, length - nut)];
  const ends = { top, topDir: scale(from.d, -1), bottom: along(top, from.d, length), bottomDir: from.d };
  const inst = placeAt(asm, 'flex', makeFrame([0, 0, 0], RIGHT, UP), meta, { pts, ends });
  recordJoint(asm, from, inst.ports.top);
  return inst;
}

function waterLine(asm, name, port, valve, lower, meta) {
  const upper = runChain(asm, name, port, topEnd(valve), { meta });
  const flex = straightFlex(asm, upper.end, { ...meta, line: name });
  const rest = runChain(asm, name, flex.ports.bottom, lower, { meta });
  return { from: port, parts: [...upper.parts, flex, ...rest.parts], valve: upper.parts[0], last: rest.last };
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

export function placeHeaterUnit(asm, index, x, coldDepth) {
  const s = asm.ctx.layout.heaters;
  const meta = { unit: `Heater ${index + 1}` };
  const o = [x, s.case_bottom_height, coldDepth - heaterPort(asm.ctx, 'cold_in').from_back];
  const heater = placeAt(asm, 'heater', makeFrame(o, RIGHT, UP), { line: 'Heater', ...meta });
  const tee = teeOnBranch('tee_221', RIGHT);
  const cold = waterLine(asm, 'Heater, cold side', heater.ports.cold_in, 'isolation_cold', [
    ab('nip_1x3'), ab('ball_1', { up: FRONT }), threadToPress('adapt_1c'), pipeStep('cu_1', s.cold_exposed, PIPE.cold), tee,
  ], meta);
  const hot = waterLine(asm, 'Heater, hot side', heater.ports.hot_out, 'isolation_hot', [
    ab('nip_1x3'), ab('ball_1', { up: RIGHT }), ab('nip_1x3'), { part: 'balance', entry: 'in', exit: 'out', up: RIGHT },
    threadToPress('adapt_1c'), pipeStep('cu_1', s.hot_exposed, PIPE.hot), tee,
  ], meta);
  const vent = (name, port) => runChain(asm, name, heater.ports[port], [{ part: 'pvc_2', exposed: s.vent_exposed, opts: { size: '2', kind: 'pvc' } }], { meta });
  return {
    heater, cold, hot, relief: reliefLine(asm, hot.valve, meta), gas: gasLine(asm, heater, meta), drain: condensateDrain(asm, heater, meta),
    exhaust: vent('Exhaust', 'exhaust'), intake: vent('Air intake', 'air_intake'),
  };
}
