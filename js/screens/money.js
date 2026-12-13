// Money: weekly budget, month flow, installments, mom repayment, savings, spends.
(function (C) {
  const K = C.kit, D = C.dates, M = C.money;
  const won = n => K.fmtWon(n) + '원';
  const CAT_ICON = { 식비: 'bowl', 장보기: 'cart', 카페: 'cup', 쇼핑: 'bag', 교통: 'bus', 생활: 'home2', 기타: 'dots' };
  const todayKey = () => D.dayKey(new Date());

  function spendSheet(existing) {
    let cat = existing ? existing.category : '식비';
    const v = existing || { date: todayKey() };
    K.sheet(`<h3 class="t-title2">${existing ? '지출 수정' : '지출 기록'}</h3>
      <label class="field"><span class="t-cap1">금액 · 원</span><input id="amt" data-money="1" inputmode="numeric" placeholder="0" value="${existing ? K.fmtWon(existing.amount) : ''}" style="font-size:22px;line-height:30px;font-weight:700"></label>
      <div class="chips" style="margin:4px 0 12px">${M.CATS.map(c => `<button class="chip ${c === cat ? 'sel' : ''}" data-c="${c}">${c}</button>`).join('')}</div>
      <div class="hint" id="catHint"></div>
      <label class="field"><span class="t-cap1">메모 · 선택</span><input id="memo" placeholder="예: 점심 김밥" value="${K.esc(v.memo || '')}"></label>
      <label class="field"><span class="t-cap1">날짜</span><input id="dt" type="date" value="${v.date}"></label>
      <div class="acts">${existing ? '<button class="btn btn-m btn-tertiary" data-del>삭제</button>' : '<button class="btn btn-m btn-tertiary" data-close>취소</button>'}<button class="btn btn-m btn-primary" data-save>저장</button></div>`,
    (el, close) => {
      C.form.liveMoney(el);
      const amt = el.querySelector('#amt'); if (!existing) setTimeout(() => amt.focus(), 280);
      const hint = () => { el.querySelector('#catHint').textContent = M.BUDGET_CATS.includes(cat) ? '주간 예산에서 빠져요' : '주간 예산과 따로 계산해요'; };
      hint();
      el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { cat = b.dataset.c; el.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('sel', x === b)); hint(); });
      el.querySelector('[data-save]').onclick = () => {
        const amount = K.num(amt.value);
        if (!amount) { K.toast('금액을 적어주세요'); return; }
        const rec = { amount, category: cat, memo: el.querySelector('#memo').value.trim(), date: el.querySelector('#dt').value || todayKey() };
        C.app.save(s => { if (existing) Object.assign(s.spends.find(x => x.id === existing.id), rec); else s.spends.push(Object.assign({ id: C.store.uid() }, rec)); });
        close(); C.app.refresh(); K.toast(existing ? '수정했어요' : '기록했어요');
      };
      const del = el.querySelector('[data-del]');
      if (del) del.onclick = () => { C.app.save(s => { s.spends = s.spends.filter(x => x.id !== existing.id); }); close(); C.app.refresh(); };
    });
  }

  const spendRow = s => `<div class="li tap" data-sp="${s.id}"><div class="ibox">${K.icon(CAT_ICON[s.category] || 'dots')}</div><div class="grow" style="min-width:0"><div class="t-head ellip">${K.esc(s.memo || s.category)}</div><div class="t-cap1 c3">${s.category} · ${D.short(D.parseDay(s.date))}</div></div><div class="end t-head">−${K.fmtWon(s.amount)}</div></div>`;
  const setupHint = (txt, edit) => `<button class="btn btn-text btn-s" data-edit="${edit}" style="padding:0">${txt}</button>`;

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
    const head = `<div class="card-h"><span class="t-cap1 c2">이번 달 나가는 날 · ${range}</span>${setupHint('관리', 'fixed')}</div>`;
    if (!p.items.length) return `<div class="card glass">${head}<div class="empty-note">설정의 고정 지출에 나가는 날을 넣으면<br>여기에 날짜순으로 보여요</div></div>`;
    const sum = p.remaining ? (p.remainingSum ? won(p.remainingSum) : '') + (p.remainingUnknown ? (p.remainingSum ? ' + ' : '') + '카드값' : '') : '';
    return `<div class="card glass" style="padding-bottom:6px">${head}
      <div class="row" style="margin-bottom:12px;align-items:baseline"><span class="t-title2">${p.remaining ? p.remaining + '건 남았어요' : '이번 달은 다 나갔어요'}</span><span class="t-cap1 c2" style="margin-left:auto">${sum}</span></div>
      ${p.items.length <= 10 ? K.steps(p.items.length, p.doneCount) : K.prog((p.doneCount / p.items.length) * 100)}
      <div style="margin-top:8px">${p.items.map(row).join('')}</div></div>`;
  }

  C.screens.money = {
    tab: true,
    render(st) {
      const now = new Date();
      const wk = M.weekSpend(st.spends, now, st.settings);
      const hist = M.weeklyHistory(st.spends, now, 4);
      const maxH = Math.max(wk.budget, ...hist.map(h => h.used), 1);
      const cyc = D.salaryCycle(now, st.settings.salaryDay);
      const mg = M.monthlyMargin(st, now);
      const inst = M.installmentsSummary(st.installments, now);
      const mom = M.momStatus(st.mom, now);
      const sv = st.savings;
      const svs = M.savingsStatus(sv, now);
      const recent = st.spends.slice().sort((a, b) => b.date.localeCompare(a.date) || 0).slice(0, 3);
      const momItem = M.payDays(st, now).items.find(x => x.kind === 'mom');
      const momPaid = momItem ? momItem.paid : st.mom.paidMonths.includes(D.ym(now));
      const lightNext = inst.changes.find(c => c.monthly < inst.monthlyNow);

      return `<div class="hdr"><h1 class="t-title1">돈</h1><button class="btn btn-s btn-secondary" id="sAdd">${K.icon('plus')}지출</button></div>
        <div class="card glass">
          <div class="card-h"><span class="t-cap1 c2">이번 주 남은 돈</span><span class="t-cap1 c3">월요일에 다시 채워져요</span></div>
          <div class="t-display" style="${wk.remaining < 0 ? 'color:var(--warn)' : ''}">${K.fmtWon(wk.remaining)}<span class="unit">원</span></div>
          <div style="margin:12px 0 6px">${K.prog(wk.budget ? (wk.used / wk.budget) * 100 : 0)}</div>
          <div class="t-cap1 c3">${K.fmtWon(wk.used)}원 썼어요 · 예산 ${K.fmtWon(wk.budget)}원</div>
          <div class="divider"></div>
          <div class="bars">${hist.map((h, i) => `<div class="${i === hist.length - 1 ? 'now' : ''}"><span class="t-cap2 c3">${h.used ? Math.round(h.used / 1000) + 'k' : ''}</span><i style="height:${Math.max(4, (h.used / maxH) * 64)}px"></i><span class="t-cap2 ${i === hist.length - 1 ? 'ca' : 'c3'}">${h.label}</span></div>`).join('')}</div>
        </div>
        ${payCard(st, now)}
        <div class="card glass">
          <div class="card-h"><span class="t-cap1 c2">이번 달 흐름</span><span class="t-cap1 c3">${cyc.start.getMonth() + 1}.${cyc.start.getDate()} – ${cyc.end.getMonth() + 1}.${cyc.end.getDate()}</span></div>
          ${st.profile.salary ? `
          <div class="li" style="padding:6px 0"><span class="t-callout c2">월급</span><span class="end t-callout">${won(mg.salary)}</span></div>
          <div class="li" style="padding:6px 0"><span class="t-callout c2">고정 지출 · 엄마 · 적금</span><span class="end t-callout">−${won(mg.fixed)}</span></div>
          <div class="li" style="padding:6px 0"><span class="t-callout c2">할부</span><span class="end t-callout">−${won(mg.installments)}</span></div>
          <div class="li" style="padding:6px 0"><span class="t-callout c2">생활비 (주간 예산 × 4.3)</span><span class="end t-callout">−${won(mg.living)}</span></div>
          <div class="li" style="padding:6px 0"><span class="t-callout c2">모닝커피</span><span class="end t-callout">−${won(mg.coffee)}</span></div>
          <div class="divider" style="margin:6px 0 10px"></div>
          <div class="row"><span class="t-head">이번 달 여유</span><span class="end t-title2" style="${mg.margin < 0 ? 'color:var(--warn)' : 'color:var(--good)'}">${K.fmtWon(mg.margin)}<span class="unit">원</span></span></div>
          ${!st.fixed.length ? `<div class="hint" style="margin:8px 0 0">${setupHint('고정 지출을 추가하면 더 정확해져요 →', 'fixed')}</div>` : ''}`
          : `<div class="t-callout c3" style="margin-bottom:6px">월급을 입력하면 이번 달 여유를 계산해요.</div>${setupHint('월급 입력하기 →', 'money')}`}
        </div>
        <div class="card glass">
          <div class="card-h"><span class="t-cap1 c2">할부</span>${setupHint(st.installments.length ? '관리' : '추가', 'installments')}</div>
          ${inst.active.length ? `<div class="row" style="margin-bottom:8px"><span class="t-title2">${K.fmtWon(inst.monthlyNow)}<span class="unit">원 / 월</span></span></div>
            ${lightNext ? `<div class="t-callout ca" style="margin-bottom:6px">${K.ymLabel(lightNext.ym)}부터 월 ${K.fmtWon(inst.monthlyNow - lightNext.monthly)}원 가벼워져요</div>` : ''}
            ${inst.active.map(a => `<div class="li"><div class="grow"><div class="t-head">${K.esc(a.inst.name || '할부')}</div><div class="t-cap1 c3">${a.remainingCount}회 남음${a.endYM ? ' · ' + K.ymLabel(a.endYM) + ' 끝' : ''}</div></div><div class="end t-callout">${K.fmtWon(a.monthly)}</div></div>`).join('')}`
          : '<div class="empty-note">진행 중인 할부가 없어요</div>'}
        </div>
        <div class="card glass">
          <div class="card-h"><span class="t-cap1 c2">엄마께 갚기</span>${setupHint(mom.setup ? '수정' : '설정', 'mom')}</div>
          ${mom.setup ? `<div class="row" style="margin-bottom:10px"><span class="t-title2">${Math.round(mom.pct)}<span class="unit">% 갚았어요</span></span><span class="end t-cap1 c3">남은 ${won(st.mom.balance)}</span></div>
            ${K.prog(mom.pct)}
            <div class="t-callout c2" style="margin-top:10px">${mom.done ? '다 갚았어요. 정말 수고했어요.' : K.ymLabel(mom.endYM) + ' 완납 예정 · ' + mom.remainingCount + '번 남음'}</div>
            ${momItem ? `<button class="btn btn-m ${momPaid ? 'btn-tertiary' : 'btn-secondary'} btn-block" id="momPay" style="margin-top:12px">${momPaid ?K.icon('check') + '이번 달 드렸어요' : '이번 달 ' + K.fmtWon(st.mom.payment) + '원 드렸어요'}</button>` : ''}`
          : '<div class="empty-note">남은 금액을 입력하면 완납 예정일을 계산해요</div>'}
        </div>
        <div class="card glass">
          <div class="card-h"><span class="t-cap1 c2">${K.esc(sv.name || '적금')}</span>${setupHint(sv.monthly ? '수정' : '설정', 'savings')}</div>
          ${sv.monthly || sv.balance ? `<div class="t-title2">${K.fmtWon(sv.balance)}<span class="unit">원 모았어요</span></div>
            <div class="t-cap1 c3" style="margin-top:4px">매달 ${sv.day}일 ${K.fmtWon(sv.monthly)}원${sv.end ? ' · 만기 ' + sv.end.replace(/-/g, '.') : ''}</div>
            <div class="t-callout cg" style="margin-top:10px">2027년 말이면 ${won(svs.projectedYearEnd)}이 돼요</div>`
          : '<div class="empty-note">적금을 설정하면 모인 금액이 보여요</div>'}
        </div>
        <div class="card glass" style="padding:4px 16px 8px">
          <div class="card-h" style="margin:12px 0 0"><span class="t-cap1 c2">최근 기록</span><button class="btn btn-text btn-s" data-go="#/money/spends">전체 보기</button></div>
          ${recent.length ? recent.map(spendRow).join('') : '<div class="empty-note">아직 기록이 없어요</div>'}
        </div>`;
    },
    bind(root, st) {
      root.querySelector('#sAdd').onclick = () => spendSheet(null);
      root.querySelectorAll('[data-sp]').forEach(r => r.onclick = () => spendSheet(st.spends.find(s => s.id === r.dataset.sp)));
      root.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => C.settings.EDITORS[b.dataset.edit](C.app.st));
      const mp = root.querySelector('#momPay');
      // mom button and pay-day rows share one toggle, so Home, this card and the mom card always agree
      const toggle = id => { C.app.save(s => { const it = M.payDays(s, new Date()).items.find(x => x.id === id); if (it) M.togglePay(s, it, D.dayKey(new Date())); }); C.app.refresh(); };
      if (mp) mp.onclick = () => toggle('mom');
      root.querySelectorAll('.li[data-pd], .tick[data-pd]').forEach(r => r.onclick = ev => { ev.stopPropagation(); toggle(r.dataset.pd); });
    },
  };

  C.screens.spends = {
    render(st) {
      const by = {};
      st.spends.slice().sort((a, b) => b.date.localeCompare(a.date)).forEach(s => { (by[s.date] = by[s.date] || []).push(s); });
      const days = Object.keys(by);
      return `${K.nav('지출 기록', `<button class="icon-btn plain" id="sAdd" aria-label="지출 추가">${K.icon('plus')}</button>`, '#/money')}
        ${days.length ? days.map(d => `<div class="row sub-h"><span class="t-cap1 c3">${D.short(D.parseDay(d))}</span><span class="end t-cap1 c3">−${K.fmtWon(by[d].reduce((a, s) => a + s.amount, 0))}원</span></div>
          <div class="card glass" style="padding:4px 16px">${by[d].map(spendRow).join('')}</div>`).join('')
        : '<div class="card glass empty-note">아직 기록이 없어요</div>'}`;
    },
    bind(root, st) {
      root.querySelector('#sAdd').onclick = () => spendSheet(null);
      root.querySelectorAll('[data-sp]').forEach(r => r.onclick = () => spendSheet(st.spends.find(s => s.id === r.dataset.sp)));
    },
  };
})(window.C = window.C || {});
