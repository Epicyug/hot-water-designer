// Turns the plan and data/parts.json into the parts list for that plan.
import { countFor, fillCounts } from './rules.js';

/** With one heater a few rows change: see "oneHeater" in data/parts.json. */
const ruleFor = (part, plan) => (plan.heaters === 1 ? { ...part, ...part.oneHeater } : part);

function toRow(part, plan) {
  const { key, no, part: name, size, link, store, qty, where } = ruleFor(part, plan);
  return { key, no, part: name, size, link, store, qty: countFor(qty, plan), where: fillCounts(where, plan) };
}

/** Rows in the PDF's order. Rows that are not needed for this plan are left out. */
export const partsList = (plan, partsData) => partsData.rows.map((part) => toRow(part, plan)).filter((row) => row.qty > 0);
