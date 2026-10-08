/**
 * Coverage Reporter — zero-dependency SVG charts for the stage-05 report.
 *
 * Every chart is drawn on its own white card, so its colours read the same on a light or a dark
 * Markdown theme (GitHub, VS Code preview). Pure functions: data in, SVG text out.
 */
'use strict';

const FONT = "-apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";
const INK = '#1f2328';
const MUTED = '#57606a';
const TRACK = '#eaeef2';
const BORDER = '#d0d7de';

const RESULT_COLORS = {
  VERIFIED: '#1a7f37',
  WEAK: '#d4a72c',
  FAILED: '#cf222e',
  SKIPPED: '#8c959f',
  NOT_RUN: '#6e7781',
};

const AC_COLORS = {
  VERIFIED: '#1a7f37',
  PARTIAL: '#d4a72c',
  FAILED: '#cf222e',
  NOT_VERIFIED: '#8c959f',
};

function esc(s) {
  return String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function card(width, height, title, body, subtitle) {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">`,
    `<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="12" fill="#ffffff" stroke="${BORDER}"/>`,
    `<text x="20" y="30" font-family="${FONT}" font-size="15" font-weight="600" fill="${INK}">${esc(title)}</text>`,
    subtitle ? `<text x="20" y="49" font-family="${FONT}" font-size="12" fill="${MUTED}">${esc(subtitle)}</text>` : '',
    body,
    '</svg>',
  ].join('\n');
}

/** Ring gauge: one percentage, one colour. */
function gauge({ title, value, color, label, caption, subtitle }) {
  const W = 340;
  const H = 262;
  const cx = W / 2;
  const cy = 128;
  const r = 60;
  const C = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, Number(value) || 0));
  const body = [
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${TRACK}" stroke-width="18"/>`,
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="18" stroke-linecap="round" stroke-dasharray="${((C * v) / 100).toFixed(2)} ${C.toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"/>`,
    `<text x="${cx}" y="${cy + 11}" text-anchor="middle" font-family="${FONT}" font-size="30" font-weight="700" fill="${color}">${esc(`${v}%`)}</text>`,
    `<text x="${cx}" y="${cy + r + 34}" text-anchor="middle" font-family="${FONT}" font-size="13" fill="${MUTED}">${esc(label || '')}</text>`,
    caption ? `<text x="${cx}" y="${H - 16}" text-anchor="middle" font-family="${FONT}" font-size="13" font-weight="600" fill="${INK}">${esc(caption)}</text>` : '',
  ].join('\n');
  return card(W, H, title, body, subtitle);
}

/** Donut of counts with a legend on the right. */
function donut({ title, segments, centerValue, centerLabel, subtitle }) {
  const W = 420;
  const H = 240;
  const cx = 110;
  const cy = 136;
  const r = 62;
  const C = 2 * Math.PI * r;
  const total = segments.reduce((s, x) => s + x.value, 0);
  const parts = [`<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${TRACK}" stroke-width="22"/>`];
  let offset = 0;
  for (const seg of segments.filter((x) => x.value > 0)) {
    const len = total ? (C * seg.value) / total : 0;
    parts.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${seg.color}" stroke-width="22" stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"/>`);
    offset += len;
  }
  parts.push(`<text x="${cx}" y="${cy + 7}" text-anchor="middle" font-family="${FONT}" font-size="24" font-weight="700" fill="${INK}">${esc(centerValue)}</text>`);
  parts.push(`<text x="${cx}" y="${cy + 26}" text-anchor="middle" font-family="${FONT}" font-size="11" fill="${MUTED}">${esc(centerLabel || '')}</text>`);
  segments.forEach((seg, i) => {
    const y = 84 + i * 26;
    parts.push(`<rect x="214" y="${y - 11}" width="14" height="14" rx="3" fill="${seg.color}"/>`);
    parts.push(`<text x="236" y="${y}" font-family="${FONT}" font-size="13" fill="${INK}">${esc(seg.label)}</text>`);
    parts.push(`<text x="${W - 20}" y="${y}" text-anchor="end" font-family="${FONT}" font-size="13" font-weight="600" fill="${INK}">${esc(seg.value)}</text>`);
  });
  return card(W, H, title, parts.join('\n'), subtitle);
}

/** Horizontal 0-100 bars, one per row, with an optional threshold line. */
function bars({ title, rows, threshold, subtitle }) {
  const W = 760;
  const labelW = 230;
  const barX = labelW + 20;
  const barW = 280;
  const rowH = 36;
  const top = subtitle ? 70 : 56;
  const H = top + rows.length * rowH + (threshold !== undefined ? 34 : 14);
  const parts = [];
  rows.forEach((row, i) => {
    const y = top + i * rowH;
    const v = row.value === null || row.value === undefined ? null : Math.max(0, Math.min(100, row.value));
    parts.push(`<text x="20" y="${y + 17}" font-family="${FONT}" font-size="13" fill="${INK}">${esc(row.label)}</text>`);
    parts.push(`<rect x="${barX}" y="${y + 4}" width="${barW}" height="18" rx="9" fill="${TRACK}"/>`);
    if (v !== null && v > 0) parts.push(`<rect x="${barX}" y="${y + 4}" width="${Math.max(10, (barW * v) / 100).toFixed(1)}" height="18" rx="9" fill="${row.color}"/>`);
    parts.push(`<text x="${barX + barW + 12}" y="${y + 17}" font-family="${FONT}" font-size="13" font-weight="600" fill="${v === null ? MUTED : row.color}">${esc(v === null ? 'n/a' : `${row.value}%`)}</text>`);
    if (row.right) parts.push(`<text x="${W - 20}" y="${y + 17}" text-anchor="end" font-family="${FONT}" font-size="12" fill="${MUTED}">${esc(row.right)}</text>`);
  });
  if (threshold !== undefined) {
    const x = barX + (barW * threshold) / 100;
    const yEnd = top + rows.length * rowH;
    parts.push(`<line x1="${x}" y1="${top - 4}" x2="${x}" y2="${yEnd}" stroke="${INK}" stroke-width="1.5" stroke-dasharray="4 3"/>`);
    parts.push(`<text x="${x}" y="${yEnd + 18}" text-anchor="middle" font-family="${FONT}" font-size="11" fill="${INK}">${esc(`${threshold}% threshold`)}</text>`);
  }
  return card(W, H, title, parts.join('\n'), subtitle);
}

/** Stacked horizontal bars of counts (e.g. test results per category). */
function stacked({ title, rows, legend, subtitle }) {
  const W = 760;
  const labelW = 210;
  const barX = labelW + 20;
  const barW = 420;
  const rowH = 34;
  const top = subtitle ? 70 : 56;
  const H = top + rows.length * rowH + 44;
  const max = Math.max(1, ...rows.map((r) => r.parts.reduce((s, p) => s + p.value, 0)));
  const parts = [];
  rows.forEach((row, i) => {
    const y = top + i * rowH;
    const total = row.parts.reduce((s, p) => s + p.value, 0);
    parts.push(`<text x="20" y="${y + 16}" font-family="${FONT}" font-size="13" fill="${INK}">${esc(row.label)}</text>`);
    parts.push(`<rect x="${barX}" y="${y + 3}" width="${barW}" height="18" rx="4" fill="${TRACK}"/>`);
    let x = barX;
    for (const p of row.parts) {
      if (!p.value) continue;
      const w = (barW * p.value) / max;
      parts.push(`<rect x="${x.toFixed(1)}" y="${y + 3}" width="${w.toFixed(1)}" height="18" fill="${p.color}"/>`);
      if (w >= 18) parts.push(`<text x="${(x + w / 2).toFixed(1)}" y="${y + 16}" text-anchor="middle" font-family="${FONT}" font-size="11" font-weight="600" fill="#ffffff">${esc(p.value)}</text>`);
      x += w;
    }
    parts.push(`<text x="${W - 20}" y="${y + 16}" text-anchor="end" font-family="${FONT}" font-size="12" fill="${MUTED}">${esc(`${total} test${total === 1 ? '' : 's'}`)}</text>`);
  });
  let lx = 20;
  const ly = top + rows.length * rowH + 22;
  for (const l of legend) {
    parts.push(`<rect x="${lx}" y="${ly - 10}" width="12" height="12" rx="2" fill="${l.color}"/>`);
    parts.push(`<text x="${lx + 18}" y="${ly}" font-family="${FONT}" font-size="12" fill="${INK}">${esc(l.label)}</text>`);
    lx += 30 + l.label.length * 7;
  }
  return card(W, H, title, parts.join('\n'), subtitle);
}

/** Old vs new value per metric; each pair is scaled to its own maximum. */
function compare({ title, rows, subtitle }) {
  const W = 760;
  const barX = 20;
  const barW = 520;
  const rowH = 66;
  const top = subtitle ? 70 : 56;
  const H = top + rows.length * rowH + 30;
  const verdictColor = { improved: '#1a7f37', regressed: '#cf222e', unchanged: '#0969da', 'within budget': '#0969da', 'new only': '#0969da' };
  const parts = [];
  rows.forEach((row, i) => {
    const y = top + i * rowH;
    const max = Math.max(row.old || 0, row.new || 0) || 1;
    const fmt = (v) => (v === null || v === undefined ? '—' : `${Number(v).toLocaleString('en-US', { maximumFractionDigits: 1 })} ${row.unit || ''}`.trim());
    const verdict = `${row.verdict}${row.changePct !== null && row.changePct !== undefined ? ` (${row.changePct > 0 ? '+' : ''}${row.changePct}%)` : ''}`;
    parts.push(`<text x="20" y="${y + 14}" font-family="${FONT}" font-size="13" font-weight="600" fill="${INK}">${esc(row.label)}</text>`);
    parts.push(`<text x="${W - 20}" y="${y + 14}" text-anchor="end" font-family="${FONT}" font-size="12" font-weight="600" fill="${verdictColor[row.verdict] || MUTED}">${esc(verdict)}</text>`);
    parts.push(`<rect x="${barX}" y="${y + 22}" width="${row.old === null ? 0 : Math.max(3, (barW * row.old) / max).toFixed(1)}" height="13" rx="3" fill="#8c959f"/>`);
    parts.push(`<text x="${barX + barW + 12}" y="${y + 33}" font-family="${FONT}" font-size="12" fill="${MUTED}">${esc(`old: ${fmt(row.old)}`)}</text>`);
    parts.push(`<rect x="${barX}" y="${y + 39}" width="${Math.max(3, (barW * (row.new || 0)) / max).toFixed(1)}" height="13" rx="3" fill="${verdictColor[row.verdict] || '#0969da'}"/>`);
    parts.push(`<text x="${barX + barW + 12}" y="${y + 50}" font-family="${FONT}" font-size="12" font-weight="600" fill="${INK}">${esc(`new: ${fmt(row.new)}`)}</text>`);
  });
  const ly = top + rows.length * rowH + 20;
  parts.push(`<rect x="20" y="${ly - 10}" width="12" height="12" rx="2" fill="#8c959f"/><text x="38" y="${ly}" font-family="${FONT}" font-size="12" fill="${INK}">old code</text>`);
  parts.push(`<rect x="110" y="${ly - 10}" width="12" height="12" rx="2" fill="#1a7f37"/><text x="128" y="${ly}" font-family="${FONT}" font-size="12" fill="${INK}">new code — improved</text>`);
  parts.push(`<rect x="270" y="${ly - 10}" width="12" height="12" rx="2" fill="#0969da"/><text x="288" y="${ly}" font-family="${FONT}" font-size="12" fill="${INK}">unchanged / within budget</text>`);
  parts.push(`<rect x="460" y="${ly - 10}" width="12" height="12" rx="2" fill="#cf222e"/><text x="478" y="${ly}" font-family="${FONT}" font-size="12" fill="${INK}">regressed</text>`);
  return card(W, H, title, parts.join('\n'), subtitle);
}

module.exports = { gauge, donut, bars, stacked, compare, RESULT_COLORS, AC_COLORS };
