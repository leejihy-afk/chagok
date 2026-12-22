// Boot + hash router. Screens register in C.screens: { render(st, params) → html, bind(root, st, params), tab?, cta? }.
(function (C) {
  C.screens = C.screens || {};
  const ROUTES = [
    ['#/setup', 'setup'], ['#/home', 'home'],
    ['#/calendar', 'calendar'], ['#/calendar/diary/:day', 'diary'],
    ['#/routine', 'routine'], ['#/routine/:tab', 'routine'],
    ['#/body', 'body'], ['#/body/meal/:day', 'meal'], ['#/body/weight/:day', 'weight'], ['#/body/sleep/:day', 'sleep'],
    ['#/money', 'money'], ['#/money/spends', 'spends'], ['#/money/spend/:id', 'spend'],
    ['#/goals', 'goals'], ['#/goals/job', 'job'], ['#/goals/job/:id', 'prep'], ['#/goals/item/:id', 'goal'],
    ['#/settings', 'settings'],
  ];
  const TABS = [['#/home', 'home', 'Home'], ['#/calendar', 'cal', 'Calendar'], ['#/routine', 'repeat', 'Routine'], ['#/body', 'body', 'Body'], ['#/money', 'money', 'Money']];
  // addresses from before the redesign (saved goals still point at them)
  const canon = h => h === '#/goals/books' ? '#/routine/books' : h.replace(/^#\/mind/, '#/calendar');

  function match(hash) {
    for (const [pat, name] of ROUTES) {
      const pp = pat.split('/'), hp = hash.split('/');
      if (pp.length !== hp.length) continue;
      const params = {}; let okk = true;
      pp.forEach((p, i) => { if (p.startsWith(':')) params[p.slice(1)] = decodeURIComponent(hp[i]); else if (p !== hp[i]) okk = false; });
      if (okk) return { name, params };
    }
    return null;
  }

  const app = {
    st: null,
    draft: {}, // unsaved record-screen input; survives re-renders, cleared when the address changes
    save(fn) { app.st = C.store.update(fn); return app.st; },
    go(hash) { if (location.hash === hash) app.render(); else location.hash = hash; },
    back(fallback) { if (history.length > 1 && app._navigated) history.back(); else app.go(fallback || '#/home'); },
    render() {
      app.st = C.store.load();
      let hash = location.hash || '#/home';
      if (!app.st.profile.startDate && hash !== '#/setup') { location.replace('#/setup'); hash = '#/setup'; }
      if (canon(hash) !== hash) { hash = canon(hash); history.replaceState(null, '', hash); }
      const m = match(hash) || { name: 'home', params: {} };
      const scr = C.screens[m.name] || C.screens.home;
      const view = document.getElementById('view');
      view.className = scr.cta ? 'with-cta' : '';
      view.innerHTML = scr.render(app.st, m.params);
      const tabbar = document.getElementById('tabbar');
      const top = '#/' + hash.split('/')[1];
      tabbar.style.display = scr.tab ? '' : 'none';
      tabbar.innerHTML = TABS.map(([h, ic, label]) => `<a class="tab ${top === h ? 'on' : ''}" href="${h}">${C.kit.icon(ic)}${label}</a>`).join('');
      view.querySelectorAll('[data-back]').forEach(b => b.onclick = () => app.back(b.dataset.back !== 'history' ? b.dataset.back : null));
      view.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => app.go(b.dataset.go)));
      if (scr.bind) scr.bind(view, app.st, m.params);
      C.kit.fitBig(view);
      if (!app._keepScroll) window.scrollTo(0, 0);
      app._keepScroll = false;
    },
    refresh() { app._keepScroll = true; app.render(); },
  };
  C.app = app;

  window.addEventListener('hashchange', () => { app._navigated = true; app.draft = {}; app.render(); });
  window.addEventListener('DOMContentLoaded', () => {
    app.render();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => C.kit.fitBig(document.getElementById('view')));
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
  });
  // re-render when returning to the app (date may have changed)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !document.querySelector('.sheet')) app.refresh(); });
})(window.C = window.C || {});
