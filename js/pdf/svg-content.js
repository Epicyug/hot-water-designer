// Turns the SVG text of our own drawings into PDF drawing commands. It knows only what the drawings use, and stops on
// anything else, so nothing can go missing from the PDF without a message.
import { textWidth } from './font-widths.js';

const TOKEN = /<(\/?)([a-z]+)((?: [\w:-]+="[^"]*")*)(\/?)>|([^<]+)/y;
const IGNORED = ['xmlns', 'viewBox', 'role', 'aria-label', 'font-family'];
const PAINT = ['fill', 'stroke', 'stroke-width', 'stroke-linejoin', 'stroke-dasharray', 'transform'];
const KNOWN = {
  svg: IGNORED, title: [], g: ['transform'], rect: ['x', 'y', 'width', 'height', 'rx', ...PAINT], circle: ['cx', 'cy', 'r', ...PAINT], polygon: ['points', ...PAINT], path: ['d', ...PAINT],
  text: ['x', 'y', 'font-size', 'font-weight', 'fill', 'text-anchor'], tspan: ['font-weight'], a: ['href', 'target', 'rel'],
};
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" };
/** How far the handles of a curve lie from its ends, to make a quarter of a circle. */
const ROUND = 0.5523;

const decode = (value) => value.replace(/&(amp|lt|gt|quot|#39);/g, (_, name) => ENTITIES[name]);
export function pdfNumber(value) {
  if (!Number.isFinite(value)) throw new Error('The PDF got a size that is not a number');
  return String(Math.round(value * 1e5) / 1e5);
}
const command = (name, ...values) => `${values.map(pdfNumber).join(' ')} ${name}`;

function color(value) {
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(value);
  if (!hex) throw new Error(`The PDF does not know the color "${value}"`);
  return hex.slice(1).map((pair) => parseInt(pair, 16) / 255);
}

function readAttributes(name, source) {
  if (!Object.hasOwn(KNOWN, name)) throw new Error(`The PDF does not know the shape "${name}"`);
  const pairs = [...source.matchAll(/ ([\w:-]+)="([^"]*)"/g)].map(([, key, value]) => [key, decode(value)]).filter(([key]) => !key.startsWith('data-'));
  const unknown = pairs.find(([key]) => !KNOWN[name].includes(key));
  if (unknown) throw new Error(`The PDF does not know "${unknown[0]}" on "${name}"`);
  return Object.fromEntries(pairs);
}

const MOVES = {
  translate: ([x, y = 0]) => command('cm', 1, 0, 0, 1, x, y),
  scale: ([x, y = x]) => command('cm', x, 0, 0, y, 0, 0),
  rotate: ([degrees]) => {
    const angle = (degrees * Math.PI) / 180;
    return [Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), 0, 0].map((v) => v.toFixed(6)).join(' ') + ' cm';
  },
};
function transform(value) {
  if (!value) return [];
  if (!/^((translate|rotate|scale)\([-\d. ]+\) ?)+$/.test(value)) throw new Error(`The PDF does not know the move "${value}"`);
  return [...value.matchAll(/(\w+)\(([^)]*)\)/g)].map(([, name, numbers]) => MOVES[name](numbers.trim().split(' ').map(Number)));
}

/** Four sides and four round corners. */
function roundBox(x, y, w, h, r) {
  const [k, right, bottom] = [r * (1 - ROUND), x + w, y + h];
  return [
    command('m', x + r, y), command('l', right - r, y), command('c', right - k, y, right, y + k, right, y + r), command('l', right, bottom - r), command('c', right, bottom - k, right - k, bottom, right - r, bottom),
    command('l', x + r, bottom), command('c', x + k, bottom, x, bottom - k, x, bottom - r), command('l', x, y + r), command('c', x, y + k, x + k, y, x + r, y), 'h',
  ];
}
const PATH = { M: ['m', 2], L: ['l', 2], C: ['c', 6], Z: ['h', 0] };
function pathCommands(d) {
  return [...d.matchAll(/([A-Za-z])([^A-Za-z]*)/g)].map(([, letter, body]) => {
    const values = body.trim() ? body.trim().split(/[\s,]+/).map(Number) : [];
    if (!PATH[letter] || values.length !== PATH[letter][1]) throw new Error(`The PDF does not know the line "${letter}${body}"`);
    return values.length ? command(PATH[letter][0], ...values) : PATH[letter][0];
  });
}
const OUTLINE = {
  rect: ({ x, y, width, height, rx }) => {
    const [left, top, w, h] = [x, y, width, height].map(Number);
    const r = Math.min(Number(rx ?? 0), w / 2, h / 2);
    return r > 0 ? roundBox(left, top, w, h, r) : [command('re', left, top, w, h)];
  },
  circle: ({ cx, cy, r }) => roundBox(cx - r, cy - r, 2 * r, 2 * r, Number(r)),
  polygon: ({ points }) => [...points.split(' ').map((point, i) => command(i ? 'l' : 'm', ...point.split(',').map(Number))), 'h'],
  path: ({ d }) => pathCommands(d),
};

function shape(name, a) {
  const fill = a.fill !== 'none' ? color(a.fill ?? '#000000') : null;
  const stroke = a.stroke && a.stroke !== 'none' && a['stroke-width'] !== '0' ? color(a.stroke) : null;
  const paint = { 11: 'B', 10: 'f', '01': 'S', '00': 'n' }[`${fill ? 1 : 0}${stroke ? 1 : 0}`];
  return [
    'q', ...transform(a.transform), ...(fill ? [command('rg', ...fill)] : []),
    ...(stroke ? [command('RG', ...stroke), command('w', Number(a['stroke-width'] ?? 1)), `${a['stroke-linejoin'] === 'round' ? 1 : 0} j`] : []),
    ...(a['stroke-dasharray'] ? [`[${a['stroke-dasharray'].split(' ').map(Number).map(pdfNumber).join(' ')}] 0 d`] : []),
    ...OUTLINE[name](a), paint, 'Q',
  ];
}

const letters = (value) => value.replace(/[\\()]/g, '\\$&');
const ANCHOR = { middle: 0.5, end: 1 };
const lineWidth = (a, runs) => runs.reduce((sum, { value, bold }) => sum + textWidth(value, Number(a['font-size']), bold), 0);
const leftOf = (a, runs) => Number(a.x) - (ANCHOR[a['text-anchor']] ?? 0) * lineWidth(a, runs);
/** runs = [{value, bold}]. Text is turned upright again, because the page is flipped to count down like the drawing. */
function textCommands(a, runs) {
  const size = Number(a['font-size']);
  return ['BT', command('rg', ...color(a.fill ?? '#000000')), command('Tm', 1, 0, 0, -1, leftOf(a, runs), Number(a.y)), ...runs.map(({ value, bold }) => `/${bold ? 'Bold' : 'Plain'} ${pdfNumber(size)} Tf (${letters(value)}) Tj`), 'ET'];
}

/** Every tag and every piece of text, in order. */
function* tokens(svg) {
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < svg.length) {
    const start = TOKEN.lastIndex;
    const match = TOKEN.exec(svg);
    if (!match) throw new Error(`The PDF cannot read the drawing near: ${svg.slice(start, start + 40)}`);
    const next = TOKEN.lastIndex;
    yield { closing: match[1] === '/', name: match[2], source: match[3], single: match[4] === '/', text: match[5] };
    TOKEN.lastIndex = next;
  }
}

/** What to do at the start and end of a tag. `open` is the text being read, or null. */
function step({ closing, name, source, single, text }, open) {
  if (text !== undefined) {
    if (open) return { open: open.title ? open : { ...open, runs: [...open.runs, { value: decode(text), bold: open.bold }] }, out: [] };
    if (text.trim()) throw new Error(`The PDF found words outside a text: ${text.trim()}`);
    return { open, out: [] };
  }
  if (closing) {
    if (name === 'tspan') return { open: { ...open, bold: open.a['font-weight'] === 'bold' }, out: [] };
    if (name === 'text') return { open: null, out: textCommands(open.a, open.runs) };
    return { open: name === 'title' ? null : open, out: name === 'g' ? ['Q'] : [] };
  }
  const a = readAttributes(name, source);
  if (name === 'title') return { open: { title: true }, out: [] };
  if (name === 'text') return { open: { a, runs: [], bold: a['font-weight'] === 'bold' }, out: [] };
  if (name === 'tspan') return { open: { ...open, bold: a['font-weight'] === 'bold' }, out: [] };
  if (name === 'a') return { open, out: [] };
  if (name === 'g') return { open, out: single ? [] : ['q', ...transform(a.transform)] };
  return { open, out: name === 'svg' ? [] : shape(name, a) };
}

/** Only full https addresses, written in plain letters. */
function webAddress(href) {
  if (!/^https:\/\/[^\s"<>]+$/.test(href ?? '')) throw new Error(`The PDF only takes https links, not "${href}"`);
  return new URL(href).href;
}

/** The clickable places, in the units of the drawing: [{href, box: [left, top, right, bottom]}]. A link holds texts, and stands outside any moved group. */
function linksIn(svg) {
  const links = [];
  let href = null;
  let moved = [];
  let open = null;
  for (const token of tokens(svg)) {
    const { closing, name, source, single } = token;
    if (href && name && !['a', 'text', 'tspan'].includes(name)) throw new Error(`The PDF does not know "${name}" in a link`);
    if (name === 'g' && !single) moved = closing ? moved.slice(0, -1) : [...moved, / transform="/.test(source)];
    if (name === 'a') {
      if (moved.includes(true)) throw new Error('The PDF does not know a link in a moved group');
      if (!closing && href) throw new Error('The PDF does not know a link in a link');
      href = closing ? null : webAddress(readAttributes(name, source).href);
    }
    if (href && name === 'text' && closing) {
      const size = Number(open.a['font-size']);
      const left = leftOf(open.a, open.runs);
      links.push({ href, box: [left, Number(open.a.y) - size, left + lineWidth(open.a, open.runs), Number(open.a.y) + size * 0.3] });
    }
    open = step(token, open).open;
  }
  return links;
}

/** The drawing, as large as it can be and centered on a page of `width` x `height` points with an empty edge of `margin`. Links are boxes in points, counted from the bottom left corner. */
export function svgToPage(svg, { width, height, margin }) {
  const [, w, h] = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg) ?? [];
  if (!w) throw new Error('The PDF cannot find the size of the drawing');
  const scale = Math.min((width - 2 * margin) / w, (height - 2 * margin) / h);
  const [across, up] = [(width - w * scale) / 2, (height + h * scale) / 2];
  const out = [];
  let open = null;
  for (const token of tokens(svg)) {
    const result = step(token, open);
    open = result.open;
    for (const line of result.out) out.push(line);
  }
  return {
    content: ['q', command('cm', scale, 0, 0, -scale, across, up), '4 M', ...out, 'Q'].join('\n'),
    links: svg.includes('<a ') ? linksIn(svg).map(({ href, box: [left, top, right, bottom] }) => ({ href, box: [across + left * scale, up - bottom * scale, across + right * scale, up - top * scale] })) : [],
  };
}
export const svgToContent = (svg, paper) => svgToPage(svg, paper).content;
