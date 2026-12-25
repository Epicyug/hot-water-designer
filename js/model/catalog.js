// Which shape builder draws which part from dimensions.json.
import * as F from './shapes-fittings.js';
import * as E from './shapes-equipment.js';
import * as R from './shapes-recirc.js';
import * as M from './shapes-mains.js';

const copper = (size) => (part, ctx, { mat = 'copper', ...o }) => F.copper(part, ctx, { ...o, size, mat });
const pvc = (size) => (part, ctx, { mat = 'pvc', ...o }) => F.copper(part, ctx, { ...o, size, mat, kind: 'pvc' });

const yellowValve = (part, ctx, o) => F.ballValveThreaded(part, ctx, { leverMat: 'leverYellow', ...o });

const BUILDERS = {
  tank: E.tank, heater: E.heater, pump: E.pump, pump_flange: E.pumpFlange,
  recirc_pump: R.recircPump, flange_34: R.flangeBallValve, flange_drain: (p, c) => R.flangeBallValve(p, c, { drain: true }),
  tee_exp: R.threadedTee, mixing: M.mixingValve, balance: M.balancingValve, pan: M.drainPan, expansion_20: M.standingTank,
  isolation_cold: (p, c) => E.isolationValve(p, c, { mat: 'leverBlue' }),
  isolation_hot: (p, c) => E.isolationValve(p, c, { mat: 'leverRed' }),
  heater_relief: E.heaterRelief, tank_relief_1: E.tankRelief,
  control: E.control, well: E.well, drain: E.drainValve, outlet: E.outlet,
  flex: F.flexLine,
  ball_1: yellowValve, ball_34: yellowValve, ball_112: F.ballValvePress, ball_2: F.ballValvePress,
  gas_valve: yellowValve,
  check_1: F.checkValve, check_34: F.checkValve, check_112: F.checkValve,
  union: F.dielectricUnion,
  nip_2x4: F.nipple, nip_112x3: F.nipple, nip_1x3: F.nipple, nip_1x2: F.nipple, nip_34x2: F.nipple,
  gas_nipple: (p, c) => F.nipple(p, c, { mat: 'pipeGas' }),
  coup_2x112: F.reducer, coup_1x34: F.reducer,
  cap_2: F.cap, gas_cap: (p, c) => F.cap(p, c, { mat: 'iron' }), cap_p2: M.pressCap,
  adapt_1c: F.pressMaleAdapter, adapt_m34: F.pressMaleAdapter, adapt_112: F.pressMaleAdapter, adapt_2: F.pressMaleAdapter,
  ell_1: F.elbow, ell_112: F.elbow, ell_34: F.elbow, ell_2: F.elbow,
  tee_112: F.pressTee, tee_221: F.pressTee, tee_221_5: F.pressTee, gas_tee: F.ironTee,
  pvc_adapt: F.pvcAdapter,
  cu_34: copper('3/4'), cu_1: copper('1'), cu_112: copper('1-1/2'), cu_2: copper('2'), pvc_2: pvc('2'), pvc_12: pvc('1/2'),
};

export function buildLocal(partId, ctx, opts) {
  const build = BUILDERS[partId];
  if (!build) throw new Error(`No shape for part "${partId}"`);
  return build(ctx.part(partId), ctx, opts);
}
