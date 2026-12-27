// The gray headings of the shopping list, and which rows of data/parts.json (by key) go under each one.
export const GROUPS = Object.freeze([
  { heading: 'Cap', keys: ['4'] },
  { heading: 'Nipples', keys: ['1', '9', '26'] },
  { heading: 'Couplings', keys: ['2', '3'] },
  { heading: 'Adapters, 90s, tees and union', keys: ['6', '10', '17', '21', '27', '28', '41', '42', '44', '45', '46', '47', '48', '53', '54', '55', '56', '58', '60', '61', '62', '64', '66', '67', '68', '69'] },
  { heading: 'Shutoff valves and flanges', keys: ['14', '59', '65', 'IV', '1 in S', '1 inch FS', '1-1/2 S', '2 in S', '3/4 FS', '3/4 S'] },
  { heading: 'Check valves', keys: ['1 in CV', '1-1/2 CV', '3/4 CV'] },
  { heading: 'Mixing valve', keys: ['15'] },
  { heading: 'Drain and relief valves', keys: ['7', '18'] },
  { heading: 'Pumps', keys: ['P', 'R'] },
  { heading: 'Heater and tanks', keys: ['heater', 'tank', '11', 'E'] },
  { heading: 'Controls', keys: ['5', '8', '13', '16'] },
  { heading: 'Flex and drain pipe', keys: ['23', '38', '39'] },
  { heading: 'Copper pipe', keys: ['19', '20', '29', '43', '57', '63'] },
  { heading: 'Air intake and exhaust', keys: ['34', '35', '36', '37'] },
  { heading: 'Gas', keys: ['30', '31', '32', '33'] },
  { heading: 'Electrical', keys: ['40'] },
  { heading: 'Supplies', keys: ['49', '50', '51'] },
].map(({ heading, keys }) => Object.freeze({ heading, keys: Object.freeze(keys) })));

/** [{heading, rows}] for the rows of one plan. Headings without rows are left out. A row that has no group stops the list. */
export function grouped(rows) {
  const lost = rows.find(({ key }) => !GROUPS.some(({ keys }) => keys.includes(key)));
  if (lost) throw new Error(`The shopping list has no group for row "${lost.key}" (${lost.part}). Add it in js/diagram/shopping/groups.js`);
  return GROUPS.map(({ heading, keys }) => ({ heading, rows: keys.flatMap((key) => rows.filter((row) => row.key === key)) })).filter((group) => group.rows.length > 0);
}
