<img src="src/assets/mark.svg" width="48" height="48" alt="">

# Little Rounds · Daily pediatric physiotherapy puzzle

**[Play Little Rounds](https://playlittlerounds.com/)** · [How to play](https://playlittlerounds.com/how-to-play/)

Little Rounds is a free clinical reasoning game for pediatric physical therapists, physiotherapists and students. It runs in a phone or desktop browser without an account.

Each fictional case opens with a family’s question. A parent might describe a child who has to hold on to a desk to pick up a dropped pencil. Use up to five clues to identify the assessment, condition or equipment, then choose what you would do next for that child.

Like Wordle, Little Rounds has a daily puzzle and a spoiler-free score you can share. You can also practice by topic, from motor development and orthopedics to neurorehabilitation and cardiorespiratory care.

## Playing a round

The first clue is open. Type a name or abbreviation and choose a matching term. A wrong guess or choosing **Next clue** uses one of five attempts. In Practice, **Skip this puzzle** moves on to another case in the same topic. A skipped puzzle earns no completion credit.

When you solve the case, select **Continue to follow-up** when you’re ready. Revealing the answer takes you straight to the question. Choosing a response finishes the Daily or Practice round. If you miss the follow-up, you’ll see your choice above the best answer and explanation. Your five-clue score comes from your guesses and skips. You can also compare your guesses and open the references.

| Mode | What to expect |
| --- | --- |
| [Daily round](https://playlittlerounds.com/#daily) | Everyone gets the same case for the same local date. The puzzle changes at midnight. |
| [Practice](https://playlittlerounds.com/#practice) | Pick any published puzzle by its opening question, or draw a random case by topic. |
| [Clinic Q&A](https://playlittlerounds.com/#questions) | Choose a next step, then read the rationale and its source. You can practice these questions independently of the daily puzzle. |

In **Practice**, start a session of 5, 10 or 20 clinical decisions. Missed questions come first, followed by new ones. Pause and resume in this browser, or retry the questions you missed from the summary. The daily score and streak stay unchanged.

- **Review mistakes** keeps missed decisions separate from unsolved puzzles. Getting one right removes it from the list.
- **Bookmarks** saves a puzzle or a single clinical decision for later.
- **Daily archive** lets you play earlier cases as practice. A date uses the case saved in this browser when available.

Each answer review explains the other choices. Compare a wrong guess with the distinguishing clues from both puzzles, or try a related case. Progress stays in this browser. You can play offline without an account.

## Privacy and game counts

Only the game at [playlittlerounds.com](https://playlittlerounds.com/) sends counts. [How to opt out](https://playlittlerounds.com/how-to-play/#privacy). The game checks Global Privacy Control and Do Not Track before sending anything to the counter. Blocking the counter has no effect on play.

The first guess or clue request starts a Daily or Practice round. The game counts solves, reveals (including exhausted attempts), correct and incorrect decisions, and successful result copies. Clinic Q&A and sessions count decisions only. Opening a page, resuming a saved round or typing a guess sends no event.

Each request contains one action name. It omits credentials and the referring page. The counter receives no case IDs, answer choices, typed text or player IDs. ChatGPT Sites receives ordinary network details such as IP addresses. The private database stores only a UTC date, action name and total. These are approximate action counts. Repeat plays, blocked requests and automated traffic can affect them. They cannot measure unique players or retention.

## Clinical content

Cases are fictional teaching scenarios. References include professional guidelines, assessment manuals, and family resources from organizations such as APTA Pediatrics, CanChild, NICE, and the Royal Children’s Hospital Melbourne. Each follow-up answer links to the specific source behind its rationale. [Browse the sources](https://playlittlerounds.com/#sources).

Independent review by a pediatric physiotherapist is pending. The cases are for education. If a clue is ambiguous or guidance has changed, please [report a clinical correction](https://github.com/MGaulia/little-rounds/issues/new?template=clinical-correction.md).

## Run locally

After cloning the repository, run `python3 scripts/build.py`, then open the root `index.html` in a browser to play offline. To serve the game over local HTTP, run the following from the repository root and visit [127.0.0.1:8000](http://127.0.0.1:8000/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

For development, use Python 3.9+ and Node.js 18+. Both the build and tests use their standard libraries.

```sh
python3 scripts/build.py          # Rebuild index.html after editing
node --test tests/game.cjs        # Exercise the published game
python3 scripts/build.py --check  # Verify the local page matches its sources
```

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

For a content change, start with the [contributor guide](CONTRIBUTING.md).
