// First-run setup (4 steps) + shared form helpers (C.form).
(function (C) {
  const K = C.kit, D = C.dates;

  // ---------- form helpers (used by setup, settings and other screens) ----------
  // field: { k, label, type: 'num'|'text'|'date'|'month'|'time'|'select'|'area', unit, ph, options:[[v,l]], hint }
  function fieldHTML(f, v) {
    const val = v == null ? '' : v;
    const ph = f.ph ? ` placeholder="${K.esc(f.ph)}"` : '';
    let input;
    if (f.type === 'select') input = `<select data-k="${f.k}">${f.options.map(([ov, ol]) => `<option value="${K.esc(ov)}" ${String(ov) === String(val) ? 'selected' : ''}>${K.esc(ol)}</option>`).join('')}</select>`;
    else if (f.type === 'toggle') return `<label class="field toggle"><span class="t-cap1">${K.esc(f.label)}</span><input type="checkbox" class="sw" data-k="${f.k}" ${val === false ? '' : 'checked'}></label>${f.hint ? `<div class="hint">${K.esc(f.hint)}</div>` : ''}`;
    else if (f.type === 'area') input = `<textarea data-k="${f.k}" rows="3"${ph}>${K.esc(val)}</textarea>`;
    else if (f.type === 'num') input = `<input data-k="${f.k}" data-num="1" ${f.money ? 'data-money="1" inputmode="numeric"' : 'inputmode="decimal"'} value="${val === '' ? '' : K.esc(f.money ? Number(val).toLocaleString('ko-KR') : val)}"${ph}>`;
    else input = `<input data-k="${f.k}" type="${f.type || 'text'}" value="${K.esc(val)}"${ph}>`;
    return `<label class="field ${f.inline ? 'inline' : ''}"><span class="t-cap1">${K.esc(f.label)}${f.unit ? ' · ' + K.esc(f.unit) : ''}</span>${input}</label>${f.hint ? `<div class="hint">${K.esc(f.hint)}</div>` : ''}`;
  }
  const fieldsHTML = (fields, vals) => fields.map(f => fieldHTML(f, (vals || {})[f.k])).join('');
  function readFields(root, fields) {
    const out = {};
    fields.forEach(f => {
      const el = root.querySelector(`[data-k="${f.k}"]`); if (!el) return;
      const raw = el.value.trim();
      out[f.k] = f.type === 'toggle' ? el.checked : f.type === 'num' ? (raw === '' ? null : K.num(raw)) : raw;
    });
    return out;
  }
  function liveMoney(root) {
    root.querySelectorAll('input[data-money]').forEach(inp => inp.addEventListener('input', () => {
      const n = K.num(inp.value); inp.value = inp.value.trim() === '' ? '' : n.toLocaleString('ko-KR');
    }));
  }
  // Generic edit sheet. onSave(values) → return false to keep open.
  function formSheet(title, fields, vals, onSave, opts = {}) {
    K.sheet(`<h3 class="t-title2">${K.esc(title)}</h3>${opts.top || ''}<div class="fs">${fieldsHTML(fields, vals)}</div>
      <div class="acts">${opts.onDelete ? '<button class="btn btn-m btn-tertiary" data-del>삭제</button>' : '<button class="btn btn-m btn-tertiary" data-close>취소</button>'}<button class="btn btn-m btn-primary" data-save>${K.esc(opts.saveLabel || '저장')}</button></div>`,
    (el, close) => {
      liveMoney(el);
      if (opts.bind) opts.bind(el);
      el.querySelector('[data-save]').onclick = () => { if (onSave(readFields(el, fields), el) !== false) close(); };
      const del = el.querySelector('[data-del]');
      if (del) del.onclick = () => { opts.onDelete(); close(); };
    });
  }
  C.form = { fieldHTML, fieldsHTML, readFields, formSheet, liveMoney };

  // ---------- default goals ----------
  function defaultGoals() {
    const g = (o) => Object.assign({ id: C.store.uid(), status: 'active', quarter: null }, o);
    return [
      g({ title: '이직 성공', icon: 'brief', type: 'stage', link: 'job', stages: C.goals.JOB_STAGES, due: '2027-04-30', quarter: 1, route: '#/goals/job' }),
      g({ title: '몸무게 단계 목표', icon: 'scale', type: 'number', link: 'weight', quarter: 1 }),
      g({ title: '필라테스 주 3회', icon: 'yoga', type: 'count', link: 'pilates', per: 'week', countTarget: 3 }),
      g({ title: '한 달에 한 권', icon: 'book', type: 'count', link: 'books', per: 'year', countTarget: 12, route: '#/goals/books' }),
      g({ title: '엄마께 갚기', icon: 'gift', type: 'number', link: 'mom' }),
      g({ title: '적금 모으기', icon: 'coin', type: 'number', link: 'savings', target: 8100000 }),
      g({ title: '영어 공부', icon: 'lang', type: 'check', done: false, note: '강의 정하는 중' }),
      g({ title: '운전면허', icon: 'car', type: 'stage', stages: ['학과', '기능', '도로주행', '합격'], stageIndex: 0, note: '2분기 이후 시작', quarter: 2 }),
    ];
  }

  // ---------- setup screen ----------
  let step = 0, draft = null;
  const today = () => new Date();
  const STEPS = [
    {
      title: '반가워요!\n나에 대해 조금만 알려주세요', sub: '식단 피드백과 몸무게 목표에 쓰여요. 폰 안에만 저장돼요.',
      fields: [
        { k: 'heightCm', label: '키', unit: 'cm', type: 'num', ph: '160' },
        { k: 'birthYear', label: '태어난 해', type: 'num', ph: '1995' },
        { k: 'activity', label: '평소 활동량', type: 'select', options: [['low', '적음 · 주로 앉아서 일해요'], ['mid', '보통 · 주 1~3회 운동'], ['high', '많음 · 주 4회 이상 운동']] },
        { k: 'startWeight', label: '오늘 몸무게', unit: 'kg', type: 'num', ph: '60.0' },
        { k: 'stage1', label: '1단계 목표 몸무게', unit: 'kg', type: 'num' },
        { k: 'stage1due', label: '1단계 기한', type: 'date' },
      ],
    },
    {
      title: '돈 흐름을\n가볍게 잡아볼게요', sub: '주간 예산은 식비·장보기·카페·쇼핑·기타를 합친 금액이에요.',
      fields: [
        { k: 'salary', label: '월 실수령액', unit: '원', type: 'num', money: 1, ph: '0' },
        { k: 'salaryDay', label: '월급날', unit: '일', type: 'num' },
        { k: 'weeklyBudget', label: '주간 예산', unit: '원', type: 'num', money: 1 },
        { k: 'coffeePrice', label: '모닝커피 한 잔', unit: '원', type: 'num', money: 1, hint: '평일 모닝커피는 예산과 따로 계산해요.' },
      ],
    },
    {
      title: '갚는 돈과\n모으는 돈', sub: '지금 모르면 비워두고 나중에 설정에서 채워도 돼요.',
      fields: [
        { k: 'momTotal', label: '엄마께 빌린 총액', unit: '원', type: 'num', money: 1, ph: '0' },
        { k: 'momBalance', label: '지금 남은 금액', unit: '원', type: 'num', money: 1, ph: '0' },
        { k: 'momPayment', label: '매달 드리는 금액', unit: '원', type: 'num', money: 1 },
        { k: 'momPrincipal', label: '그중 원금으로 빠지는 금액', unit: '원', type: 'num', money: 1 },
        { k: 'momPaid', label: '이번 달 상환', type: 'select', options: [['1', '이미 드렸어요'], ['0', '아직이에요']] },
        { k: 'savName', label: '적금 이름', type: 'text', ph: '예: 청년미래적금' },
        { k: 'savBalance', label: '지금까지 모은 금액', unit: '원', type: 'num', money: 1, ph: '0' },
        { k: 'savMonthly', label: '매달 넣는 금액', unit: '원', type: 'num', money: 1, ph: '0' },
        { k: 'savDay', label: '자동이체일', unit: '일', type: 'num' },
        { k: 'savEnd', label: '만기일', type: 'date' },
        { k: 'savPaid', label: '이번 달 적금', type: 'select', options: [['1', '이미 넣었어요'], ['0', '아직이에요']] },
      ],
    },
    {
      title: '2027년은\n어떤 해가 되면 좋을까요?', sub: '목표 화면 맨 위에 보여요. 언제든 바꿀 수 있어요.',
      fields: [{ k: 'motto', label: '올해의 한 문장', type: 'text' }],
    },
  ];

  function initDraft(st) {
    const t = today(), d = t.getDate();
    return {
      heightCm: null, birthYear: null, activity: 'mid', startWeight: null, stage1: 55, stage1due: '2027-03-31',
      salary: null, salaryDay: 10, weeklyBudget: st.settings.weeklyBudget, coffeePrice: st.settings.coffeePrice,
      momTotal: null, momBalance: null, momPayment: 600000, momPrincipal: 500000, momPaid: d >= 10 ? '1' : '0',
      savName: '', savBalance: null, savMonthly: null, savDay: 11, savEnd: '', savPaid: d >= 11 ? '1' : '0',
      motto: st.settings.motto,
    };
  }

  function finish() {
    const d = draft, now = today(), key = D.dayKey(now), ymNow = D.ym(now);
    C.app.save(s => {
      Object.assign(s.profile, { heightCm: d.heightCm, birthYear: d.birthYear, activity: d.activity, startWeight: d.startWeight, startDate: key, salary: d.salary });
      Object.assign(s.settings, { salaryDay: d.salaryDay || 10, weeklyBudget: d.weeklyBudget || 120000, coffeePrice: d.coffeePrice == null ? 3300 : d.coffeePrice, motto: d.motto || s.settings.motto });
      if (d.startWeight) s.weights[key] = d.startWeight;
      if (d.stage1) s.weightStages[0] = { target: d.stage1, due: d.stage1due || null };
      if (d.momTotal) {
        s.mom = Object.assign(s.mom, { total: d.momTotal, balance: d.momBalance == null ? d.momTotal : d.momBalance, payment: d.momPayment || 0, principal: d.momPrincipal || d.momPayment || 1, paidMonths: d.momPaid === '1' ? [ymNow] : [] });
      }
      if (d.savMonthly || d.savBalance) {
        s.savings = Object.assign(s.savings, { name: d.savName || '적금', balance: d.savBalance || 0, monthly: d.savMonthly || 0, day: d.savDay || 11, end: d.savEnd || null, lastPaidYM: d.savPaid === '1' ? ymNow : D.addMonthsYM(ymNow, -1) });
      }
      if (!s.goals.length) s.goals = defaultGoals();
    });
    step = 0; draft = null;
    C.app.go('#/home');
    setTimeout(() => K.toast('차곡을 시작해요'), 300);
  }

  C.screens.setup = {
    cta: true,
    render(st) {
      if (!draft) draft = initDraft(st);
      const s = STEPS[step];
      return `<div class="setup-dots">${STEPS.map((_, i) => `<i class="${i === step ? 'on' : ''}"></i>`).join('')}</div>
        <div class="nav" style="margin-top:-8px">${step ? `<button class="icon-btn glass" id="prev" aria-label="이전">${K.icon('back')}</button>` : '<span style="width:40px"></span>'}<div></div><div class="side">${step === 2 ? '<button class="btn btn-text btn-s" id="skip">건너뛰기</button>' : ''}</div></div>
        <h1 class="t-title1" style="white-space:pre-line;margin:4px 0 6px">${K.esc(s.title)}</h1>
        <p class="t-callout c2" style="margin-bottom:20px">${K.esc(s.sub)}</p>
        <div id="fs">${C.form.fieldsHTML(s.fields, draft)}</div>
        <div class="bottom-cta"><button class="btn btn-l btn-primary btn-block" id="next">${step === STEPS.length - 1 ? '차곡 시작하기' : '다음'}</button></div>`;
    },
    bind(root) {
      const s = STEPS[step];
      C.form.liveMoney(root);
      const keep = () => Object.assign(draft, C.form.readFields(root, s.fields));
      root.querySelector('#next').onclick = () => {
        keep();
        if (step === 0 && !draft.startWeight) { K.toast('오늘 몸무게를 알려주세요'); return; }
        if (step === STEPS.length - 1) return finish();
        step++; C.app.render();
      };
      const prev = root.querySelector('#prev'); if (prev) prev.onclick = () => { keep(); step--; C.app.render(); };
      const skip = root.querySelector('#skip'); if (skip) skip.onclick = () => { s.fields.forEach(f => { if (f.k.startsWith('mom') || f.k.startsWith('sav')) draft[f.k] = null; }); step++; C.app.render(); };
    },
  };
})(window.C = window.C || {});
