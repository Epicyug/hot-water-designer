// The names of the files that are saved.
import { isCombo } from '../plan/config.js';

export const ALL_SIZES_NAME = 'hot-water-all-sizes.pdf';
/** For example hot-water-2-heaters-1-tanks.pdf. An Individual Combo says so, because the shared size has the same numbers. */
export const fileName = (plan, ending) => `hot-water-${plan.heaters}-heaters-${plan.tanks}-tanks${isCombo(plan) ? '-individual-combo' : ''}${ending}`;
