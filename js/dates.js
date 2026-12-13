// Local-time date helpers. Day keys are 'YYYY-MM-DD' in the phone's timezone.
(function (C) {
  const pad = n => String(n).padStart(2, '0');
  const dayKey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parseDay = key => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d); };
  const startOfDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const addDays = (d, n) => { const x = startOfDay(d); x.setDate(x.getDate() + n); return x; };
  const weekStart = d => { const x = startOfDay(d); const dow = (x.getDay() + 6) % 7; return addDays(x, -dow); };
  const salaryCycle = (d, day = 10) => {
    const x = startOfDay(d);
    let start = new Date(x.getFullYear(), x.getMonth(), day);
    if (x < start) start = new Date(x.getFullYear(), x.getMonth() - 1, day);
    const end = addDays(new Date(start.getFullYear(), start.getMonth() + 1, day), -1);
    return { start, end };
  };
  const daysBetween = (a, b) => Math.round((startOfDay(b) - startOfDay(a)) / 86400000);
  const dday = (from, toKey) => daysBetween(from, parseDay(toKey));
  const ym = d => d.getFullYear() + '-' + pad(d.getMonth() + 1);
  const addMonthsYM = (ymStr, n) => { const [y, m] = ymStr.split('-').map(Number); return ym(new Date(y, m - 1 + n, 1)); };
  const WD = ['일', '월', '화', '수', '목', '금', '토'];
  const label = d => (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + WD[d.getDay()] + '요일';
  const short = d => (d.getMonth() + 1) + '.' + d.getDate() + ' ' + WD[d.getDay()];
  C.dates = { dayKey, parseDay, startOfDay, addDays, weekStart, salaryCycle, daysBetween, dday, ym, addMonthsYM, WD, label, short };
})(window.C = window.C || {});
