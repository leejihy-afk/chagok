// UI kit: icons, mood characters, tiny charts, formatting, sheet/toast.
(function (C) {
  const ICONS = {
    home: '<path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19z"/>',
    mind: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    body: '<circle cx="12" cy="5" r="2"/><path d="M5 9.5c2.5.8 4.5 1 7 1s4.5-.2 7-1M12 10.5V14m0 0-3 6.5M12 14l3 6.5"/>',
    money: '<rect x="3.5" y="6" width="17" height="13" rx="3"/><path d="M3.5 10h17M15 15h2.5"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".7"/>',
    check: '<path d="m6 12.5 4 4 8-9"/>',
    scale: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9 9.5a4 4 0 0 1 6 0M12 9.5l1-1.5"/>',
    bowl: '<path d="M4 11h16a8 8 0 0 1-16 0zM9 7c0-1 1-1.5 1-2.5M13 7c0-1 1-1.5 1-2.5"/>',
    book: '<path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5v13"/>',
    pen: '<path d="M15 5l4 4L9 19H5v-4zM13 7l4 4"/>',
    brief: '<rect x="3.5" y="7" width="17" height="12" rx="2.5"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3.5 12.5h17"/>',
    yoga: '<circle cx="12" cy="5" r="2"/><path d="M12 8v5m0 0-5 3h10l-5-3M7 10l5-1 5 1"/>',
    gift: '<rect x="4" y="9" width="16" height="11" rx="2"/><path d="M3.5 9h17M12 9v11M12 9S10.5 4.5 8 5.5 9 9 12 9zm0 0s1.5-4.5 4-3.5S15 9 12 9z"/>',
    coin: '<ellipse cx="12" cy="7" rx="7" ry="3"/><path d="M5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/>',
    lang: '<path d="M4 6h16v10H9l-4 3.5V16H4z"/><path d="m9.5 13.5 2.5-6 2.5 6M10.5 11.5h3"/>',
    car: '<path d="M5 16v2.5M19 16v2.5M4 16h16v-3.5L18 8H6l-2 4.5z"/><circle cx="8" cy="13" r=".8"/><circle cx="16" cy="13" r=".8"/>',
    cal: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/>',
    gear: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    back: '<path d="m14.5 5-7 7 7 7"/>',
    right: '<path d="m9.5 5 7 7-7 7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    cup: '<path d="M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h1.5a2.5 2.5 0 0 1 0 5H16"/>',
    bag: '<path d="M5 8h14l-1 12H6zM9 8V6.5a3 3 0 0 1 6 0V8"/>',
    cart: '<path d="M4 5h2l2 10h10l2-7H7"/><circle cx="9" cy="19" r="1"/><circle cx="17" cy="19" r="1"/>',
    bus: '<rect x="5" y="4" width="14" height="13" rx="3"/><path d="M5 11h14M8 20v-3M16 20v-3"/>',
    home2: '<path d="M5 10v9h14v-9M3 11l9-7 9 7"/>',
    dots: '<circle cx="6" cy="12" r=".8"/><circle cx="12" cy="12" r=".8"/><circle cx="18" cy="12" r=".8"/>',
    leaf: '<path d="M5 19C5 10 10 5 19 5c0 9-5 14-14 14zM5 19l7-7"/>',
    spark: '<path d="M12 4l1.8 5.2L19 11l-5.2 1.8L12 18l-1.8-5.2L5 11l5.2-1.8z"/>',
    trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13"/>',
    download: '<path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14"/>',
    upload: '<path d="M12 15V4m0 0L8 8m4-4 4 4M5 19h14"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/>',
    camera: '<rect x="3.5" y="7" width="17" height="12" rx="3"/><circle cx="12" cy="13" r="3.2"/><path d="M9 7l1.5-2.5h3L15 7"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    moon: '<path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z"/>',
    repeat: '<path d="M17 3l3 3-3 3M4 11V9.5A3.5 3.5 0 0 1 7.5 6H20M7 21l-3-3 3-3M20 13v1.5a3.5 3.5 0 0 1-3.5 3.5H4"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    stop: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12h7"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
    meh: '<circle cx="12" cy="12" r="8.5"/><path d="M9 15h6M9.2 10h.01M14.8 10h.01"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    del: '<path d="M9 6h11v12H9l-5-6zM12 9.5l5 5M17 9.5l-5 5"/>',
    wave: '<path d="M3 12c2-3 4-3 6 0s4 3 6 0 4-3 6 0"/>',
  };
  const icon = (name, attrs = '') => '<svg class="i" viewBox="0 0 24 24" ' + attrs + '>' + (ICONS[name] || ICONS.dots) + '</svg>';

  const E = 'stroke="#2a2a2a" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"';
  const Dt = 'fill="#2a2a2a"';
  const MOODS = [
    { k: '기쁨', c: '#F1C84B', r: '58% 42% 50% 50% / 55% 55% 45% 45%', f: `<path d="M21 27l4 2.5-4 2.5M39 27l-4 2.5 4 2.5" ${E}/><path d="M26 37q4 4 8 0" ${E}/>` },
    { k: '행복', c: '#F2A9B4', r: '50% 50% 46% 54% / 60% 52% 48% 40%', f: `<path d="M21 30q3-4 6 0M33 30q3-4 6 0" ${E}/><path d="M26 36q4 4.5 8 0" ${E}/>` },
    { k: '뿌듯', c: '#F5925F', r: '45% 55% 52% 48% / 50% 45% 55% 50%', f: `<path d="M20 29q3.5 3 7 0M33 29q3.5 3 7 0" ${E}/><path d="M25 36q5 5 10 0z" fill="#2a2a2a"/>` },
    { k: '평온', c: '#9CC3A5', r: '50% 50% 40% 40% / 60% 60% 40% 40%', f: `<path d="M21 30q3 3 6 0M33 30q3 3 6 0" ${E}/><path d="M27 37q3 2 6 0" ${E}/>` },
    { k: '피곤', c: '#BDB8AC', r: '60% 60% 45% 45% / 70% 70% 30% 30%', f: `<path d="M20 31h7M33 31h7" ${E}/><path d="M27 38h6" ${E}/>` },
    { k: '불안', c: '#B3A5DE', r: '52% 48% 55% 45% / 48% 55% 45% 52%', f: `<circle cx="23" cy="29" r="2" ${Dt}/><circle cx="37" cy="29" r="2" ${Dt}/><path d="M26 38q1.5-2 3 0t3 0 3 0" ${E}/>` },
    { k: '슬픔', c: '#7D9BD8', r: '50% 50% 50% 50% / 62% 62% 38% 38%', f: `<circle cx="23" cy="30" r="2" ${Dt}/><circle cx="37" cy="30" r="2" ${Dt}/><path d="M27 39q3-3 6 0" ${E}/>` },
    { k: '우울', c: '#9A9EA6', r: '55% 45% 48% 52% / 52% 48% 52% 48%', f: `<path d="M20 30q3.5-2 7 0M33 30q3.5-2 7 0" ${E}/><path d="M27 39q3-2 6 0" ${E}/>` },
    { k: '화남', c: '#E0685C', r: '46% 54% 50% 50% / 56% 50% 50% 44%', f: `<path d="M19 25l7 3M41 25l-7 3" ${E}/><circle cx="24" cy="31" r="2" ${Dt}/><circle cx="36" cy="31" r="2" ${Dt}/><path d="M26 39q4-3.5 8 0" ${E}/>` },
  ];
  const blob = (i, s) => { const m = MOODS[i]; return `<span class="blob" style="width:${s}px;height:${Math.round(s * .88)}px;background:${m.c};border-radius:${m.r}"><svg viewBox="0 0 60 53">${m.f}</svg></span>`; };

  // Step line: one flat step per value, last one in orange. labels are shown under each step.
  function stepLine(values, labels) {
    if (!values.length) return '';
    const min = Math.min(...values), span = Math.max(...values) - min;
    return `<div class="stepline">${values.map((v, i) => `<div class="${i === values.length - 1 ? 'now' : ''}"><b style="height:${26 + (span ? (v - min) / Math.max(span, .4) * 92 : 40)}px">${labels ? labels[i] : ''}</b></div>`).join('')}</div>`;
  }
  const prog = (pct, cls = '') => `<div class="prog ${cls}"><i style="width:${Math.max(0, Math.min(100, pct || 0)).toFixed(1)}%"></i></div>`;
  // Segmented tabs for switching a view (one choice). Chips are for picking/tagging values.
  const seg = (opts, cur, attr, style = '') => `<div class="seg" role="tablist" style="${style}">${opts.map(([v, l]) => `<button role="tab" class="${v === cur ? 'on' : ''}" aria-selected="${v === cur}" data-${attr}="${v}">${l}</button>`).join('')}</div>`;
  const steps = (n, on) => '<div class="steps">' + Array.from({ length: n }, (_, i) => `<i class="${i < on ? 'on' : ''}"></i>`).join('') + '</div>';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const fmtWon = n => (n < 0 ? '−' : '') + Math.abs(Math.round(n || 0)).toLocaleString('ko-KR');
  const fmtKg = n => n == null ? '–' : (Math.round(n * 10) / 10).toFixed(1);
  const fmtDelta = n => n == null ? '' : (n > 0 ? '▲ ' : n < 0 ? '▼ ' : '') + Math.abs(n).toFixed(1) + 'kg';
  const ymLabel = ym => { const [y, m] = ym.split('-'); return y + '년 ' + Number(m) + '월'; };
  const nl2br = s => esc(s).replace(/\n/g, '<br>');

  function sheet(html, bind) {
    const scrim = document.createElement('div'); scrim.className = 'scrim';
    const el = document.createElement('div'); el.className = 'sheet'; el.innerHTML = '<div class="grab"></div>' + html;
    document.body.append(scrim, el);
    requestAnimationFrame(() => { scrim.classList.add('show'); el.classList.add('show'); });
    const close = () => { scrim.classList.remove('show'); el.classList.remove('show'); setTimeout(() => { scrim.remove(); el.remove(); }, 250); };
    scrim.onclick = close;
    el.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    if (bind) bind(el, close);
    const first = el.querySelector('input[autofocus]'); if (first) setTimeout(() => first.focus(), 260);
    return close;
  }
  function toast(msg) {
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.append(t);
    setTimeout(() => t.remove(), 1800);
  }
  // ---------- shared screen frame ----------
  const gi = (name, label, attrs) => `<button class="gi" aria-label="${label}" ${attrs}>${icon(name)}</button>`;
  // Tab and record screens: title (or header tabs) + one icon, thin number + small unit, one line of text.
  const tabs = (opts, cur) => `<div class="tabs" role="tablist">${opts.map(([v, l]) => `<button role="tab" aria-selected="${v === cur}" class="${v === cur ? 'on' : ''}" data-go="${v}">${l}</button>`).join('')}</div>`;
  const head = ({ title, tabs: tb, action = '', big, unit = '', line = '', right = '', cls = '' }) => `<header class="gnb">${tb || `<h1>${esc(title)}</h1>`}<div class="side">${action}</div></header>
    <div class="num"><span class="big ${cls}" id="big">${big}</span><span class="sup" id="sup">${unit}</span></div>
    <div class="sub"><span id="line">${line}</span>${right}</div>`;
  // Long numbers shrink until number + unit fit the width; the row height never changes.
  function fitBig(root) {
    root.querySelectorAll('.num').forEach(n => {
      const b = n.querySelector('.big'); if (!b) return;
      let size = b.textContent.includes(',') ? 112 : 124; // commas hang low
      b.style.fontSize = size + 'px';
      while (size > 44 && b.offsetWidth + n.querySelector('.sup').offsetWidth + 6 > n.clientWidth) { size -= 4; b.style.fontSize = size + 'px'; }
    });
  }
  const pad = decimal => `<div class="pad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', decimal ? '.' : '00', '0', 'del'].map(k => `<button data-key="${k}" ${k === 'del' ? 'aria-label="지우기"' : ''}>${k === 'del' ? icon('del') : k}</button>`).join('')}</div>`;
  // Keypad and save button share one raised panel at the bottom, apart from what is being filled in above.
  const padPanel = (decimal, btn) => `<div class="padpanel">${pad(decimal)}${btn}</div>`;
  const nav = (title, right = '', back = 'history') => `<div class="nav">${gi('back', '뒤로', `data-back="${back}"`)}<h1 class="t-head">${esc(title)}</h1><div class="side">${right}</div></div>`;
  function download(name, text, type) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
    document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  const num = v => { const n = Number(String(v).replace(/[^\d.-]/g, '')); return isFinite(n) ? n : 0; };

  C.kit = { ICONS, icon, MOODS, blob, stepLine, gi, tabs, head, fitBig, pad, padPanel, prog, steps, seg, esc, fmtWon, fmtKg, fmtDelta, ymLabel, nl2br, sheet, toast, nav, download, num };
})(window.C = window.C || {});
