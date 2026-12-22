// Calendar: moods + events in one month, and the diary record screen.
(function (C) {
  const K = C.kit, D = C.dates;
  const todayKey = () => D.dayKey(new Date());
  let viewYM = null, sel = null;
  const DAY_WORD = ['기쁜', '행복한', '뿌듯한', '평온한', '피곤한', '불안한', '슬픈', '우울한', '화난'];

  function grid(st, ymStr) {
    const [y, m] = ymStr.split('-').map(Number), t = todayKey();
    const lead = (new Date(y, m - 1, 1).getDay() + 6) % 7, days = new Date(y, m, 0).getDate();
    const ev = new Set(st.events.filter(e => e.status !== 'cancelled').map(e => e.date));
    let h = '<div class="cal">' + ['월', '화', '수', '목', '금', '토', '일'].map(w => `<span class="wd">${w}</span>`).join('') + '<span></span>'.repeat(lead);
    for (let d = 1; d <= days; d++) {
      const k = D.dayKey(new Date(y, m - 1, d)), e = st.diary[k], mood = e && Number.isInteger(e.mood);
      h += `<button class="d ${k === t ? 'today' : ''} ${k > t ? 'future' : ''} ${k === sel ? 'sel' : ''}" data-day="${k}" aria-label="${m}월 ${d}일${mood ? ' ' + K.MOODS[e.mood].k : ''}${ev.has(k) ? ' 일정 있음' : ''}"><span class="c">${mood ? K.blob(e.mood, 40) : ''}</span><small>${d}${ev.has(k) ? '<i></i>' : ''}</small></button>`;
    }
    return h + '</div>';
  }

  function dayPanel(st) {
    const t = todayKey(), d = D.parseDay(sel), e = st.diary[sel];
    const evs = st.events.filter(x => x.date === sel).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
    const state = x => x.status === 'cancelled' ? '취소' : x.status === 'done' ? '다녀옴' : x.time || '';
    return `<section class="sect" style="padding:0">
      <div class="row" style="height:48px"><h2 class="t-head">${sel === t ? '오늘' : (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + D.WD[d.getDay()] + '요일'}</h2></div>
      ${evs.map(x => `<button class="lk" data-ev="${x.id}"><span class="row ellip" style="font-weight:500"><i class="sq"></i><span class="ellip ${x.status === 'cancelled' ? 'td-done' : ''}">${K.esc(C.events.evTitle(x))}</span></span><span class="v" style="flex:none">${state(x)}</span></button>`).join('')}
      ${sel <= t ? `<div class="lk"><span class="row" style="font-weight:500"><i class="sq r"></i>${e && Number.isInteger(e.mood) ? K.MOODS[e.mood].k : sel === t ? '오늘의 기분' : '이날의 기분'}</span><button class="btn btn-s ${e ? 'btn-tertiary' : 'btn-primary'}" data-go="#/calendar/diary/${sel}">${e ? '일기 보기' : '일기 쓰기'}</button></div>`
        : !evs.length ? '<div class="empty-note" style="padding-top:0">아직 일정이 없어요</div>' : ''}
    </section>`;
  }

  C.screens.calendar = {
    tab: true,
    render(st) {
      const now = new Date(), t = todayKey();
      if (!viewYM) viewYM = D.ym(now);
      if (!sel || !sel.startsWith(viewYM)) sel = viewYM === D.ym(now) ? t : viewYM + '-01';
      const mm = C.mood.monthMood(st.diary, viewYM), top = mm.top[0];
      const line = !top ? '하루를 누르면 기분과 일정을 볼 수 있어요' : mm.top[1] && mm.top[1].days === top.days ? `${mm.total}일의 기분을 남겼어요` : `${DAY_WORD[top.mood]} 날이 가장 많았어요`;
      return K.head({
        title: '기분과 일정', action: K.gi('plus', '일정 추가', 'id="addEv"'), big: Number(viewYM.slice(5)), unit: '월' + (viewYM.slice(0, 4) !== String(now.getFullYear()) ? ' ' + viewYM.slice(0, 4) : ''), line,
        right: `<span class="opts"><button id="pm" aria-label="이전 달" class="on">${K.icon('back')}</button><button id="nm" aria-label="다음 달" class="on">${K.icon('right')}</button></span>`,
      }) + grid(st, viewYM) + dayPanel(st) + (mm.total ? `<section class="sect" style="margin-top:4px"><div class="card-h"><h2 class="t-head">한 달 기분</h2><span class="t-cap1 c3">${mm.total}일 기록</span></div>
          <div class="moodbar">${mm.top.map(x => `<i style="flex:${x.days};background:${K.MOODS[x.mood].c}"></i>`).join('')}</div>
          <div class="legend">${mm.top.map(x => `<span><i style="background:${K.MOODS[x.mood].c}"></i>${K.MOODS[x.mood].k} ${x.days}일</span>`).join('')}</div></section>` : '');
    },
    bind(root, st) {
      const move = n => { viewYM = D.addMonthsYM(viewYM, n); sel = null; C.app.refresh(); };
      root.querySelector('#pm').onclick = () => move(-1);
      root.querySelector('#nm').onclick = () => move(1);
      root.querySelector('#addEv').onclick = () => C.events.eventSheet('etc', null, sel);
      root.querySelectorAll('[data-day]').forEach(b => b.onclick = () => { sel = b.dataset.day; C.app.refresh(); });
      root.querySelectorAll('[data-ev]').forEach(b => b.onclick = () => {
        const e = st.events.find(x => x.id === b.dataset.ev);
        if (e.kind === 'pilates') C.bodyUI.pilatesSheet(e); else C.events.eventSheet(e.kind, e);
      });
    },
  };

  // ---------- diary ----------
  C.screens.diary = {
    cta: true,
    render(st, p) {
      const e = st.diary[p.day] || {}, d = D.parseDay(p.day);
      const f = C.app.draft.diary || (C.app.draft.diary = { mood: Number.isInteger(e.mood) ? e.mood : null, text: e.text || '', thanks: e.thanks || '' });
      return K.head({ title: '마음일기', action: K.gi('close', '닫기', 'data-back="#/calendar"'), big: d.getDate(), unit: '일 ' + D.WD[d.getDay()] + '요일', line: p.day === todayKey() ? '오늘은 어떤 하루였어요?' : '이날은 어떤 하루였어요?' }) + `
        <div class="moods ${f.mood == null ? '' : 'has'}">${K.MOODS.map((m, i) => `<button class="${f.mood === i ? 'sel' : ''}" data-m="${i}" aria-pressed="${f.mood === i}"><span class="c">${K.blob(i, 40)}</span>${m.k}</button>`).join('')}</div>
        <label class="line-f" style="margin-top:22px"><span>있었던 일과 마음</span><textarea class="line-in" id="tx" rows="5" placeholder="편하게 적어요. 한 줄이어도 괜찮아요">${K.esc(f.text)}</textarea></label>
        <label class="line-f"><span>감사한 것 한 줄</span><input class="line-in" id="th" placeholder="작은 것도 괜찮아요" value="${K.esc(f.thanks)}"></label>
        ${st.diary[p.day] ? '<button class="btn btn-danger btn-s" id="del">이 일기 지우기</button>' : ''}
        <div class="bottom-cta"><button class="btn btn-l btn-primary btn-block" id="save" ${f.mood == null ? 'disabled' : ''}>${f.mood == null ? '기분을 골라주세요' : '남기기'}</button></div>`;
    },
    bind(root, st, p) {
      const f = C.app.draft.diary, $ = s => root.querySelector(s);
      $('#tx').oninput = ev => { f.text = ev.target.value; };
      $('#th').oninput = ev => { f.thanks = ev.target.value; };
      root.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { f.mood = +b.dataset.m; C.app.refresh(); });
      $('#save').onclick = () => {
        C.app.save(s => { s.diary[p.day] = { mood: f.mood, text: f.text.trim(), thanks: f.thanks.trim(), at: new Date().toISOString() }; });
        K.toast('마음을 남겼어요'); C.app.back('#/calendar');
      };
      const del = $('#del');
      if (del) del.onclick = () => K.sheet(`<h3 class="t-title2">이 날의 일기를 지울까요?</h3><p class="t-body c2">지운 일기는 되돌릴 수 없어요.</p><div class="acts"><button class="btn btn-tertiary" data-close>취소</button><button class="btn btn-primary" data-ok>지우기</button></div>`,
        (el, close) => { el.querySelector('[data-ok]').onclick = () => { C.app.save(s => { delete s.diary[p.day]; }); close(); C.app.back('#/calendar'); }; });
    },
  };
})(window.C = window.C || {});
