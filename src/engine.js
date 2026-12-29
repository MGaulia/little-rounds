/* A round has up to five clue actions and a follow-up. A null action is a skipped clue. */
(() => {
  const {
    banks, rotation, covers = {}, learning = {}, choiceKeys = {}, puzzles = [], questions = [],
    questionFile, questionIds = questions.map(item => item.id)
  } = JSON.parse(document.querySelector('#case-data').textContent);
  const byId = new Map([...Object.values(banks).flat(), ...puzzles].map(item => [item.id, item]));
  const assessmentIds = new Set(banks.assessments.map(item => item.id));
  for (const puzzle of puzzles) {
    if (['Assessment', 'Classification'].includes(puzzle.category)) assessmentIds.add(puzzle.id);
  }
  const editions = rotation.editions;
  // Keep the original picker order even when a new daily edition takes effect.
  const cases = [...new Set([...editions[0].caseIds, ...byId.keys()])].map(id => byId.get(id));
  const millisecondsPerDay = 86400000;
  const ordinal = date => Date.parse(date + 'T00:00:00Z') / millisecondsPerDay;
  const firstDay = ordinal(editions[0].from);

  function dayKey(date = new Date()) {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return [date.getFullYear(), month, day].join('-');
  }
  const dailyNumber = key => ordinal(key) - firstDay + 1;

  function scheduled(caseIds, offset) {
    const index = ((offset % caseIds.length) + caseIds.length) % caseIds.length;
    return byId.get(caseIds[index]);
  }

  const editionCase = (edition, date) => scheduled(edition.caseIds, ordinal(date) - ordinal(edition.from));

  // Dated editions are kept only to read rounds played before catalog-wide release.
  const historicalIds = editions[editions.length - 1].caseIds;
  const previouslyReleased = new Set(historicalIds);
  const dailyIds = [...byId.keys()].filter(id => !previouslyReleased.has(id)).concat(historicalIds);

  function dailyCase(date) {
    if (date >= rotation.catalogFrom) return scheduled(dailyIds, ordinal(date) - ordinal(rotation.catalogFrom));
    let edition = editions[0];
    for (const candidate of editions) {
      if (candidate.from > date) break;
      edition = candidate;
    }
    return editionCase(edition, date);
  }

  // Keep dates in calendar order across local DST transitions. Use the played
  // case when an older build served a different rotation on this device.
  function archive(today, daily, limit) {
    const days = [];
    const start = ordinal(today) - 1;
    for (let day = start; day >= firstDay && days.length < limit; day--) {
      const date = new Date(day * millisecondsPerDay).toISOString().slice(0, 10);
      const saved = daily[date];
      const id = saved?.id || rotation.archive?.[date] || dailyCase(date).id;
      days.push({ date, item: byId.get(id), played: !!saved && complete(saved) });
    }
    return days;
  }

  // Older devices may have a saved round from the original 24-case rotation.
  const originalDailyCase = date => scheduled(rotation.legacy, ordinal(date) - firstDay);
  function validSavedDaily(date, id) {
    if (date >= rotation.catalogFrom) return byId.has(id);
    // An offline copy can start a round before it learns about a newer edition.
    return originalDailyCase(date)?.id === id || editions.some((edition, i) =>
      (i === 0 || edition.from <= date) && editionCase(edition, date)?.id === id);
  }
  const normalized = value => String(value).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  const names = new Map(cases.map(item => [item.id, [item.answer, ...item.aliases].map(normalized)]));

  function matches(query, preferredCategories = []) {
    const q = normalized(query);
    if (!q) return [];
    // Exact names and aliases always win. For partial matches, rank the broad
    // answer type in the prompt ahead of unrelated prefixes (e.g. “ankle”).
    const rank = item => {
      const terms = names.get(item.id);
      if (terms.includes(q)) return 0;
      const offset = preferredCategories.includes(item.category) ? 0 : 3;
      if (terms[0].startsWith(q)) return offset + 1;
      if (terms.some(term => term.startsWith(q))) return offset + 2;
      return terms.some(term => term.includes(q)) ? offset + 3 : Infinity;
    };
    return cases
      .map(item => ({ item, score: rank(item) }))
      .filter(hit => Number.isFinite(hit.score))
      .sort((a, b) => a.score - b.score || a.item.answer.localeCompare(b.item.answer))
      .map(hit => hit.item);
  }
  function exact(query) {
    const term = normalized(query);
    return cases.find(item => names.get(item.id).includes(term));
  }

  // Use current option positions in memory, stable choice keys in storage.
  // The build omits unchanged questions whose keys match the original ABC order.
  const originalKeys = [0, 1, 2];
  const keysById = new Map();
  for (const id of [...byId.keys(), ...questionIds]) {
    keysById.set(id, Object.hasOwn(choiceKeys, id) ? choiceKeys[id] : originalKeys);
  }
  const choiceKey = (id, index) => keysById.get(id)?.[index];
  const validChoiceKey = key => originalKeys.includes(key) || (typeof key === 'string' && /^[0-9a-f]{16}$/.test(key));
  function choiceIndex(id, key) {
    const index = keysById.get(id)?.indexOf(key);
    return index >= 0 ? index : undefined;
  }
  function readAnswers(raw) {
    const answers = Object.create(null);
    for (const [id, key] of Object.entries(raw || {})) {
      const index = choiceIndex(id, key);
      if (index !== undefined) answers[id] = index;
    }
    return answers;
  }
  function storedAnswers(answers) {
    return Object.fromEntries(Object.entries(answers).map(([id, index]) => [id, choiceKey(id, index)]));
  }
  function storedRound(round) {
    if (!Number.isInteger(round?.followupAnswer)) return round;
    return { ...round, followupAnswer: choiceKey(round.id, round.followupAnswer) };
  }

  function cleanRound(obj) {
    if (!obj || !byId.has(obj.id) || !Array.isArray(obj.actions)) return null;
    const actions = [];
    for (const id of obj.actions.slice(0, 5)) {
      if (id !== null && (!byId.has(id) || actions.includes(id))) break;
      actions.push(id);
      if (id === obj.id) break;
    }
    const round = { id: obj.id, actions };
    if (done(round) && Object.hasOwn(obj, 'followupAnswer')) {
      const key = obj.followupAnswer;
      // A retired choice keeps completion credit like a pre-follow-up round,
      // without assigning a verdict to a different answer.
      round.followupAnswer = validChoiceKey(key) ? choiceIndex(obj.id, key) : null;
    }
    return round;
  }
  const won = round => round.actions.includes(round.id);
  const done = round => won(round) || round.actions.length >= 5;
  // Completed rounds saved before follow-ups became required have no answer field.
  const complete = round => done(round) && round.followupAnswer !== null;
  const revealed = round => Math.min(5, round.actions.length + (done(round) ? 0 : 1));

  function addAction(round, guess) {
    if (done(round) || (guess !== null && (!byId.has(guess) || round.actions.includes(guess)))) return false;
    // The last attempt is a guess. cleanRound still accepts reveals from older saves.
    if (guess === null && revealed(round) === 5) return false;
    round.actions.push(guess);
    if (done(round)) round.followupAnswer = null;
    return true;
  }

  function stats(daily, today) {
    const days = Object.keys(daily).filter(key => complete(daily[key]) && key <= today).sort();
    const wins = days.filter(key => won(daily[key]));
    const winDays = new Set(wins.map(ordinal));
    let d = ordinal(today);
    if (!winDays.has(d) && !days.includes(today)) d--;
    let streak = 0;
    while (winDays.has(d--)) streak++;
    return {
      played: days.length,
      won: wins.length,
      streak,
      distribution: Array.from({
        length: 5
      }, (_, i) => wins.filter(key => daily[key].actions.length === i + 1).length)
    };
  }
  window.Rounds = {
    cases,
    covers,
    learning,
    archive,
    questions,
    questionFile,
    questionIds,
    byId,
    assessmentIds,
    dayKey,
    dailyCase,
    originalDailyCase,
    validSavedDaily,
    dailyNumber,
    normalized,
    matches,
    exact,
    choiceKey,
    choiceIndex,
    validChoiceKey,
    readAnswers,
    storedAnswers,
    storedRound,
    cleanRound,
    won,
    done,
    complete,
    revealed,
    addAction,
    stats
  };
})();
