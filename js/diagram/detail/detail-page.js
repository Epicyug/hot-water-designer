// Page 1 of the shared layout in the style of the reference drawings.
import { planTitle } from '../../plan/config.js';
import { MARGIN, NOTES, finish, titleBox } from './frame.js';
import { loopPage } from './loop-page.js';
import { coldFromPump, gasLabel, hotToTank, pair, pairNotes } from './pair.js';
import { directPlaces } from './places.js';
import { citySide, mixingValve, outsideMains } from './supply-side.js';
import { TANK, aquastat, coldIn, floor, pump, tank } from './tank-side.js';
import { heaterBtu } from './warnings.js';

const DIRECT = { hotY: 125, coldY: 180 };

function directDrawing(plan, L) {
  const { group: P, cx, drop, city, mix } = L;
  const portX = cx + TANK.intoPort;
  return [
    titleBox(mix - 245, 34, planTitle(plan)), floor(MARGIN, L.width - 288),
    outsideMains({ ...DIRECT, hotFrom: cx - 50, coldFrom: drop - 55, mix, hotWords: cx + 100, coldWords: city + 14 }),
    gasLabel(P), pair(P, 0), pairNotes(P), tank(cx, { words: true, btu: heaterBtu(plan).toLocaleString('en-US'), main: DIRECT.hotY }), coldIn(cx, drop, DIRECT.coldY),
    citySide(city, TANK.rearPort, DIRECT), mixingValve(mix, DIRECT.hotY), hotToTank(P, portX), coldFromPump(P, portX, TANK.lowPort), aquastat(cx, L.pump), pump(L.pump, TANK.lowPort, P.two),
  ];
}

/** plan (from makePlan) and its parts list -> SVG text. */
export function detailPage(plan, rows) {
  if (!Array.isArray(rows)) throw new TypeError('The drawing needs the parts list of the plan, for the counts');
  if (!plan.direct) return loopPage(plan, rows);
  const L = directPlaces(plan);
  return finish(plan, rows, L.width, 672, [NOTES.counts, NOTES.check], directDrawing(plan, L));
}
