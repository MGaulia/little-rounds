const { test, expect } = require('@playwright/test');
const { AxeBuilder } = require('@axe-core/playwright');

async function checkScreen(page, label) {
  await test.step(label, async () => {
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const issues = result.violations.map(rule => ({
      id: rule.id, help: rule.help, targets: rule.nodes.map(node => node.target)
    }));
    expect(issues, label).toEqual([]);
  });
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-14T20:00:00Z'));
});

async function openAnkleCase(page) {
  // Keep the same case even when an addition changes the daily rotation.
  await page.addInitScript(() => {
    const key = 'little-rounds-v1';
    if (!localStorage.getItem(key)) {
      const daily = { '2026-12-14': { id: 'lateral-ankle-sprain', actions: [] } };
      localStorage.setItem(key, JSON.stringify({ daily }));
    }
  });
  await page.goto('/#daily');
}

test('Daily places the question by the field and the clues below the story at both text sizes', async ({ page }) => {
  await openAnkleCase(page);
  const header = page.getByRole('banner');
  await expect(header.locator('.st-brand')).toBeVisible();
  await expect(header.locator('.brand-context')).toBeHidden();
  await expect(header.locator('#round-progress')).toBeHidden();
  await expect(header.locator('[data-nav=daily]')).toHaveAttribute('aria-current', 'page');
  await expect(header.getByRole('button', { name: 'Bookmark case' })).toBeVisible();
  await expect(header.locator('#menu-toggle')).toBeVisible();
  const lead = page.locator('.lead p');
  const question = page.locator('#case-title label');
  const field = page.getByRole('combobox');
  const clue = page.locator('#current-clue');
  await expect(question).toHaveText('Which ankle injury fits the findings?');
  await expect(field).toHaveAccessibleName(await question.innerText());
  await expect(field).toHaveAccessibleDescription(/abbreviation.*5 attempts left/);
  const story = await page.evaluate(() => Rounds.byId.get('lateral-ankle-sprain').question);
  expect(await lead.innerText() + ' ' + await question.innerText()).toBe(story);
  const readSize = await lead.evaluate(el => getComputedStyle(el).fontSize);
  await expect(lead).toHaveCSS('font-weight', '400');
  await expect(clue).toHaveCSS('font-size', readSize);
  await expect(field).toHaveCSS('font-size', readSize);
  await expect(page.getByRole('button', { name: 'Next clue' })).toHaveCSS('font-size', readSize);
  const size = await question.evaluate(el => parseFloat(getComputedStyle(el).fontSize));
  expect(size).toBeGreaterThan(parseFloat(readSize));
  await expect(question).toHaveCSS('font-weight', '680');
  const order = await page.locator('.lead, #current-clue, #case-title, #answer-field, .skip-line')
    .evaluateAll(rows => rows.map(el => el.id || el.className));
  expect(order).toEqual(['lead', 'current-clue', 'case-title', 'answer-field', 'skip-line']);

  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  expect(await question.evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThan(size);
  await checkScreen(page, 'enlarged opening question');
});

test('splitting a Daily case or follow-up never loses clinical details or leaves an empty panel', async ({ page }) => {
  await page.goto('/#daily');
  const issues = await page.evaluate(() => {
    const date = Rounds.dayKey();
    const key = 'little-rounds-v1';
    const issues = [];
    function show(round, selector, expected) {
      localStorage.setItem(key, JSON.stringify({ daily: { [date]: round } }));
      window.dispatchEvent(new StorageEvent('storage', { key }));
      const context = document.querySelector('.lead')?.textContent.trim();
      const question = document.querySelector(selector)?.textContent.trim();
      const text = context ? context + ' ' + question : question;
      if (text !== expected || context === '') issues.push({ id: round.id, selector, text, expected });
    }
    for (const { id, question, followup } of Rounds.cases) {
      show({ id, actions: [] }, '#case-title label', question);
      show({ id, actions: [id], followupAnswer: null }, '#clinic-prompt', followup.casePrompt || followup.prompt);
    }
    return issues;
  });
  expect(issues).toEqual([]);
});

test('a correct guess pauses for recognition and a reload resumes at the follow-up', async ({ page }) => {
  await openAnkleCase(page);
  const field = page.getByRole('combobox');
  await field.fill('ankle');
  await expect(page.getByRole('option').first()).toHaveText(/ankle sprain/i);
  await expect(page.getByRole('option').first().locator('mark')).toHaveText(/^ankle$/i);
  await field.press('Escape');
  await expect(page.getByRole('listbox')).toBeHidden();
  await field.fill('Lateral ankle sprain');
  await page.getByRole('button', { name: 'Guess', exact: true }).click();
  const heading = page.locator('#result-heading');
  const fireworks = page.locator('.round-fireworks');
  await expect(heading).toHaveText('Correct!');
  await expect(heading).toBeFocused();
  await expect(heading).toHaveAccessibleDescription(/Lateral ankle sprain/);
  await expect(heading).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#identified-answer')).toHaveText('Lateral ankle sprain');
  await expect(page.locator('#identification')).toContainText('Identified in 1 of 5');
  await expect(page.locator('.scoreline')).toHaveText('Solved in 1 of 5');
  await expect(page.locator('.scoreline')).toBeInViewport({ ratio: 1 });
  await expect(fireworks).toHaveAttribute('aria-hidden', 'true');
  expect(await fireworks.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  await expect(page.locator('#clinic-prompt, .clinic-choice')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Continue to follow-up' })).toBeVisible();
  await checkScreen(page, 'solved with reduced motion');

  await page.reload();
  await expect(fireworks).toHaveCount(0);
  const prompt = page.locator('#clinic-prompt');
  const context = page.locator('.round-pending .lead p');
  await expect(prompt).toBeFocused();
  await expect(prompt).toBeInViewport({ ratio: 1 });
  await expect(prompt).toHaveAccessibleDescription(await context.innerText());
  const followup = await page.evaluate(() => Rounds.byId.get('lateral-ankle-sprain').followup);
  expect(await context.innerText() + ' ' + await prompt.innerText()).toBe(followup.casePrompt || followup.prompt);
  await expect(page.locator('.clinic-choice .choice-body')).toHaveText(followup.options);
  await expect(heading).toHaveText('Lateral ankle sprain');
  await expect(heading).not.toHaveClass(/\bsr\b/);
  await expect(heading).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#identification')).toContainText('Identified in 1 of 5');
  await expect(page.locator('#round-progress')).toBeHidden();
  await expect(page.locator('.scoreline, .player')).toHaveCount(0);
  await checkScreen(page, 'resumed');
  await answerDecision(page, true);
  await expect(heading).toHaveText('Follow-up correct!');
  await expect(heading).toBeFocused();
  await expect(page.locator('#followup-step.solved')).toHaveText('Follow-up');
  await expect(page.locator('#picked-answer, .round-fireworks')).toHaveCount(0);
  await expect(page.locator('[data-action=share]')).toBeVisible();
  await checkScreen(page, 'completed');
});

test('Continue keeps the answer available to screen readers and Home restores it on resume', async ({ page }) => {
  await openAnkleCase(page);
  const field = page.getByRole('combobox');
  await field.fill('Lateral ankle sprain');
  await field.press('Enter');
  await page.getByRole('button', { name: 'Continue to follow-up' }).press('Enter');
  const answer = page.getByRole('heading', { name: 'Lateral ankle sprain', exact: true });
  await expect(answer).toHaveClass(/\bsr\b/);
  await expect(page.locator('#clinic-prompt')).toBeFocused();
  await page.locator('.st-brand').press('Enter');
  await page.getByRole('link', { name: 'Resume round' }).press('Enter');
  await expect(answer).not.toHaveClass(/\bsr\b/);
  await expect(answer).toBeVisible();
  await expect(page.locator('#clinic-prompt')).toBeFocused();
  await expect(page.locator('.round-fireworks')).toHaveCount(0);
});

test('Practice keeps the guessing area clear and moves round tools to the header', async ({ page }) => {
  await page.addInitScript(() => {
    const practice = { id: 'pediatric-trigger-thumb', actions: [] };
    localStorage.setItem('little-rounds-v1', JSON.stringify({ practice }));
  });
  await page.goto('/#play');
  const header = page.getByRole('banner');
  const main = page.getByRole('main');
  const field = page.getByRole('combobox', { name: 'Name the condition' });
  await expect(main.locator('#case-title')).toContainText('When my toddler opens their hand');
  await expect(header.locator('.brand-context')).toHaveText('Mixed practice');
  await expect(header.locator('#round-progress [aria-current=step]')).toContainText('Identify');
  await expect(header.locator('#followup-step')).toContainText('Follow-up');
  await expect(main).not.toContainText(/Identify the answer|Case follow-up|The first clue is free|How to play|Bookmark case|Skip this puzzle/);
  await expect(field).toHaveAccessibleDescription(/abbreviation/i);
  await expect(page.getByRole('button', { name: 'Next clue' })).toHaveAccessibleDescription(/5 attempts left/);
  // The descriptions remain available to assistive technology without taking up a line.
  await expect(page.locator('#answer-format')).toBeHidden();
  await expect(page.locator('#skip-cost')).toBeHidden();
  await checkScreen(page, 'first practice clue');

  const bookmark = header.getByRole('button', { name: 'Bookmark case' });
  await bookmark.click();
  await field.fill('trigger');
  await field.press('Escape');
  const toggle = header.locator('#menu-toggle');
  await toggle.click();
  await expect(header.locator('[data-action=case-notes]')).toHaveCount(0);
  await header.getByRole('button', { name: 'How to play' }).click();
  await expect(page.getByRole('dialog', { name: 'How to play' })).toContainText('The first clue is free.');
  await page.keyboard.press('Escape');
  await expect(toggle).toBeFocused();
  await toggle.click();
  await header.getByRole('button', { name: 'Skip this puzzle' }).click();
  await page.getByRole('button', { name: 'Keep playing' }).click();
  await expect(field).toHaveValue('trigger');
  await field.fill('trigger thumb');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  // Sample in the submit task so short animations cannot finish during a test round trip.
  const count = await page.locator('#guess-form').evaluate(form => {
    form.requestSubmit();
    return document.querySelector('.round-fireworks').getAnimations({ subtree: true }).length;
  });
  expect(count).toBeGreaterThan(0);
  await expect(page.locator('#result-heading')).toBeFocused();
  await expect(page.locator('#identified-answer')).toHaveText('Pediatric trigger thumb');
  await expect(page.locator('#clinic-prompt')).toHaveCount(0);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Continue to follow-up' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#clinic-prompt')).toBeFocused();
  await expect(page.locator('.round-fireworks')).toHaveCount(0);
  await expect(header.locator('#followup-step')).toHaveAttribute('aria-current', 'step');
  await expect(header.locator('#round-bookmark .bookmark')).toHaveAttribute('aria-pressed', 'true');
  await toggle.click();
  await expect(header.getByRole('button', { name: /Case notes/ })).toBeVisible();
});

test('Practice shows the missed choice before the best answer and keeps sources in Case notes', async ({ page }) => {
  await page.addInitScript(() => {
    const practice = { id: 'adolescent-hallux-valgus', actions: [] };
    if (!localStorage.getItem('little-rounds-v1')) {
      localStorage.setItem('little-rounds-v1', JSON.stringify({ practice }));
    }
  });
  await page.goto('/#play');
  const field = page.getByRole('combobox');
  await field.fill('Adolescent hallux valgus');
  await field.press('Enter');
  await expect(page.locator('#result-heading')).toHaveText('Correct!');
  await page.getByRole('button', { name: 'Continue to follow-up' }).click();
  const { question, choice, feedback, source } = await page.evaluate(() => {
    const item = Rounds.byId.get('adolescent-hallux-valgus');
    return {
      question: item.followup.casePrompt,
      choice: item.followup.options[1],
      feedback: Rounds.learning[item.id].reasons[1],
      source: item.sources[item.followup.source].url
    };
  });
  await expect(page.locator('#clinic-prompt')).toHaveText(question);
  await expect(page.locator('main')).not.toContainText('Choose an answer to finish');
  await expect(page.locator('main .clinic-choice')).toHaveCount(3);
  expect((await page.locator('#clinic-prompt').boundingBox()).width).toBeLessThanOrEqual(720);
  await expect(page.locator('#round-bookmark .bookmark')).toHaveAccessibleName('Bookmark case');
  await page.locator('#round-bookmark .bookmark').click();
  await expect(page.locator('#round-bookmark .bookmark')).toHaveAttribute('aria-pressed', 'true');
  const toggle = page.locator('#menu-toggle');
  const menu = page.locator('#site-menu');
  const skip = menu.getByRole('button', { name: 'Skip this puzzle' });
  await toggle.press('Enter');
  await skip.click();
  await page.getByRole('button', { name: 'Keep playing' }).click();
  await expect(toggle).toBeFocused();
  await expect(page.locator('#clinic-prompt')).toHaveText(question);

  await page.locator('main .clinic-choice').nth(1).press('Enter');
  const verdict = page.locator('#result-heading');
  const picked = page.locator('#picked-answer');
  await expect(verdict).toHaveText('Follow-up incorrect');
  await expect(verdict).toBeFocused();
  await expect(verdict).toHaveAccessibleDescription(/You chose B.*one size longer/);
  await expect(page.locator('#followup-step.incorrect')).toHaveText('Follow-up');
  await expect(page.locator('#identification.solved')).toBeVisible();
  await expect(page.locator('main')).not.toContainText(/Case notes|Suggest a correction/i);
  await expect(picked).toContainText('You chose B');
  await expect(picked).toContainText(choice);
  expect((await verdict.boundingBox()).y).toBeLessThan((await picked.boundingBox()).y);
  expect((await picked.boundingBox()).y).toBeLessThan((await page.locator('.decision-status').boundingBox()).y);
  await expect(page.locator('.decision-reason')).toHaveText(feedback);
  await expect(page.locator('.decision-status')).toHaveText('Best first step');
  await expect(page.locator('.takeaway')).toContainText('more room across the forefoot');
  await expect(page.locator('#round-bookmark .bookmark')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.review-note')).toBeHidden();
  await expect(page.locator('main .source-links')).toHaveCount(0);
  await checkScreen(page, 'missed follow-up');
  await page.reload();
  await expect(verdict).toHaveText('Follow-up incorrect');
  await expect(picked).toContainText(choice);
  await expect(page.locator('.round-fireworks, main .clinic-choice')).toHaveCount(0);
  await toggle.press('Enter');
  await expect(skip).toHaveCount(0);
  await expect(menu.locator('.review-note')).toContainText('Independent clinical review pending');
  await expect(menu.getByRole('link', { name: /Suggest a correction/ }))
    .toHaveAttribute('href', /template=clinical-correction\.md/);
  await checkScreen(page, 'completed round menu');

  await menu.getByRole('button', { name: /Case notes/ }).press('Enter');
  const notes = page.getByRole('dialog', { name: 'Case notes' });
  await expect(notes).toBeVisible();
  const link = page.locator(`a[href="${source}"]`);
  await expect(link).toHaveCount(1);
  await expect(link).toBeVisible();
  await expect(notes.getByText(/one size longer/).filter({ visible: true })).toHaveCount(1);
  await notes.locator('.answer-review summary').click();
  await expect(notes.locator('#review-prompt')).toHaveText(question);
  await expect(notes.locator('.clinic-choice:disabled')).toHaveCount(3);
  await expect(notes.locator('.choice-why')).toHaveCount(2);
  await checkScreen(page, 'Case notes and answer review');
  await page.keyboard.press('Escape');
  await expect(toggle).toBeFocused();
  await page.getByRole('button', { name: 'Next puzzle' }).click();
  await expect(page.locator('#case-title')).toBeFocused();
  await expect(page.locator('#round-progress [aria-current=step]')).toContainText('Identify');
  await expect(page.locator('#followup-step')).not.toContainText(/correct/i);
  await expect(page.locator('[data-action=case-notes]')).toHaveCount(0);
});

test('a factual correction names the missed value and keeps navigation reachable at 200%', async ({ page }) => {
  await page.addInitScript(() => {
    const practice = { id: 'corrected-age', actions: ['corrected-age'], followupAnswer: null };
    localStorage.setItem('little-rounds-v1', JSON.stringify({ practice }));
  });
  await page.goto('/#play');
  await page.getByRole('button', { name: '24 weeks' }).click();
  await expect(page.locator('.decision-status')).toHaveText('Best answer');
  await expect(page.locator('.takeaway')).toContainText('16 weeks');
  await expect(page.locator('.decision-reason')).toContainText('24 weeks');
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.addStyleTag({ content: 'html {font-size:200%}' });
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1024);
  await page.locator('#menu-toggle').click();
  await page.getByRole('button', { name: 'Navigation and help' }).click();
  await page.getByRole('link', { name: 'Sources', exact: true }).click();
  await expect(page).toHaveURL(/#sources$/);
  await expect(page.locator('#round-progress')).toBeHidden();
  await expect(page.locator('#round-menu')).toBeHidden();
});

test('suggestions keep the clue readable even when the keyboard takes up space', async ({ page, isMobile }) => {
  await openAnkleCase(page);
  await page.evaluate(() => document.fonts.ready);
  const field = page.getByRole('combobox');
  const first = page.getByRole('option').first();
  const clue = page.locator('#current-clue');
  const list = page.getByRole('listbox');
  await field.fill('a');
  for (const height of [page.viewportSize().height, 380]) {
    await page.setViewportSize({ width: page.viewportSize().width, height });
    await expect(clue).toBeInViewport({ ratio: 1 });
    await expect(field).toBeInViewport({ ratio: 1 });
    await expect(first).toBeInViewport({ ratio: 1 });
    const input = await field.boundingBox();
    expect((await list.boundingBox()).y).toBeGreaterThanOrEqual(input.y + input.height);
  }
  await field.press('ArrowUp');
  await expect(page.getByRole('option').last()).toBeInViewport({ ratio: 1 });
  await expect(clue).toBeInViewport({ ratio: 1 });
  await field.press('ArrowDown');
  const choice = await first.innerText();
  if (isMobile) await first.tap();
  else await first.click();
  await expect(field).toHaveValue(choice);
  await expect(list).toBeHidden();
  await expect(page.locator('.clue-list > li')).toHaveCount(1);
});

test('a resumed follow-up brings the question into view at double text size', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openAnkleCase(page);
  const field = page.getByRole('combobox');
  await field.fill('Lateral ankle sprain');
  await field.press('Enter');
  await page.goto('/#home');
  await page.addStyleTag({ content: 'html { font-size: 200% }' });
  await page.locator('.st-launch').click();
  const prompt = page.locator('#clinic-prompt');
  await expect(prompt).toBeFocused();
  await expect(prompt).toBeInViewport();
  expect((await prompt.boundingBox()).y).toBeLessThan(70);
  await page.keyboard.press('Tab');
  await expect(page.locator('.clinic-choice').first()).toBeFocused();
});

test('navigation, search and Clinic recovery remain accessible', async ({ page }) => {
  await page.goto('/');
  await checkScreen(page, 'home');
  await page.locator('.st-launch').click();
  await page.getByRole('button', { name: 'Guess', exact: true }).click();
  await expect(page.getByRole('combobox')).toBeFocused();
  await expect(page.locator('#form-error')).not.toBeEmpty();
  await checkScreen(page, 'invalid guess');

  await page.goto('/#practice');
  await page.locator('.practice-picker > summary').click();
  await page.locator('#practice-search').fill('zzzzzz');
  await expect(page.locator('#practice-count')).toHaveText('No matching cases');
  await checkScreen(page, 'no practice matches');
  await page.locator('[data-action=clear-practice]').click();
  await page.locator('#practice-answers').check();
  await page.locator('#practice-search').fill('GMFM');
  await expect(page.locator('#practice-option-0')).toHaveAttribute('data-case', 'gmfm');

  await page.route('**/clinic-questions.*.json', route => route.abort(), { times: 1 });
  await page.goto('/#questions');
  const retry = page.locator('[data-action=reload-clinic]');
  await expect(retry).toBeVisible();
  await checkScreen(page, 'Clinic failed to load');
  await retry.press('Enter');
  await expect(page.locator('.clinic-choice')).toHaveCount(3);
  await checkScreen(page, 'Clinic loaded');
  const browse = page.locator('.clinic-navigation summary');
  await browse.click();
  await page.locator('#clinic-search').fill('xyzzy');
  await browse.click();
  await expect(page.locator('#clinic-filter-status')).toContainText('No matches');
  await page.locator('#clinic-filter-summary button').click();
  await expect(page.locator('#clinic-filter-summary')).toBeHidden();

  await page.goto('/#sources');
  await page.locator('#source-q').fill('ankle');
  const ankle = page.locator('#source-row-lateral-ankle-sprain');
  await ankle.locator('summary').click();
  await page.locator('#source-q').fill('lateral ankle');
  await expect(ankle).toHaveJSProperty('open', true);
  await page.goto('/#home');
  await page.goBack();
  await expect(ankle).toHaveJSProperty('open', true);
  await checkScreen(page, 'source details');
});

test('enlarged text on a narrow screen still allows keyboard selection', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openAnkleCase(page);
  await page.addStyleTag({ content: 'html { font-size: 200% }' });
  const field = page.getByRole('combobox');
  await field.fill('ankle');
  await field.press('Enter');
  await expect(page.locator('#form-error')).toBeInViewport({ ratio: 1 });
  await field.press('Escape');
  await field.press('ArrowDown');
  const selected = page.locator('[role=option][aria-selected=true]');
  await expect(selected).toBeVisible();
  const choice = await selected.innerText();
  await field.press('Enter');
  await expect(field).toHaveValue(choice);
  await expect(field).toBeFocused();
  await checkScreen(page, 'selected suggestion');
});

test('a different answer type needs confirmation and the new verdict is visible', async ({ page }) => {
  await openAnkleCase(page);
  await page.addStyleTag({ content: 'html { font-size: 200% }' });
  const field = page.getByRole('combobox');
  await field.fill('AFO');
  await field.press('Enter');
  await expect(page.locator('#form-error')).toContainText('Different answer type');
  await expect(page.locator('#form-error')).toBeInViewport({ ratio: 1 });
  await field.fill('Lateral ankle sprain');
  await field.press('Enter');
  await expect(page.locator('.scoreline')).toHaveText('Solved in 1 of 5');
  await expect(page.locator('#result-heading')).toBeInViewport({ ratio: 1 });
  await page.getByRole('button', { name: 'Continue to follow-up' }).click();
  const correct = await page.evaluate(() => Rounds.byId.get('lateral-ankle-sprain').followup.correct);
  await page.locator('.clinic-choice').nth((correct + 1) % 3).click();
  const verdict = page.locator('#result-heading');
  await expect(verdict).toHaveText('Follow-up incorrect');
  await expect(verdict).toBeInViewport({ ratio: 1 });
});

test('a blocked draft save warns next to the field and keeps the round playable', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new DOMException('Storage unavailable', 'QuotaExceededError'); };
  });
  await page.goto('/#daily');
  const field = page.getByRole('combobox');
  await field.focus();
  await field.fill('ankle');
  const warning = page.locator('#storage-warning');
  await expect(warning).toContainText('Keep this tab open');
  await expect(warning).toBeInViewport({ ratio: 1 });
  const answer = await page.evaluate(() => Rounds.dailyCase(Rounds.dayKey()).answer);
  await field.fill(answer);
  await field.press('Enter');
  await expect(page.locator('#identified-answer')).toHaveText(answer);
  await page.getByRole('button', { name: 'Continue to follow-up' }).click();
  await expect(page.locator('#result-heading')).toHaveText(answer);
  await expect(warning).toHaveCount(1);
});

async function answerDecision(page, correct) {
  const id = await page.locator('.clinic-choice').first().getAttribute('data-case');
  const key = await page.evaluate(id =>
    (Rounds.byId.get(id) || Rounds.questions.find(item => item.id === id)).followup.correct, id);
  await page.locator('.clinic-choice').nth(correct ? key : (key + 1) % 3).click();
  await expect(page.locator('#clinic-feedback')).toBeVisible();
  return id;
}

test('an interrupted question session preserves the first result and retries just the miss', async ({ page }) => {
  await page.goto('/#practice');
  await page.getByRole('link', { name: 'Question sessions' }).click();
  const total = await page.evaluate(() => Rounds.byId.size + Rounds.questionIds.length - 1);
  await expect(page.locator('#session-size')).toContainText(`${total} questions`);
  await checkScreen(page, 'session setup');
  await page.locator('[data-action=start-session]').click();
  await expect(page.locator('h1')).toHaveText('Question 1 of 5');
  const missed = await answerDecision(page, false);
  await expect(page.locator('.chosen-answer .choice-why')).not.toBeEmpty();
  await page.locator('.answer-review summary').click();
  await expect(page.locator('.answer-review .choice-why')).toHaveCount(2);
  await page.locator('.bookmark').click();
  await checkScreen(page, 'answered session question');
  await page.getByText('Pause session').click();
  await page.reload();
  await page.locator('.resume-session').click();
  await expect(page.locator('.chosen-answer')).toBeVisible();
  await expect(page.locator('.bookmark')).toHaveAttribute('aria-pressed', 'true');
  const advance = page.locator('[data-action=advance-session]');
  for (let i = 2; i <= 5; i++) {
    await advance.click();
    await expect(page.locator('h1')).toHaveText(`Question ${i} of 5`);
    await answerDecision(page, true);
  }
  await advance.click();
  await expect(page.locator('.page-heading')).toContainText('4 of 5 correct');
  await expect(page.locator('.session-result')).toHaveCount(5);
  await checkScreen(page, 'session summary');
  await page.getByRole('button', { name: 'Retry missed questions' }).click();
  await expect(page.locator('h1')).toHaveText('Question 1 of 1');
  await expect(page.locator('#clinic-feedback')).toHaveCount(0);
  expect(await answerDecision(page, true)).toBe(missed);
  await advance.click();
  await page.goto('/#review');
  await expect(page.locator('main')).toContainText('No mistakes');
  expect(await page.evaluate(id => JSON.parse(localStorage['little-rounds-questions-v1']).answers[id], missed))
    .not.toBe(await page.evaluate(id => JSON.parse(localStorage['little-rounds-study-v1']).latest[id], missed));
  await page.goto('/#bookmarks');
  await expect(page.locator('button[data-action=single-question]')).toHaveAttribute('data-case', missed);
  await page.locator('.remove-bookmark').click();
  await expect(page.locator('.study-list')).toHaveCount(0);
});

test('an archive replay, a related puzzle and a blind review leave Daily untouched', async ({ page }) => {
  await openAnkleCase(page);
  const field = page.locator('#answer-field');
  await field.fill('High ankle sprain');
  await field.press('Enter');
  await field.fill('Lateral ankle sprain');
  await field.press('Enter');
  await page.getByRole('button', { name: 'Continue to follow-up' }).click();
  await answerDecision(page, false);
  const original = await page.evaluate(() => JSON.parse(localStorage['little-rounds-v1']).daily);
  await page.locator('.bookmark').click();
  await page.locator('#menu-toggle').click();
  await page.locator('[data-action=case-notes]').click();
  await page.locator('.round-recap > summary').click();
  await page.locator('.comparisons summary').click();
  await expect(page.locator('.comparisons')).toContainText('This case · Lateral ankle sprain');
  await expect(page.locator('.comparisons')).toContainText('High ankle sprain');
  const related = page.locator('.related button');
  const id = await related.getAttribute('data-case');
  await related.click();
  await expect(page.locator('#answer-field')).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage['little-rounds-v1']).practice.id)).toBe(id);
  await field.fill('draft');
  await page.goto('/#archive');
  await expect(page.locator('#past-0')).toContainText('Dec 13, 2026');
  await checkScreen(page, 'archive');
  await page.locator('#past-0').click();
  await page.getByRole('button', { name: 'Keep current round' }).click();
  await page.locator('#past-0').click();
  await page.getByRole('button', { name: 'Start new round' }).click();
  await expect(page.locator('#case-title')).toBeVisible();
  await page.goto('/#bookmarks');
  await expect(page.locator('.study-list [data-action=pick-practice]')).toHaveAttribute('data-case', 'lateral-ankle-sprain');
  await page.goto('/#review');
  await checkScreen(page, 'review mistakes');
  await page.locator('[data-action=single-question]').click();
  await expect(page.locator('#clinic-feedback')).toHaveCount(0);
  expect(await answerDecision(page, true)).toBe('lateral-ankle-sprain');
  await page.goto('/#daily');
  await expect(page.locator('#result-heading')).toHaveText('Follow-up incorrect');
  expect(await page.evaluate(() => JSON.parse(localStorage['little-rounds-v1']).daily)).toEqual(original);
});

test('session setup survives another tab, avoids unfinished puzzles and warns before replacement', async ({ page, context }) => {
  await page.goto('/#practice');
  await page.evaluate(() => {
    const item = Rounds.byId.get('gmfm');
    localStorage.setItem('little-rounds-v1', JSON.stringify({ practice: { id: item.id, actions: [null] } }));
    localStorage.setItem('little-rounds-questions-v1', JSON.stringify({ answers: { gmfm: (item.followup.correct + 1) % 3 } }));
  });
  await page.reload();
  await page.goto('/#sessions');
  const set = page.locator('#session-set');
  await set.selectOption('assessment');
  await page.locator('input[value="20"]').check();
  const other = await context.newPage();
  await other.clock.setFixedTime(new Date('2026-12-14T20:00:00Z'));
  await other.goto('/#daily');
  await other.locator('[data-action=skip]').click();
  await other.goto('/#practice');
  await expect(set).toHaveValue('assessment');
  await expect(page.locator('input[value="20"]')).toBeChecked();
  await page.locator('[data-action=start-session]').click();
  await expect(other.locator('.resume-session')).toContainText('1 of 20');
  const ids = await page.evaluate(() => JSON.parse(localStorage['little-rounds-study-v1']).session.ids);
  expect(new Set(ids).size).toBe(20);
  expect(ids).not.toContain('gmfm');
  await page.goto('/#sessions');
  await page.addStyleTag({ content: 'html {font-size: 200%}' });
  await page.locator('input[value="10"]').check();
  await page.locator('[data-action=start-session]').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Keep session' }).click();
  await expect(page.locator('.resume-session')).toContainText('1 of 20');
  await page.locator('[data-action=start-session]').click();
  await page.locator('[data-action=replace-session]').click();
  await expect(page.locator('h1')).toHaveText('Question 1 of 10');
  await expect(other.locator('.resume-session')).toContainText('1 of 10');
  await checkScreen(page, 'enlarged session');
  await other.close();
});
