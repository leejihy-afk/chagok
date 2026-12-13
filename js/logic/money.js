// Money rules: weekly budget (Mon reset), installments, mom repayment, savings, monthly margin.
(function (C) {
  const D = C.dates;
  const BUDGET_CATS = ['식비', '장보기', '카페', '쇼핑', '기타'];
  const CATS = ['식비', '장보기', '카페', '쇼핑', '교통', '생활', '기타'];

  function sumWeek(spends, start) {
    const from = D.dayKey(start), to = D.dayKey(D.addDays(start, 6));
    return (spends || []).filter(s => s.date >= from && s.date <= to && BUDGET_CATS.includes(s.category)).reduce((a, s) => a + (+s.amount || 0), 0);
  }
  function weekSpend(spends, now, settings) {
    const budget = (settings && settings.weeklyBudget) || 0;
    const used = sumWeek(spends, D.weekStart(now));
    return { used, remaining: budget - used, budget };
  }
  function weeklyHistory(spends, now, n = 4) {
    const ws = D.weekStart(now); const out = [];
    for (let i = n - 1; i >= 0; i--) {
      const start = D.addDays(ws, -7 * i);
      out.push({ start: D.dayKey(start), label: i === 0 ? '이번 주' : (start.getMonth() + 1) + '.' + start.getDate() + '~', used: sumWeek(spends, start) });
    }
    return out;
  }

  const monthsBetween = (a, b) => { const [y1, m1] = a.split('-').map(Number); const [y2, m2] = b.split('-').map(Number); return (y2 - y1) * 12 + (m2 - m1); };
  function installmentStatus(inst, now) {
    const monthly = inst.monthly || Math.round(inst.total / inst.months);
    let paid = inst.paidCount || 0;
    if (now && inst.startYM) paid = Math.max(0, Math.min(inst.months, monthsBetween(inst.startYM, D.ym(now)) + 1));
    const remainingCount = Math.max(0, inst.months - paid);
    const endYM = inst.startYM ? D.addMonthsYM(inst.startYM, inst.months - 1) : null;
    return { monthly, paid, remainingCount, endYM };
  }
  function installmentsSummary(list, now) {
    const active = (list || []).map(i => Object.assign({ inst: i }, installmentStatus(i, now))).filter(s => s.remainingCount > 0);
    const monthlyNow = active.reduce((a, s) => a + s.monthly, 0);
    const ends = [...new Set(active.filter(s => s.endYM).map(s => s.endYM))].sort();
    const changes = ends.map(e => ({ ym: D.addMonthsYM(e, 1), monthly: active.filter(s => !s.endYM || s.endYM > e).reduce((a, s) => a + s.monthly, 0) }));
    return { monthlyNow, changes, active };
  }

  function momStatus(mom, now) {
    if (!mom || !mom.total) return { setup: false };
    const paid = mom.total - mom.balance;
    const remainingCount = Math.ceil(mom.balance / mom.principal);
    const months = (mom.paidMonths || []).slice().sort();
    const base = months.length ? months[months.length - 1] : D.addMonthsYM(D.ym(now || new Date()), -1);
    return { setup: true, paid, pct: (paid / mom.total) * 100, remainingCount, endYM: remainingCount ? D.addMonthsYM(base, remainingCount) : base, done: mom.balance <= 0 };
  }
  function payMom(mom, ymStr) {
    mom.paidMonths = mom.paidMonths || [];
    if (mom.paidMonths.includes(ymStr)) return mom;
    mom.balance = Math.max(0, mom.balance - mom.principal);
    mom.paidMonths.push(ymStr);
    return mom;
  }
  function unpayMom(mom, ymStr) {
    if (!(mom.paidMonths || []).includes(ymStr)) return mom;
    mom.paidMonths = mom.paidMonths.filter(m => m !== ymStr);
    mom.balance = Math.min(mom.total, mom.balance + mom.principal);
    return mom;
  }

  function savingsStatus(sav, now, yearEndYM = '2027-12') {
    const last = sav.lastPaidYM || D.addMonthsYM(D.ym(now || new Date()), -1);
    const left = Math.max(0, monthsBetween(last, yearEndYM));
    return { balance: sav.balance || 0, projectedYearEnd: (sav.balance || 0) + left * (sav.monthly || 0) };
  }
  function paySavings(sav, ymStr) {
    if (sav.lastPaidYM && sav.lastPaidYM >= ymStr) return sav;
    sav.balance = (sav.balance || 0) + (sav.monthly || 0); sav.lastPaidYM = ymStr; return sav;
  }

  function monthlyMargin(st, now) {
    const salary = (st.profile && st.profile.salary) || 0;
    const fixed = (st.fixed || []).reduce((a, f) => a + (+f.amount || 0), 0)
      + (st.mom && st.mom.balance > 0 ? st.mom.payment || 0 : 0)
      + ((st.savings && st.savings.monthly) || 0);
    const installments = installmentsSummary(st.installments, now).monthlyNow;
    const living = Math.round((st.settings.weeklyBudget || 0) * 52 / 12);
    const coffee = Math.round((st.settings.coffeePrice || 0) * 5 * 52 / 12);
    return { salary, fixed, installments, living, coffee, margin: salary - fixed - installments - living - coffee };
  }

  C.money = { CATS, BUDGET_CATS, weekSpend, weeklyHistory, installmentStatus, installmentsSummary, momStatus, payMom, unpayMom, savingsStatus, paySavings, monthlyMargin, monthsBetween };
})(window.C = window.C || {});
