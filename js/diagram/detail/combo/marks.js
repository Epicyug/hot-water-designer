// Numbers and words of the Individual Combo page: a little bigger than on the shared page.
import { boldText, el, text } from '../../svg.js';
import { pill as smallPill, tag } from '../shapes.js';

const TAG = 1.16;
export const scaled = (x, y, scale, ...children) => el('g', { transform: `translate(${x} ${y}) scale(${scale})` }, children.flat(Infinity).join(''));
export const mark = (x, y, value) => scaled(x, y, TAG, tag(0, 0, value));
export const marks = (rows) => rows.map((row) => mark(...row));
export const pill = (x, y, value, size = 9.5) => smallPill(x, y, value, size);

const rowsOf = (write) => (x, y, rows, { step = 11, size = 10, ...style } = {}) => rows.map((value, i) => write(x, y + step * i, value, { size, ...style }));
export const words = rowsOf(text);
export const strong = rowsOf(boldText);
/** Words that run away from x to the right (1) or to the left (-1). */
export const away = (side) => (side > 0 ? {} : { anchor: 'end' });
