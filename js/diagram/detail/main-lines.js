// The capped end of a main pipe.
import { part, rect } from '../svg.js';
import { INK, valve } from './shapes.js';

/** Capped end, 14 on the 2 in pipes: a shutoff and a black cap. side is -1 when the cap is on the left. */
export const cappedEnd = (x, y, side, no = '14') => part(`cap${no}`, valve('cap-valve', x - side * 8, y), rect(side < 0 ? x - 10 : x + 4, y - 9, 6, 18, { fill: INK.black, w: 0 }));
