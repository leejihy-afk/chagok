// Home + shared event helpers (C.events).
(function (C) {
  const K = C.kit, D = C.dates;
  const todayKey = () => D.dayKey(new Date());

  // ---------- events ----------
  const KIND = { job: '면접·전형', pilates: '필라테스', etc: '일정' };
  const evTitle = e => e.kind === 'job' ? (e.company || '회사') + ' ' + (e.stage || '') : e.kind === 'pilates' ? '필라테스' : (e.title || '일정');
  const evIcon = e => e.kind === 'job' ? 'brief' : e.kind === 'pilates' ? 'yoga' : 'cal';
  const evWhen = e => { const d = D.parseDay(e.date); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + D.WD[d.getDay()] + ')' + (e.time ? ' ' + e.time : '') + (e.place ? ' · ' + e.place : ''); };
  const ddayLabel = n => n === 0 ? 'D-DAY' : n > 0 ? 'D-' + n : 'D+' + (-n);
  const upcoming = st => st.events.filter(e => e.status !== 'cancelled' && e.status !== 'done' && e.date >= todayKey() && !e.result).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));

  function eventSheet(kind, existing) {
    kind = existing ? existing.kind : kind;
    const fields = [];
    if (!existing) fields.push({ k: 'kind', label: '종류', type: 'select', options: [['job', '면접·전형'], ['pilates', '필라테스 예약'], ['etc', '기타 일정']] });
    const jobF = [{ k: 'company', label: '회사', type: 'text', ph: '회사 이름' }, { k: 'stage', label: '전형', type: 'select', options: C.goals.JOB_KINDS.map(x => [x, x]) }];
    const etcF = [{ k: 'title', label: '일정 이름', type: 'text', ph: '예: 운전면허 학원 상담' }];
    const common = [{ k: 'date', label: '날짜', type: 'date' }, { k: 'time', label: '시간', type: 'time' }];
    const place = [{ k: 'place', label: '장소', type: 'text', ph: '예: 삼성동 · 온라인' }];
    const build = k => (k === 'job' ? jobF : k === 'etc' ? etcF : []).concat(common, k === 'pilates' ? [] : place);
    const vals = Object.assign({ kind: kind || 'job', date: todayKey(), stage: '1차 면접', time: '' }, existing || {});
    const all = fields.concat(build(vals.kind));
    const title = existing ? '일정 수정' : kind === 'pilates' ? '필라테스 예약 추가' : kind === 'job' ? '면접·전형 추가' : '일정 추가';
    C.form.formSheet(title, all, vals, v => {
      const k = v.kind || vals.kind;
      if (!v.date) { K.toast('날짜를 골라주세요'); return false; }
      if (k === 'job' && !v.company) { K.toast('회사 이름을 적어주세요'); return false; }
      C.app.save(s => {
        if (existing) Object.assign(s.events.find(e => e.id === existing.id), v);
        else s.events.push(Object.assign({ id: C.store.uid(), kind: k, status: 'planned', result: null, prep: { items: [], notes: '' } }, v));
      });
      C.app.refresh(); K.toast(existing ? '수정했어요' : '일정을 추가했어요');
    }, {
      bind: el => { const sel = el.querySelector('[data-k="kind"]'); if (sel) sel.onchange = () => { const v = sel.value; el.closest('.sheet').previousSibling.click(); setTimeout(() => eventSheet(v), 280); }; },
      onDelete: existing ? () => { C.app.save(s => { s.events = s.events.filter(e => e.id !== existing.id); }); C.app.refresh(); } : null,
    });
  }
  C.events = { KIND, evTitle, evIcon, evWhen, ddayLabel, upcoming, eventSheet };

  // ---------- home ----------
  function checks(st) {
    const t = todayKey(), now = new Date(), ymNow = D.ym(now), dom = now.getDate();
    const main = [
      { id: 'weight', label: '몸무게', icon: 'scale', done: st.weights[t] != null },
      { id: 'meal', label: '식단', icon: 'bowl', done: C.meal.countMeals(st.meals[t]) > 0 },
      { id: 'read', label: '독서', icon: 'book', done: !!st.reading[t] },
      { id: 'diary', label: '마음일기', icon: 'pen', done: !!st.diary[t] },
    ];
    const extra = [];
    // Pay days: from the due day until checked within this salary cycle; a checked one stays visible for the rest of the day.
    C.money.payDays(st, now).items.filter(x => x.check && x.date <= t && (x.status !== 'done' || x.paidOn === t)).forEach(x => {
      const amt = x.amount ? K.fmtWon(x.amount) + '원' : '';
      const label = x.kind === 'mom' ? '엄마께 ' + amt + ' 드리기' : x.kind === 'sav' ? x.name + ' ' + amt + ' 넣기' : amt ? x.name + ' ' + amt : x.name + ' 결제일';
      const sub = x.status === 'late' ? (+x.date.slice(8)) + '일이었어요' : x.kind !== 'fixed' ? '' : !x.amount ? '금액 확인하고 체크해요' : x.how === 'card' ? '카드 결제' : '계좌 자동이체';
      extra.push({ id: 'pay:' + x.id, label, sub, done: x.status === 'done' });
    });
    st.events.filter(e => e.kind === 'pilates' && e.date === t && e.status !== 'cancelled').forEach(e => extra.push({ id: 'pil:' + e.id, label: '필라테스 다녀왔어요' + (e.time ? ' · ' + e.time : ''), done: e.status === 'done' }));
    return { main, extra };
  }

  function weekStrip(st) {
    const ws = D.weekStart(new Date()), t = todayKey();
    const days = new Set(st.events.filter(e => e.status !== 'cancelled').map(e => e.date));
    return '<div class="week">' + Array.from({ length: 7 }, (_, i) => {
      const d = D.addDays(ws, i), k = D.dayKey(d);
      return `<div class="${k === t ? 'on' : ''} ${days.has(k) ? 'dot' : ''}">${D.WD[d.getDay()]}<b>${d.getDate()}</b></div>`;
    }).join('') + '</div>';
  }

  C.screens.home = {
    tab: true,
    render(st) {
      const now = new Date(), t = todayKey();
      const y = st.diary[D.dayKey(D.addDays(now, -1))];
      const ups = upcoming(st);
      const nextJob = ups.find(e => e.kind === 'job');
      const cheer = C.cheer.pickCheer({ now, yesterdayMood: y ? y.mood : null, nextJobDday: nextJob ? D.dday(now, nextJob.date) : null });
      const { main, extra } = checks(st);
      const doneN = main.filter(c => c.done).length;
      const night = now.getHours() >= 21 && !st.diary[t];
      const ws = C.weight.weightSummary(st.weights, t, st.profile.startWeight, st.weightStages);
      const wk = C.money.weekSpend(st.spends, now, st.settings);
      const next = ups[0];

      const nightCard = `<div class="card glass tap" data-go="#/mind/diary/${t}"><div class="row">${K.blob(3, 40)}<div class="grow"><div class="t-head">오늘 하루는 어땠어요?</div><div class="t-cap1 c3">자기 전에 마음을 남겨봐요</div></div><button class="btn btn-s btn-primary">쓰기</button></div></div>`;

      return `<div class="hdr"><div class="t-cap1 c2">${D.label(now)}</div><div class="acts"><button class="icon-btn glass" data-go="#/settings" aria-label="설정">${K.icon('gear')}</button></div></div>
        <h1 class="t-title1" style="white-space:pre-line;margin:0 0 20px">${K.esc(cheer)}</h1>
        ${night ? nightCard : ''}
        <div class="card glass">
          <div class="card-h"><span class="t-cap1 c2">오늘 체크</span><span class="t-cap1 ca">${doneN} / 4</span></div>
          <div class="checks">${main.map(c => `<button class="chk ${c.done ? 'done' : ''}" data-chk="${c.id}"><span class="o">${K.icon(c.done ? 'check' : c.icon)}</span>${c.label}</button>`).join('')}</div>
          ${extra.length ? `<div class="divider"></div><div class="extra-checks">${extra.map(c => `<div class="li"><button class="tick ${c.done ? 'done' : ''}" data-x="${c.id}" aria-label="체크">${K.icon('check')}</button><div class="grow"><div class="t-callout ${c.done ? 'done-text' : ''}">${K.esc(c.label)}</div>${c.sub ? `<div class="t-cap1 c3">${K.esc(c.sub)}</div>` : ''}</div></div>`).join('')}</div>` : ''}
        </div>
        <div class="card glass">
          <div class="card-h"><span class="t-cap1 c2">다가오는 일정</span><button class="btn btn-text btn-s" id="addEv">${K.icon('plus')}추가</button></div>
          ${weekStrip(st)}
          ${next ? `<div class="row"><div class="ibox">${K.icon(evIcon(next))}</div><div class="grow" style="min-width:0"><div class="t-head ellip">${K.esc(evTitle(next))}</div><div class="t-cap1 c3 ellip">${K.esc(evWhen(next))}</div></div><span class="badge">${ddayLabel(D.dday(now, next.date))}</span></div>
            ${next.kind === 'job' ? `<button class="btn btn-s btn-tertiary" style="margin-top:12px" data-go="#/goals/job/${next.id}">${K.icon('pen')}준비 메모</button>` : ''}
            ${ups.length > 1 ? `<div class="t-cap1 c3" style="margin-top:12px">그 다음 · ${K.esc(evTitle(ups[1]))} ${ddayLabel(D.dday(now, ups[1].date))}</div>` : ''}`
          : '<div class="empty-note">예정된 일정이 없어요<br>면접이나 필라테스 예약을 추가해 보세요</div>'}
        </div>
        <div class="grid2">
          <div class="card glass tap" data-go="#/body"><div class="t-cap1 c2" style="margin-bottom:8px">몸무게</div>
            ${ws ? `<div class="t-title2">${K.fmtKg(ws.current)}<span class="unit">kg</span></div><div class="t-cap1 ${ws.deltaPrev < 0 ? 'cg' : 'c3'}" style="margin-top:2px">${ws.deltaPrev == null ? '첫 기록' : ws.deltaPrev === 0 ? '어제와 같아요' : (ws.deltaPrev < 0 ? '어제보다 ' : '어제보다 ') + K.fmtDelta(ws.deltaPrev)}</div><div class="t-cap1 c3" style="margin-top:8px">목표 ${ws.stage.target}kg까지 ${ws.toTarget.toFixed(1)}</div>`
              : '<div class="t-callout c3">기록이 아직 없어요</div>'}
          </div>
          <div class="card glass tap" data-go="#/money"><div class="t-cap1 c2" style="margin-bottom:8px">이번 주 남은 돈</div>
            <div class="t-title2" style="${wk.remaining < 0 ? 'color:var(--warn)' : ''}">${K.fmtWon(wk.remaining)}<span class="unit">원</span></div>
            <div style="margin:10px 0 6px">${K.prog(wk.budget ? (wk.used / wk.budget) * 100 : 0)}</div>
            <div class="t-cap1 c3">${K.fmtWon(wk.used)} / ${K.fmtWon(wk.budget)}</div>
          </div>
        </div>`;
    },
    bind(root, st) {
      const t = todayKey();
      root.querySelectorAll('[data-chk]').forEach(b => b.onclick = () => {
        const id = b.dataset.chk;
        if (id === 'weight') C.bodyUI.weightSheet(t);
        else if (id === 'meal') C.app.go('#/body/meal/' + t);
        else if (id === 'diary') C.app.go('#/mind/diary/' + t);
        else if (id === 'read') { const on = !C.app.st.reading[t]; C.app.save(s => { if (on) s.reading[t] = true; else delete s.reading[t]; }); C.app.refresh(); if (on) K.toast('오늘도 한 페이지 쌓았어요'); }
      });
      root.querySelectorAll('[data-x]').forEach(b => b.onclick = () => {
        const id = b.dataset.x;
        C.app.save(s => {
          if (id.startsWith('pay:')) { const it = C.money.payDays(s, new Date()).items.find(x => x.id === id.slice(4)); if (it) C.money.togglePay(s, it, todayKey()); }
          else if (id.startsWith('pil:')) { const e = s.events.find(x => x.id === id.slice(4)); e.status = e.status === 'done' ? 'planned' : 'done'; }
        });
        C.app.refresh();
      });
      root.querySelector('#addEv').onclick = () => eventSheet(null);
    },
  };
})(window.C = window.C || {});
