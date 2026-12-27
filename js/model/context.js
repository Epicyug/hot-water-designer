// Checks both JSON files and gives the builders one place to read sizes from.

/** Every group of numbers layout.json must have. */
const GROUPS = {
  tanks: ['spacing', 'front_exposed', 'direct_front_exposed', 'rear_exposed', 'valve_exposed', 'hot_exposed', 'relief_exposed', 'relief_above_floor'],
  heaters: ['case_bottom_height', 'spacing', 'cold_exposed', 'hot_exposed', 'valve_exposed', 'vent_exposed', 'drain_forward', 'drain_above_floor'],
  pumps: ['middle_left_of_tank', 'start_right_of_middle', 'line_in_front_of_main', 'start_exposed', 'to_check_exposed'],
  mains: ['direct_heated_height', 'city_tee_left_of_tank', 'mixing_exposed', 'mixing_cold_exposed', 'stub_exposed', 'capped_end_exposed', 'cap_exposed',
    'many_mixing_cold_exposed', 'many_city_tee_left_of_tank', 'cold_feed_right_of_city_tee', 'cold_feed_above_main', 'cold_feed_past_end'],
  city_line: ['forward', 'elbow_to_recirc_exposed', 'tee_to_tee_exposed', 'tee_to_check_exposed', 'check_to_valve_exposed', 'stub_exposed'],
  recirculating_line: ['forward', 'elbow_to_check_exposed', 'check_to_pump_exposed', 'stub_exposed'],
  expansion: ['right', 'forward'],
  stand: ['post_size', 'post_spacing', 'foot_length', 'foot_forward', 'bar_from_case_edge', 'plate_gap'],
  loop: ['pump_feed_height', 'corner_past_tee', 'riser_past_tank', 'riser_past_pair', 'cord_height', 'cord_apart', 'cord_depth'],
  standing: ['tank_from_middle', 'tank_half_width', 'heaters_left_of_middle', 'heaters_right_of_middle', 'gap'],
  combo: ['heater_from_tank', 'tank_from_middle', 'front_exposed', 'hot_valve_exposed', 'cold_main_height', 'city_tee_left_of_tank', 'city_exposed', 'post_from_tank', 'expansion_from_valve', 'recirc_post_forward'],
  electrical: ['post_size', 'base_size', 'control_left_of_tank', 'control_z', 'outlet_height', 'aquastat_height', 'pump_control_height', 'pump_cord_height', 'pump_cord_behind'],
  allowances: ['vent_socket_depth'],
  checks: ['joint_tolerance', 'overlap_tolerance', 'min_exposed', 'handle_clearance'],
  appearance: ['press_bead', 'press_wall', 'handle_width', 'handle_thickness', 'stem_radius', 'bolt_radius', 'arrow_length', 'cable_radius', 'corrugation_pitch', 'corrugation_depth', 'explode_scale'],
};
const MAY_BE_NEGATIVE = new Set(['right', 'forward']);

function checkLayout(layout) {
  const bad = Object.entries(GROUPS).flatMap(([group, keys]) =>
    keys.filter((k) => !Number.isFinite(layout?.[group]?.[k]) || (layout[group][k] < 0 && !MAY_BE_NEGATIVE.has(k))).map((k) => `${group}.${k}`));
  if (bad.length) throw new Error(`layout.json: these must be numbers, zero or more: ${bad.join(', ')}`);
  const box = layout.electrical.pump_control;
  if (!(Array.isArray(box) && box.length === 3 && box.every((n) => n > 0))) throw new Error('layout.json: electrical.pump_control needs three sizes');
}

/** Main sizes the shapes are built from. A blank one here would quietly become zero. */
const MAIN_SIZES = {
  length: ['heater', 'pump', 'recirc_pump', 'pump_flange', 'flange_drain', 'flange_34', 'isolation_cold', 'isolation_hot', 'flex', 'control', 'well', 'drain', 'ball_1p', 'ball_34', 'ball_112', 'ball_2', 'ball_2t', 'ball_212', 'ball_3', 'check_1',
    'check_112', 'check_34', 'union', 'nip_2x4', 'nip_112x3', 'nip_34x2', 'coup_2x112', 'coup_2x1', 'cap_2', 'cap_p2', 'cap_p212', 'cap_p3', 'adapt_f2', 'adapt_1c', 'adapt_112', 'adapt_2', 'adapt_m34',
    'tee_112', 'tee_221', 'tee_221_5', 'tee_222', 'tee_15', 'tee_212_1', 'tee_212_112', 'tee_212_2', 'tee_3_1', 'tee_3_112', 'tee_3_2', 'tee_exp', 'tee_1', 'gas_valve', 'gas_tee', 'gas_cap', 'gas_nipple', 'outlet', 'pvc_adapt'],
  width: ['heater', 'control', 'outlet'],
  height: ['tank', 'heater', 'flange_drain', 'flange_34', 'isolation_cold', 'isolation_hot', 'heater_relief', 'expansion_20', 'control', 'pan', 'ball_1p', 'ball_34', 'ball_112', 'ball_2', 'ball_2t', 'ball_212', 'ball_3', 'gas_valve', 'outlet'],
  diameter: ['tank', 'pump_flange', 'flange_drain', 'flange_34', 'tee_exp', 'isolation_cold', 'isolation_hot', 'heater_relief', 'flex', 'expansion_20', 'tank_relief_1', 'drain', 'ball_1p', 'ball_34', 'ball_112', 'ball_2', 'ball_2t', 'ball_212', 'ball_3',
    'check_1', 'check_112', 'check_34', 'union', 'nip_2x4', 'nip_112x3', 'nip_34x2', 'coup_2x112', 'coup_2x1', 'cap_2', 'cap_p2', 'cap_p212', 'cap_p3', 'adapt_f2', 'adapt_1c', 'adapt_1x34', 'adapt_112', 'adapt_2', 'adapt_m34', 'mixing', 'pan',
    'cu_34', 'cu_1', 'cu_112', 'cu_2', 'cu_212', 'cu_3', 'pvc_2', 'pvc_12', 'gas_valve', 'gas_tee', 'gas_cap', 'gas_nipple', 'pvc_adapt'],
};
const isSize = (v) => Number.isFinite(v) && v > 0;

function checkParts(byId) {
  const main = Object.entries(MAIN_SIZES).flatMap(([key, ids]) => ids.filter((id) => byId.has(id) && !isSize(byId.get(id)[key])).map((id) => `${id}.${key}`));
  const extra = [...byId.values()].flatMap((p) =>
    Object.entries(p.extra ?? {}).filter(([, v]) => typeof v !== 'boolean' && !(Number.isFinite(v) && v >= 0)).map(([k]) => `${p.id}.extra.${k}`));
  const ports = [...byId.values()].flatMap((p) =>
    (p.ports ?? []).flatMap((q) => Object.entries(q.position).filter(([, v]) => typeof v !== 'string' && !Number.isFinite(v)).map(([k]) => `${p.id}.${q.name}.${k}`)));
  const bad = [...main, ...extra, ...ports];
  if (bad.length) throw new Error(`dimensions.json: these sizes are missing or not numbers: ${bad.join(', ')}`);
}

export function createContext(dims, layout) {
  if (!Array.isArray(dims?.parts) || !dims?.npt?.sizes) throw new Error('dimensions.json: missing "parts" or "npt"');
  checkLayout(layout);
  const byId = new Map(dims.parts.map((p) => [p.id, p]));
  checkParts(byId);
  const part = (id) => {
    const p = byId.get(id);
    if (!p) throw new Error(`dimensions.json: missing part "${id}"`);
    return p;
  };
  const tubes = {
    '3/4 tube': part('cu_34').diameter, '1 tube': part('cu_1').diameter, '1-1/2 tube': part('cu_112').diameter, '2 tube': part('cu_2').diameter,
    '2-1/2 tube': part('cu_212').diameter, '3 tube': part('cu_3').diameter,
    '2 PVC': part('pvc_2').diameter, '1/2 PVC': part('pvc_12').diameter,
  };
  const od = (size) => {
    const v = tubes[size] ?? dims.npt.sizes[size]?.od;
    if (!v) throw new Error(`No outside diameter for "${size}"`);
    return v;
  };
  return { dims, layout, npt: dims.npt, look: layout.appearance, part, od };
}
