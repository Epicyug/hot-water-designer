// Checks the two data files when they are loaded, so a typing mistake gives a clear message.
import { countFor, fillCounts } from './rules.js';

const SAMPLE_PLAN = { heaters: 4, tanks: 1, pumps: 2, direct: false, pipes: { main: '2-1/2', tank: '2' } };
const REQUIRED_TEXT = ['key', 'no', 'part', 'qty', 'where'];
const MAIN_PIPES = [undefined, '2', '2-1/2', '3'];
const OPTIONAL_TEXT = ['size', 'store'];

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isHttps = (value) => typeof value === 'string' && URL.canParse(value) && new URL(value).protocol === 'https:';

function problemWith(check) {
  try {
    check();
    return [];
  } catch (error) {
    return [error.message];
  }
}

function ruleProblems({ qty, where }) {
  return [
    ...(typeof qty === 'string' ? problemWith(() => countFor(qty, SAMPLE_PLAN)) : []),
    ...(typeof where === 'string' ? problemWith(() => fillCounts(where, SAMPLE_PLAN)) : []),
  ];
}

/** A row may read differently for one pump ("onePump") or for Individual Combo ("combo"). */
function changeProblems(name, change) {
  if (change === undefined) return [];
  if (!isObject(change)) return [`"${name}" must be an object`];
  const wrong = Object.entries(change).filter(([field, value]) => !['qty', 'where'].includes(field) || typeof value !== 'string');
  return [...wrong.map(([field]) => `"${name}.${field}" is not allowed or is not text`), ...ruleProblems(change)];
}

function rowProblems(row) {
  if (!isObject(row)) return ['is not an object'];
  return [
    ...REQUIRED_TEXT.filter((name) => typeof row[name] !== 'string' || !row[name].trim()).map((name) => `"${name}" is missing or empty`),
    ...OPTIONAL_TEXT.filter((name) => typeof row[name] !== 'string').map((name) => `"${name}" must be text (it may be empty)`),
    ...(row.link === null || isHttps(row.link) ? [] : ['"link" must be an https address or null']),
    ...(MAIN_PIPES.includes(row.mainPipe) ? [] : ['"mainPipe" must be 2, 2-1/2 or 3']),
    ...ruleProblems(row),
    ...changeProblems('onePump', row.onePump),
    ...changeProblems('combo', row.combo),
  ];
}

function stopOn(file, problems) {
  if (problems.length) throw new Error(`${file} has a problem:\n- ${problems.join('\n- ')}`);
}

/** Returns the parts data unchanged, or throws an error that lists every problem. */
export function checkParts(data) {
  if (!isObject(data) || !Array.isArray(data.rows) || !data.rows.length) throw new Error('parts.json must hold a list called "rows"');
  const keys = data.rows.map((row) => row?.key);
  const repeated = [...new Set(keys.filter((key, i) => key !== undefined && keys.indexOf(key) !== i))];
  stopOn('parts.json', [
    ...data.rows.flatMap((row, i) => rowProblems(row).map((problem) => `row ${i + 1} (${row?.key ?? 'no key'}): ${problem}`)),
    ...repeated.map((key) => `key "${key}" is used more than once`),
  ]);
  return data;
}

function priceProblems(price) {
  if (!isObject(price)) return ['is not an object'];
  return [
    ...(Number.isFinite(price.each) && price.each >= 0 ? [] : ['"each" must be a price of 0 or more']),
    ...['guess', 'trade'].filter((name) => typeof price[name] !== 'boolean').map((name) => `"${name}" must be true or false`),
    ...(typeof price.other === 'string' ? [] : ['"other" must be text (it may be empty)']),
  ];
}

/** Returns the price data unchanged, or throws an error that lists every problem. */
export function checkPrices(data) {
  if (!isObject(data) || !isObject(data.rows)) throw new Error('prices.json must hold an object called "rows"');
  stopOn('prices.json', Object.entries(data.rows).flatMap(([key, price]) => priceProblems(price).map((problem) => `row ${key}: ${problem}`)));
  if (!Array.isArray(data.notes) || !data.notes.every((n) => typeof n === 'string')) throw new Error('prices.json must hold a list of texts called "notes"');
  return data;
}
