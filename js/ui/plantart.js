// The six real plants, drawn flat. Every drawing stands on the same pot at y=98 in a 100×124 box.
(function (C) {
  const G = 'var(--green)', G2 = 'var(--green2)', WD = 'var(--wood)', r1 = n => Math.round(n * 10) / 10;
  const at = (x, y, rot, s, body) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${body}</g>`;

  // heart-shaped leaf, slits cut in from the edge
  const mLeaf = fill => `<path fill="${fill}" d="M0 25C-11 20-25 9-25-8C-25-20-15-25-7-23C-3-22-1-19 0-15C1-19 3-22 7-23C15-25 25-20 25-8C25 9 11 20 0 25Z"/>
    <path fill="none" stroke="var(--bg)" stroke-width="3" stroke-linecap="round" d="M-28-7-12-8M-27 5-11 1M-19 17-8 9M28-7 12-8M27 5 11 1M19 17 8 9"/><path stroke="var(--bg)" stroke-width="1.2" d="M0-14V19"/>`;
  const monstera = () => `<path fill="none" stroke="${G}" stroke-width="2.4" stroke-linecap="round" d="M50 98C48 70 40 40 31 20M50 98C54 76 64 56 70 36M50 98C46 88 36 76 25 66M51 98C56 90 66 82 74 76"/>`
    + at(29, 32, 14, .98, mLeaf(G)) + at(73, 44, -16, .86, mLeaf(G2)) + at(22, 74, 24, .56, mLeaf(G2)) + at(78, 82, -28, .54, mLeaf(G));

  // flat fishbone stems: rounded teeth alternate left and right of a thin midrib, arching outwards
  function bone(x, a, bend, n, fill) {
    const R = [], L = [], step = 6.1; let y = 100; const mid = [];
    for (let i = 0; i <= n; i++) {
      const rad = a * Math.PI / 180, nx = Math.cos(rad), ny = Math.sin(rad), taper = i > n - 2 ? .7 : 1;
      R.push([x + nx * (i % 2 ? 11 : 1) * taper, y + ny * (i % 2 ? 11 : 1) * taper]); L.unshift([x - nx * (i % 2 ? 1 : 11) * taper, y - ny * (i % 2 ? 1 : 11) * taper]);
      mid.push(r1(x) + ' ' + r1(y)); x += Math.sin(rad) * step; y -= Math.cos(rad) * step; a += bend;
    }
    const pts = R.concat([[x, y]], L), m = (p, q) => r1((p[0] + q[0]) / 2) + ' ' + r1((p[1] + q[1]) / 2);
    return `<path fill="${fill}" stroke="${fill}" stroke-width="1.6" stroke-linejoin="round" d="M${m(pts[pts.length - 1], pts[0])}${pts.map((p, k) => `Q${r1(p[0])} ${r1(p[1])} ${m(p, pts[(k + 1) % pts.length])}`).join('')}Z"/><path fill="none" stroke="var(--bg)" stroke-width="1" opacity=".7" d="M${mid.join('L')}"/>`;
  }
  const fishbone = () => bone(45, -24, -4.4, 12, G2) + bone(55, 24, 4.4, 12, G2) + bone(53, 9, 1.6, 12, G) + bone(47, -8, -1.2, 15, G);

  // swollen trunk, short arms, leaf rosettes, a flower
  const fan = (x, y, n, len, spread, fill) => Array.from({ length: n }, (_, i) => at(x, y, -spread + spread * 2 * i / (n - 1), 1, `<ellipse cx="0" cy="${-len / 2 - 1}" rx="4.1" ry="${len / 2}" fill="${i % 2 ? G2 : fill}"/>`)).join('');
  const flower = (x, y) => [0, 72, 144, 216, 288].map(a => at(x, y, a, 1, '<circle cy="-4.6" r="3.9" fill="var(--blush)"/>')).join('') + `<circle cx="${x}" cy="${y}" r="2.3" fill="var(--yellow)"/>`;
  const adenium = () => `<path fill="${WD}" d="M31 98C22 82 34 74 40 64C43 58 38 50 30 41L34 37C42 44 47 50 49 54C50 46 50 38 49 28L55 28C56 40 56 48 57 54C60 50 65 45 70 40L74 44C67 52 61 58 62 65C66 75 78 82 69 98Z"/>`
    + fan(31, 40, 5, 19, 88, G) + fan(52, 30, 5, 21, 84, G) + fan(73, 43, 5, 18, 88, G) + flower(52, 27) + flower(75, 40);

  // broad leaves with pale speckles
  const aLeaf = (fill) => `<path fill="${fill}" d="M0 0C-15-15-16-42 0-62C16-42 15-15 0 0Z"/><path stroke="var(--blush)" stroke-width="1.6" stroke-linecap="round" d="M0-7V-52"/>
    <g fill="var(--blush)"><ellipse cx="-5.6" cy="-24" rx="2.6" ry="4.2"/><ellipse cx="5.4" cy="-31" rx="2.4" ry="4.6"/><ellipse cx="-4.6" cy="-40" rx="2" ry="3.6"/><circle cx="5.2" cy="-17" r="1.9"/><circle cx="4" cy="-45" r="1.6"/><circle cx="-7.6" cy="-33" r="1.3"/></g>`;
  const aglaonema = () => at(50, 98, -72, .74, aLeaf(G2)) + at(50, 98, 72, .74, aLeaf(G2)) + at(50, 98, -40, 1.08, aLeaf(G)) + at(50, 98, 40, 1.08, aLeaf(G)) + at(50, 98, -2, 1.32, aLeaf(G2));

  // bare canes with a burst of long narrow leaves
  function tuft(x, y, len) {
    return [-112, -84, -58, -34, -11, 11, 34, 58, 84, 112].map((d, i) => {
      const a = d * Math.PI / 180, tx = Math.sin(a) * len, ty = -Math.cos(a) * len * .92 + Math.abs(Math.sin(a)) * len * .34, cx = Math.sin(a) * len * .52, cy = -Math.cos(a) * len * .62 - len * .16, w = 2.6;
      return `<path fill="${i % 2 ? G : G2}" d="M${r1(x - w)} ${y}Q${r1(x + cx - w)} ${r1(y + cy - w)} ${r1(x + tx)} ${r1(y + ty)}Q${r1(x + cx + w)} ${r1(y + cy + w)} ${r1(x + w)} ${y}Z"/>`;
    }).join('');
  }
  const dracaena = () => `<path fill="none" stroke="${WD}" stroke-width="5" d="M46 98V44M60 98V72"/><path stroke="var(--bg)" stroke-width="1" d="M43 88h6M43 78h6M43 68h6M43 58h6M57 90h6M57 82h6"/>` + tuft(60, 73, 27) + tuft(46, 45, 40);

  // thin crooked trunk, twigs lined with small round leaflets
  function twig(x0, y0, x1, y1, n, fill) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
    let s = `<path stroke="${WD}" stroke-width="1.4" stroke-linecap="round" d="M${x0} ${y0}L${x1} ${y1}"/>`;
    for (let i = 0; i < n; i++) { const t = .3 + .7 * i / (n - 1), x = x0 + dx * t, y = y0 + dy * t; [4, -4].forEach(o => { s += `<circle cx="${r1(x + nx * o)}" cy="${r1(y + ny * o)}" r="3.1" fill="${fill}"/>`; }); }
    return s + `<circle cx="${r1(x1 + dx / L * 4.4)}" cy="${r1(y1 + dy / L * 4.4)}" r="3.1" fill="${fill}"/>`;
  }
  const senna = () => `<path fill="none" stroke="${WD}" stroke-linecap="round" stroke-linejoin="round" stroke-width="5.4" d="M50 98C52 88 44 82 47 72"/><path fill="none" stroke="${WD}" stroke-linecap="round" stroke-width="3" d="M47 73C46 62 34 60 28 50M47 73C50 60 60 60 66 48M48 68C48 56 46 48 48 36"/>`
    + twig(28, 50, 8, 44, 4, G) + twig(28, 50, 22, 24, 5, G2) + twig(48, 38, 38, 10, 5, G) + twig(48, 38, 62, 14, 5, G2) + twig(66, 48, 80, 26, 4, G) + twig(66, 48, 92, 50, 5, G2) + twig(38, 62, 16, 68, 4, G2) + twig(58, 60, 80, 70, 4, G);

  const ART = { monstera, fishbone, adenium, aglaonema, dracaena, senna };
  // state: 'done' ink pot with a check · 'due' orange pot · '' plain pot
  C.plantArt = (kind, state = '') => `<svg viewBox="0 0 100 124" aria-hidden="true">${(ART[kind] || monstera)()}
    <path d="M26 97h48a24 24 0 0 1-48 0z" fill="${state === 'done' ? 'var(--text)' : state === 'due' ? 'var(--orange)' : 'var(--pot)'}"/>${state === 'done' ? '<path d="m43.5 107 4.6 4.6 8.6-9" fill="none" stroke="var(--bg)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' : ''}</svg>`;
})(window.C = window.C || {});
