// The 3D tab. Shows one system at a time and swaps it when the plan changes.
import * as THREE from 'three';
import { bounds } from '../model/solids.js';
import { createStage } from './stage.js';
import { createParts } from './parts.js';
import { createLabels } from './labels.js';
import { createPartLabels } from './part-labels.js';
import { createPanel } from './panel.js';
import { createFlow } from './flow.js';
import { listenForPicks } from './picks.js';

const $ = (sel) => document.querySelector(sel);
const CLASHES = { flow: 'explode', explode: 'flow' }; // these two cannot be on together

const modelBox = (sys) =>
  sys.instances.flatMap((i) => i.prims).reduce((box, p) => {
    const [x, y, z] = bounds(p);
    return box.union(new THREE.Box3(new THREE.Vector3(x[0], y[0], z[0]), new THREE.Vector3(x[1], y[1], z[1])));
  }, new THREE.Box3());

export function createModelView() {
  const stage = createStage($('#view'));
  const labels = createLabels(stage, $('#labels'));
  const on = new Set();
  let shown = null; // {sys, rows, parts, tags, flow}
  let view = 'home';
  const panel = createPanel($('#panel'), () => shown?.parts.setMode({ selected: null }));

  function refresh() {
    document.querySelectorAll('[data-tool]').forEach((b) => b.setAttribute('aria-pressed', on.has(b.dataset.tool)));
    $('#flow-key').hidden = !on.has('flow');
    if (!shown) return;
    shown.parts.setMode({ flow: on.has('flow'), exploded: on.has('explode') });
    shown.flow.setVisible(on.has('flow'));
    shown.tags.refresh(on.has('labels'));
  }
  function setView(name, instant) {
    view = name;
    document.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-current', b.dataset.view === name));
    stage.goTo(name, on.has('explode') ? shown.parts.explodedBox() : stage.box, instant);
  }
  function toggle(tool) {
    const spread = on.has('explode');
    if (on.has(tool)) on.delete(tool);
    else { on.add(tool); on.delete(CLASHES[tool]); }
    refresh();
    if (spread !== on.has('explode')) setView(view);
  }
  function clear() {
    if (!shown) return;
    shown.parts.dispose();
    shown.flow.dispose();
    labels.clear();
    panel.hide();
    shown = null;
  }

  document.querySelectorAll('[data-tool]').forEach((b) => b.addEventListener('click', () => shown && toggle(b.dataset.tool)));
  document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => shown && setView(b.dataset.view)));
  stage.onTurned(() => document.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-current', false)));
  listenForPicks(stage, () => shown?.parts.meshes() ?? [], (id) => {
    const inst = shown?.sys.instances.find((i) => i.id === id);
    shown?.parts.setMode({ selected: inst?.id ?? null });
    if (inst) panel.show(shown.sys, inst, shown.rows);
    else panel.hide();
  });

  return {
    clear,
    show(sys, rows) {
      clear();
      stage.setModel(modelBox(sys));
      const parts = createParts(sys, stage);
      const flow = createFlow(sys, stage);
      shown = { sys, rows, parts, flow, tags: { refresh: () => {} } };
      shown.tags = createPartLabels(sys, stage, parts, labels);
      refresh();
      setView(view, true);
    },
  };
}
