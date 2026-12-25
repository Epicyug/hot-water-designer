// Small count rules such as "2H+1", "T+H+P/2" or "(H+T)/3".
// H = heaters, T = tanks, P = pumps. A division always rounds up, because parts are bought whole.

const TERM = /^(\d*)([HTP]?)(?:\/([1-9]\d*))?$/;
const GROUP = /^\(([^()]+)\)\/([1-9]\d*)$/;
const COUNT_IN_TEXT = /\{([^{}]*)\}/g;

const countsOf = ({ heaters, tanks, pumps }) => ({ H: heaters, T: tanks, P: pumps });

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
export const fillCounts = (text, plan) => text.replace(COUNT_IN_TEXT, (_, rule) => String(countFor(rule, plan)));
