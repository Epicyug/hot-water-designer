// Turns the plan and data/parts.json into the parts list for that plan.
import { countFor, fillCounts } from './rules.js';

/** Individual Combo has its own counts: see "combo" in data/parts.json. With one pump there is no pump control, so a row may read differently: see "onePump" in data/parts.json. */
const ruleFor = (part, plan) => (plan.layout === 'combo' ? { ...part, ...part.combo } : plan.pumps === 1 ? { ...part, ...part.onePump } : part);

function toRow(part, plan) {
  const { key, no, part: name, size, link, store, qty, where } = ruleFor(part, plan);
  return { key, no, part: name, size, link, store, qty: countFor(qty, plan), where: fillCounts(where, plan) };
}

/** Rows in the PDF's order. Rows that are not needed for this plan, or are for another main pipe size, are left out. */
export const partsList = (plan, partsData) => partsData.rows.filter(({ mainPipe }) => !mainPipe || mainPipe === plan.pipes.main).map((part) => toRow(part, plan)).filter((row) => row.qty > 0);
