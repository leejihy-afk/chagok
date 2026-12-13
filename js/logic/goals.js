// Goal progress for the 4 goal types and linked goals.
(function (C) {
  const D = C.dates;
  const JOB_STAGES = ['지원', '서류', '면접', '합격'];
  const JOB_KINDS = ['서류 발표', '과제', '인적성', '1차 면접', '2차 면접', '최종 발표'];
  const kindIndex = e => {
    if (['서류 발표', '과제', '인적성'].includes(e.stage)) return 1;
    if (['1차 면접', '2차 면접'].includes(e.stage)) return 2;
    if (e.stage === '최종 발표') return e.result === 'pass' ? 3 : 2;
    return 0;
  };
  function jobStage(events) {
    let best = { index: 0, event: null };
    (events || []).filter(e => e.kind === 'job' && e.result !== 'fail' && e.status !== 'cancelled').forEach(e => {
      const i = kindIndex(e);
      if (i > best.index || (i === best.index && best.event && e.date > best.event.date)) best = { index: i, event: e };
    });
    return best;
  }
  function periodRange(per, now) {
    if (per === 'week') { const s = D.weekStart(now); return [D.dayKey(s), D.dayKey(D.addDays(s, 6))]; }
    if (per === 'month') { const y = D.ym(now); return [y + '-01', y + '-31']; }
    const y = now.getFullYear(); return [y + '-01-01', y + '-12-31'];
  }
  function countValue(goal, st, now) {
    const [a, b] = periodRange(goal.per, now);
    if (goal.link === 'pilates') return (st.events || []).filter(e => e.kind === 'pilates' && e.status === 'done' && e.date >= a && e.date <= b).length;
    if (goal.link === 'books') { const y = String(now.getFullYear()); return (st.books || []).filter(x => x.finished && (x.month || '').startsWith(y)).length; }
    return (goal.log || []).filter(d => d >= a && d <= b).length;
  }
  const clamp = n => Math.max(0, Math.min(100, n));
  function goalProgress(goal, st, now) {
    now = now || new Date();
    if (goal.type === 'check') return { pct: goal.done ? 100 : 0, value: goal.done ? 1 : 0 };
    if (goal.type === 'stage') {
      const idx = goal.link === 'job' ? jobStage(st.events).index : (goal.stageIndex || 0);
      const stages = goal.stages || JOB_STAGES;
      return { pct: clamp(((idx + 1) / stages.length) * 100), value: idx, label: stages[idx] };
    }
    if (goal.type === 'count') {
      const value = countValue(goal, st, now);
      return { pct: clamp((value / (goal.countTarget || 1)) * 100), value };
    }
    if (goal.type === 'number') {
      if (goal.link === 'mom') { const m = C.money.momStatus(st.mom, now); return { pct: m.setup ? clamp(m.pct) : 0, value: m.paid || 0 }; }
      if (goal.link === 'savings') { const v = st.savings.balance || 0; return { pct: goal.target ? clamp((v / goal.target) * 100) : 0, value: v }; }
      if (goal.link === 'weight') {
        const s = C.weight.weightSummary(st.weights, D.dayKey(now), st.profile.startWeight, st.weightStages);
        return s ? { pct: s.pctStage, value: s.current, summary: s } : { pct: 0, value: null };
      }
      const span = goal.target - goal.start;
      return { pct: span ? clamp(((goal.current - goal.start) / span) * 100) : 0, value: goal.current };
    }
    return { pct: 0, value: null };
  }
  function yearProgress(now) {
    const y = now.getFullYear();
    const day = D.daysBetween(new Date(y, 0, 0), now);
    const len = D.daysBetween(new Date(y, 0, 0), new Date(y, 11, 31));
    return { day, pct: (day / len) * 100 };
  }
  C.goals = { JOB_STAGES, JOB_KINDS, jobStage, goalProgress, yearProgress, countValue };
})(window.C = window.C || {});
