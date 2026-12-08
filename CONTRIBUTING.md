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

Write the opening from the family’s or clinician’s point of view. Introduce the child and describe what the family or therapist noticed. Make the final question ask for the kind of name the player should enter, such as a condition, assessment or piece of equipment. Check that a player can tell who did what and when, especially if a clue or follow-up moves the case to a later visit. Keep distinctive examination findings, tests and mechanisms in their intended clues. The guess field groups clinical categories into broader prompts such as “Name the injury” and “Name the equipment.”

The follow-up also appears on its own in Clinic Q&A, so include the facts needed to answer it in `followup.prompt`. If the same question reads more naturally as a continuation of the case, add an optional `followup.casePrompt` for Daily and Practice rounds. Both wordings use the same options, correct answer, rationale and source.

Prefer the organization that issued the guideline or developed the assessment. If a referral pathway is local, name the service or jurisdiction in the case. Check that the cited passage supports the specific decision in the rationale.

Publish each question in full with its content PR. When Pages deploys, all five-clue puzzles are selectable by their opening question in Practice and belong to the shared Daily pool. Standalone questions are immediately selectable in Clinic Q&A. Do not create dated editions or stage questions for later release. Existing edition files preserve historical rounds.

## Build and check

Edit the files under `src/` for interface or game-rule changes. From the repository root, run:

```sh
python3 scripts/build.py
node --test tests/game.cjs
python3 scripts/build.py --check
```

The build writes a local, self-contained `index.html`. Commit the sources. Pull requests build the page and run the gameplay checks. The Pages workflow builds the site from reviewed changes on `main`. For a clinical change, include the supporting reference in the pull request so a reviewer can check it alongside the wording.

For the transition from branch publishing, a maintainer must select **Settings → Pages → Source → GitHub Actions** when adopting the Pages workflow. Its deployment job runs on `main`; draft question branches only build and test.

## Review an interface change

Use Impeccable when designing and evaluating every player-facing UI change. Follow the [UI review rules](AGENTS.md) and include the rendered critique results in your pull request.

From the repository root, run `python3 scripts/check_ui.py` with Chrome or Chromium installed. Set `IMPECCABLE_BROWSER` to the browser executable if needed. The same command runs on pushes, pull requests and before Pages publishes the game. It scans the hosted HTML and all five main screens at phone and desktop sizes. A primary detector finding or a scan failure fails the check.
