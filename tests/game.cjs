const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { existsSync, readdirSync, readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { terminologyFindings } = require('./terminology.cjs');
const { html, catalog, openGame } = require('./browser.cjs');

// Simulate another release through the real build mapping without editing the case files.
function release(data) {
  const script = 'import json,sys\nfrom scripts.build import choice_keys\nprint(json.dumps(choice_keys(json.load(sys.stdin))))';
  const { banks, puzzles, questions } = data;
  const keys = execFileSync('python3', ['-c', script], {
    cwd: path.join(__dirname, '..'), input: JSON.stringify({ banks, puzzles, questions })
  });
  return JSON.stringify({ ...data, choiceKeys: JSON.parse(keys) });
}

function submitGuess(game, answer) {
  game.input('answer-field', answer);
  game.submit();
  if (game.element('#answer-field').dataset.confirmGuess) game.submit();
}

function suggestionNames(list) {
  return [...list.innerHTML.matchAll(/<button\b[^>]*role="option"[^>]*>(.*?)<\/button>/g)]
    .map(([, name]) => name.replace(/<\/?mark>/g, ''));
}

function caseCopy(html) {
  return html.replace(/<\/?span\b[^>]*>/g, '');
}

function progress(game) {
  return caseCopy(game.element('#round-progress').innerHTML);
}

function assertFreshSolve(game, item) {
  const page = game.page();
  assert.match(page, /<h1\b[^>]*id="result-heading"[^>]*>Correct!<\/h1>/);
  assert(page.indexOf('id="identified-answer"') > page.indexOf('Correct!'));
  assert(page.includes(item.answer));
  assert.match(page, /data-action="continue-followup"[^>]*>Continue to follow-up/);
  assert.doesNotMatch(page, /id="(?:guess-form|clinic-prompt|clinic-feedback)"|data-clinic-option|data-action="share"/);
  assert.doesNotMatch(progress(game), /id="followup-step"[^>]*aria-current="step"/);
}

function caseNotes(game) {
  assert.match(game.element('#round-menu').innerHTML, /data-action="case-notes"/);
  game.action('case-notes');
  assert(game.element('#overlay').open);
  const notes = game.element('#dialog-content').innerHTML;
  assert.doesNotMatch(notes, /clinical-correction\.md/);
  game.action('close');
  return notes;
}

test('the standalone page embeds its scripts, styles, logo and all Daily illustrations', () => {
  const markup = html.replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/g, '$1</script>');
  assert.doesNotMatch(markup, /<script[^>]*src=|<link[^>]*href="(?!data:)|<img[^>]*src="(?!data:)/i);
  assert.match(markup, /<img\b[^>]*src="data:image\/svg\+xml;base64,/);
  assert.doesNotMatch(html, /class="case-art"|__HERO_IMAGE__/);
  const { rounds } = openGame();
  const titles = require('../content/covers.json');
  assert.deepEqual(Object.keys(rounds.covers).sort(), [...rounds.byId.keys()].sort());
  const words = text => ' ' + text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' ';
  for (const { id, answer, aliases } of rounds.cases) {
    const { title, src } = rounds.covers[id];
    assert.equal(title, titles[id], id);
    assert(title.trim(), id);
    for (const term of [answer, ...aliases]) {
      assert(!words(title).includes(words(term)), `${id} cover gives away ${term}`);
    }
    assert(src.startsWith('data:image/webp;base64,'), id);
    const bytes = Buffer.from(src.split(',')[1], 'base64');
    assert(bytes.equals(readFileSync(path.join(__dirname, '../src/assets/covers', id + '.webp'))), id);
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', id);
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', id);
    assert.equal(bytes.readUInt32LE(4) + 8, bytes.length, id);
  }
});

test('Home illustrates the saved Daily round without spoilers or changes to progress', () => {
  const game = openGame(new Map(), '', undefined, '2026-12-06');
  const item = game.rounds.dailyCase(game.rounds.dayKey());
  const cover = game.rounds.covers[item.id];
  function checkHome(action) {
    const page = game.page();
    assert.deepEqual(game.currentNav(), ['home']);
    assert(page.includes(`src="${cover.src}"`));
    assert(page.includes(`>${cover.title}</h1>`));
    assert(!caseCopy(page).includes(item.question));
    assert(!page.includes(item.answer));
    assert(!page.includes(item.clues[0].text));
    if (action === 'View result') {
      assert.match(page, /Identified in 2 of 5 attempts/);
      assert.match(page, /Follow-up correct/);
      assert.match(page, /1-day streak/);
    } else {
      assert.doesNotMatch(page, /day streak/);
    }
    assert(page.includes(`href="#daily">${action}`));
    assert(page.includes('data-action="help"'));
    assert.doesNotMatch(page, /id="guess-form"|class="result-panel"|class="st-dir-list"/);
    for (const mode of ['practice', 'questions', 'sources']) {
      assert(html.includes(`href="#${mode}" data-nav="${mode}"`), mode);
    }
  }
  checkHome('Start round');
  assert.equal(game.storage.size, 0);

  function revisit(action, progress) {
    const before = new Map(game.storage);
    game.navigate('home');
    checkHome(action);
    assert(game.page().includes(`<p class="st-how">${progress}</p>`), progress);
    assert.deepEqual(game.storage, before);
    game.navigate('daily');
  }
  game.navigate('daily');
  assert.deepEqual(game.currentNav(), ['daily']);
  assert.equal(visibleClueRows(game.page()).length, 1);
  game.input('answer-field', 'draft guess');
  revisit('Resume round', 'Clue 1 of 5');
  assert(game.page().includes('value="draft guess"'));
  game.action('skip');
  revisit('Resume round', 'Clue 2 of 5');
  assert.equal(visibleClueRows(game.page()).length, 2);
  submitGuess(game, item.answer);
  revisit('Resume round', 'Solved in 2 of 5');
  assert.match(game.page(), /id="clinic-prompt"/);
  game.pick(item.id, item.followup.correct);
  revisit('View result', 'New round at midnight, your time.');
  assert.match(game.page(), /id="clinic-feedback"/);

  // The streak still appears on return the next day, then expires after a missed day.
  assert.match(openGame(game.storage, '#home', undefined, '2026-12-07').page(), /1-day streak/);
  assert.doesNotMatch(openGame(game.storage, '#home', undefined, '2026-12-08').page(), /day streak/);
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

test('clinical terminology covers the original banks, puzzles, Clinic questions and their feedback', () => {
  const items = [...Object.values(catalog.banks).flat(), ...catalog.puzzles, ...catalog.questions];
  const findings = items.flatMap(item => terminologyFindings(item, catalog.learning[item.id]));
  assert.equal(findings.length, 0, findings.join('\n'));
});

test('standing ankle assessment asks for the test and distinguishes it from the movement', () => {
  const { rounds } = openGame();
  const item = rounds.byId.get('weight-bearing-lunge-test');
  assert.match(item.question, /which standing test .*ankle dorsiflexion/i);
  for (const name of ['Weight-bearing lunge test', 'WBLT', 'Knee-to-wall test']) {
    assert.equal(rounds.exact(name)?.id, item.id, name);
  }
  for (const term of ['dorsiflexion', 'ankle dorsiflexion', 'plantar flexion']) {
    assert.notEqual(rounds.exact(term)?.id, item.id, term);
  }
});

test('terminology distinguishes ambiguous ankle direction from movement over a fixed foot', () => {
  const item = {
    id: 'movement', question: 'Which test measures ankle dorsiflexion?',
    clues: [{ text: 'The tibia moves forward over the foot while the heel stays down.' }],
    followup: { prompt: 'Can she bend forward with her knees straight?', options: ['Check passive ankle plantar flexion.'] }
  };
  assert.deepEqual(terminologyFindings(item, { reasons: [null] }), []);
  for (const phrase of ['his ankle bends forward', 'the ankle bending forwards', 'the ankle can flex backwards']) {
    item.question = 'Which test shows how far ' + phrase + '?';
    const issues = terminologyFindings(item, { reasons: [null] });
    assert.equal(issues.length, 1, phrase);
    assert.match(issues[0], /movement question.*dorsiflexion/);
  }
});

test('terminology checks include alternate prompts and feedback and leave reference titles and aliases alone', () => {
  const item = {
    id: 'example', question: 'My child has thigh pain. What could cause this?',
    aliases: ['thigh bone'], sources: [{ title: 'Thighbone fractures' }],
    clues: [{ label: 'Site', text: 'The distal femur is tender.' }],
    followup: { prompt: 'What should the orthopedic team assess?', options: ['Check the hip.'] }
  };
  assert.deepEqual(terminologyFindings(item, { reasons: [null] }), []);
  item.clues[0].text = 'THIGH‑BONE';
  item.followup.casePrompt = 'What does her hip team advise?';
  item.followup.options[0] = 'Check both thighbones.';
  const issues = terminologyFindings(item, { reasons: ['The shin bones are involved.'] });
  assert.deepEqual(issues.map(issue => issue.split(' ')[1]),
    ['clues[0].text', 'followup.casePrompt', 'followup.options[0]', 'learning.reasons[0]']);
});

test('terminology distinguishes a family description from clinical findings and specific services', () => {
  const item = {
    id: 'language', question: 'My child hurt her tailbone. What should I ask?',
    followup: { prompt: 'Consult the audiology team.', options: ['Discuss with the brachial plexus team.', 'Demonstrate a heel-cord stretch.'] }
  };
  assert.deepEqual(terminologyFindings(item, { reasons: [null] }), []);
  for (const phrase of ['tailbone', 'brace team', 'hearing team', 'birth plexus injury', 'clubfoot team',
    'scoliosis team', 'hand team', 'cough machine', 'productive infection', 'front-mounted walker']) {
    item.followup.rationale = phrase;
    const findings = terminologyFindings(item, { reasons: [null] });
    assert.equal(findings.length, 1, phrase);
    assert.match(findings[0], /language followup.rationale/);
  }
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
    for (let i = 0; i < 4; i++) assert(rounds.addAction(loss, null));
    assert.equal(rounds.addAction(loss, null), false);
    assert.equal(loss.actions.length, 4);
    assert(rounds.addAction(loss, rounds.cases.find(other => other.id !== item.id).id));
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
  const data = release({ ...catalog, puzzles: [...catalog.puzzles, item] });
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
  assert.match(progress(game), /Identified in 1 of 5/);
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
  const fresh = openGame(new Map(), '#home', data, date);
  assert.equal(fresh.rounds.dailyCase(date).id, item.id);
  assert.doesNotMatch(fresh.page(), /class="player"/);
  assert.match(fresh.page(), /href="#daily">Start round/);
  fresh.navigate('daily');
  assert(fresh.page().includes(`<label for="answer-field">${item.question}</label>`));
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
  assert.equal(dailyQuestion(upgraded.page()), upgraded.rounds.byId.get(saved.id).question);
  assert.equal(visibleClueRows(upgraded.page()).length, 2);
  upgraded.navigate('home');
  assert(upgraded.page().includes(`src="${upgraded.rounds.covers[saved.id].src}"`));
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
  assert.match(progress(game), /Identified in 3 of 5/);
  assert(caseNotes(game).includes(target.sources[0].url));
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
  assert(!list.hidden);
  assert.match(list.innerHTML, /<mark>Ret<\/mark>t syndrome/);
  assert.equal(suggestionNames(list)[index], matches[index].answer);
  game.blurAnswer(game.element('#menu-toggle'));
  assert(list.hidden);
  game.submit();
  assert.match(error.textContent, /Choose/);
  assert(!list.hidden);
  assert.equal(suggestionNames(list)[index], matches[index].answer);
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
    return suggestionNames(game.element('#answer-list')).includes(rejected.answer);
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

test('the list gives matches priority over the typing hint when the visible viewport shrinks', () => {
  const game = openGame(new Map(), '#daily');
  const hint = game.element('#answer-hint');
  const list = game.element('#answer-list');
  game.input('answer-field', 'a');
  assert(hint.textContent);
  assert.equal(hint.style.order, '');
  game.viewportChange('resize', { offsetTop: 80, height: 380 });
  assert.equal(hint.style.order, '1');
  assert(!list.hidden);
  assert.equal(game.element('#answer-field').attrs['aria-expanded'], 'true');
  // Enlarged text can wrap the hint to several lines above the keyboard.
  hint.rect = { top: 100, bottom: 210, height: 110 };
  game.viewportChange('resize', { offsetTop: 0, height: 470 });
  assert.equal(hint.style.order, '1');
  game.viewportChange('resize', { offsetTop: 0, height: 750 });
  assert.equal(hint.style.order, '');
  game.key('Escape');
  assert(list.hidden);
});

test('Guess stays in place while tapping below open suggestions', () => {
  const game = openGame(new Map(), '#daily');
  const guess = game.element('#guess-form button');
  const list = game.element('#answer-list');
  const item = game.rounds.dailyCase(game.rounds.dayKey());
  game.input('answer-field', item.answer);
  assert(!list.hidden);
  game.pointerDown(guess);
  game.blurAnswer(guess);
  assert(!list.hidden);
  game.clickElement(guess);
  game.submit();
  assertFreshSolve(game, item);
  game.action('continue-followup');
  assert.match(game.page(), /id="clinic-prompt"/);
});

test('a tap on Next clue keeps the control in place until the click advances the round', () => {
  const game = openGame(new Map(), '#daily');
  const next = game.element('[data-action="skip"]');
  next.dataset.action = 'skip';
  const list = game.element('#answer-list');
  game.input('answer-field', 'Re');
  assert(!list.hidden);
  game.pointerDown(next);
  game.blurAnswer(next);
  assert(!list.hidden);
  game.clickElement(next);
  assert.deepEqual(game.saved().daily[game.rounds.dayKey()].actions, [null]);
  assert(list.hidden);
});

function dailyQuestion(page) {
  const context = page.match(/class="lead"><p>([^<]+)<\/p>/)[1];
  const question = page.match(/<label for="answer-field">([^<]+)<\/label>/)[1];
  return context + ' ' + question;
}

test('Daily uses the clinical question as the label and Practice asks for a broad answer type', () => {
  const daily = openGame(new Map(), '#daily');
  assert.equal(dailyQuestion(daily.page()), daily.rounds.dailyCase(daily.rounds.dayKey()).question);
  assert.match(daily.page(), /<label for="answer-field">Which elbow injury could explain this\?<\/label>/);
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
    assert.equal(game.element('.brand-context').textContent, 'Mixed practice');
    game.input('answer-field', target.aliases[0] || target.answer);
    const options = game.element('#answer-list');
    assert(suggestionNames(options).includes(target.answer), id);
    assert(!options.innerHTML.includes(`>${target.category}<`), id);
    assert(!game.page().includes(target.clues[4].text), id);
  }
});

function listRows(markup) {
  return [...markup.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map(([, row]) => row);
}

function visibleClueRows(page) {
  const visible = page.replace(/<details\b[^>]*>[\s\S]*?<\/details>/g, '');
  const lists = visible.match(/<ol class="clue-list"[^>]*>[\s\S]*?<\/ol>/g) || [];
  assert.equal(lists.length, 1);
  const [list] = lists;
  const afterList = visible.slice(visible.indexOf(list) + list.length).trimStart();
  assert(afterList.startsWith('<section class="answer-panel"'));
  return listRows(list);
}

function recapSteps(page, summary) {
  const disclosures = [...page.matchAll(/<details\b([^>]*)>\s*<summary>([^<]+)<\/summary>([\s\S]*?)<\/details>/g)];
  const matches = disclosures.filter(([, , title]) => title === summary);
  assert.equal(matches.length, 1, summary);
  const [, attributes, , body] = matches[0];
  assert.doesNotMatch(attributes, /\bopen\b/);
  return listRows(body);
}

for (const mode of ['daily', 'practice']) {
  test(`the ${mode} round keeps revealed clues in order and lists wrong guesses separately`, () => {
    const storage = new Map([['little-rounds-v1', JSON.stringify({ practice: { id: 'gmfcs', actions: [] } })]]);
    let game = openGame(storage, mode === 'practice' ? '#play' : '#daily');
    const target = mode === 'practice' ? game.rounds.byId.get('gmfcs') : game.rounds.dailyCase(game.rounds.dayKey());
    const wrong = game.rounds.cases.filter(item => item.id !== target.id).slice(0, 2);
    for (let step = 0; step < target.clues.length; step++) {
      const page = game.page();
      assert.doesNotMatch(page, /class="round-steps"|data-action="(?:bookmark|help|skip-puzzle)"|The first clue is free/);
      assert.match(progress(game), /Identify/);
      assert.doesNotMatch(game.element('#round-menu').innerHTML, /data-action="case-notes"/);
      assert(game.element('#round-bookmark').innerHTML.includes(`data-case="${target.id}"`));
      const rows = visibleClueRows(page);
      assert.equal(rows.length, step + 1);
      assert.doesNotMatch(page, /Earlier clues|Reveal answer|data-action="finish"/);
      assert.equal(page.includes('data-action="skip"'), step < target.clues.length - 1);
      assert(!page.includes(target.answer));
      for (const clue of target.clues.slice(step + 1)) assert(!page.includes(clue.text));
      for (const [index, row] of rows.entries()) {
        const clue = target.clues[index];
        assert.equal(row.replace(/<[^>]*>/g, '').trim(), clue.text);
        assert.equal(row.includes('id="current-clue"'), index === step);
        assert.equal(page.split(clue.text).length - 1, 1);
      }
      const tries = page.match(/<ul class="tries"[^>]*>([\s\S]*?)<\/ul>/);
      const names = listRows(tries?.[1] || '').map(row => row.replace(/<[^>]*>/g, '').trim());
      assert.deepEqual(names, Array.from(wrong.slice(0, step), item => item.answer));
      assert.equal((page.match(/class="missed"/g) || []).length, names.length);
      assert.equal((page.match(/class="skipped"/g) || []).length, step - names.length);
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
    assertFreshSolve(game, target);
    const resumed = game.reload();
    assert.match(resumed.page(), /id="clinic-prompt"/);
    assert.doesNotMatch(resumed.page(), /data-action="continue-followup"/);
    assert(progress(resumed).includes(`Identified in ${skips + 1} of 5`));
    assert.doesNotMatch(resumed.page(), /class="clue-list"/);
    const notes = caseNotes(resumed);
    assert.doesNotMatch(notes, /id="review-prompt"|class="decision-reason"/);
    const rows = recapSteps(notes, 'Clues and guesses');
    assert.equal(rows.length, target.clues.length);
    for (const [index, row] of rows.entries()) {
      assert(row.includes(target.clues[index].text));
      if (index < skips) assert(row.includes('Skipped'));
      else if (index === skips) assert(row.includes(`${target.answer} · Correct`));
      else assert(!row.includes('attempt-status'));
    }
  }
});

function assertFollowupLayout(game, nextAction, answered) {
  const page = game.page();
  const steps = progress(game);
  const menu = game.element('#round-menu').innerHTML;
  const followup = page.indexOf('Follow-up on this case');
  assert(followup >= 0);
  assert.match(steps, /class="round-steps"/);
  assert.match(steps, /id="identification"/);
  assert.match(steps, /id="followup-step"/);
  assert.match(menu, /data-action="case-notes"/);
  assert.match(menu, /Independent clinical review pending/);
  assert.equal((menu.match(/clinical-correction\.md/g) || []).length, 1);
  assert.match(game.element('#round-bookmark').innerHTML, /data-action="bookmark" data-kind="cases"/);
  assert.equal(menu.includes('data-action="skip-puzzle"'), !answered && nextAction === 'next-practice');
  assert.doesNotMatch(page, /Choose an answer to finish the round|class="clue-list"|class="round-steps"/);
  assert.doesNotMatch(page, /class="explanation"|class="source-links"|data-action="case-notes"|clinical-correction\.md/);
  assert.doesNotMatch(page, /round-recap|data-action="(?:skip-puzzle|bookmark|continue-followup)"|class="chosen-answer"/);
  assert.doesNotMatch(steps, /Follow-up (?:in)?correct/);
  if (answered) {
    assert.match(page, /round-complete/);
    assert.equal((page.match(/Follow-up (?:in)?correct/g) || []).length, 1);
    const missed = page.includes('Follow-up incorrect');
    assert.match(steps, missed ? /id="followup-step"[^>]*class="incorrect"/ : /id="followup-step"[^>]*class="solved"/);
    assert.equal(page.includes('id="picked-answer"'), missed);
    assert.doesNotMatch(page, /id="clinic-prompt"|data-clinic-option/);
    const feedback = page.indexOf('id="clinic-feedback"');
    const takeaway = page.indexOf('class="takeaway"');
    const reason = page.indexOf('class="decision-reason"');
    const actions = page.indexOf('class="result-actions"');
    assert(followup < feedback && feedback < takeaway && takeaway < reason && reason < actions);
  } else {
    assert.match(steps, /<li[^>]*id="followup-step"[^>]*aria-current="step"/);
    assert.doesNotMatch(page, /Follow-up (?:in)?correct/);
    assert.match(page, /round-pending/);
    assert.match(page, /id="clinic-prompt"/);
    assert.equal((page.match(/data-clinic-option=/g) || []).length, 3);
    assert.doesNotMatch(page, /id="clinic-feedback"/);
  }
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

test('reopening Case notes preserves the case, choices, attempts and full citations', () => {
  const game = openGame(new Map(), '#daily');
  const item = game.rounds.dailyCase(game.rounds.dayKey());
  const other = game.rounds.cases.find(c => c.id !== item.id);
  submitGuess(game, other.answer);
  game.action('skip');
  submitGuess(game, item.answer);
  game.action('continue-followup');
  game.pick(item.id, item.followup.correct);
  const reopened = game.reload();
  assert.match(progress(reopened), /Identified in 3 of 5/);
  assert(reopened.page().includes(item.followup.rationale));
  const notes = caseNotes(reopened);
  assert(caseCopy(notes).includes(item.question));
  assert(notes.includes(item.explanation));
  assert.match(notes, /id="review-prompt"/);
  assert(caseCopy(notes).includes(item.followup.casePrompt || item.followup.prompt));
  for (const option of item.followup.options) assert(notes.includes(option));
  assert.match(notes, /Clues and guesses/);
  assert.match(notes, /Skipped/);
  for (const clue of item.clues) assert(notes.includes(clue.text));
  assert(notes.includes(other.answer) && notes.includes(other.explanation));
  for (const source of item.sources) {
    assert(notes.includes(source.url.replaceAll('&', '&amp;')));
    assert(notes.includes(source.title.replaceAll('&', '&amp;').replaceAll("'", '&#39;')));
  }
});

test('a missed decision explains the selected option and cites its designated source once in Case notes', () => {
  // The first choice is incorrect and the correct decision uses the second source.
  const id = 'congenital-muscular-torticollis';
  const practice = { id, actions: [id], followupAnswer: null };
  const game = openGame(new Map([['little-rounds-v1', JSON.stringify({ practice })]]), '#play');
  const { followup: q, sources } = game.rounds.byId.get(id);
  assert.notEqual(q.correct, 0);
  assert.notEqual(q.source, 0);
  game.pick(id, 0);
  const reopened = game.reload();
  const page = reopened.page();
  const heading = page.match(/<h1\b[^>]*id="result-heading"[^>]*>([\s\S]*?)<\/h1>/);
  assert.equal(heading[1].replace(/<[^>]+>/g, '').trim(), 'Follow-up incorrect');
  const verdict = page.indexOf('Follow-up incorrect');
  const chosen = page.indexOf('You chose A');
  const picked = page.indexOf(q.options[0]);
  const best = page.indexOf(q.options[q.correct]);
  assert(verdict < chosen && chosen < picked && picked < best);
  assert.equal(page.split(q.options[0]).length - 1, 1);
  assert(page.includes(game.rounds.learning[id].reasons[0]));
  assert(!page.includes(q.rationale));
  const notes = caseNotes(reopened);
  assert(notes.includes(q.options[0]));
  assert(notes.includes(q.rationale));
  const links = [...notes.matchAll(/href="([^"]+)"/g)].map(match => match[1]);
  assert.equal(links[0], sources[q.source].url);
  for (const source of sources) assert.equal(links.filter(url => url === source.url).length, 1);
});

for (const mode of ['daily', 'practice']) {
  for (const solve of [true, false]) {
    test(`the ${mode} follow-up counts once after a ${solve ? 'solve' : 'fifth miss'}`, () => {
      const isDaily = mode === 'daily';
      let game = openGame(new Map(), isDaily ? '#daily' : '#practice');
      const today = game.rounds.dayKey();
      if (!isDaily) game.practice();
      const item = isDaily ? game.rounds.dailyCase(today) : game.rounds.byId.get(game.saved().practice.id);
      const current = () => isDaily ? game.saved().daily[today] : game.saved().practice;
      const stats = () => game.rounds.stats(game.saved().daily, today);
      const nextAction = isDaily ? 'open-practice' : 'next-practice';
      assert.doesNotMatch(game.page(), /Follow-up on this case/);
      if (solve) {
        submitGuess(game, item.answer);
        assertFreshSolve(game, item);
        assert.equal(current().followupAnswer, null);
        const before = new Map(game.storage);
        game.action('continue-followup');
        assert.deepEqual(game.storage, before);
      } else {
        const guesses = game.rounds.cases.filter(other => other.id !== item.id).slice(0, 5);
        for (const guess of guesses) submitGuess(game, guess.answer);
        assert.deepEqual(current().actions, Array.from(guesses, guess => guess.id));
        assert.match(progress(game), /Unsolved · 5 of 5 attempts used/);
      }

      assertFollowupLayout(game, nextAction, false);
      game = game.reload();
      assert.equal(current().followupAnswer, null);
      assert.equal(game.rounds.complete(current()), false);
      assert.equal(stats().played, 0);
      assert.equal(game.saved().completedPractice, 0);
      assertFollowupLayout(game, nextAction, false);
      if (isDaily) {
        assert.doesNotMatch(game.page(), /data-action="skip-puzzle"/);
        const before = game.saved();
        game.action('skip-puzzle');
        assert.deepEqual(game.saved(), before);
        assert.match(game.page(), /id="clinic-prompt"/);
      }
      const staleTab = game.reload();
      const correct = item.followup.correct;
      const wrong = (correct + 1) % item.followup.options.length;
      // A wrong follow-up still finishes a solved case. A right one does not turn a missed identification into a solve.
      const choice = solve ? wrong : correct;
      game.pick(item.id, choice);
      assert.match(game.page(), choice === correct ? /Follow-up correct!/ : /Follow-up incorrect/);
      const choiceKey = game.rounds.choiceKey(item.id, choice);
      assert.equal(current().followupAnswer, choiceKey);
      assert.equal(game.answers().answers[item.id], choiceKey);
      assert.equal(game.rounds.complete(current()), true);
      assertFollowupLayout(game, nextAction, true);

      game.pick(item.id, (choice + 1) % item.followup.options.length);
      staleTab.pick(item.id, (choice + 1) % item.followup.options.length);
      game = game.reload();
      assert.equal(current().followupAnswer, choiceKey);
      assert.equal(game.study.data.latest[item.id], choice);
      assert.equal(game.study.data.identification[item.id], solve);
      assertFollowupLayout(game, nextAction, true);
      assert.equal(stats().played, isDaily ? 1 : 0);
      assert.equal(stats().won, isDaily && solve ? 1 : 0);
      assert.equal(stats().streak, isDaily && solve ? 1 : 0);
      assert.equal(game.saved().completedPractice, isDaily ? 0 : 1);
    });
  }
}

test('a final-attempt win waits for Continue and a stale Continue preserves another tab’s follow-up', () => {
  const id = 'adolescent-hallux-valgus';
  const practice = { id, actions: [null, null, null, null] };
  const game = openGame(new Map([['little-rounds-v1', JSON.stringify({ practice })]]), '#play');
  const item = game.rounds.byId.get(id);
  submitGuess(game, 'hallux valgus');
  assertFreshSolve(game, item);
  assert.match(progress(game), /Identified in 5 of 5/);
  assert.equal(game.saved().completedPractice, 0);
  const saved = new Map(game.storage);
  game.pick(id, item.followup.correct);
  assert.deepEqual(game.storage, saved);
  assertFreshSolve(game, item);

  const otherTab = game.reload();
  assertFollowupLayout(otherTab, 'next-practice', false);
  otherTab.pick(id, 1);
  const completed = new Map(game.storage);
  game.action('continue-followup');
  assert.deepEqual(game.storage, completed);
  assert.equal(game.saved().completedPractice, 1);
  assert.equal(game.saved().practice.followupAnswer, 1);
  assertFollowupLayout(game, 'next-practice', true);
  assert.match(game.page(), /You chose B/);
  assert(game.page().includes(item.followup.options[1]));
});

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
  game.action('continue-followup');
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
  assert.match(game.page(), /Follow-up correct!/);
});

test('practice excludes the daily answer, requires a final guess and resumes its pending follow-up', () => {
  let game = openGame();
  game.navigate('practice');
  game.practice();
  const id = game.saved().practice.id;
  assert.notEqual(id, game.rounds.dailyCase(game.rounds.dayKey()).id);
  for (let i = 0; i < 4; i++) game.action('skip');
  game = game.reload();
  assert.equal(visibleClueRows(game.page()).length, 5);
  assert.doesNotMatch(game.page(), /data-action="(?:skip|finish)"|Reveal answer/);
  // Stale controls from a previous render cannot spend the last attempt.
  game.action('skip');
  game.action('finish');
  assert(!game.element('#overlay').open);
  assert.equal(game.saved().practice.actions.length, 4);
  assert.match(game.page(), /id="guess-form"/);
  submitGuess(game, game.rounds.cases.find(other => other.id !== id).answer);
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
  assert.match(progress(game), /Identify/);
  assert.doesNotMatch(progress(game), /Identified|Answer revealed|Follow-up (?:in)?correct/);
  assert.doesNotMatch(game.element('#round-menu').innerHTML, /case-notes|clinical-correction/);
  assert.match(game.element('#round-menu').innerHTML, /data-action="skip-puzzle"/);
  assert(game.element('#round-bookmark').innerHTML.includes(`data-case="${game.saved().practice.id}"`));
});

test('skipping a practice puzzle starts an unseen case in the same topic without scoring the skipped case', () => {
  const game = openGame(new Map(), '#daily');
  assert.doesNotMatch(game.page(), /data-action="skip-puzzle"/);
  assert.doesNotMatch(game.element('#round-menu').innerHTML, /data-action="skip-puzzle"/);
  game.action('skip');
  const daily = game.saved().daily;
  const todayId = daily[game.rounds.dayKey()].id;
  const clinicBefore = game.storage.get('little-rounds-questions-v1');
  game.navigate('practice');
  game.practice('Orthopedics');

  function skipPuzzle() {
    const previous = game.saved();
    assert.doesNotMatch(game.page(), /data-action="skip-puzzle"/);
    assert.match(game.element('#round-menu').innerHTML, /data-action="skip-puzzle"/);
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
    assert.equal(visibleClueRows(game.page()).length, 1);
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
  game.action('continue-followup');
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
    assert.equal(game.answers().answers[item.id], game.rounds.choiceKey(item.id, wrong));
    assert.match(game.page(), /class="chosen-answer"><strong>Your answer · Incorrect/);
    assert.match(game.page(), /Correct answer/);
    assert(game.page().includes(item.sources[q.source].url.replace(/&/g, '&amp;')));
    game.action('retry-clinic', item.id);
    assert.equal(game.answers().answers[item.id], undefined);
    game.pick(item.id, q.correct);
    assert.match(game.page(), /class="decision-status">Your answer · Correct/);
    assert.equal(game.answers().answers[item.id], game.rounds.choiceKey(item.id, q.correct));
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
  assert.match(game.page(), /id="clinic-prompt"/);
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
  const data = release({ ...catalog, questions: [...catalog.questions, item] });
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
  const choiceKey = game.rounds.choiceKey(item.id, item.followup.correct);
  assert.equal(typeof choiceKey, 'string');
  assert.deepEqual(game.answers().answers, { ...oldAnswers, [item.id]: choiceKey });
  game.action('retry-clinic', item.id);
  assert.deepEqual(game.answers().answers, oldAnswers);
  assert.equal(game.storage.get('little-rounds-v1'), wordSave);
  assert.equal(game.rounds.dailyCase(today).id, daily.id);
  assert.deepEqual(Array.from(game.rounds.cases, c => c.id), Array.from(baseline.rounds.cases, c => c.id));
  assert.equal(game.rounds.byId.has(item.id), false);
});

function rotateChoices(data, item) {
  const q = item.followup;
  const order = [2, 0, 1];
  q.options = order.map(i => q.options[i]);
  q.correct = order.indexOf(q.correct);
  const notes = data.learning[item.id];
  if (notes) notes.reasons = order.map(i => notes.reasons[i]);
}

test('published choices survive a reorder in Daily, Practice, Clinic, review and session history', () => {
  const date = '2026-12-14';
  const extra = 'aac-backup-for-pool';
  const daily = { [date]: { id: 'gmfm', actions: ['gmfm'], followupAnswer: 2 } };
  const practice = { id: 'aims', actions: ['aims'], followupAnswer: 0 };
  const answers = { gmfm: 2, aims: 0, [extra]: 2 };
  const session = { ids: Object.keys(answers), picks: Object.values(answers), index: 3 };
  const storage = new Map([
    ['little-rounds-v1', JSON.stringify({ daily, practice, completedPractice: 1 })],
    ['little-rounds-questions-v1', JSON.stringify({ set: 'all', id: extra, answers })],
    ['little-rounds-study-v1', JSON.stringify({ latest: answers, session })]
  ]);
  const data = structuredClone(catalog);
  const items = data.banks.assessments.concat(data.questions).filter(item => session.ids.includes(item.id));
  for (const item of items) rotateChoices(data, item);
  const game = openGame(storage, '#daily', release(data), date);
  assert.match(game.page(), /Follow-up correct!/);
  game.navigate('play');
  assert.match(game.page(), /Follow-up incorrect/);
  assert.match(game.page(), /You chose B<\/strong> · Grasping and transferring objects/);
  game.navigate('questions');
  assert.match(game.page(), /Your answer · Incorrect<\/strong> Ask his parent/);
  game.navigate('review');
  assert(game.page().includes(`data-case="${extra}"`));
  assert(game.page().includes('data-case="aims"'));
  assert(!game.page().includes('data-case="gmfm"'));
  game.navigate('session');
  assert.match(game.page(), /You got 1 of 3 correct/);
  assert.deepEqual(Array.from(game.study.data.session.picks), [0, 1, 0]);

  // A retry and unrelated saves in the newer release still write the original keys.
  game.navigate('questions');
  game.action('retry-clinic', extra);
  game.pick(extra, 2);
  assert.deepEqual(game.answers().answers, { ...answers, [extra]: 1 });
  assert.deepEqual(JSON.parse(storage.get(game.study.key)).session, session);
  game.navigate('practice');
  game.practice();
  assert.deepEqual(game.saved().daily, daily);
  assert.match(openGame(storage, '#questions', undefined, date).page(), /Your answer · Correct/);
});

test('new choice keys survive reordering and a save before the Clinic download', () => {
  const data = structuredClone(catalog);
  const item = { ...structuredClone(data.questions[0]), id: 'fixture-new-choice-keys' };
  data.questions.push(item);
  const storage = new Map();
  const game = openGame(storage, '#questions', release(data));
  game.change('clinic-set', 'all');
  game.action('jump-clinic', item.id);
  game.pick(item.id, item.followup.correct);
  const key = game.answers().answers[item.id];
  assert.equal(typeof key, 'string');
  assert.equal(game.rounds.choiceIndex(item.id, 0), undefined);
  assert.equal(game.rounds.choiceIndex('removed-question', 0), undefined);
  rotateChoices(data, item);
  const reordered = release(data);
  const hosted = JSON.parse(reordered);
  hosted.questionIds = hosted.questions.map(q => q.id);
  delete hosted.questions;
  const beforeFetch = openGame(storage, '#daily', JSON.stringify(hosted));
  const puzzle = beforeFetch.rounds.dailyCase(beforeFetch.rounds.dayKey());
  submitGuess(beforeFetch, puzzle.answer);
  beforeFetch.action('continue-followup');
  beforeFetch.pick(puzzle.id, puzzle.followup.correct);
  assert.equal(beforeFetch.answers().answers[item.id], key);
  const reopened = openGame(storage, '#questions', reordered);
  assert.equal(reopened.study.data.latest[item.id], item.followup.correct);
  assert.match(reopened.page(), /Your answer · Correct/);
});

test('retired choices keep round credit and requeue only affected session questions', () => {
  const date = '2026-12-14';
  const data = structuredClone(catalog);
  const gmfm = data.banks.assessments.find(item => item.id === 'gmfm');
  gmfm.followup.options[2] = 'Replacement choice';
  const daily = { [date]: { id: 'gmfm', actions: ['gmfm'], followupAnswer: 2 } };
  const answers = { gmfm: 2, aims: 1 };
  const session = { ids: ['gmfm', 'aims'], picks: [2, 1], index: 2 };
  const storage = new Map([
    ['little-rounds-v1', JSON.stringify({ daily })],
    ['little-rounds-questions-v1', JSON.stringify({ set: 'all', id: 'gmfm', answers })],
    ['little-rounds-study-v1', JSON.stringify({ latest: answers, session })]
  ]);
  const game = openGame(storage, '#daily', release(data), date);
  assert.doesNotMatch(game.page(), /id="clinic-feedback"/);
  assert.match(game.page(), /data-action="share"/);
  assert.equal(game.rounds.complete(game.rounds.cleanRound(daily[date])), true);
  game.navigate('questions');
  assert.doesNotMatch(game.page(), /id="clinic-feedback"/);
  assert.equal(game.study.data.latest.gmfm, undefined);
  assert.equal(game.study.data.latest.aims, 1);
  assert.deepEqual(Array.from(game.study.data.session.ids), ['aims', 'gmfm']);
  assert.deepEqual(Array.from(game.study.data.session.picks), [1]);
  assert.equal(game.study.data.session.index, 1);
  game.navigate('session');
  game.pick('gmfm', 2);
  assert.equal(typeof game.answers().answers.gmfm, 'string');
  assert.match(game.reload().page(), /Your answer · Correct/);
  assert.doesNotMatch(openGame(storage, '#questions', undefined, date).page(), /id="clinic-feedback"/);
});

test('completed daily and practice rounds from older saves keep their completion and counts', () => {
  const date = '2026-12-07';
  const game = openGame(new Map(), '#daily', JSON.stringify(catalog), date);
  const legacy = game.rounds.originalDailyCase(date);
  assert.notEqual(legacy.id, game.rounds.dailyCase(date).id);
  const daily = { [date]: { id: legacy.id, actions: [legacy.id] } };
  const practice = { id: 'gmfcs', actions: Array(5).fill(null) };
  game.storage.set('little-rounds-v1', JSON.stringify({ daily, practice, completedPractice: 8 }));
  // A previous Clinic Q&A choice must not grade an optional follow-up in an older round.
  const clinicAnswers = { [legacy.id]: legacy.followup.correct, [practice.id]: 0 };
  game.storage.set('little-rounds-questions-v1', JSON.stringify({ answers: clinicAnswers }));
  const reopened = game.reload();
  const beforeHome = new Map(reopened.storage);
  reopened.navigate('home');
  assert(!caseCopy(reopened.page()).includes(legacy.question));
  assert.match(reopened.page(), /Identified in 1 of 5 attempts/);
  assert.doesNotMatch(reopened.page(), /Follow-up/);
  assert.match(reopened.page(), /View result/);
  assert.deepEqual(reopened.storage, beforeHome);
  reopened.navigate('daily');
  assert.match(reopened.page(), /data-action="share"/);
  assert.match(reopened.page(), /id="clinic-prompt"/);
  assert.doesNotMatch(reopened.page(), /id="clinic-feedback"|Choose an answer to finish the round/);
  assert.doesNotMatch(progress(reopened), /Follow-up (?:in)?correct/);
  assert.equal(reopened.rounds.complete(reopened.rounds.cleanRound(daily[date])), true);
  assert.equal(reopened.rounds.stats(reopened.saved().daily, date).won, 1);
  reopened.navigate('play');
  assert.match(reopened.page(), /data-action="next-practice"/);
  assert.doesNotMatch(reopened.page(), /id="clinic-feedback"|Choose an answer to finish the round/);
  assert.doesNotMatch(progress(reopened), /Follow-up (?:in)?correct/);
  assert.equal(reopened.rounds.complete(reopened.rounds.cleanRound(practice)), true);
  assert.match(reopened.page(), /id="clinic-prompt"/);
  reopened.pick(practice.id, reopened.rounds.byId.get(practice.id).followup.correct);
  assertFollowupLayout(reopened, 'next-practice', true);
  assert.match(reopened.page(), /Follow-up correct!/);
  assert.deepEqual(reopened.answers().answers, clinicAnswers);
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

test('a fifth incorrect guess names the miss, while a saved reveal from an earlier release does not', () => {
  const id = 'lateral-ankle-sprain';
  for (const reveal of [false, true]) {
    const practice = reveal
      ? { id, actions: Array(5).fill(null), followupAnswer: null }
      : { id, actions: Array(4).fill(null) };
    const game = openGame(new Map([['little-rounds-v1', JSON.stringify({ practice })]]), '#play');
    if (reveal) {
      assert.match(progress(game), /Answer revealed · 5 of 5 attempts used/);
      assert.doesNotMatch(game.page(), /id="final-miss"/);
    } else {
      submitGuess(game, 'High ankle sprain');
      assert.match(progress(game), /Unsolved · 5 of 5 attempts used/);
      assert.match(game.page(), /Your last guess, High ankle sprain, was incorrect/);
    }
    assert.doesNotMatch(progress(game), /Identified/);
    assert.doesNotMatch(game.page(), /data-action="continue-followup"/);
    assert.match(game.page(), /id="clinic-prompt"/);
    const item = game.rounds.byId.get(id);
    game.pick(id, item.followup.correct);
    const result = game.reload();
    assert.match(result.page(), /Follow-up correct!/);
    assert.match(progress(result), reveal ? /Answer revealed/ : /Unsolved/);
    assert.doesNotMatch(progress(result), /Identified/);
    assert(caseCopy(caseNotes(result)).includes(item.followup.casePrompt || item.followup.prompt));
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
  game.action('continue-followup');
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
  game.action('continue-followup');
  game.pick(item.id, item.followup.correct);
  game.navigate('home');
  assert.match(game.page(), /class="cover-result"/);
  assert.match(game.page(), /Follow-up correct/);
  assert.match(game.page(), /href="#daily">View result/);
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
  const names = suggestionNames(list);
  const equipment = names.indexOf('Ankle-foot orthosis');
  assert(equipment > 0);
  for (const injury of ['Lateral ankle sprain', 'High ankle sprain']) {
    const index = names.indexOf(injury);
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
