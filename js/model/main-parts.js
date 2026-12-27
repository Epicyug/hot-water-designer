// Which parts make the pipes between the heaters and the tanks, for each size in js/plan/pipe-size.js.
import { FRONT, UP } from './steps.js';

// stem: which way the lever of a capped end points. The long levers of the big valves only have room in front.
const TWO_INCH = Object.freeze({ pipe: 'cu_2', elbow: 'ell_2', valve: 'ball_2', cap: 'cap_p2', stem: UP, pumpTee: 'tee_221', tankTee: { '1-1/2': 'tee_221_5', 2: 'tee_222' } });
const MAINS = {
  2: TWO_INCH,
  '2-1/2': { pipe: 'cu_212', elbow: 'ell_212', valve: 'ball_212', cap: 'cap_p212', stem: FRONT, pumpTee: 'tee_212_1', tankTee: { '1-1/2': 'tee_212_112', 2: 'tee_212_2' } },
  3: { pipe: 'cu_3', elbow: 'ell_3', valve: 'ball_3', cap: 'cap_p3', stem: FRONT, pumpTee: 'tee_3_1', tankTee: { '1-1/2': 'tee_3_112', 2: 'tee_3_2' } },
};

/** The hot out and cold in mains are always 2 in. */
export const HOUSE_MAIN = TWO_INCH;
export const heaterMain = ({ pipes }) => MAINS[pipes.main] ?? TWO_INCH;
