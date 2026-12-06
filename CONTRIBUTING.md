# Contributing to Little Rounds

## Report a correction

If a clue could reasonably fit two answers, tell us which clue and which alternative you had in mind. For a change to clinical guidance, include the issuing organization, a direct link, and the section or page that supports the correction. Please use fictional examples and leave out patient details.

[Report a clinical correction](https://github.com/MGaulia/little-rounds/issues/new?template=clinical-correction.md)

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

Include the rebuilt root `index.html` with the source changes. GitHub Pages serves that file from `main`. Pull requests run the same bundle and gameplay checks. For a clinical change, include the supporting reference in the pull request so a reviewer can check it alongside the wording.
