// Mind: mood calendar + monthly stats + diary editor.
(function (C) {
  const K = C.kit, D = C.dates;
  let viewYM = null;

  function calendar(st, ymStr) {
    const [y, m] = ymStr.split('-').map(Number);
    const first = new Date(y, m - 1, 1), days = new Date(y, m, 0).getDate(), t = D.dayKey(new Date());
    let html = '<div class="cal">' + D.WD.map(w => `<div class="wd">${w}</div>`).join('');
    for (let i = 0; i < first.getDay(); i++) html += '<div></div>';
    for (let d = 1; d <= days; d++) {
      const k = D.dayKey(new Date(y, m - 1, d)), e = st.diary[k], future = k > t;
      html += `<button class="d ${k === t ? 'today' : ''}" ${future ? 'disabled' : `data-day="${k}"`} aria-label="${m}월 ${d}일">${e && Number.isInteger(e.mood) ? K.blob(e.mood, 26) : '<span class="e"></span>'}${d}</button>`;
    }
    return html + '</div>';
  }

  C.screens.mind = {
    tab: true,
    render(st) {
      const now = new Date();
      if (!viewYM) viewYM = D.ym(now);
      const mm = C.mood.monthMood(st.diary, viewYM);
      const isNow = viewYM === D.ym(now);
      const entries = Object.keys(st.diary).filter(k => k.startsWith(viewYM + '-')).sort().reverse();
      return `<div class="hdr"><h1 class="t-title1">마음</h1><div class="acts">
          <button class="icon-btn glass" id="pm" aria-label="이전 달">${K.icon('back')}</button>
          <button class="icon-btn glass" id="nm" aria-label="다음 달" ${isNow ? 'disabled style="opacity:.35"' : ''}>${K.icon('right')}</button></div></div>
        ${isNow && !st.diary[D.dayKey(now)] ? `<button class="btn btn-l btn-primary btn-block" style="margin-bottom:12px" data-go="#/mind/diary/${D.dayKey(now)}">${K.icon('pen')}오늘의 마음 기록하기</button>` : ''}
        <div class="card glass">
          <div class="card-h"><span class="t-head">${K.ymLabel(viewYM)}</span><span class="t-cap1 c3">${mm.total}일 기록</span></div>
          ${calendar(st, viewYM)}
        </div>
        <div class="card glass">
          <div class="card-h"><span class="t-cap1 c2">이번 달 기분</span></div>
          ${mm.total ? `<div class="stack">${mm.top.map(x => `<i style="flex:${x.days};background:${K.MOODS[x.mood].c}"></i>`).join('')}</div>
            <div class="legend">${mm.top.slice(0, 3).map(x => `<div>${K.blob(x.mood, 22)}<div><div class="t-cap1">${K.MOODS[x.mood].k}</div><div class="t-cap2 c3">${x.days}일</div></div></div>`).join('')}</div>`
          : '<div class="t-callout c3">이번 달 기록이 쌓이면 기분 흐름이 보여요.</div>'}
        </div>
        ${entries.length ? `<div class="card glass" style="padding:4px 16px">${entries.map(k => { const e = st.diary[k], d = D.parseDay(k); return `<div class="li tap" data-day="${k}">${Number.isInteger(e.mood) ? K.blob(e.mood, 28) : ''}<div class="grow" style="min-width:0"><div class="t-cap1 c3">${d.getMonth() + 1}월 ${d.getDate()}일 ${D.WD[d.getDay()]}요일 · ${K.MOODS[e.mood] ? K.MOODS[e.mood].k : ''}</div><div class="t-callout ellip">${K.esc((e.text || e.thanks || '').split('\n')[0]) || '<span class="c3">기분만 남긴 날</span>'}</div></div></div>`; }).join('')}</div>` : ''}`;
    },
    bind(root) {
      root.querySelector('#pm').onclick = () => { viewYM = D.addMonthsYM(viewYM, -1); C.app.refresh(); };
      root.querySelector('#nm').onclick = () => { if (viewYM < D.ym(new Date())) { viewYM = D.addMonthsYM(viewYM, 1); C.app.refresh(); } };
      root.querySelectorAll('[data-day]').forEach(b => b.onclick = () => C.app.go('#/mind/diary/' + b.dataset.day));
    },
  };

  let pickMood = null, pickFor = null;
  C.screens.diary = {
    cta: true,
    render(st, p) {
      const e = st.diary[p.day] || {};
      if (pickFor !== p.day) { pickFor = p.day; pickMood = Number.isInteger(e.mood) ? e.mood : null; }
      const d = D.parseDay(p.day);
      return `${K.nav(D.label(d), st.diary[p.day] ? '<button class="btn btn-danger btn-s" id="del">삭제</button>' : '', '#/mind')}
        <h2 class="t-title2" style="margin:8px 0 4px">오늘의 기분은 어땠어요?</h2>
        <div class="moodgrid">${K.MOODS.map((m, i) => `<button class="mood ${pickMood === i ? 'sel' : ''}" data-m="${i}">${K.blob(i, 40)}${m.k}</button>`).join('')}</div>
        <label class="field"><span class="t-cap1">오늘 있었던 일과 감정</span><textarea id="tx" rows="6" placeholder="있었던 일, 그때 들었던 마음을 편하게 적어요">${K.esc(e.text || '')}</textarea></label>
        <label class="field"><span class="t-cap1">감사한 것 한 줄 · 선택</span><input id="th" placeholder="작은 것도 괜찮아요" value="${K.esc(e.thanks || '')}"></label>
        <div class="bottom-cta"><button class="btn btn-l btn-primary btn-block" id="save" ${pickMood == null ? 'disabled' : ''}>기록하기</button></div>`;
    },
    bind(root, st, p) {
      root.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
        pickMood = +b.dataset.m;
        root.querySelectorAll('.mood').forEach(x => x.classList.toggle('sel', x === b));
        root.querySelector('#save').disabled = false;
      });
      root.querySelector('#save').onclick = () => {
        const text = root.querySelector('#tx').value.trim(), thanks = root.querySelector('#th').value.trim();
        C.app.save(s => { s.diary[p.day] = { mood: pickMood, text, thanks, at: new Date().toISOString() }; });
        pickFor = null; K.toast('오늘의 마음을 남겼어요'); C.app.back('#/mind');
      };
      const del = root.querySelector('#del');
      if (del) del.onclick = () => K.sheet(`<h3 class="t-title2">이 날의 일기를 지울까요?</h3><p class="t-body c2" style="margin-bottom:16px">지운 일기는 되돌릴 수 없어요.</p><div class="acts"><button class="btn btn-m btn-tertiary" data-close>취소</button><button class="btn btn-m btn-primary" data-ok style="background:var(--warn)">삭제</button></div>`,
        (el, close) => { el.querySelector('[data-ok]').onclick = () => { C.app.save(s => { delete s.diary[p.day]; }); pickFor = null; close(); C.app.back('#/mind'); }; });
    },
  };
})(window.C = window.C || {});
