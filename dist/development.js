window.DEVELOPMENT_CASES = [
  {
    id: "positional-plagiocephaly",
    answer: "Positional plagiocephaly",
    aliases: ["Deformational plagiocephaly", "Plagiocephaly", "Nonsynostotic plagiocephaly", "Non-synostotic plagiocephaly"],
    topic: "Motor development",
    category: "Condition",
    question: "One side of my baby's head looks flatter in photos. What do you look for?",
    clues: [
      { label: "At home", text: "This 4-month-old usually turns toward the same end of the crib." },
      { label: "During play", text: "Check whether the baby can follow a toy as far to the left as to the right." },
      { label: "From above", text: "The back of the head is flatter on the right. The right ear sits a little farther forward." },
      { label: "Forehead", text: "The forehead can look fuller on the same side as the flat spot." },
      { label: "Outline", text: "Viewed from above, the outline resembles a parallelogram. Repeated pressure on one side can shape the growing skull this way." }
    ],
    explanation: "A flat area at the back with the ear shifted forward on that side fits positional plagiocephaly. Checking neck movement matters because a turn preference may keep pressure on the same spot.",
    sources: [
      { org: "Royal Children’s Hospital Melbourne", title: "Positional plagiocephaly • Examination and counterpositioning", url: "https://www.rch.org.au/clinicalguide/guideline_index/Positional_plagiocephaly/" },
      { org: "American Academy of Pediatrics", title: "When a Baby’s Head Is Misshapen", url: "https://www.healthychildren.org/English/health-issues/conditions/Cleft-Craniofacial/Pages/Positional-Skull-Deformities-and-Torticollis.aspx" }
    ],
    followup: {
      prompt: "The flat spot is on the right. During awake play on the baby's back, where would you hold a toy to encourage a turn away from it?",
      options: ["At the right shoulder", "On the baby's left", "Directly above the nose"],
      correct: 1,
      rationale: "A toy on the left gives the baby a reason to turn left and take pressure off the right side. Continue to place the baby on their back for sleep.",
      source: 0
    }
  },
  {
    id: "bottom-shuffling",
    answer: "Bottom shuffling",
    aliases: ["Bottom scooting", "Bum shuffling", "Bum scooting", "Seated scooting", "Bottom shuffle"],
    topic: "Motor development",
    category: "Movement pattern",
    question: "My baby gets across the room sitting up. Does it matter if she skips crawling?",
    clues: [
      { label: "On the mat", text: "She gets to a toy without dropping onto her tummy." },
      { label: "Favorite position", text: "She starts from sitting and keeps her trunk upright as she travels." },
      { label: "Hands", text: "She sometimes plants a hand beside her to push off." },
      { label: "Legs", text: "Both heels can pull her forward together. Some babies use one arm and one leg." },
      { label: "Watch the seat", text: "Her bottom slides or bounces across the floor between pushes." }
    ],
    explanation: "Some babies travel on their bottoms before they walk. Ask how the child uses each side during other activities, including reaching for toys and standing with support.",
    sources: [
      { org: "Association of Paediatric Chartered Physiotherapists", title: "Babies Who Bottom Shuffle", url: "https://apcp.csp.org.uk/publications/apcp-babies-who-bottom-shuffle" },
      { org: "Association of Paediatric Chartered Physiotherapists", title: "Bottom Shuffling • When to seek further advice", url: "https://apcp.csp.org.uk/system/files/documents/2023-10/Bottom%20Shuffling%202023.pdf#page=3" }
    ],
    followup: {
      prompt: "A baby travels on her bottom and is otherwise well. Which observation calls for a closer developmental assessment?",
      options: ["She uses both legs together to scoot.", "She sometimes bounces to move faster.", "She uses her left arm much less during play, too."],
      correct: 2,
      rationale: "A consistent difference between sides during other activities deserves assessment. The legs can work together or bounce during ordinary bottom shuffling.",
      source: 1
    }
  },
  {
    id: "early-hand-preference",
    answer: "Early hand preference",
    aliases: ["Early handedness", "Early hand dominance", "Early asymmetry of hand function", "Asymmetric hand use", "Asymmetrical hand use"],
    topic: "Motor development",
    category: "Movement finding",
    question: "My 9-month-old reaches across his body for every toy. Is that worth checking?",
    clues: [
      { label: "Two toys", text: "Offer a toy on each side. His right hand does almost all the reaching." },
      { label: "Other hand", text: "His left hand often stays closed while he plays." },
      { label: "Across the body", text: "Move the toy to his left and he still reaches with his right." },
      { label: "History", text: "The family sees the same pattern at home each day, including when he is rested." },
      { label: "Timing", text: "Consistently favoring the same hand before the first birthday is a reason for developmental assessment." }
    ],
    explanation: "What matters here is how little he uses one hand across several tasks. Tell the developmental team what happens when a toy is offered on either side and when both hands could play together.",
    sources: [
      { org: "CanChild, McMaster University", title: "How to Recognize and Refer Children with Hemiplegic (Unilateral) Cerebral Palsy", url: "https://canchild.ca/wp-content/uploads/2025/06/EarlyIdentificationSeptember30_ACCESS.pdf?license=yes" },
      { org: "NICE", title: "NG127 • Recommendation 1.25.2, motor development delay", url: "https://www.nice.org.uk/guidance/ng127/resources/suspected-neurological-conditions-recognition-and-referral-pdf-66141663923653#page=65" }
    ],
    followup: {
      prompt: "The baby is 9 months corrected age and consistently favors one hand. What does NICE recommend?",
      options: ["Refer to child development and consider PT or OT.", "Review hand use only if walking is also delayed.", "Recheck once the child starts drawing with crayons."],
      correct: 0,
      rationale: "NICE includes a clear hand preference before 12 months corrected age among its reasons for referral. The child can be meeting other milestones.",
      source: 1
    }
  },
  {
    id: "motor-regression",
    answer: "Motor regression",
    aliases: ["Motor developmental regression", "Motor development regression", "Loss of motor milestones", "Loss of acquired motor skills", "Developmental regression", "Loss of motor skills"],
    topic: "Motor development",
    category: "Developmental finding",
    question: "She used to sit on the rug to play. Why does it matter that she can't anymore?",
    clues: [
      { label: "A home video", text: "Two months ago she could sit without someone holding her." },
      { label: "Previous ability", text: "The family remembers her doing this every day, long enough to play with both hands." },
      { label: "What changed", text: "Over several weeks she has come to need help staying in the same position." },
      { label: "Check again", text: "At home and in the clinic, she now needs someone behind her to keep her upright." },
      { label: "Time course", text: "A movement skill she had mastered has been lost." }
    ],
    explanation: "Establish what the child used to do reliably and what has changed. Losing an established motor skill warrants specialist assessment, even when the cause is unclear at the first visit.",
    sources: [
      { org: "NICE", title: "NG127 • Recommendation 1.25.4, motor development regression", url: "https://www.nice.org.uk/guidance/ng127/resources/suspected-neurological-conditions-recognition-and-referral-pdf-66141663923653#page=65" }
    ],
    followup: {
      prompt: "A child who used to sit unaided has gradually lost that skill over several weeks. Which referral does NICE recommend?",
      options: ["Routine orthopedic review", "Pediatric neurology or a neurodevelopmental service", "A seating clinic as the sole referral"],
      correct: 1,
      rationale: "NICE directs children who lose motor skills to pediatric neurology or a neurodevelopmental service. The local pathway determines which service receives the referral.",
      source: 0
    }
  },
  {
    id: "developmental-screening",
    answer: "Developmental screening",
    aliases: ["Standardized developmental screening", "Standardised developmental screening", "Developmental screen", "General developmental screening"],
    topic: "Motor development",
    category: "Assessment",
    question: "My 18-month-old still holds my hand to walk. What check should I ask the pediatrician about?",
    clues: [
      { label: "At the visit", text: "The family brings a milestone checklist and describes exactly how their child gets around." },
      { label: "Wider picture", text: "The clinician asks about movement, communication and play." },
      { label: "How it’s done", text: "A trained professional uses a validated tool. A parent may fill out a questionnaire." },
      { label: "What it tells you", text: "The result helps decide whether the child needs a fuller evaluation." },
      { label: "In U.S. well-child care", text: "The American Academy of Pediatrics recommends this general check at 9, 18 and 30 months, and when a concern arises." }
    ],
    explanation: "At 18 months, the CDC asks whether a child walks without holding on. A family can bring that observation to a visit and ask for a developmental screen. The result helps guide further assessment.",
    sources: [
      { org: "CDC", title: "Developmental Monitoring and Screening", url: "https://www.cdc.gov/act-early/about/developmental-monitoring-and-screening.html" },
      { org: "CDC", title: "18 Month Online Milestone Checklist", url: "https://www.cdc.gov/act-early/digital-online-checklist/18-months.html" },
      { org: "CDC", title: "Concerned About Your Child’s Development? • Get an evaluation", url: "https://www.cdc.gov/act-early/families/concerned.html" }
    ],
    followup: {
      prompt: "In the U.S., the parents of an 18-month-old who is still unable to walk alone are waiting for a specialist. When can they request an early-intervention evaluation?",
      options: ["Once the specialist names a diagnosis", "After a physician sends a written referral", "Now, by contacting their state's early-intervention program"],
      correct: 2,
      rationale: "Families with a child under three can contact their state's early-intervention program directly. The program evaluates whether the child qualifies for services.",
      source: 2
    }
  },
  {
    id: "cruising",
    answer: "Cruising",
    aliases: ["Furniture cruising", "Cruising along furniture", "Cruising furniture", "Furniture walking"],
    topic: "Motor development",
    category: "Motor skill",
    question: "He can stand at the sofa. What movement might we see before his first solo steps?",
    clues: [
      { label: "At the sofa", text: "A toy sits just beyond his reach on the cushion." },
      { label: "Balance", text: "He stays upright with at least one hand on the sofa." },
      { label: "Direction", text: "His chest faces the cushion while his feet move sideways." },
      { label: "Along the edge", text: "He moves his hands along the seat as he steps toward the toy." },
      { label: "Support", text: "The furniture provides balance through a whole run of steps. He hasn't let go to cross the room." }
    ],
    explanation: "Cruising means stepping while holding a support. A child might first move sideways with both hands on the sofa, then turn more toward the direction of travel and use one hand.",
    sources: [
      { org: "Bedfordshire and Luton Children’s Health", title: "Learning to walk • Cruising", url: "https://www.bedslutonchildrenshealth.nhs.uk/moving-and-being-active/early-years-movement-skills-and-development/learning-to-walk/" },
      { org: "University Hospitals Dorset NHS Foundation Trust", title: "Sitting to Walking • Stepping between furniture", url: "https://www.uhd.nhs.uk/uploads/about/docs/our_publications/patient_information_leaflets/Childrens_therapy/Childrens_physiotherapy/Sitting-to-walking-advice.pdf#page=2" }
    ],
    followup: {
      prompt: "A toddler can step sideways along the sofa with ease. Which game lets him practice moving between supports?",
      options: ["Put a toy on a stable low table within reach of the sofa.", "Move the toy farther along the same cushion.", "Offer a toy above his head while he stays at the sofa."],
      correct: 0,
      rationale: "Start with two stable surfaces close enough to reach between. As stepping across gets easier, a slightly wider gap asks more of his balance.",
      source: 1
    }
  }
];
