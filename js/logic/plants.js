// Plants: st.plants.list = [{ id, name, kind (drawing), interval (days), log: [day keys] }]. Each one is checked on its own.
(function (C) {
  const D = C.dates;
  const KINDS = [['monstera', '몬스테라'], ['fishbone', '피쉬선인장'], ['adenium', '미니바오밥'], ['aglaonema', '아글라오네마 엔젤'], ['dracaena', '드라세나'], ['senna', '세나 메리디오날리스']];
  // old = the first version's shared record ({ interval, log }); every plant starts from it.
  const DEFAULTS = old => ({ list: KINDS.map(([kind, name], i) => ({ id: 'p' + (i + 1), name, kind, interval: (old && +old.interval) || 10, log: ((old && old.log) || []).slice() })) });
  function status(p, now) {
    const today = D.dayKey(now), last = (p.log || []).filter(k => k <= today).sort().pop() || null;
    if (!last) return { last: null, days: null, left: null, due: false };
    const days = D.daysBetween(D.parseDay(last), now), left = p.interval - days;
    return { last, days, left, due: left <= 0 };
  }
  function water(p, day) { p.log = p.log || []; if (!p.log.includes(day)) p.log.push(day); return p; }
  function unwater(p, day) { p.log = (p.log || []).filter(k => k !== day); return p; }
  // due = needs water now · today = watered today · doneDue = watered today and it was their day · nextIn = days to the next one
  function summary(list, now) {
    const t = D.dayKey(now), due = [], today = [], doneDue = []; let nextIn = null;
    (list || []).forEach(p => {
      const s = status(p, now);
      if (s.last === t) { today.push(p); if (status({ interval: p.interval, log: p.log.filter(k => k !== t) }, now).due) doneDue.push(p); }
      if (s.due) due.push(p); else if (s.last && (nextIn == null || s.left < nextIn)) nextIn = s.left;
    });
    return { due, today, doneDue, nextIn };
  }
  C.plants = { KINDS, DEFAULTS, status, water, unwater, summary };
})(window.C = window.C || {});
