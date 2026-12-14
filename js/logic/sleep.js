// Sleep log: st.sleep[wakeDay] = { bed:'HH:MM', wake:'HH:MM', feel:'good'|'ok'|'bad' }.
// Goals in st.settings: sleepHours (number), sleepBed ('HH:MM').
(function (C) {
  const D = C.dates;
  const toMin = s => { const [h, m] = String(s).split(':').map(Number); return h * 60 + m; };
  // bedtimes before noon belong to the night before (00:30 → 24:30)
  const night = s => { const m = toMin(s); return m < 720 ? m + 1440 : m; };
  const duration = (bed, wake) => ((toMin(wake) - toMin(bed)) % 1440 + 1440) % 1440;
  const bedLate = (bed, goal) => night(bed) - night(goal);
  const judge = (r, g) => { const mins = duration(r.bed, r.wake), late = bedLate(r.bed, g.sleepBed); return { mins, longOk: mins >= g.sleepHours * 60, bedOk: late <= 0, late }; };
  const fmtDur = m => { const h = Math.floor(m / 60), r = m % 60; return h ? h + '시간' + (r ? ' ' + r + '분' : '') : r + '분'; };
  const pad = n => String(n).padStart(2, '0');
  const fmtClock = m => { m = Math.round(m) % 1440; return pad(Math.floor(m / 60)) + ':' + pad(m % 60); };
  const FEELS = [['good', '개운해요'], ['ok', '보통이에요'], ['bad', '뒤척였어요']];

  function week(sleep, now, g) {
    const ws = D.weekStart(now);
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = D.addDays(ws, i), key = D.dayKey(d), r = sleep[key];
      const j = r ? judge(r, g) : null;
      return { key, label: D.WD[d.getDay()], mins: j ? j.mins : null, feel: r ? r.feel || null : null, longOk: j ? j.longOk : false, bedOk: j ? j.bedOk : false };
    });
    const rec = days.filter(d => d.mins != null);
    const beds = rec.map(d => night(sleep[d.key].bed));
    return {
      days, recorded: rec.length,
      avgMins: rec.length ? Math.round(rec.reduce((a, d) => a + d.mins, 0) / rec.length) : null,
      avgBed: rec.length ? fmtClock(beds.reduce((a, b) => a + b, 0) / beds.length) : null,
      longOk: rec.filter(d => d.longOk).length, bedOk: rec.filter(d => d.bedOk).length,
    };
  }

  C.sleep = { duration, bedLate, judge, fmtDur, week, FEELS };
})(window.C = window.C || {});
