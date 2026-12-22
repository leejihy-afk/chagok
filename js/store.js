// All app data lives in one versioned JSON object in localStorage["chagok"].
(function (C) {
  const KEY = 'chagok';
  const VERSION = 1;
  let storage = null; // injectable for tests
  const st = () => storage || window.localStorage;

  function defaults() {
    return {
      version: VERSION,
      profile: { heightCm: null, birthYear: null, activity: 'mid', startWeight: null, startDate: null, salary: null },
      settings: { weeklyBudget: 120000, coffeePrice: 3300, salaryDay: 10, motto: '원래의 나로 돌아가는 해', sleepHours: 7, sleepBed: '23:00' },
      diary: {}, weights: {}, meals: {}, reading: {},
      todos: [], todoLog: {}, sleep: {},
      events: [], spends: [], fixed: [], fixedPaid: {}, installments: [],
      mom: { total: 0, balance: 0, payment: 600000, principal: 500000, day: 10, paidMonths: [] },
      savings: { name: '', start: null, end: null, monthly: 0, day: 11, balance: 0, lastPaidYM: null },
      goals: [], books: [],
      habits: C.habits ? C.habits.DEFAULTS() : [], habitLog: {}, plants: C.plants ? C.plants.DEFAULTS() : { list: [] },
      weightStages: [{ target: 55, due: '2027-03-31' }, { target: 51, due: null }, { target: 48.5, due: null }],
    };
  }

  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);

  function migrate(raw) {
    const d = defaults();
    const out = Object.assign({}, raw);
    Object.keys(d).forEach(k => {
      if (!(k in out) || out[k] == null) out[k] = d[k];
      else if (isObj(d[k]) && isObj(out[k]) && ['profile', 'settings', 'mom', 'savings'].includes(k)) out[k] = Object.assign({}, d[k], out[k]);
    });
    out.fixed = out.fixed.map((f, i) => f && !f.id ? Object.assign({}, f, { id: 'fx' + i }) : f); // stable ids for legacy items
    if (!Array.isArray(out.plants.list)) out.plants = C.plants ? C.plants.DEFAULTS(out.plants) : d.plants; // one shared log → one per plant
    out.version = VERSION;
    return out;
  }

  function load() {
    try { const t = st().getItem(KEY); return migrate(t ? JSON.parse(t) : {}); }
    catch (e) { return defaults(); }
  }
  function save(s) { st().setItem(KEY, JSON.stringify(s)); }
  function update(fn) { const s = load(); fn(s); save(s); return s; }

  function exportJSON(s) { return JSON.stringify(Object.assign({ app: 'chagok' }, s), null, 1); }
  function importJSON(text) {
    let o;
    try { o = JSON.parse(text); } catch (e) { throw new Error('형식이 올바르지 않아요'); }
    if (!isObj(o) || o.app !== 'chagok') throw new Error('차곡 백업 파일이 아니에요');
    delete o.app;
    return migrate(o);
  }
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  C.store = { defaults, migrate, load, save, update, exportJSON, importJSON, uid, useStorage: s => { storage = s; } };
})(window.C = window.C || {});
