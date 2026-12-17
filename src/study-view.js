/* Reuse the Clinic question and the Practice puzzle for every route to an item. */
window.createStudyViews = function createStudyViews(deps) {
  'use strict';
  const { study, rounds, esc, icon, questionSets, questionPool, choicesPanel, sourceLinks, finalQuestion } = deps;
  const titles = {
    archive: 'Daily archive', bookmarks: 'Bookmarks', review: 'Review mistakes',
    sessions: 'Question sessions', session: 'Question session'
  };
  const pageSize = 8;
  let limit = pageSize;
  const back = '<a class="text-btn" href="#practice">Back to Practice</a>';
  const header = (title, description) =>
    `<header class="page-heading"><h1>${esc(title)}</h1><p>${description}</p></header>`;
  const question = id => rounds.byId.get(id) || rounds.questions.find(item => item.id === id);

  function active() {
    const session = study.data.session;
    return session && session.index < session.ids.length;
  }

  function resume() {
    const { session } = study.data;
    if (!session) return '';
    const label = active() ? `Resume session · Question ${session.index + 1} of ${session.ids.length}` : 'View last session summary';
    return `<a class="resume-session" href="#session">${label}${icon('arrow')}</a>`;
  }

  function links() {
    return `<nav class="study-links" aria-label="More ways to practice">
      <a href="#sessions">Question sessions</a>
      <a href="#review">Review mistakes</a>
      <a href="#bookmarks">Bookmarks</a>
      <a href="#archive">Daily archive</a>
    </nav><div id="session-link">${resume()}</div>`;
  }

  function bookmark(kind, id) {
    const saved = study.data[kind].includes(id);
    const noun = kind === 'cases' ? 'case' : 'question';
    return `<button type="button" class="text-btn bookmark" data-action="bookmark" data-kind="${kind}" data-case="${esc(id)}"
      aria-pressed="${saved}">${icon('bookmark')}<span>${saved ? 'Bookmarked' : 'Bookmark ' + noun}</span></button>`;
  }

  function refreshBookmark(button) {
    const { kind, case: id } = button.dataset;
    const saved = study.data[kind].includes(id);
    button.setAttribute('aria-pressed', String(saved));
    button.lastChild.textContent = saved ? 'Bookmarked' : kind === 'cases' ? 'Bookmark case' : 'Bookmark question';
  }

  function archive(state, today) {
    const entries = rounds.archive(today, state.daily, limit + 1);
    const current = state.daily[today]?.id || rounds.dailyCase(today).id;
    const dates = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const rows = entries.slice(0, limit).map(({ date, item, played }, index) => {
      const label = `Daily #${rounds.dailyNumber(date)} · ${dates.format(new Date(date + 'T12:00:00'))}`;
      const action = current === item.id && !rounds.done(state.daily[today] || {actions: []})
        ? '<a href="#daily">Play today’s case first</a>'
        : `<button type="button" data-action="pick-practice" data-case="${item.id}" id="past-${index}">
            <strong>${label}</strong><span>${esc(item.question)}</span><small>${played ? 'Completed · Play again' : 'Play in Practice'}</small></button>`;
      return `<li>${action}</li>`;
    });
    return header(titles.archive, 'Play a past round in Practice. Your Daily score and streak stay the same.') +
      (rows.length ? `<ul class="browse-results archive-list" role="list">${rows.join('')}</ul>`
        : '<p>Tomorrow you’ll find today’s round here. <a href="#daily">Play the Daily round</a></p>') +
      (entries.length > limit ? '<button type="button" class="text-btn" data-action="more-study">Show earlier rounds</button>' : '');
  }

  function collection(bookmarks, state, answers, protectedId) {
    const visible = id => id !== protectedId;
    const caseIds = bookmarks ? study.data.cases : study.missedCases(state).filter(visible)
      .filter(id => id !== state.practice?.id || rounds.complete(state.practice));
    const cases = caseIds.map(question);
    const pool = questionPool('all');
    const available = new Map(pool.map(item => [item.id, item]));
    const questions = bookmarks ? study.data.questions.map(id => available.get(id)).filter(Boolean)
      : pool.filter(item => study.priority(item, answers) === 0);
    return { cases, questions };
  }

  // Keep the long clinical narrative inside the question and its expanded review.
  function decisionLabel(item) {
    if (!item.clues) return item.question;
    const ask = finalQuestion(item.followup.prompt);
    return ask ? `${item.answer} · ${ask.segment.trim()}` : item.followup.prompt;
  }

  function itemList(items, kind, bookmarks, state, protectedId) {
    const cases = kind === 'cases';
    if (!items.length) return '';
    const heading = cases ? 'Puzzles' : 'Clinical decisions';
    const rows = items.slice(0, limit).map((item, index) => {
      const label = esc(cases ? item.question : decisionLabel(item));
      const resume = state.practice?.id === item.id && !rounds.complete(state.practice);
      const action = !cases ? 'Try this question' : item.id === protectedId ? 'Open Daily round'
        : resume ? 'Resume practice round' : 'Play in Practice';
      return `<li><button type="button" data-action="${cases ? 'pick-practice' : 'single-question'}"
        data-case="${item.id}" id="${kind}-${index}">${label}
        <small>${action}</small></button>
        ${bookmarks ? `<button type="button" class="remove-bookmark" aria-label="Remove bookmark for ${label}"
          data-action="remove-bookmark" data-kind="${kind}" data-case="${item.id}">${icon('x')}</button>` : ''}</li>`;
    });
    return `<section class="study-list"><h2>${heading} (${items.length})</h2>
      <ul class="browse-results" role="list">${rows.join('')}</ul></section>`;
  }

  function library(isSaved, state, answers, protectedId) {
    const { cases, questions } = collection(isSaved, state, answers, protectedId);
    const total = cases.length + questions.length;
    const withheld = isSaved && questions.length < study.data.questions.length;
    const short = Math.min(questions.length, 20);
    const text = isSaved
      ? 'Replay a puzzle or try a question again. Bookmarks stay in this browser.'
      : 'Try a missed decision or a puzzle you didn’t solve. Each one leaves this list when you get it right.';
    const empty = isSaved
      ? 'Bookmark a case or question as you play to find it here.'
      : 'No mistakes to review right now. Try a few clinic questions to keep practicing.';
    const start = short > 1 ? `<button type="button" class="primary" data-action="study-list">Practice ${short} questions</button>` : '';
    return header(isSaved ? titles.bookmarks : titles.review, total || withheld ? text : empty) +
      (withheld ? '<p class="source-count">Questions that could reveal an unfinished puzzle stay hidden until you identify the answer.</p>' : '') +
      (total ? start + itemList(questions, 'questions', isSaved, state, protectedId) + itemList(cases, 'cases', isSaved, state, protectedId)
        : '<a class="primary" href="#questions">Open Clinic Q&amp;A</a>') +
      (Math.max(cases.length, questions.length) > limit
        ? '<button type="button" class="text-btn" data-action="more-study">Show more</button>' : '');
  }

  function setup() {
    const sets = ['all', ...Object.keys(questionSets).filter(id => id !== 'all')];
    return header(titles.sessions, 'Practice clinical decisions and see a summary at the end. Missed questions come first, then new ones.') +
      `<div id="session-link">${resume()}</div>` +
      `<div class="picker-fields session-setup">
        <label for="session-set">Question set<select name="session-set" id="session-set">${sets.map(id =>
          `<option value="${id}">${esc(questionSets[id])}</option>`).join('')}</select></label>
        <fieldset><legend>Number of questions</legend>
          ${[5, 10, 20].map(n => `<label><input type="radio" name="length" value="${n}" ${n === 5 ? 'checked' : ''}>${n}</label>`).join('')}
        </fieldset>
        <p id="session-size" class="source-count" role="status"></p>
        <button type="button" class="primary" data-action="start-session">Start session</button>
      </div>`;
  }

  function sizes() {
    const set = document.querySelector('#session-set').value;
    const count = questionPool(set).length;
    const radios = [...document.querySelectorAll('input[name="length"]')];
    for (const radio of radios) radio.disabled = Number(radio.value) > count;
    if (radios.some(radio => radio.disabled && radio.checked)) radios[0].checked = true;
    document.querySelector('#session-size').textContent = `${questionSets[set]} · ${count} questions available`;
  }

  function summary(session) {
    const wrong = mistakes(session);
    const count = session.ids.length;
    const rows = session.ids.map((id, index) => {
      const item = question(id);
      const q = item.followup;
      const pick = session.picks[index];
      return `<details class="recap session-result"><summary><span>
        <strong class="${pick === q.correct ? 'right' : 'miss'}">${pick === q.correct ? 'Correct' : 'Incorrect'}</strong>
        ${esc(decisionLabel(item))}</span></summary>
        <p>${esc(q.prompt)}</p>
        ${pick !== q.correct ? `<p><strong>Your answer</strong> ${esc(q.options[pick])}</p>
          <p>${esc(rounds.learning[id]?.reasons?.[pick] || '')}</p>` : ''}
        <p><strong>Correct answer</strong> ${esc(q.options[q.correct])}</p><p>${esc(q.rationale)}</p>
        ${sourceLinks([item.sources[q.source]], true)}
        ${bookmark('questions', id)}
      </details>`;
    });
    return header('Session complete', `You got ${count - wrong.length} of ${count} correct. Open a question to review the reasoning.`) +
      `<div class="result-actions">${wrong.length ? '<button class="primary" type="button" data-action="retry-misses">Retry missed questions</button>' : ''}
        <a href="#sessions" class="${wrong.length ? 'secondary' : 'primary'}">New session</a></div>` + rows.join('');
  }

  function mistakes(session) {
    return session.ids.filter((id, index) => question(id).followup.correct !== session.picks[index]);
  }

  function run(protectedId) {
    const { session } = study.data;
    if (!session) return setup();
    const { ids, index } = session;
    if (ids.includes(protectedId)) {
      return header('Session paused', 'One of these questions is now part of today’s Daily round. Identify the answer there to continue without spoilers.') +
        '<a href="#daily" class="primary">Open Daily round</a>';
    }
    if (index === ids.length) return summary(session);
    return `<header class="session-top"><h1>Question ${index + 1} of ${ids.length}</h1><a class="text-btn" href="#practice">Pause session</a></header>
      ${choicesPanel(question(ids[index]), session)}`;
  }

  function page(name, state, today, answers, protectedId) {
    const content = name === 'archive' ? archive(state, today)
      : name === 'session' ? run(protectedId)
      : name === 'sessions' ? setup()
      : library(name === 'bookmarks', state, answers, protectedId);
    return content + (name === 'session' && active() && !study.data.session.ids.includes(protectedId) ? '' : `<div class="study-back">${back}</div>`);
  }

  function related(item, asPuzzle, answers, exclude, missed) {
    const candidates = (rounds.learning[item.id]?.related || []).filter(id => !exclude.includes(id))
      .map(question).filter(Boolean);
    const score = target => asPuzzle && missed.includes(target.id) ? -1 : study.priority(target, answers);
    const best = candidates.sort((a, b) => score(a) - score(b))[0];
    if (!best) return '';
    return `<section class="related"><h2>${asPuzzle ? 'Related puzzle' : 'Related question'}</h2>
      <button type="button" data-action="${asPuzzle ? 'pick-practice' : 'single-question'}" data-case="${best.id}">
        <span>${esc(asPuzzle ? best.question : best.followup.prompt)}</span>${icon('arrow', 20)}</button></section>`;
  }

  return {
    titles, active, resume, links, bookmark, refreshBookmark, page, sizes, collection, related, mistakes,
    reset() { limit = pageSize; },
    more() { const start = limit; limit += pageSize; return start; }
  };
};
