/** Display titles drawn as SVG. Cinzel is the OFL face already bundled in assets/fonts. */

let titleSeq = 0;

function escapeXml(value) {
  return String(value).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
}

export function titleSvg(text) {
  const id = `lg${titleSeq += 1}`;
  const label = escapeXml(text);
  return `<svg class="display-title" viewBox="0 0 640 128" role="img" aria-label="${label}">
    <defs>
      <linearGradient id="${id}face" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fff8dc"/>
        <stop offset="0.42" stop-color="#f3c15a"/>
        <stop offset="0.78" stop-color="#c47a22"/>
        <stop offset="1" stop-color="#6e3b10"/>
      </linearGradient>
      <linearGradient id="${id}bevel" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity="0.9"/>
        <stop offset="0.35" stop-color="#fff" stop-opacity="0"/>
      </linearGradient>
      <filter id="${id}glow" x="-20%" y="-40%" width="140%" height="180%">
        <feDropShadow dx="0" dy="4" stdDeviation="0" flood-color="#2a1408"/>
        <feDropShadow dx="0" dy="0" stdDeviation="4" flood-color="#ffd56a" flood-opacity="0.85"/>
      </filter>
    </defs>
    <text x="320" y="96" text-anchor="middle" font-family="Goaty Display" font-size="84" font-weight="700"
      fill="url(#${id}face)" stroke="#2a1408" stroke-width="8" paint-order="stroke">${label}</text>
    <text x="320" y="96" text-anchor="middle" font-family="Goaty Display" font-size="84" font-weight="700"
      fill="url(#${id}bevel)">${label}</text>
  </svg>`;
}

export function easeOutCubic(t) {
  const x = Math.min(1, Math.max(0, Number(t) || 0));
  return 1 - (1 - x) ** 3;
}
