---
name: Little Rounds
description: Soft Blocks, a daily pediatric physiotherapy game.
colors:
  paper: "#fffcff"
  white: "#fffcf9"
  ink: "#3e2442"
  muted: "#68516a"
  line: "#d8c5ce"
  rule: "#b69bac"
  field-border: "#90717f"
  field: "#fffefc"
  link: "#722b54"
  action: "#592253"
  action-hover: "#43143e"
  action-text: "#fff7fc"
  tint: "#efdef3"
  rust: "#943528"
  surface: "#fae9e3"
  surface-hover: "#f3e4f2"
  case-fill: "#f9dad6"
  clue-fill: "#dceff5"
  practice-fill: "#ffe5a7"
  clinic-fill: "#d5eefa"
  sources-fill: "#f0ddec"
  choice-fill: "#fffdf9"
  positive: "#365740"
  positive-line: "#53715b"
  positive-fill: "#e0f1df"
  negative-fill: "#fae8df"
  focus: "#6a2683"
  selection: "#e6cceb"
typography:
  daily-title:
    fontFamily: "Bricolage Grotesque"
    fontSize: "5.7rem"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "-.06em"
  daily-mobile:
    fontFamily: "Bricolage Grotesque"
    fontSize: "2.45rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-.06em"
  daily-compact:
    fontFamily: "Bricolage Grotesque"
    fontSize: "1.85rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-.06em"
  home-scenario:
    fontFamily: "DM Sans"
    fontSize: "1.3rem"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "0em"
  directory-mobile:
    fontFamily: "Bricolage Grotesque"
    fontSize: "1.2rem"
    fontWeight: 710
    lineHeight: 1.25
    letterSpacing: "0em"
  case-question:
    fontFamily: "Bricolage Grotesque"
    fontSize: "1.6875rem"
    fontWeight: 650
    lineHeight: 1.22
    letterSpacing: "-.027em"
  case-question-mobile:
    fontFamily: "Bricolage Grotesque"
    fontSize: "1.25rem"
    fontWeight: 650
    lineHeight: 1.22
    letterSpacing: "-.027em"
  page-heading:
    fontFamily: "Bricolage Grotesque"
    fontSize: "3.55rem"
    fontWeight: 780
    lineHeight: 1.02
    letterSpacing: "-.04em"
  decision:
    fontFamily: "Bricolage Grotesque"
    fontSize: "1.7rem"
    fontWeight: 760
    lineHeight: 1.22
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
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-.038em"
  brand-compact:
    fontFamily: "Bricolage Grotesque"
    fontSize: "1.125rem"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-.038em"
  case-mobile-small:
    fontFamily: "Bricolage Grotesque"
    fontSize: "1.55rem"
    fontWeight: 760
    lineHeight: 1.22
    letterSpacing: "-.027em"
  case-mobile-large:
    fontFamily: "Bricolage Grotesque"
    fontSize: "2rem"
    fontWeight: 760
    lineHeight: 1.22
    letterSpacing: "-.027em"
rounded:
  field: "12px"
  panel: "18px"
  sheet: "26px"
  decision: "22px"
  choice: "15px"
  action: "999px"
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
    rounded: "{rounded.action}"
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
    backgroundColor: "{colors.clue-fill}"
    rounded: "{rounded.panel}"
    textColor: "{colors.ink}"
    typography: "{typography.clue}"
---

# Design System for Little Rounds

## Overview

A short clinical case sheet for pediatric physiotherapists. Start with the family’s question, lead through clues, and end with a decision and its cited rationale. Home invites play. Daily, Practice, and Clinic Q&A support doing and resuming the task. Sources and Help support reading.

## Colors

Use plum for actions, peach for the case and blue for the current clue. In Daily and Practice, mark both steps in the header and put the verdict beside the answer. Use green for a correct answer and blue to explain a missed choice. Reserve rust for actual errors. Clinic Q&A shows the selected answer and the correct answer separately. Use faint rules as dividers and darker edges on controls.

## Typography

Bricolage Grotesque sets headings, questions and key labels. DM Sans sets clues, controls, and citations. The fonts are local and included in the offline build.

Keep the family’s opening scenario quieter than its question. Give the clinical context and question equal emphasis during a round follow-up. Keep body text in sentence case, allow clinical names to wrap, and hold prose near 68 characters across.

## Layout

On Home, frame the daily case with the foam play equipment photo and put the other three modes directly below. During play, keep the case beside the current clue and guess controls on wide screens. Stack them in reading order when space is tight or the text is enlarged. Keep progress, the edition and the bookmark in the header throughout Daily and Practice. For follow-ups, keep one centered column up to 45rem wide. Open a resumed follow-up at the decision. Practice, Clinic Q&A, and Sources put filters near their results.

## Elevation & Depth

Use paper tones and thin rules. Elevate temporary menus and suggestions. Give dialogs a backdrop.

## Shapes

Use fully rounded primary actions, softer corners on fields and panels, and the largest panel radius on the home case. Circular markers indicate steps or choice letters.

## Components

- **Current clue.** Group the current clue number, label, and text on a blue background. Keep earlier observations and attempts in a chronological disclosure. A brief tint change marks a new clue, with the same final state under reduced motion.
- **Guess controls.** Group the answer label, input, Guess and Next clue. Put How to play and the practice skip in the three-dot menu. Keep abbreviation and attempt guidance in the rules and accessible control descriptions. Keep suggestions in the visible viewport and explain how to recover from an invalid guess.
- **Correct identification.** On a fresh solve, show “Correct!”, the answer and a single Continue to follow-up action. A brief burst of play equipment settles around the checkmark. Show the resting artwork for reduced motion. Reveals, missed identifications and resumed rounds go directly to the follow-up.
- **Clinical choices.** Lead with the follow-up verdict. On a miss, keep the selected choice above the best answer and one explanation. The three-dot menu holds the clinical review notice, correction link and Case notes. Keep the full choice review and evidence in Case notes, with the designated source first.
- **Sources.** Pair references with publishers and let people clear active filters.
- **Focus.** Provide a visible outline and at least 44px targets for frequently used controls.

## Do's and Don'ts

- Use case wording, progress, and evidence to give each screen its hierarchy.
- Keep one primary action per step and put rules next to the action they govern.
- Favor flat lists and disclosures for supporting material.
