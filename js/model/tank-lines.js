// Everything that screws into one storage tank. Tanks stand in a row with their front ports to the viewer.
import { makeFrame } from './vec.js';
import { placeAt, runChain } from './assembly.js';
import { ab, pipeStep, pipeFill, threadToPress, teeOnBranch, PIPE, UP, DOWN, FRONT, BACK, RIGHT } from './steps.js';

const copper = (exposed, mat) => pipeStep('cu_112', exposed, mat);
const MAIN_TEE = teeOnBranch('tee_221_5', RIGHT);

/** Nipple, reducing coupling and press adapter, an elbow up, a shutoff, then the tee in the main. */
const frontLine = (s, level, mat) => [
  ab('nip_2x4'), ab('coup_2x112'), threadToPress('adapt_112'), copper(level, mat), ab('ell_112', { up: UP }),
  copper(s.valve_exposed, mat), ab('ball_112', { up: FRONT }), copper(s.valve_exposed, mat), MAIN_TEE,
];
const unionEnd = [ab('nip_2x4'), ab('coup_2x112'), ab('nip_112x3'), threadToPress('union')];

function reliefLine(asm, tank, meta) {
  const s = asm.ctx.layout.tanks;
  const port = tank.ports.relief;
  const sideways = [port.d[2], 0, -port.d[0]]; // level, toward the right
  return runChain(asm, 'Tank relief', port, [
    { part: 'tank_relief_1', entry: 'inlet', exit: 'outlet', up: sideways }, threadToPress('adapt_1c'),
    pipeStep('cu_1', s.relief_exposed, PIPE.relief), ab('ell_1', { up: DOWN }), pipeFill('cu_1', PIPE.relief),
  ], { endHeight: s.relief_above_floor, meta });
}

/** `spread` keeps the hot main in front of the cold one by the same amount as the heater's two ports. */
export function placeTank(asm, index, spread) {
  const s = asm.ctx.layout.tanks;
  const meta = { unit: `Tank ${index + 1}` };
  const at = [index * s.spacing, 0, 0];
  const tank = placeAt(asm, 'tank', makeFrame(at, BACK, UP), { line: 'Tank', ...meta });
  const chain = (name, port, steps) => runChain(asm, name, tank.ports[port], steps, { meta });
  const fromTank = chain('Tank, water to pumps', 'to_pump', frontLine(s, s.front_exposed, PIPE.cold));
  const heated = chain('Tank, heated water in', 'hot_return', frontLine(s, s.front_exposed + spread, PIPE.hot));
  const cold = chain('Tank, cold in', 'cold_in', [
    ...unionEnd, copper(s.rear_exposed, PIPE.cold), ab('ell_112', { up: UP }), copper(s.valve_exposed, PIPE.cold),
    ab('ball_112', { up: BACK }), copper(s.valve_exposed, PIPE.cold), MAIN_TEE,
  ]);
  const hot = chain('Tank, hot out', 'hot_out', [
    ...unionEnd, copper(s.valve_exposed, PIPE.hot), ab('ball_112', { up: FRONT }), copper(s.hot_exposed, PIPE.hot), MAIN_TEE,
  ]);
  const relief = reliefLine(asm, tank, meta);
  chain('Tank drain', 'drain', [{ part: 'drain', entry: 'tank', up: UP }]);
  chain('Unused port', 'capped', [ab('nip_2x4'), { part: 'cap_2', entry: 'a' }]);
  const well = chain('Aquastat well', 'aquastat_well', [{ part: 'well', entry: 'tank' }]).last;
  placeAt(asm, 'pan', makeFrame(at, RIGHT, UP), { line: 'Drain pan', near: [tank.id], ...meta });
  return { tank, fromTank, heated, cold, hot, relief, well };
}
