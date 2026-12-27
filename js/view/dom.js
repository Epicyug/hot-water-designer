// Small helpers for making page elements.
export const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids.filter((k) => k !== null && k !== undefined));
  return node;
};
export const link = (url, text) => (/^https:\/\//.test(url ?? '') ? el('a', { href: url, target: '_blank', rel: 'noopener noreferrer', textContent: text }) : null);

/** content: text or a Blob. */
export function download(name, type, content) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  el('a', { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export const dollars = (n) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
