// The Diagram and Parts list tabs. Both follow the plan, and both go on paper when printed.
import { systemDiagram } from '../diagram/system-diagram.js';
import { fittingsPage } from '../diagram/fittings-page.js';
import { planShort } from '../plan/config.js';
import { listNotes } from '../parts/notes.js';
import { partsCsv } from '../parts/csv.js';
import { roundTotal } from '../parts/pricing.js';
import { el, link, download, dollars } from './dom.js';

const fileName = (plan, ending) => `hot-water-${plan.heaters}-heaters-${plan.tanks}-tanks${ending}`;

function sheet(svg, name) {
  const holder = el('figure', { className: 'sheet' });
  holder.innerHTML = svg; // built by our own code from two whole numbers
  holder.style.setProperty('--natural', `${holder.querySelector('svg').viewBox.baseVal.width}px`);
  holder.setAttribute('aria-label', name);
  return holder;
}

export function showDiagram(root, plan) {
  const pages = systemDiagram(plan);
  root.querySelector('.pages').replaceChildren(sheet(pages, 'System diagram'), sheet(fittingsPage(plan), 'Every fitting, in order'));
  root.querySelector('[data-save]').onclick = () => download(fileName(plan, '.svg'), 'image/svg+xml', pages);
}

const cell = (tag, text, className = '') => el(tag, { textContent: text, className });

function tableRow(row, priced) {
  const store = link(row.link, row.store || 'Store page') ?? 'Any store';
  return el('tr', {},
    cell('td', row.no), cell('td', row.part, 'part'), cell('td', row.size), cell('td', String(row.qty), 'num'), cell('td', row.where, 'where'), el('td', {}, store),
    ...(priced ? [cell('td', dollars(row.each), row.guess ? 'num guess' : 'num'), cell('td', dollars(row.total), 'num'), cell('td', row.other, 'other')] : []));
}

/** list = {rows, total, notes}: total and notes are null when there are no prices. */
export function showList(root, plan, { rows, total, notes }) {
  const priced = total !== null;
  const heads = ['No.', 'Part', 'Size', 'Qty', 'Where it goes', 'Buy at', ...(priced ? ['Each', 'Total', 'Other stores'] : [])];
  const pieces = rows.reduce((n, r) => n + r.qty, 0);
  root.querySelector('.pages').replaceChildren(el('article', { className: 'list' },
    el('h2', { textContent: `Parts list: ${planShort(plan)}` }),
    el('p', { className: 'sum', textContent: `${rows.length} kinds of parts, ${pieces} pieces${priced ? `. Rough total ${dollars(roundTotal(total)).replace('.00', '')}. Orange prices are guesses.` : ''}` }),
    el('div', { className: 'scroll' }, el('table', {},
      el('thead', {}, el('tr', {}, ...heads.map((h) => cell('th', h, ['Qty', 'Each', 'Total'].includes(h) ? 'num' : '')))),
      el('tbody', {}, ...rows.map((r) => tableRow(r, priced))))),
    el('h3', { textContent: 'Before you buy' }), el('ul', { className: 'notes' }, ...listNotes(plan, { priceNotes: notes }).map((t) => el('li', { textContent: t })))));
  root.querySelector('[data-save]').onclick = () => download(fileName(plan, '-parts.csv'), 'text/csv;charset=utf-8', `\uFEFF${partsCsv(rows, { prices: priced })}`);
}
