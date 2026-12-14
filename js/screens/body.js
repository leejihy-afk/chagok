// Body: weight trend + stages, meals with feedback, pilates bookings.
(function (C) {
  const K = C.kit, D = C.dates;
  const todayKey = () => D.dayKey(new Date());
  let range = 'week';

  function weightSheet(day) {
    const st = C.app.st, keys = Object.keys(st.weights).sort();
    const existing = st.weights[day];
    const last = existing != null ? existing : keys.length ? st.weights[keys[keys.length - 1]] : st.profile.startWeight;
    const d = D.parseDay(day);
    C.form.formSheet(day === todayKey() ? '오늘 몸무게' : (d.getMonth() + 1) + '월 ' + d.getDate() + '일 몸무게',
      [{ k: 'kg', label: '몸무게', unit: 'kg', type: 'num', ph: '0.0' }], { kg: last },
      v => {
        if (!v.kg || v.kg < 25 || v.kg > 250) { K.toast('몸무게를 확인해 주세요'); return false; }
        const kg = Math.round(v.kg * 10) / 10;
        C.app.save(s => { s.weights[day] = kg; });
        C.app.refresh(); K.toast('기록했어요');
      },
      Object.assign({ saveLabel: '기록하기', bind: el => { const i = el.querySelector('input'); i.setAttribute('autofocus', ''); setTimeout(() => { i.focus(); i.select(); }, 280); } },
        existing != null ? { onDelete: () => { C.app.save(s => { delete s.weights[day]; }); C.app.refresh(); } } : {}));
  }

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
  const FEEL_ICON = { good: 'sun', ok: 'meh', bad: 'wave' };
  const goalOf = st => ({ sleepHours: st.settings.sleepHours || 7, sleepBed: st.settings.sleepBed || '23:00' });
  const goalBedLabel = b => { const [h, m] = b.split(':').map(Number); return (h > 12 ? h - 12 : h || 12) + '시' + (m ? ' ' + m + '분' : '') + ' 전에 자기'; };

  function sleepSheet(day) {
    const st = C.app.st, g = goalOf(st), cur = st.sleep[day];
    const prevKey = Object.keys(st.sleep).filter(k => k < day).sort().pop();
    const base = cur || (prevKey ? { bed: st.sleep[prevKey].bed, wake: st.sleep[prevKey].wake } : { bed: g.sleepBed, wake: '07:00' });
    let feel = cur ? cur.feel || null : null;
    const d = D.parseDay(day);
    K.sheet(`<h3 class="t-title2">${day === todayKey() ? '어젯밤 잠' : (d.getMonth() + 1) + '월 ' + d.getDate() + '일 아침까지의 잠'}</h3>
      <div class="two"><label class="field"><span class="t-cap1">잠든 시간</span><input type="time" id="bed" value="${base.bed}"></label>
      <label class="field"><span class="t-cap1">일어난 시간</span><input type="time" id="wake" value="${base.wake}"></label></div>
      <div class="sl-res" id="res"></div>
      <div class="sec">어떻게 잤어요?</div>
      <div class="feel">${C.sleep.FEELS.map(([v, l]) => `<button class="${feel === v ? 'on' : ''}" data-f="${v}">${K.icon(FEEL_ICON[v])}${l}</button>`).join('')}</div>
      <div class="acts">${cur ? '<button class="btn btn-m btn-tertiary" data-del>삭제</button>' : '<button class="btn btn-m btn-tertiary" data-close>취소</button>'}<button class="btn btn-m btn-primary" id="ok">저장</button></div>`,
    (el, close) => {
      const $ = s => el.querySelector(s);
      const draw = () => {
        const bed = $('#bed').value, wake = $('#wake').value;
        $('#ok').disabled = !bed || !wake;
        if (!bed || !wake) { $('#res').innerHTML = ''; return; }
        const j = C.sleep.judge({ bed, wake }, g);
        $('#res').innerHTML = `<div class="t-title2">${C.sleep.fmtDur(j.mins)}<span class="t-cap1 c3" style="margin-left:6px">잤어요</span></div>
          <div class="pills"><span class="pill ${j.longOk ? 'ok' : ''}">${j.longOk ? K.icon('check') : ''}${g.sleepHours}시간 이상</span>
          <span class="pill ${j.bedOk ? 'ok' : ''}">${j.bedOk ? K.icon('check') : ''}${goalBedLabel(g.sleepBed)}${j.bedOk ? '' : ' · ' + C.sleep.fmtDur(j.late) + ' 늦었어요'}</span></div>`;
      };
      $('#bed').oninput = draw; $('#wake').oninput = draw; draw();
      el.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { feel = feel === b.dataset.f ? null : b.dataset.f; el.querySelectorAll('[data-f]').forEach(x => x.classList.toggle('on', x.dataset.f === feel)); });
      $('#ok').onclick = () => {
        const bed = $('#bed').value, wake = $('#wake').value; if (!bed || !wake) return;
        C.app.save(s => { s.sleep[day] = { bed, wake, feel }; });
        close(); C.app.refresh(); K.toast('잠을 기록했어요');
      };
      const del = el.querySelector('[data-del]');
      if (del) del.onclick = () => { C.app.save(s => { delete s.sleep[day]; }); close(); C.app.refresh(); };
    });
  }
  function sleepGoalSheet() {
    const g = goalOf(C.app.st);
    C.form.formSheet('수면 목표', [{ k: 'sleepHours', label: '하루에 이만큼은 자기', unit: '시간', type: 'num', ph: '7' }, { k: 'sleepBed', label: '이 시간 전에 잠들기', type: 'time' }], g, v => {
      if (!v.sleepHours || v.sleepHours < 3 || v.sleepHours > 12) { K.toast('3~12시간 사이로 적어주세요'); return false; }
      if (!v.sleepBed) { K.toast('시간을 골라주세요'); return false; }
      C.app.save(s => { s.settings.sleepHours = v.sleepHours; s.settings.sleepBed = v.sleepBed; }); C.app.refresh(); K.toast('목표를 바꿨어요');
    });
  }
  function sleepCard(st, now) {
    const g = goalOf(st), w = C.sleep.week(st.sleep, now, g), t = todayKey();
    const maxM = Math.max(9 * 60, ...w.days.map(x => x.mins || 0)), H = 88, px = m => Math.max(4, Math.round(m / maxM * H));
    const bars = w.days.map(x => `<button class="sb ${x.key === t ? 'now' : ''}" ${x.key <= t ? `data-sl="${x.key}"` : 'disabled'} aria-label="${x.label}요일">
      <span class="t-cap2 c3 v">${x.mins != null ? (x.mins / 60).toFixed(1) : ''}</span>
      <span class="a"><i class="${x.mins == null ? 'none' : x.longOk ? 'ok' : ''}" style="height:${x.mins == null ? 4 : px(x.mins)}px"></i></span>
      <span class="fd ${x.feel || ''}"></span><span class="t-cap2 l">${x.label}</span></button>`).join('');
    return `<div class="card glass">
      <div class="card-h"><span class="t-cap1 c2">수면 · 이번 주</span><button class="btn btn-text btn-s" id="slGoal" style="padding:0">목표 수정</button></div>
      ${w.recorded ? `<div class="t-display">${C.sleep.fmtDur(w.avgMins)}</div><div class="t-cap1 c3" style="margin-top:2px">하루 평균 · 목표 ${g.sleepHours}시간</div>`
        : `<div class="t-head">이번 주 기록이 아직 없어요</div><div class="t-cap1 c3" style="margin-top:2px">아침에 어젯밤 잠을 남기면 한 주가 쌓여요</div>`}
      <div class="sbars"><div class="gl" style="bottom:${32 + Math.round(g.sleepHours * 60 / maxM * H)}px"><span>${g.sleepHours}h</span></div>${bars}</div>
      <div class="sl-legend">${[['good', '개운'], ['ok', '보통'], ['bad', '뒤척임']].map(([v, l]) => `<span><span class="fd ${v}"></span>${l}</span>`).join('')}</div>
      ${w.recorded ? `<div class="stat3"><div><b>${w.avgBed}</b><span>평균 잠든 시간</span></div><div><b>${w.longOk} / ${w.recorded}일</b><span>${g.sleepHours}시간 이상</span></div><div><b>${w.bedOk} / ${w.recorded}일</b><span>${goalBedLabel(g.sleepBed).replace(' 전에 자기', ' 전 잠듦')}</span></div></div>` : ''}
      ${st.sleep[t] ? '' : `<button class="btn btn-m btn-secondary btn-block" id="slAdd" style="margin-top:14px">${K.icon('moon')}어젯밤 잠 기록하기</button>`}
    </div>`;
  }
  C.bodyUI = { weightSheet, pilatesSheet, sleepSheet };

  const statusBadge = e => e.status === 'done' ? '<span class="badge g">다녀옴</span>' : e.status === 'cancelled' ? '<span class="badge n">취소</span>' : e.date < todayKey() ? '<span class="badge n">체크 안 함</span>' : '<span class="badge">예약</span>';

  C.screens.body = {
    tab: true,
    render(st) {
      const t = todayKey(), now = new Date();
      const ws = C.weight.weightSummary(st.weights, t, st.profile.startWeight, st.weightStages);
      const pace = C.weight.paceNote(st.weights, t);
      const ser = C.weight.series(st.weights, t, range);
      const meals = st.meals[t] || {};
      const mealN = C.meal.countMeals(meals);
      const tags = [...new Set(C.meal.SLOTS.flatMap(([k]) => (meals[k] && meals[k].tags) || []))];
      const wsk = D.weekStart(now), wFrom = D.dayKey(wsk), wTo = D.dayKey(D.addDays(wsk, 6));
      const pil = st.events.filter(e => e.kind === 'pilates' && e.date >= wFrom && e.date <= wTo).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
      const pilDone = pil.filter(e => e.status === 'done').length;
      const pg = st.goals.find(g => g.link === 'pilates');
      const pilTarget = (pg && pg.countTarget) || 3;
      const h = st.profile.heightCm;
      const bmi = ws && h ? ws.current / Math.pow(h / 100, 2) : null;
      const st1 = ws && ws.stage;
      const recent = Object.keys(st.weights).filter(k => k <= t).sort().reverse().slice(0, 7);

      return `<div class="hdr"><h1 class="t-title1">몸</h1><button class="btn btn-s btn-secondary" id="wAdd">${K.icon('plus')}몸무게 기록</button></div>
        <div class="card glass">
          ${ws ? `<div class="card-h"><span class="t-cap1 c2">${st.weights[t] != null ? '오늘 몸무게' : '최근 몸무게'}</span>${ws.deltaPrev != null ? `<span class="badge ${ws.deltaPrev <= 0 ? 'g' : 'n'}">${ws.deltaPrev === 0 ? '변화 없음' : K.fmtDelta(ws.deltaPrev)}</span>` : ''}</div>
            <div class="t-display">${K.fmtKg(ws.current)}<span class="unit">kg</span></div>
            ${K.seg([['week', '1주'], ['month', '1개월'], ['all', '전체']], range, 'r', 'margin:12px 0 8px')}
            ${K.spark(ser.map(x => x.kg), 64)}
            <div class="divider"></div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);text-align:center">
              <div><div class="t-cap1 c3">이번 주</div><div class="t-head ${ws.week < 0 ? 'cg' : ''}">${ws.week == null ? '–' : (ws.week > 0 ? '+' : '') + ws.week.toFixed(1)}</div></div>
              <div><div class="t-cap1 c3">시작 후 ${ws.daysSinceStart}일</div><div class="t-head ${ws.sinceStart < 0 ? 'cg' : ''}">${(ws.sinceStart > 0 ? '+' : '') + ws.sinceStart.toFixed(1)}</div></div>
              <div><div class="t-cap1 c3">목표까지</div><div class="t-head">${ws.toTarget.toFixed(1)}</div></div>
            </div>`
          : `<div class="t-head" style="margin-bottom:4px">아직 몸무게 기록이 없어요</div><div class="t-callout c3">매일 아침 한 번, 같은 시간에 재면 흐름이 잘 보여요.</div>`}
        </div>
        ${ws ? `<div class="card glass">
          <div class="card-h"><span class="t-cap1 c2">${ws.stageIndex + 1}단계 목표</span><span class="t-cap1 c3">${st1.due ? D.parseDay(st1.due).getMonth() + 1 + '월 ' + D.parseDay(st1.due).getDate() + '일까지' : ''}</span></div>
          <div class="row" style="margin-bottom:10px"><div class="t-title2">${st1.target}<span class="unit">kg</span></div><div class="end t-cap1 c3">${ws.stageStart}kg에서 시작</div></div>
          ${K.prog(ws.pctStage)}
          <div class="t-cap1 c3" style="margin-top:10px">${ws.nextStage ? '다음 단계 · ' + ws.nextStage.target + 'kg' : '마지막 단계예요'}${bmi ? ' · BMI ' + bmi.toFixed(1) + ' (참고용)' : ''}</div>
        </div>` : ''}
        ${pace === 'fast' ? `<div class="card glass"><div class="row"><div class="ibox">${K.icon('leaf')}</div><div class="grow"><div class="t-head">조금 천천히 가도 괜찮아요</div><div class="t-cap1 c3">일주일 사이 0.5kg 넘게 빠졌어요. 활력이 먼저예요.</div></div></div></div>`
          : pace === 'healthy' ? `<div class="card glass"><div class="row"><div class="ibox">${K.icon('leaf')}</div><div class="grow"><div class="t-head">건강한 속도예요</div><div class="t-cap1 c3">지금 페이스를 그대로 이어가요.</div></div></div></div>` : ''}
        ${sleepCard(st, now)}
        <div class="grid2">
          <div class="card glass tap" data-go="#/body/meal/${t}"><div class="t-cap1 c2" style="margin-bottom:8px">오늘 식단</div>
            <div class="t-title2">${mealN}<span class="unit">/ 4끼</span></div>
            <div class="chips" style="margin-top:10px">${tags.length ? tags.slice(0, 4).map(x => `<span class="tag">${x}</span>`).join('') : '<span class="t-cap1 c3">한 줄씩 남겨봐요</span>'}</div>
          </div>
          <div class="card glass"><div class="t-cap1 c2" style="margin-bottom:8px">필라테스 이번 주</div>
            <div class="t-title2">${pilDone}<span class="unit">/ ${pilTarget}회</span></div>
            <div style="margin:10px 0 12px">${K.steps(pilTarget, pilDone)}</div>
            <button class="btn btn-s btn-tertiary btn-block" id="pAdd">${K.icon('plus')}예약 추가</button>
          </div>
        </div>
        ${pil.length ? `<div class="card glass" style="padding:4px 16px">${pil.map(e => `<div class="li tap" data-p="${e.id}"><div class="ibox">${K.icon('yoga')}</div><div class="grow"><div class="t-head">${K.esc(C.events.evWhen(e))}</div></div><div class="end">${statusBadge(e)}</div></div>`).join('')}</div>` : ''}
        ${recent.length ? `<div class="t-cap1 c3 sub-h">최근 몸무게</div><div class="card glass" style="padding:4px 16px">${recent.map((k, i) => { const prev = Object.keys(st.weights).filter(x => x < k).sort().pop(); const dlt = prev ? st.weights[k] - st.weights[prev] : null; return `<div class="li tap" data-w="${k}"><div class="grow t-callout">${D.short(D.parseDay(k))}</div><div class="t-cap1 ${dlt < 0 ? 'cg' : 'c3'}" style="margin-right:12px">${dlt == null ? '' : K.fmtDelta(Math.round(dlt * 10) / 10)}</div><div class="t-head">${K.fmtKg(st.weights[k])}</div></div>`; }).join('')}</div>` : ''}`;
    },
    bind(root, st) {
      root.querySelector('#wAdd').onclick = () => weightSheet(todayKey());
      root.querySelector('#pAdd').onclick = () => C.events.eventSheet('pilates');
      root.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { range = b.dataset.r; C.app.refresh(); });
      root.querySelectorAll('[data-p]').forEach(b => b.onclick = () => pilatesSheet(st.events.find(e => e.id === b.dataset.p)));
      root.querySelectorAll('[data-w]').forEach(b => b.onclick = () => weightSheet(b.dataset.w));
      root.querySelectorAll('[data-sl]').forEach(b => b.onclick = () => sleepSheet(b.dataset.sl));
      root.querySelector('#slGoal').onclick = sleepGoalSheet;
      const sa = root.querySelector('#slAdd'); if (sa) sa.onclick = () => sleepSheet(todayKey());
    },
  };

  // ---------- meal screen ----------
  let draft = null, draftDay = null;
  const fbCard = f => `<div class="card glass" id="fb"><div class="row" style="align-items:flex-start"><div class="ibox" style="${f.tone === 'good' ? 'color:var(--good)' : f.tone === 'soft' ? 'color:var(--accent)' : ''}">${K.icon(f.tone === 'good' ? 'spark' : 'leaf')}</div><div class="grow"><div class="t-cap1 c3">오늘의 피드백</div><div class="t-head">${K.esc(f.title)}</div><div class="t-callout c2" style="margin-top:2px">${K.esc(f.body)}</div></div></div></div>`;

  C.screens.meal = {
    cta: true,
    render(st, p) {
      if (draftDay !== p.day) { draftDay = p.day; draft = JSON.parse(JSON.stringify(st.meals[p.day] || {})); }
      const d = D.parseDay(p.day);
      return `${K.nav((p.day === todayKey() ? '오늘' : (d.getMonth() + 1) + '월 ' + d.getDate() + '일') + ' 식단', '', '#/body')}
        ${fbCard(C.meal.mealFeedback(draft))}
        <div class="card glass">${C.meal.SLOTS.map(([k, l]) => { const m = draft[k] || { text: '', time: '', tags: [] }; return `<div class="meal" data-s="${k}">
          <div class="meal-h"><span class="t-head">${l}</span><input class="time" type="time" value="${K.esc(m.time || '')}" aria-label="${l} 시간"></div>
          <input class="txt" placeholder="무엇을 먹었나요?" value="${K.esc(m.text || '')}">
          <div class="chips">${C.meal.TAGS.map(tg => `<button class="chip ${(m.tags || []).includes(tg) ? 'sel' : ''}" data-t="${tg}">${tg}</button>`).join('')}</div></div>`; }).join('')}</div>
        <p class="hint" style="text-align:center">칼로리는 계산하지 않아요. 태그만 골라도 충분해요.</p>
        <div class="bottom-cta"><button class="btn btn-l btn-primary btn-block" id="save">저장</button></div>`;
    },
    bind(root, st, p) {
      const read = () => {
        root.querySelectorAll('.meal').forEach(el => {
          const k = el.dataset.s;
          const m = { text: el.querySelector('.txt').value.trim(), time: el.querySelector('.time').value, tags: [...el.querySelectorAll('.chip.sel')].map(c => c.dataset.t) };
          if (m.text || m.tags.length || m.time) draft[k] = m; else delete draft[k];
        });
        root.querySelector('#fb').outerHTML = fbCard(C.meal.mealFeedback(draft));
      };
      root.querySelectorAll('.chip[data-t]').forEach(c => c.onclick = () => { c.classList.toggle('sel'); read(); });
      root.querySelectorAll('.txt').forEach(i => i.onchange = read);
      root.querySelector('#save').onclick = () => {
        read();
        C.app.save(s => { if (Object.keys(draft).length) s.meals[p.day] = draft; else delete s.meals[p.day]; });
        draftDay = null; K.toast('식단을 저장했어요'); C.app.back('#/body');
      };
    },
  };
})(window.C = window.C || {});
