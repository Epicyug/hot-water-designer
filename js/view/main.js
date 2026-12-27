// Starts the program: reads the data files, listens to the chooser and keeps the three tabs in step.
import { isCombo, limitsFor, makePlan, planShort } from '../plan/config.js';
import { buildSystem } from '../model/system.js';
import { partsList } from '../parts/quantities.js';
import { checkParts, checkPrices } from '../parts/check.js';
import { withPrices } from '../parts/pricing.js';
import { allSizesPdf, oneSizePdf } from '../pdf/all-sizes.js';
import { ALL_SIZES_NAME, fileName } from '../pdf/file-name.js';
import { createModelView } from './model-view.js';
import { savesPdf, showDiagram, showList } from './sheets.js';

const $ = (sel) => document.querySelector(sel);
const WAIT_MS = 180; // several quick clicks on + become one rebuild
const TABS = ['model', 'diagram', 'list'];

async function readJson(name) {
  const res = await fetch(name, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`Could not read ${name} (${res.status}).`);
  try {
    return await res.json();
  } catch (cause) {
    throw new Error(`${name} has a typing mistake, such as a missing comma.\n${cause.message}`, { cause });
  }
}

/** The copy made for the web has prices turned off and does not include the price file. */
async function readPrices() {
  if ($('meta[name="prices"]')?.content !== 'on') return null;
  return checkPrices(await readJson('data/prices.json'));
}

const fromAddress = () => {
  const q = new URLSearchParams(location.search);
  return { plan: makePlan({ heaters: q.get('heaters'), tanks: q.get('tanks'), layout: q.get('layout') }), tab: TABS.includes(q.get('tab')) ? q.get('tab') : 'model' };
};
const toAddress = (plan, tab) => history.replaceState(null, '', `?heaters=${plan.heaters}&tanks=${plan.tanks}${isCombo(plan) ? '&layout=combo' : ''}${tab === 'model' ? '' : `&tab=${tab}`}`);

function showMessage(text, isError = false) {
  const box = $('#message');
  box.hidden = !text;
  box.classList.toggle('error', isError);
  box.textContent = text;
}

const pumpText = ({ pumps, layout }) => (layout === 'combo' ? 'Every heater has its own tank and pump' : pumps === 1 ? '1 pump' : `${pumps} pumps, one for every 2 heaters`);

function start({ dimensions, layout, partsData, prices }) {
  let { plan, tab } = fromAddress();
  let view = null;
  let timer = 0;
  let lastShared = null; // comes back when the person returns from Individual Combo

  function drawChooser() {
    Object.entries(limitsFor(plan)).forEach(([key, { min, max }]) => {
      const group = $(`[data-count="${key}"]`);
      group.querySelector('output').textContent = plan[key];
      group.querySelector('[data-step="-1"]').disabled = plan[key] <= min;
      group.querySelector('[data-step="1"]').disabled = plan[key] >= max;
    });
    document.querySelectorAll('[data-layout]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.layout === plan.layout));
    $('#pumps').textContent = pumpText(plan);
    document.title = `Hot water system: ${planShort(plan)}`;
  }
  function openTab(name) {
    tab = name;
    TABS.forEach((t) => {
      $(`#${t}`).hidden = t !== name;
      const button = $(`[data-tab="${t}"]`);
      button.setAttribute('aria-selected', t === name);
      button.tabIndex = t === name ? 0 : -1;
    });
    toAddress(plan, tab);
  }
  /** The diagram and the list must keep working on a computer that cannot draw 3D. */
  function show3D(rows) {
    const note = $('#no-3d');
    try {
      view ??= createModelView();
      view.show(buildSystem(dimensions, layout, plan), rows);
      note.hidden = true;
    } catch (error) {
      console.error(error);
      view?.clear();
      note.textContent = `The 3D model cannot be shown here. The Diagram and Parts list still work.\n${error.message}`;
      note.hidden = false;
    }
  }
  function build() {
    try {
      const plain = partsList(plan, partsData);
      const list = prices ? { ...withPrices(plain, prices), notes: prices.notes } : { rows: plain, total: null, notes: null };
      showDiagram($('#diagram'), plan, plain);
      showList($('#list'), plan, list);
      showMessage('');
      show3D(list.rows);
    } catch (error) {
      console.error(error);
      showMessage(`The diagram and list could not be made.\n${error.message}`, true);
    }
  }
  function change(next) {
    plan = makePlan(next);
    drawChooser();
    toAddress(plan, tab);
    showMessage('Building your system…');
    clearTimeout(timer);
    timer = setTimeout(build, WAIT_MS);
  }

  document.querySelectorAll('[data-count] [data-step]').forEach((b) => b.addEventListener('click', () => {
    const key = b.closest('[data-count]').dataset.count;
    const n = plan[key] + Number(b.dataset.step);
    change(isCombo(plan) ? { ...plan, heaters: n, tanks: n } : { ...plan, [key]: n }); // a combo has as many tanks as heaters
    if (b.disabled) b.parentElement.querySelector('[data-step]:enabled').focus(); // at the limit, keep the keyboard in this counter
  }));
  document.querySelectorAll('[data-layout]').forEach((b) => b.addEventListener('click', () => {
    const { layout } = b.dataset;
    if (layout === plan.layout) return;
    if (!isCombo(plan)) lastShared = plan;
    change(layout === 'shared' && lastShared ? lastShared : { ...plan, layout });
  }));
  document.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => openTab(b.dataset.tab)));
  $('#tabs').addEventListener('keydown', (e) => {
    const move = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!move) return;
    openTab(TABS[(TABS.indexOf(tab) + move + TABS.length) % TABS.length]);
    $(`[data-tab="${tab}"]`).focus();
  });
  document.querySelectorAll('[data-print]').forEach((b) => b.addEventListener('click', () => window.print()));
  $('[data-zoom]').addEventListener('click', (e) => {
    e.currentTarget.textContent = $('#diagram').classList.toggle('large') ? 'Fit width' : 'Zoom in';
  });
  const pdfProblem = (text) => showMessage(text, Boolean(text));
  savesPdf($('[data-save-one]'), () => {
    const chosen = plan; // the size at the click, even if the person changes it while the PDF is made
    return { name: fileName(chosen, '.pdf'), make: () => oneSizePdf(chosen, partsData, prices) };
  }, pdfProblem);
  savesPdf($('[data-save-all]'), () => ({ name: ALL_SIZES_NAME, make: () => allSizesPdf(partsData, prices) }), pdfProblem);
  drawChooser();
  openTab(tab);
  build();
}

async function run() {
  try {
    const [dimensions, layout, partsData, prices] = await Promise.all([readJson('dimensions.json'), readJson('layout.json'), readJson('data/parts.json').then(checkParts), readPrices()]);
    start({ dimensions, layout, partsData, prices });
  } catch (error) {
    console.error(error);
    showMessage(`The program could not start.\n${error.message}`, true);
  }
}
run();
