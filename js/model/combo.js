// Individual Combo: every heater has its own tank, pump, aquastat and expansion tank. See js/plan/config.js.
import { placeUnit } from './combo-unit.js';
import { joinUnits } from './combo-mains.js';
import { recircPower, unitControls, unitExpansion } from './combo-power.js';
import { comboFlows } from './combo-flows.js';
import { stubLabels } from './flows.js';
import { standingPlaces } from './standing.js';
import { recircLine } from './shared-lines.js';
import { heaterPower } from './supports.js';

/** One unit: the heater left of its tank. More: groups of tank, heater, heater, tank, like the owner's drawing. */
function places(plan, layout) {
  if (plan.heaters === 1) return [{ tankX: 0, heaterX: -layout.combo.heater_from_tank }];
  const { tanks, middles } = standingPlaces(plan, layout, layout.combo.tank_from_middle);
  const half = layout.heaters.spacing / 2;
  return tanks.map((tankX, i) => ({ tankX, heaterX: middles[Math.floor(i / 2)] + (i % 2 ? half : -half) }));
}

export function comboSystem(asm, plan) {
  // Where two tanks stand side by side there is no room between them, so the expansion tanks go behind the heaters.
  const units = places(plan, asm.ctx.layout).map((at, i) => placeUnit(asm, i, at)).map((u) => ({ ...u, expansionSide: plan.heaters > 2 ? u.toHeater : u.toTank }));
  const shared = joinUnits(asm, units);
  const part = (chain, id) => chain.parts.find((p) => p.partId === id);
  const expansions = units.map((u, i) => unitExpansion(asm, part(shared.cold[i], 'tee_exp'), u));
  const recirc = recircLine(asm, part(shared.city, 'tee_112'));
  units.forEach((u) => heaterPower(asm, u.heater.heater));
  units.forEach((u, i) => unitControls(asm, i, u));
  recircPower(asm, part(recirc, 'recirc_pump'));
  const heaters = units.map((u) => u.heater);
  const openByDesign = [
    ...expansions.flatMap(({ chain, tank }) => [{ inst: chain.last.id, port: 'b' }, { inst: tank.id, port: 'inlet' }]),
    ...units.map((u) => ({ inst: u.relief.ids.at(-1), port: 'b' })),
    ...heaters.map((h) => ({ inst: h.relief.ids.at(-1), port: 'b' })),
    ...heaters.map((h) => ({ inst: asm.instances.find((i) => i.partId === 'pvc_adapt' && i.unit === h.heater.unit).id, port: 'slip' })),
  ];
  return { openByDesign, flows: comboFlows(units, shared, recirc), stubs: stubLabels({ heaters, mix: { out: shared.out }, city: shared.city, back: recirc }) };
}
