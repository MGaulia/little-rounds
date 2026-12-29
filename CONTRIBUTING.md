# Contributing to Little Rounds

## Report a correction

If a clue could reasonably fit two answers, tell us which clue and which alternative you had in mind. For a change to clinical guidance, include the issuing organization, a direct link, and the section or page that supports the correction. Please use fictional examples and leave out patient details.

[Report a clinical correction](https://github.com/MGaulia/little-rounds/issues/new?template=clinical-correction.md)

Choose a decision a pediatric physiotherapist could face. Describe what the child wants or needs to do and what the physiotherapist can observe, assess, adapt, teach or discuss with the team. When a specialist makes the diagnosis or provides treatment, make each person’s role clear.

## Add one Clinic Q&A question

Add `content/questions/<id>.json` on its own branch. Use a stable, unique lowercase ID with words separated by hyphens. The file holds one object with these fields.

| Field | What to put there |
| --- | --- |
| `id`, `question` | The filename stem and a short question for the picker. |
| `sets` | Topic sets for this question. Choose from `everyday`, `referrals`, `gait`, `development`, and `assessment`. Every question appears in All clinic questions. |
| `followup` | The complete playable scenario in `prompt`, three distinct `options`, the zero-based `correct` index, the `rationale`, and the zero-based `source` index. |
| `sources` | A list of references with `org`, `title`, and a direct HTTPS `url`. |

Check the case follow-ups, standalone questions and open PRs for the learning objective. In the draft PR, give the guideline version, exact recommendation or locator, population and exceptions. Explain why the strongest competing answer is less appropriate and what a clinician should verify. Run the build and checks below. Standalone questions are available in Clinic Q&A without adding a word puzzle or scheduling a daily edition.

## Add or edit a five-clue puzzle

For a new puzzle, add one JSON object at `content/puzzles/<id>.json` on its own branch. Use a stable lowercase, hyphenated ID that matches the filename and is unique across puzzles and standalone Clinic Q&A questions. Search the original [case banks](content/cases/), new puzzle files and open PRs for overlapping answers, abbreviations and learning objectives. To edit an existing case, keep its ID and update the file that already contains it.

| Field | What to put there |
| --- | --- |
| `id`, `answer`, `aliases` | A stable case ID, the displayed answer, and accepted spellings or abbreviations. Saved games refer to the ID. |
| `topic`, `category` | The practice topic and the type of answer. The established topics are `Orthopedics`, `Motor development`, `Neurorehabilitation` and `Cardiorespiratory`. New cases with category `Assessment` or `Classification` also appear in the assessment Clinic Q&A set. |
| `question`, `clues` | A family or clinician’s opening question and five labeled clues. Start with context and make later clues more specific. |
| `explanation`, `sources` | Why the answer fits, plus the organization, title, and direct HTTPS link for each reference. |
| `followup` | A clinical decision with three distinct options, one correct answer, and a rationale. `correct` indexes the options and `source` indexes the case references. Both start at zero. |

Write the opening from the family’s or clinician’s point of view. Introduce the child and describe what the family or therapist noticed. Make the final question ask for the kind of name the player should enter, such as a condition, assessment or piece of equipment. Check that a player can tell who did what and when, especially if a clue or follow-up moves the case to a later visit. Keep distinctive examination findings, tests and mechanisms in their intended clues. Daily uses the final question as the label for the guess field. Practice uses a category prompt such as “Name the injury.”

The follow-up also appears on its own in Clinic Q&A, so include the facts needed to answer it in `followup.prompt`. If the same question reads more naturally as a continuation of the case, add an optional `followup.casePrompt` for Daily and Practice rounds. Both wordings use the same options, correct answer, rationale and source.

Prefer the organization that issued the guideline or developed the assessment. If a referral pathway is local, name the service or jurisdiction in the case. Check that the cited passage supports the specific decision in the rationale.

Publish each question in full with its content PR. When Pages deploys, all five-clue puzzles are selectable by their opening question in Practice and belong to the shared Daily pool. Standalone questions are immediately selectable in Clinic Q&A. Do not create dated editions or stage questions for later release. Existing edition files preserve historical rounds.

### Daily cover

Give each five-clue puzzle a short, distinct title in [content/covers.json](content/covers.json) and a square, transparent WebP at `src/assets/covers/<id>.webp`. Use the same ID as the puzzle so saved rounds keep their cover. Clinic Q&A items don’t need covers.

Show an everyday moment from the opening story. A child painting and the title “The class mural” can set the scene without revealing which piece of equipment might help. Check the child’s age, activity and abilities against the case. Avoid showing a solution or giving away a later clue. The illustration is decorative and players must be able to solve the case from the text alone.

Match the existing colored-pencil illustrations. Vary skin tones, hair, ages, clothing, activities and mobility across the collection. Check the silhouette on peach at phone and desktop sizes. The hosted game requests just the current cover. The standalone file embeds them all, so keep each file small.

## Learning notes

Add an entry with the same ID in `content/learning/puzzles.json` for a puzzle or `content/learning/questions.json` for a standalone decision. In `reasons`, keep the three choices in their original order. Use `null` for the correct option. For each alternative, write one short sentence explaining why it does not fit this child, supported by the case facts and cited rationale. In Daily and Practice, each reason appears below the best answer while the selected option is in Case notes. Name the alternative if a pronoun could point to the wrong answer. Recheck these notes when changing the options or their order.

Choose two distinct `related` IDs that teach a useful comparison or next step. Puzzles link to other puzzles. For a puzzle, set `clue` to the number (1–5) of the most useful distinguishing finding. Compare the two cases in the built game and check that the clinical sources still support the contrast.

### Preserve saved answers

When reordering published choices, move each option and its reason together and update `correct`. Keep the item ID and option text unchanged. The build matches saved choices by item ID, exact text and whether the choice was correct. New questions need no extra fields. Leave `content/legacy-choices.json` unchanged. It records the original choice order for browsers that saved only a number.

Changing the text or verdict of a choice retires that choice, even for a punctuation edit. Players keep completed round credit and can answer the revised question again. Sessions bring back affected questions and keep the other answers. Use a new item ID for a different clinical decision.

When a release changes the Daily order, preserve affected past dates in the `archive` map of `content/rotation.json` using the previously published IDs. Previously played dates use each player's own saved ID first. This map only affects replays.

## Item-writing checklist

Use the [NBME Item-Writing Guide](https://info.nbme.org/rs/552-QHC-046/images/NBME_Item-Writing-Guide.pdf?version=0#page=23) when reviewing a clinical decision. The following checks apply to Little Rounds.

- Read the Clinic Q&A prompt with the choices covered. Can a player identify the decision and the facts needed to make it without playing the original case? Read the in-round version separately.
- Check that the choices are plausible responses to the same question. Keep their structure and detail comparable. Move teaching detail into the rationale where it belongs. Watch for differences in line count on a phone that could give away the answer.
- Match the speaker. A parent might describe thigh pain. In a clinical clue, name the structure involved, such as the femur or femoral head. Check the term against the cited source and avoid giving away the answer. Use the same anatomical landmarks and units in the clue, follow-up and feedback.
- Check that the first clue adds an observation. Preserve accepted spellings, answer keys and saved progress when editing wording.
- Verify the cited passage for the population and decision. Have a qualified reviewer assess changes to clinical meaning. Record uncertainties in the PR.

Run `python3 scripts/review_questions.py` to list candidates by ID. A length difference of at least 25% between the two longest choices, or 65% character similarity between the opening and first clue, prompts a review. These are local screening thresholds. Flags are advisory and cannot determine medical accuracy.

### Clinical terminology

Apply these checks to the opening, clues, answer, explanation, both prompts, every option, rationale and learning notes. Read each follow-up on its own and in the original case.

- **Speaker and structure.** Keep a family’s observations natural. For an examination or image, name the structure in the source. Distinguish a body region from a bone, joint or landmark. If the term would give away the answer, describe an observable finding and teach the term after the reveal.
- **Movement and direction.** Name the joint, movement and reference segment. State whether the child moves actively, receives assistance or relaxes while the examiner moves the joint. Check whether a clinician could read the description as a different movement. For example, ask “Which standing test measures ankle dorsiflexion?” An ankle that “bends forward” is ambiguous. In a clue, describe how the tibia advances over the foot while the heel stays down. If the movement itself is the answer, save its name for the explanation.
- **Who acts.** Name the profession or service responsible for the decision when the source supports it. For example, an orthotist can check a brace fit. If the case only establishes a wear schedule, describe that plan. Avoid inventing a specialty from a body part or device. Keep established multidisciplinary service names.
- **Measurements and devices.** Check the official assessment name, units, landmarks, age basis, timing and direction of change. Distinguish the device from the technique and a test name from the quantity recorded. Expand unfamiliar abbreviations on first use in each standalone context.
- **Consistency and evidence.** Keep the child’s pronouns, side, clinical findings and professional roles consistent across fields. Check distractors for accurate terminology even when their proposed action is wrong. Cite the supporting passage in the PR. Do not add a diagnosis, threshold, safety instruction or specialist role just to make wording more specific.

Run `python3 scripts/build.py`, `npm test` and `python3 scripts/review_questions.py`. The [terminology test](tests/terminology.cjs) blocks known recurring phrases in the built catalog and reports the item ID, field and suggested correction. It excludes aliases and bibliographic titles. Review each match in context. When a pattern recurs, add a narrow rule and test it with a problem example and a valid near match. These checks cannot determine clinical accuracy. Follow the [saved answer rules](#preserve-saved-answers) for any edited choices.

## Repository guide

| Path | Contents |
| --- | --- |
| [content/cases/](content/cases/) | Topic banks. Each case includes its clues, accepted names, follow-up question and references. |
| `content/puzzles/<id>.json` | New five-clue cases, one per file. Each is playable in Practice. |
| `content/questions/<id>.json` | Standalone Clinic Q&A decisions, one per file. |
| [content/rotation.json](content/rotation.json), `content/editions/YYYY-MM-DD.json` | Historical Daily orders for older rounds. New puzzles enter the live catalog on deployment. |
| [src/](src/) | Page template, game rules, interface, styles and artwork. |
| [scripts/build.py](scripts/build.py) | Builds the self-contained HTML page for local play and GitHub Pages. |
| [tests/](tests/) | Checks for case structure, scoring, keyboard selection, saved games and clinical Q&A. |

## Build and check

Edit the files under `src/` for interface or game-rule changes. From the repository root, run:

```sh
python3 scripts/build.py
node --test tests/game.cjs
python3 scripts/build.py --check
```

The build writes a self-contained `index.html`. Open it directly or run `python3 -m http.server 8000 --bind 127.0.0.1` and visit [localhost](http://127.0.0.1:8000/). Commit only the sources. For clinical changes, include the supporting reference in the pull request.

## Publishing changes

Keep work in a draft while it needs edits. For ready pull requests opened by the repository owner from this repository into `main`, [Auto-merge our PRs](.github/workflows/auto-merge.yml) enables squash auto-merge. GitHub requires the `check` job to pass. Forks and other authors do not enter this workflow.

[Publish game](.github/workflows/pages.yml) deploys `main`. If GitHub skips the push event for an automated merge, the workflow checks for an existing deployment before starting one. [Check live game](docs/monitoring.md) verifies production. Passing automated checks does not constitute independent clinical review.

## Search visibility

Build the hosted site with `python3 scripts/build.py --hosted --output dist/index.html`. Give each public page a distinct title, description and canonical URL. The hosted build renders articles from `src/<slug>.html` inside `src/reading-page.html`. Link new articles from the guide and include them in the live checks in `scripts/check_live.cjs`. Keep the public pages in `PAGES` in `scripts/build.py` in sync with `tests/browser/discovery.spec.cjs`. The sitemap excludes game states such as `/#daily`.

Site owners can verify `https://playlittlerounds.com/` in [Google Search Console](https://search.google.com/search-console/welcome). If you choose URL prefix and HTML tag, publish Google's verification meta tag in the hosted homepage head and leave it there after verification. Submit [sitemap.xml](https://playlittlerounds.com/sitemap.xml) and inspect the homepage URL to check indexing, the last crawl and the canonical URL Google selected.

## Review an interface change

Use Impeccable when designing and evaluating every player-facing UI change. Follow the [UI review rules](AGENTS.md) and include the rendered critique results in your pull request.

From the repository root, run `python3 scripts/check_ui.py` with Chrome or Chromium installed. Set `IMPECCABLE_BROWSER` to the browser executable if needed. The same command runs on pushes, pull requests and before Pages publishes the game. It scans the hosted HTML, all public articles, the five main screens and four practice destinations at phone and desktop sizes. A primary detector finding or a scan failure fails the check.

## Browser checks

From the repository root, use Node 22.12 or newer and Python 3. Install the development tools once, then run the browser checks for every interface change.

```sh
npm ci --ignore-scripts
npx playwright install chromium
npm run test:browser
```

If Chrome or Chromium is already installed, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to its absolute path and skip the browser download. The tests build the hosted game and serve it locally on port 4173. They verify the design colors, solve and resume a fixed case, exercise keyboard selection at enlarged text, retry a failed Clinic download and run axe on interactive states. Inspect any failure screenshots in `test-results/` locally. Automated checks cover only part of accessibility. Verify keyboard navigation, reading order and announced feedback in the changed flow.

The [Playwright Test Agents](https://playwright.dev/docs/test-agents) in `.codex/agents/` use the locked local Playwright test server. In Codex, ask `playwright_test_planner` for a desktop or phone plan, then ask `playwright_test_generator` to write a new spec from the reviewed steps. Both start at `tests/browser/seed.spec.cjs`. Ask `playwright_test_healer` to diagnose a failure and propose a correction. Review any changes to expected behavior independently. CI runs the checked-in tests without an AI service.

The [Vercel Web Design Guidelines](https://github.com/vercel-labs/agent-skills/tree/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/web-design-guidelines) and [Better Writing](https://github.com/jakubkrehel/skills/tree/f8457b0f6c786ae1342d20ecd85ef8e332d652a2/skills/better-writing) skills are local MIT-licensed snapshots. Review changes to their instructions and bundled references before updating them.
