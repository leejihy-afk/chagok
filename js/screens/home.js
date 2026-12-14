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

  // ---------- to-dos ----------
  const TD = () => C.todos;
  const dayName = k => { const d = D.parseDay(k); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + D.WD[d.getDay()] + ')'; };
  const WD_ORDER = [1, 2, 3, 4, 5, 6, 0];

  function todoCard(st, t) {
    const L = TD().dayList(st, t), yest = D.dayKey(D.addDays(D.parseDay(t), -1));
    const row = x => `<div class="li todo-li"><button class="ck ${x.done ? 'on' : ''}" data-td="${x.todo.id}" aria-label="${x.done ? '체크 취소' : '완료'}">${K.icon('check')}</button>
      <div class="grow"><div class="t-callout ${x.done ? 'td-done' : ''}">${K.esc(x.todo.title)}</div>${TD().isRepeat(x.todo) ? `<div class="t-cap1 c3 td-meta">${K.icon('repeat')}${TD().repeatLabel(x.todo.repeat)}</div>` : ''}</div>
      <button class="icon-btn plain sm" data-tm="${x.todo.id}" aria-label="더보기">${K.icon('dots')}</button></div>`;
    const carry = c => `<div class="carry"><div class="t-cap1 ca">${c.date === yest ? '어제' : dayName(c.date)} 못 한 일</div><div class="t-head" style="margin-top:2px">${K.esc(c.title)}</div>
      <div class="acts2"><button class="btn btn-s btn-secondary" data-keep="${c.id}">오늘 하기</button><button class="btn btn-s btn-tertiary" data-dropc="${c.id}">그만하기</button></div></div>`;
    return `<div class="card glass todo" style="padding-bottom:4px">
      <div class="card-h"><span class="t-cap1 c2">오늘 할 일</span>${L.total ? `<span class="t-cap1 ca">${L.done} / ${L.total}</span>` : ''}</div>
      ${L.carry.map(carry).join('')}
      ${L.items.map(row).join('')}
      <button class="add-row" id="tAdd"><span class="plus">${K.icon('plus')}</span>할 일 추가</button></div>`;
  }

  function todoSheet(existing) {
    const t = todayKey(), tom = D.dayKey(D.addDays(new Date(), 1));
    let date = existing ? existing.date : t;
    let days = existing && TD().isRepeat(existing) ? existing.repeat.slice() : [];
    let mode = days.length === 7 ? 'daily' : days.length ? 'days' : 'none';
    const whenMode = () => date === t ? 'today' : date === tom ? 'tomorrow' : 'pick';
    K.sheet(`<h3 class="t-title2">${existing ? '할 일 수정' : '할 일 추가'}</h3>
      <label class="field"><span class="t-cap1">할 일</span><input id="tt" placeholder="예: 이력서 금융 프로젝트 보완" value="${K.esc(existing ? existing.title : '')}" ${existing ? '' : 'autofocus'}></label>
      <div class="sec" id="whenL"></div><div class="chips" id="when"></div>
      <label class="field" id="pickF" style="margin-top:10px"><span class="t-cap1">날짜</span><input type="date" id="pd" value="${date}"></label>
      <div class="sec">반복</div><div class="chips" id="rep"></div>
      <div class="wdpick" id="wd"></div><div class="hint" id="rh"></div>
      <div class="acts"><button class="btn btn-m btn-tertiary" data-close>취소</button><button class="btn btn-m btn-primary" id="ok">${existing ? '저장' : '추가'}</button></div>`,
    (el, close) => {
      const $ = s => el.querySelector(s);
      const draw = () => {
        const wm = whenMode();
        $('#whenL').textContent = mode === 'none' ? '언제' : '시작하는 날';
        $('#when').innerHTML = [['today', '오늘'], ['tomorrow', '내일'], ['pick', '날짜 고르기']].map(([v, l]) => `<button class="chip ${wm === v ? 'sel' : ''}" data-w="${v}">${l}</button>`).join('');
        $('#pickF').style.display = wm === 'pick' ? '' : 'none';
        $('#rep').innerHTML = [['none', '안 함'], ['daily', '매일'], ['days', '요일 고르기']].map(([v, l]) => `<button class="chip ${mode === v ? 'sel' : ''}" data-r="${v}">${l}</button>`).join('');
        $('#wd').style.display = mode === 'days' ? '' : 'none';
        $('#wd').innerHTML = WD_ORDER.map(d => `<button class="${days.includes(d) ? 'on' : ''}" data-d="${d}">${D.WD[d]}</button>`).join('');
        $('#rh').textContent = mode === 'none' ? '' : mode === 'daily' ? '시작하는 날부터 매일 오늘 할 일에 생겨요.' : '고른 요일마다 오늘 할 일에 자동으로 생겨요.';
        $('#rh').style.display = mode === 'none' ? 'none' : '';
        $('#ok').disabled = !$('#tt').value.trim() || (mode === 'days' && !days.length) || !date;
        el.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { const v = b.dataset.w; if (v === 'today') date = t; else if (v === 'tomorrow') date = tom; else { if (date === t || date === tom) date = D.dayKey(D.addDays(new Date(), 2)); $('#pd').value = date; } draw(); });
        el.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { mode = b.dataset.r; days = mode === 'daily' ? TD().ALL.slice() : mode === 'days' ? (days.length && days.length < 7 ? days : [D.parseDay(date).getDay()]) : []; draw(); });
        el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { const d = +b.dataset.d; days = days.includes(d) ? days.filter(x => x !== d) : days.concat(d); draw(); });
      };
      $('#tt').oninput = () => { $('#ok').disabled = !$('#tt').value.trim() || (mode === 'days' && !days.length) || !date; };
      $('#pd').onchange = () => { date = $('#pd').value; draw(); };
      draw();
      $('#ok').onclick = () => {
        const title = $('#tt').value.trim(); if (!title) return;
        const repeat = mode === 'none' ? null : days;
        C.app.save(s => {
          if (!existing) return TD().add(s, { title, date, repeat });
          const x = s.todos.find(v => v.id === existing.id); if (!x) return;
          x.title = title; x.date = date;
          if (repeat) { x.repeat = [...new Set(repeat)].sort(); delete x.status; }
          else { delete x.repeat; delete x.end; x.status = x.status === 'done' || x.status === 'dropped' ? x.status : 'open'; }
        });
        close(); C.app.refresh(); K.toast(existing ? '수정했어요' : date === t || repeat ? '할 일을 추가했어요' : dayName(date) + '에 추가했어요');
      };
    });
  }

  function todoMenu(id) {
    const st = C.app.st, x = st.todos.find(v => v.id === id); if (!x) return;
    const t = todayKey(), tom = D.dayKey(D.addDays(new Date(), 1)), rep = TD().isRepeat(x);
    const act = fn => { C.app.save(fn); C.app.refresh(); };
    K.sheet(`<h3 class="t-title2" style="margin-bottom:2px">${K.esc(x.title)}</h3><div class="t-cap1 c3" style="margin-bottom:14px">${rep ? TD().repeatLabel(x.repeat) + ' 반복' : '오늘 할 일'}</div>
      <div class="menu">
        <button data-a="tom">${K.icon('arrow')}내일로 미루기<span class="sub">${dayName(tom)}</span></button>
        ${rep ? '' : `<button data-a="date">${K.icon('cal')}날짜 바꾸기</button>`}
        <button data-a="drop">${K.icon('stop')}그만하기<span class="sub">기록엔 남아요</span></button>
        <button data-a="edit">${K.icon('pen')}수정</button>
        <button data-a="del" class="danger">${K.icon('trash')}삭제</button>
      </div>
      <div class="acts"><button class="btn btn-m btn-tertiary btn-block" data-close>닫기</button></div>`,
    (el, close) => el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
      const a = b.dataset.a; close();
      if (a === 'tom') { act(s => TD().postpone(s, id, t, tom)); K.toast('내일로 미뤘어요'); }
      else if (a === 'date') setTimeout(() => C.form.formSheet('날짜 바꾸기', [{ k: 'date', label: '날짜', type: 'date' }], { date: x.date < t ? t : x.date }, v => {
        if (!v.date) return false; act(s => TD().postpone(s, id, t, v.date)); K.toast(dayName(v.date) + '로 옮겼어요');
      }), 280);
      else if (a === 'drop') {
        if (!rep) { act(s => TD().drop(s, id, t)); K.toast('그만했어요'); }
        else setTimeout(() => K.sheet(`<h3 class="t-title2">어떻게 그만할까요?</h3><div class="menu">
            <button data-s="today">${K.icon('stop')}오늘만 그만하기<span class="sub">내일 다시 생겨요</span></button>
            <button data-s="repeat">${K.icon('repeat')}반복 그만하기<span class="sub">오늘부터 안 생겨요</span></button></div>
            <div class="acts"><button class="btn btn-m btn-tertiary btn-block" data-close>닫기</button></div>`,
          (e2, c2) => e2.querySelectorAll('[data-s]').forEach(s2 => s2.onclick = () => { c2(); act(s => TD().drop(s, id, t, s2.dataset.s)); K.toast(s2.dataset.s === 'repeat' ? '반복을 그만했어요' : '오늘은 쉬어가요'); })), 280);
      }
      else if (a === 'edit') setTimeout(() => todoSheet(x), 280);
      else if (a === 'del') { act(s => TD().remove(s, id)); K.toast('삭제했어요'); }
    }));
  }
  C.todoUI = { todoSheet, todoMenu };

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
        ${!night && now.getHours() >= 4 && !st.sleep[t] ? `<div class="card glass tap" id="slRec"><div class="row"><div class="ibox moon">${K.icon('moon')}</div><div class="grow"><div class="t-head">어젯밤 잘 잤어요?</div><div class="t-cap1 c3">잠든 시간과 일어난 시간을 남겨요</div></div><button class="btn btn-s btn-primary">기록</button></div></div>` : ''}
        <div class="card glass">
          <div class="card-h"><span class="t-cap1 c2">오늘 체크</span><span class="t-cap1 ca">${doneN} / 4</span></div>
          <div class="checks">${main.map(c => `<button class="chk ${c.done ? 'done' : ''}" data-chk="${c.id}"><span class="o">${K.icon(c.done ? 'check' : c.icon)}</span>${c.label}</button>`).join('')}</div>
          ${extra.length ? `<div class="divider"></div><div class="extra-checks">${extra.map(c => `<div class="li"><button class="tick ${c.done ? 'done' : ''}" data-x="${c.id}" aria-label="체크">${K.icon('check')}</button><div class="grow"><div class="t-callout ${c.done ? 'done-text' : ''}">${K.esc(c.label)}</div>${c.sub ? `<div class="t-cap1 c3">${K.esc(c.sub)}</div>` : ''}</div></div>`).join('')}</div>` : ''}
        </div>
        ${todoCard(st, t)}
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
      const sl = root.querySelector('#slRec'); if (sl) sl.onclick = () => C.bodyUI.sleepSheet(t);
      const act = fn => { C.app.save(fn); C.app.refresh(); };
      root.querySelectorAll('[data-td]').forEach(b => b.onclick = () => act(s => C.todos.toggle(s, b.dataset.td, t)));
      root.querySelectorAll('[data-tm]').forEach(b => b.onclick = () => todoMenu(b.dataset.tm));
      root.querySelectorAll('[data-keep]').forEach(b => b.onclick = () => act(s => C.todos.keepToday(s, b.dataset.keep, t)));
      root.querySelectorAll('[data-dropc]').forEach(b => b.onclick = () => { act(s => C.todos.drop(s, b.dataset.dropc, t)); K.toast('그만했어요. 기록엔 남아요'); });
      root.querySelector('#tAdd').onclick = () => todoSheet(null);
    },
  };
})(window.C = window.C || {});
