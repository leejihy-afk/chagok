// Mood statistics for the Mind calendar.
(function (C) {
  const NAMES = ['기쁨', '행복', '뿌듯', '평온', '피곤', '불안', '슬픔', '우울', '화남'];
  function monthMood(diary, ymStr) {
    const counts = new Array(9).fill(0);
    Object.keys(diary || {}).forEach(k => {
      const e = diary[k];
      if (k.startsWith(ymStr + '-') && e && Number.isInteger(e.mood) && e.mood >= 0 && e.mood < 9) counts[e.mood]++;
    });
    const top = counts.map((days, mood) => ({ mood, days })).filter(x => x.days > 0).sort((a, b) => b.days - a.days || a.mood - b.mood);
    return { counts, top, total: counts.reduce((a, b) => a + b, 0) };
  }
  C.mood = { NAMES, monthMood };
})(window.C = window.C || {});
