# Working on the Little Rounds interface

Use the repository’s [Impeccable skill](.agents/skills/impeccable/SKILL.md) for every change that affects what a player sees or how they interact with the game. This includes styling, layout, navigation, controls, interface wording, feedback and interaction states, regardless of which file implements the change.

1. Before editing, read [PRODUCT.md](PRODUCT.md) and [DESIGN.md](DESIGN.md). Use Impeccable to guide the change.
2. Review the files you changed with [Vercel Web Design Guidelines](.agents/skills/web-design-guidelines/SKILL.md). For player-facing wording, use [Better Writing](.agents/skills/better-writing/SKILL.md) and check the actual action and recovery path. Preserve Soft Blocks, sentence case, family voices and local progress privacy.
3. Before merging, run an Impeccable critique of the changed interface in the built game. Play the affected flow on desktop and phone, including any changed keyboard, enlarged-text, error, or resume states. Fix actionable findings and recheck those states.
4. Run `python3 scripts/check_ui.py` from the repository root. It builds the hosted game and runs Impeccable’s automated detector. The visual critique and the detector are both part of the review.
5. Run `npm run test:browser` for Playwright journeys and axe accessibility checks. See [browser setup and Codex agents](CONTRIBUTING.md#browser-checks). Investigate failures before revising an assertion. Keep generated files out of the published build.
6. In the pull request or handoff, record the screens and states reviewed, what Impeccable found, and what changed after review. If the critique found no issues, say which states were checked.

For clinical content edits, run `python3 scripts/review_questions.py` and use the [item-writing checklist](CONTRIBUTING.md#item-writing-checklist) alongside the evidence and gameplay checks. Apply the UI review whenever a content edit also changes how the interface presents or handles that content.

## Clinical terminology

For every new or edited puzzle, Clinic Q&A item or learning note, follow the [clinical terminology checks](CONTRIBUTING.md#clinical-terminology). Check both versions of the prompt, all options and the feedback against the cited passage. Preserve natural family speech and use precise clinical terms in examinations, measurements and explanations. In the PR, identify the supporting passage, any unresolved clinical assumptions and any changed options. Rebuild before running `npm test` so the terminology tests read the current catalog.
