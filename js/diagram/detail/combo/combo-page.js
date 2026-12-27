// Page 1 for Individual Combo: every heater has its own tank and pump, and the units share only the main hot and cold pipes.
import { planTitle } from '../../../plan/config.js';
import { boldWidth, group, middle, page, part, rect, text } from '../../svg.js';
import { keyHeight, partsKey } from '../parts-key.js';
import { INK } from '../shapes.js';
import { PRINT, paperScale, printLabels } from '../print-labels.js';
import { scaled } from './marks.js';
import { gasX, onePlaces, rowPlaces, twoPlaces } from './places.js';
import { ROW, TWO, oneSupply, rowSupply, twoSupply } from './supply.js';
import { gasSupply, unitHeater } from './unit-heater.js';
import { unitFloor, unitTank } from './unit-tank.js';

const MARGIN = 40;
const SMALLEST = 8.5; // the smallest words of the drawing
const KEY = { columns: 6, column: 212, bottom: 682 };
const NOTE = { check: 'A licensed plumber and gas fitter must check this design.', cap: 'Black bar = capped end, for adding more later.', scale: 'Not to scale.' };

const counted = (list) => `${list}: the total also counts pieces that are not drawn here.`;
const titleBox = (x, y, title, size) => {
  const width = boldWidth(title, size) + size * 1.6;
  return part('title', rect(x, y, width, size * 1.8, { w: 1.8, r: 6 }), middle(x + width / 2, y + size * 1.27, title, { size, bold: true }));
};
const unitsDrawing = (units, end) => units.map((unit) => [unitFloor(unit), unitTank(unit, end), unitHeater(unit)]);

/** Each drawing has its own zero height; `above` is the room it needs over that. */
const oneDrawing = (plan) => {
  const L = onePlaces();
  const [unit] = L.units;
  return { width: L.width, above: 0, notes: [counted('28 and 47'), NOTE.scale], drawing: [gasSupply(L.units, gasX(L.units)), unitsDrawing(L.units, 128), oneSupply(unit), titleBox(unit.cx + 20, 22, planTitle(plan), 21)] };
};
const twoDrawing = (plan) => {
  const L = twoPlaces();
  return { width: L.width, above: 306, notes: [counted('28, 47 and 48'), NOTE.scale], drawing: [gasSupply(L.units, gasX(L.units)), twoSupply(L), unitsDrawing(L.units, TWO.hot + 30), titleBox(MARGIN, -286, planTitle(plan), 26)] };
};
const rowDrawing = (plan) => {
  const L = rowPlaces(plan);
  return {
    width: L.width, above: 330, notes: [counted('28, 47 and 48'), NOTE.cap, NOTE.scale],
    drawing: [L.groups.map((units) => gasSupply(units, gasX(units))), unitsDrawing(L.units, ROW.hot), rowSupply(L), titleBox(L.width / 2 - 340, -300, planTitle(plan), 34)],
  };
};

/** plan (from makePlan, layout "combo") and its parts list -> SVG text. */
export function comboPage(plan, rows) {
  if (!Array.isArray(rows)) throw new TypeError('The drawing needs the parts list of the plan, for the counts');
  const { width, above, notes, drawing } = (plan.heaters === 1 ? oneDrawing : plan.heaters === 2 ? twoDrawing : rowDrawing)(plan);
  const scale = (width - 2 * MARGIN) / (KEY.columns * KEY.column); // the key is as wide as the page, so it is always big enough
  const top = above + KEY.bottom + 8 * scale;
  const end = top + keyHeight(rows, KEY.columns) * scale;
  const size = 9 * scale;
  const height = end + 3.2 * size;
  const k = paperScale(width, height);
  const moved = group({ transform: `translate(0 ${above})` }, drawing);
  return page(width, height, planTitle(plan), [
    k * SMALLEST < PRINT.words ? printLabels(moved, k, [4, 4, width - 4, top - 8 * scale]) : moved, scaled(MARGIN, top, scale, partsKey(rows, { x: 0, y: 0, width: KEY.columns * KEY.column, columns: KEY.columns })),
    [notes.join('  '), NOTE.check].map((note, i) => text(MARGIN, end + size * (0.8 + 1.4 * i), note, { size, fill: INK.gray })),
  ]);
}
