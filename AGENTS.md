# Working on the Little Rounds interface

Use the repository’s [Impeccable skill](.agents/skills/impeccable/SKILL.md) for every change that affects what a player sees or how they interact with the game. This includes styling, layout, navigation, controls, interface wording, feedback and interaction states, regardless of which file implements the change.

1. Before editing, read [PRODUCT.md](PRODUCT.md) and [DESIGN.md](DESIGN.md). Use Impeccable to guide the change.
2. Before merging, run an Impeccable critique of the changed interface in the built game. Play the affected flow on desktop and phone, including any changed keyboard, enlarged-text, error, or resume states. Fix actionable findings and recheck those states.
3. Run `python3 scripts/check_ui.py` from the repository root. It builds the hosted game and runs Impeccable’s automated detector. The visual critique and the detector are both part of the review.
4. In the pull request or handoff, record the screens and states reviewed, what Impeccable found, and what changed after review. If the critique found no issues, say which states were checked.

Clinical content edits that use an existing presentation follow the evidence and gameplay checks in [CONTRIBUTING.md](CONTRIBUTING.md). Apply the UI review whenever a content edit also changes how the interface presents or handles that content.
