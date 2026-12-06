(function app() {
  'use strict';
  const rounds = window.Rounds;
  const $ = sel => document.querySelector(sel);
  const main = $('#main');
  const overlay = $('#overlay');
  const key = 'little-rounds-v1';
  const topics = [...new Set(rounds.cases.map(c => c.topic))];
  const paths = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19m0-14-1.5 1.5m-11 11L5 19"/>',
    stack: '<path d="m12 3 9 5-9 5-9-5 9-5zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
    book: '<path d="M3 4.5c3-1 6-.4 9 1.5 3-1.9 6-2.5 9-1.5v14.3c-3-1-6-.4-9 1.5-3-1.9-6-2.5-9-1.5zM12 6v14"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 0 1 4.9.6c0 1.6-2.5 2-2.5 4M12 17h.01"/>',
    chart: '<path d="M4 20h16M6 16v-5m6 5V4m6 12V8"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.7"/><path d="m15.5 15.5 4.8 4.8"/>',
    lock: '<rect x="5.5" y="10" width="13" height="11" rx="2.5"/><path d="M8.5 10V7a3.5 3.5 0 0 1 7 0v3M12 14.4v2"/>',
    skip: '<path d="m5 6 8.5 6L5 18zM18 6v12"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    submit: '<path d="M20 5v7a3 3 0 0 1-3 3H4m5-5-5 5 5 5"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/>',
    clipboard: '<path d="M8 5H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="8" y="2" width="8" height="5" rx="1.5"/><path d="M8 12h8m-8 4h6"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    flag: '<path d="M5 21V4c5-3 9 3 15 0v10c-6 3-10-3-15 0"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v10a1 1 0 0 0 1 1h4"/>',
    layers: '<rect x="4" y="5" width="12" height="15" rx="2"/><path d="M9 2h8a3 3 0 0 1 3 3v11M7.5 10h5m-5 4h4"/>'
  };

  function icon(name, size = 18) {
    return `<svg class="icon" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths[name] || ''}</svg>`;
  }
  document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));
  const entities = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  };
  const esc = text => String(text).replace(/[&<>"']/g, char => entities[char]);
  const pad = n => String(n).padStart(2, '0');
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
    return ['practice', 'play', 'questions', 'sources'].includes(requested) ? requested : 'daily';
  }

  function go(to) {
    if (location.hash === '#' + to) render();
    else location.hash = '#' + to;
  }

  function shellHero({
    title,
    text,
    label,
    date,
    tags,
    small = false
  }) {
    return `<section class="hero ${small?'small-hero':'case-hero'}" aria-labelledby="hero-title">
      <div class="hero-copy"><div class="hero-meta"><span>${esc(label)}</span>${date?`<span class="hero-date">${esc(date)}</span>`:''}</div>
      <h1 id="hero-title">${esc(title)}</h1>${text?`<p>${esc(text)}</p>`:''}
      ${tags?`<div class="case-byline">${tags.map(t=>esc(t)).join(' <span aria-hidden="true">/</span> ')}</div>`:''}</div>
      <div class="hero-art" aria-hidden="true"><img alt="" src="__HERO_IMAGE__" width="1000" height="511"></div></section>`;
  }

  function gameHero(practice) {
    return shellHero({
      title: puzzle.question,
      label: practice ? 'Practice case' : `Daily case ${rounds.dailyNumber(today)}`,
      date: practice ? '' : new Date(today + 'T12:00:00').toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric'
      }),
      tags: [puzzle.topic, puzzle.category]
    });
  }

  function clueBoard() {
    const finished = rounds.done(current),
      n = rounds.revealed(current);
    const clue = (c, i) => {
      const visible = i < n || finished,
        active = visible && i === n - 1 && !finished;
      if (!visible) {
        return `<li class="locked"><span class="lock-tile">${icon('lock',15)}</span><span>Clue ${pad(i+1)}</span><span class="lock-line"></span><span class="lock-label">Locked</span></li>`;
      }
      return `<li class="clue ${active?'active-clue':'open-clue'}"><div class="clue-meta"><span class="clue-number">${icon('search',14)}Clue ${pad(i+1)}</span><span class="clue-label">${esc(c.label)}</span></div><p>${esc(c.text)}</p></li>`;
    };
    return `<section class="panel clue-panel" aria-labelledby="clues-title"><div class="panel-heading"><div class="title-line"><span class="icon-tile lavender">${icon('layers',21)}</span><h2 id="clues-title">Case notes</h2></div><span class="count-tag">${finished?5:n} of 5 revealed</span></div>
      <ol class="clue-list">${puzzle.clues.map(clue).join('')}</ol>
      ${finished?'':`<div class="board-bottom"><button class="text-btn" data-action="skip">${icon('skip',15)}${n===5?'Reveal answer':'Skip to next clue'}</button><span>Uses one attempt</span></div>`}</section>`;
  }

  function history() {
    const attempts = current.actions;
    const rows = attempts.map((id, index) => {
      const skipped = id === null;
      const correct = id === puzzle.id;
      const answer = skipped ? 'Clue skipped' : esc(rounds.byId.get(id).answer);
      const status = skipped ? 'Skipped' : correct ? 'Correct' : 'Incorrect';
      const mark = skipped ? icon('skip', 14) : icon(correct ? 'check' : 'x', 15);
      return `<li>
        <span class="attempt-index">${pad(index + 1)}</span>
        <span>${answer}</span>
        <span class="guess-status ${correct ? 'right' : ''}">${mark}<span class="sr">${status}</span></span>
      </li>`;
    });
    const empty = `<div class="empty-history">
      <span class="history-marks" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
      Your first guess goes here.
    </div>`;
    return `<div class="history">
      <div class="history-head"><h3>Your attempts</h3><span class="count-small">${attempts.length} / 5</span></div>
      ${rows.length ? `<ol class="history-items">${rows.join('')}</ol>` : empty}
    </div>`;
  }

  function answerPanel() {
    return `<section class="panel answer-panel" aria-labelledby="answer-title"><div class="panel-heading"><div class="title-line"><span class="icon-tile peach">${icon('target',22)}</span><h2 id="answer-title">Your guess</h2></div></div>
      <form id="guess-form" autocomplete="off"><label for="answer-field">Which ${esc(puzzle.category.toLowerCase()==='surveillance'?'surveillance concept':puzzle.category.toLowerCase())} fits the clues?</label>
      <div class="combo"><span class="search-symbol">${icon('search',19)}</span><input id="answer-field" type="text" role="combobox" aria-autocomplete="list" aria-controls="answer-list" aria-expanded="false" placeholder="Type a name or abbreviation…" enterkeyhint="search" spellcheck="false" maxlength="140">
      <ul id="answer-list" role="listbox" aria-label="Matching answers" hidden></ul></div>
      <div id="form-error" class="form-error" role="status"></div>
      <button class="primary" type="submit">Check guess ${icon('submit',16)}</button></form>
      ${history()}</section>`;
  }

  function sourceLinks(item) {
    return `<ul class="source-links">${item.sources.map(s=>`<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer"><span>${icon('book',17)}</span><div><strong>${esc(s.org)}</strong><span>${esc(s.title)}</span></div><span class="sr"> (opens in a new tab)</span></a></li>`).join('')}</ul>`;
  }

  function evidenceNote() {
    return `<aside class="evidence-note"><div><h3>Prefer a clinical question?</h3><p>Choose what you’d check, say or do next.</p><a class="qa-link" href="#questions">Play Clinic Q&amp;A</a></div></aside>`;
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
    else if (id) clinic.answers[id] = choice;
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

  function choicesPanel(item, compact = false) {
    const q = item.followup,
      picked = clinic.answers[item.id],
      answered = Number.isInteger(picked);
    const source = item.sources[q.source];
    const choices = q.options.map((option, i) => {
      const correct = answered && i === q.correct,
        selected = answered && i === picked;
      const status = correct ? (selected ? 'Your answer · Correct' : 'Correct answer') : (selected ?
        'Your answer' : '');
      return `<button type="button" data-clinic-option="${i}" data-case="${esc(item.id)}" class="clinic-choice ${correct?'correct':selected?'incorrect':''}" ${answered?'disabled':''}><span class="choice-letter" aria-hidden="true">${String.fromCharCode(65+i)}</span><span class="choice-body">${esc(option)}${status?`<strong>${esc(status)}</strong>`:''}</span></button>`;
    }).join('');
    return `<section class="clinic-card ${compact?'embedded':'panel'}" aria-labelledby="clinic-prompt">${compact?'<h3 class="clinic-subtitle">One more question</h3>':''}
      <h${compact?'4':'2'} id="clinic-prompt" tabindex="-1">${esc(q.prompt)}</h${compact?'4':'2'}>
      <div class="clinic-choices" role="group" aria-labelledby="clinic-prompt">${choices}</div>
      ${answered?`<div class="clinic-feedback" tabindex="-1" id="clinic-feedback"><b>${picked===q.correct?'That’s right.':'Why this answer?'}</b><p>${esc(q.rationale)}</p><a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.org)} · ${esc(source.title)}<span class="sr"> (opens in a new tab)</span></a></div>`:''}
      ${answered?`<div class="clinic-bottom"><button class="text-btn" data-action="retry-clinic" data-case="${esc(item.id)}">Try again</button>${compact?'':'<button class="primary" data-action="next-clinic">Next question</button>'}</div>`:''}
      ${clinicStored?'':'<p class="source-count">Answers are saved for this visit only.</p>'}</section>`;
  }

  function questionsHome() {
    const deck = questionPool(),
      item = activeQuestion();
    const answered = deck.filter(c => Number.isInteger(clinic.answers[c.id])).length;
    return `<div class="page-intro"><p class="section-eyebrow">Little Rounds / Practice</p><h1>Clinic Q&amp;A</h1><p>Pick the next step you’d take in clinic, then check it against the guidance.</p></div>
      <div class="questions-grid">${choicesPanel(item)}
      <aside class="panel question-index"><h2>Question set</h2>
      <label for="clinic-set">Practice by topic</label><select id="clinic-set">${Object.entries(questionSets).map(([id,name])=>`<option value="${id}" ${clinic.set===id?'selected':''}>${esc(name)}</option>`).join('')}</select>
      <label for="clinic-jump">Choose a question</label><select id="clinic-jump">${deck.map(c=>`<option value="${esc(c.id)}" ${c.id===item.id?'selected':''}>${esc(c.question)}</option>`).join('')}</select>
      <div class="clinic-progress"><div><b>${answered} of ${deck.length}</b> answered</div><progress aria-label="Questions answered in this set" value="${answered}" max="${deck.length}"></progress></div>
      ${Number.isInteger(clinic.answers[item.id])?'':'<button class="text-btn" data-action="next-clinic">Skip this question</button>'}
      </aside></div>`;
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
    drawQuestion('#clinic-prompt');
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
    if (item?.id !== id || !Number.isInteger(pick) || pick < 0 || pick > 2 || clinic.answers[id] !==
      undefined) return;
    if (page === 'questions') clinic.id = id;
    saveClinic(id, pick);
    drawQuestion('#clinic-feedback');
  }

  function retryClinic(id) {
    if (shownClinicItem()?.id !== id) return;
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
    const won = rounds.won(current),
      count = current.actions.length;
    return `<section class="panel result-panel"><div class="result-kicker">${icon(won?'check':'flag',16)}${won?`Solved in ${count} of 5`:'Round complete'}</div><h2 tabindex="-1" id="result-heading">${esc(puzzle.answer)}</h2>
      <p>${esc(puzzle.explanation)}</p>${choicesPanel(puzzle,true)}<details class="round-sources"><summary>References for the case</summary>${sourceLinks(puzzle)}</details>
      <div class="result-actions"><button class="primary" data-action="${page==='play'?'next-practice':'open-practice'}">${page==='play'?'Play another round':'Play a practice round'}</button>
      <button class="secondary" data-action="share">${icon('copy',16)} Copy result</button></div><div id="share-state" role="status"></div>${history()}${compareGuesses()}</section>`;
  }

  function game() {
    const practice = page === 'play';
    current = practice ? state.practice : state.daily[today] ||= {
      id: rounds.dailyCase(today).id,
      actions: []
    };
    puzzle = rounds.byId.get(current.id);
    return `${gameHero(practice)}<div class="play-grid ${rounds.done(current)?'finished':''}">${clueBoard()}<div class="side">${rounds.done(current)?resultPanel():answerPanel()+evidenceNote()}</div></div>`;
  }
  const topicDescriptions = {
    'Mixed practice': 'A round from any topic in the collection.',
    Orthopedics: 'Growth, gait, and musculoskeletal conditions.',
    'Motor development': 'Infant movement, assessment, and early development.',
    Neurorehabilitation: 'Function, rehabilitation, and neurological findings.',
    Cardiorespiratory: 'Breathing, airway clearance and exercise tolerance.'
  };

  function pool(topic) {
    return rounds.cases.filter(c => (topic === 'Mixed practice' || c.topic === topic) && c.id !== (state.daily[
      today]?.id || rounds.dailyCase(today).id));
  }

  function practiceHome() {
    const cards = ['Mixed practice', ...topics].map((topic, index) => {
      const count = pool(topic).length;
      return `<button class="topic-card tone-${index}" data-topic="${esc(topic)}" ${count ? '' : 'disabled'}>
        <span class="topic-art" aria-hidden="true"><i></i><i></i><i></i></span>
        <span class="topic-name">${esc(topic)}</span>
        <span class="topic-desc">${esc(topicDescriptions[topic] || 'Practice concepts from this topic.')}</span>
        <span class="topic-count">${count} ${count === 1 ? 'puzzle' : 'puzzles'}</span></button>`;
    });
    return `${shellHero({title:'Pick a case',text:'Choose a topic for a five-clue puzzle, or go straight to a question about what happens next.',label:'Practice',small:true})}
      ${state.practice&&!rounds.done(state.practice)?`<section class="resume"><div><b>Your round is in progress</b><span>${esc(state.topic)} · ${rounds.revealed(state.practice)} of 5 clues revealed</span></div><button class="secondary" data-action="resume">Resume round</button></section>`:''}
      <div class="section-title"><h2>Word puzzles</h2><a class="qa-link" href="#questions">Go to Clinic Q&amp;A</a></div>
      <div class="topic-grid">${cards.join('')}</div>`;
  }

  function library() {
    return `${shellHero({title:'Sources',text:'Look up a guideline, assessment manual or parent leaflet. The titles give away some answers.',label:'Reading room',small:true})}
      <section class="panel library"><div class="panel-heading"><div class="title-line"><span class="icon-tile mint">${icon('book',20)}</span><h2>Puzzle references</h2></div><span class="count-tag">${rounds.cases.length} concepts</span></div>
      <div class="library-controls"><label class="library-search">${icon('search',18)}<span class="sr">Search concepts and sources</span><input type="search" id="source-q" placeholder="Search concepts or organizations…"></label>
      <label class="filter-label"><span class="sr">Filter by topic</span><select id="source-filter"><option>All topics</option>${topics.map(t=>`<option>${esc(t)}</option>`).join('')}</select>${icon('down',15)}</label></div>
      <div id="source-results"></div></section>`;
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
    options = [];
    optionIndex = -1;
    const nav = page === 'play' ? 'practice' : page;
    document.querySelectorAll('[data-nav]').forEach(el => {
      if (el.dataset.nav === nav) el.setAttribute('aria-current', 'page');
      else el.removeAttribute('aria-current');
    });
    if (page === 'practice') main.innerHTML = practiceHome();
    else if (page === 'questions') main.innerHTML = questionsHome();
    else if (page === 'sources') {
      main.innerHTML = library();
      showSources();
    } else main.innerHTML = game();
    if (!storageAvailable) main.insertAdjacentHTML('beforeend',
      '<p role="status">Progress lasts for this visit because browser storage is unavailable.</p>');
    document.title =
      `${{daily:'Daily round',play:'Practice round',practice:'Practice',questions:'Clinic Q&A',sources:'Sources'}[page]} · Little Rounds`;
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
    field.setAttribute('aria-expanded', 'false');
    field.removeAttribute('aria-activedescendant');
  }

  function suggest() {
    const field = $('#answer-field'),
      list = $('#answer-list'),
      q = field.value.trim();
    if (!q) {
      closeOptions();
      return;
    }
    options = rounds.matches(q);
    optionIndex = -1;
    field.removeAttribute('aria-activedescendant');
    list.innerHTML = options.length ? options.map((c, i) =>
      `<li id="opt-${i}" data-option="${i}" role="option" aria-selected="false"><strong>${esc(c.answer)}</strong><small>${esc(c.category)}</small></li>`
      ).join('') : '<li class="no-match" role="presentation">No matching terms. Try another name.</li>';
    list.hidden = false;
    field.setAttribute('aria-expanded', 'true');
    say(`${options.length} matching answers`);
  }

  function choose(index) {
    if (!options[index]) return;
    const field = $('#answer-field');
    field.value = options[index].answer;
    closeOptions();
    field.focus();
  }

  function problem(message) {
    $('#form-error').textContent = message;
    const field = $('#answer-field');
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', 'form-error');
    field.focus();
  }

  function act(id) {
    // Reload persisted changes first, including actions in another tab.
    const before = current,
      originalDay = today;
    if (storageAvailable) {
      const saved = read();
      const round = page === 'play' ? saved.practice : saved.daily[today];
      if (round && (JSON.stringify(round) !== JSON.stringify(before))) {
        state = saved;
        render();
        say('Progress updated from another tab. Review the round before continuing.');
        return;
      }
    }
    if (originalDay !== rounds.dayKey() && page === 'daily') {
      render();
      say('A new daily round is ready.');
      return;
    }
    if (!rounds.addAction(current, id)) return;
    if (page === 'play' && rounds.done(current)) state.completedPractice++;
    save();
    render();
    if (rounds.done(current)) {
      $('#result-heading').focus();
      say(rounds.won(current) ? 'Correct. Round solved.' : 'Round complete. The answer is available.');
    } else {
      const msg = id === null ? 'Clue skipped.' : 'That guess is incorrect.';
      const i = rounds.revealed(current);
      say(`${msg} Clue ${i}. ${puzzle.clues[i-1].text}`);
      $('#answer-field').focus({
        preventScroll: true
      });
      if (window.matchMedia?.('(max-width: 760px)').matches) document.querySelector('.active-clue')
        ?.scrollIntoView({
          block: 'center'
        });
    }
  }

  function startPractice(topic) {
    const available = pool(topic);
    let choices = available.filter(c => !state.seen.includes(c.id));
    if (!choices.length) {
      state.seen = state.seen.filter(id => !available.some(c => c.id === id));
      choices = available.filter(c => c.id !== state.practice?.id);
      if (!choices.length) choices = available;
    }
    if (!choices.length) return;
    const chosen = choices[Math.floor(Math.random() * choices.length)];
    state.practice = {
      id: chosen.id,
      actions: []
    };
    state.seen.push(chosen.id);
    state.topic = topic;
    save();
    go('play');
    window.scrollTo(0, 0);
    say('New practice round.');
  }

  function dialog(title, contents) {
    $('#dialog-content').innerHTML =
      `<div class="dialog-head"><h2 id="dialog-title">${esc(title)}</h2><button class="close-btn" aria-label="Close dialog" data-action="close">${icon('x',19)}</button></div>${contents}`;
    if (!overlay.open) overlay.showModal();
  }

  function help() {
    dialog('How to play',
      `<p>In the daily puzzle, name the condition, finding, assessment or treatment behind the case.</p><ol class="rules"><li><b>Read the first clue.</b><span>Type a name or abbreviation and choose your guess.</span></li><li><b>Stuck?</b><span>Skip a clue or try an answer. Either uses one of your five attempts.</span></li><li><b>Make the clinical call.</b><span>After the answer, try a question about that case. You can also play these on their own in Clinic Q&amp;A.</span></li></ol><p class="modal-note">The daily puzzle changes at local midnight. Clinic Q&amp;A is separate from your daily score.</p><button class="primary" data-action="close">Got it</button>`
      );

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
      problem(input.value.trim() ? 'Choose a matching term from the suggestions.' :
        'Enter a name or abbreviation first.');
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
      $('#form-error').textContent = '';
      e.target.removeAttribute('aria-invalid');
      e.target.removeAttribute('aria-describedby');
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
  document.addEventListener('focusout', e => {
    if (e.target.id === 'answer-field' && !e.relatedTarget?.closest('.combo')) closeOptions();
  });
  document.addEventListener('pointerdown', e => {
    if (e.target.closest('[data-option]')) e.preventDefault();
  });
  let pendingTopic = '';
  document.addEventListener('click', e => {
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
    const topic = e.target.closest('[data-topic]')?.dataset.topic;
    if (topic) {
      if (state.practice && !rounds.done(state.practice) && state.practice.actions.length) {
        pendingTopic = topic;
        dialog('Start a new practice round?',
          `<p>This replaces your unfinished practice round.</p><div class="modal-actions"><button class="secondary" data-action="close">Keep current round</button><button class="primary" data-action="replace-practice">Start new round</button></div>`
          );
      } else startPractice(topic);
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
        `<p>This uses your final attempt and opens the explanation and references.</p><div class="modal-actions"><button class="secondary" data-action="close">Keep playing</button><button class="primary" data-action="finish">Reveal answer</button></div>`
        );
      else act(null);
    }
    if (action === 'finish') {
      overlay.close();
      act(null);
    }
    if (action === 'share') copyResult();
    if (action === 'open-practice') go('practice');
    if (action === 'next-practice') startPractice(state.topic);
    if (action === 'replace-practice') {
      overlay.close();
      startPractice(pendingTopic);
    }
    if (action === 'resume') go('play');
    if (e.target === overlay) {
      const b = overlay.getBoundingClientRect();
      if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) overlay
        .close();
    }
  });
  window.addEventListener('hashchange', render);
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
