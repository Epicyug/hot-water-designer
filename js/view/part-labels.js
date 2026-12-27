// Name tags for parts, flow tags for check valves, and tags for the pipe ends.
import * as THREE from 'three';

// Names follow the PDFs.
const SHORT = {
  tank: 'Storage tank', heater: 'Rinnai CX199IN', pump: 'Bronze pump', recirc_pump: 'Recirculating pump', pump_flange: '1 in flange shutoff',
  flange_34: '3/4 flange shutoff', flange_drain: '3/4 flange shutoff, drain', isolation_cold: 'IV shutoff, IN', isolation_hot: 'IV shutoff, OUT',
  heater_relief: 'IV relief valve', flex: 'Flex line 3/4', expansion_20: 'Expansion tank', control: 'Aquastat', well: 'Aquastat well',
  tank_relief_1: 'Relief valve 1 in', drain: 'Tank drain valve', ball_1p: '1 in shutoff', ball_34: '3/4 shutoff', ball_112: '1-1/2 shutoff', ball_2: 'Capped end, 2 in',
  check_1: '1 in check valve', check_112: '1-1/2 check valve', check_34: '3/4 check valve', union: 'Dielectric union', nip_2x4: 'Nipple 2 x 4',
  nip_112x3: 'Nipple 1-1/2 x 3', nip_34x2: 'Nipple 3/4 x 2', coup_2x112: 'Coupling 2 x 1-1/2',
  coup_2x1: 'Coupling 2 x 1', cap_2: 'Brass cap 2 in', cap_p2: 'Cap 2 in', adapt_1c: 'Press adapter 1 in', adapt_1x34: 'Adapter 1 x 3/4', tee_1: 'Tee 1 in', adapt_112: 'Press adapter 1-1/2', adapt_2: 'Adapter 2 in',
  adapt_m34: 'Press adapter 3/4', ell_1: 'Elbow 1 in', ell_112: 'Elbow 1-1/2', ell_34: 'Elbow 3/4', ell_2: 'Elbow 2 in', tee_112: 'Tee 1-1/2 x 3/4', tee_exp: 'Tee, thread branch',
  tee_221_5: 'Tee 2 x 2 x 1-1/2', tee_221: 'Tee 2 x 2 x 1', mixing: 'Mixing valve', pan: 'Drain pan',
  cu_34: 'Copper 3/4', cu_1: 'Copper 1 in', cu_112: 'Copper 1-1/2', cu_2: 'Copper 2 in',
  gas_valve: 'Gas shutoff', gas_tee: 'Gas tee', gas_cap: 'Gas cap', gas_nipple: 'Gas nipple', outlet: '120V', pvc_adapt: 'PVC adapter', pvc_2: 'PVC 2 in',
  adapt_f2: 'Press adapter 2 in', ball_2t: '2 in shutoff', tee_222: 'Tee 2 x 2 x 2', tee_15: 'Tee 1-1/2',
  cu_212: 'Copper 2-1/2', ell_212: 'Elbow 2-1/2', ball_212: 'Capped end, 2-1/2 in', cap_p212: 'Cap 2-1/2 in', tee_212_1: 'Tee 2-1/2 x 2-1/2 x 1', tee_212_112: 'Tee 2-1/2 x 2-1/2 x 1-1/2', tee_212_2: 'Tee 2-1/2 x 2-1/2 x 2',
  cu_3: 'Copper 3 in', ell_3: 'Elbow 3 in', ball_3: 'Capped end, 3 in', cap_p3: 'Cap 3 in', tee_3_1: 'Tee 3 x 3 x 1', tee_3_112: 'Tee 3 x 3 x 1-1/2', tee_3_2: 'Tee 3 x 3 x 2',
};
const BIG = new Set(['tank', 'heater', 'pump', 'recirc_pump', 'expansion_20', 'control', 'mixing']);
const MIDDLE = new Set(['flex', 'pump_flange', 'flange_34', 'flange_drain', 'isolation_cold', 'isolation_hot', 'heater_relief', 'tank_relief_1', 'ball_1p', 'ball_34', 'ball_112', 'ball_2', 'ball_2t', 'ball_212', 'ball_3', 'gas_valve',
  'union', 'outlet', 'well', 'drain', 'cap_2', 'tee_1']);
const PRIORITY = { stub: 100, check: 90, big: 80, middle: 60, small: 30 };

export const shortName = (id) => SHORT[id] ?? id;

function middleOf(inst) {
  const path = inst.path;
  if (path.length === 2) return new THREE.Vector3(...path[0]).lerp(new THREE.Vector3(...path[1]), 0.5);
  if (path.length) return new THREE.Vector3(...path[Math.floor(path.length / 2)]);
  const p = inst.prims.find((q) => q.t === 'box' && !q.mark);
  if (inst.partId === 'tank') return new THREE.Vector3(...inst.frame.o).add(new THREE.Vector3(0, inst.ports.hot_out.p[1] * 0.45, 0));
  if (p) return new THREE.Vector3(...p.c);
  return new THREE.Vector3(...inst.frame.o).add(new THREE.Vector3(...inst.frame.x).multiplyScalar(inst.partId === 'expansion_20' ? 0 : 1.5));
}

/** Repeated heaters, tanks and pumps get only their main name, so the picture stays readable. */
const isRepeat = (inst) => Boolean(inst.unit) && !/ 1( |$)/.test(inst.unit);
const bigName = (inst) => (inst.unit && inst.partId !== 'outlet' ? { tank: `Storage ${inst.unit.toLowerCase()}`, heater: `${inst.unit}, CX199IN`, pump: inst.unit }[inst.partId] : null) ?? shortName(inst.partId);

export function createPartLabels(sys, stage, parts, labels) {
  const follow = (inst, at) => () => at.clone().add(parts.offset(inst.id));
  const drawnBox = sys.instances.filter((i) => i.label).map((inst) => ({ inst, tag: labels.add({ text: inst.label, kind: 'part', priority: PRIORITY.big, point: follow(inst, middleOf(inst)), hidden: () => false }) }));
  // Of all the copper of one size in one line, only the longest piece gets a tag.
  const isShort = (i) => i.partId.startsWith('cu_') && sys.instances.some((o) => o.partId === i.partId && o.line === i.line && !isRepeat(o) && (o.length > i.length || (o.length === i.length && o.id < i.id)));
  const named = sys.instances.filter((i) => i.partId && (BIG.has(i.partId) || (!isRepeat(i) && !isShort(i))));
  const names = named.map((inst) => {
    const at = middleOf(inst);
    const isCheck = inst.partId.startsWith('check_');
    const ahead = isCheck ? new THREE.Vector3(...inst.ports.out.p) : null;
    const size = BIG.has(inst.partId) ? 'big' : MIDDLE.has(inst.partId) ? 'middle' : 'small';
    const tag = labels.add({
      text: bigName(inst), kind: isCheck ? 'check' : 'part', priority: PRIORITY[isCheck ? 'check' : size],
      point: follow(inst, at), hidden: () => parts.isHidden(follow(inst, at)(), inst.id), toward: ahead && follow(inst, ahead),
    });
    return { inst, tag };
  });
  const small = matchMedia('(max-width: 760px)').matches;
  const ends = sys.stubs.filter((s) => !s.repeat).map((s) => {
    const inst = sys.instances.find((i) => i.id === s.inst);
    const at = new THREE.Vector3(...s.p).addScaledVector(new THREE.Vector3(...s.d), 1);
    return { inst, tag: labels.add({ text: small ? s.short : s.text, kind: 'stub', tone: s.kind, priority: PRIORITY.stub, point: follow(inst, at), hidden: () => parts.isHidden(follow(inst, at)(), inst.id) }) };
  });
  return {
    refresh(showNames) {
      [...names, ...drawnBox].forEach(({ inst, tag }) => tag.setVisible(showNames && parts.isShown(inst.id)));
      ends.forEach(({ inst, tag }) => tag.setVisible(parts.isShown(inst.id)));
    },
  };
}
