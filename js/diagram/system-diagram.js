// Page 1: the whole system for any plan. The drawing itself is in detail/.
import { isCombo } from '../plan/config.js';
import { comboPage } from './detail/combo/combo-page.js';
import { detailPage } from './detail/detail-page.js';

export const systemDiagram = (plan, rows) => (isCombo(plan) ? comboPage : detailPage)(plan, rows);
