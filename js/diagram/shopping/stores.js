// Which store goes in which column, and the words of the store cells.

export const STORES = Object.freeze(['SupplyHouse', 'Home Depot', 'Menards', "Lowe's"]);
const SHORT = Object.freeze({ SH: 'SupplyHouse', HD: 'Home Depot' });
/** A comma inside brackets, or inside a price, does not start a new store. */
const BETWEEN = /,\s+(?![^(]*\))/;

export const dollars = (n) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function storeOf(text) {
  const name = [...STORES, ...Object.keys(SHORT)].find((store) => text.startsWith(`${store} `));
  return name ? { store: SHORT[name] ?? name, words: text.slice(name.length).trim() } : null;
}

/** Text such as "SH (price), Menards (price)" -> the words for each column. rest: what names no store we have a column for. */
export function otherStores(text) {
  const pieces = (text ?? '').split(BETWEEN).map((piece) => piece.trim()).filter(Boolean).map((piece) => ({ piece, found: storeOf(piece) }));
  const known = pieces.filter(({ found }) => found).map(({ found }) => found);
  return {
    columns: Object.fromEntries(STORES.map((store) => [store, known.filter((k) => k.store === store).map((k) => k.words)]).filter(([, words]) => words.length > 0)),
    rest: pieces.filter(({ found }) => !found).map(({ piece }) => piece),
  };
}
