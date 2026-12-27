// Breaks words into lines that fit a cell. A piece is {text, bold, fill, href}; `whole` keeps its words together.
import { textWidth } from '../../pdf/font-widths.js';

export const widthOf = ({ text, bold }, size) => textWidth(text, size, Boolean(bold));

const wordsOf = (piece) => (piece.whole ? [piece] : piece.text.split(/\s+/).filter(Boolean).map((text) => ({ ...piece, text })));
const joins = (a, b) => a && a.from === b.from;

/** pieces -> lines. A line is a list of pieces with x, counted from the left side of the cell. */
export function wrap(pieces, width, size) {
  const space = textWidth(' ', size, false);
  const words = pieces.flatMap((piece, from) => wordsOf(piece).map((word) => ({ ...word, from })));
  return words.reduce((lines, word) => {
    const line = lines.at(-1);
    const last = line?.at(-1);
    const end = last ? last.x + widthOf(last, size) + space : 0;
    if (!last || end + widthOf(word, size) > width) return [...lines, [{ ...word, x: 0 }]];
    // Words of the same piece become one text again. Bold spaces are as wide as plain ones.
    const next = joins(last, word) ? [...line.slice(0, -1), { ...last, text: `${last.text} ${word.text}` }] : [...line, { ...word, x: end }];
    return [...lines.slice(0, -1), next];
  }, []);
}
