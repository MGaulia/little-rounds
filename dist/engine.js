/* A round consists of up to five actions. A null action is a skipped clue. */
(() => {
  const originalCases = window.ORTHO_CASES
    .flatMap((item, i) => [item, window.ASSESSMENT_CASES[i], window.NEURO_CASES[i]])
    .map(item => ({...item, ...window.CONSULTATIONS[item.id]}));
  const newCases = window.GAIT_CASES.flatMap((item, i) =>
    [item, window.DEVELOPMENT_CASES[i], window.CLINIC_CASES[i]].filter(Boolean));
  // The first two daily rounds were already available before this edition.
  const cases = originalCases.flatMap((item, i) => {
    const addition = newCases[i - 2];
    return addition ? [addition, item] : [item];
  });
  const byId = new Map(cases.map(item => [item.id, item]));
  const epoch = Date.UTC(2026, 11, 5) / 86400000;
  const dayKey = (date = new Date()) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
  const ordinal = key => Date.parse(key + 'T00:00:00Z') / 86400000;
  const dailyNumber = key => ordinal(key) - epoch + 1;
  function scheduled(deck, date) {
    const day = dailyNumber(date) - 1;
    return deck[((day % deck.length) + deck.length) % deck.length];
  }
  const dailyCase = date => scheduled(cases, date);
  const originalDailyCase = date => scheduled(originalCases, date);
  const normalized = value => String(value).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const names = new Map(cases.map(item => [item.id, [item.answer, ...item.aliases].map(normalized)]));
  function matches(query) {
    const q = normalized(query);
    if (!q) return [];
    const rank = item => {
      const terms = names.get(item.id);
      if (terms.includes(q)) return 0;
      if (terms.some(term => term.startsWith(q))) return 1;
      return terms.some(term => term.includes(q)) ? 2 : 3;
    };
    return cases.map(item => ({item, score: rank(item)})).filter(hit => hit.score < 3)
      .sort((a, b) => a.score - b.score || a.item.answer.localeCompare(b.item.answer)).map(hit => hit.item);
  }
  const exact = query => cases.find(item => names.get(item.id).includes(normalized(query)));
  function cleanRound(obj) {
    if (!obj || !byId.has(obj.id) || !Array.isArray(obj.actions)) return null;
    const actions = [];
    for (const id of obj.actions.slice(0, 5)) {
      if (id !== null && (!byId.has(id) || actions.includes(id))) break;
      actions.push(id);
      if (id === obj.id) break;
    }
    return {id:obj.id, actions};
  }
  const won = round => round.actions.includes(round.id);
  const done = round => won(round) || round.actions.length >= 5;
  const revealed = round => Math.min(5, round.actions.length + (done(round) ? 0 : 1));
  function addAction(round, guess) {
    if (done(round) || (guess !== null && (!byId.has(guess) || round.actions.includes(guess)))) return false;
    round.actions.push(guess);
    return true;
  }
  function stats(daily, today) {
    const days = Object.keys(daily).filter(key => done(daily[key]) && key <= today).sort();
    const wins = days.filter(key => won(daily[key]));
    const winDays = new Set(wins.map(ordinal));
    let d = ordinal(today);
    if (!winDays.has(d) && !days.includes(today)) d--;
    let streak = 0;
    while (winDays.has(d--)) streak++;
    return {played:days.length, won:wins.length, streak, distribution:Array.from({length:5}, (_, i) => wins.filter(key => daily[key].actions.length === i + 1).length)};
  }
  window.Rounds = {cases, byId, dayKey, dailyCase, originalDailyCase, dailyNumber, normalized, matches, exact, cleanRound, won, done, revealed, addAction, stats};
})();
