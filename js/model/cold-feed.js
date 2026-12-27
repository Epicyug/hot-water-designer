// Two or more tanks: the hot main leaves at the first tank, so the cold main is fed at the last one.
// Then hot and cold house pipe together are the same length for every tank.
import { bridge, cornerAt, reach } from './mains.js';
import { DOWN, LEFT, PIPE, RIGHT, UP } from './steps.js';

/** From the city water tee over the cold main to its far end. Returns the four corners in the order the water meets them. */
export function coldFeed(asm, cityTee, lastTee) {
  const { mains } = asm.ctx.layout;
  const meta = { line: 'Cold in main' };
  const level = cityTee.frame.o[1];
  const corner = (from, distance, turn) => cornerAt(asm, from, distance, turn, PIPE.cold, meta);
  const toX = (port, x) => reach(port, [x, port.p[1], port.p[2]]);
  const first = corner(cityTee.ports.run_b, toX(cityTee.ports.run_b, cityTee.frame.o[0] + mains.cold_feed_right_of_city_tee), UP);
  const over = corner(first.ports.b, level + mains.cold_feed_above_main - first.ports.b.p[1], RIGHT);
  const far = corner(over.ports.b, toX(over.ports.b, lastTee.frame.o[0] + mains.cold_feed_past_end), DOWN);
  const last = corner(far.ports.b, far.ports.b.p[1] - level, LEFT);
  bridge(asm, last.ports.b, lastTee.ports.run_b, 'cu_2', PIPE.cold, meta);
  return [first, over, far, last];
}
