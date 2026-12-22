// Habits. st.habits: [{ id, name, icon, perWeek (7 = every day), link? }], st.habitLog[day][id] = true.
// link 'read' shares st.reading; link 'move' is also done when a pilates class that day is done.
(function (C) {
  const D = C.dates;
  const DEFAULTS = () => [
    { id: 'vit', name: '영양제', icon: 'leaf', perWeek: 7 },
    { id: 'move', name: '운동', icon: 'yoga', perWeek: 3, link: 'move' },
    { id: 'read', name: '책읽기', icon: 'book', perWeek: 7, link: 'read' },
    { id: 'study', name: '공부', icon: 'lang', perWeek: 3 },
  ];
  const viaClass = (st, h, day) => h.link === 'move' && (st.events || []).some(e => e.kind === 'pilates' && e.date === day && e.status === 'done');
  const logged = (st, h, day) => h.link === 'read' ? !!(st.reading || {})[day] : !!((st.habitLog || {})[day] || {})[h.id];
  const isDone = (st, h, day) => logged(st, h, day) || viaClass(st, h, day);

  // Returns false when nothing could change (done through a pilates class).
  function toggle(st, id, day) {
    const h = st.habits.find(x => x.id === id); if (!h) return false;
    const on = !logged(st, h, day);
    if (on && viaClass(st, h, day)) return false;
    if (h.link === 'read') { if (on) st.reading[day] = true; else delete st.reading[day]; return true; }
    const l = (st.habitLog[day] = st.habitLog[day] || {});
    if (on) l[id] = true; else delete l[id];
    if (!Object.keys(l).length) delete st.habitLog[day];
    return true;
  }
  function week(st, now) {
    const ws = D.weekStart(now), days = Array.from({ length: 7 }, (_, i) => D.dayKey(D.addDays(ws, i)));
    const rows = (st.habits || []).map(h => { const done = days.map(k => isDone(st, h, k)); return { habit: h, done, count: done.filter(Boolean).length }; });
    return { days, today: days.indexOf(D.dayKey(now)), rows, total: rows.reduce((a, r) => a + r.count, 0) };
  }
  const freq = h => h.perWeek >= 7 ? '매일' : '주 ' + h.perWeek + '번';
  C.habits = { DEFAULTS, isDone, toggle, week, freq };
})(window.C = window.C || {});
