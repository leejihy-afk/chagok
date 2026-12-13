// Settings: profile/money editing, lists (fixed, installments), backup, calendar alerts.
(function (C) {
  const K = C.kit, D = C.dates, F = () => C.form;
  const won = n => K.fmtWon(n) + '원';
  const ACT = { low: '적음', mid: '보통', high: '많음' };

  const row = (id, icon, title, sub) => `<div class="li tap" data-edit="${id}"><div class="ibox">${K.icon(icon)}</div><div class="grow"><div class="t-head">${K.esc(title)}</div>${sub ? `<div class="t-cap1 c3 ellip">${K.esc(sub)}</div>` : ''}</div><div class="end c3">${K.icon('right')}</div></div>`;

  // list editor sheet for fixed costs / installments
  function listSheet(kind) {
    const cfg = kind === 'fixed'
      ? { title: '고정 지출', fields: [{ k: 'name', label: '이름', type: 'text', ph: '예: 월세' },
          { k: 'amount', label: '금액 (선택)', unit: '원', type: 'num', money: 1, ph: '카드값처럼 매달 다르면 비워두세요' },
          { k: 'day', label: '나가는 날 (매달)', unit: '일', type: 'num', ph: '예: 25' },
          { k: 'how', label: '결제 방법', type: 'select', options: [['account', '계좌'], ['card', '카드']] },
          { k: 'check', label: '그날 오늘 체크에 띄우기', type: 'toggle', hint: '보험처럼 체크가 필요 없는 건 끄면 돼요.' }],
        sub: x => (x.amount ? won(x.amount) : '금액 매달 달라요') + (x.day ? ' · 매달 ' + x.day + '일' : ' · 날짜 없음') + (x.how === 'card' ? ' · 카드' : '') + (x.check === false ? ' · 체크 안 함' : ''),
        order: x => +x.day || 99 }
      : { title: '할부', fields: [{ k: 'name', label: '이름', type: 'text', ph: '예: 노트북' }, { k: 'total', label: '총 금액', unit: '원', type: 'num', money: 1 }, { k: 'months', label: '할부 개월', unit: '개월', type: 'num' }, { k: 'startYM', label: '첫 결제 달', type: 'month', hint: '이 달부터 매달 1회차씩 자동으로 넘어가요.' }],
        sub: x => { const s = C.money.installmentStatus(x, new Date()); return won(s.monthly) + '/월 · ' + s.remainingCount + '회 남음' + (s.endYM ? ' · ' + K.ymLabel(s.endYM) + ' 끝' : ''); } };
    const draw = () => {
      // shown sorted (fixed costs by day); data-i keeps the stored index for editing
      const list = C.app.st[kind].map((x, i) => [x, i]);
      if (cfg.order) list.sort((a, b) => cfg.order(a[0]) - cfg.order(b[0]) || a[1] - b[1]);
      return `<h3 class="t-title2">${cfg.title}</h3><div class="card glass" style="padding:4px 16px">${list.length ? list.map(([x, i]) => `<div class="li tap" data-i="${i}"><div class="grow"><div class="t-head ellip">${K.esc(x.name || '이름 없음')}</div><div class="t-cap1 c3">${K.esc(cfg.sub(x))}</div></div><div class="end c3">${K.icon('right')}</div></div>`).join('') : '<div class="empty-note">아직 없어요</div>'}</div>
        <div class="acts"><button class="btn btn-m btn-tertiary" data-close>닫기</button><button class="btn btn-m btn-secondary" data-add>${K.icon('plus')}추가</button></div>`;
    };
    const open = () => K.sheet(draw(), (el, close) => {
      const edit = i => {
        const cur = i == null ? (kind === 'fixed' ? { how: 'account', check: true } : { startYM: D.ym(new Date()) }) : C.app.st[kind][i];
        close();
        F().formSheet(i == null ? cfg.title + ' 추가' : cfg.title + ' 수정', cfg.fields, cur, v => {
          C.app.save(s => { if (i == null) s[kind].push(Object.assign({ id: C.store.uid() }, v)); else Object.assign(s[kind][i], v); });
          setTimeout(open, 280); C.app.refresh();
        }, i == null ? {} : { onDelete: () => { C.app.save(s => s[kind].splice(i, 1)); setTimeout(open, 280); C.app.refresh(); } });
      };
      el.querySelector('[data-add]').onclick = () => edit(null);
      el.querySelectorAll('[data-i]').forEach(r => r.onclick = () => edit(+r.dataset.i));
    });
    open();
  }

  const EDITORS = {
    profile: st => F().formSheet('나의 정보', [
      { k: 'heightCm', label: '키', unit: 'cm', type: 'num' }, { k: 'birthYear', label: '태어난 해', type: 'num' },
      { k: 'activity', label: '평소 활동량', type: 'select', options: [['low', '적음'], ['mid', '보통'], ['high', '많음']] },
      { k: 'startWeight', label: '시작 몸무게', unit: 'kg', type: 'num' }, { k: 'startDate', label: '시작한 날', type: 'date' },
    ], st.profile, v => { C.app.save(s => Object.assign(s.profile, v)); C.app.refresh(); }),
    stages: st => {
      const f = [], vals = {};
      st.weightStages.forEach((x, i) => { f.push({ k: 't' + i, label: (i + 1) + '단계 목표', unit: 'kg', type: 'num' }, { k: 'd' + i, label: (i + 1) + '단계 기한 (선택)', type: 'date' }); vals['t' + i] = x.target; vals['d' + i] = x.due || ''; });
      F().formSheet('몸무게 단계', f, vals, v => {
        const next = st.weightStages.map((_, i) => ({ target: v['t' + i], due: v['d' + i] || null })).filter(x => x.target);
        for (let i = 1; i < next.length; i++) if (next[i].target >= next[i - 1].target) { K.toast('다음 단계는 앞 단계보다 낮아야 해요'); return false; }
        C.app.save(s => { s.weightStages = next; }); C.app.refresh();
      });
    },
    money: st => F().formSheet('월급 · 예산', [
      { k: 'salary', label: '월 실수령액', unit: '원', type: 'num', money: 1 }, { k: 'salaryDay', label: '월급날', unit: '일', type: 'num' },
      { k: 'weeklyBudget', label: '주간 예산', unit: '원', type: 'num', money: 1, hint: '식비·장보기·카페·쇼핑·기타 합계. 매주 월요일에 다시 채워져요.' },
      { k: 'coffeePrice', label: '모닝커피 한 잔', unit: '원', type: 'num', money: 1 },
    ], Object.assign({ salary: st.profile.salary }, st.settings), v => {
      C.app.save(s => { s.profile.salary = v.salary; s.settings.salaryDay = v.salaryDay || 10; s.settings.weeklyBudget = v.weeklyBudget || 0; s.settings.coffeePrice = v.coffeePrice || 0; }); C.app.refresh();
    }),
    fixed: () => listSheet('fixed'),
    installments: () => listSheet('installments'),
    mom: st => F().formSheet('엄마께 갚기', [
      { k: 'total', label: '빌린 총액', unit: '원', type: 'num', money: 1 }, { k: 'balance', label: '남은 금액', unit: '원', type: 'num', money: 1 },
      { k: 'payment', label: '매달 드리는 금액', unit: '원', type: 'num', money: 1 }, { k: 'principal', label: '그중 원금', unit: '원', type: 'num', money: 1, hint: '잔금에서는 원금만 빠져요.' },
      { k: 'day', label: '드리는 날', unit: '일', type: 'num' },
    ], st.mom, v => { C.app.save(s => Object.assign(s.mom, v, { principal: v.principal || v.payment || 1 })); C.app.refresh(); }),
    savings: st => F().formSheet('적금', [
      { k: 'name', label: '이름', type: 'text' }, { k: 'balance', label: '지금까지 모은 금액', unit: '원', type: 'num', money: 1 },
      { k: 'monthly', label: '매달 넣는 금액', unit: '원', type: 'num', money: 1 }, { k: 'day', label: '자동이체일', unit: '일', type: 'num' },
      { k: 'end', label: '만기일', type: 'date' },
    ], st.savings, v => { C.app.save(s => Object.assign(s.savings, v)); C.app.refresh(); }),
    books: st => F().formSheet('책 표지 검색', [
      { k: 'booksKey', label: 'Google Books API 키 (선택)', type: 'text', ph: '비워두면 무료 공용 검색을 써요', hint: '공용 검색이 막히는 날이 있어요. Google Cloud에서 무료 키를 만들어 넣으면 한국 책도 안정적으로 찾아요. 키는 이 폰에만 저장돼요.' },
    ], st.settings, v => { C.app.save(s => { s.settings.booksKey = (v.booksKey || '').trim(); }); C.app.refresh(); }),
    motto: st => F().formSheet('올해의 한 문장', [{ k: 'motto', label: '한 문장', type: 'text' }], st.settings, v => { C.app.save(s => { s.settings.motto = v.motto; }); C.app.refresh(); }),
  };

  function exportBackup(st) {
    K.download('chagok-backup-' + D.dayKey(new Date()) + '.json', C.store.exportJSON(st), 'application/json');
    C.app.save(s => { s.settings.lastBackup = D.dayKey(new Date()); });
    C.app.refresh();
  }
  function importBackup(file) {
    const r = new FileReader();
    r.onload = () => {
      let data;
      try { data = C.store.importJSON(r.result); } catch (e) { K.toast(e.message); return; }
      const n = Object.keys(data.diary).length, w = Object.keys(data.weights).length;
      K.sheet(`<h3 class="t-title2">백업을 불러올까요?</h3><p class="t-body c2" style="margin-bottom:16px">일기 ${n}개, 몸무게 ${w}개가 들어 있어요. 지금 폰에 있는 기록은 이 백업으로 바뀌어요.</p>
        <div class="acts"><button class="btn btn-m btn-tertiary" data-close>취소</button><button class="btn btn-m btn-primary" data-ok>불러오기</button></div>`,
      (el, close) => { el.querySelector('[data-ok]').onclick = () => { C.store.save(data); close(); C.app.refresh(); K.toast('불러왔어요'); }; });
    };
    r.readAsText(file);
  }

  C.screens.settings = {
    render(st) {
      const p = st.profile, m = st.mom, sv = st.savings;
      const fixedSum = st.fixed.reduce((a, f) => a + (+f.amount || 0), 0);
      return `${K.nav('설정', '', '#/home')}
        <div class="t-cap1 c3 sub-h">나</div>
        <div class="card glass" style="padding:4px 16px">
          ${row('profile', 'body', '나의 정보', [p.heightCm && p.heightCm + 'cm', p.birthYear && p.birthYear + '년생', '활동량 ' + ACT[p.activity || 'mid']].filter(Boolean).join(' · '))}
          ${row('stages', 'scale', '몸무게 단계 목표', st.weightStages.map(s => s.target + 'kg').join(' → '))}
          ${row('motto', 'spark', '올해의 한 문장', st.settings.motto)}
          ${row('books', 'book', '책 표지 검색', st.settings.booksKey ? '내 키 사용 중' : '무료 공용 검색')}
        </div>
        <div class="t-cap1 c3 sub-h">돈</div>
        <div class="card glass" style="padding:4px 16px">
          ${row('money', 'money', '월급 · 주간 예산', (p.salary ? won(p.salary) + ' · ' : '') + '주 ' + won(st.settings.weeklyBudget))}
          ${row('fixed', 'home2', '고정 지출', st.fixed.length ? st.fixed.length + '개 · 월 ' + won(fixedSum) : '추가해 주세요')}
          ${row('installments', 'cal', '할부', st.installments.length ? st.installments.length + '개' : '추가해 주세요')}
          ${row('mom', 'gift', '엄마께 갚기', m.total ? '남은 금액 ' + won(m.balance) : '설정해 주세요')}
          ${row('savings', 'coin', '적금', sv.monthly ? (sv.name || '적금') + ' · ' + won(sv.balance) : '설정해 주세요')}
        </div>
        <div class="t-cap1 c3 sub-h">알림</div>
        <div class="card glass">
          <div class="row" style="align-items:flex-start"><div class="ibox">${K.icon('bell')}</div><div class="grow"><div class="t-head">아이폰 캘린더에 알림 추가</div>
          <div class="t-cap1 c3" style="margin-top:2px">매일 밤 11시 마음일기 · 일요일 저녁 8시 필라테스 예약 · 일요일 밤 9시 돈 정리</div></div></div>
          <button class="btn btn-m btn-secondary btn-block" id="ics" style="margin-top:12px">${K.icon('download')}알림 파일 받기</button>
          <div class="hint" style="margin:8px 0 0">파일을 열고 '모두 추가'를 누르면 캘린더에 반복 일정으로 들어가요.</div>
        </div>
        <div class="t-cap1 c3 sub-h">백업</div>
        <div class="card glass">
          <div class="t-callout c2">기록은 이 폰에만 저장돼요. 홈 화면에서 앱을 지우면 기록도 함께 지워지니, 가끔 백업해 주세요.</div>
          <div class="t-cap1 c3" style="margin:6px 0 12px">마지막 백업 · ${st.settings.lastBackup || '아직 없어요'}</div>
          <div class="two"><button class="btn btn-m btn-secondary" id="exp">${K.icon('download')}내보내기</button><label class="btn btn-m btn-tertiary">${K.icon('upload')}불러오기<input type="file" id="imp" accept="application/json,.json" hidden></label></div>
        </div>
        <p class="t-cap2 c3" style="text-align:center;margin-top:20px">차곡 · 하루하루 차곡차곡</p>`;
    },
    bind(root, st) {
      root.querySelectorAll('[data-edit]').forEach(r => r.onclick = () => EDITORS[r.dataset.edit](C.app.st));
      root.querySelector('#exp').onclick = () => exportBackup(C.app.st);
      root.querySelector('#imp').onchange = e => { if (e.target.files[0]) importBackup(e.target.files[0]); e.target.value = ''; };
      root.querySelector('#ics').onclick = () => K.download('chagok-alerts.ics', C.ics.buildICS(C.ics.DEFAULT_ALERTS, new Date()), 'text/calendar');
    },
  };
  C.settings = { EDITORS };
})(window.C = window.C || {});
