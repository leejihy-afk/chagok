// Body: weight trend + stages, meals with feedback, pilates bookings.
(function (C) {
  const K = C.kit, D = C.dates;
  const todayKey = () => D.dayKey(new Date());
  let range = 'week';
  const hm = m => Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0');
  const dayTitle = k => { const d = D.parseDay(k); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; };

  function pilatesSheet(e) {
    K.sheet(`<h3 class="t-title2">필라테스 · ${K.esc(C.events.evWhen(e))}</h3>
      <div style="display:flex;flex-direction:column;gap:8px">
        <button class="btn btn-l btn-primary btn-block" data-a="done">${K.icon('check')}${e.status === 'done' ? '다녀온 표시 지우기' : '다녀왔어요'}</button>
        <button class="btn btn-l btn-tertiary btn-block" data-a="edit">날짜·시간 바꾸기</button>
        <button class="btn btn-l btn-tertiary btn-block" data-a="cancel">${e.status === 'cancelled' ? '취소 되돌리기' : '예약 취소했어요'}</button>
        <button class="btn btn-m btn-danger" data-a="del" style="align-self:center;margin-top:4px">기록에서 지우기</button></div>`,
    (el, close) => el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
      const a = b.dataset.a; close();
      if (a === 'edit') return setTimeout(() => C.events.eventSheet('pilates', e), 280);
      C.app.save(s => {
        const x = s.events.find(v => v.id === e.id);
        if (a === 'done') x.status = x.status === 'done' ? 'planned' : 'done';
        if (a === 'cancel') x.status = x.status === 'cancelled' ? 'planned' : 'cancelled';
        if (a === 'del') s.events = s.events.filter(v => v.id !== e.id);
      });
      C.app.refresh();
    }));
  }
  // ---------- sleep ----------
  const goalOf = st => ({ sleepHours: st.settings.sleepHours || 7, sleepBed: st.settings.sleepBed || '23:00' });
  const goalBedLabel = b => { const [h, m] = b.split(':').map(Number); return (h > 12 ? h - 12 : h || 12) + '시' + (m ? ' ' + m + '분' : '') + ' 전에 자기'; };

  function sleepGoalSheet() {
    const g = goalOf(C.app.st);
    C.form.formSheet('수면 목표', [{ k: 'sleepHours', label: '하루에 이만큼은 자기', unit: '시간', type: 'num', ph: '7' }, { k: 'sleepBed', label: '이 시간 전에 잠들기', type: 'time' }], g, v => {
      if (!v.sleepHours || v.sleepHours < 3 || v.sleepHours > 12) { K.toast('3~12시간 사이로 적어주세요'); return false; }
      if (!v.sleepBed) { K.toast('시간을 골라주세요'); return false; }
      C.app.save(s => { s.settings.sleepHours = v.sleepHours; s.settings.sleepBed = v.sleepBed; }); C.app.refresh(); K.toast('목표를 바꿨어요');
    });
  }
  function sleepCard(st, now) {
    const g = goalOf(st), w = C.sleep.week(st.sleep, now, g), t = todayKey(), r = st.sleep[t];
    const feel = r && (C.sleep.FEELS.find(f => f[0] === r.feel) || [])[1];
    const maxM = Math.max(9 * 60, ...w.days.map(x => x.mins || 0));
    return `<div class="card sleep"><div class="top"><div style="display:flex;flex-direction:column"><h2 class="t-head">어젯밤 수면</h2>
        ${r ? `<button data-go="#/body/sleep/${t}" style="margin-top:auto;text-align:left"><span class="hrs">${hm(C.sleep.duration(r.bed, r.wake))}</span><span class="t-cap1" style="display:block;margin-top:6px">${r.bed} – ${r.wake}${feel ? ' · ' + feel : ''}</span></button>`
          : `<div style="margin-top:auto"><div class="t-callout" style="margin-bottom:12px">아직 안 적었어요</div><button class="btn btn-m btn-primary" data-go="#/body/sleep/${t}">기록하기</button></div>`}</div>
      <div class="bars7">${w.days.map(x => `<button class="${x.key === t ? 'now' : ''} ${x.mins == null ? 'no' : ''}" ${x.key <= t ? `data-go="#/body/sleep/${x.key}"` : 'disabled'} aria-label="${x.label}요일 ${x.mins == null ? '기록 없음' : C.sleep.fmtDur(x.mins)}"><i ${x.mins == null ? '' : `style="height:${Math.max(6, Math.round(x.mins / maxM * 112))}px"`}></i>${x.label}</button>`).join('')}</div></div>
      <div class="foot"><span>${w.recorded ? `평균 ${C.sleep.fmtDur(w.avgMins)} · ${g.sleepHours}시간 넘게 잔 날 ${w.longOk}일` : `목표 ${g.sleepHours}시간 · ${goalBedLabel(g.sleepBed)}`}</span><button class="btn btn-text btn-s" id="slGoal" style="height:20px;font-size:12px">목표 수정</button></div></div>`;
  }
  C.bodyUI = { pilatesSheet };

  const statusBadge = e => e.status === 'done' ? '<span class="badge g">다녀옴</span>' : e.status === 'cancelled' ? '<span class="badge n">취소</span>' : e.date < todayKey() ? '<span class="badge n">체크 안 함</span>' : '<span class="badge">예약</span>';
  const signed = n => n == null ? '–' : (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(1);

  C.screens.body = {
    tab: true,
    render(st) {
      const t = todayKey(), now = new Date();
      const ws = C.weight.weightSummary(st.weights, t, st.profile.startWeight, st.weightStages);
      const pace = C.weight.paceNote(st.weights, t);
      const keys = Object.keys(st.weights).filter(k => k <= t).sort();
      const ser = range === 'week' ? keys.slice(-7).map(key => ({ key, kg: st.weights[key] })) : C.weight.series(st.weights, t, range);
      const meals = st.meals[t] || {}, mealN = ['breakfast', 'lunch', 'dinner'].filter(k => meals[k] && C.meal.countMeals({ [k]: meals[k] })).length;
      const mon = D.weekStart(now), wFrom = D.dayKey(mon), wTo = D.dayKey(D.addDays(mon, 6));
      const pil = st.events.filter(e => e.kind === 'pilates' && e.date >= wFrom && e.date <= wTo).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
      const pg = st.goals.find(g => g.link === 'pilates'), pilTarget = (pg && pg.countTarget) || 3;
      const st1 = ws && ws.stage, recent = keys.slice().reverse().slice(0, 7);
      const line = !ws ? '아침마다 한 번, 같은 시간에 재봐요' : ws.deltaPrev == null ? '첫 기록이에요' : ws.deltaPrev === 0 ? '지난 기록과 같아요' : `지난 기록보다 ${Math.abs(ws.deltaPrev).toFixed(1)}kg ${ws.deltaPrev < 0 ? '줄었어요' : '늘었어요'}`;
      // long ranges get thinned to at most 12 steps so they stay readable
      const every = Math.ceil(ser.length / 12), pts = every > 1 ? ser.filter((_, i) => (ser.length - 1 - i) % every === 0) : ser;

      return K.head({ title: '몸무게', action: K.gi('plus', '몸무게 기록', `data-go="#/body/weight/${t}"`), big: ws ? K.fmtKg(ws.current) : '–', unit: 'kg', line,
        right: `<span class="opts">${[['week', '7일'], ['month', '한 달'], ['all', '전체']].map(([v, l]) => `<button class="${range === v ? 'on' : ''}" data-r="${v}">${l}</button>`).join('')}</span>` }) + `
        ${pts.length ? K.stepLine(pts.map(x => x.kg), pts.map(x => pts.length > 8 ? '' : K.fmtKg(x.kg))) : ''}
        ${ws ? `<section class="sect" style="margin-top:22px"><div class="card-h"><h2 class="t-head">${st1.target}kg까지 ${ws.toTarget.toFixed(1)}kg</h2><span class="t-cap1 c3">${st1.due ? dayTitle(st1.due) + '까지' : ws.stageIndex + 1 + '단계'}</span></div>
          ${K.prog(ws.pctStage)}
          <div class="stat3" style="margin-top:16px"><div><b>${signed(ws.week)}</b><span>이번 주</span></div><div><b>${signed(ws.sinceStart)}</b><span>시작하고 ${ws.daysSinceStart}일</span></div><div><b>${ws.nextStage ? ws.nextStage.target : st1.target}</b><span>${ws.nextStage ? '다음 목표' : '마지막 목표'}</span></div></div>
          ${pace === 'fast' ? '<p class="t-callout" style="margin-top:14px">일주일 사이 0.5kg 넘게 빠졌어요. 조금 천천히 가도 괜찮아요.</p>' : pace === 'healthy' ? '<p class="t-callout" style="margin-top:14px">건강한 속도로 가고 있어요.</p>' : ''}</section>` : ''}
        ${sleepCard(st, now)}
        <button class="lk" style="border:0" data-go="#/body/meal/${t}"><span>오늘 식단</span><span class="v">${mealN} / 3끼</span></button>
        <div class="lk"><span>필라테스</span><span class="row" style="gap:14px"><span class="v">이번 주 ${pil.filter(e => e.status === 'done').length} / ${pilTarget}번</span><button class="btn btn-s btn-secondary" id="pAdd">예약</button></span></div>
        ${pil.map(e => `<div class="li tap" data-p="${e.id}" style="border-top:1px solid var(--line)"><span class="grow t-callout">${K.esc(C.events.evWhen(e))}</span>${statusBadge(e)}</div>`).join('')}
        ${recent.length ? `<section class="sect"><h2 class="t-head" style="margin-bottom:4px">지난 몸무게</h2>${recent.map(k => { const prev = keys[keys.indexOf(k) - 1], dl = prev ? Math.round((st.weights[k] - st.weights[prev]) * 10) / 10 : null; return `<div class="li tap" data-go="#/body/weight/${k}"><span class="grow t-callout">${D.short(D.parseDay(k))}</span><span class="t-cap1 c3">${dl == null ? '' : signed(dl)}</span><span class="t-head" style="width:44px;text-align:right">${K.fmtKg(st.weights[k])}</span></div>`; }).join('')}</section>` : ''}`;
    },
    bind(root, st) {
      root.querySelector('#pAdd').onclick = () => C.events.eventSheet('pilates');
      root.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { range = b.dataset.r; C.app.refresh(); });
      root.querySelectorAll('[data-p]').forEach(b => b.onclick = () => pilatesSheet(st.events.find(e => e.id === b.dataset.p)));
      root.querySelector('#slGoal').onclick = sleepGoalSheet;
    },
  };

  // ---------- record: weight ----------
  C.screens.weight = {
    cta: true,
    render(st, p) {
      const f = C.app.draft.weight || (C.app.draft.weight = { v: '' });
      const keys = Object.keys(st.weights).sort(), prevK = keys.filter(k => k < p.day).pop();
      const cur = st.weights[p.day], ghost = cur != null ? cur : prevK ? st.weights[prevK] : st.profile.startWeight;
      const v = parseFloat(f.v), dl = f.v && prevK ? Math.round((v - st.weights[prevK]) * 10) / 10 : null, good = v >= 25 && v <= 250;
      const line = !f.v ? (cur != null ? '숫자를 눌러 고쳐요' : prevK ? '지난 기록은 ' + K.fmtKg(st.weights[prevK]) + 'kg이었어요' : '오늘 몸무게를 눌러주세요') : !good ? '몸무게를 이어서 눌러주세요' : dl == null ? '첫 기록이에요' : dl === 0 ? '지난 기록과 같아요' : `지난 기록보다 ${Math.abs(dl).toFixed(1)}kg ${dl < 0 ? '줄었어요' : '늘었어요'}`;
      return K.head({ title: p.day === todayKey() ? '오늘 몸무게' : dayTitle(p.day) + ' 몸무게', action: K.gi('close', '닫기', 'data-back="#/body"'), big: f.v || (ghost ? K.fmtKg(ghost) : '0'), unit: 'kg', line, cls: f.v ? '' : 'dim',
        right: cur != null ? '<button class="btn btn-danger btn-s" id="del" style="height:22px">지우기</button>' : '' }) +
        `<div style="height:28px"></div>${K.pad(true)}<div class="bottom-cta"><button class="btn btn-l btn-primary btn-block" id="save" ${good ? '' : 'disabled'}>기록하기</button></div>`;
    },
    bind(root, st, p) {
      const f = C.app.draft.weight;
      root.querySelectorAll('[data-key]').forEach(b => b.onclick = () => { f.v = C.keypad.press(f.v, b.dataset.key, { decimal: true, max: 5 }); C.app.refresh(); });
      root.querySelector('#save').onclick = () => { C.app.save(s => { s.weights[p.day] = Math.round(parseFloat(f.v) * 10) / 10; }); K.toast('기록했어요'); C.app.back('#/body'); };
      const del = root.querySelector('#del'); if (del) del.onclick = () => { C.app.save(s => { delete s.weights[p.day]; }); K.toast('지웠어요'); C.app.back('#/body'); };
    },
  };

  // ---------- record: sleep ----------
  C.screens.sleep = {
    cta: true,
    render(st, p) {
      const g = goalOf(st), cur = st.sleep[p.day], prevK = Object.keys(st.sleep).filter(k => k < p.day).sort().pop(), base = cur || (prevK ? st.sleep[prevK] : { bed: g.sleepBed, wake: '07:00' });
      const f = C.app.draft.sleep || (C.app.draft.sleep = { bed: base.bed, wake: base.wake, feel: cur ? cur.feel || null : null });
      return K.head({ title: p.day === todayKey() ? '어젯밤 수면' : dayTitle(p.day) + ' 아침까지의 잠', action: K.gi('close', '닫기', 'data-back="#/body"'), big: '', unit: '시간', line: '', right: cur ? '<button class="btn btn-danger btn-s" id="del" style="height:22px">지우기</button>' : '' }) + `
        <div class="times"><label>잠든 시간<b id="bedT">${f.bed}</b><input type="time" id="bed" value="${f.bed}" aria-label="잠든 시간"></label><label>일어난 시간<b id="wakeT">${f.wake}</b><input type="time" id="wake" value="${f.wake}" aria-label="일어난 시간"></label></div>
        <div class="feel3">${C.sleep.FEELS.map(([v, l]) => `<button class="${f.feel === v ? 'on' : ''}" data-f="${v}" aria-pressed="${f.feel === v}">${l}</button>`).join('')}</div>
        <div class="bottom-cta"><button class="btn btn-l btn-primary btn-block" id="save">기록하기</button></div>`;
    },
    bind(root, st, p) {
      const f = C.app.draft.sleep, g = goalOf(st), $ = s => root.querySelector(s);
      const draw = () => {
        $('#bedT').textContent = f.bed || '--:--'; $('#wakeT').textContent = f.wake || '--:--';
        const good = f.bed && f.wake && f.bed !== f.wake; $('#save').disabled = !good;
        if (!good) { $('#big').textContent = '–'; $('#line').textContent = '시간을 골라주세요'; return; }
        const j = C.sleep.judge(f, g); $('#big').textContent = hm(j.mins);
        $('#line').textContent = j.longOk && j.bedOk ? '두 가지 목표를 다 지켰어요' : j.longOk ? g.sleepHours + '시간 넘게 푹 잤어요' : j.bedOk ? '일찍 잠자리에 들었어요' : '오늘은 조금 더 일찍 누워봐요';
        K.fitBig(root);
      };
      $('#bed').oninput = ev => { f.bed = ev.target.value; draw(); }; $('#wake').oninput = ev => { f.wake = ev.target.value; draw(); };
      ['#bed', '#wake'].forEach(q => { $(q).onclick = ev => { try { ev.target.showPicker(); } catch (e) { /* iOS opens its own wheel */ } }; });
      root.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { f.feel = f.feel === b.dataset.f ? null : b.dataset.f; C.app.refresh(); });
      $('#save').onclick = () => { C.app.save(s => { s.sleep[p.day] = { bed: f.bed, wake: f.wake, feel: f.feel }; }); K.toast('잠을 기록했어요'); C.app.back('#/body'); };
      const del = $('#del'); if (del) del.onclick = () => { C.app.save(s => { delete s.sleep[p.day]; }); K.toast('지웠어요'); C.app.back('#/body'); };
      draw();
    },
  };

  // ---------- meal screen ----------
  const SLOT_N = m => C.meal.countMeals(m);
  C.screens.meal = {
    cta: true,
    render(st, p) {
      const draft = C.app.draft.meal || (C.app.draft.meal = JSON.parse(JSON.stringify(st.meals[p.day] || {})));
      return K.head({ title: p.day === todayKey() ? '오늘 식단' : dayTitle(p.day) + ' 식단', action: K.gi('close', '닫기', 'data-back="#/body"'), big: SLOT_N(draft), unit: '끼', line: '' }) + `
        <p class="t-callout c3" id="fb" style="margin:4px 0 22px"></p>
        ${C.meal.SLOTS.map(([k, l]) => { const m = draft[k] || { text: '', time: '', tags: [] }; return `<div class="meal" data-s="${k}">
          <div class="meal-h"><h2 class="t-head">${l}</h2><input class="time" type="time" value="${K.esc(m.time || '')}" aria-label="${l} 시간"></div>
          <input class="txt" placeholder="무엇을 먹었나요?" value="${K.esc(m.text || '')}" aria-label="${l} 내용">
          <div class="chips">${C.meal.TAGS.map(tg => `<button class="chip ${(m.tags || []).includes(tg) ? 'sel' : ''}" data-t="${tg}">${tg}</button>`).join('')}</div></div>`; }).join('')}
        <div class="bottom-cta"><button class="btn btn-l btn-primary btn-block" id="save">저장</button></div>`;
    },
    bind(root, st, p) {
      const draft = C.app.draft.meal;
      const show = () => { const f = C.meal.mealFeedback(draft); root.querySelector('#line').textContent = f.title; root.querySelector('#fb').textContent = f.body; root.querySelector('#big').textContent = SLOT_N(draft); };
      const read = () => {
        root.querySelectorAll('.meal').forEach(el => {
          const k = el.dataset.s;
          const m = { text: el.querySelector('.txt').value.trim(), time: el.querySelector('.time').value, tags: [...el.querySelectorAll('.chip.sel')].map(c => c.dataset.t) };
          if (m.text || m.tags.length || m.time) draft[k] = m; else delete draft[k];
        });
        show();
      };
      root.querySelectorAll('.chip[data-t]').forEach(c => c.onclick = () => { c.classList.toggle('sel'); read(); });
      root.querySelectorAll('.txt,.time').forEach(i => i.oninput = read);
      root.querySelector('#save').onclick = () => {
        read(); C.app.save(s => { if (Object.keys(draft).length) s.meals[p.day] = draft; else delete s.meals[p.day]; });
        K.toast('식단을 저장했어요'); C.app.back('#/body');
      };
      show();
    },
  };
})(window.C = window.C || {});
