// Puts pages of PDF drawing commands into one file. Works in the browser and in Node; no library needed.
import { pdfNumber } from './svg-content.js';

const bytes = (value) => new TextEncoder().encode(value);
const literal = (value) => `(${value.replace(/[\\()]/g, '\\$&')})`;

async function packed(content) {
  const stream = new Blob([content]).stream().pipeThrough(new CompressionStream('deflate'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

const font = (name) => `<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`;
const FIXED = { catalog: 1, pages: 2, plain: 3, bold: 4, outlines: 5, info: 6 };
const FIRST = 7;

/** The bookmarks beside the pages. marks = [{title, page}], page counts from 0. */
function bookmarks(marks, first, pageObject) {
  const at = (i) => first + i;
  const list = `<< /Type /Outlines /First ${at(0)} 0 R /Last ${at(marks.length - 1)} 0 R /Count ${marks.length} >>`;
  const items = marks.map(({ title, page }, i) => [
    `<< /Title ${literal(title)} /Parent ${FIXED.outlines} 0 R /Dest [${pageObject(page)} 0 R /Fit]`, ...(i ? [`/Prev ${at(i - 1)} 0 R`] : []), ...(i < marks.length - 1 ? [`/Next ${at(i + 1)} 0 R`] : []), '>>'].join(' '));
  return { list, items };
}

/** Joins the numbered objects and adds the table that says where each one starts. */
function joinObjects(objects) {
  const parts = [bytes('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n')];
  let length = parts[0].length;
  const starts = objects.map((pieces, i) => {
    const start = length;
    for (const piece of [bytes(`${i + 1} 0 obj\n`), ...pieces.map((p) => (typeof p === 'string' ? bytes(p) : p)), bytes('\nendobj\n')]) {
      parts.push(piece);
      length += piece.length;
    }
    return start;
  });
  const table = starts.map((start) => `${String(start).padStart(10, '0')} 00000 n \n`).join('');
  parts.push(bytes(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${table}trailer\n<< /Size ${objects.length + 1} /Root ${FIXED.catalog} 0 R /Info ${FIXED.info} 0 R >>\nstartxref\n${length}\n%%EOF\n`));
  return new Blob(parts, { type: 'application/pdf' });
}

/** A place on the page that opens a web page. box = [left, bottom, right, top] in points. */
const linkObject = ({ href, box }) => `<< /Type /Annot /Subtype /Link /Rect [${box.map(pdfNumber).join(' ')}] /Border [0 0 0] /A << /S /URI /URI ${literal(href)} >> >>`;

/** pages: [{width, height, content, links}], content = the drawing commands. marks: the bookmarks. Gives a Blob. */
export async function pdfFile({ title, pages, marks }) {
  const streams = await Promise.all(pages.map(({ content }) => packed(content)));
  const pageObject = (i) => FIRST + 2 * i;
  const firstMark = FIRST + 2 * pages.length;
  const { list, items } = bookmarks(marks, firstMark, pageObject);
  const links = pages.flatMap((page, index) => page.links.map((link) => ({ index, link }))).map((entry, i) => ({ ...entry, object: firstMark + items.length + i }));
  const annots = (i) => (pages[i].links.length ? ` /Annots [${links.filter(({ index }) => index === i).map(({ object }) => `${object} 0 R`).join(' ')}]` : '');
  const sheets = pages.flatMap(({ width, height }, i) => [
    [`<< /Type /Page /Parent ${FIXED.pages} 0 R /MediaBox [0 0 ${pdfNumber(width)} ${pdfNumber(height)}] /Resources << /Font << /Plain ${FIXED.plain} 0 R /Bold ${FIXED.bold} 0 R >> >> /Contents ${pageObject(i) + 1} 0 R${annots(i)} >>`],
    [`<< /Length ${streams[i].length} /Filter /FlateDecode >>\nstream\n`, streams[i], '\nendstream'],
  ]);
  return joinObjects([
    [`<< /Type /Catalog /Pages ${FIXED.pages} 0 R /Outlines ${FIXED.outlines} 0 R /PageMode /UseOutlines >>`],
    [`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${pageObject(i)} 0 R`).join(' ')}] >>`],
    [font('Helvetica')], [font('Helvetica-Bold')], [list], [`<< /Title ${literal(title)} >>`], ...sheets, ...items.map((item) => [item]), ...links.map(({ link }) => [linkObject(link)]),
  ]);
}
