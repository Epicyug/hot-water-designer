// Adds prices to the parts list. Money goes in and comes out in dollars; the math is in whole cents.

const toCents = (dollars) => Math.round(dollars * 100);
const toDollars = (cents) => cents / 100;

function priceRow(row, prices) {
  const price = Object.hasOwn(prices.rows, row.key) ? prices.rows[row.key] : null;
  if (!price) throw new Error(`prices.json has no price for row "${row.key}" (${row.part})`);
  const { each, guess, trade, other } = price;
  return { ...row, each, total: toDollars(toCents(each) * row.qty), guess, trade, other };
}

/** Rows with each, total, guess, trade and other, plus the exact total, all in dollars. */
export function withPrices(rows, prices) {
  const priced = rows.map((row) => priceRow(row, prices));
  return { rows: priced, total: toDollars(priced.reduce((sum, row) => sum + toCents(row.total), 0)) };
}

/** The "Rough total": whole dollars. */
export const roundTotal = (total) => Math.round(total);
