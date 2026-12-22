// Text editing for the in-app number pad. opts: { decimal: one decimal place allowed, max: total characters }.
(function (C) {
  function press(cur, key, opts = {}) {
    cur = String(cur || '');
    if (key === 'del') return cur.slice(0, -1);
    if (key === '.') return !opts.decimal || cur.includes('.') ? cur : (cur || '0') + '.';
    if (cur.includes('.') && cur.split('.')[1].length >= 1) return cur;
    if (!opts.decimal && !cur && /^0+$/.test(key)) return '';
    const next = cur === '0' ? key : cur + key;
    return next.length > (opts.max || 9) ? cur : next;
  }
  C.keypad = { press };
})(window.C = window.C || {});
