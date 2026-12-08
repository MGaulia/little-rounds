(function app() {
  'use strict';
  const rounds = window.Rounds;
  const $ = sel => document.querySelector(sel);
  const main = $('#main');
  const overlay = $('#overlay');
  const siteMenu = $('#site-menu');
  const key = 'little-rounds-v1';
  const topics = [...new Set(rounds.cases.map(c => c.topic))];
  const paths = {
    book: '<path d="M3 4.5c3-1 6-.4 9 1.5 3-1.9 6-2.5 9-1.5v14.3c-3-1-6-.4-9 1.5-3-1.9-6-2.5-9-1.5zM12 6v14"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.7"/><path d="m15.5 15.5 4.8 4.8"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    flag: '<path d="M5 21V4c5-3 9 3 15 0v10c-6 3-10-3-15 0"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v10a1 1 0 0 0 1 1h4"/>',
  };

  function icon(name, size = 18) {
    return `<svg class="icon" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths[name] || ''}</svg>`;
  }
  const entities = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  };
  const esc = text => String(text).replace(/[&<>"']/g, char => entities[char]);
  const say = txt => {
    $('#announcer').textContent = txt;
  };
  const fresh = () => ({
    daily: {},
    practice: null,
    topic: 'Mixed practice',
    seen: [],
    completedPractice: 0
  });
  let storageAvailable = true;

  function read() {
    let raw;
    try {
      raw = JSON.parse(localStorage.getItem(key));
    } catch {
      return fresh();
    }
    const next = fresh();
    if (!raw || typeof raw !== 'object') return next;
    for (const [date, data] of Object.entries(raw.daily || {})) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
      const round = rounds.cleanRound(data);
      if (round && rounds.validSavedDaily(date, round.id)) next.daily[date] = round;
    }
    next.practice = rounds.cleanRound(raw.practice);
    if (topics.includes(raw.topic)) next.topic = raw.topic;
    if (Array.isArray(raw.seen)) next.seen = raw.seen.filter(id => rounds.byId.has(id));
    next.completedPractice = Math.max(0, Number.isSafeInteger(raw.completedPractice) ? raw.completedPractice :
      0);
    return next;
  }
  let state = read();

  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      storageAvailable = false;
    }
  }
  let today = rounds.dayKey();
  let page, current, puzzle, options = [],
    optionIndex = -1,
    previousPage;

  function route() {
    const requested = location.hash.slice(1);
    return ['daily', 'practice', 'play', 'questions', 'sources'].includes(requested) ? requested : 'home';
  }

  function go(to) {
    if (location.hash === '#' + to) render();
    else location.hash = '#' + to;
  }

  // Keep the requested answer broad. Several of the clinical categories name a single case.
  const guessPrompts = new Map();
  const promptCategories = {
    'Name the condition': [
      'Condition', 'Neurodevelopmental condition', 'Inherited coordination disorder', 'Cerebral palsy subtype',
      'Neuromuscular condition', 'Treatment complication', 'Acquired brain injury', 'Inherited muscle disorder',
      'Birth-related nerve injury', 'Neurological condition', 'Acquired peripheral nerve disorder',
      'Neural tube defect', 'Inherited motor neuron disorder', 'Spinal cord disorder'
    ],
    'Name the injury': ['Injury'],
    'Name the finding or pattern': [
      'Movement finding', 'Developmental finding', 'Developmental variant', 'Foot alignment',
      'Gait pattern', 'Pain phenomenon', 'Motor distribution'
    ],
    'Name the movement or activity': ['Movement pattern', 'Motor skill', 'Movement skill', 'Adapted sport'],
    'Name the assessment or measure': ['Assessment', 'Classification'],
    'Name the treatment or procedure': ['Intervention', 'Surgical approach'],
    'Name the approach to care': ['Rehabilitation plan', 'Rehabilitation approach', 'Surveillance'],
    'Name the equipment': ['Orthosis', 'Mobility aid', 'Device', 'Prosthetic component', 'Rehabilitation equipment']
  };
  for (const [prompt, categories] of Object.entries(promptCategories)) {
    for (const category of categories) guessPrompts.set(category, prompt);
  }

  function home() {
    const daily = state.daily[today];
    const item = daily ? rounds.byId.get(daily.id) : rounds.dailyCase(today);
    const date = new Date(today + 'T12:00:00').toLocaleDateString('en-US', {
      weekday: 'long', month: 'long', day: 'numeric'
    });
    let action = 'Play the daily round';
    if (daily && rounds.complete(daily)) action = 'View today’s result';
    else if (daily && rounds.done(daily)) action = 'Continue to the follow-up';
    else if (daily?.actions.length) action = 'Resume the daily round';

    return `<div class="st-home">
      <section class="st-today" aria-labelledby="st-home-title">
        <p class="st-edition"><strong>Daily round</strong><span><time datetime="${today}">${esc(date)}</time></span></p>
        <h1 id="st-home-title">${esc(item.question)}</h1>
        <a class="st-launch" href="#daily">${action}</a>
        <p class="st-how">Up to five clues, then a follow-up about the same case.</p>
      </section>
      <nav class="st-dir-list" aria-label="More ways to use Little Rounds">
        <a class="st-dir-row" href="#practice"><strong>Practice</strong><span>Choose a topic for a five-clue puzzle.</span></a>
        <a class="st-dir-row" href="#questions"><strong>Clinic Q&amp;A</strong><span>Decide what you would do next in clinic.</span></a>
        <a class="st-dir-row" href="#sources"><strong>Sources</strong><span>Find the guidance behind a puzzle.</span></a>
      </nav>
    </div>`;
  }

  function gameHeading(practice) {
    let edition = `Daily round #${rounds.dailyNumber(today)}`;
    if (practice) edition = state.topic === 'Mixed practice' ? 'Mixed practice' : `Practice · ${esc(state.topic)}`;
    return `<header class="case-heading">
      <div class="case-copy"><p class="edition-line">${edition}</p><h1 id="case-title" tabindex="-1">${esc(puzzle.question)}</h1></div>
    </header>`;
  }

  function attemptStatus(guess) {
    if (guess === undefined) return '';
    if (guess === null) return '<small class="attempt-status">Skipped</small>';
    const answer = esc(rounds.byId.get(guess).answer);
    if (guess === puzzle.id) return `<small class="attempt-status">${answer} · Correct</small>`;
    return `<small class="attempt-status guess-feedback"><strong>${answer}</strong> was incorrect.</small>`;
  }

  function clueBoard(count) {
    const rows = puzzle.clues.slice(0, count).map((clue, index) => {
      const focusTarget = index === count - 1 ? ' id="current-clue" tabindex="-1"' : '';
      return `<li>
        <div class="clue-header"><h2${focusTarget}>Clue ${index + 1} of ${puzzle.clues.length}</h2>
          <span class="clue-label">${esc(clue.label)}</span></div>
        <p class="clue-text">${esc(clue.text)}</p>${attemptStatus(current.actions[index])}
      </li>`;
    }).join('');
    return `<ol class="clue-list" role="list" aria-label="Revealed clues">${rows}</ol>`;
  }

  function roundRecap() {
    const rows = puzzle.clues.map((clue, index) =>
      `<li><strong>${esc(clue.label)}</strong><p>${esc(clue.text)}</p>${attemptStatus(current.actions[index])}</li>`
    ).join('');
    return `<details class="recap round-recap"><summary>Review the round</summary><ol class="clue-recap">${rows}</ol></details>`;
  }

  const skipPuzzleButton = '<button type="button" class="secondary" data-action="skip-puzzle">Skip this puzzle</button>';

  function answerPanel() {
    const count = rounds.revealed(current);
    return `${clueBoard(count)}
      <section class="answer-panel" aria-label="Make a guess">
        <form id="guess-form" autocomplete="off">
          <label for="answer-field">${guessPrompts.get(puzzle.category) || 'Name the clinical term'}</label>
          <div class="answer-line"><div class="combo"><input id="answer-field" type="text" role="combobox" aria-autocomplete="list" aria-controls="answer-list" aria-expanded="false" placeholder="Name or abbreviation" enterkeyhint="go" spellcheck="false" maxlength="140">
            <ul id="answer-list" role="listbox" aria-label="Matching answers" hidden></ul></div>
            <button class="primary" type="submit">Guess</button></div>
          <div id="form-error" class="form-error" role="status"></div>
        </form>
        <div class="skip-line">
          <span class="clue-step">
            <button type="button" class="text-btn" data-action="skip" aria-describedby="skip-cost">${count === puzzle.clues.length ? 'Reveal answer' : 'Next clue'}</button>
            <small id="skip-cost">${count === puzzle.clues.length ? 'Uses your last attempt.' : 'Uses one attempt.'}</small>
          </span>
          ${page === 'play' ? skipPuzzleButton : ''}</div>
      </section>`;
  }

  function sourceLinks(item) {
    return `<ul class="source-links">${item.sources.map(s=>`<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer"><span>${icon('book',17)}</span><div><strong>${esc(s.org)}</strong><span>${esc(s.title)}</span></div><span class="sr"> (opens in a new tab)</span></a></li>`).join('')}</ul>`;
  }

  // Question practice and word puzzles keep independent progress on this device.
  const clinicKey = 'little-rounds-questions-v1';
  const clinicIds = new Set([...rounds.byId.keys(), ...rounds.questions.map(item => item.id)]);
  const everydayIds = [
    'flexible-flatfoot', 'idiopathic-toe-walking', 'developmental-screening', 'positional-plagiocephaly',
    'patellofemoral-pain',
    'osgood-schlatter-disease', 'congenital-muscular-torticollis', 'bottom-shuffling', 'corrected-age',
    'tummy-time',
    'early-hand-preference', 'internal-tibial-torsion', 'cruising', 'sever-disease', 'return-to-sport',
    'developmental-coordination-disorder'
  ];
  const referralIds = ['idiopathic-toe-walking', 'early-hand-preference', 'motor-regression', 'scfe',
    'congenital-muscular-torticollis', 'hip-surveillance', 'physiologic-genu-varum',
    'developmental-screening'
  ];
  const questionSets = {
    everyday: 'Everyday questions',
    referrals: 'When to refer',
    gait: 'Walking, legs and feet',
    development: 'Early development',
    assessment: 'Assessment tools',
    all: 'All clinic questions'
  };

  function readClinic() {
    let raw;
    try {
      raw = JSON.parse(localStorage.getItem(clinicKey));
    } catch {
      raw = null;
    }
    const answers = Object.create(null);
    for (const [id, choice] of Object.entries(raw?.answers || {})) {
      if (clinicIds.has(id) && Number.isInteger(choice) && choice >= 0 && choice < 3) answers[id] = choice;
    }
    return {
      set: Object.hasOwn(questionSets, raw?.set) ? raw.set : 'everyday',
      id: clinicIds.has(raw?.id) ? raw.id : null,
      answers
    };
  }
  let clinic = readClinic();
  let clinicStored = true;

  function saveClinic(id, choice) {
    if (clinicStored) clinic.answers = readClinic().answers;
    if (id && choice === undefined) delete clinic.answers[id];
    else if (id && clinic.answers[id] === undefined) clinic.answers[id] = choice;
    try {
      localStorage.setItem(clinicKey, JSON.stringify(clinic));
    } catch {
      clinicStored = false;
    }
  }

  function questionPool() {
    const daily = state.daily[today] || {
      id: rounds.dailyCase(today).id,
      actions: []
    };
    const allowed = item => rounds.done(daily) || item.id !== daily.id;
    const curated = {
      everyday: everydayIds,
      referrals: referralIds
    } [clinic.set];
    const cases = curated ? curated.map(id => rounds.byId.get(id)) : rounds.cases.filter(item => {
      if (clinic.set === 'gait') return item.topic === 'Orthopedics' && ![
        'congenital-muscular-torticollis', 'adolescent-idiopathic-scoliosis',
        'juvenile-idiopathic-arthritis'
      ].includes(item.id);
      if (clinic.set === 'assessment') return rounds.assessmentIds.has(item.id);
      if (clinic.set === 'development') return item.topic === 'Motor development' || item.id ===
        'congenital-muscular-torticollis';
      return true;
    });
    const standalone = rounds.questions.filter(item => clinic.set === 'all' || item.sets.includes(clinic.set));
    return cases.filter(allowed).concat(standalone);
  }

  function activeQuestion() {
    const deck = questionPool();
    return deck.find(item => item.id === clinic.id) || deck.find(item => clinic.answers[item.id] ===
      undefined) || deck[0];
  }

  function choicesPanel(item, inRound = false) {
    const q = item.followup;
    const picked = inRound && current.followupAnswer !== undefined ? current.followupAnswer : clinic.answers[item.id];
    const answered = Number.isInteger(picked);
    const source = item.sources[q.source];
    const choices = q.options.map((option, index) => {
      const correct = answered && index === q.correct;
      const selected = answered && index === picked;
      const status = correct ? (selected ? 'Your answer · Correct' : 'Correct answer') : (selected ? 'Your answer' : '');
      const stateClass = correct ? ' correct' : selected ? ' incorrect' : '';
      return `<button type="button" data-clinic-option="${index}" data-case="${esc(item.id)}" class="clinic-choice${stateClass}" ${answered ? 'disabled' : ''}>
        <span class="choice-letter" aria-hidden="true">${String.fromCharCode(65 + index)}</span>
        <span class="choice-body">${esc(option)}${status ? `<strong>${status}</strong>` : ''}</span></button>`;
    }).join('');
    const heading = inRound ? 'h4' : 'h2';
    const feedback = answered ? `<div class="clinic-feedback" tabindex="-1" id="clinic-feedback">
      <strong>${picked === q.correct ? 'That’s right.' : 'Why this answer?'}</strong><p>${esc(q.rationale)}</p>
      <a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.org)} · ${esc(source.title)}<span class="sr"> (opens in a new tab)</span></a></div>` : '';
    const retry = !inRound && answered ? `<button type="button" class="text-btn" data-action="retry-clinic" data-case="${esc(item.id)}">Try again</button>` : '';
    const advance = inRound ? '' : `<button type="button" class="${answered ? 'primary' : 'text-btn'}" data-action="next-clinic">${answered ? 'Next question' : 'Skip this question'}</button>`;
    return `<section class="clinic-card ${inRound ? 'embedded' : 'panel'}" aria-labelledby="clinic-prompt">
      ${inRound ? '<h3 class="clinic-subtitle">Follow-up on this case</h3>' : ''}
      ${inRound && current.followupAnswer === null ? '<p class="followup-instruction">Choose an answer to finish the round.</p>' : ''}
      <${heading} id="clinic-prompt" tabindex="-1">${esc(inRound && q.casePrompt ? q.casePrompt : q.prompt)}</${heading}>
      <div class="clinic-choices" role="group" aria-labelledby="clinic-prompt">${choices}</div>
      ${feedback}${retry || advance ? `<div class="clinic-bottom">${retry}${advance}</div>` : ''}
      ${clinicStored ? '' : '<p class="source-count">Answers are saved for this visit only.</p>'}</section>`;
  }

  function questionsHome() {
    const deck = questionPool();
    const item = activeQuestion();
    const answered = deck.filter(c => Number.isInteger(clinic.answers[c.id])).length;
    const sets = Object.entries(questionSets).map(([id, name]) =>
      `<option value="${esc(id)}" ${clinic.set === id ? 'selected' : ''}>${esc(name)}</option>`).join('');
    const questions = deck.map(c =>
      `<option value="${esc(c.id)}" ${c.id === item.id ? 'selected' : ''}>${esc(c.question)}</option>`).join('');
    return `<header class="page-heading"><h1>Clinic Q&amp;A</h1>
      <p>${esc(questionSets[clinic.set])} · ${answered} of ${deck.length} answered</p></header>
      ${choicesPanel(item)}
      <details class="picker"><summary>Choose a question</summary><div class="picker-fields">
        <label for="clinic-set">Question set<select id="clinic-set">${sets}</select></label>
        <label for="clinic-jump">Question<select id="clinic-jump">${questions}</select></label>
      </div></details>`;
  }

  function drawQuestion(focusTarget) {
    render();
    if (focusTarget) $(focusTarget)?.focus();
  }

  function selectClinicSet(value) {
    if (!Object.hasOwn(questionSets, value)) return;
    clinic.set = value;
    clinic.id = null;
    clinic.id = activeQuestion().id;
    saveClinic();
    render();
    $('.picker').open = true;
    $('#clinic-set').focus();
  }

  function jumpClinic(id) {
    if (!questionPool().some(c => c.id === id)) return;
    clinic.id = id;
    saveClinic();
    drawQuestion('#clinic-prompt');
  }

  function nextClinic() {
    const deck = questionPool(),
      i = deck.findIndex(c => c.id === activeQuestion().id);
    const rest = [...deck.slice(i + 1), ...deck.slice(0, i)];
    jumpClinic((rest.find(c => clinic.answers[c.id] === undefined) || rest[0] || deck[i]).id);
  }

  function shownClinicItem() {
    if (page === 'questions') return activeQuestion();
    return (page === 'daily' || page === 'play') && current && rounds.done(current) ? puzzle : null;
  }

  function recordClinic(id, pick) {
    const item = shownClinicItem();
    if (item?.id !== id || !Number.isInteger(pick) || pick < 0 || pick >= item.followup.options.length) return;
    if (page === 'questions') {
      if (clinic.answers[id] !== undefined) return;
      clinic.id = id;
    } else {
      if (!syncRound() || Number.isInteger(current.followupAnswer)) return;
      if (page === 'play' && current.followupAnswer === null) state.completedPractice++;
      current.followupAnswer = pick;
      save();
      say('Round complete.');
    }
    saveClinic(id, pick);
    drawQuestion('#clinic-feedback');
  }

  function retryClinic(id) {
    if (page !== 'questions' || shownClinicItem()?.id !== id) return;
    saveClinic(id);
    drawQuestion('#clinic-prompt');
  }

  function compareGuesses() {
    const missed = current.actions.filter(id => id && id !== puzzle.id);
    if (!missed.length) return '';
    return `<section class="comparisons"><h3>Compare your guesses</h3>${missed.map(id => {
      const item=rounds.byId.get(id);
      return `<details class="source-row"><summary><strong>${esc(item.answer)}</strong>${icon('down',15)}</summary><p>${esc(item.explanation)}</p>${sourceLinks(item)}</details>`;
    }).join('')}</section>`;
  }

  function resultPanel() {
    const won = rounds.won(current);
    const count = current.actions.length;
    const nextAction = page === 'play' ? 'next-practice' : 'open-practice';
    const complete = rounds.complete(current);
    const actions = complete ? `<div class="result-actions"><button class="primary" data-action="${nextAction}">${page === 'play' ? 'Next puzzle' : 'Play a practice round'}</button>
      <button class="secondary" data-action="share">${icon('copy',16)} Copy result</button></div><div id="share-state" role="status"></div>` : '';
    const outcome = won ? `Solved in ${count} of 5` : 'Answer revealed';
    return `<section class="result-panel"><div class="result-kicker">${icon(won ? 'check' : 'flag', 16)}${complete ? 'Round complete · ' : ''}${outcome}</div>
      <h2 tabindex="-1" id="result-heading">${esc(puzzle.answer)}</h2><p class="explanation">${esc(puzzle.explanation)}</p>
      ${choicesPanel(puzzle,true)}${actions}${page === 'play' && !complete ? skipPuzzleButton : ''}
      <details class="recap round-sources"><summary>References for the case</summary>${sourceLinks(puzzle)}</details>
      ${roundRecap()}${compareGuesses()}</section>`;
  }

  function game() {
    const practice = page === 'play';
    current = practice ? state.practice : state.daily[today] ||= {
      id: rounds.dailyCase(today).id,
      actions: []
    };
    puzzle = rounds.byId.get(current.id);
    const content = rounds.done(current) ? resultPanel() : answerPanel();
    return `${gameHeading(practice)}<div class="st-game-content">${content}</div>`;
  }
  function pool(topic) {
    return rounds.cases.filter(c => (topic === 'Mixed practice' || c.topic === topic) && c.id !== (state.daily[
      today]?.id || rounds.dailyCase(today).id));
  }

  function practiceHome() {
    const cards = ['Mixed practice', ...topics].map(topic => {
      const count = pool(topic).length;
      const mixed = topic === 'Mixed practice';
      return `<button type="button" class="topic-card${mixed ? ' mixed' : ''}" data-topic="${esc(topic)}" ${count ? '' : 'disabled'}>
        <span class="topic-name">${mixed ? 'Mixed practice' : esc(topic)}</span>
        <span class="topic-count">${count} ${count === 1 ? 'puzzle' : 'puzzles'}</span></button>`;
    });
    const byTopic = topics.map(topic => `<optgroup label="${esc(topic)}">${rounds.cases
      .filter(item => item.topic === topic)
      .map(item => `<option value="${esc(item.id)}">${esc(item.question)}</option>`).join('')}</optgroup>`).join('');
    const picker = `<details class="picker"><summary>Choose a specific puzzle</summary><div class="picker-fields">
      <label for="practice-case">Case<select id="practice-case">${byTopic}</select></label>
      <button type="button" class="secondary" data-action="pick-practice">Play selected puzzle</button></div></details>`;
    const pending = state.practice?.followupAnswer === null;
    const resume = state.practice && !rounds.complete(state.practice) ? `<div class="resume">
      <div><strong>Round in progress</strong><span>${esc(state.topic)} · ${pending ? 'Case follow-up' : `${rounds.revealed(state.practice)} of 5 clues revealed`}</span></div>
      <button type="button" class="secondary" data-action="resume">${pending ? 'Resume follow-up' : 'Resume round'}</button></div>` : '';
    return `<header class="page-heading"><h1>Practice</h1><p>Identify a clinical concept in up to five clues, then answer a follow-up on the case.</p></header>
      ${resume}${pending ? '' : `<div class="topic-list">${cards.join('')}</div>${picker}`}`;
  }

  function library() {
    return `<header class="page-heading"><h1>Sources</h1><p>Browse the references behind the five-clue puzzles. Titles can reveal answers.</p></header>
      <div class="panel library"><div class="library-controls">
        <label class="library-search">${icon('search',18)}<span class="sr">Search puzzle sources by concept or organization</span><input type="search" id="source-q" placeholder="Search puzzle sources…"></label>
        <label class="filter-label"><span class="sr">Filter by topic</span><select id="source-filter"><option>All topics</option>${topics.map(t => `<option>${esc(t)}</option>`).join('')}</select>${icon('down',15)}</label>
      </div><div id="source-results"></div></div>`;
  }

  function showSources() {
    const query = rounds.normalized($('#source-q').value),
      filter = $('#source-filter').value;
    const hits = rounds.cases.filter(c => (filter === 'All topics' || c.topic === filter) && (!query || [c.answer,
      ...c.aliases, ...c.sources.flatMap(s => [s.org, s.title])
    ].some(t => rounds.normalized(t).includes(query)))).sort((a, b) => a.answer.localeCompare(b.answer));
    $('#source-results').innerHTML =
      `<p class="source-count" role="status">${hits.length} ${hits.length===1?'concept':'concepts'}</p>${hits.map(c=>`<details class="source-row"><summary><span><strong>${esc(c.answer)}</strong><small>${esc(c.topic)} · ${esc(c.category)}</small></span>${icon('down',18)}</summary><p>${esc(c.explanation)}</p>${sourceLinks(c)}</details>`).join('')||'<p>No matches. Try a different term or topic.</p>'}`;
  }

  function render() {
    const requested = route();
    today = rounds.dayKey();
    page = requested === 'play' && !state.practice ? 'practice' : requested;
    document.body.dataset.page = page;
    options = [];
    optionIndex = -1;
    const nav = page === 'play' ? 'practice' : page;
    document.querySelectorAll('[data-nav]').forEach(el => {
      if (el.dataset.nav === nav) el.setAttribute('aria-current', 'page');
      else el.removeAttribute('aria-current');
    });
    if (page === 'home') main.innerHTML = home();
    else if (page === 'practice') main.innerHTML = practiceHome();
    else if (page === 'questions') main.innerHTML = questionsHome();
    else if (page === 'sources') {
      main.innerHTML = library();
      showSources();
    } else main.innerHTML = game();
    if (!storageAvailable) main.insertAdjacentHTML('beforeend',
      '<p role="status">Progress lasts for this visit because browser storage is unavailable.</p>');
    document.title =
      `${{home:'Home',daily:'Daily round',play:'Practice round',practice:'Practice',questions:'Clinic Q&A',sources:'Sources'}[page]} · Little Rounds`;
    if (previousPage && previousPage !== page) {
      window.scrollTo(0, 0);
      main.focus({
        preventScroll: true
      });
    }
    previousPage = page;
  }

  function closeOptions() {
    const field = $('#answer-field');
    if (!field) return;
    options = [];
    optionIndex = -1;
    $('#answer-list').hidden = true;
    field.closest('.combo').style.marginBottom = '';
    field.setAttribute('aria-expanded', 'false');
    field.removeAttribute('aria-activedescendant');
  }

  function positionOptions() {
    const list = $('#answer-list');
    if (!list || list.hidden) return;
    const combo = $('#answer-field').closest('.combo');
    const anchor = combo.getBoundingClientRect();
    const viewport = window.visualViewport;
    const top = viewport?.offsetTop ?? 0;
    const bottom = top + (viewport?.height ?? window.innerHeight);
    // Allow for the gap at the field and a small margin at the keyboard or viewport edge.
    const above = Math.max(0, anchor.top - top - 8);
    const controlsHeight = $('.skip-line').getBoundingClientRect().height;
    const below = Math.max(0, bottom - anchor.bottom - controlsHeight - 8);
    const scrollTop = list.scrollTop;
    list.style.maxHeight = '';
    const preferredHeight = list.getBoundingClientRect().height;
    // Keep clues in view when at least two 44px options and their list edges fit below.
    const placeAbove = below < Math.min(preferredHeight, 96) && above > below;
    list.dataset.placement = placeAbove ? 'above' : 'below';
    const space = placeAbove ? above : below;
    if (space < preferredHeight) list.style.maxHeight = `${space}px`;
    combo.style.marginBottom = placeAbove ? '' : `${Math.min(space, preferredHeight) + 3}px`;
    if (list.scrollTop !== scrollTop) list.scrollTop = scrollTop;
  }

  function suggest() {
    const field = $('#answer-field'),
      list = $('#answer-list'),
      q = field.value.trim();
    if (!q) {
      closeOptions();
      return;
    }
    const matches = rounds.matches(q);
    options = matches.filter(item => !current.actions.includes(item.id));
    optionIndex = -1;
    field.removeAttribute('aria-activedescendant');
    list.innerHTML = options.length ? options.map((c, i) =>
      `<li role="presentation"><button type="button" id="opt-${i}" data-option="${i}" role="option" tabindex="-1" aria-selected="false">${esc(c.answer)}</button></li>`
      ).join('') : `<li class="no-match" role="presentation">${matches.length ? 'You already tried the matching answers.' : 'No matching terms.'} Try another name.</li>`;
    list.hidden = false;
    list.scrollTop = 0;
    positionOptions();
    field.setAttribute('aria-expanded', 'true');
    say(`${options.length} matching answers`);
  }

  function choose(index) {
    if (!options[index]) return;
    const field = $('#answer-field');
    field.value = options[index].answer;
    clearGuessError(field);
    closeOptions();
    field.focus();
  }

  function reopenSuggestions(field) {
    if ($('#answer-list').hidden && field.value.trim() && !rounds.exact(field.value)) suggest();
  }

  function clearGuessError(field) {
    $('#form-error').textContent = '';
    field.removeAttribute('aria-invalid');
    field.removeAttribute('aria-describedby');
  }

  function problem(message) {
    $('#form-error').textContent = message;
    const field = $('#answer-field');
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', 'form-error');
    field.focus();
  }

  function syncRound() {
    if (page === 'daily' && today !== rounds.dayKey()) {
      render();
      say('A new daily round is ready.');
      return false;
    }
    if (!storageAvailable) return true;
    const saved = read();
    const round = page === 'play' ? saved.practice : saved.daily[today];
    if ((page === 'play' || round) && JSON.stringify(round) !== JSON.stringify(current)) {
      state = saved;
      render();
      say('Progress updated from another tab. Review the round before continuing.');
      return false;
    }
    state = saved;
    if (page === 'play') state.practice = current;
    else state.daily[today] = current;
    return true;
  }

  function act(id) {
    if (!syncRound()) return;
    if (!rounds.addAction(current, id)) return;
    save();
    render();
    if (rounds.done(current)) {
      $('#result-heading').focus();
      say(`${rounds.won(current) ? 'Correct.' : 'Answer revealed.'} Answer the follow-up to finish the round.`);
    } else {
      const msg = id === null ? 'Clue skipped.' : 'That guess is incorrect.';
      const i = rounds.revealed(current);
      say(`${msg} ${puzzle.clues[i-1].text}`);
      $('#current-clue').focus();
    }
  }

  function startPractice(topic, picked) {
    if (storageAvailable) state = read();
    if (state.practice?.followupAnswer === null) {
      go('play');
      return;
    }
    if (picked) beginPractice(picked, topic, false);
    else drawPractice(topic);
  }

  function drawPractice(topic, skipping = false) {
    const available = pool(topic);
    const others = available.filter(c => c.id !== state.practice?.id);
    if (skipping && !others.length) {
      state.practice = null;
      save();
      go('practice');
      say('Puzzle skipped. Choose another topic for a different puzzle.');
      return;
    }
    const eligible = others.length ? others : available;
    let choices = eligible.filter(c => !state.seen.includes(c.id));
    if (!choices.length) {
      state.seen = state.seen.filter(id => !available.some(c => c.id === id));
      choices = eligible;
    }
    if (!choices.length) return;
    beginPractice(choices[Math.floor(Math.random() * choices.length)], topic, skipping);
  }

  function beginPractice(chosen, topic, skipping) {
    state.practice = {
      id: chosen.id,
      actions: []
    };
    if (!state.seen.includes(chosen.id)) state.seen.push(chosen.id);
    state.topic = topic;
    save();
    go('play');
    window.scrollTo(0, 0);
    if (skipping) $('#case-title').focus({ preventScroll: true });
    say(skipping ? 'Puzzle skipped. New practice round.' : 'New practice round.');
  }

  function dialog(title, contents) {
    $('#dialog-content').innerHTML =
      `<div class="dialog-head"><h2 id="dialog-title">${esc(title)}</h2><button class="close-btn" aria-label="Close dialog" data-action="close">${icon('x',19)}</button></div>${contents}`;
    if (!overlay.open) overlay.showModal();
  }

  function help() {
    dialog('How to play', `<ol class="rules"><li>Read the case and its first clue. The guess field tells you what to name, such as an injury or an assessment.</li>
      <li>Enter a name or abbreviation and submit your guess. A wrong guess or choosing Next clue uses one of your five attempts.</li>
      <li>After the reveal, choose an answer to the case follow-up to finish the round. Your five-clue score stays the same.</li></ol>
      <p class="modal-note">A new Daily round starts at local midnight. In Practice, you can skip a whole puzzle and draw another. Only completed rounds count toward your statistics. In Clinic Q&amp;A, choose an answer to a clinical scenario.</p>`);
  }

  function statistics() {
    const s = rounds.stats(state.daily, today);
    dialog('Your statistics',
      `<p>Daily rounds on this device</p><div class="stat-grid">${[[s.played,'Played'],[s.won,'Solved'],[s.streak,'Day streak']].map(([n,t])=>`<div><strong>${n}</strong><small>${t}</small></div>`).join('')}</div><h3>Guesses to solve</h3><ol class="dist">${s.distribution.map((n,i)=>`<li><span>${i+1}</span><div><i style="width:${n/Math.max(1,...s.distribution)*100}%"></i></div><b>${n}</b></li>`).join('')}</ol><p class="modal-note">Practice rounds completed <b>${state.completedPractice}</b></p>`
      );
  }
  async function copyResult() {
    const count = current.actions.length,
      isDaily = page === 'daily';
    const msg =
      `Little Rounds · ${isDaily?'Daily #'+rounds.dailyNumber(today):'Practice'}\n${rounds.won(current)?'Solved in '+count+' of 5':'Unsolved in 5'}\n` +
      current.actions.map(id => id === null ? '⏭' : id === current.id ? '🟩' : '🟪').join('');
    try {
      await navigator.clipboard.writeText(msg);
      $('#share-state').textContent = 'Result copied without spoilers.';
    } catch {
      dialog('Copy your result',
        `<label for="share-copy">Select and copy this spoiler-free result.</label><textarea id="share-copy" rows="4" readonly>${esc(msg)}</textarea>`
        );
      $('#share-copy').select();
    }
  }
  document.addEventListener('submit', e => {
    if (e.target.id !== 'guess-form') return;
    e.preventDefault();
    const input = $('#answer-field'),
      hit = rounds.exact(input.value);
    if (!hit) {
      const hasQuery = Boolean(input.value.trim());
      problem(hasQuery ? 'Choose a matching term from the suggestions.' : 'Enter a name or abbreviation first.');
      if (hasQuery && $('#answer-list').hidden) suggest();
      return;
    }
    if (current.actions.includes(hit.id)) {
      closeOptions();
      problem('You already tried that answer. Choose another.');
      return;
    }
    act(hit.id);
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'answer-field') {
      clearGuessError(e.target);
      suggest();
    }
    if (e.target.id === 'source-q') showSources();
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'source-filter') showSources();
    if (e.target.id === 'clinic-set') selectClinicSet(e.target.value);
    if (e.target.id === 'clinic-jump') jumpClinic(e.target.value);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && siteMenu.open) {
      e.preventDefault();
      siteMenu.open = false;
      $('#menu-toggle').focus();
      return;
    }
    if (e.target.id !== 'answer-field') return;
    const list = $('#answer-list');
    if (e.key === 'Escape') {
      if (!list.hidden) e.preventDefault();
      closeOptions();
      return;
    }
    if (e.key === 'Tab') {
      closeOptions();
      return;
    }
    if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault();
      if (list.hidden) suggest();
      if (!options.length) return;
      optionIndex = e.key === 'ArrowDown' ? (optionIndex + 1) % options.length : (optionIndex <= 0 ?
        options.length - 1 : optionIndex - 1);
      list.querySelectorAll('[role=option]').forEach((el, i) => el.setAttribute('aria-selected', String(
        i === optionIndex)));
      e.target.setAttribute('aria-activedescendant', 'opt-' + optionIndex);
      $('#opt-' + optionIndex).scrollIntoView({
        block: 'nearest'
      });
      return;
    }
    if (e.key === 'Enter' && !list.hidden && optionIndex >= 0) {
      e.preventDefault();
      choose(optionIndex);
    }
  });
  document.addEventListener('focusin', e => {
    if (siteMenu.open && !e.target.closest('#site-menu')) siteMenu.open = false;
    if (e.target.id === 'answer-field') reopenSuggestions(e.target);
  });
  document.addEventListener('focusout', e => {
    // A touch browser can blur the field without a focus target before the option's click.
    if (e.target.id === 'answer-field' && e.relatedTarget && !e.relatedTarget.closest('.combo') && !e.relatedTarget.closest('.skip-line')) closeOptions();
  });
  document.addEventListener('pointerdown', e => {
    // Collapsing the list before pointerup would move the skip button out from under a tap.
    if (!e.target.closest('.combo') && !e.target.closest('.skip-line')) closeOptions();
  });
  document.addEventListener('mousedown', e => {
    if (e.target.closest('[data-option]')) e.preventDefault();
  });
  let pendingTopic = '';
  let pendingPick;
  document.addEventListener('click', e => {
    if (e.target.id === 'answer-field') reopenSuggestions(e.target);
    if (siteMenu.open) {
      const link = e.target.closest('[data-nav]');
      if (link) {
        siteMenu.open = false;
        main.focus({ preventScroll: true });
      } else if (e.target.closest('#site-menu button')) {
        siteMenu.open = false;
        $('#menu-toggle').focus();
      } else if (!e.target.closest('#site-menu')) {
        siteMenu.open = false;
      }
    }
    if (e.target.closest('.skip-link')) {
      e.preventDefault();
      main.focus();
      return;
    }
    const choice = e.target.closest('[data-clinic-option]');
    if (choice) {
      recordClinic(choice.dataset.case, Number(choice.dataset.clinicOption));
      return;
    }
    const opt = e.target.closest('[data-option]');
    if (opt) {
      choose(Number(opt.dataset.option));
      return;
    }
    if (!e.target.closest('.combo')) closeOptions();
    const picking = page === 'practice' && e.target.closest('[data-action]')?.dataset.action === 'pick-practice';
    const picked = picking ? rounds.byId.get($('#practice-case').value) : null;
    const topic = picked?.topic || e.target.closest('[data-topic]')?.dataset.topic;
    if (topic) {
      if (state.practice && !rounds.done(state.practice) && state.practice.actions.length) {
        pendingTopic = topic;
        pendingPick = picked;
        dialog('Start a new practice round?',
          `<p>This replaces your unfinished practice round.</p><div class="modal-actions"><button class="secondary" data-action="close">Keep current round</button><button class="primary" data-action="replace-practice">Start new round</button></div>`
          );
      } else startPractice(topic, picked);
      return;
    }
    const action = e.target.closest('[data-action]')?.dataset.action;
    if (action === 'next-clinic') nextClinic();
    if (action === 'retry-clinic') retryClinic(e.target.closest('[data-case]').dataset.case);
    if (action === 'help') help();
    if (action === 'stats') statistics();
    if (action === 'about') dialog('About these cases',
      `<p>The family and clinic questions are fictional teaching scenarios. Each answer links to the guideline, assessment manual or pediatric service resource used to write it.</p><p>We chose everyday topics that pediatric services cover in their family resources, along with findings where the next step matters. A named local pathway applies to that setting.</p><div class="modal-note">Sources checked in December 2026. Independent review by a pediatric physiotherapist is pending.</div>`
      );
    if (action === 'close') overlay.close();
    if (action === 'skip') {
      if (current.actions.length === 4) dialog('Reveal the answer?',
        `<p>This uses your final attempt. You’ll see the explanation and answer a follow-up to finish the round.</p><div class="modal-actions"><button class="secondary" data-action="close">Keep playing</button><button class="primary" data-action="finish">Reveal answer</button></div>`
        );
      else act(null);
    }
    if (action === 'finish') {
      overlay.close();
      act(null);
    }
    if (action === 'share' && current && rounds.complete(current)) copyResult();
    if (action === 'skip-puzzle' && page === 'play' && syncRound() && !rounds.complete(current)) {
      drawPractice(state.topic, true);
    }
    if (action === 'open-practice' && current && rounds.complete(current)) go('practice');
    if (action === 'next-practice' && page === 'play' && syncRound() && rounds.complete(current)) startPractice(state.topic);
    if (action === 'replace-practice') {
      overlay.close();
      startPractice(pendingTopic, pendingPick);
    }
    if (action === 'resume') go('play');
    if (e.target === overlay) {
      const b = overlay.getBoundingClientRect();
      if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) overlay
        .close();
    }
  });
  window.addEventListener('scroll', positionOptions, { passive: true });
  window.addEventListener('resize', positionOptions);
  window.visualViewport?.addEventListener('scroll', positionOptions, { passive: true });
  window.visualViewport?.addEventListener('resize', positionOptions);
  window.addEventListener('hashchange', () => {
    siteMenu.open = false;
    render();
  });
  window.addEventListener('storage', e => {
    if (e.key === key) {
      state = read();
      render();
      say('Progress updated.');
    }
    if (e.key === clinicKey) {
      clinic = readClinic();
      render();
      say('Clinic questions updated.');
    }
  });

  function rollover() {
    if (rounds.dayKey() !== today) {
      if (overlay.open) overlay.close();
      render();
      say('A new daily round is ready.');
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) rollover();
  });
  setInterval(rollover, 15000);
  render();
})();
