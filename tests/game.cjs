const assert = require('node:assert/strict');
const { existsSync, readdirSync, readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { html, catalog, openGame } = require('./browser.cjs');

function submitGuess(game, answer) {
  game.input('answer-field', answer);
  game.submit();
  if (game.element('#answer-field').dataset.confirmGuess) game.submit();
}

function caseCopy(html) {
  return html.replace(/<\/?span\b[^>]*>/g, '');
}

test('the published page embeds its scripts, styles and logo', () => {
  assert.doesNotMatch(html, /<script[^>]*src=|<link[^>]*href="(?!data:)|<img[^>]*src="(?!data:)/i);
  assert.match(html, /<img\b[^>]*src="data:image\/svg\+xml;base64,/);
  assert.doesNotMatch(html, /class="case-art"|__HERO_IMAGE__/);
});

test('Home previews the daily case until completion and offers the appropriate action without changing progress', () => {
  const game = openGame();
  const item = game.rounds.dailyCase(game.rounds.dayKey());
  function checkHome(action) {
    const page = game.page();
    assert.deepEqual(game.currentNav(), ['home']);
    if (action === 'View today’s result') {
      assert(!caseCopy(page).includes(item.question));
      assert.match(page, /Identified in 2 of 5 attempts/);
      assert.match(page, /Follow-up correct/);
    } else {
      assert(caseCopy(page).includes(item.question));
    }
    assert(page.includes(`href="#daily">${action}`));
    assert.doesNotMatch(page, /id="guess-form"|class="result-panel"/);
    for (const mode of ['practice', 'questions', 'sources']) {
      assert(page.includes(`href="#${mode}"`), mode);
    }
  }
  checkHome('Play the daily round');
  assert.equal(game.storage.size, 0);

  function revisit(action, progress) {
    const before = new Map(game.storage);
    game.navigate('home');
    checkHome(action);
    assert(game.page().includes(`<p class="st-how">${progress}</p>`));
    assert.deepEqual(game.storage, before);
    game.navigate('daily');
  }
  game.navigate('daily');
  assert.deepEqual(game.currentNav(), ['daily']);
  assert.match(game.page(), /Clue 1 of 5/);
  game.input('answer-field', 'draft guess');
  revisit('Resume the daily round', 'Clue 1 of 5');
  game.action('skip');
  revisit('Resume the daily round', 'Clue 2 of 5');
  assert.match(game.page(), /Clue 2 of 5/);
  submitGuess(game, item.answer);
  revisit('Continue to the follow-up', 'Solved in 2 of 5');
  assert.match(game.page(), /Choose an answer to finish the round/);
  game.pick(item.id, item.followup.correct);
  revisit('View today’s result', 'New round at midnight, your time.');
  assert.match(game.page(), /Round complete/);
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

test('all five solve paths and the final loss open a pending follow-up', () => {
  const { rounds } = openGame();
  for (const item of rounds.cases) {
    for (let skips = 0; skips < 5; skips++) {
      const round = { id: item.id, actions: [] };
      for (let i = 0; i < skips; i++) assert(rounds.addAction(round, null));
      assert(rounds.addAction(round, item.id));
      assert(rounds.won(round) && rounds.done(round));
      assert.equal(round.followupAnswer, null);
      assert.equal(rounds.complete(round), false);
      assert.equal(rounds.revealed(round), skips + 1);
      assert.equal(rounds.addAction(round, null), false);
      assert.deepEqual(JSON.parse(JSON.stringify(rounds.cleanRound(round))), round);
    }
    const loss = { id: item.id, actions: [] };
    for (let i = 0; i < 5; i++) assert(rounds.addAction(loss, null));
    assert(rounds.done(loss) && !rounds.won(loss));
    assert.equal(loss.followupAnswer, null);
    assert.equal(rounds.complete(loss), false);
    assert.equal(rounds.addAction(loss, item.id), false);
  }
});

test('historical Daily rounds follow their published orders', () => {
  const { rounds } = openGame();
  for (const [index, edition] of catalog.rotation.editions.entries()) {
    const start = Date.parse(edition.from + 'T00:00:00Z');
    const next = catalog.rotation.editions[index + 1];
    for (let offset = 0; offset < edition.caseIds.length * 2; offset++) {
      const day = new Date(start + offset * 86400000).toISOString().slice(0, 10);
      if (day >= catalog.rotation.catalogFrom || (next && day >= next.from)) break;
      assert.equal(rounds.dailyCase(day).id, edition.caseIds[offset % edition.caseIds.length], day);
    }
  }
});

test('new case files appear in practice, guesses and Clinic Q&A', () => {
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
  game.action('jump-clinic', item.id);
  game.pick(item.id, item.followup.correct);
  assert.match(game.reload().page(), /class="decision-status">Your answer · Correct/);
});

test('a newly published puzzle is immediately selectable and joins the entire Daily pool', () => {
  const item = { ...catalog.puzzles[0], id: 'release-fixture', question: 'Which new case is this?' };
  const data = JSON.stringify({ ...catalog, puzzles: [item, ...catalog.puzzles] });
  const date = '2026-12-08';
  const game = openGame(new Map(), '#practice', data, date);
  game.input('practice-search', item.question);
  assert(game.element('#practice-results').innerHTML.includes(item.question));
  assert(game.element('#practice-results').innerHTML.includes(`data-case="${item.id}"`));
  game.action('pick-practice', item.id);
  assert.equal(game.saved().practice.id, item.id);
  const ids = new Set();
  for (let offset = 0; offset < game.rounds.cases.length; offset++) {
    const day = new Date(Date.parse(date) + offset * 86400000).toISOString().slice(0, 10);
    ids.add(game.rounds.dailyCase(day).id);
  }
  assert.deepEqual(ids, new Set(game.rounds.byId.keys()));
  const old = openGame(new Map(), '#daily', JSON.stringify(catalog), date);
  old.action('skip');
  const saved = old.saved().daily[date];
  assert.notEqual(saved.id, game.rounds.dailyCase(date).id);
  const upgraded = openGame(old.storage, '#daily', data, date);
  assert(caseCopy(upgraded.page()).includes(upgraded.rounds.byId.get(saved.id).question));
  assert.match(upgraded.page(), /Clue 2 of 5/);
});

test('the daily puzzle checks guesses, accepts keyboard selection and resumes after reload', () => {
  let game = openGame(new Map(), '#daily');
  const today = game.rounds.dayKey();
  const target = game.rounds.dailyCase(today);
  const wrong = game.rounds.cases.find(c => c.id !== target.id);
  assert(game.page().includes(target.clues[0].text));
  assert(!game.page().includes(target.clues[4].text));
  submitGuess(game, 'unrecognized word');
  assert.match(game.element('#form-error').textContent, /No matching terms/);
  assert.equal(game.element('#answer-field').attrs['aria-expanded'], 'false');
  assert.equal(game.element('#answer-hint').textContent, '');
  assert.equal(game.storage.has('little-rounds-v1'), false);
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

test('a partial Guess reopens suggestions and a touch selection fills the answer without submitting', () => {
  const game = openGame(new Map(), '#daily');
  const field = game.element('#answer-field');
  const list = game.element('#answer-list');
  const error = game.element('#form-error');
  game.input('answer-field', 'Ret');
  const matches = game.rounds.matches('Ret').slice(0, 6);
  const index = matches.findIndex(item => item.id === 'rett-syndrome');
  assert(index >= 0);
  assert(!list.hidden && list.innerHTML.includes(matches[index].answer));
  game.blurAnswer(game.element('#menu-toggle'));
  assert(list.hidden);
  game.submit();
  assert.match(error.textContent, /Choose/);
  assert(!list.hidden && list.innerHTML.includes(matches[index].answer));
  assert.equal(field.attrs['aria-expanded'], 'true');
  assert.equal(game.storage.has('little-rounds-v1'), false);

  game.tapSuggestion(index);
  assert.equal(field.value, matches[index].answer);
  assert.equal(error.textContent, '');
  assert.equal(field.attrs['aria-invalid'], undefined);
  assert.equal(field.attrs['aria-expanded'], 'false');
  assert(list.hidden);
  assert.equal(game.storage.has('little-rounds-v1'), false);
  game.submit();
  assert.match(error.textContent, /Different answer type/);
  assert.equal(game.storage.has('little-rounds-v1'), false);
  game.submit();
  assert.deepEqual(game.saved().daily[game.rounds.dayKey()].actions, [matches[index].id]);
});

test('autocomplete excludes earlier guesses and their aliases only within the current round', () => {
  let game = openGame(new Map(), '#daily');
  const rejected = game.rounds.byId.get('tibial-spine-avulsion');
  assert.notEqual(game.rounds.dailyCase(game.rounds.dayKey()).id, rejected.id);
  function suggests(query) {
    game.input('answer-field', query);
    return game.element('#answer-list').innerHTML.includes(`>${rejected.answer}</button>`);
  }
  assert(suggests('tibial'));
  submitGuess(game, rejected.aliases[0]);
  game = game.reload();
  assert(!suggests('tibial'));
  assert.match(game.element('#answer-list').innerHTML, /role="option"/);
  assert(!suggests(rejected.aliases[0]));
  assert.doesNotMatch(game.element('#answer-list').innerHTML, /role="option"/);
  game.submit();
  assert.match(game.element('#form-error').textContent, /already tried/);
  assert.deepEqual(game.saved().daily[game.rounds.dayKey()].actions, [rejected.id]);

  game.navigate('practice');
  game.practice('Motor development');
  assert(suggests(rejected.aliases[0]));
  game.tapSuggestion(0);
  game.submit();
  if (game.element('#answer-field').dataset.confirmGuess) game.submit();
  assert(!suggests('tibial'));
  game.action('skip-puzzle');
  game.action('confirm-skip-puzzle');
  assert(suggests('tibial'));
  game.navigate('daily');
  assert(!suggests('tibial'));
});

test('an outside click dismisses suggestions after a touch blur with no destination', () => {
  const game = openGame(new Map(), '#daily');
  const list = game.element('#answer-list');
  game.input('answer-field', 'Re');
  game.blurAnswer();
  assert(!list.hidden);
  game.clickElement(game.element('#main'));
  assert(list.hidden);
  assert.equal(game.element('#answer-field').attrs['aria-expanded'], 'false');
  assert.equal(game.storage.has('little-rounds-v1'), false);
});

test('suggestions fit above the keyboard and follow changes to the visible viewport', () => {
  const game = openGame(new Map(), '#daily');
  const combo = game.element('.combo');
  const list = game.element('#answer-list');
  combo.rect = { top: 320, bottom: 360, height: 40 };
  list.rect = { height: 240 };
  game.viewportChange('resize', { offsetTop: 0, height: 750 });
  game.input('answer-field', 'Re');
  assert.equal(list.dataset.placement, 'below');
  assert.equal(combo.style.marginBottom, '243px');

  game.viewportChange('resize', { height: 410 });
  assert.equal(list.dataset.placement, 'above');
  assert.equal(combo.style.marginBottom, '');
  game.viewportChange('scroll', { offsetTop: 170 });
  assert.equal(list.dataset.placement, 'below');
  const maxHeight = Number.parseFloat(list.style.maxHeight);
  const controlsHeight = game.element('.skip-line').getBoundingClientRect().height;
  assert(maxHeight > 0 && maxHeight + controlsHeight <= 170 + 410 - combo.rect.bottom);
  assert.equal(Number.parseFloat(combo.style.marginBottom), maxHeight + 3);
  assert.equal(game.element('#answer-field').attrs['aria-expanded'], 'true');
  game.key('Escape');
  assert.equal(combo.style.marginBottom, '');
});

test('Guess stays in place while tapping below open suggestions', () => {
  const game = openGame(new Map(), '#daily');
  const guess = game.element('#guess-form button');
  const combo = game.element('.combo');
  const item = game.rounds.dailyCase(game.rounds.dayKey());
  game.input('answer-field', item.answer);
  const reserved = combo.style.marginBottom;
  assert(Number.parseFloat(reserved) > 0);
  game.pointerDown(guess);
  game.blurAnswer(guess);
  assert.equal(combo.style.marginBottom, reserved);
  game.clickElement(guess);
  game.submit();
  assert.match(game.page(), /Choose an answer to finish the round/);
});

test('a tap on Next clue keeps the control in place until the click advances the round', () => {
  const game = openGame(new Map(), '#daily');
  const next = game.element('[data-action="skip"]');
  next.dataset.action = 'skip';
  const list = game.element('#answer-list');
  const combo = game.element('.combo');
  game.input('answer-field', 'Re');
  const reserved = combo.style.marginBottom;
  assert(Number.parseFloat(reserved) > 0);
  game.pointerDown(next);
  game.blurAnswer(next);
  assert(!list.hidden);
  assert.equal(combo.style.marginBottom, reserved);
  game.clickElement(next);
  assert.deepEqual(game.saved().daily[game.rounds.dayKey()].actions, [null]);
  assert.equal(combo.style.marginBottom, '');
});

test('daily and practice ask for a name without giving away a narrow clinical category', () => {
  const daily = openGame(new Map(), '#daily');
  assert.match(daily.page(), /<label for="answer-field">Name the injury<\/label>/);
  const examples = [
    ['primary-ciliary-dyskinesia', 'Name the condition'],
    ['gmfcs', 'Name the assessment or measure'],
    ['single-leg-hop', 'Name the movement or activity'],
    ['motor-regression', 'Name the finding or pattern'],
    ['ankle-foot-orthosis', 'Name the equipment'],
    ['return-to-sport', 'Name the approach to care'],
    ['mechanical-insufflation-exsufflation', 'Name the treatment or procedure'],
    ['fontan-circulation', 'Name the clinical term'],
    ['corrected-age', 'Name the clinical term']
  ];
  for (const [id, prompt] of examples) {
    const storage = new Map([['little-rounds-v1', JSON.stringify({ practice: { id, actions: [] } })]]);
    const game = openGame(storage, '#play');
    const target = game.rounds.byId.get(id);
    assert(game.page().includes(`<label for="answer-field">${prompt}</label>`), id);
    assert.match(game.page(), /class="edition-line">Mixed practice</);
    game.input('answer-field', target.aliases[0] || target.answer);
    const options = game.element('#answer-list').innerHTML;
    assert(options.includes(target.answer), id);
    assert(!options.includes(`>${target.category}<`), id);
    assert(!game.page().includes(target.clues[4].text), id);
  }
});

function clueRows(markup) {
  return [...markup.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map(([, row]) => row);
}

function recapSteps(page, summary) {
  const disclosures = [...page.matchAll(/<details\b([^>]*)>\s*<summary>([^<]+)<\/summary>([\s\S]*?)<\/details>/g)];
  const matches = disclosures.filter(([, , title]) => title === summary);
  assert.equal(matches.length, 1, summary);
  const [, attributes, , body] = matches[0];
  assert.doesNotMatch(attributes, /\bopen\b/);
  return clueRows(body);
}

for (const mode of ['daily', 'practice']) {
  test(`the ${mode} round lists each revealed clue with its own attempt in order`, () => {
    const storage = new Map([['little-rounds-v1', JSON.stringify({ practice: { id: 'gmfcs', actions: [] } })]]);
    let game = openGame(storage, mode === 'practice' ? '#play' : '#daily');
    const target = mode === 'practice' ? game.rounds.byId.get('gmfcs') : game.rounds.dailyCase(game.rounds.dayKey());
    const wrong = game.rounds.cases.filter(item => item.id !== target.id).slice(0, 2);
    for (let step = 0; step < target.clues.length; step++) {
      const page = game.page();
      const visible = page.replace(/<details\b[^>]*>[\s\S]*?<\/details>/g, '');
      const lists = visible.match(/<ol class="clue-list"[^>]*>[\s\S]*?<\/ol>/g) || [];
      assert.equal(lists.length, 1);
      const [list] = lists;
      const afterList = visible.slice(visible.indexOf(list) + list.length).trimStart();
      assert(afterList.startsWith('<section class="answer-panel"'));
      const earlier = step ? recapSteps(page, `Earlier clues (${step})`) : [];
      const rows = [...earlier, ...clueRows(list)];
      assert.equal(rows.length, step + 1);
      assert(!page.includes(target.answer));
      for (const clue of target.clues.slice(step + 1)) assert(!page.includes(clue.text));

      assert.equal((page.match(/was incorrect\./g) || []).length, Math.min(step, wrong.length));
      for (const [index, row] of rows.entries()) {
        const clue = target.clues[index];
        assert(row.includes(`Clue ${index + 1} of ${target.clues.length}`));
        assert(row.includes(clue.label) && row.includes(clue.text));
        assert.equal(page.split(clue.text).length - 1, 1);
        if (index === step) assert.doesNotMatch(row, /was incorrect\.|Skipped/);
        else if (index < wrong.length) {
          const feedback = `<strong>${wrong[index].answer}</strong> was incorrect.`;
          assert(row.indexOf(feedback) > row.indexOf(clue.text));
        } else assert(row.indexOf('Skipped') > row.indexOf(clue.text));
      }
      if (step < wrong.length) submitGuess(game, wrong[step].answer);
      else if (step < target.clues.length - 1) game.action('skip');
      if (step === 1) game = game.reload();
    }
  });
}

test('the finished recap includes all five clues and only the attempts actually made', () => {
  for (const skips of [0, 4]) {
    const game = openGame(new Map(), '#daily');
    const target = game.rounds.dailyCase(game.rounds.dayKey());
    for (let i = 0; i < skips; i++) game.action('skip');
    submitGuess(game, target.answer);
    const page = game.reload().page();
    assert(page.includes(`Solved in ${skips + 1} of 5`));
    assert(!page.includes('class="clue-list"'));
    const rows = recapSteps(page, 'Review the round');
    assert.equal(rows.length, target.clues.length);
    for (const [index, row] of rows.entries()) {
      assert(row.includes(target.clues[index].text));
      if (index < skips) assert(row.includes('Skipped'));
      else if (index === skips) assert(row.includes(`${target.answer} · Correct`));
      else assert(!row.includes('attempt-status'));
    }
  }
});

function assertFollowupLayout(page, nextAction, answered) {
  const explanation = page.indexOf('class="explanation"');
  const followup = page.indexOf('Follow-up on this case');
  assert(explanation >= 0 && followup >= 0);
  assert(explanation > followup);
  if (answered) {
    assert.match(page, /class="round-complete"/);
    assert.doesNotMatch(page, /class="round-steps"|class="case-layout"/);
    const feedback = page.indexOf('id="clinic-feedback"');
    const actions = page.indexOf('class="result-actions"');
    const review = page.indexOf('<summary>Case and answer choices</summary>');
    assert(followup < feedback && feedback < actions && actions < review && review < explanation);
    assert(page.indexOf('id="clinic-prompt"') > explanation);
  } else {
    assert.match(page, /aria-current="step"[^>]*>.*Case follow-up/);
    assert.match(page, /class="case-layout"/);
  }
  assert(page.indexOf('References for the case') > followup);
  for (const action of [nextAction, 'share']) {
    const button = page.match(new RegExp(`<button\\b[^>]*data-action="${action}"[^>]*>`));
    if (answered) {
      assert(button && button.index > followup, action);
      assert.doesNotMatch(button[0], /\bdisabled\b/);
    } else if (button) {
      assert.match(button[0], /\bdisabled\b/, action);
    }
  }
}

test('a reopened result keeps the case, choices, attempts and full citations in three review sections', () => {
  const game = openGame(new Map(), '#daily');
  const item = game.rounds.dailyCase(game.rounds.dayKey());
  const other = game.rounds.cases.find(c => c.id !== item.id);
  submitGuess(game, other.answer);
  game.action('skip');
  submitGuess(game, item.answer);
  game.pick(item.id, item.followup.correct);
  const page = game.reload().page();
  const sections = page.split('<details class="recap ');
  assert.equal(sections.length, 4);
  const [result, question, history, references] = sections;
  assert.match(result, /Solved in 3 of 5/);
  assert(result.includes(item.followup.rationale));
  assert(result.includes(item.sources[item.followup.source].url));
  assert(caseCopy(question).includes(item.question));
  assert(question.includes(item.explanation));
  assert(caseCopy(question).includes(item.followup.casePrompt || item.followup.prompt));
  for (const option of item.followup.options) assert(question.includes(option));
  assert.match(history, /Clues and guesses/);
  assert.match(history, /Skipped/);
  for (const clue of item.clues) assert(history.includes(clue.text));
  assert(history.includes(other.answer) && history.includes(other.explanation));
  assert.match(references, /References for the case/);
  for (const source of item.sources) {
    assert(references.includes(source.url.replaceAll('&', '&amp;')));
    assert(references.includes(source.title.replaceAll('&', '&amp;').replaceAll("'", '&#39;')));
  }
});

for (const mode of ['daily', 'practice']) {
  for (const solve of [true, false]) {
    test(`the ${mode} follow-up counts once after a ${solve ? 'solve' : 'reveal'}`, () => {
      const isDaily = mode === 'daily';
      let game = openGame(new Map(), isDaily ? '#daily' : '#practice');
      const today = game.rounds.dayKey();
      if (!isDaily) game.practice();
      const item = isDaily ? game.rounds.dailyCase(today) : game.rounds.byId.get(game.saved().practice.id);
      const current = () => isDaily ? game.saved().daily[today] : game.saved().practice;
      const stats = () => game.rounds.stats(game.saved().daily, today);
      const nextAction = isDaily ? 'open-practice' : 'next-practice';
      assert.doesNotMatch(game.page(), /Follow-up on this case/);
      if (solve) submitGuess(game, item.answer);
      else {
        for (let i = 0; i < 5; i++) game.action('skip');
        game.action('finish');
      }

      game = game.reload();
      assert.equal(current().followupAnswer, null);
      assert.equal(game.rounds.complete(current()), false);
      assert.equal(stats().played, 0);
      assert.equal(game.saved().completedPractice, 0);
      assertFollowupLayout(game.page(), nextAction, false);
      assert.match(game.page(), /Choose an answer to finish the round/);
      if (isDaily) {
        assert.doesNotMatch(game.page(), /data-action="skip-puzzle"/);
        const before = game.saved();
        game.action('skip-puzzle');
        assert.deepEqual(game.saved(), before);
        assert.match(game.page(), /Choose an answer to finish the round/);
      }
      const staleTab = game.reload();
      const correct = item.followup.correct;
      const wrong = (correct + 1) % item.followup.options.length;
      // A wrong follow-up still finishes a solved case. A right one does not turn a reveal into a solve.
      const choice = solve ? wrong : correct;
      game.pick(item.id, choice);
      assert.match(game.page(), choice === correct ? /class="decision-status">Case follow-up · Correct/ : /class="chosen-answer"><strong>Case follow-up · Incorrect/);
      if (choice !== correct) {
        assert(game.page().indexOf('Case follow-up · Incorrect') < game.page().indexOf('class="correct-answer"'));
      }
      assert.equal(current().followupAnswer, choice);
      assert.equal(game.answers().answers[item.id], choice);
      assert.equal(game.rounds.complete(current()), true);
      assertFollowupLayout(game.page(), nextAction, true);

      staleTab.pick(item.id, (choice + 1) % item.followup.options.length);
      game = game.reload();
      assert.equal(current().followupAnswer, choice);
      assertFollowupLayout(game.page(), nextAction, true);
      assert.equal(stats().played, isDaily ? 1 : 0);
      assert.equal(stats().won, isDaily && solve ? 1 : 0);
      assert.equal(stats().streak, isDaily && solve ? 1 : 0);
      assert.equal(game.saved().completedPractice, isDaily ? 0 : 1);
    });
  }
}

test('the cough-machine case continues the family story while Clinic Q&A retains its standalone prompt', () => {
  const id = 'mechanical-insufflation-exsufflation';
  const storage = new Map([['little-rounds-v1', JSON.stringify({ practice: { id, actions: [] } })]]);
  const game = openGame(storage, '#questions');
  const item = game.rounds.byId.get(id);
  const { casePrompt, prompt, correct } = item.followup;
  assert.match(casePrompt, /his brother/i);
  assert.match(prompt, /two brothers with Duchenne/i);
  game.change('clinic-set', 'all');
  game.action('jump-clinic', id);
  assert(caseCopy(game.page()).includes(prompt));
  assert(!caseCopy(game.page()).includes(casePrompt));
  const standaloneChoice = (correct + 1) % item.followup.options.length;
  game.pick(id, standaloneChoice);
  game.navigate('play');
  submitGuess(game, item.answer);
  assert(caseCopy(game.page()).includes(casePrompt));
  assert(!caseCopy(game.page()).includes(prompt));
  assert.doesNotMatch(game.page(), /id="clinic-feedback"/);
  assert.equal(game.saved().practice.followupAnswer, null);
  game.pick(id, correct);
  const wordSave = game.storage.get('little-rounds-v1');
  game.navigate('questions');
  assert.equal(game.answers().answers[id], standaloneChoice);
  assert.match(game.page(), /class="chosen-answer"><strong>Your answer · Incorrect/);
  game.action('retry-clinic', id);
  assert.equal(game.answers().answers[id], undefined);
  assert.equal(game.storage.get('little-rounds-v1'), wordSave);
  game.navigate('play');
  assert.equal(game.saved().completedPractice, 1);
  assert.equal(game.saved().practice.followupAnswer, correct);
  assert.match(game.page(), /class="decision-status">Case follow-up · Correct/);
});

test('practice excludes the daily answer, confirms revealing it and resumes its pending follow-up', () => {
  let game = openGame();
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
  assert.match(game.page(), /Follow-up on this case/);
  assert.equal(game.saved().practice.followupAnswer, null);
  assert.equal(game.saved().completedPractice, 0);
  game.navigate('practice');
  assert.match(game.page(), /Resume follow-up/);
  assert.match(game.page(), /data-topic="Mixed practice"/);
  game.action('resume');
  game = game.reload();
  assert.match(game.page(), /Follow-up on this case/);
  const question = game.rounds.byId.get(id).followup;
  game.pick(id, question.correct);
  assert.equal(game.saved().completedPractice, 1);
  game.action('next-practice');
  assert.notEqual(game.saved().practice.id, id);
});

test('skipping a practice puzzle starts an unseen case in the same topic without scoring the skipped case', () => {
  const game = openGame(new Map(), '#daily');
  assert.doesNotMatch(game.page(), /data-action="skip-puzzle"/);
  game.action('skip');
  const daily = game.saved().daily;
  const todayId = daily[game.rounds.dayKey()].id;
  const clinicBefore = game.storage.get('little-rounds-questions-v1');
  game.navigate('practice');
  game.practice('Orthopedics');

  function skipPuzzle() {
    const previous = game.saved();
    assert.match(game.page(), /data-action="skip-puzzle"/);
    game.action('skip-puzzle');
    if (previous.practice.actions.length) {
      assert.deepEqual(game.saved(), previous);
      assert.match(game.element('#dialog-content').innerHTML, /Skip this puzzle/);
      game.action('close');
      assert.deepEqual(game.saved(), previous);
      game.action('skip-puzzle');
      game.action('confirm-skip-puzzle');
    }
    const next = game.saved();
    assert.notEqual(next.practice.id, previous.practice.id);
    assert(!previous.seen.includes(next.practice.id));
    assert.notEqual(next.practice.id, todayId);
    assert.equal(game.rounds.byId.get(next.practice.id).topic, 'Orthopedics');
    assert.deepEqual(next.practice.actions, []);
    assert.equal(next.completedPractice, 0);
    assert.deepEqual(next.daily, daily);
    assert.equal(game.storage.get('little-rounds-questions-v1'), clinicBefore);
    assert.match(game.page(), /Clue 1 of 5/);
  }
  skipPuzzle();
  const inProgress = game.saved().practice.id;
  game.action('skip');
  assert.deepEqual(game.saved().practice, { id: inProgress, actions: [null] });
  skipPuzzle();
  submitGuess(game, game.rounds.byId.get(game.saved().practice.id).answer);
  assert.equal(game.saved().practice.followupAnswer, null);
  skipPuzzle();
});

test('skipping an older saved puzzle cannot immediately draw it again at the end of a topic', () => {
  const { rounds } = openGame();
  const todayId = rounds.dailyCase(rounds.dayKey()).id;
  const cases = rounds.cases.filter(item => item.topic === 'Orthopedics' && item.id !== todayId);
  const [current, ...seen] = cases;
  const storage = new Map([['little-rounds-v1', JSON.stringify({
    topic: current.topic, practice: { id: current.id, actions: [null] },
    seen: seen.map(item => item.id), completedPractice: 7
  })]]);
  const game = openGame(storage, '#play');
  game.action('skip-puzzle');
  game.action('confirm-skip-puzzle');
  const next = game.saved();
  assert(seen.some(item => item.id === next.practice.id));
  assert.deepEqual(next.practice.actions, []);
  assert.equal(next.completedPractice, 7);
});

test('skipping the only practice puzzle in a topic returns to the picker without completion credit', () => {
  const topic = 'Single-case topic';
  const puzzles = catalog.puzzles.map((item, index) => index === 0 ? { ...item, topic } : item);
  const game = openGame(new Map(), '#practice', JSON.stringify({ ...catalog, puzzles }));
  game.practice(topic);
  assert.equal(game.saved().practice.id, puzzles[0].id);
  submitGuess(game, puzzles[0].answer);
  assert.equal(game.saved().practice.followupAnswer, null);
  game.action('skip-puzzle');
  game.action('confirm-skip-puzzle');
  const reopened = game.reload();
  assert.deepEqual(reopened.currentNav(), ['practice']);
  assert.equal(reopened.saved().practice, null);
  assert.equal(reopened.saved().completedPractice, 0);
  assert.match(reopened.page(), /data-topic="Mixed practice"/);
  assert.doesNotMatch(reopened.page(), /Resume follow-up/);
});

test('skipping in a stale tab preserves the newer practice puzzle and its attempts', () => {
  const game = openGame(new Map(), '#practice');
  game.practice();
  const stale = game.reload();
  const first = game.saved().practice.id;
  game.action('skip-puzzle');
  game.action('skip');
  const newer = game.saved();
  assert.notEqual(newer.practice.id, first);
  assert.deepEqual(newer.practice.actions, [null]);
  stale.action('skip-puzzle');
  assert.deepEqual(stale.saved(), newer);
  assert.equal(stale.page(), game.page());
});

test('Next puzzle in a stale tab resumes the newer practice round without discarding attempts', () => {
  const game = openGame();
  game.navigate('practice');
  game.practice();
  const first = game.rounds.byId.get(game.saved().practice.id);
  submitGuess(game, first.answer);
  game.pick(first.id, first.followup.correct);
  const staleTab = game.reload();

  game.action('next-practice');
  game.action('skip');
  const newer = game.saved().practice;
  assert.notEqual(newer.id, first.id);
  assert.deepEqual(newer.actions, [null]);
  assert.match(staleTab.page(), /data-action="next-practice"/);
  staleTab.action('next-practice');
  assert.deepEqual(staleTab.saved().practice, newer);
  assert.equal(staleTab.page(), game.page());
});

test('source search reuses rows, matches publisher aliases and clears empty results', () => {
  const game = openGame();
  game.navigate('sources');
  game.change('source-filter', 'All topics');
  const results = game.element('#source-results');
  const row = game.element('#source-row-lateral-ankle-sprain');
  row.open = true;
  for (const term of ['RCH', 'Royal Children’s Hospital Melbourne', 'ankle sprain']) {
    game.input('source-q', term);
    assert.equal(row.hidden, false, term);
    assert.equal(game.element('#source-row-lateral-ankle-sprain'), row, term);
    assert(row.open);
  }
  game.input('source-q', 'Hammersmith');
  assert(row.hidden);
  assert(results.innerHTML.includes('Hammersmith'));
  assert(!/^No matches/.test(game.element('#source-count').textContent));
  game.input('source-q', 'unmatchedzz');
  assert.match(game.element('#source-count').textContent, /No matches/);
  assert(game.rounds.cases.every(c => game.element('#source-row-' + c.id).hidden));
  game.action('clear-sources');
  assert.equal(row.hidden, false);
  assert(row.open);
  game.navigate('home');
  game.navigate('sources');
  assert.match(game.element('#source-results').innerHTML, /id="source-row-lateral-ankle-sprain" open/);
  assert.match(game.page(), /clinical-correction\.md/);
});

test('clinic choices cite the rationale, support retries and keep an independent score', () => {
  let game = openGame(new Map(), '#daily');
  const daily = game.rounds.dailyCase(game.rounds.dayKey());
  submitGuess(game, daily.answer);
  const dailyScore = game.saved().daily;
  game.navigate('questions');
  game.change('clinic-set', 'all');
  const items = [...game.rounds.cases, ...catalog.questions];
  for (const item of items) {
    const q = item.followup;
    game.action('jump-clinic', item.id);
    assert.match(game.page(), /id="clinic-prompt"/);
    assert.doesNotMatch(game.page(), /id="clinic-feedback"/);
    const wrong = (q.correct + 1) % q.options.length;
    game.pick(item.id, wrong);
    assert.equal(game.answers().answers[item.id], wrong);
    assert.match(game.page(), /class="chosen-answer"><strong>Your answer · Incorrect/);
    assert.match(game.page(), /Correct answer/);
    assert(game.page().includes(item.sources[q.source].url.replace(/&/g, '&amp;')));
    game.action('retry-clinic', item.id);
    assert.equal(game.answers().answers[item.id], undefined);
    game.pick(item.id, q.correct);
    assert.match(game.page(), /class="decision-status">Your answer · Correct/);
    assert.equal(game.answers().answers[item.id], q.correct);
  }
  assert.equal(Object.keys(game.answers().answers).length, items.length);
  game = game.reload();
  assert.match(game.page(), /class="decision-status">Your answer · Correct/);
  const previous = game.answers().id;
  game.action('next-clinic');
  assert.notEqual(game.answers().id, previous);
  for (const set of ['everyday', 'referrals', 'gait', 'development', 'assessment', 'all']) {
    game.change('clinic-set', set);
    assert.equal(game.answers().set, set);
    assert.match(game.page(), /clinic-choice/);
  }
  game.navigate('daily');
  assert.deepEqual(game.saved().daily, dailyScore);
  assert.match(game.page(), /Choose an answer to finish the round/);
  assert.doesNotMatch(game.page(), /id="clinic-feedback"/);
});

test('standalone questions join their sets, retain mixed progress and stay out of word puzzles', () => {
  const baseline = openGame(new Map(), '#daily');
  const today = baseline.rounds.dayKey();
  const daily = baseline.rounds.dailyCase(today);
  const legacy = baseline.rounds.cases.find(item => item.id !== daily.id);
  const item = {
    id: 'fixture-extra-question',
    sets: ['referrals', 'assessment'],
    question: 'Fixture question',
    sources: legacy.sources,
    followup: { ...legacy.followup, prompt: 'Which next step belongs to the fixture decision?' }
  };
  const data = JSON.stringify({ ...catalog, questions: [...catalog.questions, item] });
  // A device with an in-progress word puzzle and an answer from the original clinic deck.
  baseline.action('skip');
  const wordSave = baseline.storage.get('little-rounds-v1');
  const oldAnswers = { [legacy.id]: legacy.followup.correct };
  baseline.storage.set('little-rounds-questions-v1', JSON.stringify({ set: 'all', id: legacy.id, answers: oldAnswers }));
  let game = openGame(baseline.storage, '#questions', data);
  assert.match(game.page(), /class="decision-status">Your answer · Correct/);
  assert.match(game.element('#clinic-results').innerHTML, new RegExp(`data-case="${legacy.id}" aria-current="true"`));
  game.input('clinic-search', daily.followup.prompt);
  assert(!game.element('#clinic-results').innerHTML.includes(`data-case="${daily.id}"`));

  for (const set of ['everyday', 'gait', 'development', 'assessment', 'referrals', 'all']) {
    game.change('clinic-set', set);
    game.input('clinic-search', 'fixture decision');
    assert.equal(game.element('#clinic-results').innerHTML.includes(`data-case="${item.id}"`), set === 'all' || item.sets.includes(set), set);
  }
  game.action('jump-clinic', item.id);
  game.pick(item.id, item.followup.correct);
  game = game.reload();
  assert.equal(game.answers().id, item.id);
  assert(caseCopy(game.page()).includes(item.followup.prompt));
  assert.match(game.page(), /class="decision-status">Your answer · Correct/);
  assert.deepEqual(game.answers().answers, { ...oldAnswers, [item.id]: item.followup.correct });
  game.action('retry-clinic', item.id);
  assert.deepEqual(game.answers().answers, oldAnswers);
  assert.equal(game.storage.get('little-rounds-v1'), wordSave);
  assert.equal(game.rounds.dailyCase(today).id, daily.id);
  assert.deepEqual(Array.from(game.rounds.cases, c => c.id), Array.from(baseline.rounds.cases, c => c.id));
  assert.equal(game.rounds.byId.has(item.id), false);
});

test('completed daily and practice rounds from older saves keep their completion and counts', () => {
  const date = '2026-12-07';
  const game = openGame(new Map(), '#daily', JSON.stringify(catalog), date);
  const legacy = game.rounds.originalDailyCase(date);
  assert.notEqual(legacy.id, game.rounds.dailyCase(date).id);
  const daily = { [date]: { id: legacy.id, actions: [legacy.id] } };
  const practice = { id: 'gmfcs', actions: Array(5).fill(null) };
  game.storage.set('little-rounds-v1', JSON.stringify({ daily, practice, completedPractice: 8 }));
  const reopened = game.reload();
  const beforeHome = new Map(reopened.storage);
  reopened.navigate('home');
  assert(!caseCopy(reopened.page()).includes(legacy.question));
  assert.match(reopened.page(), /Identified in 1 of 5 attempts/);
  assert.doesNotMatch(reopened.page(), /Follow-up/);
  assert.match(reopened.page(), /View today’s result/);
  assert.deepEqual(reopened.storage, beforeHome);
  reopened.navigate('daily');
  assert.match(reopened.page(), /data-action="share"/);
  assert.doesNotMatch(reopened.page(), /Choose an answer to finish the round/);
  assert.equal(reopened.rounds.complete(reopened.rounds.cleanRound(daily[date])), true);
  assert.equal(reopened.rounds.stats(reopened.saved().daily, date).won, 1);
  reopened.navigate('play');
  assert.match(reopened.page(), /data-action="next-practice"/);
  assert.doesNotMatch(reopened.page(), /Choose an answer to finish the round/);
  assert.equal(reopened.rounds.complete(reopened.rounds.cleanRound(practice)), true);
  assert.match(reopened.page(), /id="clinic-prompt"/);
  reopened.pick(practice.id, reopened.rounds.byId.get(practice.id).followup.correct);
  assertFollowupLayout(reopened.page(), 'next-practice', true);
  reopened.navigate('practice');
  reopened.practice();
  assert.deepEqual(reopened.saved().daily[date], daily[date]);
  assert.equal(reopened.saved().completedPractice, 8);
});

test('equipment suggestions prefer a displayed equipment name to a broad alias', () => {
  const game = openGame(new Map(), '#practice');
  game.action('pick-practice', 'pavlik-harness');
  game.navigate('play');
  game.input('answer-field', 'pa');
  game.key('ArrowDown');
  game.key('Enter');
  assert.equal(game.element('#answer-field').value, 'Pavlik harness');
  assert.deepEqual(game.saved().practice.actions, []);
});

test('practice keeps a draft through reopening and drops it when advancing a clue', () => {
  let game = openGame(new Map(), '#practice');
  game.practice();
  game.action('skip');
  game.input('answer-field', 'partial <guess>');
  game = game.reload();
  assert.match(game.page(), /value="partial &lt;guess&gt;"/);
  game.action('skip');
  assert.doesNotMatch(game.reload().page(), /partial/);
});

test('a fifth incorrect guess names the miss, while a deliberate reveal does not', () => {
  const id = 'lateral-ankle-sprain';
  for (const reveal of [false, true]) {
    const practice = { id, actions: [null, null, null, null] };
    const game = openGame(new Map([['little-rounds-v1', JSON.stringify({ practice })]]), '#play');
    if (reveal) {
      game.action('skip');
      game.action('finish');
      assert.match(game.page(), /Answer revealed · 5 of 5 attempts used/);
      assert.doesNotMatch(game.page(), /id="final-miss"/);
    } else {
      submitGuess(game, 'High ankle sprain');
      assert.match(game.page(), /Unsolved · 5 of 5 attempts used/);
      assert.match(game.page(), /Your last guess, High ankle sprain, was incorrect/);
    }
    game.pick(id, game.rounds.byId.get(id).followup.correct);
    const result = game.reload().page();
    assert.match(result, /class="decision-question">[^<]+\?<\/h2>/);
    assert.match(result, /Case follow-up · Correct/);
    assert.doesNotMatch(result, /Identification · Solved/);
  }
});

test('statistics explain attempt costs and wait for a solved day before drawing the bars', () => {
  const game = openGame(new Map(), '#daily');
  const item = game.rounds.dailyCase(game.rounds.dayKey());
  game.action('stats');
  const dialog = () => game.element('#dialog-content').innerHTML;
  assert.match(dialog(), /The first clue is free/);
  assert.doesNotMatch(dialog(), /class="dist"/);
  game.action('close');
  submitGuess(game, item.answer);
  game.pick(item.id, item.followup.correct);
  game.action('stats');
  assert.match(dialog(), /Attempts on solved days/);
  assert.match(dialog(), /class="dist"/);
});

test('a failed draft save warns immediately and the player can finish in memory', () => {
  const storage = new Map();
  storage.set = () => { throw new Error('No storage available'); };
  const game = openGame(storage, '#daily');
  const item = game.rounds.dailyCase(game.rounds.dayKey());
  game.input('answer-field', 'a');
  assert.match(game.element('#storage-warning').textContent, /Keep this tab open/);
  submitGuess(game, item.answer);
  game.pick(item.id, item.followup.correct);
  game.navigate('home');
  assert.match(game.page(), /Round complete/);
  assert.match(game.page(), /Identified in 1 of 5 attempts/);
  assert.doesNotMatch(game.page(), /Keep this tab open/);
});

test('the case finder can search aliases, clear empty results and resume without discarding progress', () => {
  const game = openGame(new Map(), '#practice');
  const results = () => game.element('#practice-results').innerHTML;
  game.input('practice-search', 'GMFM');
  assert.doesNotMatch(results(), /data-case="gmfm"/);
  game.element('#practice-answers').checked = true;
  game.change('practice-answers', 'on');
  assert.match(results(), /data-case="gmfm"/);
  game.input('practice-search', 'AIMS');
  assert.match(results(), /id="practice-option-0" data-action="pick-practice" data-case="aims"/);
  game.input('practice-search', 'xyzxyz');
  assert.equal(game.element('#practice-count').textContent, 'No matching cases');
  assert.equal(results(), '');
  game.action('clear-practice');
  assert.equal(game.element('#practice-answers').checked, false);
  const daily = game.rounds.dailyCase(game.rounds.dayKey());
  game.input('practice-search', daily.question);
  assert.match(results(), /href="#daily"/);
  assert.match(results(), /Practice separately/);
  assert.equal(game.element('#practice-count').textContent, '1 case');
  game.action('pick-practice', 'gmfm');
  game.navigate('play');
  game.action('skip');
  game.navigate('practice');
  game.input('practice-search', game.rounds.byId.get('gmfm').question);
  assert.match(results(), /In progress/);
  game.action('pick-practice', 'gmfm');
  assert.equal(game.element('#overlay').open, false);
  assert.deepEqual(game.saved().practice.actions, [null]);
});

test('starting a different case confirms replacement of an unfinished follow-up', () => {
  const game = openGame(new Map(), '#practice');
  game.action('pick-practice', 'gmfm');
  game.navigate('play');
  submitGuess(game, game.rounds.byId.get('gmfm').answer);
  game.navigate('practice');
  game.action('pick-practice', 'aims');
  assert(game.element('#overlay').open);
  game.action('close');
  assert.equal(game.saved().practice.followupAnswer, null);
  game.action('pick-practice', 'aims');
  game.action('replace-practice');
  assert.deepEqual(game.saved().practice, { id: 'aims', actions: [] });
  assert.equal(game.saved().completedPractice, 0);
});

test('Clinic keeps selected rows and shows the applied filters until cleared', () => {
  const game = openGame(new Map(), '#questions');
  const results = () => game.element('#clinic-results').innerHTML;
  game.change('clinic-set', 'all');
  game.action('more-clinic');
  game.action('more-clinic');
  const item = [...results().matchAll(/data-case="([^"]+)"/g)][18][1];
  game.action('jump-clinic', item);
  assert.match(results(), new RegExp('data-case="' + item + '" aria-current="true"'));
  game.input('clinic-search', 'xyzxyz');
  assert.equal(game.element('#clinic-filter-summary').hidden, false);
  assert.match(game.element('#clinic-filter-status').textContent, /xyzxyz.*No matches/);
  game.action('reset-clinic');
  assert.equal(game.element('#clinic-filter-summary').hidden, true);
  assert.match(results(), new RegExp('data-case="' + item + '" aria-current="true"'));
  game.change('clinic-set', 'gait');
  for (const id of ['anterior-shoulder-dislocation', 'mallet-finger', 'radial-neck-fracture', 'congenital-scoliosis']) {
    game.input('clinic-search', game.rounds.byId.get(id).followup.prompt);
    assert.equal(results(), '');
  }
  for (const id of ['posterior-walker', 'toddler-fracture', 'tarsal-coalition']) {
    game.input('clinic-search', game.rounds.byId.get(id).followup.prompt);
    assert.match(results(), new RegExp('data-case="' + id + '"'));
    assert.equal(game.element('#clinic-count').textContent, '1 question');
  }
});

test('partial matches prioritize the prompt, exact aliases win and changing a guess clears confirmation', () => {
  const game = openGame(new Map(), '#daily');
  const field = game.element('#answer-field');
  const list = game.element('#answer-list');
  game.input('answer-field', 'ankle');
  const equipment = list.innerHTML.indexOf('Ankle-foot orthosis');
  assert(equipment > 0);
  for (const injury of ['Lateral ankle sprain', 'High ankle sprain']) {
    const index = list.innerHTML.indexOf(injury);
    assert(index >= 0 && index < equipment);
  }
  game.submit();
  game.key('Escape');
  assert(list.hidden);
  game.clickElement(field);
  assert(!list.hidden);
  game.key('Escape');
  assert(list.hidden);

  game.input('answer-field', 'AFO');
  game.tapSuggestion(0);
  assert.equal(field.value, 'Ankle-foot orthosis');
  game.submit();
  assert.match(game.element('#form-error').textContent, /Different answer type/);
  assert.equal(game.storage.has('little-rounds-v1'), false);
  game.input('answer-field', 'ankle');
  assert.equal(field.dataset.confirmGuess, undefined);
  assert.equal(game.element('#form-error').textContent, '');
  game.input('answer-field', 'AFO');
  game.submit();
  assert.equal(game.storage.has('little-rounds-v1'), false);
  game.submit();
  assert.deepEqual(game.saved().daily[game.rounds.dayKey()].actions, ['ankle-foot-orthosis']);
});

test('every decision has two distinct explanations and two usable related items', () => {
  const { rounds } = openGame();
  const all = [...rounds.cases, ...rounds.questions];
  const ids = new Set(all.map(item => item.id));
  for (const { id, clues, followup } of all) {
    const { related, reasons, clue } = rounds.learning[id];
    assert.equal(reasons.length, followup.options.length, id);
    assert.equal(reasons[followup.correct], null, id);
    const alternatives = reasons.filter(reason => typeof reason === 'string' && reason.trim());
    assert.equal(new Set(alternatives).size, 2, id);
    assert.equal(related.length, 2, id);
    assert.equal(new Set([id, ...related]).size, 3, id);
    assert(related.every(other => (clues ? rounds.byId : ids).has(other)), id);
    if (clues) assert(Number.isInteger(clue) && clues[clue - 1]?.text, id);
  }
});

test('the archive stops at launch, excludes today and respects played cases before schedule changes', () => {
  const { rounds } = openGame();
  const launch = catalog.rotation.editions[0].from;
  assert.equal(rounds.archive(launch, {}, 8).length, 0);
  const daily = { '2026-12-12': { id: 'gmfm', actions: ['gmfm'], followupAnswer: 0 } };
  const days = rounds.archive('2026-12-13', daily, 2);
  assert.deepEqual(Array.from(days, day => [day.date, day.item.id, day.played]), [
    ['2026-12-12', 'gmfm', true], ['2026-12-11', 'sliding-transfer-board', false]
  ]);
  assert.equal(rounds.archive('2026-12-13', {}, 50).at(-1).date, launch);
  for (const [day, id] of Object.entries(catalog.rotation.archive)) assert(rounds.byId.has(id), day);
  const spring = rounds.archive('2027-03-16', {}, 3);
  assert.deepEqual(Array.from(spring, day => day.date), ['2027-03-15', '2027-03-14', '2027-03-13']);
});

test('review separates unsolved cases from missed decisions without rewriting earlier scores', () => {
  const item = catalog.questions.find(question => question.followup.correct === 0);
  const daily = { '2026-12-08': { id: 'gmfm', actions: Array(5).fill(null), followupAnswer: 1 } };
  const answers = { [item.id]: 1, aims: catalog.banks.assessments.find(c => c.id === 'aims').followup.correct };
  const storage = new Map([
    ['little-rounds-v1', JSON.stringify({ daily, practice: { id: 'hine', actions: [null] } })],
    ['little-rounds-questions-v1', JSON.stringify({ answers })]
  ]);
  const { study, rounds, saved, reload } = openGame(storage, '', undefined, '2026-12-14');
  const original = new Map(storage);
  assert.deepEqual(Array.from(study.missedCases(saved())), ['gmfm']);
  const pool = [rounds.byId.get('aims'), rounds.byId.get('hine'), item];
  assert.deepEqual(Array.from(study.select(pool, 2, answers)), [item.id, 'hine']);
  assert(study.start(null, [item.id]));
  assert(study.answer(item.id, 0));
  assert(study.advance());
  const resumed = reload().study;
  assert.equal(resumed.priority(item, answers), 2);
  assert.deepEqual(Array.from(resumed.missedCases(saved())), ['gmfm']);
  resumed.identify({ id: 'gmfm', actions: ['gmfm'] });
  assert.equal(reload().study.missedCases(saved()).length, 0);
  for (const [key, value] of original) assert.equal(storage.get(key), value);
});

test('a stale session cannot replace another tab’s answers, position or bookmarks', () => {
  const { study, reload } = openGame();
  const ids = ['gmfm', catalog.questions[0].id];
  assert(study.start(null, ids));
  const stale = reload().study;
  stale.bookmark('questions', ids[1]);
  study.bookmark('cases', ids[0]);
  assert.equal(study.advance(), false);
  assert(study.answer(ids[0], 1));
  assert.equal(stale.answer(ids[0], 2), false);
  const answered = reload().study;
  assert(study.advance());
  assert.equal(answered.advance(), false);
  assert.equal(stale.start(stale.data.session, ['aims']), false);
  const { session, cases, questions } = reload().study.data;
  assert.deepEqual(Array.from(session.picks), [1]);
  assert.equal(session.index, 1);
  assert.deepEqual(Array.from(cases), [ids[0]]);
  assert.deepEqual(Array.from(questions), [ids[1]]);
});

test('invalid session saves are discarded and storage failures still allow practice in memory', () => {
  const game = openGame();
  game.storage.set(game.study.key, JSON.stringify({
    cases: ['gmfm', 'unknown', 'gmfm'], session: { ids: ['gmfm'], picks: [9], index: 1 }
  }));
  const { study } = game.reload();
  assert.equal(study.data.session, null);
  assert.deepEqual(Array.from(study.data.cases), ['gmfm']);
  assert.equal(study.start(null, ['gmfm', 'gmfm']), false);
  game.storage.set = () => { throw new Error('Storage blocked'); };
  assert(study.start(null, ['gmfm']));
  assert(study.answer('gmfm', 0));
  assert(study.advance());
  assert.equal(study.data.session.index, 1);
  assert.equal(study.data.latest.gmfm, 0);
});
