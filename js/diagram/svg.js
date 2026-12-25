// Small SVG building blocks. Every function returns a string; nothing touches the DOM.

export const COLOR = Object.freeze({
  hot: '#c0392b', cold: '#1f6fb8', gas: '#e6b800', gasText: '#8a6d00', drain: '#3f8f95', relief: '#6b7280', power: '#d97706',
  copper: '#c98b52', brass: '#e3b341', fittingEdge: '#5b4300', steel: '#d1d5db', flex: '#e5e7eb', heater: '#eef2f4', tank: '#eceff1',
  expansion: '#dbeafe', cap: '#111111', black: '#000000', white: '#ffffff', edge: '#555555', vent: '#666666', rib: '#777777', note: '#444444', pillText: '#333333',
});

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ESCAPES[c]);

/** Rounds to 2 decimals and refuses anything that is not a real number, so NaN never reaches the page. */
export function num(value) {
  if (!Number.isFinite(value)) throw new TypeError(`Diagram coordinate is not a number: ${value}`);
  return String(Math.round(value * 100) / 100);
}

const format = (value) => (typeof value === 'number' ? num(value) : esc(value));
const attrs = (map) => Object.entries(map).filter(([, v]) => v !== undefined && v !== null).map(([k, v]) => ` ${k}="${format(v)}"`).join('');

export const el = (name, map, inner) => (inner === undefined ? `<${name}${attrs(map)}/>` : `<${name}${attrs(map)}>${inner}</${name}>`);
export const group = (map, ...children) => el('g', map, children.flat(Infinity).join(''));
/** A counted symbol, for example part('tee41', ...). */
export const part = (name, ...children) => group({ 'data-part': name }, children);

const stroked = (stroke, width) => ({ stroke, 'stroke-width': width });
export const rect = (x, y, width, height, { fill = COLOR.white, stroke = COLOR.black, w = 1.4, r } = {}) =>
  el('rect', { x, y, width, height, rx: r, fill, ...stroked(stroke, w) });
export const centered = (cx, cy, width, height, style) => rect(cx - width / 2, cy - height / 2, width, height, style);
export const circle = (cx, cy, r, { fill = COLOR.white, stroke = COLOR.black, w = 2 } = {}) =>
  el('circle', { cx, cy, r, fill, ...(stroke ? stroked(stroke, w) : {}) });
export const polygon = (points, { fill, stroke, w } = {}) =>
  el('polygon', { points: points.map(([x, y]) => `${num(x)},${num(y)}`).join(' '), fill, stroke, 'stroke-width': w });

/** Open line through points. A point {bump: r, to: [x, y]} arcs to the right around a pipe that is crossed, not joined. */
export function line(points, stroke, width, extra = {}) {
  const d = points.map((p, i) => (p.bump ? `A${num(p.bump)} ${num(p.bump)} 0 0 1 ${num(p.to[0])} ${num(p.to[1])}` : `${i ? 'L' : 'M'}${num(p[0])} ${num(p[1])}`)).join(' ');
  return el('path', { d, fill: 'none', ...stroked(stroke, width), ...extra });
}

/** A pipe: a line the tests (and any later highlighting) can find by data-line. */
export const pipe = (name, points, stroke, width) => line(points, stroke, width, { 'data-line': name });

export const text = (x, y, value, { size = 13, bold = false, fill = COLOR.black, anchor } = {}) =>
  el('text', { x, y, 'font-size': size, 'font-weight': bold ? 'bold' : undefined, fill, 'text-anchor': anchor }, esc(value));
export const boldText = (x, y, value, style = {}) => text(x, y, value, { ...style, bold: true });
export const middle = (x, y, value, style = {}) => text(x, y, value, { ...style, anchor: 'middle' });

/** Text that ends in bold, such as "Capped end 14 (6)". */
export const textThenBold = (x, y, plain, strong, { size = 13, fill = COLOR.black } = {}) =>
  el('text', { x, y, 'font-size': size, fill }, `${esc(plain)} ${el('tspan', { 'font-weight': 'bold' }, esc(strong))}`);

// Arial Bold widths, in thousandths of the font size. Anything not listed counts as a digit.
const BOLD_WIDTHS = { ' ': 278, '/': 278, '-': 333, ',': 278, '.': 278, '(': 333, ')': 333, i: 278, n: 611, c: 556, h: 611, I: 278, S: 667, V: 667, C: 722, F: 611, P: 667, E: 667, R: 722 };
export const boldWidth = (value, size) => ([...String(value)].reduce((sum, c) => sum + (BOLD_WIDTHS[c] ?? 556), 0) * size) / 1000;

/** The whole page: white background, a name for screen readers, and no ids, so two pages can sit in one document. */
export function page(width, height, title, children) {
  const root = {
    xmlns: 'http://www.w3.org/2000/svg', viewBox: `0 0 ${num(width)} ${num(height)}`, role: 'img',
    'aria-label': title, 'font-family': 'Arial, Helvetica, sans-serif',
  };
  const background = el('rect', { x: 0, y: 0, width, height, fill: COLOR.white, 'data-part': 'background' });
  return el('svg', root, [el('title', {}, esc(title)), background, ...children.flat(Infinity)].join('\n'));
}
