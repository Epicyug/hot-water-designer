// The saved PDF: the drawing, every fitting in order, and the shopping list, for one size or for every size.
import { everyPlan, planTitle } from '../plan/config.js';
import { partsList } from '../parts/quantities.js';
import { withPrices } from '../parts/pricing.js';
import { systemDiagram } from '../diagram/system-diagram.js';
import { fittingsPage } from '../diagram/fittings-page.js';
import { shoppingPages } from '../diagram/shopping/pages.js';
import { pdfFile } from './pdf-file.js';
import { svgToPage } from './svg-content.js';

const INCH = 72;
/** Paper on its side, in points. The drawings get a quarter inch empty edge for the printer; the list pages have their own. */
export const PAPER = Object.freeze({
  drawing: Object.freeze({ width: 17 * INCH, height: 11 * INCH, margin: INCH / 4 }),
  list: Object.freeze({ width: 11 * INCH, height: 8.5 * INCH, margin: 0 }),
});

/** The pages of one plan as [{svg, paper}]. Without prices there is no price on any page. */
export function pagesOf(plan, partsData, prices = null) {
  const rows = partsList(plan, partsData);
  const drawings = [systemDiagram(plan, rows), fittingsPage(plan)];
  const list = shoppingPages(plan, prices ? withPrices(rows, prices).rows : rows);
  return [...drawings.map((svg) => ({ svg, paper: PAPER.drawing })), ...list.map((svg) => ({ svg, paper: PAPER.list }))];
}

/** One bookmark for each plan, at its first page. */
function pdfOf(title, plans, partsData, prices) {
  const sizes = plans.map((plan) => pagesOf(plan, partsData, prices));
  const marks = plans.map((plan, i) => ({ title: planTitle(plan), page: sizes.slice(0, i).reduce((sum, pages) => sum + pages.length, 0) }));
  return pdfFile({ title, marks, pages: sizes.flat().map(({ svg, paper }) => ({ width: paper.width, height: paper.height, ...svgToPage(svg, paper) })) });
}

/** prices: the price file, or null for a PDF without prices. Both give a Blob. */
export const allSizesPdf = async (partsData, prices = null) => pdfOf('Hot water systems: every size', everyPlan(), partsData, prices);
export const oneSizePdf = async (plan, partsData, prices = null) => pdfOf(planTitle(plan), [plan], partsData, prices);
