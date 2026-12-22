// Money: weekly budget, month flow, installments, mom repayment, savings, spends.
(function (C) {
  const K = C.kit, D = C.dates, M = C.money;
  const won = n => K.fmtWon(n) + '원';
  const todayKey = () => D.dayKey(new Date());

  const feelDot = s => s.good === true ? '<i class="sq r" title="잘 썼어요"></i>' : s.good === false ? '<i class="sq r" style="background:var(--orange)" title="아쉬워요"></i>' : '<i class="sq r" style="background:var(--off)"></i>';
  const spendRow = s => `<div class="li tap" data-go="#/money/spend/${s.id}">${feelDot(s)}<div class="grow"><div class="t-head ellip">${K.esc(s.memo || s.category)}</div><div class="t-cap1 c3">${s.category} · ${D.short(D.parseDay(s.date))}</div></div><div class="end t-callout">${K.fmtWon(s.amount)}원</div></div>`;
  const setupHint = (txt, edit) => `<button class="btn btn-text btn-s" data-edit="${edit}" style="padding:0;height:20px">${txt}</button>`;

  // ---------- 이번 달 나가는 날 ----------
  function payCard(st, now) {
    const p = M.payDays(st, now);
    const range = `${p.start.getMonth() + 1}.${p.start.getDate()} ~ ${p.end.getMonth() + 1}.${p.end.getDate()}`;
    const row = x => {
      const d = D.parseDay(x.date);
      const right = x.status === 'done' ? `<button class="tick done" data-pd="${x.id}" aria-label="체크 취소">${K.icon('check')}</button>`
        : x.status === 'today' ? `<span class="badge">오늘</span>` : x.status === 'late' ? `<span class="badge w">지났어요</span>` : `<span class="badge n">D-${x.dday}</span>`;
      const sub = (x.amount ? won(x.amount) : '금액은 그달마다 달라요') + (x.how === 'card' ? ' · 카드' : '') + (x.check ? '' : ' · 체크 안 함');
      return `<div class="li pay ${x.status} ${x.check ? 'tap' : ''}" ${x.check ? `data-pd="${x.id}"` : ''}>
        <div class="pay-day"><b>${d.getDate()}</b><span>${D.WD[d.getDay()]}</span></div>
        <div class="grow" style="min-width:0"><div class="t-head ellip">${K.esc(x.name)}</div><div class="t-cap1 c3">${sub}</div></div>${right}</div>`;
    };
    const head = `<div class="card-h"><h2 class="t-head">나가는 날 <span class="t-cap1 c3">${range}</span></h2>${setupHint('관리', 'fixed')}</div>`;
    if (!p.items.length) return `<section class="sect">${head}<div class="empty-note">고정 지출에 나가는 날을 넣으면 날짜순으로 보여요</div></section>`;
    const sum = p.remaining ? (p.remainingSum ? won(p.remainingSum) : '') + (p.remainingUnknown ? (p.remainingSum ? ' + ' : '') + '카드값' : '') : '';
    return `<section class="sect">${head}
      <div class="row" style="margin-bottom:12px;align-items:baseline"><span class="t-callout">${p.remaining ? p.remaining + '건 남았어요' : '이번 달은 다 나갔어요'}</span><span class="t-cap1 c2" style="margin-left:auto">${sum}</span></div>
      ${p.items.length <= 10 ? K.steps(p.items.length, p.doneCount) : K.prog((p.doneCount / p.items.length) * 100)}
      <div style="margin-top:14px">${p.items.map(row).join('')}</div></section>`;
  }

  // ---------- this week in circles ----------
  const TONE = [['var(--text)', 'var(--bg)'], ['var(--orange)', 'var(--dark)'], ['var(--yellow)', 'var(--dark)'], ['var(--off)', 'var(--text)'], ['var(--green)', '#fff']];
  const short = n => n >= 10000 ? (Math.round(n / 1000) / 10).toFixed(1).replace('.0', '') + '만' : n >= 1000 ? (Math.round(n / 100) / 10).toFixed(1).replace('.0', '') + '천' : K.fmtWon(n);
  function bubbles(cats) {
    if (!cats.length) return `<svg class="bubbles" viewBox="0 0 350 180"><circle cx="90" cy="90" r="89" fill="none" stroke="var(--off)" stroke-width="1.5"/><text x="90" y="95" text-anchor="middle" font-size="14" font-weight="500" fill="var(--text3)">아직 쓴 돈이 없어요</text></svg>`;
    const b = M.packBubbles(cats.map(c => c.amount), 350, 180);
    return `<svg class="bubbles" viewBox="0 0 350 180" role="img" aria-label="${cats.map(c => c.cat + ' ' + K.fmtWon(c.amount) + '원').join(', ')}">${b.map((c, i) => {
      const [bg, fg] = TONE[i % 5], t = short(cats[i].amount), fs = Math.max(13, Math.min(46, c.r * 1.55 / Math.max(2.2, t.length * .62)));
      return `<circle cx="${c.x}" cy="${c.y}" r="${c.r}" fill="${bg}"/><text x="${c.x}" y="${c.y + fs * .12}" text-anchor="middle" font-size="${fs}" font-weight="300" letter-spacing="${-fs * .04}" fill="${fg}">${t}</text><text x="${c.x}" y="${c.y + fs * .12 + (c.r > 40 ? 18 : 13)}" text-anchor="middle" font-size="${c.r > 34 ? 12 : 10.5}" font-weight="500" fill="${fg}">${cats[i].cat}</text>`;
    }).join('')}</svg>`;
  }
  function momCard(st, now, momItem) {
    const mom = M.momStatus(st.mom, now);
    if (!mom.setup) return `<section class="sect"><div class="card-h" style="margin:0"><h2 class="t-head">엄마께 갚기</h2>${setupHint('설정', 'mom')}</div></section>`;
    const n = M.momCount(st.mom), cols = n.total <= 20 ? 10 : 12, paid = momItem ? momItem.paid : false;
    return `<div class="card" style="margin:36px 0"><div class="card-h"><h2 class="t-head">엄마께 갚기</h2>${setupHint('수정', 'mom')}</div>
      <div class="row" style="align-items:flex-end;justify-content:space-between;margin-top:18px"><div><div style="display:flex;align-items:flex-start;gap:6px"><span class="mid">${n.paid}</span><span style="font-size:15px;line-height:15px;font-weight:400">/ ${n.total}번</span></div></div>
        ${n.total <= 60 ? `<div class="dots" style="grid-template-columns:repeat(${cols},${n.total > 36 ? 11 : 12}px)">${Array.from({ length: n.total }, (_, i) => `<i class="${i < n.paid ? 'k' : ''}" ${n.total > 36 ? 'style="width:11px;height:11px"' : ''}></i>`).join('')}</div>` : ''}</div>
      ${n.total > 60 ? `<div style="margin-top:14px">${K.prog(mom.pct)}</div>` : ''}
      <div class="t-callout c2" style="margin-top:22px">${mom.done ? '다 갚았어요. 정말 수고했어요.' : `남은 ${won(st.mom.balance)} · ${K.ymLabel(mom.endYM)}이면 끝나요`}</div>
      ${momItem ? `<button class="btn btn-m ${paid ? 'btn-tertiary' : 'btn-primary'} btn-block" id="momPay" style="margin-top:20px">${paid ? K.icon('check') + '이번 달 드렸어요' : '이번 달 ' + K.fmtWon(st.mom.payment) + '원 드렸어요'}</button>` : ''}</div>`;
  }

  C.screens.money = {
    tab: true,
    render(st) {
      const now = new Date();
      const wk = M.weekSpend(st.spends, now, st.settings), hist = M.weeklyHistory(st.spends, now, 4), maxH = Math.max(...hist.map(h => h.used), 1);
      const cyc = D.salaryCycle(now, st.settings.salaryDay), mg = M.monthlyMargin(st, now), inst = M.installmentsSummary(st.installments, now);
      const sv = st.savings, svs = M.savingsStatus(sv, now), feel = M.spendFeel(st.spends, now);
      const recent = st.spends.slice().reverse().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
      const momItem = M.payDays(st, now).items.find(x => x.kind === 'mom');
      const light = inst.changes.find(c => c.monthly < inst.monthlyNow);
      const line = wk.remaining < 0 ? '이번 주 예산을 넘었어요. 월요일에 다시 채워져요' : `하루에 ${K.fmtWon(M.perDay(wk.remaining, now))}원씩 쓸 수 있어요`;
      const mrow = (l, v, strong) => `<div class="row" style="padding:9px 0"><span class="${strong ? 't-head' : 't-callout c2'}">${l}</span><span class="end ${strong ? 't-head' : 't-callout'}">${v}</span></div>`;

      return K.head({ title: '이번 주 남은 돈', action: K.gi('plus', '지출 기록', 'data-go="#/money/spend/new"'), big: K.fmtWon(wk.remaining), unit: '원', line }) + bubbles(M.weekCats(st.spends, now)) + `
        ${feel.good + feel.bad ? `<div class="split"><div style="flex:${feel.good || .001}">잘 썼어요 ${feel.good}</div><div class="b" style="flex:${feel.bad || .001}">아쉬워요 ${feel.bad}</div></div>` : ''}
        ${momCard(st, now, momItem)}
        <section class="sect"><div class="card-h"><h2 class="t-head">최근에 쓴 돈</h2><button class="btn btn-text btn-s" style="height:20px" data-go="#/money/spends">전체 보기</button></div>
          ${recent.length ? recent.map(spendRow).join('') : '<div class="empty-note">+를 눌러 첫 지출을 적어봐요</div>'}</section>
        <section class="sect"><div class="card-h"><h2 class="t-head">한 주에 쓴 돈</h2><span class="t-cap1 c3">예산 ${K.fmtWon(wk.budget)}원</span></div>
          <div class="weeks4">${hist.map((h, i) => `<div class="${i === 3 ? 'now' : ''}"><b style="height:${38 + h.used / maxH * 58}px">${h.used ? short(h.used) : '0'}<br>${h.label}</b></div>`).join('')}</div></section>
        ${payCard(st, now)}
        <section class="sect"><div class="card-h"><h2 class="t-head">이번 달 흐름 <span class="t-cap1 c3">${cyc.start.getMonth() + 1}.${cyc.start.getDate()} ~ ${cyc.end.getMonth() + 1}.${cyc.end.getDate()}</span></h2>${setupHint(st.profile.salary ? '수정' : '월급 입력', 'money')}</div>
          ${st.profile.salary ? mrow('월급', won(mg.salary)) + mrow('고정 지출 · 엄마 · 적금', '−' + won(mg.fixed)) + mrow('할부', '−' + won(mg.installments)) + mrow('생활비', '−' + won(mg.living)) + mrow('모닝커피', '−' + won(mg.coffee)) + '<div class="divider" style="margin:12px 0"></div>' + mrow('이번 달 여유', `<span style="${mg.margin < 0 ? 'color:var(--warn)' : ''}">${won(mg.margin)}</span>`, 1)
            : '<div class="empty-note">월급을 넣으면 이번 달 여유를 계산해요</div>'}</section>
        <section class="sect"><div class="card-h"><h2 class="t-head">할부</h2>${setupHint(st.installments.length ? '관리' : '추가', 'installments')}</div>
          ${inst.active.length ? `<div class="t-display" style="font-size:36px;line-height:44px">${K.fmtWon(inst.monthlyNow)}<span class="unit" style="font-size:15px;letter-spacing:0">원 / 월</span></div>
            ${light ? `<p class="t-callout c2" style="margin:6px 0">${K.ymLabel(light.ym)}부터 월 ${K.fmtWon(inst.monthlyNow - light.monthly)}원 가벼워져요</p>` : ''}
            ${inst.active.map(a => `<div class="li"><div class="grow"><div class="t-head ellip">${K.esc(a.inst.name || '할부')}</div><div class="t-cap1 c3">${a.remainingCount}번 남음${a.endYM ? ' · ' + K.ymLabel(a.endYM) + ' 끝' : ''}</div></div><div class="end t-callout">${K.fmtWon(a.monthly)}원</div></div>`).join('')}`
          : '<div class="empty-note">진행 중인 할부가 없어요</div>'}</section>
        <section class="sect"><div class="card-h"><h2 class="t-head">${K.esc(sv.name || '적금')}</h2>${setupHint(sv.monthly ? '수정' : '설정', 'savings')}</div>
          ${sv.monthly || sv.balance ? `<div class="t-display" style="font-size:36px;line-height:44px">${K.fmtWon(sv.balance)}<span class="unit" style="font-size:15px;letter-spacing:0">원</span></div>
            <p class="t-callout c2" style="margin-top:6px">매달 ${sv.day}일 ${K.fmtWon(sv.monthly)}원 · 2027년 말이면 ${won(svs.projectedYearEnd)}</p>` : '<div class="empty-note">적금을 설정하면 모인 금액이 보여요</div>'}</section>`;
    },
    bind(root) {
      root.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => C.settings.EDITORS[b.dataset.edit](C.app.st));
      const mp = root.querySelector('#momPay');
      // mom button and pay-day rows share one toggle, so Home, this card and the mom card always agree
      const toggle = id => { C.app.save(s => { const it = M.payDays(s, new Date()).items.find(x => x.id === id); if (it) M.togglePay(s, it, D.dayKey(new Date())); }); C.app.refresh(); };
      if (mp) mp.onclick = () => toggle('mom');
      root.querySelectorAll('.li[data-pd], .tick[data-pd]').forEach(r => r.onclick = ev => { ev.stopPropagation(); toggle(r.dataset.pd); });
    },
  };

  // ---------- record: spending ----------
  function spendLine(st, f, ex) {
    if (!M.BUDGET_CATS.includes(f.cat)) return '주간 예산과 따로 계산해요';
    if (f.date < D.dayKey(D.weekStart(new Date()))) return '그 주의 예산에서 계산해요';
    const left = M.weekSpend(st.spends.filter(x => !ex || x.id !== ex.id), new Date(), st.settings).remaining - (+f.v || 0);
    return left < 0 ? `이번 주 예산을 ${K.fmtWon(-left)}원 넘어요` : `쓰고 나면 ${K.fmtWon(left)}원 남아요`;
  }
  C.screens.spend = {
    cta: true,
    render(st, p) {
      const ex = st.spends.find(x => x.id === p.id);
      const f = C.app.draft.spend || (C.app.draft.spend = ex ? { v: String(ex.amount), cat: ex.category, good: ex.good, memo: ex.memo || '', date: ex.date } : { v: '', cat: '식비', good: undefined, memo: '', date: todayKey() });
      const n = +f.v || 0, line = spendLine(st, f, ex);
      return K.head({ title: ex ? '지출 수정' : '지출 기록', action: K.gi('close', '닫기', 'data-back="#/money"'), big: K.fmtWon(n), unit: '원', line, cls: n ? '' : 'dim', right: ex ? '<button class="btn btn-danger btn-s" id="del" style="height:22px">지우기</button>' : '' }) + `
        <div class="ask"><h2>어디에 썼어요?</h2><div class="cats">${M.CATS.map(c => `<button class="chip ${c === f.cat ? 'sel' : ''}" data-c="${c}" aria-pressed="${c === f.cat}">${c}</button>`).join('')}</div></div>
        <div class="ask inline"><h2>어떤 소비였어요?</h2><div class="chips"><button class="chip ${f.good === true ? 'sel' : ''}" data-g="1" aria-pressed="${f.good === true}">잘 썼어요</button><button class="chip b ${f.good === false ? 'sel' : ''}" data-g="0" aria-pressed="${f.good === false}">아쉬워요</button></div></div>
        <div class="meta2"><input class="line-in" id="memo" placeholder="메모 남기기" aria-label="메모" value="${K.esc(f.memo)}"><input class="line-in" id="dt" type="date" aria-label="날짜" value="${f.date}" max="${todayKey()}"></div>
        ${K.padPanel(false, `<button class="btn btn-l btn-primary btn-block" id="save" ${n ? '' : 'disabled'}>${ex ? '저장' : '기록하기'}</button>`)}`;
    },
    bind(root, st, p) {
      const f = C.app.draft.spend, ex = st.spends.find(x => x.id === p.id), $ = q => root.querySelector(q);
      root.querySelectorAll('[data-key]').forEach(b => b.onclick = () => { f.v = C.keypad.press(f.v, b.dataset.key, { max: 8 }); C.app.refresh(); });
      root.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { f.cat = b.dataset.c; C.app.refresh(); });
      root.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { const v = b.dataset.g === '1'; f.good = f.good === v ? undefined : v; C.app.refresh(); });
      $('#memo').oninput = ev => { f.memo = ev.target.value; };
      $('#dt').onchange = ev => { f.date = ev.target.value || todayKey(); $('#line').textContent = spendLine(st, f, ex); }; // no re-render: iOS would close its date wheel
      $('#save').onclick = () => {
        const rec = { amount: +f.v, category: f.cat, memo: f.memo.trim(), date: f.date };
        C.app.save(s => {
          let x = ex && s.spends.find(v => v.id === ex.id);
          if (x) Object.assign(x, rec); else { x = Object.assign({ id: C.store.uid() }, rec); s.spends.push(x); }
          if (typeof f.good === 'boolean') x.good = f.good; else delete x.good;
        });
        K.toast(ex ? '수정했어요' : '기록했어요'); C.app.back('#/money');
      };
      const del = $('#del'); if (del) del.onclick = () => { C.app.save(s => { s.spends = s.spends.filter(x => x.id !== ex.id); }); K.toast('지웠어요'); C.app.back('#/money'); };
    },
  };

  C.screens.spends = {
    render(st) {
      const by = {};
      st.spends.slice().reverse().sort((a, b) => b.date.localeCompare(a.date)).forEach(s => { (by[s.date] = by[s.date] || []).push(s); });
      const days = Object.keys(by);
      return `${K.nav('쓴 돈 전체', K.gi('plus', '지출 기록', 'data-go="#/money/spend/new"'), '#/money')}
        ${days.length ? days.map(d => `<div class="row sub-h"><h2 class="t-head">${D.short(D.parseDay(d))}</h2><span class="end t-callout c3">${K.fmtWon(by[d].reduce((a, s) => a + s.amount, 0))}원</span></div>${by[d].map(spendRow).join('')}`).join('')
        : '<div class="empty-note">아직 기록이 없어요</div>'}`;
    },
  };
})(window.C = window.C || {});
