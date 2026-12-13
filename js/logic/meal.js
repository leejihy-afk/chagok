// Rule-based daily meal feedback from tags. Gentle tone, never shaming.
(function (C) {
  const TAGS = ['단백질', '채소', '간식', '야식', '과식'];
  const GOOD = ['단백질', '채소'];
  const BAD = ['간식', '야식', '과식'];
  const SLOTS = [['breakfast', '아침'], ['lunch', '점심'], ['dinner', '저녁'], ['snack', '간식']];
  const logged = m => m && ((m.text && m.text.trim()) || (m.tags && m.tags.length));
  const countMeals = day => SLOTS.filter(([k]) => logged((day || {})[k])).length;
  const BAD_LINE = {
    과식: '조금 많이 먹은 끼니가 있었네요.',
    야식: '야식이 있었네요.',
    간식: '간식이 조금 있었네요.',
  };
  const AFTER = ' 괜찮아요, 내일 아침을 가볍게 시작해봐요.';

  function mealFeedback(day) {
    day = day || {};
    if (!countMeals(day)) return { tone: 'none', title: '오늘 식단을 기록해볼까요?', body: '한 줄이면 충분해요.' };
    const tagsOf = slots => slots.flatMap(k => (day[k] && day[k].tags) || []);
    const all = tagsOf(['breakfast', 'lunch', 'dinner', 'snack']);
    const good = all.filter(t => GOOD.includes(t));
    const bad = BAD.filter(t => all.includes(t));
    if (!good.length && !bad.length) return { tone: 'neutral', title: '기록한 것만으로도 잘했어요', body: '태그를 고르면 더 자세히 알려드릴게요.' };
    if (!bad.length) {
      const both = good.includes('단백질') && good.includes('채소');
      return { tone: 'good', title: '오늘 식단 아주 좋았어요!', body: (both ? '단백질이랑 채소를 잘 챙겼어요.' : '건강하게 챙겨 먹었어요.') + ' 이 페이스면 목표에 충분히 닿아요.' };
    }
    const dayGood = tagsOf(['breakfast', 'lunch']).some(t => GOOD.includes(t));
    const dayBad = tagsOf(['breakfast', 'lunch']).some(t => BAD.includes(t));
    const line = BAD_LINE[bad.includes('과식') ? '과식' : bad[0]];
    if (dayGood && !dayBad) return { tone: 'soft', title: '낮엔 정말 잘 챙겼어요!', body: '저녁에 ' + line.replace('끼니가 있었네요', '편이었네요') + AFTER };
    return { tone: 'soft', title: '오늘은 조금 아쉬웠지만 괜찮아요', body: line + AFTER };
  }

  C.meal = { TAGS, SLOTS, countMeals, mealFeedback };
})(window.C = window.C || {});
