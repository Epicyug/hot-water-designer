// The heater mains are one loop with four straight runs, so every pump and every tank gets the same length:
//   cold to the pumps, fed at the left; heated from the pumps, leaving at the right;
//   up into the heated run to the tanks, which flows left; and the cooler run from the tanks, which also flows left.
import { bridge, cappedEnd, cornerAt, fittingAt, joinTees, reach } from './mains.js';
import { teeOnBranch, BACK, DOWN, FRONT, LEFT, PIPE, RIGHT, UP } from './steps.js';

const COLD = { line: 'From tanks' };
const HOT = { line: 'Heated water to tanks' };
const teeOf = (chain) => chain.parts.at(-1);
/** Distance from an open port to the line x = `x`. */
const toX = (port, x) => reach(port, [x, port.p[1], port.p[2]]);

/** The cooler water leaves the tanks at the left, goes down, and feeds the first pump first. */
export function coldRuns(asm, tanks, middles, main) {
  const { pumps, loop } = asm.ctx.layout;
  const tankTees = tanks.map((t) => teeOf(t.fromTank));
  joinTees(asm, tankTees, PIPE.cold, COLD, main);
  cappedEnd(asm, tankTees.at(-1).ports.run_b, PIPE.cold, COLD, main);
  const xs = middles.map((x) => x + pumps.start_right_of_middle);
  const left = Math.min(xs[0], tankTees[0].frame.o[0]) - loop.corner_past_tee;
  const from = tankTees[0].ports.run_a;
  const high = cornerAt(asm, from, toX(from, left), DOWN, PIPE.cold, COLD, main);
  const low = cornerAt(asm, high.ports.b, high.ports.b.p[1] - loop.pump_feed_height, RIGHT, PIPE.cold, COLD, main);
  const pumpTees = xs.reduce((all, x) => {
    const port = (all.at(-1)?.ports.run_b) ?? low.ports.b;
    return [...all, fittingAt(asm, port, toX(port, x), { part: main.pumpTee, entry: 'run_a', exit: 'run_b', up: FRONT }, PIPE.cold, COLD, main.pipe)];
  }, []);
  // The lever points forward, because the pipes of a tank may be right above.
  cappedEnd(asm, pumpTees.at(-1).ports.run_b, PIPE.cold, COLD, { ...main, stem: FRONT });
  return { tankTees, corners: [high, low], pumpTees };
}

/** The heated water leaves the last pair at the right, goes up, and comes back over the tanks. */
export function heatedRuns(asm, tanks, groups, main) {
  const { loop } = asm.ctx.layout;
  const tankTees = tanks.map((t) => teeOf(t.heated));
  const depth = tankTees[0].frame.o[2];
  const pumpTees = groups.map(({ hotMiddle: { port } }) => fittingAt(asm, port, port.p[2] - depth, teeOnBranch(main.pumpTee, RIGHT), PIPE.hot, HOT, 'cu_1'));
  joinTees(asm, pumpTees, PIPE.hot, HOT, main);
  joinTees(asm, tankTees, PIPE.hot, HOT, main);
  // Behind this end there is free room for the lever, in front of it hang the pipes of the first heater.
  cappedEnd(asm, pumpTees[0].ports.run_a, PIPE.hot, HOT, { ...main, stem: BACK });
  cappedEnd(asm, tankTees[0].ports.run_a, PIPE.hot, HOT, main);
  const right = Math.max(tankTees.at(-1).frame.o[0] + loop.riser_past_tank, pumpTees.at(-1).frame.o[0] + loop.riser_past_pair);
  const [from, end] = [pumpTees.at(-1).ports.run_b, tankTees.at(-1).ports.run_b];
  const low = cornerAt(asm, from, toX(from, right), UP, PIPE.hot, HOT, main);
  const high = cornerAt(asm, low.ports.b, reach(low.ports.b, end.p), LEFT, PIPE.hot, HOT, main);
  bridge(asm, high.ports.b, end, main.pipe, PIPE.hot, HOT);
  return { tankTees, corners: [low, high], pumpTees };
}
