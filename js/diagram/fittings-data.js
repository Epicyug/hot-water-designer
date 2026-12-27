// Page 2 as data. A row is [picture, label, words, size]. The pictures are in symbols.js.
//   label: a number or one letter is a black circle, other words are a pill, null is no label (ports)
//   -up and -down in a picture's name: where its press end, small end, flange or branch points
//   words: a line break starts a second line. size: of that part in inches, when it is not the size of the line
import { isCombo } from '../plan/config.js';
import { numbersFor } from '../plan/pipe-size.js';
import { INK } from './detail/shapes.js';

const { cold, hot, gray } = INK;
const FLEX = ['flex', '23', 'flex line 3/4, screws into the IV', '3/4'];
const HEATER_LINE = [FLEX, ['reduce-down', '6', 'adapter 1 press x 3/4 male'], ['elbow', '28', 'elbow 1 in'], ['pipe', '19', 'copper 1 in, same length each side'], ['valve', '1 in S', 'shutoff']];
const TANK_NIPPLE = ['nipple', '1', 'nipple 2 x 4', '2'];
const DIELECTRIC_TO_TANK = [['union-up', '10', 'dielectric union'], ['nipple', '9', 'nipple 1-1/2 x 3'], ['coupling-up', '2', 'coupling 2 x 1-1/2'], TANK_NIPPLE];
const heaterIn = ['heater-down', null, 'Heater IN', '3/4'];
const heaterOut = ['heater-down', null, 'Heater OUT', '3/4'];
const hotIsolation = ['iv-hot', 'IV', 'shutoff + relief valve', '3/4'];

/** Where the two lines of a pair meet. An odd last heater has an elbow there. */
const joinRow = ({ groups }, side = '') => {
  if (!groups.includes(2)) return ['elbow', '28', 'elbow 1 in'];
  return [`tee${side}`, '54', groups.includes(1) ? 'tee, middle of pair\n(last heater: elbow 28)' : 'tee, middle of the pair'];
};

const PUMP = [
  ['press-up', '27', 'press adapter 1 in'], ['flange-down', '1 inch FS', 'flange shutoff'], ['pump', 'P', 'bronze pump, 1/6 HP'],
  ['flange-up', '1 inch FS', 'flange shutoff'], ['press-down', '27', 'press adapter 1 in'], ['check-swing', '1 in CV', 'check, arrow to heaters'],
];

/** The runs from the heaters to the pump, the same shape for every shared plan. */
const heaterRuns = (plan, no) => [
  { column: 0, title: 'Heater cold side', color: cold, per: 'heaters', rows: [heaterIn, ['iv-cold', 'IV', 'shutoff', '3/4'], ...HEATER_LINE, joinRow(plan)] },
  { column: 1, title: 'Heater hot side', color: hot, per: 'heaters', rows: [heaterOut, hotIsolation, ...HEATER_LINE, joinRow(plan)] },
  { column: 0, title: 'Pump line', color: cold, per: 'pumps', rows: [
    ...(plan.direct ? [['pipe', '19', 'copper 1 in, from the tank']] : [['main-down', no.main.pumpTee, 'tee, tank water main'], ['elbow', '28', 'elbow 1 in']]), ...PUMP, ['elbow', '28', 'elbow 1 in, turns up'], joinRow(plan, '-up')] },
];

/** One pump and one tank: 1 in all the way to the two front ports. */
const directRuns = (plan) => [
  { column: 3, title: 'Tank heated water in', color: hot, per: 'tanks', rows: [
    joinRow(plan, '-down'), ['elbow', '28', 'elbow 1 in, to the right'], ['elbow', '28', 'elbow 1 in, turns up'], ['elbow', '28', 'elbow 1 in, to the tank'], ['press-up', '27', 'press adapter 1 in'],
    ['coupling-up', '3', 'coupling 2 x 1'], TANK_NIPPLE, ['tank', null, 'Tank middle front port', '2']] },
  { column: 3, title: 'Tank water to pump', color: cold, per: 'tanks', rows: [
    ['tank-down', null, 'Tank low front port', '2'], TANK_NIPPLE, ['coupling-down', '3', 'coupling 2 x 1'], ['press-down', '27', 'press adapter 1 in'],
    ['elbow', '28', 'elbow 1 in'], ['pipe', '19', 'copper 1 in, to the pump line']] },
];

/** Mains join the pairs and the tanks. A 2 in tank pipe needs no coupling: its adapter goes over the nipple. */
const mainRuns = (plan, { main, tank }) => {
  const elbow = ['elbow', tank.elbow, `elbow ${tank.size} in`];
  const press = (side) => [`${tank.coupling ? 'press' : 'female'}-${side}`, tank.press, `press adapter ${tank.size} in`];
  const coupling = (side) => (tank.coupling ? [[`coupling-${side}`, tank.coupling, `coupling 2 x ${tank.size}`]] : []);
  return [
    { column: 1, title: 'Hot line to main', color: hot, per: 'pumps', rows: [joinRow(plan, '-down'), ['pipe', '19', 'copper 1 in, straight down'], ['main-up', main.pumpTee, 'tee, heated water main']] },
    { column: 3, title: 'Tank heated water in', color: hot, per: 'tanks', size: tank.size, rows: [
      ['main-down', main.tankTee, 'tee, heated water main'], ['valve', tank.shutoff, 'shutoff'], elbow, press('up'), ...coupling('up'), TANK_NIPPLE, ['tank', null, 'Tank middle front port', '2']] },
    { column: 3, title: 'Tank water to pump', color: cold, per: 'tanks', size: tank.size, rows: [
      ['tank-down', null, 'Tank low front port', '2'], TANK_NIPPLE, ...coupling('down'), press('down'), elbow, ['valve', tank.shutoff, 'shutoff'], ['main-up', main.tankTee, 'tee, tank water main']] },
  ];
};

/** column: where the run goes. per: missing for "Once". */
const expansion = (place) => ({ ...place, title: 'Expansion tank', color: cold, size: '3/4', rows: [
  ['thread-down', '45', 'tee, 3/4 thread branch'], ['nipple', '26', 'nipple 3/4 x 2'], ['valve-thread', '3/4 S', 'shutoff'], ['vessel', 'E', 'tank, stands on floor']] });
const recirculating = (place) => ({ ...place, title: 'Recirculating line', color: hot, size: '3/4', rows: [
  ['press-up', '47', 'press adapter 3/4'], ['drain-down', '3/4 FS', 'flange with drain'], ['pump-small', 'R', 'pump'], ['flange-up', '3/4 FS', 'flange shutoff'],
  ['press-down', '47', 'press adapter 3/4'], ['check-swing', '3/4 CV', 'check valve'], ['elbow', '48', 'elbow 3/4'], ['main-up', '46', 'tee, city water line']] });
const tankRelief = (place) => ({ ...place, title: 'Relief valve, tank', color: gray, size: '1', rows: [
  ['tank-down', null, 'Tank 1 in port, upper front'], ['relief', '7', 'relief valve 1 in, no shutoff'], ['press-down', '27', 'press adapter 1 in'],
  ['elbow', '28', 'elbow 1 in'], ['pipe', '19', 'copper, open end at floor']] });
const heaterRelief = (place) => ({ ...place, title: 'Relief valve, heater', color: gray, size: '3/4', rows: [['press-down', '47', 'adapter 3/4, then'], ['pipe', '29', 'copper, open end at floor']] });

/** The runs outside the heater loop of the shared sizes. They never change. */
const OTHER_RUNS = [
  { column: 1, title: 'City water in', color: cold, size: '1-1/2', rows: [
    ['valve', '1-1/2 S', 'shutoff'], ['check-spring', '1-1/2 CV', 'check valve'], ['tee-thread', '45', 'tee to expansion tank'],
    ['tee-small', '46', 'tee from recirculating line'], ['elbow', '21', 'elbow 1-1/2'], ['main-up', '41', 'tee, cold in main']] },
  { column: 2, title: 'Tank, hot out', color: hot, per: 'tanks', size: '1-1/2', rows: [
    ['main-down', '41', 'tee, hot out main'], ['pipe', '20', 'copper 1-1/2'], ['valve', '1-1/2 S', 'shutoff'], ...DIELECTRIC_TO_TANK, ['tank', null, 'Tank top port', '2']] },
  { column: 2, title: 'Tank, cold in', color: cold, per: 'tanks', size: '1-1/2', rows: [
    ['main-down', '41', 'tee, cold in main'], ['valve', '1-1/2 S', 'shutoff'], ['elbow', '21', 'elbow 1-1/2'], ...DIELECTRIC_TO_TANK, ['tank', null, 'Tank rear bottom port', '2']] },
  heaterRelief({ column: 2, per: 'heaters' }), recirculating({ column: 4 }), tankRelief({ column: 4, per: 'tanks' }), expansion({ column: 4 }),
];

/** Individual Combo: how the hot and cold line of each unit reach the pipes the units share, by the size of those pipes. */
const MIDDLE = 'tee, exact middle of both units';
const COMBO_ENDS = {
  none: { hotOut: [['out', null, 'Hot water out']], coldIn: [['tee-small', '46', 'tee, city water line']], city: ['tee-thread', '45', "tee, the unit's cold line"] },
  '1-1/2': {
    hotOut: [['tee', '69', MIDDLE], ['elbow', '21', 'elbow 1-1/2']],
    coldIn: [['tee', '69', MIDDLE], ['elbow', '21', 'elbow 1-1/2, at the top'], ['elbow', '21', 'elbow 1-1/2, at the bottom'], ['valve', '1-1/2 S', 'shutoff']],
    city: ['tee-up', '69', MIDDLE],
  },
  2: {
    hotOut: [['main-down', '41', 'tee, hot main']], coldIn: [['main-down', '41', 'tee, cold main'], ['elbow', '21', 'elbow 1-1/2'], ['valve', '1-1/2 S', 'shutoff']],
    city: ['main-up', '41', 'tee, cold main'],
  },
};

/** Every unit has its own heater, tank and pump. One unit has no shared pipes, so its cold shutoff is the first thing on the city line. */
function comboRuns(plan) {
  const ends = COMBO_ENDS[plan.comboMain ?? 'none'];
  const per = 'units';
  return [
    { column: 0, title: 'Cold line, tank to heater', color: cold, per, rows: [
      ['tank-down', null, 'Tank low front port', '2'], TANK_NIPPLE, ['coupling-down', '3', 'coupling 2 x 1'], ['press-down', '27', 'press adapter 1 in'], ['elbow', '28', 'elbow 1 in'],
      ...PUMP, ['elbow', '28', 'elbow 1 in, turns up'], ['pipe', '19', 'copper 1 in'], ['reduce-up', '6', 'adapter 1 press x 3/4 male'], FLEX, ['iv-cold-down', 'IV', 'shutoff', '3/4'], ['heater', null, 'Heater IN', '3/4']] },
    { column: 1, title: 'Hot line, heater to tank', color: hot, per, rows: [
      heaterOut, hotIsolation, ...HEATER_LINE.slice(0, 3), ['pipe', '19', 'copper 1 in'], ['valve', '1 in S', 'shutoff'], ['elbow', '28', 'elbow 1 in'],
      ['press-up', '27', 'press adapter 1 in'], ['coupling-up', '3', 'coupling 2 x 1'], TANK_NIPPLE, ['tank', null, 'Tank middle front port', '2']] },
    expansion({ column: 1, per }),
    { column: 2, title: 'Tank, hot out', color: hot, per, size: '1-1/2', rows: [
      ...ends.hotOut, ['valve', '1-1/2 S', 'shutoff'], ['pipe', '20', 'copper 1-1/2'], ...DIELECTRIC_TO_TANK, ['tank', null, 'Tank top port', '2']] },
    { column: 2, title: 'City water in', color: cold, size: '1-1/2', rows: [
      ['valve', '1-1/2 S', 'shutoff'], ['check-spring', '1-1/2 CV', 'check valve'], ['tee-small', '46', 'tee from recirculating line'], ends.city] },
    { column: 3, title: 'Tank, cold in', color: cold, per, size: '1-1/2', rows: [
      ...ends.coldIn, ['tee-thread', '45', 'tee to expansion tank'], ...DIELECTRIC_TO_TANK, ['tank', null, 'Tank rear bottom port', '2']] },
    recirculating({ column: 4 }), tankRelief({ column: 4, per }), heaterRelief({ column: 3, per }),
  ];
}

/**
 * The runs of each column, from top to bottom. column: 0 to 4. size: of the line in inches, 1 when missing.
 * per: heaters | tanks | pumps | units, or missing for "Once".
 */
export const runsFor = (plan) => {
  if (isCombo(plan)) return comboRuns(plan);
  const no = numbersFor(plan);
  return [...heaterRuns(plan, no), ...(plan.direct ? directRuns(plan) : mainRuns(plan, no)), ...OTHER_RUNS];
};

/** The heater mains are one loop, and the cold main is fed from its far end, so every pump and every tank gets the same length of pipe. */
const CORNERS = { outside: 3, heaterMain: 4, coldReturn: 4 };
/** Corners and capped ends of the 2 in mains, and of the heater mains when those are bigger. */
const mainEnds = ({ direct, pipes, tanks }) => {
  if (direct) return [['elbow', '44', 'elbow 2 in (3)', '2'], ['capped', '14', 'capped end with shutoff (2)', '2']];
  const twoInch = CORNERS.outside + (pipes.tank === '2' ? 2 * tanks : 0) + (tanks > 1 ? CORNERS.coldReturn : 0);
  if (pipes.main === '2') return [['elbow', '44', `elbow 2 in (${twoInch + CORNERS.heaterMain})`, '2'], ['capped', '14', 'capped end with shutoff (6)', '2']];
  const { elbow, cap } = numbersFor({ direct, pipes }).main;
  return [['elbow', '44', `elbow 2 in (${twoInch})`, '2'], ['capped', '14', 'capped end 2 in, with shutoff (2)', '2'],
    ['elbow', elbow, `elbow ${pipes.main} in (${CORNERS.heaterMain})`, pipes.main], ['capped', cap, `capped end ${pipes.main} in, with shutoff (4)`, pipes.main]];
};
const LOOP_NOTE = 'Main pipes are one loop: same total length\nfor every pump and tank';
const COMBO_PIPE = { extra: 2, caps: 3 };

/** A short list of loose parts, with small pictures. It goes under the runs of its column. */
export const listsFor = (plan) => {
  if (isCombo(plan)) return plan.comboMain !== '2' ? [] : [{ column: 0, title: 'Main pipe and ends', color: INK.black, rows: [
    ['capped', '14', `capped end 2 in, with shutoff (${COMBO_PIPE.caps})`, '2'], ['pipe', '43', `copper 2 in, 10 ft, length is a guess (${plan.tanks + COMBO_PIPE.extra})`, '2']] }];
  return [{ column: 3, title: 'Main pipe corners and ends', color: INK.black, note: plan.direct ? undefined : LOOP_NOTE, rows: [
    ...mainEnds(plan), ['press-up', '53', 'adapter 2 in, mixing valve (3)', '2'], ['elbow', '28', 'elbow 1 in: every corner of the\n1 in heater and pump lines']] }];
};

export const FOOTNOTE = 'The relief valve sits in the tank port with nothing between them. Use thread sealant on every threaded joint. Exact port heights: see the A. O. Smith drawing.';
