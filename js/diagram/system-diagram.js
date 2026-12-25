// Page 1: the whole system for any plan.
import { planTitle } from '../plan/config.js';
import { middle, page } from './svg.js';
import { heater, heaterLink, heaterNotes } from './heater.js';
import { layoutFor } from './layout.js';
import { legend } from './legend.js';
import { mains } from './mains.js';
import { pumps } from './pumps.js';
import { supply } from './supply.js';
import { tank } from './tank.js';

/** plan (from makePlan) -> SVG text. */
export function systemDiagram(plan) {
  const L = layoutFor(plan);
  const title = planTitle(plan);
  return page(L.width, L.height, title, [
    middle(L.width / 2 + 40, 46, title, { size: 24, bold: true }),
    mains(L),
    L.heaterLefts.map((x) => heater(x)), L.heaterLefts.slice(0, -1).map((x) => heaterLink(x)), heaterNotes(L.heaterLefts[0]),
    L.tankCenters.map((cx, i) => tank(L, cx, i)),
    pumps(L, plan), // after the tanks, so the aquastat wire shows on tank 1
    supply(L),
    legend(L, plan),
  ]);
}
