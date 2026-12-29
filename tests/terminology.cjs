// House wording for clinical cases. Match phrases, not ordinary descriptions of symptoms.
// For example, "thigh pain" has a different meaning from a finding in the femur.
const rules = [
  [/\bankles?\s+(?:(?:can|could|to|is|was)\s+)?(?:bend(?:s|ing)?|bent|flex(?:es|ing|ed)?)\s+(?:forwards?|backwards?)\b/i,
    'Name ankle dorsiflexion or plantar flexion, or describe how the tibia and foot move relative to each other.'],
  [/\bthigh[\s-]*bones?\b/i, 'Name the femur or the specific part described in the source.'],
  [/\bshin[\s-]*bones?\b/i, 'Identify the bones involved, such as the tibia and fibula.'],
  [/\b(?:hip|hand|brace|scoliosis|hearing|birth|clubfoot)[\s-]+teams?\b/i, 'Name the responsible service or describe the prescribed plan.'],
  [/\bbirth[\s-]+plexus[\s-]+injur(?:y|ies)\b/i, 'Specify neonatal brachial plexus injury.'],
  [/\bproductive[\s-]+infections?\b/i, 'Describe the cough or sputum.'],
  [/\bfront[\s-]+mounted[\s-]+walkers?\b/i, 'Check whether the support is anterior or posterior.'],
  [/\bmotor[\s-]+test[\s-]+age\b/i, 'Use the name of the score in the assessment manual.'],
];

// Preserve the family’s language in openings. Clinical prose should use the source’s term.
const clinicalRules = [
  ...rules,
  [/\b(?:upper[\s-]+arm[\s-]+bones?|tail[\s-]*bones?|sitting[\s-]+bones?|inner[\s-]+ankle[\s-]+bones?)\b/i,
    'Identify the anatomical structure or landmark.'],
  [/\b(?:eye[\s-]+vessels?|voice[\s-]+box|knee[\s-]+test[\s-]+points?)\b/i,
    'Name the specific finding, structure or examination point.'],
  [/\bcough[\s-]+machines?\b/i, 'Use the device name and distinguish it from the technique.'],
];

function terminologyFindings(item, notes) {
  const findings = [];
  function check(field, text) {
    if (!text) return;
    const normalized = text.normalize('NFKC').replace(/[‐‑‒–—]/g, '-');
    for (const [pattern, guidance] of field === 'question' ? rules : clinicalRules) {
      const match = normalized.match(pattern);
      if (match) findings.push(`${item.id} ${field} “${match[0]}” — ${guidance}`);
    }
  }

  // Only authored player-facing copy. Preserve accepted aliases and reference titles.
  for (const field of ['question', 'answer', 'category', 'topic', 'explanation']) check(field, item[field]);
  for (const [i, clue] of (item.clues || []).entries()) {
    check(`clues[${i}].label`, clue.label);
    check(`clues[${i}].text`, clue.text);
  }
  for (const field of ['prompt', 'casePrompt', 'rationale']) check(`followup.${field}`, item.followup[field]);
  item.followup.options.forEach((text, i) => check(`followup.options[${i}]`, text));
  notes.reasons.forEach((text, i) => check(`learning.reasons[${i}]`, text));
  return findings;
}

module.exports = { terminologyFindings };
