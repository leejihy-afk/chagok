// Plants are all watered together: st.plants = { count, interval (days), log: [day keys] }.
(function (C) {
  const D = C.dates;
  function status(p, now) {
    const today = D.dayKey(now), last = (p.log || []).filter(k => k <= today).sort().pop() || null;
    if (!last) return { last: null, days: null, left: null, due: false };
    const days = D.daysBetween(D.parseDay(last), now), left = p.interval - days;
    return { last, days, left, due: left <= 0 };
  }
  function water(p, day) { p.log = p.log || []; if (!p.log.includes(day)) p.log.push(day); return p; }
  function unwater(p, day) { p.log = (p.log || []).filter(k => k !== day); return p; }
  C.plants = { status, water, unwater };
})(window.C = window.C || {});
