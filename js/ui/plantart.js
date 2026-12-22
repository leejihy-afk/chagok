// The six real plants reduced to a few flat shapes each. All stand on the same pot at y=98 in a 100×124 box.
(function (C) {
  const G = 'var(--green)', G2 = 'var(--green2)', WD = 'var(--wood)';
  const line = (d, w, c = G) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const leaf = (x, y, rot, len, w, fill) => `<path transform="translate(${x} ${y}) rotate(${rot})" fill="${fill}" d="M0 0Q${-w} ${-len / 2} 0 ${-len}Q${w} ${-len / 2} 0 0Z"/>`;
  const dot = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;

  const ART = {
    // one big split leaf
    monstera: () => line('M50 98V66', 3) + `<path fill="${G}" d="M50 80C34 74 16 58 16 38C16 20 32 12 44 17Q49 19 50 26Q51 19 56 17C68 12 84 20 84 38C84 58 66 74 50 80Z"/>` + line('M12 38H32M18 56 35 50M88 38H68M82 56 65 50', 4.5, 'var(--bg)'),
    // three zigzag stems
    fishbone: () => line('M44 98 36 88 38 78 26 70 28 60 16 53 17 43', 8, G2) + line('M56 98 64 88 62 78 74 70 72 60 84 53 83 43', 8, G2) + line('M50 98 44 87 56 76 44 65 56 54 44 43 56 32 50 22', 8),
    // swollen trunk with three round crowns
    adenium: () => line('M46 62 30 44M54 62 70 44M50 62V34', 6, WD) + `<path fill="${WD}" d="M30 98C22 76 40 72 43 56H57C60 72 78 76 70 98Z"/>` + dot(28, 40, 12, G2) + dot(72, 40, 12, G2) + dot(50, 26, 14, G) + dot(50, 26, 4.5, 'var(--blush)'),
    // three broad leaves with a pale rib
    aglaonema: () => leaf(48, 98, -42, 66, 26, G) + leaf(52, 98, 42, 66, 26, G) + leaf(50, 98, 0, 82, 32, G2) + line('M50 88V34M39 88 16 62M61 88 84 62', 2.4, 'var(--blush)'),
    // bare cane with a burst of narrow leaves
    dracaena: () => line('M50 98V52', 5, WD) + leaf(50, 54, -100, 36, 9, G2) + leaf(50, 54, 100, 36, 9, G2) + leaf(50, 54, -62, 40, 10, G) + leaf(50, 54, 62, 40, 10, G) + leaf(50, 54, -28, 42, 10, G2) + leaf(50, 54, 28, 42, 10, G2) + leaf(50, 54, 0, 44, 10, G),
    // thin forked trunk with small round leaves
    senna: () => line('M50 98V72L28 48M50 72 72 48M50 72V34', 3, WD) + [[28, 46, G], [15, 56, G2], [18, 34, G2], [50, 30, G], [37, 20, G2], [63, 20, G2], [72, 46, G], [85, 56, G2], [82, 34, G2]].map(([x, y, c]) => dot(x, y, 7.5, c)).join(''),
  };
  // state: 'done' ink pot with a check · 'due' orange pot · '' plain pot
  C.plantArt = (kind, state = '') => `<svg viewBox="0 0 100 124" aria-hidden="true">${(ART[kind] || ART.monstera)()}
    <path d="M26 97h48a24 24 0 0 1-48 0z" fill="${state === 'done' ? 'var(--text)' : state === 'due' ? 'var(--orange)' : 'var(--pot)'}"/>${state === 'done' ? '<path d="m43.5 107 4.6 4.6 8.6-9" fill="none" stroke="var(--bg)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' : ''}</svg>`;
})(window.C = window.C || {});
