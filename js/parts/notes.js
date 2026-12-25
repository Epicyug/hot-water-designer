// The notes under the parts list: the PDFs' foot notes, plus what to know when the plan is not one of the PDFs.

const PDF_LIMITS = { heaters: 3, tanks: 2 };

const isPdfPlan = ({ heaters, tanks }) => (heaters === 2 && tanks === 1) || (heaters === 3 && tanks === 2);
const isBigger = ({ heaters, tanks }) => heaters > PDF_LIMITS.heaters || tanks > PDF_LIMITS.tanks;

const confirmNote = ({ pumps }) => [
  '15: confirm its flow, thread type and check valves with Watts.',
  'P: ask Rinnai to approve the pump.',
  ...(pumps > 1 ? ['16: ask your electrician.'] : []),
  '3/4 FS: confirm it fits the Ecocirc.',
].join(' ');

const planNotes = (plan) => [
  ...(isPdfPlan(plan) ? [] : ['This size is not in the two PDFs (2 heaters + 1 tank, and 3 heaters + 2 tanks). The counts follow the same rules as those PDFs.']),
  ...(isBigger(plan) ? ['This is bigger than both PDFs. A licensed plumber needs to size the 2 in main pipes, the expansion tank, the pumps and the gas supply.'] : []),
];

/** `priceNotes` comes from the private price file, so nothing about prices is in the code. */
export function listNotes(plan, { priceNotes = null } = {}) {
  return [
    ...planNotes(plan),
    'Pipe lengths, copper corners (28) and vent counts are rough. Measure the room, then adjust.',
    ...(priceNotes ?? ['Not on this list: gas pipe back to the meter, and the recirculating line to the rooms.']),
    confirmNote(plan),
    'E: the ST-42V stands on the floor and its connection is inside the base. It cannot screw onto the pipe as the PDFs say, so it needs a short 3/4 in pipe that is not on this list.',
    '15: the Watts sheet shows a 1-1/2 in cold inlet, but the store page says 2 in. Ask Watts before buying the 2 in adapters (53).',
    '44: this list follows the PDFs (5). The 3D model needs 7, because its cold main runs behind the tanks.',
    'SupplyHouse says not to use the Bluefin brass parts where the water is hard.',
    'A licensed plumber and gas fitter must check this design before you buy.',
  ];
}
