# Contributing to Little Rounds

## Report a correction

If a clue could reasonably fit two answers, tell us which clue and which alternative you had in mind. For a change to clinical guidance, include the issuing organization, a direct link, and the section or page that supports the correction. Please use fictional examples and leave out patient details.

[Report a clinical correction](https://github.com/MGaulia/little-rounds/issues/new?template=clinical-correction.md)

## Add one Clinic Q&A question

Add `content/questions/<id>.json` on its own branch. Use a stable, unique lowercase ID with words separated by hyphens. The file holds one object with these fields.

| Field | What to put there |
| --- | --- |
| `id`, `question` | The filename stem and a short question for the picker. |
| `sets` | Topic sets for this question. Choose from `everyday`, `referrals`, `gait`, `development`, and `assessment`. Every question appears in All clinic questions. |
| `followup` | The complete playable scenario in `prompt`, three distinct `options`, the zero-based `correct` index, the `rationale`, and the zero-based `source` index. |
| `sources` | A list of references with `org`, `title`, and a direct HTTPS `url`. |

Check the case follow-ups, standalone questions and open PRs for the learning objective. In the draft PR, give the guideline version, exact recommendation or locator, population and exceptions. Explain why the strongest competing answer is less appropriate and what a clinician should verify. Run the build and checks below. Standalone questions are available in Clinic Q&A without adding a word puzzle or scheduling a daily edition.

## Edit a case

Find the case by its ID or the wording of its question in [content/cases/](content/cases/). Each JSON record contains the complete case.

| Field | What to put there |
| --- | --- |
| `id`, `answer`, `aliases` | A stable case ID, the displayed answer, and accepted spellings or abbreviations. Saved games refer to the ID. |
| `topic`, `category` | The practice topic and the type of answer, such as a condition or an assessment. Follow the conventions of nearby cases. |
| `question`, `clues` | A family or clinician’s opening question and five labeled clues. Start with context and make later clues more specific. |
| `explanation`, `sources` | Why the answer fits, plus the organization, title, and direct HTTPS link for each reference. |
| `followup` | A clinical decision with three distinct options, one correct answer, and a rationale. `correct` indexes the options and `source` indexes the case references. Both start at zero. |

Prefer the organization that issued the guideline or developed the assessment. If a referral pathway is local, name the service or jurisdiction in the case. Check that the cited passage supports the specific decision in the rationale.

For a new case, use a unique ID and place the record in the relevant topic bank. Add a future-dated edition to [the rotation](content/rotation.json), listing all case IDs once in the order they should appear. Its first ID plays on its start date. Leave published editions and the legacy list intact so that previous dates and saved rounds keep their meaning. Editing the wording of an existing case does not require a new edition.

## Build and check

Edit the files under `src/` for interface or game-rule changes. From the repository root, run:

```sh
python3 scripts/build.py
node --test tests/game.cjs
python3 scripts/build.py --check
```

The build writes a local, self-contained `index.html`. Commit the sources. Pull requests build the page and run the gameplay checks. The Pages workflow builds the site from reviewed changes on `main`. For a clinical change, include the supporting reference in the pull request so a reviewer can check it alongside the wording.

For the transition from branch publishing, a maintainer must select **Settings → Pages → Source → GitHub Actions** when adopting the Pages workflow. Its deployment job runs on `main`; draft question branches only build and test.
