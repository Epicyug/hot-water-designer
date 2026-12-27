// The notes under the parts list: the PDFs' foot notes, plus what to know when the plan is not the boiler PDF.

const PDF_LIMITS = { heaters: 3, tanks: 2 };
const isBigger = ({ heaters, tanks }) => heaters > PDF_LIMITS.heaters || tanks > PDF_LIMITS.tanks;

const confirmNote = ({ pumps, heaters }) => [
  '15: confirm its flow, thread type and check valves with Watts.',
  'P: confirm the pump is lead free, and ask Rinnai to approve it.',
  ...(heaters > 1 ? ['One pump must move enough water for two heaters.'] : []),
  ...(pumps > 1 ? ['16: ask your electrician.'] : ['P: ask your electrician if the pump needs a relay.']),
  '3/4 FS: confirm it fits the Ecocirc.',
].join(' ');

/** Where the main size comes from. Rinnai's table stops at 6 heaters. */
const sizeSource = ({ heaters }) => (heaters > 6
  ? "Rinnai's size table stops at 6 heaters, so this size follows the same flow speed and is not from Rinnai."
  : "The main size is the one in Rinnai's table for its CX199IN racks.");

const comboNotes = (plan) => [
  plan.inPdf ? 'The pipes follow your Individual Combo drawing: each unit has its own heater, pump, aquastat, relief valve, expansion tank and tank.'
    : 'This size is not in your Individual Combo drawing (2 + 2). Each unit is piped the same way as that drawing.',
  ...(plan.comboMain === '1-1/2' ? ['The shared hot and cold pipes are 1-1/2 in, like your drawing. Ask the plumber if the shared part should be 2 in for your busiest hour.'] : []),
  ...(plan.comboMain === '2' ? ['The units share 2 in main pipes. Cold water comes in at one end and hot water leaves at the other end, so hot and cold pipe together are the same length for every unit. A licensed plumber must check this.'] : []),
  'There is no mixing valve, because your drawing has none. Ask the plumber if the water to the rooms needs one, to prevent burns.',
  '7: your drawing has a 3/4 in relief valve with a bushing. This list keeps the 1 in valve, which fits the tank port without a bushing.',
  '28: a real tank has its ports in front, so the pipes need more corners than your drawing shows.',
  ...(plan.heaters > 1 ? ['To fix one unit: turn its heater off, close its gas shutoff, then close its hot and cold 1-1/2 in shutoffs. The other units keep working. Open both before you turn it back on.'] : []),
];
const comboConfirm = 'P: confirm the pump is lead free, and ask Rinnai to approve it. Ask your electrician if the pumps need relays. 3/4 FS: confirm it fits the Ecocirc.';
const MIXING_NOTE = '15: the Watts sheet shows a 1-1/2 in cold inlet, but the store page says 2 in. Ask Watts before buying the 2 in adapters (53).';

const planNotes = (plan) => [
  plan.inPdf
    ? 'The pipes between the heaters and the tank follow your boiler PDF (2 heaters + 1 tank). Everything else follows your two earlier PDFs.'
    : 'This size is not in the boiler PDF (2 heaters + 1 tank). Every pair of heaters is piped the same way as that PDF, with its own pump. An odd last heater gets its own pump too.',
  ...(plan.inPdf ? ['28: a real tank has its ports in front, so the pipes need more corners than the 6 shown in the boiler PDF. This list has the number the 3D model uses.'] : []),
  ...(plan.direct ? [] : [`The pairs and tanks are joined by ${plan.pipes.main} in main pipes, and the heater pipes at each tank are ${plan.pipes.tank} in. They get bigger with more heaters. ${sizeSource(plan)} The boiler PDF does not show that part, so ask your plumber to check it.`]),
  ...(plan.direct ? [] : ['Balanced water path: the first pump or tank to get water on one main pipe is the last on the other. So the pipe out and back is about the same length for every pump and every tank, and none is used more because its path is shorter.']),
  ...(!plan.direct && plan.heaters % 2 ? ['The last heater has a pump to itself, so it can get more water than a heater in a pair. Ask your plumber to set that pump to a lower speed.'] : []),
  ...(isBigger(plan) ? ['This is a big system. A licensed plumber needs to size the main pipes, the expansion tank, the relief valves, the pumps and the gas supply.'] : []),
];

/** `priceNotes` comes from the private price file, so nothing about prices is in the code. */
export function listNotes(plan, { priceNotes = null } = {}) {
  const combo = plan.layout === 'combo';
  return [
    ...(combo ? comboNotes : planNotes)(plan),
    ...(plan.direct ? [] : ['Copper pipe is counted in 10 ft lengths, from the 3D model. Any straight run longer than 10 ft also needs a press coupling, which is not on this list.']),
    'Pipe lengths, copper corners (28) and vent counts are rough. Measure the room, then adjust.',
    ...(priceNotes ?? ['Not on this list: gas pipe back to the meter, and the recirculating line to the rooms.']),
    combo ? comboConfirm : confirmNote(plan),
    'E: the ST-42V stands on the floor and its connection is inside the base. It cannot screw onto the pipe as the PDFs say, so it needs a short 3/4 in pipe that is not on this list.',
    ...(combo ? [] : [MIXING_NOTE]),
    'SupplyHouse says not to use the Bluefin brass parts where the water is hard.',
    'A licensed plumber and gas fitter must check this design before you buy.',
  ];
}
