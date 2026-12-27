// Reads our own SVG text back into a small tree, with the place of everything on the page.

const TOKEN = /<(\/?)([a-z]+)((?:\s[^>]*?)?)(\/?)>|[^<]+/g;
const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };
const plain = (value) => value.replace(/&(amp|lt|gt|quot|#39);/g, (code) => ENTITIES[code]);
const SAME = Object.freeze([1, 0, 0, 1, 0, 0]);
const times = ([a, b, c, d, e, f], [g, h, i, j, k, l]) => [a * g + c * h, b * g + d * h, a * i + c * j, b * i + d * j, a * k + c * l + e, b * k + d * l + f];
const STEP = {
  translate: ([x, y = 0]) => [1, 0, 0, 1, x, y], scale: ([k]) => [k, 0, 0, k, 0, 0],
  rotate: ([turn]) => { const t = (turn * Math.PI) / 180; return [Math.cos(t), Math.sin(t), -Math.sin(t), Math.cos(t), 0, 0]; },
};
const matrix = (value = '') => [...value.matchAll(/(\w+)\(([^)]*)\)/g)].reduce((all, [, name, list]) => times(all, STEP[name](list.trim().split(/[\s,]+/).map(Number))), SAME);

/** Nodes know their place in the text (start, end), so a piece can be taken out or replaced. */
export function readShapes(svg) {
  const root = { name: 'root', attrs: {}, at: SAME, children: [], text: '', start: 0, end: svg.length };
  const open = [root];
  for (const token of svg.matchAll(TOKEN)) {
    const [all, closing, name, list, single] = token;
    const end = token.index + all.length;
    if (name === undefined) open.at(-1).text += plain(all);
    else if (closing) open.pop().end = end;
    else {
      const attrs = Object.fromEntries([...list.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, key, value]) => [key, value]));
      const node = { name, attrs, at: times(open.at(-1).at, matrix(attrs.transform)), children: [], text: '', start: token.index, end };
      open.at(-1).children.push(node);
      if (!single) open.push(node);
    }
  }
  return root;
}

export const scaleOf = ({ at: [a, b] }) => Math.hypot(a, b);
export const place = ({ at: [a, b, c, d, e, f] }, x, y) => [a * x + c * y + e, b * x + d * y + f];
export const boxAround = (points, edge = 0) => {
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
  return [Math.min(...xs) - edge, Math.min(...ys) - edge, Math.max(...xs) + edge, Math.max(...ys) + edge];
};

const BIG = 60;
const pairs = (list) => Array.from({ length: Math.floor(list.length / 2) }, (_, i) => [list[2 * i], list[2 * i + 1]]);
const numbers = (value) => (value.match(/-?[\d.]+/g) ?? []).map(Number);
const READ = {
  circle: ({ cx, cy, r }) => [[+cx - r, +cy - r], [+cx + +r, +cy + +r]], polygon: ({ points }) => pairs(numbers(points)), path: ({ d }) => pairs(numbers(d)),
  rect: ({ x, y, width, height }) => [[+x, +y], [+x + +width, +y], [+x + +width, +y + +height], [+x, +y + +height]],
};
const legs = (points, edge) => points.slice(1).map((p, i) => boxAround([points[i], p], edge));

/** Boxes that no label may touch. Of a tank or a heater only the edge counts, because labels stand on it. */
export function solids(node) {
  if (!READ[node.name] || node.attrs['data-part'] === 'halo') return { boxes: [], rooms: [] };
  const points = READ[node.name](node.attrs).map(([x, y]) => place(node, x, y));
  const edge = node.attrs.stroke && node.attrs.stroke !== 'none' ? (Number(node.attrs['stroke-width'] ?? 0) * scaleOf(node)) / 2 : 0;
  const whole = boxAround(points, edge);
  if (node.name === 'path' && node.attrs.fill === 'none') return { boxes: legs(points, edge), rooms: [] };
  const big = node.name === 'rect' && whole[2] - whole[0] > BIG && whole[3] - whole[1] > BIG;
  return big ? { boxes: legs([...points, points[0]], edge), rooms: [whole] } : { boxes: [whole], rooms: [] };
}
