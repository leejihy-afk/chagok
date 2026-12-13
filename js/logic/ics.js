// Builds an .ics with recurring reminders for the iPhone Calendar (the app can't push notifications).
(function (C) {
  const D = C.dates;
  const DAYS = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
  const DEFAULT_ALERTS = [
    { title: '차곡 · 마음일기', body: '아직 안 썼다면 오늘 하루를 남겨봐요.', time: '23:00' },
    { title: '차곡 · 이번 주 돈 정리 5분', body: '이번 주 쓴 돈을 확인해요. 내일 예산이 다시 채워져요.', time: '21:00', weekday: 'SU' },
    { title: '차곡 · 필라테스 예약', body: '이번 주 수업을 예약하고 차곡에 등록해요.', time: '20:00', weekday: 'SU' },
  ];
  const pad = n => String(n).padStart(2, '0');
  const stamp = (d, hm) => d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + 'T' + hm.replace(':', '') + '00';
  const esc = s => String(s).replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
  function buildICS(alerts, from) {
    from = from || new Date();
    const now = new Date();
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//chagok//KO', 'CALSCALE:GREGORIAN'];
    alerts.forEach((a, i) => {
      let start = D.startOfDay(from);
      if (a.weekday) { while (start.getDay() !== DAYS[a.weekday]) start = D.addDays(start, 1); }
      L.push('BEGIN:VEVENT', 'UID:chagok-' + i + '-' + stamp(start, a.time) + '@chagok',
        'DTSTAMP:' + now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''),
        'DTSTART:' + stamp(start, a.time), 'DURATION:PT10M',
        'RRULE:' + (a.weekday ? 'FREQ=WEEKLY;BYDAY=' + a.weekday : 'FREQ=DAILY'),
        'SUMMARY:' + esc(a.title), 'DESCRIPTION:' + esc(a.body || ''),
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(a.body || a.title), 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
    });
    L.push('END:VCALENDAR');
    return L.join('\r\n') + '\r\n';
  }
  C.ics = { DEFAULT_ALERTS, buildICS };
})(window.C = window.C || {});
