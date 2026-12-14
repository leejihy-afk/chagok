// Daily to-dos. One-off: { id, title, date, status: 'open'|'done'|'dropped' }.
// Repeat: { id, title, date (start), repeat: [weekday 0=Sun..6], end? (first day it no longer shows) }
// with per-day state in st.todoLog[day][id] = 'done' | 'skip'.
(function (C) {
  const D = C.dates;
  const uid = () => (C.store && C.store.uid ? C.store.uid() : Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
  const ALL = [0, 1, 2, 3, 4, 5, 6];

  const log = (st, day) => (st.todoLog = st.todoLog || {}, st.todoLog[day] = st.todoLog[day] || {});
  const find = (st, id) => st.todos.find(t => t.id === id);
  const isRepeat = t => Array.isArray(t.repeat) && t.repeat.length > 0;
  const showsOn = (t, day) => isRepeat(t)
    ? t.date <= day && (!t.end || day < t.end) && t.repeat.includes(D.parseDay(day).getDay())
    : t.date === day && t.status !== 'dropped';

  function add(st, { title, date, repeat }) {
    const t = { id: uid(), title: String(title || '').trim(), date };
    if (repeat && repeat.length) t.repeat = [...new Set(repeat)].sort();
    else t.status = 'open';
    st.todos.push(t);
    return t;
  }

  function dayList(st, day) {
    const lg = (st.todoLog || {})[day] || {};
    const items = st.todos.filter(t => showsOn(t, day) && !(isRepeat(t) && lg[t.id] === 'skip'))
      .map(t => ({ todo: t, done: isRepeat(t) ? lg[t.id] === 'done' : t.status === 'done' }));
    const carry = st.todos.filter(t => !isRepeat(t) && t.status === 'open' && t.date < day).sort((a, b) => a.date.localeCompare(b.date));
    return { items, carry, done: items.filter(x => x.done).length, total: items.length };
  }

  function toggle(st, id, day) {
    const t = find(st, id); if (!t) return;
    if (isRepeat(t)) { const l = log(st, day); if (l[t.id] === 'done') delete l[t.id]; else l[t.id] = 'done'; }
    else t.status = t.status === 'done' ? 'open' : 'done';
  }
  function keepToday(st, id, day) { const t = find(st, id); if (t && !isRepeat(t)) { t.date = day; t.status = 'open'; } }
  function postpone(st, id, day, toDay) {
    const t = find(st, id); if (!t) return;
    if (isRepeat(t)) { log(st, day)[t.id] = 'skip'; add(st, { title: t.title, date: toDay }); }
    else { t.date = toDay; t.status = 'open'; }
  }
  // scope: 'today' (just this day) | 'repeat' (stop a repeat from this day on). One-offs are always ended.
  function drop(st, id, day, scope) {
    const t = find(st, id); if (!t) return;
    if (!isRepeat(t)) { t.status = 'dropped'; return; }
    if (scope === 'repeat') t.end = day; else log(st, day)[t.id] = 'skip';
  }
  function remove(st, id) { st.todos = st.todos.filter(t => t.id !== id); }

  function repeatLabel(r) {
    if (!r || !r.length) return '';
    if (r.length === 7) return '매일';
    const order = [1, 2, 3, 4, 5, 6, 0].filter(d => r.includes(d));
    return order.length === 1 ? '매주 ' + D.WD[order[0]] + '요일' : order.map(d => D.WD[d]).join('·');
  }

  C.todos = { ALL, add, dayList, toggle, keepToday, postpone, drop, remove, repeatLabel, isRepeat };
})(window.C = window.C || {});
