// Books: covers, search, progress sheets and the shelf shown in Routine › 책장.
(function (C) {
  const K = C.kit, D = C.dates;
  const todayKey = () => D.dayKey(new Date());
  // ---------- books ----------
  // Years that get a shelf: 2026 and 2027, the current year, plus any year a book was finished in.
  const shelfYears = st => {
    const ys = new Set([2026, 2027, new Date().getFullYear()]);
    st.books.forEach(b => { if (b.finished && /^\d{4}/.test(b.month || '')) ys.add(+b.month.slice(0, 4)); });
    return [...ys].sort();
  };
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
  // Books without a cover get a geometric one, always the same for the same title.
  const ART = [['#F5613A', '<circle cx="31" cy="58" r="22" fill="#3B3730"/>'], ['#F1C84B', '<path d="M0 88 62 26v62z" fill="#3B3730"/>'], ['#2F7A4C', '<path d="M31 14a30 30 0 0 1 0 60z" fill="#CDE8D0"/>'],
    ['#7D9BD8', '<path d="M0 44h62v14H0zM0 66h62v8H0z" fill="#3B3730"/>'], ['#F2A9B4', '<circle cx="20" cy="30" r="13" fill="#F5613A"/><circle cx="42" cy="58" r="13" fill="#3B3730"/>'],
    ['#B3A5DE', '<path d="M10 78V38a21 21 0 0 1 42 0v40z" fill="#F1EEE7"/>'], ['#DCD5C4', '<circle cx="31" cy="44" r="21" fill="#F5613A"/><path d="M31 23a21 21 0 0 1 0 42z" fill="#3B3730"/>']];
  const art = b => { let h = 0; for (const ch of String(b.title || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const [c, g] = ART[h % ART.length]; return `<svg class="cv" viewBox="0 0 62 88" preserveAspectRatio="xMidYMid slice"><rect width="62" height="88" fill="${c}"/>${g}</svg>`; };
  // The cover image sits on top of the drawn one, so a broken link falls back to it.
  const face = b => art(b) + (b.cover ? `<img src="${K.esc(b.cover)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : '');
  const coverHTML = (b, cls = '') => `<div class="cover ${cls}">${face(b)}</div>`;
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
        res.innerHTML = '<div class="card" style="padding:4px 16px;max-height:46vh;overflow:auto">' + list.map((b, i) => `<div class="li" data-b="${i}">${coverHTML(b, 'sm')}<div class="grow" style="min-width:0"><div class="t-head ellip">${K.esc(b.title)}</div><div class="t-cap1 c3 ellip">${K.esc(b.author)}${b.pages ? ' · ' + b.pages + '쪽' : ''}</div></div></div>`).join('') + '</div>';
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
  C.booksUI = { shelfYears, face, coverHTML, addBookSheet, pageSheet, finishSheet, bookMenu };
})(window.C = window.C || {});
