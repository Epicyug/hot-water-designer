// Makes the numbers and words of a crowded page big enough to read on paper. The pipes and parts keep their places. Every
// number, pill and word grows to its size on paper, and then goes to the nearest free spot beside the place it had.
import { textWidth } from '../../pdf/font-widths.js';
import { circle, el, line, middle, part, text } from '../svg.js';
import { boxAround, place, readShapes, scaleOf, solids } from './read-shapes.js';
import { INK, pill, pillWidth } from './shapes.js';

const SHEET = Object.freeze({ width: 1224, height: 792 }); // 17 x 11 in, in points
/** Smallest sizes on paper, in points. */
export const PRINT = Object.freeze({ number: 5.5, pill: 5.1, words: 5.1, key: 6.6 });
/** Points on paper for one unit of the drawing. */
export const paperScale = (width, height) => Math.min(SHEET.width / width, SHEET.height / height);

/** A bigger number does not fit between two heaters. */
const BIGGEST_NUMBER = 17.2;
const CLEAR = 1.2;
const CELL = 60;
const STEP = 1;
const REACH = 240;
const AROUND = Object.freeze([0, 180, 90, 270, 45, 135, 225, 315, 20, 160, 200, 340, 70, 110, 250, 290].map((turn) => [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)]));
const STAYS = new Set(['heater', 'tank', 'title']);
const center = ([l, t, r, b]) => [(l + r) / 2, (t + b) / 2];
const touch = (a, b, gap) => a[0] < b[2] + gap && b[0] < a[2] + gap && a[1] < b[3] + gap && b[1] < a[3] + gap;
const holds = ([l, t, r, b], [x, y]) => x > l && x < r && y > t && y < b;

/** A list of boxes in cells, so only the near ones are looked at. */
function grid() {
  const cells = new Map();
  const over = ([l, t, r, b]) => {
    const keys = [];
    for (let x = Math.floor(l / CELL); x <= Math.floor(r / CELL); x += 1) for (let y = Math.floor(t / CELL); y <= Math.floor(b / CELL); y += 1) keys.push(`${x},${y}`);
    return keys;
  };
  return {
    add: (box) => over(box).forEach((key) => cells.set(key, [...(cells.get(key) ?? []), box])),
    free: (box) => over([box[0] - CLEAR, box[1] - CLEAR, box[2] + CLEAR, box[3] + CLEAR]).every((key) => !cells.get(key)?.some((other) => touch(box, other, CLEAR))),
  };
}

const sizeOf = (node) => Number(node.attrs['font-size']) * scaleOf(node);
const textIn = (node) => node.children.find(({ name }) => name === 'text');

/** A number in its black circle. */
const numberLabel = (node, k) => {
  const value = textIn(node).text;
  const [x, y] = center(solids(node.children[0]).boxes[0]);
  const size = Math.max(sizeOf(textIn(node)), Math.min(PRINT.number / k, BIGGEST_NUMBER));
  const r = size * 0.85;
  return { order: 0, wide: 0, box: [x - r, y - r, x + r, y + r], draw: (dx, dy) => part('badge', circle(x + dx, y + dy, r, { fill: INK.black, stroke: null }), middle(x + dx, y + dy + size * 0.35, value, { size, bold: true, fill: INK.white })) };
};
const pillLabel = (node, k) => {
  const value = textIn(node).text;
  const [x, y] = center(solids(node.children[0]).boxes[0]);
  const size = Math.max(sizeOf(textIn(node)), PRINT.pill / k);
  const [w, h] = [pillWidth(value, size) / 2, size * 0.85];
  return { order: 1, wide: 0, box: [x - w, y - h, x + w, y + h], draw: (dx, dy) => pill(x + dx, y + dy, value, size) };
};
/** One or more lines of words that belong together. */
const wordsLabel = (lines, k) => {
  const [first] = lines;
  const { fill, 'text-anchor': anchor } = first.attrs;
  const old = sizeOf(first);
  const size = Math.max(old, PRINT.words / k);
  const [x, top] = place(first, Number(first.attrs.x), Number(first.attrs.y));
  const steps = lines.map((node) => (place(node, Number(node.attrs.x), Number(node.attrs.y))[1] - top) * (size / old));
  const y = top + (size - old) * 0.36 - (steps.at(-1) - steps.at(-1) * (old / size)) / 2;
  const isBold = (node) => node.attrs['font-weight'] === 'bold';
  const w = Math.max(...lines.map((node) => textWidth(node.text, size, isBold(node))));
  const left = { middle: x - w / 2, end: x - w }[anchor] ?? x;
  return {
    order: 2, wide: w, box: [left, y - size * 0.76, left + w, y + steps.at(-1) + size * 0.22],
    draw: (dx, dy) => lines.map((node, i) => text(x + dx, y + dy + steps[i], node.text, { size, bold: isBold(node), fill, anchor })).join(''),
  };
};

/** Words right under each other are one label. */
const blocks = (nodes) => nodes.reduce((all, node) => {
  const last = all.at(-1)?.at(-1);
  const near = last && last.end === node.start && last.attrs.x === node.attrs.x && last.attrs['font-size'] === node.attrs['font-size'] && node.attrs.y - last.attrs.y > 0 && node.attrs.y - last.attrs.y < 1.6 * node.attrs['font-size'];
  return near ? [...all.slice(0, -1), [...all.at(-1), node]] : [...all, [node]];
}, []);

const isBox = ({ name, children }) => name === 'g' && children.length > 1 && ['rect', 'circle'].includes(children[0].name) && children.slice(1).every((child) => child.name === 'text');
/** A box or letter that sits on its pipe or wire: it grows where it is. */
function boxInPlace(node, svg, k) {
  const factor = Math.max(1, PRINT.words / k / sizeOf(textIn(node)));
  const { attrs } = node.children[0];
  const [x, y] = node.children[0].name === 'circle' ? [Number(attrs.cx), Number(attrs.cy)] : [Number(attrs.x) + attrs.width / 2, Number(attrs.y) + attrs.height / 2];
  const [l, t, r, b] = solids(node.children[0]).boxes[0];
  const [cx, cy] = center([l, t, r, b]);
  return { box: [cx + (l - cx) * factor, cy + (t - cy) * factor, cx + (r - cx) * factor, cy + (b - cy) * factor], piece: el('g', { transform: `translate(${x * (1 - factor)} ${y * (1 - factor)}) scale(${factor})` }, svg.slice(node.start, node.end)) };
}
function textInPlace(node, k) {
  const { attrs } = node;
  const old = Number(attrs['font-size']);
  const size = Math.max(old, PRINT.words / k / scaleOf(node));
  const [x, y] = [Number(attrs.x), Number(attrs.y) + (size - old) * 0.36];
  const w = textWidth(node.text, size, true) / 2;
  return { box: boxAround([place(node, x - w, y - size * 0.76), place(node, x + w, y + size * 0.1)]), piece: text(x, y, node.text, { size, bold: attrs['font-weight'] === 'bold', fill: attrs.fill, anchor: attrs['text-anchor'] }) };
}

/** Everything in the drawing: what stays, and the labels that may move. */
function sort(svg, k) {
  const found = { boxes: [], rooms: [], swaps: [], labels: [] };
  const keep = (node, { box, piece }) => { found.boxes.push(box); found.swaps.push([node.start, node.end, piece]); };
  const move = (nodes, label) => { found.labels.push(label); nodes.forEach(({ start, end }) => found.swaps.push([start, end, ''])); };
  const visit = (node, inside) => {
    const name = node.attrs['data-part'];
    if (name === 'badge' && textIn(node).text !== 'E') return move([node], numberLabel(node, k));
    if (name === 'pill') return move([node], pillLabel(node, k));
    if (isBox(node) && !STAYS.has(name)) return keep(node, boxInPlace(node, svg, k));
    if (node.name === 'text') return keep(node, textInPlace(node, k));
    if (name === 'link13') return node.children.filter((child) => child.name === 'g').forEach((child) => visit(child, inside)); // its number stands on the cable
    const { boxes, rooms } = solids(node);
    found.boxes.push(...boxes);
    found.rooms.push(...rooms);
    const still = inside || STAYS.has(name);
    const free = still ? [] : node.children.filter((child) => child.name === 'text');
    blocks(free).forEach((lines) => move(lines, wordsLabel(lines, k)));
    return node.children.filter((child) => !free.includes(child)).forEach((child) => visit(child, still));
  };
  visit(readShapes(svg), false);
  return found;
}

/** Places to try, the nearest first. */
const SPOTS = Object.freeze([[0, 0], ...Array.from({ length: REACH / STEP }, (_, i) => AROUND.map(([x, y]) => [x * STEP * (i + 1), y * STEP * (i + 1)])).flat()]);

/** A number or pill this far from its part gets a thin line back to it, so nobody reads it on the wrong part. Words say what they are. */
const FAR = 16;
/** From the middle of the label to the place beside the part where it stood in the drawing. */
function lineBack(box, [dx, dy]) {
  if (Math.hypot(dx, dy) <= FAR) return '';
  const [x, y] = center(box);
  return part('leader', line([[x + dx, y + dy], [x, y]], INK.gray, 1.1), circle(x, y, 2.6, { fill: INK.gray, stroke: null }));
}

/** Puts the labels down one after another, each in the free spot nearest to its place. Null when one has no room. */
function putDown(labels, { boxes, rooms }, limits) {
  const taken = grid();
  boxes.forEach(taken.add);
  const put = [];
  for (const label of labels) {
    const { box } = label;
    const home = rooms.map((room) => holds(room, center(box)));
    const at = ([x, y]) => [box[0] + x, box[1] + y, box[2] + x, box[3] + y];
    const spot = SPOTS.find((next) => {
      const to = at(next);
      return to[0] >= limits[0] && to[1] >= limits[1] && to[2] <= limits[2] && to[3] <= limits[3] && taken.free(to) && rooms.every((room, i) => holds(room, center(to)) === home[i]);
    });
    if (!spot) return null;
    taken.add(at(spot));
    put.push({ label, spot, moved: Math.hypot(...spot) });
  }
  return put;
}

const ROUNDS = 8;
const moveCost = (put) => put.reduce((sum, { moved }) => sum + (moved > FAR ? moved ** 2 : 0), 0);
/** Labels that ended far from their part go first in the next round. The round with the shortest moves is kept. */
function bestPlaces(labels, found, limits) {
  const next = ({ order, best }) => {
    const put = putDown(order, found, limits);
    if (!put) return { order, best, done: true };
    const far = put.filter(({ moved }) => moved > FAR).toSorted((a, b) => b.moved - a.moved).map(({ label }) => label);
    return { order: [...far, ...order.filter((label) => !far.includes(label))], best: !best || moveCost(put) < moveCost(best) ? put : best, done: !far.length };
  };
  const { best } = Array.from({ length: ROUNDS }).reduce((state) => (state.done ? state : next(state)), { order: labels, best: null, done: false });
  if (!best) throw new RangeError('No free spot for a label on the drawing');
  return best;
}

/** svg: the drawing. k: points on paper for one unit. limits: [left, top, right, bottom] of the free part of the page. */
export function printLabels(svg, k, limits) {
  const { swaps, labels, ...found } = sort(svg, k);
  const put = bestPlaces(labels.toSorted((a, b) => a.order - b.order || b.wide - a.wide), found, limits);
  const { out, from } = swaps.toSorted((a, b) => a[0] - b[0]).reduce((done, [start, end, piece]) => ({ out: done.out + svg.slice(done.from, start) + piece, from: end }), { out: '', from: 0 });
  return [out, svg.slice(from), ...put.map(({ label, spot }) => (label.wide ? '' : lineBack(label.box, spot))), ...put.map(({ label, spot }) => label.draw(...spot))].join('');
}
