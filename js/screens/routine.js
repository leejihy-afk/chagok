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
  function plantForm(x) {
    const last = x ? C.plants.status(x, new Date()).last : null;
    C.form.formSheet(x ? '화분 수정' : '화분 추가', [
      { k: 'name', label: '이름', type: 'text', ph: '예: 몬스테라' },
      { k: 'kind', label: '그림', type: 'select', options: C.plants.KINDS },
      { k: 'interval', label: '물 주는 간격', unit: '일마다', type: 'num', hint: '이 날이 되면 홈의 할 일에 떠요.' },
      { k: 'last', label: '마지막으로 물 준 날', type: 'date' },
    ], x ? { name: x.name, kind: x.kind, interval: x.interval, last: last || '' } : { kind: 'monstera', interval: 10 }, v => {
      if (!v.name) { K.toast('이름을 적어주세요'); return false; }
      if (!v.interval || v.interval < 1) { K.toast('물 주는 간격을 확인해 주세요'); return false; }
      if (v.last > todayKey()) { K.toast('물 준 날은 오늘까지만 고를 수 있어요'); return false; }
      C.app.save(s => {
        let y = x && s.plants.list.find(q => q.id === x.id);
        if (!y) { y = { id: C.store.uid(), log: [] }; s.plants.list.push(y); }
        Object.assign(y, { name: v.name, kind: v.kind, interval: Math.round(v.interval) });
        if (v.last && v.last !== last) y.log = y.log.filter(k => k < v.last).concat(v.last);
      });
      C.app.refresh(); K.toast('저장했어요');
    }, x ? { onDelete: () => { C.app.save(s => { s.plants.list = s.plants.list.filter(q => q.id !== x.id); }); C.app.refresh(); } } : {});
  }
  function plantList() {
    const l = C.app.st.plants.list;
    K.sheet(`<h3 class="t-title2">화분 관리</h3><div class="menu">${l.map(p => `<button data-p="${p.id}">${K.esc(p.name)}<span class="sub">${p.interval}일마다</span></button>`).join('')}<button data-new>${K.icon('plus')}화분 추가</button></div>
      <div class="acts"><button class="btn btn-m btn-tertiary btn-block" data-close>닫기</button></div>`,
    (el, close) => {
      el.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { close(); setTimeout(() => plantForm(C.app.st.plants.list.find(q => q.id === b.dataset.p)), 280); });
      el.querySelector('[data-new]').onclick = () => { close(); setTimeout(() => plantForm(null), 280); };
    });
  }

  // ---------- 습관 ----------
  function habits(st) {
    const w = H.week(st, new Date());
    return K.head({ tabs: K.tabs(TABS, TABS[0][0]), action: K.gi('plus', '습관 추가', 'id="add"'), big: w.total, unit: '번', line: w.total ? '이번 주에 이만큼 해냈어요' : '이번 주 첫 동그라미를 채워봐요' }) +
      (w.rows.length ? `<div style="margin-top:40px"><div class="row" style="justify-content:flex-end;margin-bottom:8px"><span class="w7 t-cap1 c3">${['월', '화', '수', '목', '금', '토', '일'].map(d => `<span>${d}</span>`).join('')}</span></div>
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
      `<div style="margin-top:28px">${[0, 1, 2].map(r => `<div class="shelf">${[1, 2, 3, 4].map(i => slot(r * 4 + i)).join('')}</div><div class="sl">${[1, 2, 3, 4].map(i => `<span>${r * 4 + i}월</span>`).join('')}</div>`).join('')}</div>
      <h2 class="t-head" style="margin:36px 0 8px">지금 읽는 책</h2>
      ${reading.map(b => `<div style="padding:12px 0 24px"><div class="row" style="align-items:flex-start">${B.coverHTML(b)}<div class="grow"><div class="row" style="align-items:flex-start"><div class="t-head grow">${K.esc(b.title)}</div><button class="icon-btn" data-menu="${b.id}" aria-label="더보기" style="margin-top:-12px">${K.icon('dots')}</button></div>
          <div class="t-cap1 c3 ellip">${K.esc(b.author || '')}</div><div class="t-callout" style="margin:14px 0 8px">${b.page || 0}<span class="c3">${b.pages ? ' / ' + b.pages + '쪽' : '쪽까지'}</span></div>${K.prog(b.pages ? (b.page || 0) / b.pages * 100 : 0, 'o')}</div></div>
          <div class="row" style="gap:8px;margin-top:20px"><button class="btn btn-m btn-primary grow" data-pg="${b.id}">읽은 쪽 기록</button><button class="btn btn-m btn-secondary grow" data-fin="${b.id}">다 읽었어요</button></div></div>`).join('')
        || '<div class="empty-note" style="padding-top:4px">읽고 있는 책이 없어요. +를 눌러 책을 찾아봐요</div>'}
      ${done.length ? `<h2 class="t-head" style="margin:36px 0 8px">다 읽은 책</h2>${done.slice().sort((a, b) => b.month.localeCompare(a.month)).map(b => `<div class="li tap" data-menu="${b.id}">${B.coverHTML(b, 'sm')}<div class="grow"><div class="t-head ellip">${K.esc(b.title)}</div>${b.line ? `<div class="t-cap1 c3 ellip" style="margin-top:2px">${K.esc(b.line)}</div>` : ''}</div><div class="end t-cap1 c3">${b.rating ? '★ ' + b.rating + ' · ' : ''}${Number(b.month.slice(5))}월</div></div>`).join('')}` : ''}`;
  }

  // ---------- 식물 ----------
  function plants(st) {
    const l = st.plants.list, now = new Date(), t = todayKey(), x = C.plants.summary(l, now), all = l.length && x.today.length === l.length;
    const line = !l.length ? '키우는 화분을 추가해봐요' : all ? '모두 물을 마셨어요' : x.due.length ? `오늘 물 줄 화분이 ${x.due.length}개 있어요` : x.nextIn != null ? `다음 물 주는 날은 ${x.nextIn}일 뒤예요` : '물 준 화분을 눌러 체크해요';
    const tile = p => {
      const s = C.plants.status(p, now), done = s.last === t;
      const sub = done ? '오늘 줬어요' : !s.last ? '눌러서 체크' : s.left > 0 ? s.left + '일 뒤' : s.left === 0 ? '오늘 물 줄 날' : -s.left + '일 지났어요';
      return `<button class="plant" data-w="${p.id}" aria-pressed="${done}" aria-label="${K.esc(p.name)} ${sub}">${C.plantArt(p.kind, done ? 'done' : s.due ? 'due' : '')}<b>${K.esc(p.name)}</b><span class="${s.due ? 'ca' : 'c3'}">${sub}</span></button>`;
    };
    return K.head({ tabs: K.tabs(TABS, TABS[2][0]), action: K.gi('gear', '화분 관리', 'id="add"'), big: x.today.length, unit: '/ ' + l.length, line }) +
      `<div class="plants">${l.map(tile).join('')}</div>
      ${l.length ? `<button class="btn btn-l btn-block btn-secondary" id="water" ${all ? 'disabled' : ''}>${all ? '오늘은 다 줬어요' : '한 번에 모두 물 줬어요'}</button>` : ''}`;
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
        add.onclick = plantList;
        all('[data-w]', d => { const t = todayKey(); C.app.save(s => { const x = s.plants.list.find(q => q.id === d.w); C.plants[x.log.includes(t) ? 'unwater' : 'water'](x, t); }); C.app.refresh(); });
        const w = root.querySelector('#water');
        if (w) w.onclick = () => { C.app.save(s => s.plants.list.forEach(x => C.plants.water(x, todayKey()))); C.app.refresh(); K.toast('화분들이 좋아할 거예요'); };
      } else {
        add.onclick = () => habitSheet(null);
        all('[data-h]', d => habitSheet(st.habits.find(h => h.id === d.h)));
        all('[data-t]', d => { const [id, day] = d.t.split('|'); toggleHabit(id, day); });
      }
    },
  };
})(window.C = window.C || {});
