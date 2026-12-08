---
name: Little Rounds
description: A daily clinical case sheet for pediatric physiotherapists.
colors:
  paper: "#faf2e5"
  white: "#fffdf6"
  ink: "#302b26"
  muted: "#635e54"
  line: "#d5c9b7"
  rule: "#b8a795"
  field-border: "#897866"
  field: "#fffdf8"
  link: "#9d3d29"
  action: "#a7432d"
  action-hover: "#843321"
  action-text: "#fffbf6"
  tint: "#f7e8db"
  rust: "#a0392e"
  case-ink: "#283b32"
  surface: "#fff9ef"
  surface-hover: "#f4e5d6"
  choice-fill: "#fffaf1"
  positive: "#365740"
  positive-line: "#53715b"
  positive-fill: "#eaf0e2"
  negative-fill: "#fae8df"
  focus: "#8b3d39"
  selection: "#efc6a5"
typography:
  case-question:
    fontFamily: "Hedvig Letters Serif"
    fontSize: "2.65rem"
    fontWeight: 400
    lineHeight: 1.19
    letterSpacing: "-.027em"
  page-heading:
    fontFamily: "Bricolage Grotesque"
    fontSize: "3.55rem"
    fontWeight: 735
    lineHeight: 1.02
    letterSpacing: "-.04em"
  decision:
    fontFamily: "Hedvig Letters Serif"
    fontSize: "1.7rem"
    fontWeight: 400
    lineHeight: 1.31
    letterSpacing: "-.021em"
  body:
    fontFamily: "DM Sans"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  clue:
    fontFamily: "DM Sans"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "0em"
  control:
    fontFamily: "DM Sans"
    fontSize: ".9375rem"
    fontWeight: 630
    lineHeight: 1.35
    letterSpacing: "0em"
  note:
    fontFamily: "DM Sans"
    fontSize: ".875rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  brand-mobile:
    fontFamily: "Bricolage Grotesque"
    fontSize: "1.4375rem"
    fontWeight: 760
    lineHeight: 1.05
    letterSpacing: "-.038em"
  brand-compact:
    fontFamily: "Bricolage Grotesque"
    fontSize: "1.125rem"
    fontWeight: 760
    lineHeight: 1.05
    letterSpacing: "-.038em"
  case-mobile-small:
    fontFamily: "Hedvig Letters Serif"
    fontSize: "1.55rem"
    fontWeight: 400
    lineHeight: 1.19
    letterSpacing: "-.027em"
  case-mobile-large:
    fontFamily: "Hedvig Letters Serif"
    fontSize: "2rem"
    fontWeight: 400
    lineHeight: 1.19
    letterSpacing: "-.027em"
rounded:
  field: "5px"
  panel: "8px"
  sheet: "12px"
  meter: "2px"
  circle: "50%"
spacing:
  gap-inline: "8px"
  mobile-gutter: "16px"
  desktop-gutter: "36px"
components:
  button-primary:
    backgroundColor: "{colors.action}"
    textColor: "{colors.action-text}"
    rounded: "{rounded.field}"
    height: "46px"
  button-secondary:
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    height: "46px"
  input-guess:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    height: "46px"
  choice:
    backgroundColor: "{colors.choice-fill}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
  current-clue:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.clue}"
---

# Design System for Little Rounds

## Overview

A short clinical case sheet for pediatric physiotherapists. Start with the family’s question, lead through clues, and end with a decision and its cited rationale. Home invites play. Daily, Practice, and Clinic Q&A support doing and resuming the task. Sources and Help support reading.

## Colors

Cream paper gives clues and citations a quiet ground. Rust marks actions and the current step. Green accompanies correct and complete states. Keep written labels alongside color. Use faint rules as dividers and darker edges on controls.

## Typography

Hedvig Letters Serif sets cases and clinical decisions. Bricolage Grotesque sets UI headings and labels. DM Sans sets clues, controls, and citations. The fonts are local and included in the offline build.

Set the scenario more quietly than the question it leads to. Keep body text in sentence case, allow clinical names to wrap, and hold prose near 68 characters across.

## Layout

Keep the latest clue and guess controls together in one column. Show steps in order and open a resumed follow-up at the decision. Practice, Clinic Q&A, and Sources put filters near their results.

## Elevation & Depth

Use paper tones and thin rules. Elevate temporary menus and suggestions. Give dialogs a backdrop.

## Shapes

Use the field radius on controls, the panel radius for notes and results, and the sheet radius on the home case. Circular markers indicate steps or choice letters.

## Components

- **Current clue.** Group the current clue number, label, and text between horizontal rules. Keep earlier observations and attempts in a chronological disclosure. A brief tint change marks a new clue, with the same final state under reduced motion.
- **Guess controls.** Group label, input, and action. Keep suggestions in the visible viewport and explain how to recover from an invalid guess.
- **Clinical choices.** Lead the debrief with the correct clinical decision in serif and the rationale in body type. Show the publisher and linked reference together. Identify an incorrect choice next to the player’s actual answer. Keep the full choice list available for review.
- **Sources.** Pair references with publishers and let people clear active filters.
- **Focus.** Provide a visible outline and at least 44px targets for frequently used controls.

## Do's and Don'ts

- Use case wording, progress, and evidence to give each screen its hierarchy.
- Keep one primary action per step and put rules next to the action they govern.
- Favor flat lists and disclosures for supporting material.
