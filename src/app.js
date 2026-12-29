(function app() {
  'use strict';
  const rounds = window.Rounds;
  const $ = sel => document.querySelector(sel);
  const main = $('#main');
  const homeTitle = document.title;
  // Only the hosted page has links to the site's reading pages.
  const homeLinks = $('.home-links')?.innerHTML || '';
  const guideLink = $('.home-guide > a');
  if (guideLink) guideLink.textContent = 'Game guide';
  const overlay = $('#overlay');
  // Keep the guide links in the initial HTML. Other dialogs reuse this container.
  const helpContents = $('#dialog-content').innerHTML;
  const siteMenu = $('#site-menu');
  const destinations = $('#menu-destinations');
  const navigation = $('#menu-navigation');
  const helpButton = $('#site-menu [data-action="help"]');
  let positionNavigation;
  if (window.ResizeObserver) {
    const nav = $('.st-nav');
    const pages = $('.nav-pages');
    positionNavigation = () => {
      const compact = !navigation.hidden || getComputedStyle(nav).getPropertyValue('--compact-nav').trim() === '1';
      const parent = compact ? destinations : nav;
      if (pages.parentElement === parent) return;
      const active = document.activeElement;
      parent.prepend(pages);
      if (pages.contains(active)) (compact && !siteMenu.open ? $('#menu-toggle') : active).focus();
    };
    const observer = new ResizeObserver(positionNavigation);
    observer.observe($('.st-mast-inner'));
    observer.observe($('.st-brand'));
  }
  const key = 'little-rounds-v1';
  const suggestionLimit = 6;
  const browsePageSize = 8;
  const topics = [...new Set(rounds.cases.map(c => c.topic))];
  const browseKey = 'little-rounds-browsing';
  let savedBrowse;
  try {
    savedBrowse = JSON.parse(sessionStorage.getItem(browseKey));
  } catch { /* Browsing still works without session storage. */ }
  function storedFilters(saved) {
    return {
      query: typeof saved?.query === 'string' ? saved.query : '',
      topic: topics.includes(saved?.topic) ? saved.topic : 'All topics',
      open: saved?.open === true
    };
  }
  const practiceFilters = storedFilters(savedBrowse?.practiceFilters);
  practiceFilters.byAnswer = savedBrowse?.practiceFilters?.byAnswer === true;
  const sourceFilters = storedFilters(savedBrowse?.sourceFilters);
  sourceFilters.expanded = Array.isArray(savedBrowse?.sourceFilters?.expanded) ? savedBrowse.sourceFilters.expanded : [];
  sourceFilters.scrollY = Number(savedBrowse?.sourceFilters?.scrollY) || 0;
  let practiceListSize = Math.min(rounds.cases.length, Math.max(browsePageSize, Number(savedBrowse?.practiceListSize) || 0));
  const paths = {
    arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
    bookmark: '<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1Z"/>',
    book: '<path d="M3 4.5c3-1 6-.4 9 1.5 3-1.9 6-2.5 9-1.5v14.3c-3-1-6-.4-9 1.5-3-1.9-6-2.5-9-1.5zM12 6v14"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.7"/><path d="m15.5 15.5 4.8 4.8"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    skip: '<path d="m5 6 6 6-6 6m8-12 6 6-6 6"/>',
    flag: '<path d="M5 21V4c5-3 9 3 15 0v10c-6 3-10-3-15 0"/>',
    flame: '<path d="M11 2c3 1.8 5 5.1 5.1 8.1 1.15-.55 2-1.85 2.25-3.1 1.7 2.1 2.35 4.5 2.15 6.85a8.52 8.52 0 0 1-17 0c-.1-2.28.7-4.55 2.05-6 .4 1.65 1.15 2.75 2.15 3.25C7.4 7 10.8 5.9 11 2Z"/><path d="M9 21c-1.4-2.3-1.25-4.6 2.7-8.2.3 2.75 4.85 4.4 3.3 8.2"/>',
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
  const sentenceBoundaries = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('en', { granularity: 'sentence' }) : null;
  const say = txt => {
    $('#announcer').textContent = txt;
  };

  const countEndpoint = 'https://little-rounds-counts.mgmgmgmgmgmgmgmgmg.chatgpt.site/count';
  const countNames = new Set([
    'daily_start', 'daily_solved', 'daily_revealed', 'daily_correct', 'daily_incorrect', 'daily_copy',
    'practice_start', 'practice_solved', 'practice_revealed', 'practice_correct', 'practice_incorrect', 'practice_copy',
    'clinic_correct', 'clinic_incorrect'
  ]);

  // Count completed actions only. Never queue a request or send player or case data.
  async function countAction(name) {
    if (!countNames.has(name) || !rounds.questionFile || location.origin !== 'https://playlittlerounds.com') return;
    try {
      if (navigator.onLine === false || navigator.globalPrivacyControl) return;
      if ([navigator.doNotTrack, window.doNotTrack, navigator.msDoNotTrack].some(value => value === '1' || value === 'yes')) return;
      await fetch(countEndpoint, {
        method: 'POST', body: name, headers: { 'Content-Type': 'text/plain' },
        credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', keepalive: true
      });
    } catch { /* Counting is optional and must never interrupt play. */ }
  }

  const fresh = () => ({
    daily: {},
    practice: null,
    topic: 'Mixed practice',
    seen: [],
    completedPractice: 0
  });
  let storageAvailable = true;
  const storageWarning = $('#storage-warning');
  function warnAboutStorage() {
    if (storageWarning.textContent) return;
    // A draft can fail while the player is scrolled down to the keyboard.
    const field = $('#answer-field');
    if (field) field.after(storageWarning);
    storageWarning.textContent = 'Progress couldn’t be saved. Keep this tab open.';
    if (field) keepRoundControlsInView(field, storageWarning);
  }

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
      const daily = Object.fromEntries(Object.entries(state.daily).map(([date, round]) => [date, rounds.storedRound(round)]));
      localStorage.setItem(key, JSON.stringify({ ...state, daily, practice: rounds.storedRound(state.practice) }));
    } catch {
      storageAvailable = false;
      warnAboutStorage();
    }
  }
  let today = rounds.dayKey();
  let page, current, puzzle, options = [],
    optionIndex = -1,
    previousPage;
  let practiceNotice = '';
  // Only the tab that just solved this round pauses. Saved games resume at the question.
  let celebratingRound = null;
  let continuedRound = null;

  // Drafts are independent of scored progress. A keystroke must never overwrite another tab’s round.
  const drafts = new Map();
  function draftKey(mode, round) {
    return `little-rounds-draft-${mode === 'daily' ? today : 'practice'}-${round.id}`;
  }
  function readDraft(mode, round) {
    const id = draftKey(mode, round);
    let draft = drafts.get(id);
    try {
      draft = draft ?? JSON.parse(localStorage.getItem(id));
    } catch { /* Storage can be unavailable in private browsing. */ }
    return draft?.step === round.actions.length && typeof draft.value === 'string' ? draft.value : '';
  }
  function writeDraft(mode, round, value) {
    if (!round) return;
    const id = draftKey(mode, round);
    const draft = { step: round.actions.length, value: value.slice(0, 140) };
    if (value) drafts.set(id, draft);
    else drafts.delete(id);
    try {
      if (value) localStorage.setItem(id, JSON.stringify(draft));
      else localStorage.removeItem(id);
    } catch {
      warnAboutStorage();
    }
  }

  function route() {
    const requested = location.hash.slice(1);
    return ['daily', 'practice', 'play', 'questions', 'sources'].includes(requested) || Object.hasOwn(views.titles, requested) ? requested : 'home';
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

  function finalQuestion(question) {
    if (!question.trimEnd().endsWith('?')) return null;
    const last = sentenceBoundaries && Array.from(sentenceBoundaries.segment(question)).at(-1);
    if (last) return last;
    // Older browsers without Intl.Segmenter can still split after a closing quotation mark.
    const segment = question.match(/[.!?]["'”’]?\s+([^.!?]+\?\s*)$/)?.[1] || question;
    return { index: question.length - segment.length, segment };
  }

  function splitQuestion(question) {
    // Keep the entire story together. A one-sentence decision needs no separate context.
    const last = finalQuestion(question);
    if (!last?.index) return { context: '', ask: question };
    return { context: question.slice(0, last.index).trimEnd(), ask: last.segment.trim() };
  }

  function caseText(question) {
    const { context, ask } = splitQuestion(question);
    if (!context) return esc(ask);
    return `<span class="case-context">${esc(context)}</span> <span class="case-ask">${esc(ask)}</span>`;
  }

  function roundOutcome(round) {
    if (rounds.won(round)) return `Solved in ${round.actions.length} of 5`;
    return round.actions.at(-1) === null ? 'Answer revealed · 5 of 5 attempts used' : 'Unsolved · 5 of 5 attempts used';
  }

  function homeResult(round, item) {
    const solved = rounds.won(round);
    const identification = solved ? `Identified in ${round.actions.length} of 5 attempts` : roundOutcome(round);
    // Earlier saves can predate the follow-up. Never infer a verdict from Clinic Q&A.
    const correct = round.followupAnswer === item.followup.correct;
    const followup = Number.isInteger(round.followupAnswer) ? `<p class="${correct ? 'correct' : 'incorrect'}">
      ${icon(correct ? 'check' : 'x', 16)}${correct ? 'Follow-up correct' : 'Follow-up incorrect'}</p>` : '';
    return `<div class="cover-result">
      <p class="${solved ? 'correct' : 'unsolved'}">${icon(solved ? 'check' : 'flag', 16)}<strong>${identification}</strong></p>
      ${followup}
    </div>`;
  }

  function home() {
    const { streak } = rounds.stats(state.daily, today);
    const daily = state.daily[today] || { id: rounds.dailyCase(today).id, actions: [] };
    const item = rounds.byId.get(daily.id);
    const cover = rounds.covers?.[daily.id];
    const date = new Date(today + 'T12:00:00').toLocaleDateString('en-US', {
      weekday: 'long', month: 'long', day: 'numeric'
    });
    const complete = rounds.complete(daily);
    let action = 'Start round';
    let progress = '';
    if (complete) {
      action = 'View result';
      progress = 'New round at midnight, your time.';
    } else if (rounds.done(daily)) {
      action = 'Resume round';
      progress = roundOutcome(daily);
    } else if (daily.actions.length || readDraft('daily', daily).trim()) {
      action = 'Resume round';
      progress = `Clue ${rounds.revealed(daily)} of 5`;
    }

    return `<section class="focus-cover" aria-labelledby="st-home-title">
        <div class="focus-content">
          ${cover?.src ? `<img class="player" width="800" height="800" fetchpriority="high" alt="" src="${esc(cover.src)}">` : ''}
          <div class="intro">
            <div class="edition">
              Daily round #${rounds.dailyNumber(today)} <span aria-hidden="true">·</span>
              <time datetime="${today}">${esc(date)}</time>
              ${streak ? `<span class="streak">${icon('flame')}${streak}-day streak</span>` : ''}
            </div>
            <h1 id="st-home-title">${esc(cover?.title || 'Daily round')}</h1>
            ${complete ? homeResult(daily, item) : ''}
            ${progress ? `<p class="st-how">${progress}</p>` : ''}
            <div class="cover-actions">
              <a class="st-launch" href="#daily">${action}${icon('arrow', 21)}</a>
              <button type="button" class="rules-link" data-action="help" aria-haspopup="dialog">How to play</button>
            </div>
          </div>
        </div>
      </section>
      <footer class="focus-foot">
        <span>A daily pediatric physiotherapy puzzle</span>
        ${homeLinks ? `<div>${homeLinks}</div>` : ''}
      </footer>`;
  }

  function editionName() {
    if (page === 'daily') return `Daily round #${rounds.dailyNumber(today)}`;
    return state.topic === 'Mixed practice' ? state.topic : `Practice · ${state.topic}`;
  }

  function roundSteps() {
    if (!rounds.done(current)) {
      return `<ol class="round-steps" role="list" aria-label="Round steps">
        <li aria-current="step"><span aria-hidden="true">1</span>Identify</li>
        <li id="followup-step"><span aria-hidden="true">2</span>Follow-up</li>
      </ol>`;
    }
    const solved = rounds.won(current);
    const revealed = current.actions.at(-1) === null;
    const first = solved ? 'Identified' : revealed ? '<span class="reveal-prefix">Answer </span>revealed' : 'Unsolved';
    const score = solved ? ` in ${current.actions.length} of 5` : ' · 5 of 5 attempts used';
    const answered = Number.isInteger(current.followupAnswer);
    const correct = current.followupAnswer === puzzle.followup.correct;
    const followupState = answered ? `class="${correct ? 'solved' : 'incorrect'}" aria-describedby="result-heading"` :
      current === celebratingRound ? 'class="upcoming"' : 'aria-current="step"';
    return `<ol class="round-steps" role="list" aria-label="Round steps">
      <li id="identification" class="result-kicker ${solved ? 'solved' : 'revealed'}">
        <span aria-hidden="true">${icon(solved ? 'check' : 'flag', 16)}</span>
        <span>${first}<span class="score-detail">${score}</span></span>
      </li>
      <li id="followup-step" ${followupState}>
        <span aria-hidden="true">${answered ? icon(correct ? 'check' : 'x', 16) : '2'}</span>Follow-up
      </li>
    </ol>`;
  }

  function updateMasthead() {
    const inRound = page === 'play' || page === 'daily';
    const guessing = inRound && !rounds.done(current);
    if (inRound) document.body.dataset.stage = guessing ? 'guess' : 'decision';
    else delete document.body.dataset.stage;
    $('.brand-context').textContent = inRound ? editionName() : 'Pediatric physiotherapy';
    const progress = $('#round-progress');
    const actions = $('#round-menu');
    const bookmark = $('#round-bookmark');
    actions.hidden = bookmark.hidden = navigation.hidden = !inRound;
    // Daily uses the answer itself for visible progress. Keep the identification description for assistive tech.
    progress.hidden = page !== 'play';
    destinations.hidden = inRound;
    $('#menu-guide').innerHTML = page === 'home' && guideLink ? guideLink.outerHTML : '';
    navigation.textContent = guessing ? 'Navigation' : 'Navigation and help';
    navigation.setAttribute('aria-expanded', 'false');
    // Keep the rules one tap inside the menu while the player is guessing.
    const helpAnchor = guessing ? actions : $('#site-menu [data-action="stats"]');
    if (helpButton.parentElement !== helpAnchor.parentElement) helpAnchor.before(helpButton);
    positionNavigation?.();
    progress.innerHTML = inRound ? roundSteps() : '';
    bookmark.innerHTML = inRound ? views.bookmark('cases', puzzle.id) : '';
    const skip = page === 'play' && !rounds.complete(current) ? skipPuzzleButton : '';
    // Case notes contain the answer and must not enter the DOM until identification ends.
    actions.innerHTML = inRound && !guessing ? `
      <button type="button" data-action="case-notes" aria-haspopup="dialog">${icon('book', 20)}Case notes and source${puzzle.sources.length > 1 ? 's' : ''}${icon('arrow', 16)}</button>
      ${skip}
      ${reviewNote}` : skip;
  }

  function attemptStatus(guess) {
    if (guess === undefined) return '';
    if (guess === null) return '<small class="attempt-status">Skipped</small>';
    const answer = esc(rounds.byId.get(guess).answer);
    if (guess === puzzle.id) return `<small class="attempt-status">${answer} · Correct</small>`;
    return `<small class="attempt-status guess-feedback"><strong>${answer}</strong> was incorrect.</small>`;
  }

  function attemptMarks() {
    const marks = puzzle.clues.map((_, index) => {
      if (index > current.actions.length) return '<span></span>';
      if (index === current.actions.length) return '<span class="current"></span>';
      return current.actions[index] === null
        ? `<span class="skipped">${icon('skip', 14)}</span>`
        : `<span class="missed">${icon('x', 14)}</span>`;
    });
    return `<span class="attempt-marks" aria-hidden="true">${marks.join('')}</span>`;
  }

  function clueBoard(count) {
    const rows = puzzle.clues.slice(0, count).map((clue, index) => {
      const focusTarget = index === count - 1 ? ' id="current-clue" tabindex="-1"' : '';
      return `<li><p class="clue-text"${focusTarget}>${esc(clue.text)}</p></li>`;
    });
    return `<ol class="clue-list" role="list" aria-label="Revealed clues">${rows.join('')}</ol>`;
  }

  function wrongGuesses() {
    const guesses = current.actions.filter(id => id !== null);
    if (!guesses.length) return '';
    const items = guesses.map(id =>
      `<li>${icon('x', 14)}<span>${esc(rounds.byId.get(id).answer)}</span></li>`
    );
    return `<ul class="tries" role="list" aria-label="Incorrect guesses">${items.join('')}</ul>`;
  }

  function roundRecap() {
    const rows = puzzle.clues.map((clue, index) =>
      `<li><strong>${esc(clue.label)}</strong><p>${esc(clue.text)}</p>${attemptStatus(current.actions[index])}</li>`
    ).join('');
    return `<details class="recap round-recap"><summary>Clues and guesses</summary>
      <ol class="clue-recap">${rows}</ol>${compareGuesses()}</details>`;
  }

  const skipPuzzleButton = `<button type="button" data-action="skip-puzzle">Skip this puzzle${icon('skip', 20)}</button>`;

  function attemptsLeft() {
    const remaining = puzzle.clues.length - current.actions.length;
    return remaining === 1 ? '1 attempt left.' : `${remaining} attempts left.`;
  }

  function answerPanel(question) {
    const count = rounds.revealed(current);
    const cost = `${attemptsLeft()} A clue uses 1.`;
    const next = count < puzzle.clues.length ? `
      <button type="button" class="text-btn" data-action="skip" aria-describedby="skip-cost"${question ? '' : ` title="${cost}"`}>Next clue</button>
      <span id="skip-cost" hidden>${cost}</span>` : '';
    const label = question
      ? `<h1 id="case-title" tabindex="-1"><label for="answer-field">${esc(question)}</label></h1>`
      : `<div class="label-line">
          <label for="answer-field">${guessPrompts.get(puzzle.category) || 'Name the clinical term'}</label>
          ${attemptMarks()}
        </div>`;
    const controls = question
      ? `<div class="skip-line">
          <span class="marks" role="img" aria-label="${attemptsLeft()}">${attemptMarks()}</span>
          ${next || '<span class="last-note">Last guess</span>'}
        </div>${wrongGuesses()}`
      : `<div class="skip-line">${wrongGuesses()}${next}</div>`;
    return `${clueBoard(count)}
      <section class="answer-panel" aria-label="Make a guess">
        <form id="guess-form" autocomplete="off">
          ${label}
          <span id="answer-format" hidden>You can use an abbreviation. ${attemptsLeft()}</span>
          <div class="answer-line"><div class="combo"><input id="answer-field" name="answer-field" type="text" role="combobox" aria-autocomplete="list" aria-controls="answer-list" aria-expanded="false" aria-describedby="answer-format" enterkeyhint="go" spellcheck="false" maxlength="140" value="${esc(readDraft(page, current))}">
            <div id="form-error" class="form-error" role="status"></div>
            <p id="answer-hint" class="answer-hint" role="status"></p>
            <ul id="answer-list" role="listbox" aria-label="Matching answers" hidden></ul></div>
            <button class="primary" type="submit">Guess</button></div>
        </form>
        ${controls}
      </section>`;
  }

  const reviewNote = `<p class="review-note">Independent clinical review pending.
    <a href="https://github.com/MGaulia/little-rounds/issues/new?template=clinical-correction.md" target="_blank" rel="noopener noreferrer">Suggest a correction<span class="sr"> on GitHub (opens in a new tab)</span></a> without patient details.</p>`;

  function sourceLinks(sources, compact = false) {
    return `<ul class="source-links">${sources.map(s => {
      // Keep the full section locator accessible in compact session summaries.
      const title = compact && !s.title.includes(' et al. ') ? s.title.split(/ [·•] /)[0] : s.title;
      const locator = title === s.title ? '' : `<span class="sr">${esc(s.title.slice(title.length))}</span>`;
      const label = `<strong>${esc(s.org)}</strong><span>${esc(title)}${locator}</span>`;
      return `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer"><span>${icon('book',17)}</span><div>${label}</div><span class="sr"> (opens in a new tab)</span></a></li>`;
    }).join('')}</ul>`;
  }

  // Question practice and word puzzles keep independent progress on this device.
  const clinicKey = 'little-rounds-questions-v1';
  const clinicIds = new Set([...rounds.byId.keys(), ...rounds.questionIds]);
  let clinicListSize = Math.min(clinicIds.size, Math.max(browsePageSize, Number(savedBrowse?.clinicListSize) || 0));
  let clinicSearch = typeof savedBrowse?.clinicSearch === 'string' ? savedBrowse.clinicSearch : '';
  let unansweredOnly = savedBrowse?.unansweredOnly === true;
  let clinicLoad = rounds.questionFile ? 'idle' : 'ready';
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
  // Include cases by the decision they teach. Orthopedics also covers hands and the spine.
  const gaitIds = [
    'idiopathic-toe-walking', 'clubfoot', 'patellofemoral-pain', 'internal-tibial-torsion',
    'perthes-disease', 'scfe', 'increased-femoral-anteversion', 'sever-disease', 'metatarsus-adductus',
    'osgood-schlatter-disease', 'physiologic-genu-varum', 'developmental-dysplasia-hip',
    'physiologic-genu-valgum', 'flexible-flatfoot', 'acl-tear', 'adolescent-hallux-valgus',
    'ankle-foot-orthosis', 'axillary-crutches', 'beighton-score', 'blount-disease',
    'congenital-curly-toe', 'congenital-patellar-dislocation', 'congenital-vertical-talus',
    'continuous-passive-motion', 'fibrous-dysplasia', 'fibular-hemimelia', 'high-ankle-sprain',
    'jones-fracture', 'koos-child', 'lateral-ankle-sprain', 'lateral-patellar-dislocation',
    'limb-sparing-surgery', 'lisfranc-injury', 'meniscal-tear', 'multiple-epiphyseal-dysplasia',
    'osteochondritis-dissecans-knee', 'osteoid-osteoma', 'oxford-ankle-foot-child', 'pavlik-harness',
    'pelvic-apophysitis', 'posteromedial-tibial-bowing', 'prosthetic-socket',
    'proximal-femoral-focal-deficiency', 'standing-block-test', 'symptomatic-accessory-navicular',
    'tarsal-coalition', 'tibial-spine-avulsion', 'toddler-fracture', 'trendelenburg-sign',
    'weight-bearing-lunge-test', 'hip-surveillance', 'fms', 'cruising', 'gait-trainer',
    'posterior-walker', 'six-minute-walk-test', 'step-over-step-stair-climbing', 'timed-up-and-go'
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
    return {
      set: Object.hasOwn(questionSets, raw?.set) ? raw.set : 'everyday',
      id: clinicIds.has(raw?.id) ? raw.id : null,
      answers: rounds.readAnswers(raw?.answers)
    };
  }
  const study = window.createStudy(rounds, warnAboutStorage);
  const views = window.createStudyViews({ study, rounds, esc, icon, questionSets, questionPool: studyPool, choicesPanel, sourceLinks, finalQuestion });
  const needsQuestions = name => ['questions', 'review', 'bookmarks', 'sessions', 'session'].includes(name);
  let clinic = readClinic();
  let clinicStored = true;

  function saveClinic(id, choice) {
    if (clinicStored) clinic.answers = readClinic().answers;
    if (id && choice === undefined) delete clinic.answers[id];
    else if (id && clinic.answers[id] === undefined) clinic.answers[id] = choice;
    try {
      localStorage.setItem(clinicKey, JSON.stringify({ ...clinic, answers: rounds.storedAnswers(clinic.answers) }));
    } catch {
      clinicStored = false;
      warnAboutStorage();
    }
  }

  async function loadClinicQuestions() {
    if (clinicLoad === 'ready' || clinicLoad === 'loading') return;
    const retry = clinicLoad === 'error';
    clinicLoad = 'loading';
    if (retry) {
      render();
      $('#clinic-load')?.focus();
    }
    let response;
    try {
      response = await fetch(rounds.questionFile);
      if (!response.ok) throw new Error('Question catalog could not be loaded');
      const questions = await response.json();
      if (!Array.isArray(questions) || questions.length !== rounds.questionIds.length) throw new Error('Unexpected question catalog');
      for (const item of questions) rounds.learning[item.id] = item.learning;
      rounds.questions = questions;
      clinicLoad = 'ready';
    } catch {
      // A release can retire the hashed file named in an older tab's HTML.
      clinicLoad = [404, 410].includes(response?.status) ? 'stale' : 'error';
    }
    if (needsQuestions(page)) {
      const restoreFocus = document.activeElement?.id === 'clinic-load';
      render();
      if (restoreFocus) ($('#clinic-prompt') || $('#clinic-load') || main).focus();
    }
  }

  function protectedDaily() {
    const daily = state.daily[today];
    return daily && rounds.done(daily) ? null : daily?.id || rounds.dailyCase(today).id;
  }

  function practiceIdToProtect() {
    return state.practice && !rounds.done(state.practice) ? state.practice.id : null;
  }

  function studyPool(set) {
    const pending = practiceIdToProtect();
    return questionPool(set).filter(item => item.id !== pending);
  }

  function questionPool(set = clinic.set) {
    const hidden = protectedDaily();
    const curated = {
      everyday: everydayIds,
      referrals: referralIds,
      gait: gaitIds
    } [set];
    const cases = curated ? curated.map(id => rounds.byId.get(id)) : rounds.cases.filter(item => {
      if (set === 'assessment') return rounds.assessmentIds.has(item.id);
      if (set === 'development') return item.topic === 'Motor development' || item.id ===
        'congenital-muscular-torticollis';
      return true;
    });
    const standalone = rounds.questions.filter(item => set === 'all' || item.sets.includes(set));
    return cases.filter(item => item.id !== hidden).concat(standalone);
  }

  function activeQuestion() {
    const deck = questionPool();
    return deck.find(item => item.id === clinic.id) || deck.find(item => clinic.answers[item.id] ===
      undefined) || deck[0];
  }

  function decisionContent(item, picked, inRound = false) {
    const q = item.followup;
    const reasons = rounds.learning[item.id]?.reasons || [];
    const answered = Number.isInteger(picked);
    const choices = q.options.map((option, index) => {
      const correct = answered && index === q.correct;
      const selected = answered && index === picked;
      const status = correct ? (selected ? 'Your answer · Correct' : 'Correct answer') : (selected ? 'Your answer · Incorrect' : '');
      const why = answered && reasons[index] ? `<span class="choice-why">${esc(reasons[index])}</span>` : '';
      const stateClass = correct ? ' correct' : selected ? ' incorrect' : '';
      return `<button type="button" data-clinic-option="${index}" data-case="${esc(item.id)}" class="clinic-choice${stateClass}" ${answered ? 'disabled' : ''}>
        <span class="choice-letter" aria-hidden="true">${String.fromCharCode(65 + index)}</span>
        <span class="choice-body">${esc(option)}${status ? `<strong>${status}</strong>` : ''}${why}</span></button>`;
    }).join('');
    const question = inRound && q.casePrompt ? q.casePrompt : q.prompt;
    const promptId = inRound && answered ? 'review-prompt' : 'clinic-prompt';
    const review = `<div class="clinic-choices" role="group" aria-labelledby="${promptId}">${choices}</div>`;
    if (inRound && !answered && page === 'daily') {
      const { context, ask } = splitQuestion(question);
      const lead = context ? `<div class="lead"><p id="decision-context">${esc(context)}</p></div>` : '';
      const prompt = `${lead}<h2 id="${promptId}" tabindex="-1"${context ? ' aria-describedby="decision-context"' : ''}>${esc(ask)}</h2>`;
      return { prompt, review, answered };
    }
    const longPrompt = inRound && question.length > 125 ? ' class="long-prompt"' : '';
    const prompt = `<h2 id="${promptId}"${longPrompt} tabindex="-1">${inRound ? esc(question) : caseText(question)}</h2>`;
    return { prompt, review, answered };
  }

  function related(item, puzzleMode) {
    const exclude = [protectedDaily(), practiceIdToProtect()];
    return views.related(item, puzzleMode, clinic.answers, exclude, study.missedCases(state));
  }

  function choicesPanel(item, session = null) {
    const picked = session ? session.picks[session.index] : clinic.answers[item.id];
    const { prompt, review, answered } = decisionContent(item, picked);
    const q = item.followup;
    const reason = rounds.learning[item.id]?.reasons?.[picked];
    const missed = answered && picked !== q.correct;
    const feedback = answered ? `<div class="clinic-feedback" tabindex="-1" id="clinic-feedback">
      ${missed ? `<p class="chosen-answer"><strong>Your answer · Incorrect</strong> ${esc(q.options[picked])}${reason ? `<span class="choice-why">${esc(reason)}</span>` : ''}</p>` : ''}
      <div class="correct-answer">
        <p class="decision-status">${missed ? 'Correct answer' : 'Your answer · Correct'}</p>
        <p class="takeaway">${esc(q.options[q.correct])}</p>
        <p class="decision-reason">${esc(q.rationale)}</p>
        ${sourceLinks([item.sources[q.source]])}
      </div>
      ${reviewNote}
    </div>` : '';
    const retry = !session && answered ? `<button type="button" class="text-btn" data-action="retry-clinic" data-case="${esc(item.id)}">Try again</button>` : '';
    const next = session && answered ? `<button type="button" class="primary" data-action="advance-session">${session.index === session.ids.length - 1 ? 'See summary' : 'Next question'}</button>` : '';
    const advance = session ? next : `<button type="button" class="${answered ? 'primary' : 'text-btn'}" data-action="next-clinic">${answered ? 'Next question' : 'Skip this question'}</button>`;
    return `<section class="clinic-card panel" aria-labelledby="clinic-prompt">
      ${prompt}
      ${answered ? `${feedback}<details class="recap answer-review"><summary>Review answer choices</summary>${review}</details>` : review}
      <div class="clinic-bottom">${advance}${retry}${views.bookmark('questions', item.id)}</div>
      ${answered && !session ? related(item, false) : ''}
    </section>`;
  }

  function catalogLoading() {
    let message = 'Loading clinic questions…';
    let recovery = '';
    if (clinicLoad === 'stale') {
      message = 'This tab can’t load the latest questions.';
      // Leave in-memory drafts and progress intact if saving failed.
      recovery = storageWarning.textContent
        ? `<div class="clinic-bottom"><a class="secondary" href="#${page}" target="_blank" rel="noopener" aria-describedby="clinic-load-status">Open in a new tab</a></div>`
        : '<button type="button" class="secondary" data-action="reload-page" aria-describedby="clinic-load-status">Reload page</button>';
    } else if (clinicLoad === 'error') {
      message = 'Clinic questions couldn’t load. Check your connection and try again.';
      recovery = '<button type="button" class="secondary" data-action="reload-clinic" aria-describedby="clinic-load-status">Try again</button>';
    }
    return `<header class="page-heading"><h1>${views.titles[page] || 'Clinic Q&amp;A'}</h1></header>
        <section id="clinic-load" class="empty-state" tabindex="-1" aria-label="Question catalog">
          <p id="clinic-load-status" role="status">${message}</p>
          ${recovery}
        </section>`;
  }

  function questionsHome() {
    const deck = questionPool();
    const item = activeQuestion();
    const answered = deck.filter(c => Number.isInteger(clinic.answers[c.id])).length;
    const sets = Object.entries(questionSets).map(([id, name]) =>
      `<option value="${esc(id)}" ${clinic.set === id ? 'selected' : ''}>${esc(name)}</option>`).join('');
    return `<header class="page-heading"><h1>Clinic Q&amp;A</h1>
      <p>Choose an answer to see the reasoning and the source.</p></header>
      <details class="picker clinic-navigation"><summary><span>${esc(questionSets[clinic.set])}<small id="clinic-progress">${answered} of ${deck.length} answered</small></span><span class="browse-label">Browse questions</span></summary>
        <div class="picker-fields">
          <label for="clinic-set">Question set<select id="clinic-set" name="clinic-set">${sets}</select></label>
          <p class="source-count">Set totals include case follow-ups.</p>
          <nav class="study-links" aria-label="Practice questions"><a href="#sessions">Question sessions</a>
            <a href="#review">Review mistakes</a><a href="#bookmarks">Bookmarks</a></nav>
          <label for="clinic-search">Search questions<input id="clinic-search" name="clinic-search" type="search" value="${esc(clinicSearch)}"></label>
          <label class="check-filter"><input type="checkbox" id="clinic-unanswered" ${unansweredOnly ? 'checked' : ''}> Unanswered only</label>
          <div class="source-summary">
            <p id="clinic-count" class="source-count" role="status"></p>
            <button type="button" class="text-btn" data-action="reset-clinic" hidden>Clear filters</button>
          </div>
          <div id="clinic-results"></div>
        </div></details>
      <div class="source-summary" id="clinic-filter-summary" hidden>
        <p class="source-count" id="clinic-filter-status"></p>
        <button type="button" class="text-btn" data-action="reset-clinic">Clear filters</button>
      </div>
      ${choicesPanel(item)}`;
  }

  function matchingQuestions() {
    const query = rounds.normalized(clinicSearch);
    return questionPool().filter(c =>
      (!unansweredOnly || clinic.answers[c.id] === undefined) &&
      [c.followup.prompt, c.answer, c.topic].some(value => rounds.normalized(value || '').includes(query)));
  }

  function resultCount(shown, total, noun) {
    if (!total) return `No matching ${noun}s`;
    return `${shown < total ? 'Showing ' + shown + ' of ' : ''}${total} ${noun}${total === 1 ? '' : 's'}`;
  }

  function showClinicQuestions(restoreSelection = false) {
    const item = activeQuestion();
    const matches = matchingQuestions();
    const selected = matches.findIndex(c => c.id === item.id);
    if (restoreSelection && selected >= clinicListSize) {
      clinicListSize = Math.ceil((selected + 1) / browsePageSize) * browsePageSize;
    }
    const shown = matches.slice(0, clinicListSize);
    const rawQuery = clinicSearch.trim();
    const filtered = Boolean(rawQuery || unansweredOnly);
    const count = !matches.length && !rawQuery && unansweredOnly ? 'You’ve answered every question in this set.'
      : resultCount(shown.length, matches.length, 'question');
    $('#clinic-count').textContent = count;
    $('.clinic-navigation [data-action="reset-clinic"]').hidden = !filtered;
    $('#clinic-filter-summary').hidden = !filtered;
    $('#clinic-filter-status').textContent = [
      unansweredOnly && 'Unanswered only', rawQuery && `“${rawQuery}”`,
      matches.length === 1 ? '1 match' : `${matches.length || 'No'} matches`,
      selected < 0 && 'Current question outside results'
    ].filter(Boolean).join(' · ');
    const advance = $('[data-action="next-clinic"]');
    if (advance) {
      const answered = Number.isInteger(clinic.answers[item.id]);
      if (!matches.length || (matches.length === 1 && selected === 0)) advance.textContent = 'Browse other questions';
      else if (selected < 0) advance.textContent = 'Show a matching question';
      else advance.textContent = answered ? 'Next question' : 'Skip this question';
    }
    $('#clinic-results').innerHTML = shown.length ? `<ul class="browse-results" role="list">${shown.map((c, index) =>
      `<li><button type="button" id="clinic-option-${index}" data-action="jump-clinic" data-case="${esc(c.id)}"${c.id === item.id ? ' aria-current="true"' : ''}>
        ${esc(c.followup.prompt)}<small>${clinic.answers[c.id] === undefined ? 'Unanswered' : 'Answered'}</small></button>
        ${index === selected && index >= browsePageSize ? '<button type="button" class="text-btn" data-action="clinic-filters">Back to filters</button>' : ''}</li>`).join('')}</ul>
      ${shown.length < matches.length ? '<button type="button" class="text-btn" data-action="more-clinic">Show more questions</button>' : ''}` : '';
  }

  function drawQuestion(focusTarget) {
    render();
    const target = focusTarget && $(focusTarget);
    if (target) {
      target.focus({ preventScroll: true });
      if (page === 'questions' || page === 'session') {
        target.scrollIntoView({ block: 'start' });
      } else {
        target.dataset.arrival = 'true';
        // Keep the verdict first even if a long choice pushes the explanation below the fold.
        window.scrollTo(0, 0);
        keepRoundControlsInView($('#round-progress'), $('.takeaway'), [target]);
      }
    }
  }

  function selectClinicSet(value) {
    if (!Object.hasOwn(questionSets, value)) return;
    clinic.set = value;
    clinic.id = null;
    clinic.id = activeQuestion().id;
    saveClinic();
    clinicListSize = browsePageSize;
    render();
    $('.clinic-navigation').open = true;
    $('#clinic-set').focus();
  }

  function jumpClinic(id) {
    if (!questionPool().some(c => c.id === id)) return;
    clinic.id = id;
    saveClinic();
    drawQuestion('#clinic-prompt');
  }

  function nextClinic() {
    const deck = matchingQuestions();
    const i = deck.findIndex(c => c.id === activeQuestion().id);
    const rest = i < 0 ? deck : [...deck.slice(i + 1), ...deck.slice(0, i)];
    const next = rest.find(c => clinic.answers[c.id] === undefined) || rest[0];
    if (next) jumpClinic(next.id);
    else {
      $('.clinic-navigation').open = true;
      $('#clinic-search').focus();
      say('No other matching questions. Change the search or set to continue.');
    }
  }

  function shownClinicItem() {
    if (page === 'questions') return activeQuestion();
    return (page === 'daily' || page === 'play') && current !== celebratingRound && rounds.done(current) ? puzzle : null;
  }

  function recordClinic(id, pick) {
    if (page === 'session') {
      if (id === protectedDaily() || !study.answer(id, pick)) return sessionChanged();
      saveClinic(id, pick);
      const item = rounds.byId.get(id) || rounds.questions.find(question => question.id === id);
      if (item) countAction(pick === item.followup.correct ? 'clinic_correct' : 'clinic_incorrect');
      drawQuestion('#clinic-feedback');
      return;
    }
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
    study.record(item, pick);
    saveClinic(id, pick);
    const mode = page === 'questions' ? 'clinic' : page === 'daily' ? 'daily' : 'practice';
    countAction(mode + (pick === item.followup.correct ? '_correct' : '_incorrect'));
    drawQuestion(page === 'questions' ? '#clinic-feedback' : '#result-heading');
  }

  function retryClinic(id) {
    if (page !== 'questions' || shownClinicItem()?.id !== id) return;
    // Opening a retry must not silently clear a question from Review mistakes.
    if (study.data.latest[id] === undefined && Number.isInteger(clinic.answers[id])) {
      study.record(shownClinicItem(), clinic.answers[id]);
    }
    saveClinic(id);
    drawQuestion('#clinic-prompt');
  }

  function compareGuesses() {
    const missed = current.actions.filter(id => id && id !== puzzle.id);
    if (!missed.length) return '';
    return `<section class="comparisons"><h3>Compare your guesses</h3>${missed.map(id => {
      const item = rounds.byId.get(id);
      const keyClue = puzzle.clues[rounds.learning[puzzle.id]?.clue - 1];
      const contrast = item.clues[rounds.learning[item.id]?.clue - 1];
      return `<details class="source-row"><summary><strong>${esc(item.answer)}</strong>${icon('down',15)}</summary>
        ${keyClue && contrast ? `<p><strong>This case · ${esc(puzzle.answer)}</strong> ${esc(keyClue.text)}</p>
          <p><strong>Your guess · ${esc(item.answer)}</strong> ${esc(contrast.text)}</p>` : ''}
        <p>${esc(item.explanation)}</p>${sourceLinks(item.sources)}</details>`;
    }).join('')}</section>`;
  }

  function caseNotes() {
    const q = puzzle.followup;
    const picked = current.followupAnswer;
    const { prompt, review, answered } = decisionContent(puzzle, picked, true);
    const others = puzzle.sources.filter((_, index) => index !== q.source);
    const choice = answered ? `<h3>${page === 'daily' ? 'Your follow-up choice' : 'Your choice'}</h3>
      <p>${String.fromCharCode(65 + picked)}. ${esc(q.options[picked])}</p>
      <details class="recap answer-review"><summary>Review answer choices</summary>
        ${prompt}${review}<p class="explanation">${esc(q.rationale)}</p>
      </details>` : '';
    dialog('Case notes', `<div class="case-notes">
      <h3>${esc(puzzle.answer)}</h3>
      ${page === 'daily' ? `<p>${roundOutcome(current)}</p>` : ''}
      <p>${esc(puzzle.question)}</p>
      ${sourceLinks([puzzle.sources[q.source]])}
      ${choice}
      <details class="recap"><summary>About this answer</summary><p class="explanation">${esc(puzzle.explanation)}</p></details>
      ${roundRecap()}
      ${others.length ? `<details class="recap"><summary>Other sources</summary>${sourceLinks(others)}</details>` : ''}
      ${rounds.complete(current) ? related(puzzle, true) : ''}
    </div>`);
  }

  function correctGuess() {
    return `<div class="correct-guess">
      <div class="round-fireworks" aria-hidden="true">${$('#fireworks-art').innerHTML}</div>
      <h1 tabindex="-1" id="result-heading" aria-describedby="identified-answer identification">Correct!</h1>
      <p id="identified-answer">${esc(puzzle.answer)}</p>
      ${page === 'daily' ? `<p class="scoreline">${roundOutcome(current)}</p>` : ''}
      <button type="button" class="primary" data-action="continue-followup">Continue to follow-up ${icon('arrow', 20)}</button>
    </div>`;
  }

  function roundFeedback(picked) {
    const q = puzzle.followup;
    const correct = picked === q.correct;
    const reason = rounds.learning[puzzle.id]?.reasons?.[picked] || q.rationale;
    const label = /\bfirst\?$/i.test(q.casePrompt || q.prompt) ? 'Best first step' : 'Best answer';
    const answer = q.options[q.correct];
    const verdict = correct ? 'class="followup-verdict"' : 'class="followup-verdict missed" aria-describedby="picked-answer"';
    return `<h1 tabindex="-1" id="result-heading" ${verdict}>
      <span aria-hidden="true">${icon(correct ? 'check' : 'x', 32)}</span>${correct ? 'Follow-up correct!' : 'Follow-up incorrect'}
    </h1>
    ${correct ? '' : `<p id="picked-answer"><strong>You chose ${String.fromCharCode(65 + picked)}</strong> · ${esc(q.options[picked])}</p>`}
    <div class="clinic-feedback ${correct ? 'correct-answer' : 'correction'}" id="clinic-feedback">
      ${correct ? '' : `<p class="decision-status">${label}</p>`}
      <h2 class="takeaway">${esc(answer)}${/[.!?]$/.test(answer) ? '' : '.'}</h2>
      <p class="decision-reason">${esc(reason)}</p>
    </div>`;
  }

  function followup(practice) {
    const complete = rounds.complete(current);
    // Legacy saves can be complete without a follow-up. Never infer a pick from Clinic Q&A.
    const picked = current.followupAnswer;
    const answered = Number.isInteger(picked);
    const lastMiss = !complete && !rounds.won(current) && rounds.byId.get(current.actions.at(-1));
    const question = answered ? null : decisionContent(puzzle, picked, true);
    // The player just saw the answer on Continue. Restore it when they return to the case later.
    const compact = !practice && !complete && current === continuedRound;
    return `<div class="${complete ? 'round-complete' : 'round-pending'}">
      ${!practice && !complete && !rounds.won(current) ? '<p class="scoreline">Out of attempts. The answer was</p>' : ''}
      ${answered ? '' : `<h1 tabindex="-1" id="result-heading"${compact ? ' class="sr"' : ''} aria-describedby="identification${lastMiss ? ' final-miss' : ''}">${esc(puzzle.answer)}</h1>`}
      ${lastMiss ? `<p class="last-guess" id="final-miss">Your last guess, ${esc(lastMiss.answer)}, was incorrect.</p>` : ''}
      <section class="clinic-card embedded" aria-label="Follow-up on this case">
        ${answered ? roundFeedback(picked) : question.prompt + question.review}
      </section>
      ${complete ? `<div class="result-actions">
        <button class="primary" data-action="${practice ? 'next-practice' : 'open-practice'}">${practice ? 'Next puzzle' : 'Play a practice round'}${icon('arrow', 20)}</button>
        <button class="text-btn" data-action="share">${icon('copy', 18)} Copy result</button>
      </div>
      <div id="share-state" role="status"></div>` : ''}
    </div>`;
  }

  function game() {
    const practice = page === 'play';
    current = practice ? state.practice : state.daily[today] ||= {
      id: rounds.dailyCase(today).id,
      actions: []
    };
    puzzle = rounds.byId.get(current.id);
    if (current === celebratingRound) return correctGuess();
    celebratingRound = null;
    if (rounds.done(current)) return followup(practice);
    if (!practice) {
      const { context, ask } = splitQuestion(puzzle.question);
      return `<section aria-labelledby="case-title">
          ${context ? `<div class="lead"><p>${esc(context)}</p></div>` : ''}
          ${answerPanel(ask)}
        </section>`;
    }
    return `<header class="case-heading">
        <h1 id="case-title" tabindex="-1">${caseText(puzzle.question)}</h1>
      </header>
      ${practiceNotice ? `<p class="practice-notice" role="status">${esc(practiceNotice)}</p>` : ''}
      ${answerPanel()}`;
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
        <span class="topic-count">${count} ${count === 1 ? 'puzzle' : 'puzzles'}</span>${icon('arrow', 19)}</button>`;
    });
    const picker = `<details class="picker practice-picker" ${practiceFilters.open ? 'open' : ''}><summary>Find a specific case</summary><div class="picker-fields">
      <div class="library-controls">
        <label for="practice-search">Search cases<input type="search" id="practice-search" name="practice-search" value="${esc(practiceFilters.query)}"></label>
        <label for="practice-topic">Topic<select id="practice-topic" name="practice-topic"><option>All topics</option>${topics.map(t => `<option ${practiceFilters.topic === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
      </div>
      <label class="check-filter"><input type="checkbox" id="practice-answers" ${practiceFilters.byAnswer ? 'checked' : ''}> Search by answer or abbreviation</label>
      <div class="source-summary">
        <p class="source-count" id="practice-count" role="status"></p>
        <button type="button" class="text-btn" data-action="clear-practice" hidden>Clear filters</button>
      </div>
      <div id="practice-results"></div>
    </div></details>`;
    const pending = state.practice?.followupAnswer === null;
    const resumeQuestion = rounds.byId.get(state.practice?.id)?.question || '';
    const opening = sentenceBoundaries?.segment(resumeQuestion).containing(0)?.segment || resumeQuestion;
    const resume = state.practice && !rounds.complete(state.practice) ? `<div class="resume">
      <div><strong>Round in progress</strong><p class="resume-case">${esc(opening.trim())}</p><span>${esc(state.topic)} · ${pending ? 'Case follow-up' : `${rounds.revealed(state.practice)} of 5 clues revealed`}</span></div>
      <button type="button" class="secondary" data-action="resume">${pending ? 'Resume follow-up' : 'Resume round'}</button></div>` : '';
    return `<header class="page-heading"><h1>Practice</h1><p>Choose a puzzle by topic or practice clinical decisions.</p></header>
      ${practiceNotice ? `<p class="practice-notice" role="status">${esc(practiceNotice)}</p>` : ''}
      ${resume}${views.links()}${picker}<div class="topic-list">${cards.join('')}</div>
      <p class="source-count">Random practice leaves out today’s Daily round.</p>`;
  }

  function showPracticeCases() {
    const { query, topic, byAnswer } = practiceFilters;
    const term = rounds.normalized(query);
    const dailyId = state.daily[today]?.id || rounds.dailyCase(today).id;
    const candidates = byAnswer && term ? rounds.matches(term) : rounds.cases;
    const cases = candidates.filter(item =>
      (topic === 'All topics' || item.topic === topic) &&
      (!term || byAnswer || rounds.normalized(item.question).includes(term)));
    const shown = cases.slice(0, practiceListSize);
    const count = resultCount(shown.length, cases.length, 'case');
    $('#practice-count').textContent = topic === 'All topics' ? count : `${count} in ${topic}`;
    $('[data-action="clear-practice"]').hidden = !query && topic === 'All topics' && !byAnswer;
    $('#practice-results').innerHTML = shown.length ? `<ul class="browse-results" role="list">${shown.map((item, index) => {
      const resuming = state.practice?.id === item.id && !rounds.complete(state.practice);
      const daily = item.id === dailyId;
      return `<li>${daily ? '<a class="text-btn" href="#daily">Open today’s Daily round</a>' : ''}
        <button type="button" id="practice-option-${index}" data-action="pick-practice" data-case="${esc(item.id)}">
        ${esc(item.question)}<small>${esc(item.topic)}${resuming ? ' · In progress · Resume' : daily ? ' · Practice separately' : ''}</small></button></li>`;
    }).join('')}</ul>
      ${shown.length < cases.length ? '<button type="button" class="text-btn" data-action="more-practice">Show more cases</button>' : ''}` : '';
  }

  // The same publisher may be listed by its full name or acronym on different cases.
  const publisherNames = [
    ['AAOS', 'American Academy of Orthopaedic Surgeons'], ['NICE', 'National Institute for Health and Care Excellence'],
    ['CDC', 'Centers for Disease Control and Prevention'], ['POSNA', 'Pediatric Orthopaedic Society of North America'],
    ['RCH', 'Royal Children’s Hospital Melbourne'], ['CHOP', 'Children’s Hospital of Philadelphia'],
    ['AAP', 'American Academy of Pediatrics'], ['AACPDM', 'American Academy for Cerebral Palsy and Developmental Medicine']
  ].map(names => names.map(rounds.normalized));

  function publisherTerms(org) {
    const name = rounds.normalized(org);
    const words = org.toLowerCase().split(/\W+/);
    const aliases = publisherNames.find(([short, full]) => words.includes(short) || name.includes(full));
    return aliases ? [name, ...aliases] : [name];
  }

  let sourceIndex;
  function indexSources() {
    return [...rounds.cases].sort((a, b) => a.answer.localeCompare(b.answer)).map(item => ({
      item,
      letter: item.answer[0].toUpperCase(),
      terms: [item.answer, ...item.aliases].map(rounds.normalized)
        .concat(item.sources.flatMap(s => [rounds.normalized(s.title), ...publisherTerms(s.org)]))
    }));
  }

  function library() {
    sourceIndex ??= indexSources();
    return `<header class="page-heading"><h1>Sources</h1>
      <p>Puzzles are listed by answer. <a href="#questions">Clinic Q&amp;A</a> shows its sources after each question.</p>
      ${reviewNote}</header>
      <div class="panel library"><div class="library-controls">
        <label class="library-search">${icon('search',18)}<span class="sr">Search by answer, abbreviation or publisher</span><input type="search" id="source-q" name="source-q" value="${esc(sourceFilters.query)}" placeholder="Search"></label>
        <label class="filter-label"><span class="sr">Filter by topic</span><select id="source-filter" name="source-filter"><option>All topics</option>${topics.map(t => `<option ${sourceFilters.topic === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>${icon('down',15)}</label>
      </div><div class="source-summary"><p class="source-count" id="source-count" role="status"></p>
        <button class="text-btn" type="button" data-action="clear-sources" hidden>Clear filters</button>
      </div><div id="source-results"></div></div>`;
  }

  function renderSourceRows() {
    const expanded = new Set(sourceFilters.expanded);
    let lastLetter;
    $('#source-results').innerHTML = sourceIndex.map(({ item, letter }) => {
      const heading = letter === lastLetter ? '' : `<div class="source-letter" id="letter-${esc(letter)}">
        <h2>${esc(letter)}</h2><button type="button" class="text-btn" data-action="source-search">Back to search</button></div>`;
      lastLetter = letter;
      return `${heading}<details class="source-row" id="source-row-${item.id}"${expanded.has(item.id) ? ' open' : ''}>
        <summary><span><strong>${esc(item.answer)}</strong><small>${esc(item.topic)} · ${esc(item.category)}</small></span>${icon('down',18)}</summary>
        <p>${esc(item.explanation)}</p>${sourceLinks(item.sources)}</details>`;
    }).join('');
    showSources();
  }

  function rememberSources() {
    sourceFilters.expanded = sourceIndex.filter(({ item }) => $('#source-row-' + item.id).open).map(({ item }) => item.id);
  }

  function showSources() {
    sourceFilters.query = $('#source-q').value;
    const text = sourceFilters.query.trim();
    const query = rounds.normalized(text);
    const filter = $('#source-filter').value || 'All topics';
    sourceFilters.topic = filter;
    const acronym = publisherNames.some(([short]) => short === query);
    const letters = new Map();
    let hits = 0;
    // Keep the original disclosures and focus targets intact while typing.
    for (const { item, terms, letter } of sourceIndex) {
      const match = (filter === 'All topics' || item.topic === filter) &&
        (!query || (acronym ? terms.includes(query) : terms.some(t => t.includes(query))));
      $('#source-row-' + item.id).hidden = !match;
      if (match) {
        if (!letters.has(letter)) letters.set(letter, hits);
        hits++;
      }
    }
    let lastShortcut = 0;
    document.querySelectorAll('.source-letter').forEach(group => {
      const position = letters.get(group.id.slice('letter-'.length));
      group.hidden = hits <= browsePageSize || position === undefined;
      if (group.hidden) return;
      const shortcut = group.querySelector('button');
      shortcut.hidden = position - lastShortcut < browsePageSize;
      if (!shortcut.hidden) lastShortcut = position;
    });
    const scope = `${text ? ` for “${text}”` : ''}${filter === 'All topics' ? '' : ` in ${filter}`}`;
    $('#source-count').textContent = hits ? `${hits} ${hits === 1 ? 'concept' : 'concepts'}${scope}` :
      `No matches${scope}. Try another term or clear the filters.`;
    $('[data-action="clear-sources"]').hidden = !text && filter === 'All topics';
  }

  function render() {
    if (storageWarning.closest('.combo')) {
      storageWarning.removeAttribute('role');
      main.before(storageWarning);
    }
    if (page === 'sources') rememberSources();
    const requested = route();
    today = rounds.dayKey();
    page = requested === 'play' && !state.practice ? 'practice' : requested;
    if (previousPage !== page) {
      celebratingRound = null;
      continuedRound = null;
    }
    document.body.dataset.page = page;
    options = [];
    optionIndex = -1;
    const studyPage = Object.hasOwn(views.titles, page);
    const nav = page === 'play' || studyPage ? 'practice' : page;
    document.querySelectorAll('[data-nav]').forEach(el => {
      if (el.dataset.nav === nav) el.setAttribute('aria-current', 'page');
      else el.removeAttribute('aria-current');
    });
    if (page === 'home') main.innerHTML = home();
    else if (page === 'practice') {
      main.innerHTML = practiceHome();
      showPracticeCases();
    }
    else if (needsQuestions(page) && clinicLoad !== 'ready') main.innerHTML = catalogLoading();
    else if (page === 'questions') {
      main.innerHTML = questionsHome();
      showClinicQuestions(true);
    }
    else if (studyPage) {
      main.innerHTML = views.page(page, state, today, clinic.answers, protectedDaily());
      if (page === 'sessions' || (page === 'session' && !study.data.session)) views.sizes();
    }
    else if (page === 'sources') {
      main.innerHTML = library();
      renderSourceRows();
    } else main.innerHTML = game();
    updateMasthead();
    document.title = page === 'home' ? homeTitle :
      `${{daily:'Daily round',play:'Practice round',practice:'Practice',questions:'Clinic Q&A',sources:'Sources',...views.titles}[page]} · Little Rounds`;
    if (previousPage && previousPage !== page) {
      window.scrollTo(0, 0);
      main.focus({ preventScroll: true });
    }
    if (previousPage !== page && ['daily', 'play'].includes(page) && current.followupAnswer === null) {
      focusPrompt();
      if (!previousPage) {
        // A reload can restore the celebration's scroll position after the prompt takes focus.
        const prompt = $('#clinic-prompt');
        window.addEventListener('pageshow', () => requestAnimationFrame(() => {
          if (document.activeElement === prompt) keepRoundControlsInView(prompt, $('.clinic-choice'));
        }), { once: true });
      }
    }
    if (page === 'sources' && sourceFilters.scrollY) window.scrollTo(0, sourceFilters.scrollY);
    previousPage = page;
    if (needsQuestions(page) && clinicLoad === 'idle') loadClinicQuestions();
  }

  function closeOptions() {
    const field = $('#answer-field');
    if (!field) return;
    options = [];
    optionIndex = -1;
    $('#answer-list').hidden = true;
    $('#answer-list').innerHTML = '';
    $('#answer-hint').textContent = '';
    field.setAttribute('aria-expanded', 'false');
    field.removeAttribute('aria-activedescendant');
  }

  function sameRound(first, second) {
    return JSON.stringify(first) === JSON.stringify(second);
  }

  function positionOptions() {
    const list = $('#answer-list');
    if (!list || list.hidden) return;
    // The list is in flow below the input. Give the first matches priority over
    // the typing hint when the software keyboard reduces the visible height.
    const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
    const height = viewportHeight - 24;
    const hint = $('#answer-hint');
    const tallHint = hint.getBoundingClientRect().height > viewportHeight * .15;
    hint.style.order = viewportHeight < 450 || tallHint ? '1' : '';
    const field = $('#answer-field');
    const clue = $('#current-clue');
    const top = list.getBoundingClientRect().top;
    const minimum = Math.max(...options.map((_, i) => $('#opt-' + i).getBoundingClientRect().height)) + 8;
    const room = height - (top - clue.getBoundingClientRect().top);
    const available = room >= minimum ? room : height - (top - field.getBoundingClientRect().top);
    list.style.maxHeight = `max(${minimum}px, min(11.5rem, ${available}px))`;
    keepRoundControlsInView(clue, list, [field]);
  }

  function matchedName(name, query) {
    const start = name.toLowerCase().indexOf(query.toLowerCase());
    if (start < 0) return esc(name); // A match on an alias or abbreviation.
    const end = start + query.length;
    return `${esc(name.slice(0, start))}<mark>${esc(name.slice(start, end))}</mark>${esc(name.slice(end))}`;
  }

  function suggest() {
    const field = $('#answer-field'),
      list = $('#answer-list'),
      q = field.value.trim();
    if (!q) {
      closeOptions();
      return;
    }
    const matches = rounds.matches(q, promptCategories[guessPrompts.get(puzzle.category)]);
    const available = matches.filter(item => !current.actions.includes(item.id));
    if (!available.length) {
      closeOptions();
      const message = matches.length ? 'You already tried the matching answers.' : 'No matching terms. Try another name or abbreviation.';
      if (!$('#form-error').textContent) {
        $('#answer-hint').textContent = message;
        keepRoundControlsInView(field, $('#answer-hint'));
      }
      return message;
    }
    options = available.slice(0, suggestionLimit);
    optionIndex = -1;
    field.removeAttribute('aria-activedescendant');
    list.innerHTML = options.map((c, i) =>
      `<li role="presentation"><button type="button" id="opt-${i}" data-option="${i}" role="option" tabindex="-1" aria-selected="false" aria-label="${esc(c.answer)}">${matchedName(c.answer, q)}</button></li>`
      ).join('');
    list.hidden = false;
    list.scrollTop = 0;
    field.setAttribute('aria-expanded', 'true');
    if (!$('#form-error').textContent) {
      $('#answer-hint').textContent = available.length > suggestionLimit ?
        `Showing ${suggestionLimit} of ${available.length} matches. Keep typing to narrow the list.` : '';
    }
    positionOptions();
    if (available.length <= suggestionLimit) say(options.length === 1 ? '1 matching answer' : `${options.length} matching answers`);
  }

  function choose(index) {
    if (!options[index]) return;
    const field = $('#answer-field');
    field.value = options[index].answer;
    writeDraft(page, current, field.value);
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
    field.setAttribute('aria-describedby', 'answer-format');
    delete field.dataset.confirmGuess;
  }

  function problem(message) {
    $('#answer-hint').textContent = '';
    $('#form-error').textContent = message;
    const field = $('#answer-field');
    if (!field.dataset.confirmGuess) field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', 'form-error');
    field.focus({ preventScroll: true });
    keepRoundControlsInView(field, $('#answer-list').hidden ? $('.answer-line') : $('#form-error'));
    positionOptions();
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
    if ((page === 'play' || round) && !sameRound(round, current)) {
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

  function keepRoundControlsInView(start, end, fallbackStarts = []) {
    const top = (window.visualViewport?.offsetTop ?? 0) + 12;
    const bottom = top + (window.visualViewport?.height ?? window.innerHeight) - 24;
    let first = start.getBoundingClientRect().top;
    const last = end.getBoundingClientRect().bottom;
    for (const fallback of fallbackStarts) {
      if (last - first <= bottom - top) break;
      first = fallback.getBoundingClientRect().top;
    }
    if (first < top || last > bottom) {
      const offset = last - first > bottom - top || first < top ? first - top : last - bottom;
      window.scrollTo(0, (window.scrollY || 0) + offset);
    }
  }

  function focusPrompt() {
    const prompt = $('#clinic-prompt');
    prompt.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    keepRoundControlsInView($('#round-progress'), $('.clinic-choice'), [$('#result-heading'), prompt]);
  }

  function focusDecision() {
    // Anchor the result first. On a short screen later choices can scroll into view.
    $('#result-heading').focus({ preventScroll: true });
    window.scrollTo(0, 0);
    keepRoundControlsInView($('#round-progress'), $('.clinic-choice'));
  }

  // Run only after an attempt. Opening or resuming a game shows the settled list.
  function showNewClue(oldTop, backToInput, message) {
    const clue = $('#current-clue');
    const row = $('.clue-list li:last-child');
    const panel = $('.answer-panel');
    const controls = page === 'daily' ? panel : $('.skip-line');
    const field = $('.answer-line');
    const height = (window.visualViewport?.height ?? window.innerHeight) - 24;
    const fits = controls.childElementCount && controls.getBoundingClientRect().bottom - row.getBoundingClientRect().top <= height;
    const delta = oldTop - (panel.getBoundingClientRect().top + window.scrollY);
    // At large text sizes, prioritize the element that's about to receive focus.
    keepRoundControlsInView(row, fits ? controls : field, backToInput ? [clue, field] : [clue]);

    // Let keyboard players type again without reopening a phone's soft keyboard.
    (backToInput ? $('#answer-field') : clue).focus({ preventScroll: true });
    say(`${message} ${attemptsLeft()}${backToInput ? ' ' + clue.textContent : ''}`);
    if (!row.animate || !window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
    const easing = 'cubic-bezier(.2,.76,.25,1)';
    if (delta < 0 && -delta < height / 2) {
      panel.animate([{ transform: `translateY(${delta}px)` }, { transform: 'translateY(0)' }], { duration: 225, easing });
    }
    row.animate([
      { opacity: 0, transform: 'translateY(5px)' },
      { opacity: 1, transform: 'translateY(0)' }
    ], { delay: 55, duration: 215, easing, fill: 'backwards' });
  }

  function act(id) {
    if (!syncRound()) return;
    if (!rounds.addAction(current, id)) return;
    const backToInput = document.activeElement?.matches(':focus-visible') && window.matchMedia('(pointer: fine)').matches;
    const oldTop = $('.answer-panel').getBoundingClientRect().top + window.scrollY;
    if (rounds.done(current)) study.identify(current);
    writeDraft(page, current, id === null && page === 'daily' ? $('#answer-field').value : '');
    practiceNotice = '';
    save();
    const mode = page === 'daily' ? 'daily' : 'practice';
    if (current.actions.length === 1) countAction(mode + '_start');
    if (rounds.done(current)) countAction(mode + (rounds.won(current) ? '_solved' : '_revealed'));
    if (rounds.won(current)) celebratingRound = current;
    render();
    if (current === celebratingRound) {
      say('');
      $('#result-heading').focus({ preventScroll: true });
      window.scrollTo(0, 0);
      keepRoundControlsInView($('#round-progress'), $('[data-action="continue-followup"]'), [$('.round-fireworks'), $('#result-heading')]);
    } else if (rounds.done(current)) {
      focusDecision();
      say('Case follow-up.');
    } else {
      showNewClue(oldTop, backToInput, id === null ? 'New clue.' : 'Incorrect guess.');
    }
  }

  function startPractice(topic, picked) {
    if (storageAvailable) {
      const saved = read();
      if (!sameRound(saved.practice, state.practice)) {
        state = saved;
        go('practice');
        say('Practice changed in another tab. Check your current round before starting a new one.');
        return;
      }
      state = saved;
    }
    if (picked) beginPractice(picked, topic, false);
    else drawPractice(topic);
  }

  function drawPractice(topic, skipping = false) {
    const available = pool(topic);
    const others = available.filter(c => c.id !== state.practice?.id);
    if (skipping && !others.length) {
      state.practice = null;
      practiceNotice = 'Puzzle skipped. Choose another topic for a different puzzle.';
      save();
      go('practice');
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
    if (state.practice?.id !== chosen.id) writeDraft('play', state.practice, '');
    state.practice = {
      id: chosen.id,
      actions: []
    };
    writeDraft('play', state.practice, '');
    if (!state.seen.includes(chosen.id)) state.seen.push(chosen.id);
    state.topic = topic;
    practiceNotice = skipping ? 'Puzzle skipped. A new case is ready.' : '';
    save();
    go('play');
    window.scrollTo(0, 0);
    if (page === 'play') $('#case-title').focus({ preventScroll: true });
    if (!skipping) say('New practice round.');
  }

  function dialog(title, contents) {
    $('#dialog-content').innerHTML =
      `<div class="dialog-head"><h2 id="dialog-title">${esc(title)}</h2><button class="close-btn" aria-label="Close dialog" data-action="close">${icon('x',19)}</button></div>${contents}`;
    if (!overlay.open) overlay.showModal();
    overlay.scrollTop = 0;
  }

  function statistics() {
    const s = rounds.stats(state.daily, today);
    const distribution = s.won ? `<ol class="dist" role="list">${s.distribution.map((n,i) =>
      `<li><span>${i+1}<span class="sr"> ${i ? 'attempts' : 'attempt'}</span></span>
        <div><i style="width:${n/Math.max(...s.distribution)*100}%"></i></div>
        <b>${n}<span class="sr"> ${n === 1 ? 'day' : 'days'}</span></b></li>`).join('')}</ol>` :
      '<p>Solve a daily case and finish its follow-up to see your attempts here.</p>';
    dialog('Your statistics', `<p>Daily rounds on this device</p>
      <div class="stat-grid">${[[s.played,'Played'],[s.won,'Solved'],[s.streak,'Day streak']].map(([n,t]) =>
        `<div><strong>${n}</strong><small>${t}</small></div>`).join('')}</div>
      <h3>Attempts on solved days</h3>
      ${distribution}
      <p>The first clue is free. Each guess or new clue uses one attempt.</p>
      <p class="modal-note">Practice rounds completed <b>${state.completedPractice}</b></p>`);
  }

  async function copyResult() {
    const count = current.actions.length,
      isDaily = page === 'daily';
    const round = isDaily ? `Daily #${rounds.dailyNumber(today)}` : 'Practice';
    const score = rounds.won(current) ? `Solved in ${count} of 5` : 'Unsolved in 5';
    const msg = [
      'Little Rounds · Pediatric physiotherapy puzzle',
      `${round} · ${score}`,
      current.actions.map(id => id === null ? '⏭' : id === current.id ? '🟩' : '🟪').join(''),
      'https://playlittlerounds.com/'
    ].join('\n');
    try {
      await navigator.clipboard.writeText(msg);
      countAction(isDaily ? 'daily_copy' : 'practice_copy');
      const status = $('#share-state');
      if (status) status.textContent = 'Result and game link copied without spoilers.';
    } catch {
      dialog('Copy your result',
        `<label for="share-copy">Select and copy your result and the game link. The answer stays private.</label><textarea id="share-copy" rows="5" readonly>${esc(msg)}</textarea>`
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
      if (!input.value.trim()) {
        problem('Enter a name or abbreviation first.');
      } else {
        const message = $('#answer-list').hidden ? suggest() : '';
        problem(message || (options.length === 1 ? 'Choose the matching term.' : `Choose one of ${options.length} suggestions.`));
      }
      return;
    }
    if (current.actions.includes(hit.id)) {
      closeOptions();
      problem('You already tried that answer. Choose another.');
      return;
    }
    const requested = guessPrompts.get(puzzle.category);
    const offered = guessPrompts.get(hit.category);
    if (requested && offered && requested !== offered && input.dataset.confirmGuess !== hit.id) {
      closeOptions();
      input.dataset.confirmGuess = hit.id;
      problem('Different answer type. Press Guess again to use an attempt.');
      return;
    }
    act(hit.id);
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'answer-field') {
      writeDraft(page, current, e.target.value);
      clearGuessError(e.target);
      suggest();
    }
    if (e.target.id === 'source-q') showSources();
    if (e.target.id === 'clinic-search') {
      clinicSearch = e.target.value;
      clinicListSize = browsePageSize;
      showClinicQuestions();
    }
    if (e.target.id === 'practice-search') {
      practiceFilters.query = e.target.value;
      practiceListSize = browsePageSize;
      showPracticeCases();
    }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'source-filter') showSources();
    if (e.target.id === 'session-set') views.sizes();
    if (e.target.id === 'clinic-set') selectClinicSet(e.target.value);
    if (e.target.id === 'clinic-unanswered') {
      unansweredOnly = e.target.checked;
      clinicListSize = browsePageSize;
      showClinicQuestions();
    }
    if (e.target.id === 'practice-topic' || e.target.id === 'practice-answers') {
      if (e.target.id === 'practice-topic') practiceFilters.topic = e.target.value;
      else practiceFilters.byAnswer = e.target.checked;
      practiceListSize = browsePageSize;
      showPracticeCases();
    }
  });
  document.addEventListener('toggle', e => {
    if (e.target === siteMenu && !siteMenu.open && !navigation.hidden) {
      destinations.hidden = true;
      navigation.setAttribute('aria-expanded', 'false');
    }
    if (!e.target.open || !e.target.classList.contains('clinic-navigation')) return;
    // Reopening a long list should reveal the current row without stealing focus from the filters.
    const selected = $('#clinic-results [aria-current]');
    if (selected && $('[data-action="clinic-filters"]') && !document.activeElement?.closest('.picker-fields')) {
      selected.focus({ preventScroll: true });
      selected.scrollIntoView({ block: 'center' });
    }
  }, true);
  document.addEventListener('close', e => {
    if (e.target === overlay && !overlay.open) $('#dialog-content').innerHTML = '';
  }, true);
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
    if (e.key === 'Enter' && e.repeat) {
      e.preventDefault();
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
    if (e.target.id === 'answer-field' && e.relatedTarget && !e.relatedTarget.closest('.answer-panel')) closeOptions();
  });
  document.addEventListener('pointerdown', e => {
    // Keep the space under the field until click, especially when Guess wraps below it.
    if (!e.target.closest('.answer-panel')) closeOptions();
  });
  document.addEventListener('mousedown', e => {
    if (e.target.closest('[data-option]')) e.preventDefault();
  });
  let pendingSession;

  function sessionChanged() {
    study.refresh();
    render();
    main.focus();
    say('Session updated. Check your current question.');
  }

  function beginSession(ids, expected) {
    if (!ids.length || ids.includes(protectedDaily()) || !study.start(expected, ids)) return sessionChanged();
    if (page !== 'session') return go('session');
    render();
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }

  function requestSession(ids) {
    const expected = study.data.session;
    if (!views.active()) return beginSession(ids, expected);
    pendingSession = { ids, expected };
    dialog('Replace your current session?', `<p>You’re on question ${expected.index + 1} of ${expected.ids.length}. You’ll keep your answers, but you won’t be able to resume this session.</p>
      <div class="modal-actions"><button class="secondary" data-action="close">Keep session</button>
      <button class="primary" data-action="replace-session">Start new session</button></div>`);
  }

  function studyAction(button) {
    if (!button) return false;
    const { action, kind, case: id } = button.dataset;
    if (action === 'bookmark' || action === 'remove-bookmark') {
      const saved = study.data[kind].includes(id);
      if (action === 'bookmark' || saved) study.bookmark(kind, id);
      if (action === 'remove-bookmark') {
        const next = button.parentElement.nextElementSibling || button.parentElement.previousElementSibling;
        const focusId = next?.querySelector('button')?.dataset.case;
        render();
        (focusId && $(`[data-kind="${kind}"][data-case="${focusId}"]`) || main).focus();
      } else views.refreshBookmark(button);
      say(study.data[kind].includes(id) ? 'Saved to Bookmarks in Practice.' : 'Bookmark removed.');
    } else if (action === 'more-study') {
      const start = views.more();
      render();
      $(`#past-${start}, #questions-${start}, #cases-${start}`)?.focus();
    } else if (action === 'start-session') {
      const size = Number($('input[name="length"]:checked').value);
      requestSession(study.select(studyPool($('#session-set').value), size, clinic.answers));
    } else if (action === 'study-list') {
      const list = views.collection(page === 'bookmarks', state, clinic.answers, protectedDaily());
      requestSession(study.select(list.questions, 20, clinic.answers));
    } else if (action === 'single-question') {
      requestSession([id]);
    } else if (action === 'replace-session' && overlay.open && pendingSession) {
      overlay.close();
      beginSession(pendingSession.ids, pendingSession.expected);
      pendingSession = null;
    } else if (action === 'advance-session') {
      if (!study.advance()) return sessionChanged();
      render();
      window.scrollTo(0, 0);
      main.focus({ preventScroll: true });
    } else if (action === 'retry-misses') {
      requestSession(views.mistakes(study.data.session));
    } else return false;
    return true;
  }

  let pendingTopic = '';
  let pendingPick;
  let pendingSkip;
  document.addEventListener('click', e => {
    if (e.target.id === 'answer-field') reopenSuggestions(e.target);
    if (e.target === navigation) {
      destinations.hidden = !destinations.hidden;
      navigation.setAttribute('aria-expanded', String(!destinations.hidden));
      return;
    }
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
    const button = e.target.closest('[data-action]');
    if (studyAction(button)) return;
    const action = button?.dataset.action;
    if (action === 'pick-practice' && page === 'bookmarks' && button.dataset.case === protectedDaily()) return go('daily');
    if (action === 'continue-followup' && celebratingRound && current === celebratingRound && syncRound()) {
      continuedRound = current;
      celebratingRound = null;
      render();
      focusPrompt();
      return;
    }
    if (action === 'case-notes' && (page === 'daily' || page === 'play') && rounds.done(current)) caseNotes();
    const picking = action === 'pick-practice';
    if (picking && overlay.open) overlay.close();
    const picked = picking ? rounds.byId.get(e.target.closest('[data-case]')?.dataset.case) : null;
    const topic = picked?.topic || e.target.closest('[data-topic]')?.dataset.topic;
    if (topic) {
      const inProgress = state.practice && !rounds.complete(state.practice);
      if (inProgress && picked?.id === state.practice.id) {
        go('play');
      } else if (inProgress && (state.practice.actions.length || readDraft('play', state.practice))) {
        pendingTopic = topic;
        pendingPick = picked;
        const warning = state.practice.followupAnswer === null
          ? 'You’ll lose the unfinished follow-up. This round won’t count toward your practice total.'
          : 'This replaces your unfinished practice round.';
        dialog('Start a new practice round?',
          `<p>${warning}</p><div class="modal-actions"><button class="secondary" data-action="close">Keep current round</button><button class="primary" data-action="replace-practice">Start new round</button></div>`
          );
      } else startPractice(topic, picked);
      return;
    }
    if (action === 'clear-practice') {
      practiceFilters.query = $('#practice-search').value = '';
      practiceFilters.topic = $('#practice-topic').value = 'All topics';
      practiceFilters.byAnswer = $('#practice-answers').checked = false;
      practiceListSize = browsePageSize;
      showPracticeCases();
      $('#practice-search').focus();
    }
    if (action === 'clinic-filters') $('#clinic-set').focus();
    if (action === 'reset-clinic') {
      clinicSearch = $('#clinic-search').value = '';
      unansweredOnly = $('#clinic-unanswered').checked = false;
      clinicListSize = browsePageSize;
      showClinicQuestions(true);
      $($('.clinic-navigation').open ? '#clinic-search' : '.clinic-navigation summary').focus();
      say('Filters cleared.');
    }
    if (action === 'source-search') {
      $('#source-q').focus();
      $('#source-q').scrollIntoView({ block: 'center' });
    }
    if (action === 'clear-sources') {
      $('#source-q').value = '';
      $('#source-filter').value = 'All topics';
      showSources();
      $('#source-q').focus();
    }
    if (action === 'reload-clinic') loadClinicQuestions();
    if (action === 'reload-page') location.reload();
    if (action === 'jump-clinic') jumpClinic(e.target.closest('[data-case]').dataset.case);
    if (action === 'more-clinic') {
      const firstNew = clinicListSize;
      clinicListSize += browsePageSize;
      showClinicQuestions();
      $(`#clinic-option-${firstNew}`)?.focus();
    }
    if (action === 'more-practice') {
      const firstNew = practiceListSize;
      practiceListSize += browsePageSize;
      showPracticeCases();
      $(`#practice-option-${firstNew}`)?.focus();
    }
    if (action === 'next-clinic') nextClinic();
    if (action === 'retry-clinic') retryClinic(e.target.closest('[data-case]').dataset.case);
    if (action === 'help') dialog('How to play', helpContents);
    if (action === 'stats') statistics();
    if (action === 'about') dialog('About these cases',
      `<p>The family and clinic questions are fictional teaching scenarios. Each answer links to the guideline, assessment manual or pediatric service resource used to write it.</p><p>We chose everyday topics that pediatric services cover in their family resources, along with findings where the next step matters. A named local pathway applies to that setting.</p><div class="modal-note">Sources checked in December 2026. Independent review by a pediatric physiotherapist is pending.</div>`
      );
    if (action === 'close') {
      pendingSkip = pendingSession = null;
      overlay.close();
    }
    if (action === 'skip') act(null);
    if (action === 'share' && current && rounds.complete(current)) copyResult();
    if (action === 'skip-puzzle' && page === 'play' && syncRound() && !rounds.complete(current)) {
      if (!current.actions.length && !readDraft(page, current)) drawPractice(state.topic, true);
      else {
        pendingSkip = current;
        dialog('Skip this puzzle?',
          '<p>Skipping discards your progress on this case. It won’t count as a completed round.</p><div class="modal-actions"><button type="button" class="secondary" data-action="close">Keep playing</button><button type="button" class="primary" data-action="confirm-skip-puzzle">Skip puzzle</button></div>');
      }
    }
    if (action === 'confirm-skip-puzzle' && overlay.open) {
      const expected = pendingSkip;
      pendingSkip = null;
      overlay.close();
      if (page === 'play' && current === expected && syncRound()) drawPractice(state.topic, true);
    }
    if (action === 'open-practice' && current && rounds.complete(current)) go('practice');
    if (action === 'next-practice' && page === 'play' && syncRound() && rounds.complete(current)) startPractice(state.topic);
    if (action === 'replace-practice' && overlay.open && pendingTopic) {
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
  // A history traversal can restore the destination's scroll offset before hashchange.
  window.addEventListener('scroll', () => {
    if (page === 'sources' && route() === 'sources') sourceFilters.scrollY = window.scrollY;
  }, { passive: true });
  window.addEventListener('resize', positionOptions);
  window.visualViewport?.addEventListener('resize', positionOptions);
  window.addEventListener('pagehide', () => {
    if (page === 'sources') rememberSources();
    if (page === 'practice' && $('.practice-picker')) practiceFilters.open = $('.practice-picker').open;
    try {
      sessionStorage.setItem(browseKey, JSON.stringify({ practiceFilters, practiceListSize, sourceFilters, clinicSearch, clinicListSize, unansweredOnly }));
    } catch { /* Filters still survive navigation in this tab. */ }
  });
  window.addEventListener('hashchange', () => {
    if (page === 'practice' && $('.practice-picker')) practiceFilters.open = $('.practice-picker').open;
    siteMenu.open = false;
    pendingSkip = pendingSession = null;
    views.reset();
    if (overlay.open) overlay.close();
    if (!['play', 'practice'].includes(route())) practiceNotice = '';
    if (route() === 'practice') {
      if (state.practice) practiceNotice = '';
    }
    render();
  });

  function updateRoundStorage() {
    const next = read();
    const inGame = page === 'daily' || page === 'play';
    const dailyChanged = !sameRound(state.daily[today], next.daily[today]);
    const practiceChanged = !sameRound(state.practice, next.practice) || state.topic !== next.topic;
    const nextRound = page === 'daily' ? next.daily[today] : next.practice;
    const unchangedDaily = page === 'daily' && !nextRound && !current.actions.length &&
      current.id === rounds.dailyCase(today).id;
    const currentChanged = inGame && !unchangedDaily && !sameRound(current, nextRound);
    const draft = currentChanged && nextRound?.id === current.id ? $('#answer-field')?.value : '';
    const wasTyping = Boolean(draft && document.activeElement?.id === 'answer-field');
    const hidden = protectedDaily();
    const practiceHidden = practiceIdToProtect();
    state = next;
    const poolChanged = protectedDaily() !== hidden || practiceIdToProtect() !== practiceHidden;
    if (inGame && !currentChanged) {
      if (page === 'daily') state.daily[today] = current;
      else state.practice = current;
    }
    if (poolChanged && ['sessions', 'session'].includes(page) && $('#session-set')) views.sizes();
    const refreshPage = (protectedDaily() !== hidden && ['questions', 'archive', 'session'].includes(page)) ||
      ((poolChanged || practiceChanged) && ['bookmarks', 'review'].includes(page));
    if (currentChanged || refreshPage || (page === 'home' && dailyChanged) || (page === 'practice' && practiceChanged)) {
      if ((currentChanged || (page === 'practice' && practiceChanged)) && overlay.open) overlay.close();
      if (currentChanged) pendingSkip = null;
      render();
      const field = $('#answer-field');
      if (draft && field) {
        field.value = draft;
        if (wasTyping) field.focus();
      } else if (currentChanged && (page === 'daily' || page === 'play') && current.followupAnswer === null) {
        if (page === 'daily' && rounds.won(current)) focusPrompt();
        else focusDecision();
      }
      say('Round progress updated from another tab.');
    }
  }

  function updateClinicStorage() {
    const item = page === 'questions' && clinicLoad === 'ready' ? activeQuestion() : null;
    const previous = item && clinic.answers[item.id];
    clinic.answers = readClinic().answers;
    if (!item) return;
    clinic.id = item.id;
    if (previous !== clinic.answers[item.id]) {
      const active = document.activeElement;
      const panel = $('.clinic-card');
      const focus = active?.closest('.clinic-card') === panel;
      panel.outerHTML = choicesPanel(item);
      if (focus) ($('#clinic-feedback') || $('#clinic-prompt')).focus();
    }
    const deck = questionPool();
    const answered = deck.filter(c => Number.isInteger(clinic.answers[c.id])).length;
    $('#clinic-progress').textContent = `${answered} of ${deck.length} answered`;
    if (!document.activeElement?.closest('#clinic-results')) showClinicQuestions();
  }

  window.addEventListener('storage', e => {
    if (e.key === study.key || e.key === null) {
      const before = study.data;
      study.refresh();
      const changed = !sameRound(before.session, study.data.session);
      if (changed && pendingSession && overlay.open) {
        overlay.close();
        pendingSession = null;
      }
      if (page === 'session' && changed) {
        render();
        say('Session updated in another tab.');
      } else if (page === 'bookmarks' || page === 'review') {
        render();
      } else {
        const resume = $('#session-link');
        if (changed && resume) resume.innerHTML = views.resume();
        document.querySelectorAll('[data-action="bookmark"]').forEach(button => {
          const { kind, case: id } = button.dataset;
          if (before[kind].includes(id) !== study.data[kind].includes(id)) views.refreshBookmark(button);
        });
      }
    }
    if (storageAvailable && (e.key === key || e.key === null)) updateRoundStorage();
    if (clinicStored && (e.key === clinicKey || e.key === null)) updateClinicStorage();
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
