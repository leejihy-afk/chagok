// Goals: list, job detail + prep memo, books, generic goal detail/editor.
(function (C) {
  const K = C.kit, D = C.dates, G = C.goals;
  const todayKey = () => D.dayKey(new Date());
  const won = n => K.fmtWon(n) + '원';
  let filter = 'all';
  const quarterOf = d => Math.floor(d.getMonth() / 3) + 1;
  const curQuarter = () => { const n = new Date(); return n.getFullYear() < 2027 ? 1 : quarterOf(n); };
  const goalRoute = g => g.route || (g.link === 'weight' || g.link === 'pilates' ? '#/body' : g.link === 'mom' || g.link === 'savings' ? '#/money' : '#/goals/item/' + g.id);

  // ---------- per-goal summary ----------
  function summary(g, st) {
    const now = new Date(), p = G.goalProgress(g, st, now);
    let sub = g.note || '', value = Math.round(p.pct) + '%', bar = K.prog(p.pct), badge = '';
    if (g.link === 'job') {
      const js = G.jobStage(st.events);
      sub = js.event ? '지금 · ' + (js.event.company || '') + ' ' + js.event.stage : '지원 중';
      value = g.due ? C.events.ddayLabel(D.dday(now, g.due)) : ''; bar = K.steps((g.stages || G.JOB_STAGES).length, js.index + 1);
    } else if (g.link === 'weight') {
      const s = p.summary;
      sub = s ? K.fmtKg(s.current) + 'kg → ' + s.stage.target + 'kg' + (s.stage.due ? ' · ' + (D.parseDay(s.stage.due).getMonth() + 1) + '월까지' : '') : '몸무게를 기록해 주세요';
    } else if (g.link === 'pilates') {
      sub = '이번 주'; value = p.value + ' / ' + g.countTarget + '회'; bar = K.steps(g.countTarget, p.value);
    } else if (g.link === 'books') {
      const cur = st.books.find(b => !b.finished);
      sub = cur ? '읽는 중 · ' + cur.title : '읽을 책을 골라봐요'; value = p.value + ' / ' + g.countTarget + '권';
    } else if (g.link === 'mom') {
      const m = C.money.momStatus(st.mom, now);
      sub = m.setup ? (m.done ? '다 갚았어요' : K.ymLabel(m.endYM) + ' 완납 예정') : '설정에서 금액을 입력해요';
    } else if (g.link === 'savings') {
      sub = won(st.savings.balance || 0) + (g.target ? ' / ' + won(g.target) : ''); value = Math.round(p.pct) + '%';
    } else if (g.type === 'check') {
      value = ''; bar = ''; badge = g.done ? '<span class="badge g">완료</span>' : '<span class="badge n">' + K.esc(g.note ? '준비 중' : '진행 중') + '</span>';
    } else if (g.type === 'stage') {
      const st2 = g.stages || [];
      sub = (g.note ? g.note + ' · ' : '') + '지금 · ' + (st2[g.stageIndex || 0] || ''); value = ''; bar = K.steps(st2.length, (g.stageIndex || 0) + 1);
    } else if (g.type === 'count') {
      value = p.value + ' / ' + g.countTarget + '회'; sub = sub || ({ week: '이번 주', month: '이번 달', year: '올해' }[g.per] || '');
    } else if (g.type === 'number') {
      value = (g.current == null ? '–' : g.current) + (g.unit ? g.unit : '') + ' / ' + g.target + (g.unit || '');
    }
    return { p, sub, value, bar, badge };
  }

  const goalRow = (g, st) => {
    const s = summary(g, st);
    return `<div class="li tap" data-goal="${g.id}" style="align-items:flex-start"><div class="ibox">${K.icon(g.icon || 'target')}</div>
      <div class="grow" style="min-width:0"><div class="row" style="gap:6px"><span class="t-head ellip">${K.esc(g.title)}</span>${s.badge}<span class="t-cap1 c2" style="margin-left:auto;flex:none;padding-left:8px">${s.value}</span></div>
      <div class="t-cap1 c3 ellip" style="margin:2px 0 8px">${K.esc(s.sub)}</div>${s.bar}</div></div>`;
  };

  C.screens.goals = {
    tab: true,
    render(st) {
      const now = new Date(), yp = G.yearProgress(now.getFullYear() < 2027 ? new Date(2027, 0, 1) : now);
      const pre = now.getFullYear() < 2027;
      const q = curQuarter();
      const active = st.goals.filter(g => g.status !== 'done');
      const list = filter === 'done' ? st.goals.filter(g => g.status === 'done') : filter === 'q' ? active.filter(g => g.quarter === q) : active;
      const focus = active.filter(g => g.quarter === q).map(g => g.title);
      return `<div class="hdr"><h1 class="t-title1">목표</h1><button class="btn btn-s btn-secondary" id="gAdd">${K.icon('plus')}목표 추가</button></div>
        <div class="card glass tap" id="motto"><div class="row" style="align-items:center">
          <div class="grow"><div class="t-cap1 c3">2027 · 올해의 한 문장</div><div class="t-title2" style="margin:4px 0 8px">${K.esc(st.settings.motto)}</div>
          <div class="t-cap1 c2">${pre ? '2027년까지 ' + D.dday(now, '2027-01-01') + '일' : '올해의 ' + Math.round(yp.pct) + '% 지났어요'}</div></div>
          <div style="position:relative">${K.ring(pre ? 0 : yp.pct, 60)}<span class="t-cap2" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:700">${pre ? 'D-' + D.dday(now, '2027-01-01') : Math.round(yp.pct) + '%'}</span></div></div>
          ${focus.length ? `<div class="divider"></div><div class="t-cap1 c3" style="margin-bottom:6px">${q}분기 집중</div><div class="chips">${focus.map(f => `<span class="chip sel" style="cursor:default">${K.esc(f)}</span>`).join('')}</div>` : ''}
        </div>
        <div class="chips" style="margin:4px 0 12px">${[['all', '전체'], ['q', q + '분기'], ['done', '완료']].map(([v, l]) => `<button class="chip ${filter === v ? 'sel' : ''}" data-f="${v}">${l}</button>`).join('')}</div>
        <div class="card glass" style="padding:4px 16px">${list.length ? list.map(g => goalRow(g, st)).join('') : `<div class="empty-note">${filter === 'done' ? '완료한 목표가 여기에 모여요' : '목표가 없어요'}</div>`}</div>`;
    },
    bind(root, st) {
      root.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { filter = b.dataset.f; C.app.refresh(); });
      root.querySelectorAll('[data-goal]').forEach(r => r.onclick = () => { const g = st.goals.find(x => x.id === r.dataset.goal); C.app.go(goalRoute(g)); });
      root.querySelector('#gAdd').onclick = () => goalEditor(null, 'count');
      root.querySelector('#motto').onclick = () => C.settings.EDITORS.motto(C.app.st);
    },
  };

  // ---------- goal editor ----------
  const ICON_OPTS = [['target', '과녁'], ['book', '책'], ['lang', '말풍선'], ['car', '자동차'], ['coin', '동전'], ['yoga', '운동'], ['spark', '반짝'], ['flag', '깃발'], ['leaf', '잎'], ['pen', '펜'], ['cal', '달력'], ['brief', '가방']];
  const TYPES = [['number', '숫자형'], ['count', '횟수형'], ['stage', '단계형'], ['check', '체크형']];
  const TYPE_HINT = { number: '저축 금액처럼 시작값 → 목표값', count: '영어 공부 주 3회처럼 횟수', stage: '운전면허 학과 → 기능 → 도로주행처럼 단계', check: '한 번에 끝나는 일' };
  function goalEditor(existing, type) {
    type = existing ? existing.type : type;
    const linked = existing && existing.link;
    const f = [{ k: 'title', label: '목표 이름', type: 'text', ph: '예: 영어 강의 듣기' }];
    if (!linked) {
      if (type === 'number') f.push({ k: 'start', label: '시작값', type: 'num' }, { k: 'target', label: '목표값', type: 'num' }, { k: 'current', label: '지금 값', type: 'num' }, { k: 'unit', label: '단위', type: 'text', ph: '예: 원, kg, 점' });
      if (type === 'count') f.push({ k: 'countTarget', label: '목표 횟수', type: 'num' }, { k: 'per', label: '기준', type: 'select', options: [['week', '매주'], ['month', '매달'], ['year', '올해']] });
      if (type === 'stage') f.push({ k: 'stagesText', label: '단계 (쉼표로 구분)', type: 'text', ph: '학과, 기능, 도로주행, 합격' });
    } else if (existing.link === 'pilates' || existing.link === 'books') f.push({ k: 'countTarget', label: '목표 횟수', type: 'num' });
    else if (existing.link === 'savings') f.push({ k: 'target', label: '목표 금액', unit: '원', type: 'num', money: 1 });
    f.push({ k: 'icon', label: '아이콘', type: 'select', options: ICON_OPTS }, { k: 'quarter', label: '집중 분기', type: 'select', options: [['', '없음'], ['1', '1분기'], ['2', '2분기'], ['3', '3분기'], ['4', '4분기']] }, { k: 'due', label: '기한 (선택)', type: 'date' }, { k: 'note', label: '메모 (선택)', type: 'text' });
    const vals = Object.assign({ icon: 'target', per: 'week', countTarget: 3, start: 0, quarter: '' }, existing || {}, existing && existing.stages ? { stagesText: existing.stages.join(', ') } : {}, existing ? { quarter: existing.quarter || '' } : {});
    const top = existing ? '' : `<div class="chips" style="margin-bottom:6px">${TYPES.map(([v, l]) => `<button class="chip ${v === type ? 'sel' : ''}" data-ty="${v}">${l}</button>`).join('')}</div><div class="hint" style="margin:0 0 12px 2px">${TYPE_HINT[type]}</div>`;
    C.form.formSheet(existing ? '목표 수정' : '목표 추가', f, vals, v => {
      if (!v.title) { K.toast('목표 이름을 적어주세요'); return false; }
      const rec = { title: v.title, icon: v.icon, quarter: v.quarter ? +v.quarter : null, due: v.due || null, note: v.note || '' };
      if ('start' in v) Object.assign(rec, { start: v.start || 0, target: v.target, current: v.current == null ? v.start || 0 : v.current, unit: v.unit || '' });
      if ('countTarget' in v) rec.countTarget = v.countTarget || 1;
      if ('per' in v) rec.per = v.per;
      if ('target' in v && !('start' in v)) rec.target = v.target;
      if ('stagesText' in v) { const s = v.stagesText.split(',').map(x => x.trim()).filter(Boolean); if (s.length < 2) { K.toast('단계를 2개 이상 적어주세요'); return false; } rec.stages = s; }
      if (type === 'number' && !linked && !v.target) { K.toast('목표값을 적어주세요'); return false; }
      C.app.save(s => {
        if (existing) Object.assign(s.goals.find(g => g.id === existing.id), rec);
        else s.goals.push(Object.assign({ id: C.store.uid(), type, status: 'active', stageIndex: 0, done: false, log: [] }, rec));
      });
      C.app.refresh(); K.toast(existing ? '수정했어요' : '목표를 추가했어요');
    }, {
      top,
      bind: el => el.querySelectorAll('[data-ty]').forEach(b => b.onclick = () => { el.previousSibling.click(); setTimeout(() => goalEditor(null, b.dataset.ty), 280); }),
      onDelete: existing ? () => {
        setTimeout(() => K.sheet(`<h3 class="t-title2">이 목표를 지울까요?</h3><p class="t-body c2" style="margin-bottom:16px">다 이룬 목표라면 지우지 말고 '완료로 보관'을 눌러주세요.</p><div class="acts"><button class="btn btn-m btn-tertiary" data-close>취소</button><button class="btn btn-m btn-primary" data-ok style="background:var(--warn)">삭제</button></div>`,
          (el2, close2) => { el2.querySelector('[data-ok]').onclick = () => { C.app.save(s => { s.goals = s.goals.filter(g => g.id !== existing.id); }); close2(); C.app.go('#/goals'); }; }), 280);
      } : null,
    });
  }
  C.goalsUI = { goalEditor };

  // ---------- generic goal detail ----------
  C.screens.goal = {
    render(st, p) {
      const g = st.goals.find(x => x.id === p.id);
      if (!g) return K.nav('목표', '', '#/goals') + '<div class="card glass empty-note">목표를 찾을 수 없어요</div>';
      const s = summary(g, st);
      let body = '';
      if (g.type === 'check') body = `<button class="btn btn-l ${g.done ? 'btn-tertiary' : 'btn-primary'} btn-block" id="chk">${g.done ? K.icon('check') + '완료했어요' : '완료로 표시하기'}</button>`;
      if (g.type === 'number') body = `<button class="btn btn-l btn-secondary btn-block" id="num">지금 값 업데이트</button>`;
      if (g.type === 'stage') body = `<div class="card glass" style="padding:4px 16px">${(g.stages || []).map((x, i) => `<div class="li tap" data-st="${i}"><button class="tick ${i <= (g.stageIndex || 0) ? 'done' : ''}">${K.icon('check')}</button><div class="grow t-head ${i <= (g.stageIndex || 0) ? '' : 'c3'}">${K.esc(x)}</div>${i === (g.stageIndex || 0) ? '<span class="badge">지금</span>' : ''}</div>`).join('')}</div><p class="hint">지금 단계를 눌러서 바꿔요.</p>`;
      if (g.type === 'count') {
        const did = (g.log || []).includes(todayKey());
        const recent = (g.log || []).slice().sort().reverse().slice(0, 10);
        body = `<button class="btn btn-l ${did ? 'btn-tertiary' : 'btn-primary'} btn-block" id="log">${did ? K.icon('check') + '오늘 했어요' : '오늘 했어요'}</button>
          ${recent.length ? `<div class="t-cap1 c3 sub-h">최근 기록</div><div class="card glass" style="padding:4px 16px">${recent.map(k => `<div class="li"><div class="grow t-callout">${D.label(D.parseDay(k))}</div></div>`).join('')}</div>` : ''}`;
      }
      return `${K.nav(g.title, `<button class="icon-btn plain" id="edit" aria-label="수정">${K.icon('pen')}</button>`, '#/goals')}
        <div class="card glass"><div class="row"><div class="ibox">${K.icon(g.icon || 'target')}</div><div class="grow"><div class="t-cap1 c3">${K.esc(s.sub)}</div><div class="t-title2">${s.value || (g.done ? '완료' : '진행 중')}</div></div>${g.due ? `<span class="badge">${C.events.ddayLabel(D.dday(new Date(), g.due))}</span>` : ''}</div>
        ${s.bar ? `<div style="margin-top:12px">${s.bar}</div>` : ''}</div>
        ${body}
        <button class="btn btn-m btn-text btn-block" id="arch" style="margin-top:16px">${g.status === 'done' ? '다시 진행 중으로' : '완료로 보관하기'}</button>`;
    },
    bind(root, st, p) {
      const g = st.goals.find(x => x.id === p.id); if (!g) return;
      const upd = fn => { C.app.save(s => fn(s.goals.find(x => x.id === g.id))); C.app.refresh(); };
      root.querySelector('#edit').onclick = () => goalEditor(g);
      root.querySelector('#arch').onclick = () => { upd(x => { x.status = x.status === 'done' ? 'active' : 'done'; }); K.toast(g.status === 'done' ? '다시 시작해요' : '완료로 보관했어요. 수고했어요!'); };
      const q = s => root.querySelector(s);
      if (q('#chk')) q('#chk').onclick = () => upd(x => { x.done = !x.done; });
      if (q('#log')) q('#log').onclick = () => upd(x => { x.log = x.log || []; const t = todayKey(); x.log = x.log.includes(t) ? x.log.filter(d => d !== t) : x.log.concat(t); });
      if (q('#num')) q('#num').onclick = () => C.form.formSheet('지금 값', [{ k: 'current', label: '지금 값' + (g.unit ? ' · ' + g.unit : ''), type: 'num' }], g, v => upd(x => { x.current = v.current; }));
      root.querySelectorAll('[data-st]').forEach(r => r.onclick = () => upd(x => { x.stageIndex = +r.dataset.st; }));
    },
  };

  // ---------- job detail ----------
  const RESULT = [['pass', '통과'], ['fail', '불합격'], ['wait', '대기']];
  C.screens.job = {
    render(st) {
      const g = st.goals.find(x => x.link === 'job') || { due: '2027-04-30', stages: G.JOB_STAGES };
      const now = new Date(), t = todayKey();
      const js = G.jobStage(st.events);
      const jobs = st.events.filter(e => e.kind === 'job' && e.status !== 'cancelled');
      const ups = jobs.filter(e => e.date >= t && !e.result).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
      const past = jobs.filter(e => e.date < t || e.result).sort((a, b) => b.date.localeCompare(a.date));
      const due = D.parseDay(g.due);
      return `${K.nav('이직 성공', `<span class="badge">${C.events.ddayLabel(D.dday(now, g.due))}</span>`, '#/goals')}
        <div class="card glass">
          <div class="t-cap1 c3">${due.getMonth() + 1}월 ${due.getDate()}일까지 · 지금 가장 앞선 단계</div>
          <div class="t-title2" style="margin:4px 0 12px">${js.event ? K.esc((js.event.company || '') + ' · ' + js.event.stage) : '지원하는 중'}</div>
          ${K.steps(4, js.index + 1)}
          <div style="display:grid;grid-template-columns:repeat(4,1fr);margin-top:6px">${G.JOB_STAGES.map((x, i) => `<span class="t-cap2 ${i <= js.index ? 'ca' : 'c3'}">${x}</span>`).join('')}</div>
        </div>
        <div class="row sub-h"><span class="t-cap1 c3">다가오는 일정</span><button class="btn btn-text btn-s end" id="add">${K.icon('plus')}추가</button></div>
        ${ups.length ? ups.map(e => `<div class="card glass"><div class="row"><span class="badge">${C.events.ddayLabel(D.dday(now, e.date))}</span><div class="grow" style="min-width:0"><div class="t-head ellip">${K.esc(C.events.evTitle(e))}</div><div class="t-cap1 c3 ellip">${K.esc(C.events.evWhen(e))}</div></div><button class="icon-btn plain" data-ed="${e.id}" aria-label="수정">${K.icon('dots')}</button></div>
            <button class="btn btn-s btn-tertiary" style="margin-top:12px" data-go="#/goals/job/${e.id}">${K.icon('pen')}준비 메모${e.prep && e.prep.items.length ? ' · ' + e.prep.items.filter(i => i.done).length + '/' + e.prep.items.length : ''}</button></div>`).join('')
          : '<div class="card glass empty-note">면접이나 전형 일정이 잡히면 추가해 주세요</div>'}
        ${past.length ? `<div class="t-cap1 c3 sub-h">지난 일정</div><div class="card glass" style="padding:4px 16px">${past.map(e => `<div class="li"><div class="grow tap" data-ed="${e.id}" style="min-width:0"><div class="t-head ellip">${K.esc(C.events.evTitle(e))}</div><div class="t-cap1 c3">${D.short(D.parseDay(e.date))}</div></div>
            <div class="chips end" style="flex-wrap:nowrap">${RESULT.map(([v, l]) => `<button class="chip ${e.result === v ? 'sel' : ''}" data-res="${e.id}:${v}" style="height:26px;padding:0 8px">${l}</button>`).join('')}</div></div>`).join('')}</div>` : ''}`;
    },
    bind(root, st) {
      root.querySelector('#add').onclick = () => C.events.eventSheet('job');
      root.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => C.events.eventSheet('job', st.events.find(e => e.id === b.dataset.ed)));
      root.querySelectorAll('[data-res]').forEach(b => b.onclick = () => {
        const [id, v] = b.dataset.res.split(':');
        C.app.save(s => { const e = s.events.find(x => x.id === id); e.result = e.result === v ? null : v; });
        C.app.refresh();
      });
    },
  };

  C.screens.prep = {
    render(st, p) {
      const e = st.events.find(x => x.id === p.id);
      if (!e) return K.nav('준비 메모', '', '#/goals/job') + '<div class="card glass empty-note">일정을 찾을 수 없어요</div>';
      const prep = e.prep || { items: [], notes: '' };
      return `${K.nav('준비 메모', '', '#/goals/job')}
        <div class="t-title2">${K.esc(C.events.evTitle(e))}</div><div class="t-cap1 c3" style="margin:2px 0 16px">${K.esc(C.events.evWhen(e))} · ${C.events.ddayLabel(D.dday(new Date(), e.date))}</div>
        <div class="card glass">
          <div class="card-h"><span class="t-cap1 c2">준비할 것</span><span class="t-cap1 ca">${prep.items.filter(i => i.done).length} / ${prep.items.length}</span></div>
          ${prep.items.map((it, i) => `<div class="li" style="padding:8px 0"><button class="tick ${it.done ? 'done' : ''}" data-tk="${i}">${K.icon('check')}</button><div class="grow t-callout ${it.done ? 'c3' : ''}">${K.esc(it.t)}</div><button class="icon-btn plain" data-rm="${i}" aria-label="지우기" style="width:32px;height:32px">${K.icon('trash')}</button></div>`).join('')}
          <div class="entry-row" style="margin:8px 0 0"><label class="field"><input id="newItem" placeholder="예: 금융 프로젝트 사례 정리"></label><button class="btn btn-m btn-secondary" id="addItem">추가</button></div>
        </div>
        <label class="field"><span class="t-cap1">예상 질문과 내 답변</span><textarea id="notes" rows="10" placeholder="Q. 왜 이직하려고 하나요?\nA. ">${K.esc(prep.notes || '')}</textarea></label>
        <p class="hint">적는 대로 저장돼요.</p>`;
    },
    bind(root, st, p) {
      const e = st.events.find(x => x.id === p.id); if (!e) return;
      const upd = (fn, re = true) => { C.app.save(s => { const x = s.events.find(v => v.id === p.id); x.prep = x.prep || { items: [], notes: '' }; fn(x.prep); }); if (re) C.app.refresh(); };
      const add = () => { const i = root.querySelector('#newItem'); const t = i.value.trim(); if (!t) return; upd(pr => pr.items.push({ t, done: false })); setTimeout(() => { const n = document.querySelector('#newItem'); if (n) n.focus(); }, 50); };
      root.querySelector('#addItem').onclick = add;
      root.querySelector('#newItem').onkeydown = ev => { if (ev.key === 'Enter') add(); };
      root.querySelectorAll('[data-tk]').forEach(b => b.onclick = () => upd(pr => { pr.items[+b.dataset.tk].done = !pr.items[+b.dataset.tk].done; }));
      root.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => upd(pr => pr.items.splice(+b.dataset.rm, 1)));
      let timer; root.querySelector('#notes').oninput = ev => { clearTimeout(timer); const v = ev.target.value; timer = setTimeout(() => upd(pr => { pr.notes = v; }, false), 400); };
    },
  };

  // ---------- books ----------
  // Years that get a shelf: 2026 and 2027, the current year, plus any year a book was finished in.
  const shelfYears = st => {
    const ys = new Set([2026, 2027, new Date().getFullYear()]);
    st.books.forEach(b => { if (b.finished && /^\d{4}/.test(b.month || '')) ys.add(+b.month.slice(0, 4)); });
    return [...ys].sort();
  };
  let viewYear = null; // shelf year being looked at (resets to this year on reload)
  // Photo → 300px-wide JPEG data URL. Uses an object URL (lighter than FileReader for big iPhone photos)
  // and reports failure instead of silently dropping the cover.
  function resizeImage(file, cb, fail) {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const w = Math.min(300, img.naturalWidth || 300), h = Math.round((img.naturalHeight || 400) * (w / (img.naturalWidth || 300)));
        const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url); cb(c.toDataURL('image/jpeg', .8));
      } catch (e) { URL.revokeObjectURL(url); fail && fail(); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); fail && fail(); };
    img.src = url;
  }
  // Cover as an <img> so a broken link falls back to the book icon instead of an empty box.
  const coverHTML = (b, cls = '') => `<div class="cover ${cls}">${K.icon('book')}${b.cover ? `<img src="${K.esc(b.cover)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</div>`;
  // Photo button inside a sheet: holds the save button until the photo is ready.
  function bindPhoto(el, onCover) {
    const inp = el.querySelector('#ph'), lab = el.querySelector('#phL'), save = el.querySelector('[data-save]');
    inp.onchange = ev => {
      const f = ev.target.files[0]; if (!f) return;
      const was = save ? save.disabled : false; lab.textContent = '사진을 넣는 중…'; if (save) save.disabled = true;
      resizeImage(f, d => { onCover(d); lab.textContent = '표지 사진을 넣었어요'; if (save) save.disabled = false; },
        () => { lab.textContent = '사진으로 표지 추가'; if (save) save.disabled = was; K.toast('이 사진은 넣을 수 없어요. 다른 사진으로 해볼까요?'); });
    };
  }
  const photoBtn = label => `<label class="btn btn-m btn-tertiary btn-block" style="margin-bottom:12px">${K.icon('camera')}<span id="phL">${label}</span><input type="file" accept="image/*" id="ph" class="vh"></label>`;
  function coverSheet(b) {
    let cover = '';
    K.sheet(`<h3 class="t-title2 ellip">표지 바꾸기</h3>${photoBtn('사진 고르기')}
      <div class="acts">${b.cover ? '<button class="btn btn-m btn-tertiary" data-rm>표지 지우기</button>' : '<button class="btn btn-m btn-tertiary" data-close>취소</button>'}<button class="btn btn-m btn-primary" data-save disabled>저장</button></div>`,
    (el, close) => {
      bindPhoto(el, d => { cover = d; });
      el.querySelector('[data-save]').onclick = () => { if (!cover) return; C.app.save(s => { s.books.find(y => y.id === b.id).cover = cover; }); close(); C.app.refresh(); K.toast('표지를 바꿨어요'); };
      const rm = el.querySelector('[data-rm]'); if (rm) rm.onclick = () => { C.app.save(s => { s.books.find(y => y.id === b.id).cover = ''; }); close(); C.app.refresh(); };
    });
  }
  function addBookToStore(b) {
    C.app.save(s => s.books.push(Object.assign({ id: C.store.uid(), page: 0, finished: false, startedAt: todayKey() }, b)));
    C.app.refresh(); K.toast('책장에 담았어요');
  }
  function manualBookSheet(title) {
    let cover = '';
    C.form.formSheet('직접 추가', [{ k: 'title', label: '제목', type: 'text' }, { k: 'author', label: '저자 (선택)', type: 'text' }, { k: 'pages', label: '전체 쪽수', type: 'num' }], { title },
      v => { if (!v.title) { K.toast('제목을 적어주세요'); return false; } addBookToStore({ title: v.title, author: v.author, pages: v.pages || 0, cover }); },
      { top: photoBtn('사진으로 표지 추가'), bind: el => bindPhoto(el, d => { cover = d; }) });
  }
  function addBookSheet() {
    K.sheet(`<h3 class="t-title2">읽을 책 추가</h3>
      <div class="entry-row"><label class="field"><input id="q" placeholder="책 제목으로 찾기" autofocus enterkeyhint="search"></label><button class="btn btn-m btn-primary" id="go">${K.icon('search')}</button></div>
      <div class="results" id="res"></div>
      <button class="btn btn-m btn-text btn-block" id="man" style="margin-top:8px">찾는 책이 없나요? 직접 추가하기</button>`,
    (el, close) => {
      const run = async () => {
        const q = el.querySelector('#q').value.trim(); if (!q) return;
        const res = el.querySelector('#res'); res.innerHTML = '<div class="empty-note loading">찾는 중…</div>';
        let list = [];
        try { list = await C.books.searchBooks(q, C.app.st.settings.booksKey); } catch (e) { res.innerHTML = '<div class="empty-note">검색이 안 돼요. 인터넷 연결을 확인하거나 직접 추가해 주세요.</div>'; return; }
        if (!list.length) { res.innerHTML = '<div class="empty-note">검색 결과가 없어요. 직접 추가해 주세요.</div>'; return; }
        res.innerHTML = '<div class="card glass" style="padding:4px 16px;max-height:46vh;overflow:auto">' + list.map((b, i) => `<div class="li" data-b="${i}">${coverHTML(b, 'sm')}<div class="grow" style="min-width:0"><div class="t-head ellip">${K.esc(b.title)}</div><div class="t-cap1 c3 ellip">${K.esc(b.author)}${b.pages ? ' · ' + b.pages + '쪽' : ''}</div></div></div>`).join('') + '</div>';
        res.querySelectorAll('[data-b]').forEach(r => r.onclick = () => { close(); addBookToStore(list[+r.dataset.b]); });
      };
      el.querySelector('#go').onclick = run;
      el.querySelector('#q').onkeydown = ev => { if (ev.key === 'Enter') run(); };
      el.querySelector('#man').onclick = () => { const t = el.querySelector('#q').value.trim(); close(); setTimeout(() => manualBookSheet(t), 280); };
    });
  }
  function pageSheet(b) {
    C.form.formSheet('오늘 어디까지 읽었어요?', [{ k: 'page', label: '읽은 쪽', unit: b.pages ? '전체 ' + b.pages + '쪽' : '', type: 'num' }].concat(b.pages ? [] : [{ k: 'pages', label: '전체 쪽수', type: 'num' }]), { page: b.page || '' }, v => {
      C.app.save(s => { const x = s.books.find(y => y.id === b.id); x.page = v.page || 0; if (v.pages) x.pages = v.pages; s.reading[todayKey()] = true; });
      C.app.refresh(); K.toast('오늘 독서 체크도 했어요');
    }, { saveLabel: '기록하기' });
  }
  function finishSheet(b) {
    let rating = b.rating || 0;
    const defYM = D.ym(new Date()); // finished this month → this year's shelf
    C.form.formSheet('다 읽었어요!', [{ k: 'month', label: '책장에 꽂을 달', type: 'month' }, { k: 'line', label: '한 줄 감상', type: 'text', ph: '기억에 남는 한 줄' }], { month: b.month || defYM, line: b.line || '' }, v => {
      C.app.save(s => Object.assign(s.books.find(y => y.id === b.id), { finished: true, month: v.month || defYM, line: v.line, rating, page: b.pages || b.page }));
      C.app.refresh(); K.toast('한 권 더 쌓였어요');
    }, { top: `<div class="chips" style="margin-bottom:12px" id="stars">${[1, 2, 3, 4, 5].map(n => `<button class="chip ${n <= rating ? 'sel' : ''}" data-r="${n}">★ ${n}</button>`).join('')}</div>`,
      bind: el => el.querySelectorAll('[data-r]').forEach(c => c.onclick = () => { rating = +c.dataset.r; el.querySelectorAll('[data-r]').forEach(x => x.classList.toggle('sel', +x.dataset.r <= rating)); }) });
  }
  function bookMenu(b) {
    K.sheet(`<h3 class="t-title2 ellip">${K.esc(b.title)}</h3><div style="display:flex;flex-direction:column;gap:8px">
      ${b.finished ? '<button class="btn btn-l btn-tertiary btn-block" data-a="fin">감상·달 수정</button><button class="btn btn-l btn-tertiary btn-block" data-a="reopen">다시 읽는 중으로</button>' : '<button class="btn btn-l btn-tertiary btn-block" data-a="fin">다 읽었어요</button>'}
      <button class="btn btn-l btn-tertiary btn-block" data-a="cover">${b.cover ? '표지 바꾸기' : '표지 사진 넣기'}</button>
      <button class="btn btn-m btn-danger" data-a="del" style="align-self:center">책장에서 빼기</button></div>`,
    (el, close) => el.querySelectorAll('[data-a]').forEach(x => x.onclick = () => {
      close(); const a = x.dataset.a;
      if (a === 'fin') return setTimeout(() => finishSheet(b), 280);
      if (a === 'cover') return setTimeout(() => coverSheet(b), 280);
      C.app.save(s => { if (a === 'del') s.books = s.books.filter(y => y.id !== b.id); else Object.assign(s.books.find(y => y.id === b.id), { finished: false }); });
      C.app.refresh();
    }));
  }
  const stars = n => n ? '★'.repeat(n) + '<span class="c3">' + '★'.repeat(5 - n) + '</span>' : '';

  C.screens.books = {
    render(st) {
      const now = new Date(), years = shelfYears(st);
      if (!viewYear || !years.includes(viewYear)) viewYear = now.getFullYear();
      const ys = viewYear;
      const g = st.goals.find(x => x.link === 'books') || { countTarget: 12 };
      const done = st.books.filter(b => b.finished && (b.month || '').startsWith(String(ys)));
      const reading = st.books.filter(b => !b.finished);
      const curM = now.getFullYear() === ys ? now.getMonth() : -1;
      const since = b => { if (!b.startedAt) return ''; const d = D.parseDay(b.startedAt); return (d.getFullYear() !== now.getFullYear() ? d.getFullYear() + '년 ' : '') + (d.getMonth() + 1) + '월 ' + d.getDate() + '일부터 읽는 중'; };
      return `${K.nav('한 달에 한 권', `<button class="icon-btn plain" id="add" aria-label="책 추가">${K.icon('plus')}</button>`, '#/goals')}
        ${years.length > 1 ? `<div class="chips" style="margin-bottom:12px">${years.map(y => `<button class="chip ${y === ys ? 'sel' : ''}" data-y="${y}">${y}</button>`).join('')}</div>` : ''}
        <div class="card glass"><div class="row"><div style="position:relative">${K.ring(Math.min(100, (done.length / g.countTarget) * 100), 60)}<span class="t-cap2" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:700">${done.length}권</span></div>
          <div class="grow"><div class="t-cap1 c3">${ys}년 목표 ${g.countTarget}권</div><div class="t-title2">${done.length} / ${g.countTarget}권 읽었어요</div></div></div></div>
        <div class="t-cap1 c3 sub-h">지금 읽는 책</div>
        ${reading.length ? reading.map(b => `<div class="card glass"><div class="row" style="align-items:flex-start">${coverHTML(b)}
            <div class="grow" style="min-width:0"><div class="t-head">${K.esc(b.title)}</div><div class="t-cap1 c3 ellip">${K.esc(b.author || since(b))}</div>
            <div style="margin:12px 0 6px">${K.prog(b.pages ? (b.page / b.pages) * 100 : 0)}</div><div class="t-cap1 c3">${b.pages ? Math.round((b.page / b.pages) * 100) + '% · ' + (b.page || 0) + ' / ' + b.pages + '쪽' : (b.page || 0) + '쪽까지'}</div></div>
            <button class="icon-btn plain" data-menu="${b.id}" aria-label="더보기">${K.icon('dots')}</button></div>
            <div class="two" style="margin-top:12px"><button class="btn btn-m btn-secondary" data-pg="${b.id}">오늘 읽은 쪽 기록</button><button class="btn btn-m btn-tertiary" data-fin="${b.id}">다 읽었어요</button></div></div>`).join('')
          : `<div class="card glass"><div class="empty-note" style="padding-top:4px">읽고 있는 책이 없어요</div><button class="btn btn-m btn-secondary btn-block" id="add2">${K.icon('search')}읽을 책 찾기</button></div>`}
        <div class="t-cap1 c3 sub-h">${ys} 책장</div>
        <div class="card glass"><div class="shelf">${Array.from({ length: 12 }, (_, i) => {
          const ym = ys + '-' + String(i + 1).padStart(2, '0'); const inM = done.filter(x => x.month === ym); const b = inM.find(x => x.cover) || inM[0];
          if (!b && i === curM && reading[0]) { const r = reading.find(x => x.cover) || reading[0]; return `<div class="now reading" data-menu="${r.id}">${r.cover ? `<img src="${K.esc(r.cover)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<span>읽는 중</span></div>`; }
          return `<div class="${b ? (b.cover ? 'has' : 'filled') : ''} ${i === curM && !b ? 'now' : ''}" ${b ? `data-menu="${b.id}"` : ''}>${b && b.cover ? `<img src="${K.esc(b.cover)}" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.classList.replace('has','filled');this.remove()">` : ''}${inM.length > 1 ? `<span class="cnt">${inM.length}</span>` : ''}<span>${i + 1}월</span></div>`;
        }).join('')}</div></div>
        ${done.length ? `<div class="t-cap1 c3 sub-h">다 읽은 책</div><div class="card glass" style="padding:4px 16px">${done.slice().sort((a, b) => b.month.localeCompare(a.month)).map(b => `<div class="li tap" data-menu="${b.id}">${coverHTML(b, 'sm')}<div class="grow" style="min-width:0"><div class="t-head ellip">${K.esc(b.title)}</div><div class="t-cap1" style="color:var(--accent)">${stars(b.rating)}</div>${b.line ? `<div class="t-cap1 c2 ellip">${K.esc(b.line)}</div>` : ''}</div><div class="end t-cap1 c3">${Number(b.month.slice(5))}월</div></div>`).join('')}</div>` : ''}`;
    },
    bind(root, st) {
      const find = id => st.books.find(b => b.id === id);
      root.querySelectorAll('[data-y]').forEach(c => c.onclick = () => { viewYear = +c.dataset.y; C.app.refresh(); });
      root.querySelector('#add').onclick = addBookSheet;
      const a2 = root.querySelector('#add2'); if (a2) a2.onclick = addBookSheet;
      root.querySelectorAll('[data-pg]').forEach(b => b.onclick = () => pageSheet(find(b.dataset.pg)));
      root.querySelectorAll('[data-fin]').forEach(b => b.onclick = () => finishSheet(find(b.dataset.fin)));
      root.querySelectorAll('[data-menu]').forEach(b => b.onclick = () => bookMenu(find(b.dataset.menu)));
    },
  };
})(window.C = window.C || {});
