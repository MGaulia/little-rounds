/* A study session never replays a scored Daily or changes a pending Practice puzzle. */
window.createStudy = function createStudy(rounds, warn) {
  'use strict';
  const key = 'little-rounds-study-v1';
  const questions = new Set([...rounds.byId.keys(), ...rounds.questionIds]);
  const validPick = pick => Number.isInteger(pick) && pick >= 0 && pick < 3;
  const validIds = (ids, catalog) => Array.isArray(ids) ? [...new Set(ids.filter(id => catalog.has(id)))] : [];
  const entries = (obj, catalog, valid) => Object.fromEntries(
    Object.entries(obj || {}).filter(([id, value]) => catalog.has(id) && valid(value))
  );

  function restoreSession(raw) {
    if (!Array.isArray(raw?.ids) || !Array.isArray(raw.picks)) return null;
    const { ids, picks, index } = raw;
    if (!ids.length || ids.length > 20 || validIds(ids, questions).length !== ids.length ||
        picks.length > ids.length || !picks.every(rounds.validChoiceKey) ||
        !Number.isInteger(index) || index < 0 || index > picks.length || picks.length > index + 1) return null;
    // Requeue retired choices without losing the other answers or advancing past feedback.
    const answered = [], remaining = [], choices = [];
    let position = 0;
    for (const [i, id] of ids.entries()) {
      const choice = rounds.choiceIndex(id, picks[i]);
      if (choice === undefined) {
        remaining.push(id);
      } else {
        answered.push(id);
        choices.push(choice);
        if (i < index) position++;
      }
    }
    return { ids: answered.concat(remaining), picks: choices, index: position };
  }

  function storedSession(session) {
    if (!session) return null;
    const picks = session.picks.map((index, i) => rounds.choiceKey(session.ids[i], index));
    return { ...session, picks };
  }

  function read() {
    let raw;
    try {
      raw = JSON.parse(localStorage.getItem(key));
    } catch { /* A blocked browser can still play in memory. */ }
    return {
      cases: validIds(raw?.cases, rounds.byId),
      questions: validIds(raw?.questions, questions),
      identification: entries(raw?.identification, rounds.byId, value => typeof value === 'boolean'),
      latest: rounds.readAnswers(raw?.latest),
      session: restoreSession(raw?.session)
    };
  }

  let data = read();
  let writable = true;
  function refresh() {
    if (writable) data = read();
  }
  function update(change, expected) {
    refresh();
    if (expected !== undefined && JSON.stringify(data.session) !== JSON.stringify(expected)) return false;
    change(data);
    try {
      localStorage.setItem(key, JSON.stringify({
        ...data, latest: rounds.storedAnswers(data.latest), session: storedSession(data.session)
      }));
    } catch {
      writable = false;
      warn();
    }
    return true;
  }

  function bookmark(kind, id) {
    if (kind === 'cases' ? !rounds.byId.has(id) : kind !== 'questions' || !questions.has(id)) return;
    update(store => {
      const saved = store[kind];
      if (saved.includes(id)) store[kind] = saved.filter(value => value !== id);
      else saved.unshift(id);
    });
  }

  // Use the last practice decision for review, leaving the original result intact.
  function record(item, choice) {
    update(store => { store.latest[item.id] = choice; });
  }
  function identify(round) {
    update(store => { store.identification[round.id] = rounds.won(round); });
  }
  function missedCases(state) {
    const results = new Map();
    for (const day of Object.keys(state.daily).sort()) {
      const round = state.daily[day];
      if (rounds.done(round)) results.set(round.id, rounds.won(round));
    }
    if (state.practice && rounds.done(state.practice)) {
      results.set(state.practice.id, rounds.won(state.practice));
    }
    for (const [id, solved] of Object.entries(data.identification)) results.set(id, solved);
    return [...results].filter(([, solved]) => !solved).map(([id]) => id);
  }

  function priority(item, answers) {
    const pick = data.latest[item.id] ?? answers[item.id];
    if (pick === undefined) return 1;
    return pick === item.followup.correct ? 2 : 0;
  }

  function select(items, count, answers) {
    const pool = [...items];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.sort((a, b) => priority(a, answers) - priority(b, answers))
      .slice(0, count).map(item => item.id);
  }

  // A stale tab must never advance a session started or answered elsewhere.
  function start(expected, ids) {
    const session = restoreSession({ ids, picks: [], index: 0 });
    return !!session && update(store => { store.session = session; }, expected);
  }

  function answer(id, pick) {
    const session = data.session;
    if (!session || session.ids[session.index] !== id || session.picks.length !== session.index || !validPick(pick)) return false;
    return update(store => {
      store.session.picks.push(pick);
      store.latest[id] = pick;
    }, session);
  }

  function advance() {
    const session = data.session;
    if (!session || session.picks.length !== session.index + 1) return false;
    return update(store => { store.session.index++; }, session);
  }

  return {
    key, refresh, bookmark, record, identify, missedCases, priority, select, start, answer, advance,
    get data() { return data; }
  };
};
