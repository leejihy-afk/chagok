// Weight rules: deltas use previous *recorded* day; stages advance once reached.
(function (C) {
  const D = C.dates;
  const r1 = n => Math.round(n * 10) / 10;
  const sortedUpTo = (weights, todayKey) => Object.keys(weights).filter(k => k <= todayKey).sort();

  function weightSummary(weights, todayKey, startWeight, stages) {
    const keys = sortedUpTo(weights || {}, todayKey);
    if (!keys.length) return null;
    const current = weights[keys[keys.length - 1]];
    const prev = keys.length > 1 ? weights[keys[keys.length - 2]] : null;
    const start = startWeight != null ? startWeight : weights[keys[0]];
    const ws = D.dayKey(D.weekStart(D.parseDay(todayKey)));
    const before = keys.filter(k => k < ws);
    const inWeek = keys.filter(k => k >= ws);
    const weekBase = before.length ? weights[before[before.length - 1]] : (inWeek.length > 1 ? weights[inWeek[0]] : null);
    let stageIndex = stages.findIndex(s => current > s.target);
    if (stageIndex === -1) stageIndex = stages.length - 1;
    const stage = stages[stageIndex];
    const stageStart = stageIndex === 0 ? start : stages[stageIndex - 1].target;
    const span = stageStart - stage.target;
    const pctStage = span > 0 ? Math.max(0, Math.min(100, ((stageStart - current) / span) * 100)) : 100;
    return {
      current,
      deltaPrev: prev == null ? null : r1(current - prev),
      week: weekBase == null ? null : r1(current - weekBase),
      sinceStart: r1(current - start),
      daysSinceStart: D.daysBetween(D.parseDay(keys[0]), D.parseDay(todayKey)) + 1,
      stage, stageIndex, stageStart,
      nextStage: stages[stageIndex + 1] || null,
      toTarget: r1(Math.max(0, current - stage.target)),
      pctStage,
    };
  }

  function paceNote(weights, todayKey) {
    const from = D.dayKey(D.addDays(D.parseDay(todayKey), -7));
    const keys = sortedUpTo(weights || {}, todayKey).filter(k => k >= from);
    if (keys.length < 2) return null;
    const loss = weights[keys[0]] - weights[keys[keys.length - 1]];
    if (loss > 0.5 + 1e-9) return 'fast';
    if (loss > 0) return 'healthy';
    return 'flat';
  }

  function series(weights, todayKey, range) {
    const days = range === 'week' ? 6 : range === 'month' ? 29 : 100000;
    const from = D.dayKey(D.addDays(D.parseDay(todayKey), -days));
    return sortedUpTo(weights || {}, todayKey).filter(k => range === 'all' || k >= from).map(key => ({ key, kg: weights[key] }));
  }

  C.weight = { weightSummary, paceNote, series };
})(window.C = window.C || {});
