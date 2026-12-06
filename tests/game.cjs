const assert = require('node:assert/strict');
const { existsSync, readdirSync, readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { html, catalog, openGame } = require('./browser.cjs');

function submitGuess(game, answer) {
  game.input('answer-field', answer);
  game.submit();
}

test('the published page embeds its scripts, styles, fonts and icon', () => {
  assert.doesNotMatch(html, /<script[^>]*src=|<link[^>]*href="(?!data:)|<img[^>]*src="(?!data:)/i);
  assert.doesNotMatch(html, /__[A-Z][A-Z0-9_]+__/);
  const styles = html.match(/<style>([\s\S]*?)<\/style>/)[1];
  for (const filename of ['spectral-semibold-latin.woff2', 'dm-sans-latin.woff2']) {
    const font = readFileSync(path.join(__dirname, '..', 'src', 'assets', 'fonts', filename));
    assert.equal(font.toString('ascii', 0, 4), 'wOF2', filename);
    assert(styles.includes('data:font/woff2;base64,' + font.toString('base64')), filename);
  }
  assert.match(html, /data:image\/svg\+xml;base64,/);
});

test('each case has five clues and unambiguous names', () => {
  const { rounds } = openGame();
  const terms = new Map();
  assert.equal(rounds.byId.size, Object.values(catalog.banks).flat().length + catalog.puzzles.length);
  for (const item of rounds.cases) {
    assert.match(item.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.equal(item.clues.length, 5, item.id);
    assert(item.question.endsWith('?') && item.explanation && item.category && item.topic, item.id);
    for (const clue of item.clues) assert(clue.label && clue.text.trim().length > 10, item.id);
    for (const term of [item.answer, ...item.aliases]) {
      const normalized = rounds.normalized(term);
      assert(normalized && (!terms.has(normalized) || terms.get(normalized) === item.id), term);
      terms.set(normalized, item.id);
      assert.equal(rounds.exact(term).id, item.id, term);
      assert.equal(rounds.matches(term)[0].id, item.id, term);
    }
  }
});

test('the published catalog includes every puzzle file and each dated edition in order', () => {
  const content = path.join(__dirname, '..', 'content');
  function records(folder) {
    const dir = path.join(content, folder);
    if (!existsSync(dir)) return [];
    return readdirSync(dir).filter(name => name.endsWith('.json')).sort()
      .map(name => JSON.parse(readFileSync(path.join(dir, name), 'utf8')));
  }
  const rotation = JSON.parse(readFileSync(path.join(content, 'rotation.json'), 'utf8'));
  assert.deepEqual(catalog.puzzles, records('puzzles'));
  assert.deepEqual(catalog.rotation.legacy, rotation.legacy);
  assert.deepEqual(catalog.rotation.editions, [...rotation.editions, ...records('editions')]);
});

test('clinic questions have unique IDs, distinct choices and a cited answer', () => {
  const cases = Object.values(catalog.banks).flat().concat(catalog.puzzles);
  const all = cases.concat(catalog.questions);
  assert.equal(new Set(all.map(item => item.id)).size, all.length);
  for (const item of catalog.questions) {
    assert.match(item.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert(item.question.trim(), item.id);
    assert(Array.isArray(item.sets), item.id);
    assert(item.sets.every(set => ['everyday', 'referrals', 'gait', 'development', 'assessment'].includes(set)), item.id);
    assert.equal(new Set(item.sets).size, item.sets.length, item.id);
  }
  for (const item of all) {
    assert(item.sources.length > 0, item.id);
    for (const source of item.sources) {
      assert.equal(new URL(source.url).protocol, 'https:', item.id);
      assert(source.org && source.title, item.id);
    }
    const question = item.followup;
    assert(question.prompt && question.rationale.trim().length > 20, item.id);
    assert.equal(question.options.length, 3, item.id);
    assert.equal(new Set(question.options).size, 3, item.id);
    assert(question.options.every(option => option.trim()), item.id);
    assert(Number.isInteger(question.correct) && question.options[question.correct], item.id);
    assert(Number.isInteger(question.source) && item.sources[question.source], item.id);
  }
});

test('all five solve paths and the final loss terminate every round', () => {
  const { rounds } = openGame();
  for (const item of rounds.cases) {
    for (let skips = 0; skips < 5; skips++) {
      const round = { id: item.id, actions: [] };
      for (let i = 0; i < skips; i++) assert(rounds.addAction(round, null));
      assert(rounds.addAction(round, item.id));
      assert(rounds.won(round) && rounds.done(round));
      assert.equal(rounds.revealed(round), skips + 1);
      assert.equal(rounds.addAction(round, null), false);
      assert.deepEqual(JSON.parse(JSON.stringify(rounds.cleanRound(round))), round);
    }
    const loss = { id: item.id, actions: [] };
    for (let i = 0; i < 5; i++) assert(rounds.addAction(loss, null));
    assert(rounds.done(loss) && !rounds.won(loss));
    assert.equal(rounds.addAction(loss, item.id), false);
  }
});

test('each daily rotation follows its published order and wraps at the end', () => {
  const { rounds } = openGame();
  for (const [index, edition] of catalog.rotation.editions.entries()) {
    const start = Date.parse(edition.from + 'T00:00:00Z');
    const next = catalog.rotation.editions[index + 1];
    for (let offset = 0; offset < edition.caseIds.length * 2; offset++) {
      const day = new Date(start + offset * 86400000).toISOString().slice(0, 10);
      if (next && day >= next.from) break;
      assert.equal(rounds.dailyCase(day).id, edition.caseIds[offset % edition.caseIds.length], day);
    }
  }
});

test('new case files appear in practice and guesses independently of the daily edition', () => {
  const item = {
    ...catalog.banks.assessments[0],
    id: 'fixture-new-assessment', answer: 'Fixture assessment', aliases: ['FXTEST'],
    topic: 'Cardiorespiratory', category: 'Assessment', question: 'Which fixture assessment fits?'
  };
  const previous = openGame();
  const data = JSON.stringify({ ...catalog, puzzles: [...catalog.puzzles, item] });
  // Keep the practice draw deterministic if the topic already contains other cases.
  const storage = new Map([['little-rounds-v1', JSON.stringify({ seen: Array.from(previous.rounds.byId.keys()) })]]);
  const game = openGame(storage, '#practice', data);
  assert.deepEqual(Array.from(game.rounds.cases, c => c.id), [...Array.from(previous.rounds.cases, c => c.id), item.id]);
  assert.equal(game.rounds.dailyCase(game.rounds.dayKey()).id, previous.rounds.dailyCase(previous.rounds.dayKey()).id);
  assert.equal(game.rounds.matches('FXTEST')[0].id, item.id);
  assert(game.page().includes('data-topic="Cardiorespiratory"'));
  game.practice(item.topic);
  assert.equal(game.saved().practice.id, item.id);
  submitGuess(game, 'FXTEST');
  assert.match(game.page(), /Solved in 1 of 5/);
  game.navigate('questions');
  game.change('clinic-set', 'assessment');
  game.change('clinic-jump', item.id);
  game.pick(item.id, item.followup.correct);
  assert.match(game.reload().page(), /That’s right/);
});

test('a future daily edition starts on its date and preserves a round started on an older schedule', () => {
  const start = '2099-04-21';
  const old = openGame(new Map(), '', JSON.stringify(catalog), start);
  const priorCase = old.rounds.dailyCase(start);
  const newCase = old.rounds.cases.find(c => c.id !== priorCase.id && c.id !== old.rounds.originalDailyCase(start).id);
  const edition = { from: start, caseIds: [newCase.id, priorCase.id] };
  const data = JSON.stringify({ ...catalog, rotation: { ...catalog.rotation, editions: [...catalog.rotation.editions, edition] } });
  const fresh = openGame(new Map(), '', data, start);
  assert.equal(fresh.rounds.dailyCase('2099-04-20').id, old.rounds.dailyCase('2099-04-20').id);
  assert.equal(fresh.rounds.dailyCase(start).id, newCase.id);
  assert.equal(fresh.rounds.dailyCase('2099-04-22').id, priorCase.id);
  assert.deepEqual(Array.from(fresh.rounds.cases, c => c.id), Array.from(old.rounds.cases, c => c.id));
  old.action('skip');
  const upgraded = openGame(old.storage, '', data, start);
  assert.match(upgraded.page(), /Clue 2 of 5/);
  submitGuess(upgraded, priorCase.answer);
  assert.match(upgraded.page(), /Solved in 2 of 5/);
  assert.deepEqual(upgraded.saved().daily[start], { id: priorCase.id, actions: [null, priorCase.id] });
});

test('the daily puzzle checks guesses, accepts keyboard selection and resumes after reload', () => {
  let game = openGame();
  const today = game.rounds.dayKey();
  const target = game.rounds.dailyCase(today);
  const wrong = game.rounds.cases.find(c => c.id !== target.id);
  assert(game.page().includes(target.clues[0].text));
  assert(!game.page().includes(target.clues[4].text));
  submitGuess(game, 'unrecognized word');
  assert.match(game.element('#form-error').textContent, /Choose/);
  assert.equal(game.storage.size, 0);
  submitGuess(game, wrong.answer);
  submitGuess(game, wrong.answer);
  assert.match(game.element('#form-error').textContent, /already/);
  assert.equal(game.saved().daily[today].actions.length, 1);
  game.action('skip');
  game = game.reload();
  assert(game.page().includes(target.clues[2].text));
  game.input('answer-field', target.aliases[0]);
  game.key('ArrowDown');
  game.key('Enter');
  assert.equal(game.element('#answer-field').value, target.answer);
  game.submit();
  assert.match(game.page(), /Solved in 3 of 5/);
  assert(game.page().includes(target.sources[0].url));
  game.action('stats');
  assert.match(game.element('#dialog-content').innerHTML, /Day streak/);
  game.action('close');
  assert(!game.element('#overlay').open);
});

test('a live round shows one current clue and keeps earlier clues and attempts in closed recaps', () => {
  const game = openGame();
  const target = game.rounds.dailyCase(game.rounds.dayKey());
  const wrong = game.rounds.cases.find(item => item.id !== target.id);

  for (let i = 0; i < target.clues.length; i++) {
    const page = game.page();
    const recaps = [...page.matchAll(/<details\b([^>]*)>([\s\S]*?)<\/details>/g)];
    const current = page.replace(/<details\b[^>]*>[\s\S]*?<\/details>/g, '');
    assert(current.includes(`Clue ${i + 1} of 5`));
    assert(current.includes(target.clues[i].text));
    assert(!page.includes(target.answer));
    for (const clue of target.clues.slice(i + 1)) assert(!page.includes(clue.text));

    const earlier = recaps.find(([, , body]) => body.includes('Earlier clues'));
    const history = recaps.find(([, , body]) => body.includes('Your attempts'));
    if (i === 0) {
      assert.equal(earlier, undefined);
      assert.equal(history, undefined);
      submitGuess(game, wrong.answer);
    } else {
      assert(earlier && history);
      assert.doesNotMatch(earlier[1], /\bopen\b/);
      assert.doesNotMatch(history[1], /\bopen\b/);
      for (const clue of target.clues.slice(0, i)) {
        assert(!current.includes(clue.text));
        assert(earlier[2].includes(clue.text));
      }
      assert(history[2].includes(`Your attempts (${i})`));
      assert(history[2].includes(wrong.answer));
      assert(history[2].includes('Incorrect'));
      assert.equal((history[2].match(/>Skipped</g) || []).length, i - 1);
      if (i < target.clues.length - 1) game.action('skip');
    }
  }
});

test('practice excludes the daily answer and asks before revealing the final clue', () => {
  const game = openGame();
  game.navigate('practice');
  game.practice();
  const id = game.saved().practice.id;
  assert.notEqual(id, game.rounds.dailyCase(game.rounds.dayKey()).id);
  for (let i = 0; i < 5; i++) game.action('skip');
  assert.equal(game.saved().practice.actions.length, 4);
  assert(game.element('#overlay').open);
  game.action('close');
  game.action('skip');
  game.action('finish');
  assert.match(game.page(), /Round complete/);
  assert.equal(game.saved().completedPractice, 1);
  game.action('next-practice');
  assert.notEqual(game.saved().practice.id, id);
});

test('source search filters by a known term and handles an empty result', () => {
  const game = openGame();
  game.navigate('sources');
  game.change('source-filter', 'All topics');
  game.input('source-q', 'Hammersmith');
  assert.match(game.element('#source-results').innerHTML, /Hammersmith/);
  game.input('source-q', 'unmatchedzz');
  assert.match(game.element('#source-results').innerHTML, /No matches/);
});

test('clinic choices cite the rationale, support retries and keep an independent score', () => {
  let game = openGame();
  const daily = game.rounds.dailyCase(game.rounds.dayKey());
  submitGuess(game, daily.answer);
  const dailyScore = game.saved().daily;
  game.navigate('questions');
  game.change('clinic-set', 'all');
  const items = [...game.rounds.cases, ...catalog.questions];
  for (const item of items) {
    const q = item.followup;
    game.change('clinic-jump', item.id);
    assert.match(game.page(), /id="clinic-prompt"/);
    assert.doesNotMatch(game.page(), /id="clinic-feedback"/);
    const wrong = (q.correct + 1) % q.options.length;
    game.pick(item.id, wrong);
    assert.equal(game.answers().answers[item.id], wrong);
    assert.match(game.page(), /Why this answer\?/);
    assert.match(game.page(), /Correct answer/);
    assert(game.page().includes(item.sources[q.source].url.replace(/&/g, '&amp;')));
    game.action('retry-clinic', item.id);
    assert.equal(game.answers().answers[item.id], undefined);
    game.pick(item.id, q.correct);
    assert.match(game.page(), /That’s right/);
    assert.equal(game.answers().answers[item.id], q.correct);
  }
  assert.equal(Object.keys(game.answers().answers).length, items.length);
  game = game.reload();
  assert.match(game.page(), /That’s right/);
  const previous = game.answers().id;
  game.action('next-clinic');
  assert.notEqual(game.answers().id, previous);
  for (const set of ['everyday', 'referrals', 'gait', 'development', 'assessment', 'all']) {
    game.change('clinic-set', set);
    assert.equal(game.answers().set, set);
    assert.match(game.page(), /clinic-choice/);
  }
  game.navigate('daily');
  assert.match(game.page(), /One more question/);
  game.action('retry-clinic', daily.id);
  game.pick(daily.id, daily.followup.correct);
  assert.deepEqual(game.saved().daily, dailyScore);
});

test('standalone questions join their sets, retain mixed progress and stay out of word puzzles', () => {
  const baseline = openGame();
  const today = baseline.rounds.dayKey();
  const daily = baseline.rounds.dailyCase(today);
  const legacy = baseline.rounds.cases.find(item => item.id !== daily.id);
  const item = {
    id: 'fixture-extra-question',
    sets: ['referrals', 'assessment'],
    question: 'Fixture question',
    sources: legacy.sources,
    followup: legacy.followup
  };
  const data = JSON.stringify({ ...catalog, questions: [...catalog.questions, item] });
  // A device with an in-progress word puzzle and an answer from the original clinic deck.
  baseline.action('skip');
  const wordSave = baseline.storage.get('little-rounds-v1');
  const oldAnswers = { [legacy.id]: legacy.followup.correct };
  baseline.storage.set('little-rounds-questions-v1', JSON.stringify({ set: 'all', id: legacy.id, answers: oldAnswers }));
  let game = openGame(baseline.storage, '#questions', data);
  assert.match(game.page(), /That’s right/);
  assert(game.page().includes(`value="${legacy.id}" selected`));
  assert(!game.page().includes(`value="${daily.id}"`));

  for (const set of ['everyday', 'gait', 'development', 'assessment', 'referrals', 'all']) {
    game.change('clinic-set', set);
    assert.equal(game.page().includes(`value="${item.id}"`), set === 'all' || item.sets.includes(set), set);
  }
  game.change('clinic-jump', item.id);
  game.pick(item.id, item.followup.correct);
  game = game.reload();
  assert(game.page().includes(`value="${item.id}" selected`));
  assert.match(game.page(), /That’s right/);
  assert.deepEqual(game.answers().answers, { ...oldAnswers, [item.id]: item.followup.correct });
  game.action('retry-clinic', item.id);
  assert.deepEqual(game.answers().answers, oldAnswers);
  assert.equal(game.storage.get('little-rounds-v1'), wordSave);
  assert.equal(game.rounds.dailyCase(today).id, daily.id);
  assert.deepEqual(Array.from(game.rounds.cases, c => c.id), Array.from(baseline.rounds.cases, c => c.id));
  assert.equal(game.rounds.byId.has(item.id), false);
});

test('a completed round from the original daily rotation survives a save', () => {
  const game = openGame();
  const date = '2026-12-07';
  const legacy = game.rounds.originalDailyCase(date);
  assert.notEqual(legacy.id, game.rounds.dailyCase(date).id);
  const daily = { [date]: { id: legacy.id, actions: [legacy.id] } };
  game.storage.set('little-rounds-v1', JSON.stringify({ daily }));
  const reopened = game.reload();
  reopened.navigate('practice');
  reopened.practice();
  assert.deepEqual(reopened.saved().daily[date], daily[date]);
});
