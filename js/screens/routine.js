// Routine: habits · bookshelf · plants, switched by the tabs in the header.
(function (C) {
  const K = C.kit, D = C.dates, H = C.habits, B = C.booksUI;
  const todayKey = () => D.dayKey(new Date());
  const TABS = [['#/routine', '습관'], ['#/routine/books', '책장'], ['#/routine/plants', '식물']];
  let year = null;

  function toggleHabit(id, day) {
    let ok = true;
    C.app.save(s => { ok = H.toggle(s, id, day); });
    if (!ok) K.toast('필라테스 다녀온 날이라 이미 체크됐어요');
    C.app.refresh();
  }
  const ICONS = [['leaf', '잎'], ['yoga', '운동'], ['book', '책'], ['lang', '말풍선'], ['spark', '반짝'], ['cup', '컵'], ['moon', '달'], ['sun', '해'], ['bowl', '그릇'], ['pen', '펜'], ['coin', '동전'], ['target', '과녁']];
  function habitSheet(h) {
    C.form.formSheet(h ? '습관 수정' : '습관 추가', [
      { k: 'name', label: '이름', type: 'text', ph: '예: 물 마시기' },
      { k: 'perWeek', label: '얼마나 자주', type: 'select', options: [[7, '매일']].concat([1, 2, 3, 4, 5, 6].map(n => [n, '주 ' + n + '번'])) },
      { k: 'icon', label: '아이콘', type: 'select', options: ICONS },
    ], h || { perWeek: 7, icon: 'spark' }, v => {
      if (!v.name) { K.toast('이름을 적어주세요'); return false; }
      const rec = { name: v.name, perWeek: +v.perWeek, icon: v.icon };
      C.app.save(s => { if (h) Object.assign(s.habits.find(x => x.id === h.id), rec); else s.habits.push(Object.assign({ id: C.store.uid() }, rec)); });
      C.app.refresh(); K.toast(h ? '수정했어요' : '홈에도 동그라미가 생겼어요');
    }, h ? { onDelete: () => { C.app.save(s => { s.habits = s.habits.filter(x => x.id !== h.id); }); C.app.refresh(); } } : {});
  }
  function plantSheet() {
    const p = C.app.st.plants, last = C.plants.status(p, new Date()).last;
    C.form.formSheet('화분', [
      { k: 'count', label: '화분 개수', unit: '개', type: 'num' },
      { k: 'interval', label: '물 주는 간격', unit: '일마다', type: 'num', hint: '이 날이 되면 홈의 할 일에 떠요.' },
      { k: 'last', label: '마지막으로 물 준 날', type: 'date' },
    ], { count: p.count, interval: p.interval, last: last || '' }, v => {
      if (!v.count || v.count < 1 || v.count > 30 || !v.interval || v.interval < 1) { K.toast('개수와 간격을 확인해 주세요'); return false; }
      if (v.last > todayKey()) { K.toast('물 준 날은 오늘까지만 고를 수 있어요'); return false; }
      C.app.save(s => {
        s.plants.count = Math.round(v.count); s.plants.interval = Math.round(v.interval);
        if (v.last && v.last !== last) s.plants.log = s.plants.log.filter(k => k < v.last).concat(v.last);
      });
      C.app.refresh(); K.toast('저장했어요');
    });
  }

  // ---------- 습관 ----------
  function habits(st) {
    const w = H.week(st, new Date());
    return K.head({ tabs: K.tabs(TABS, TABS[0][0]), action: K.gi('plus', '습관 추가', 'id="add"'), big: w.total, unit: '번', line: w.total ? '이번 주에 이만큼 해냈어요' : '이번 주 첫 동그라미를 채워봐요' }) +
      (w.rows.length ? `<div style="margin-top:32px"><div class="row" style="justify-content:flex-end;margin-bottom:4px"><span class="w7 t-cap1 c3">${['월', '화', '수', '목', '금', '토', '일'].map(d => `<span>${d}</span>`).join('')}</span></div>
        ${w.rows.map(r => `<div class="hb"><button class="nm" data-h="${r.habit.id}"><div class="t-head ellip">${K.esc(r.habit.name)}</div><div class="t-cap1 c3">${H.freq(r.habit)}${r.habit.perWeek < 7 && r.count >= r.habit.perWeek ? ' · 다 했어요' : ''}</div></button>
          <div class="w7">${r.done.map((d, i) => i > w.today ? '<i class="f"></i>' : `<button class="${d ? 'k' : i === w.today ? 'o' : ''}" data-t="${r.habit.id}|${w.days[i]}" aria-label="${K.esc(r.habit.name)} ${D.WD[(i + 1) % 7]}요일" aria-pressed="${d}"></button>`).join('')}</div></div>`).join('')}</div>`
      : '<div class="empty-note" style="margin-top:32px">오른쪽 위 +를 눌러 습관을 만들어봐요</div>');
  }

  // ---------- 책장 ----------
  function books(st) {
    const now = new Date(), years = B.shelfYears(st);
    if (!year || !years.includes(year)) year = now.getFullYear();
    const done = st.books.filter(b => b.finished && (b.month || '').startsWith(String(year))), reading = st.books.filter(b => !b.finished);
    const slot = m => {
      const ym = year + '-' + String(m).padStart(2, '0'), inM = done.filter(b => b.month === ym), b = inM.find(x => x.cover) || inM[0];
      if (b) return `<button class="bk" data-menu="${b.id}" aria-label="${m}월 ${K.esc(b.title)}">${B.face(b)}${inM.length > 1 ? `<span class="cnt">${inM.length}</span>` : ''}</button>`;
      const r = ym === D.ym(now) && (reading.find(x => x.cover) || reading[0]);
      return r ? `<button class="bk reading" data-menu="${r.id}" aria-label="${m}월 읽는 중 ${K.esc(r.title)}">${B.face(r)}</button>` : '<span class="bk none"></span>';
    };
    return K.head({ tabs: K.tabs(TABS, TABS[1][0]), action: K.gi('plus', '책 추가', 'id="add"'), big: done.length, unit: '권', line: year === now.getFullYear() ? '올해 읽은 책이에요' : year > now.getFullYear() ? '곧 채워질 책장이에요' : year + '년에 읽은 책이에요',
      right: `<span class="opts">${years.map(y => `<button class="${y === year ? 'on' : ''}" data-y="${y}">${y}</button>`).join('')}</span>` }) +
      `<div style="margin-top:20px">${[0, 1, 2].map(r => `<div class="shelf">${[1, 2, 3, 4].map(i => slot(r * 4 + i)).join('')}</div><div class="sl">${[1, 2, 3, 4].map(i => `<span>${r * 4 + i}월</span>`).join('')}</div>`).join('')}</div>
      <h2 class="t-head" style="margin:14px 0 4px">지금 읽는 책</h2>
      ${reading.map(b => `<div style="padding:12px 0 18px"><div class="row" style="align-items:flex-start">${B.coverHTML(b)}<div class="grow"><div class="row" style="align-items:flex-start"><div class="t-head grow">${K.esc(b.title)}</div><button class="icon-btn" data-menu="${b.id}" aria-label="더보기" style="margin-top:-12px">${K.icon('dots')}</button></div>
          <div class="t-cap1 c3 ellip">${K.esc(b.author || '')}</div><div class="t-callout" style="margin:14px 0 8px">${b.page || 0}<span class="c3">${b.pages ? ' / ' + b.pages + '쪽' : '쪽까지'}</span></div>${K.prog(b.pages ? (b.page || 0) / b.pages * 100 : 0, 'o')}</div></div>
          <div class="row" style="gap:8px;margin-top:14px"><button class="btn btn-m btn-primary grow" data-pg="${b.id}">읽은 쪽 기록</button><button class="btn btn-m btn-secondary grow" data-fin="${b.id}">다 읽었어요</button></div></div>`).join('')
        || '<div class="empty-note" style="padding-top:4px">읽고 있는 책이 없어요. +를 눌러 책을 찾아봐요</div>'}
      ${done.length ? `<h2 class="t-head" style="margin:14px 0 4px">다 읽은 책</h2>${done.slice().sort((a, b) => b.month.localeCompare(a.month)).map(b => `<div class="li tap" data-menu="${b.id}">${B.coverHTML(b, 'sm')}<div class="grow"><div class="t-head ellip">${K.esc(b.title)}</div>${b.line ? `<div class="t-cap1 c3 ellip" style="margin-top:2px">${K.esc(b.line)}</div>` : ''}</div><div class="end t-cap1 c3">${b.rating ? '★ ' + b.rating + ' · ' : ''}${Number(b.month.slice(5))}월</div></div>`).join('')}` : ''}`;
  }

  // ---------- 식물 ----------
  const LEAF = ['<path d="M20 4a14 14 0 0 1 0 28z"/><path d="M20 16a14 14 0 0 0 0 28z" opacity=".65"/>', '<path d="M11 44V14a4 4 0 0 1 8 0v30zM22 44V6a4 4 0 0 1 8 0v38z"/>', '<circle cx="20" cy="30" r="14"/>', '<path d="M20 44 6 16h28z"/>',
    '<path d="M20 30A14 14 0 0 1 6 16V4a14 14 0 0 1 14 14zM20 36V24a14 14 0 0 1 14-14v12a14 14 0 0 1-14 14z"/><path d="M19 28h2v16h-2z"/>', '<circle cx="12" cy="24" r="8"/><circle cx="28" cy="18" r="8"/><path d="M19 24h2v20h-2z"/>'];
  const md = k => { const d = D.parseDay(k); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; };
  function plants(st) {
    const p = st.plants, s = C.plants.status(p, new Date()), today = s.last === todayKey();
    const line = !s.last ? '물 준 날부터 세어볼게요' : today ? '오늘 물을 줬어요' : s.left > 0 ? s.left + '일 뒤에 물 주는 날이에요' : s.left === 0 ? '오늘 물 주는 날이에요' : '물 주는 날이 ' + -s.left + '일 지났어요';
    const prev = p.log.filter(k => k < todayKey()).sort().pop();
    return K.head({ tabs: K.tabs(TABS, TABS[2][0]), action: K.gi('gear', '화분 설정', 'id="add"'), big: s.last ? s.days : 0, unit: '일째', line }) +
      `<div class="plants">${Array.from({ length: p.count }, (_, i) => `<svg viewBox="0 0 40 58" aria-hidden="true"><g fill="var(--green)">${LEAF[i % 6]}</g><path d="M8 44h24a12 12 0 0 1-24 0z" fill="var(--text)"/></svg>`).join('')}</div>
      <button class="btn btn-l btn-block ${today ? 'btn-secondary' : 'btn-green'}" id="water">${today ? K.icon('check') + '오늘 물 줬어요' : `화분 ${p.count}개 모두 물 줬어요`}</button>
      <p class="t-cap1 c3" style="text-align:center;margin-top:12px">${today ? '잘못 눌렀다면 한 번 더 누르면 취소돼요' : prev ? '지난번은 ' + md(prev) + '이었어요 · ' + p.interval + '일마다' : p.interval + '일마다 · 간격은 설정에서 바꿔요'}</p>`;
  }

  C.routineUI = { toggleHabit };
  C.screens.routine = {
    tab: true,
    render: (st, p) => p.tab === 'books' ? books(st) : p.tab === 'plants' ? plants(st) : habits(st),
    bind(root, st, p) {
      const add = root.querySelector('#add'), all = (q, fn) => root.querySelectorAll(q).forEach(b => b.onclick = () => fn(b.dataset));
      if (p.tab === 'books') {
        const find = id => st.books.find(b => b.id === id);
        add.onclick = B.addBookSheet;
        all('[data-y]', d => { year = +d.y; C.app.refresh(); });
        all('[data-pg]', d => B.pageSheet(find(d.pg)));
        all('[data-fin]', d => B.finishSheet(find(d.fin)));
        all('[data-menu]', d => B.bookMenu(find(d.menu)));
      } else if (p.tab === 'plants') {
        add.onclick = plantSheet;
        root.querySelector('#water').onclick = () => { const t = todayKey(), on = !st.plants.log.includes(t); C.app.save(s => C.plants[on ? 'water' : 'unwater'](s.plants, t)); C.app.refresh(); if (on) K.toast('화분들이 좋아할 거예요'); };
      } else {
        add.onclick = () => habitSheet(null);
        all('[data-h]', d => habitSheet(st.habits.find(h => h.id === d.h)));
        all('[data-t]', d => { const [id, day] = d.t.split('|'); toggleHabit(id, day); });
      }
    },
  };
})(window.C = window.C || {});
