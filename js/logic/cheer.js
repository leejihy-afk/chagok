// Context-aware cheer line for the Home header. Priority: interview > night > hard yesterday > Monday > general.
(function (C) {
  const GENERAL = [
    '오늘도 하나씩,\n차곡차곡 쌓아봐요.',
    '완벽하지 않아도 괜찮아요.\n기록한 것만으로 충분해요.',
    '천천히 가도 괜찮아요.\n멈추지만 않으면 돼요.',
    '오늘의 나에게\n조금 더 다정해지기로 해요.',
    '작은 체크 하나가\n내일의 나를 만들어요.',
    '숨 한 번 크게 쉬고\n가볍게 시작해요.',
    '어제보다 조금만\n나아도 충분해요.',
    '오늘 할 수 있는 만큼만\n해도 잘한 거예요.',
    '나를 돌보는 것도\n중요한 일이에요.',
    '물 한 잔 마시고\n오늘을 시작해요.',
    '지친 날엔 쉬어가도 돼요.\n그것도 계획의 일부예요.',
    '원래의 나에게\n한 걸음 더 가까워지는 중이에요.',
    '오늘도 나를 위해\n시간을 내줘서 고마워요.',
    '잘하고 있어요.\n생각보다 훨씬 더요.',
    '하루하루가 모여\n큰 변화가 돼요.',
    '비교하지 말고\n어제의 나만 봐요.',
    '조급해하지 않아도 돼요.\n방향이 맞으면 돼요.',
    '오늘은 나를 칭찬할 일\n하나를 찾아봐요.',
    '좋은 하루는\n작은 선택에서 시작돼요.',
    '가볍게 걷고,\n가볍게 먹고, 가볍게 웃어요.',
    '마음이 무거운 날도\n기록하면 조금 가벼워져요.',
    '오늘의 체크 하나면\n충분히 의미 있어요.',
    '포기하지 않는 것 자체가\n이미 대단한 거예요.',
    '내 속도대로\n가면 돼요.',
    '오늘도\n나를 믿어봐요.',
    '조금씩 달라지고 있어요.\n기록이 그걸 말해줘요.',
    '힘든 시기도\n지나가요. 꼭.',
    '좋아하는 노래 한 곡과\n가볍게 출발해요.',
    '오늘 하루,\n나에게 친절하게.',
    '쌓인 기록이\n나를 지켜줄 거예요.',
    '틈틈이 쉬어가며\n오늘도 차곡차곡.',
    '오늘의 나도\n충분히 괜찮아요.',
  ];
  function dayOfYear(d) { return Math.floor((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(d.getFullYear(), 0, 0)) / 86400000); }
  function pickCheer(ctx) {
    const now = ctx.now || new Date();
    if (ctx.nextJobDday === 0) return '오늘이에요.\n준비한 만큼 보여주면 돼요.';
    if (ctx.nextJobDday === 1) return '내일이 면접이에요.\n준비한 만큼 보여주면 돼요.';
    if (now.getHours() >= 21) return '오늘도 수고했어요.\n하루를 차곡차곡 남겨봐요.';
    if ([6, 7, 8].includes(ctx.yesterdayMood)) return '어제 많이 힘들었죠.\n오늘은 하나만 해도 충분해요.';
    if (now.getDay() === 1) return '이번 주 예산이 다시 채워졌어요.\n가볍게 시작해요.';
    return GENERAL[dayOfYear(now) % GENERAL.length];
  }
  C.cheer = { GENERAL, pickCheer };
})(window.C = window.C || {});
