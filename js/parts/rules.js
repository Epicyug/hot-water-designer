// Small count rules such as "2H+1", "T+H+P/2" or "(H+T)/3".
// H = heaters, T = tanks, P = pumps. A division always rounds up, because parts are bought whole.
// Some parts depend on how the pairs reach the tanks (see js/plan/config.js):
//   D = 1 when one pump goes straight to one tank, otherwise 0
//   U = tanks and Q = pumps on the 2 in mains, M = 1 when there are mains (all 0 when D is 1)
//   K = pairs of heaters, O = 1 for an odd last heater, L = heaters that need a link cable, C = 1 for a pump control
//   For the pipe sizes (see js/plan/pipe-size.js):
//   N = 1 when the heater mains are 2 in, G = pumps on 2 in heater mains, J = tanks with 1-1/2 in pipes on 2 in heater mains
//   W = tanks with 1-1/2 in pipes to the heater mains, V = tanks with 2 in pipes to them
//   For Individual Combo: A = 1 when two units join at one tee, F = 1 when three or more share 2 in main pipes, R = units on those pipes
//   Y = 1 when two or more tanks share the hot out and cold in mains (the cold one is fed from the far end, so every tank gets the same length of pipe)
//   S = pumps past the first on 2 in heater mains, I = tanks when there is such a pump (for the length of 2 in pipe)
//   B = tanks past the second when the heater mains are bigger than 2 in (the hot and cold mains still grow 2 in pipe)

import { HEATERS_PER_PUMP } from '../plan/config.js';

const TERM = /^(\d*)([HTPDUQMKOLCNGJWVBAFRYSI]?)(?:\/([1-9]\d*))?$/;
const GROUP = /^\(([^()]+)\)\/([1-9]\d*)$/;
const COUNT_IN_TEXT = /\{([^{}]*)\}/g;

const countsOf = ({ heaters, tanks, pumps, direct, pipes = {}, layout, comboMain }) => {
  const combo = layout === 'combo';
  const mains = direct || combo ? 0 : 1;
  const [joined, shared] = [comboMain === '1-1/2', comboMain === '2'].map(Number);
  const [small, narrow, wide] = [pipes.main === '2', pipes.tank === '1-1/2', pipes.tank === '2'].map(Number);
  return {
    H: heaters, T: tanks, P: pumps, D: direct ? 1 : 0, U: tanks * mains, Q: pumps * mains, M: mains,
    K: combo ? 0 : Math.floor(heaters / HEATERS_PER_PUMP), O: combo ? 0 : heaters % HEATERS_PER_PUMP, L: heaters > 1 && !combo ? heaters : 0, C: pumps > 1 && !combo ? 1 : 0,
    N: small, G: pumps * small, J: tanks * narrow * small, W: tanks * narrow, V: tanks * wide, B: Math.max(0, tanks - 2) * (1 - small),
    A: joined, F: shared, R: tanks * shared, Y: tanks > 1 && !combo ? 1 : 0,
    S: (pumps - 1) * small, I: pumps > 1 ? tanks * small : 0,
  };
};

function termValue(term, counts, rule) {
  const match = TERM.exec(term);
  if (!match || (!match[1] && !match[2])) throw new Error(`Count rule "${rule}" is not understood`);
  const [, times, letter, divisor] = match;
  const value = (times ? Number(times) : 1) * (letter ? counts[letter] : 1);
  return Math.ceil(value / Number(divisor ?? 1));
}

const sumValue = (sum, counts, rule) => sum.split('+').reduce((total, term) => total + termValue(term.trim(), counts, rule), 0);

/** The whole number a rule gives for this plan. */
export function countFor(rule, plan) {
  if (typeof rule !== 'string') throw new Error(`Count rule must be text, got ${JSON.stringify(rule)}`);
  const counts = countsOf(plan);
  const group = GROUP.exec(rule);
  const value = group ? Math.ceil(sumValue(group[1], counts, rule) / Number(group[2])) : sumValue(rule, counts, rule);
  if (!Number.isInteger(value)) throw new Error(`Count rule "${rule}" gave no whole number for this plan`);
  return value;
}

/** Fills the counts into text such as "Corners ({2H})". */
const fill = (text, plan) => text.replace(COUNT_IN_TEXT, (_, rule) => String(countFor(rule, plan)));
/** The same, leaving out any place that needs none. Places are split by "; ". */
export const fillCounts = (text, plan) => fill(text, plan).split('; ').filter((place) => !place.endsWith('(0)')).join('; ');
