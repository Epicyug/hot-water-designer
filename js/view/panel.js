// The details card for a clicked part.
import { inches } from './format.js';
import { el, link, dollars } from './dom.js';
import { ROW_OF } from '../parts/model-map.js';

const sizeText = (part) =>
  [['length', 'long'], ['width', 'wide'], ['height', 'high'], ['diameter', 'diameter']].filter(([key]) => part[key]).map(([key, word]) => `${inches(part[key])} ${word}`).join(', ');

function detailsFor(sys, inst, row) {
  const part = inst.partId ? sys.ctx.part(inst.partId) : null;
  return [
    ['Where', inst.unit ?? inst.line],
    ['Part no.', row && row.no !== '-' ? row.no : null],
    ['Size', row?.size || (part && sizeText(part))],
    ['On the list', row ? String(row.qty) : null],
    ['Each', row?.each !== undefined ? `${dollars(row.each)}${row.guess ? ' (guess)' : ''}` : null],
    ['Buy at', row && link(row.link, row.store || 'Store page')],
    ['Spec sheet', part && link(part.source_url, 'Open')],
  ].filter(([, value]) => value);
}

export function createPanel(root, onClose) {
  const hide = () => { root.hidden = true; root.replaceChildren(); };
  const close = () => { hide(); onClose(); document.querySelector('#view').focus({ preventScroll: true }); };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !root.hidden) close(); });
  return {
    hide,
    show(sys, inst, rows) {
      const part = inst.partId ? sys.ctx.part(inst.partId) : null;
      const row = rows.find((r) => r.key === ROW_OF[inst.partId]);
      const list = el('dl');
      detailsFor(sys, inst, row).forEach(([k, value]) => list.append(el('dt', { textContent: k }), el('dd', {}, value)));
      const note = ['mixing', 'expansion_20'].includes(inst.partId) ? part.note : inst.note;
      root.replaceChildren(
        el('button', { className: 'close', textContent: '×', ariaLabel: 'Close details', onclick: close }),
        el('h2', { textContent: row?.part ?? part?.part ?? inst.name }), list,
        ...(note ? [el('p', { className: 'note', textContent: note })] : []),
      );
      root.hidden = false;
      root.scrollTop = 0;
    },
  };
}
