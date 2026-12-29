// A minimal host for running the published page's actual scripts in Node.
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = readFileSync(process.env.LITTLE_ROUNDS_HTML || path.join(__dirname, '..', 'index.html'), 'utf8');
const catalog = html.match(/<script id="case-data" type="application\/json">([\s\S]+?)<\/script>/)[1];
const scripts = [...html.matchAll(/<script>([\s\S]+?)<\/script>/g)].map(match => match[1]);

function openGame(storage = new Map(), hash = '', catalogText = catalog, today = '2026-12-06') {
  const elements = new Map();
  const handlers = {};
  const windowHandlers = {};
  const viewportHandlers = {};
  const location = { hash };

  class Element {
    constructor(id) {
      this.id = id;
      this.value = '';
      this.dataset = {};
      this.attrs = {};
      this.style = {};
      this.open = false;
      this.hidden = false;
      this.html = '';
    }
    set innerHTML(value) {
      this.html = value;
      for (const [, id] of value.matchAll(/\bid="([^"]+)"/g)) {
        elements.set('#' + id, new Element(id));
      }
    }
    get innerHTML() { return this.html; }
    setAttribute(name, value) { this.attrs[name] = value; }
    removeAttribute(name) { delete this.attrs[name]; }
    showModal() { this.open = true; }
    close() { this.open = false; }
    insertAdjacentHTML(_, value) { this.html += value; }
    after() {}
    before() {}
    focus() {}
    select() {}
    scrollIntoView() {}
    getBoundingClientRect() { return this.rect || { top: 100, bottom: 140, height: 40 }; }
    querySelectorAll() { return []; }
    closest(selector) {
      if (selector === '[data-option]' && this.dataset.option !== undefined) return this;
      if (selector === '[data-action]' && this.dataset.action !== undefined) return this;
      const inCombo = this.id === 'answer-field' || this.dataset.option !== undefined;
      if (selector === '.combo' && inCombo) return element('.combo');
      if (selector === '.answer-panel' && (inCombo || this.id === 'guess-form button' ||
          ['skip', 'skip-puzzle'].includes(this.dataset.action))) return element('.answer-panel');
      return null;
    }
  }

  function element(selector) {
    if (!elements.has(selector)) elements.set(selector, new Element(selector.slice(1)));
    return elements.get(selector);
  }

  element('#case-data').textContent = catalogText;
  const navs = Array.from(html.matchAll(/<a\b[^>]*\bdata-nav="([^"]+)"/g), ([, nav]) => {
    const link = new Element(nav);
    link.dataset.nav = nav;
    return link;
  });
  const document = {
    body: element('body'),
    // The Guide link exists in the hosted HTML only.
    querySelector: selector => selector === '.home-guide > a' ? null : element(selector),
    querySelectorAll: selector => selector === '[data-nav]' ? navs : [],
    addEventListener: (name, fn) => { handlers[name] = fn; }
  };
  const window = {
    document,
    innerHeight: 800,
    scrollY: 0,
    visualViewport: {
      offsetTop: 0, height: 800,
      addEventListener: (name, fn) => { viewportHandlers[name] = fn; }
    },
    scrollTo() {},
    addEventListener: (name, fn) => { windowHandlers[name] = fn; }
  };
  // A fixed local noon keeps the scenarios reproducible in every time zone.
  class GameDate extends Date {
    constructor(...args) { super(...(args.length ? args : [today + 'T12:00:00'])); }
  }
  const context = vm.createContext({
    window, document, location, Date: GameDate, setInterval() {},
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      removeItem: key => storage.delete(key),
      setItem: (key, value) => storage.set(key, value)
    }
  });
  for (const script of scripts) vm.runInContext(script, context);

  function click(targets) {
    handlers.click({ target: { closest: selector => targets[selector] || null } });
  }
  function navigate(page) {
    location.hash = '#' + page;
    windowHandlers.hashchange();
  }
  function field(event, id, value) {
    const target = element('#' + id);
    target.value = value;
    handlers[event]({ target });
  }
  function blurAnswer(relatedTarget = null) {
    handlers.focusout({ target: element('#answer-field'), relatedTarget });
  }
  function tapSuggestion(index) {
    const list = element('#answer-list');
    const tag = [...list.innerHTML.matchAll(/<button\b[^>]*>/g)]
      .map(match => match[0]).find(button => button.includes('data-option="' + index + '"'));
    const id = tag?.match(/\bid="([^"]+)"/)?.[1];
    const target = elements.get('#' + id);
    if (list.hidden || !target || !/\btype="button"/.test(tag)) {
      throw new Error('Expected a visible, non-submitting suggestion button');
    }
    target.dataset.option = String(index);
    handlers.pointerdown?.({ target, pointerType: 'touch', preventDefault() {} });
    blurAnswer();
    if (!list.hidden) handlers.click({ target });
  }
  return {
    study: window.createStudy(window.Rounds, () => {}),
    rounds: window.Rounds, storage, element, navigate, blurAnswer, tapSuggestion,
    pointerDown: target => handlers.pointerdown({ target, pointerType: 'touch' }),
    clickElement: target => handlers.click({ target }),
    viewportChange: (event, values) => {
      Object.assign(window.visualViewport, values);
      viewportHandlers[event]?.();
    },
    reload: () => openGame(storage, location.hash, catalogText, today),
    page: () => element('#main').innerHTML,
    currentNav: () => navs.filter(link => link.attrs['aria-current'] === 'page').map(link => link.dataset.nav),
    saved: () => JSON.parse(storage.get('little-rounds-v1')),
    answers: () => JSON.parse(storage.get('little-rounds-questions-v1')),
    input: (id, value) => field('input', id, value),
    change: (id, value) => field('change', id, value),
    submit: () => handlers.submit({ target: element('#guess-form'), preventDefault() {} }),
    key: key => handlers.keydown({ target: element('#answer-field'), key, preventDefault() {} }),
    action: (action, id) => click({ '[data-action]': { dataset: { action } }, '[data-case]': { dataset: { case: id } } }),
    pick: (id, index) => click({ '[data-clinic-option]': { dataset: { case: id, clinicOption: String(index) } } }),
    practice: (topic = 'Mixed practice') => {
      click({ '[data-topic]': { dataset: { topic } } });
      windowHandlers.hashchange();
    }
  };
}

module.exports = { html, catalog: JSON.parse(catalog), openGame };
