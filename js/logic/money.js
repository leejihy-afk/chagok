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

  // ---------- pay days: what leaves the account in this salary cycle ----------
  // A monthly "day" inside the cycle that starts on payday: days on/after payday fall in the start month,
  // earlier days in the next month. Day 31 etc. clamp to the month end.
  function dueInCycle(day, start, salaryDay) {
    const y = start.getFullYear(), m = start.getMonth() + (day >= salaryDay ? 0 : 1);
    return new Date(y, m, Math.min(day, new Date(y, m + 1, 0).getDate()));
  }
  function payDays(st, now) {
    now = now || new Date();
    const sd = (st.settings && st.settings.salaryDay) || 10;
    const { start, end } = D.salaryCycle(now, sd);
    const today = D.dayKey(now), items = [];
    const due = day => dueInCycle(+day, start, sd);
    const mom = st.mom || {};
    if (mom.total && mom.day) {
      const ymM = D.ym(due(mom.day)), paid = (mom.paidMonths || []).includes(ymM);
      if (mom.balance > 0 || paid) items.push({ kind: 'mom', id: 'mom', name: '엄마께 드리기', amount: mom.payment || 0, how: 'account', check: true, paid, date: D.dayKey(due(mom.day)) });
    }
    const sv = st.savings || {};
    if (sv.monthly && sv.day) items.push({ kind: 'sav', id: 'sav', name: sv.name || '적금', amount: sv.monthly, how: 'account', check: true, paid: !!sv.lastPaidYM && sv.lastPaidYM >= D.ym(due(sv.day)), date: D.dayKey(due(sv.day)) });
    const fp = st.fixedPaid || {};
    (st.fixed || []).forEach(f => {
      if (!f.day) return;
      const date = D.dayKey(due(f.day)), mark = fp[f.id] && fp[f.id].due === date ? fp[f.id] : null, check = f.check !== false;
      // without a check, past ones simply count as gone
      items.push({ kind: 'fixed', id: f.id, name: f.name || '고정 지출', amount: +f.amount || 0, how: f.how, check, paid: !!mark || (!check && date < today), paidOn: mark ? mark.on : null, date });
    });
    items.forEach(x => {
      if (x.kind !== 'fixed') x.paidOn = x.paid && fp[x.id] && fp[x.id].due === x.date ? fp[x.id].on : null;
      x.dday = D.daysBetween(now, D.parseDay(x.date)); x.status = x.paid ? 'done' : x.date === today ? 'today' : x.date < today ? 'late' : 'soon'; });
    const rank = { mom: 0, sav: 1, fixed: 2 }, order = new Map(items.map((x, i) => [x, i]));
    items.sort((a, b) => a.date.localeCompare(b.date) || rank[a.kind] - rank[b.kind] || order.get(a) - order.get(b));
    const left = items.filter(x => x.status !== 'done');
    return { start, end, items, doneCount: items.length - left.length, remaining: left.length,
      remainingSum: left.reduce((a, x) => a + (x.amount || 0), 0), remainingUnknown: left.filter(x => !x.amount).length };
  }
  // What leaves within the next n days (also past the end of this cycle). Items due today that carry a check
  // already sit in Home's to-dos, so only the check-less ones are listed for today.
  function paysSoon(st, now, n = 7) {
    const cur = payDays(st, now), next = payDays(st, D.addDays(cur.end, 1)), today = D.dayKey(now);
    return cur.items.concat(next.items)
      .map(x => Object.assign({}, x, { dday: D.daysBetween(now, D.parseDay(x.date)) }))
      .filter(x => !x.paid && x.dday <= n && (x.dday > 0 || (x.date === today && !x.check)))
      .sort((a, b) => a.date.localeCompare(b.date));
  }
  function markFixed(st, id, due, on) { st.fixedPaid = st.fixedPaid || {}; st.fixedPaid[id] = { due, on }; return st; }
  function unmarkFixed(st, id) { if (st.fixedPaid) delete st.fixedPaid[id]; return st; }
  // Check / uncheck one pay-day item (mom, savings or a fixed cost) for its due date in this cycle.
  function togglePay(st, item, todayKey) {
    const ymD = item.date.slice(0, 7);
    if (item.kind === 'mom') { if (item.paid) unpayMom(st.mom, ymD); else payMom(st.mom, ymD); }
    else if (item.kind === 'sav') {
      if (item.paid) { st.savings.balance = Math.max(0, (st.savings.balance || 0) - (st.savings.monthly || 0)); st.savings.lastPaidYM = D.addMonthsYM(ymD, -1); }
      else paySavings(st.savings, ymD);
    }
    if (item.paid) unmarkFixed(st, item.id); else markFixed(st, item.id, item.date, todayKey);
    return st;
  }

  // ---------- how this week's spending went ----------
  const inWeek = (spends, now) => { const ws = D.weekStart(now), a = D.dayKey(ws), b = D.dayKey(D.addDays(ws, 6)); return (spends || []).filter(s => s.date >= a && s.date <= b); };
  function spendFeel(spends, now) { const l = inWeek(spends, now); return { good: l.filter(s => s.good === true).length, bad: l.filter(s => s.good === false).length }; }
  function weekCats(spends, now) {
    const by = {};
    inWeek(spends, now).filter(s => BUDGET_CATS.includes(s.category)).forEach(s => { by[s.category] = (by[s.category] || 0) + (+s.amount || 0); });
    return Object.keys(by).map(cat => ({ cat, amount: by[cat] })).sort((a, b) => b.amount - a.amount);
  }
  // Remaining budget split over today … Sunday, rounded down to 100원.
  function perDay(remaining, now) { const left = 7 - ((now.getDay() + 6) % 7); return Math.max(0, Math.floor(remaining / left / 100) * 100); }
  function momCount(mom) { const p = mom.principal || 1, paid = Math.round((mom.total - mom.balance) / p); return { paid, total: paid + Math.ceil(mom.balance / p) }; }

  // Circles whose area follows the values, touching each other inside w×h. Returns [{x,y,r}] in input order (biggest first).
  function packBubbles(values, w, h, minR = 25) {
    if (!values.length) return [];
    const base = values.map(v => Math.sqrt(Math.max(v, 1) / Math.max(...values)));
    for (let R = h / 2; R > minR; R -= 1) {
      const rs = base.map(b => Math.max(minR, b * R)), out = [];
      const fits = c => c.x - c.r >= -.01 && c.x + c.r <= w + .01 && c.y - c.r >= -.01 && c.y + c.r <= h + .01 && out.every(o => Math.hypot(o.x - c.x, o.y - c.y) >= o.r + c.r - .01);
      const okAll = rs.every((r, i) => {
        if (!i) { out.push({ x: r, y: h / 2, r }); return true; }
        const cand = [];
        out.forEach((a, ai) => {
          // resting on the top or bottom edge while touching a
          [r, h - r].forEach(y => { const d = (a.r + r) ** 2 - (y - a.y) ** 2; if (d >= 0) cand.push({ x: a.x + Math.sqrt(d), y, r }); });
          cand.push({ x: a.x + a.r + r, y: a.y, r });
          out.slice(ai + 1).forEach(b => {
            const A = a.r + r, B = b.r + r, L = Math.hypot(b.x - a.x, b.y - a.y); if (L > A + B || !L) return;
            const t = (A * A - B * B + L * L) / (2 * L), q = Math.sqrt(Math.max(0, A * A - t * t)), ux = (b.x - a.x) / L, uy = (b.y - a.y) / L;
            [1, -1].forEach(s => cand.push({ x: a.x + ux * t - s * uy * q, y: a.y + uy * t + s * ux * q, r }));
          });
        });
        const best = cand.filter(fits).sort((a, b) => a.x + a.r - b.x - b.r)[0];
        if (!best) return false;
        out.push(best); return true;
      });
      if (okAll) return out;
    }
    return values.map((_, i) => ({ x: minR + i * minR * 2, y: h / 2, r: minR }));
  }

  C.money = { spendFeel, weekCats, perDay, momCount, packBubbles, CATS, BUDGET_CATS, weekSpend, weeklyHistory, installmentStatus, installmentsSummary, momStatus, payMom, unpayMom, savingsStatus, paySavings, monthlyMargin, monthsBetween, payDays, paysSoon, markFixed, unmarkFixed, togglePay };
})(window.C = window.C || {});
