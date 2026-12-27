// Everything that screws into one storage tank. Tanks stand in a row with their front ports to the viewer.
import { makeFrame } from './vec.js';
import { placeAt, runChain } from './assembly.js';
import { heaterMain } from './main-parts.js';
import { ab, pipeStep, pipeFill, threadToPress, teeOnBranch, PIPE, UP, DOWN, FRONT, BACK, RIGHT, LEFT } from './steps.js';

const copper = (exposed, mat) => pipeStep('cu_112', exposed, mat);
export const MAIN_TEE = teeOnBranch('tee_221_5', RIGHT);

/** Nipple, reducing coupling and press adapter, an elbow up, a shutoff, then the tee in the main. */
const smallFrontLine = (s, level, mat, tee) => [
  ab('nip_2x4'), ab('coup_2x112'), threadToPress('adapt_112'), copper(level, mat), ab('ell_112', { up: UP }),
  copper(s.valve_exposed, mat), ab('ball_112', { up: FRONT }), copper(s.valve_exposed, mat), tee,
];
/** More than 2 heaters for each tank: 2 in pipe, so nothing gets smaller after the nipple. */
const bigFrontLine = (s, level, mat, tee) => [
  ab('nip_2x4'), threadToPress('adapt_f2'), pipeStep('cu_2', level, mat), ab('ell_2', { up: UP }),
  pipeStep('cu_2', s.valve_exposed, mat), ab('ball_2t', { up: FRONT }), pipeStep('cu_2', s.valve_exposed, mat), tee,
];
const frontLine = ({ pipes }) => {
  const tee = teeOnBranch(heaterMain({ pipes }).tankTee[pipes.tank], RIGHT);
  return (s, level, mat) => (pipes.tank === '2' ? bigFrontLine : smallFrontLine)(s, level, mat, tee);
};
/** One pump and one tank: 1 in pipe straight off the port, turned toward `turn`. */
export const directLine = (level, mat, turn) => [ab('nip_2x4'), ab('coup_2x1'), threadToPress('adapt_1c'), pipeStep('cu_1', level, mat), ab('ell_1', { up: turn })];
export const unionEnd = [ab('nip_2x4'), ab('coup_2x112'), ab('nip_112x3'), threadToPress('union')];

function reliefLine(asm, tank, meta) {
  const s = asm.ctx.layout.tanks;
  const port = tank.ports.relief;
  const sideways = [port.d[2], 0, -port.d[0]]; // level, toward the right
  return runChain(asm, 'Tank relief', port, [
    { part: 'tank_relief_1', entry: 'inlet', exit: 'outlet', up: sideways }, threadToPress('adapt_1c'),
    pipeStep('cu_1', s.relief_exposed, PIPE.relief), ab('ell_1', { up: DOWN }), pipeFill('cu_1', PIPE.relief),
  ], { endHeight: s.relief_above_floor, meta });
}

/** The tank alone, standing at `at`. */
export const standTank = (asm, at, meta) => placeAt(asm, 'tank', makeFrame(at, BACK, UP), { line: 'Tank', ...meta });

/** What every tank has, whatever its pipes: relief valve, drain, the unused port, the well and the pan. */
export function finishTank(asm, tank, meta) {
  const chain = (name, port, steps) => runChain(asm, name, tank.ports[port], steps, { meta });
  const relief = reliefLine(asm, tank, meta);
  chain('Tank drain', 'drain', [{ part: 'drain', entry: 'tank', up: UP }]);
  chain('Unused port', 'capped', [ab('nip_2x4'), { part: 'cap_2', entry: 'a' }]);
  const well = chain('Aquastat well', 'aquastat_well', [{ part: 'well', entry: 'tank' }]).last;
  placeAt(asm, 'pan', makeFrame(tank.frame.o, RIGHT, UP), { line: 'Drain pan', near: [tank.id], ...meta });
  return { relief, well };
}

/** `spread` is how far the heated water line stands in front of the cooler one. */
export function placeTank(asm, index, x, spread, plan) {
  const { direct } = plan;
  const front = direct ? null : frontLine(plan);
  const s = asm.ctx.layout.tanks;
  const meta = { unit: `Tank ${index + 1}` };
  const tank = standTank(asm, [x, 0, 0], meta);
  const chain = (name, port, steps) => runChain(asm, name, tank.ports[port], steps, { meta });
  const fromTank = chain('Tank, water to pumps', 'to_pump', direct ? directLine(s.direct_front_exposed, PIPE.cold, LEFT) : front(s, s.front_exposed, PIPE.cold));
  const heated = chain('Tank, heated water in', 'hot_return', direct ? directLine(s.direct_front_exposed + spread, PIPE.hot, DOWN) : front(s, s.front_exposed + spread, PIPE.hot));
  const cold = chain('Tank, cold in', 'cold_in', [
    ...unionEnd, copper(s.rear_exposed, PIPE.cold), ab('ell_112', { up: UP }), copper(s.valve_exposed, PIPE.cold),
    ab('ball_112', { up: BACK }), copper(s.valve_exposed, PIPE.cold), MAIN_TEE,
  ]);
  const hot = chain('Tank, hot out', 'hot_out', [
    ...unionEnd, copper(s.valve_exposed, PIPE.hot), ab('ball_112', { up: FRONT }), copper(s.hot_exposed, PIPE.hot), MAIN_TEE,
  ]);
  return { tank, fromTank, heated, cold, hot, ...finishTank(asm, tank, meta) };
}
