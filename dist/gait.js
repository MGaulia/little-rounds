window.GAIT_CASES = [
  {
    id: "idiopathic-toe-walking",
    answer: "Idiopathic toe walking",
    aliases: ["ITW", "idiopathic tiptoe walking", "habitual toe walking"],
    category: "Gait pattern",
    topic: "Orthopedics",
    question: "Why does my four-year-old walk with both heels off the ground?",
    clues: [
      { label: "When it started", text: "The family remembers the same pattern from the child's very first steps." },
      { label: "At home", text: "It happens on both sides. The child keeps up with friends and has no pain." },
      { label: "In the hallway", text: "Asked to walk with heels down, the child can. A few steps later, they're back on the balls of their feet." },
      { label: "Exam", text: "Strength and reflexes are normal. The clinician checks ankle movement with the knee bent and straight." },
      { label: "Naming the pattern", text: "A developmental history and musculoskeletal and neurological exams turn up no underlying cause." }
    ],
    explanation: "Walking high on both forefeet describes what you see. The word idiopathic comes after an assessment has looked for an underlying cause. A child who can bring their heels down still needs that history and exam.",
    sources: [
      { org: "British Society for Children's Orthopaedic Surgery", title: "Idiopathic toe walking consensus statement", url: "https://www.bscos.org.uk/public/guidelines-consensus-projects/consensus-project/itw" },
      { org: "AAOS OrthoInfo", title: "Toe Walking", url: "https://www.orthoinfo.org/bodypart/foot-ankle/toe-walking/" }
    ],
    followup: {
      prompt: "A child walks on the left toes only. You also find brisker reflexes in that leg. What should happen next?",
      options: ["Try gait cues and recheck in six months", "Arrange specialist assessment of the neurological findings", "Measure calf length and start stretching"],
      correct: 1,
      rationale: "The asymmetry on neurological examination warrants specialist assessment. Being able to put the heel down on request would still leave that finding unexplained.",
      source: 0
    }
  },
  {
    id: "internal-tibial-torsion",
    answer: "Internal tibial torsion",
    aliases: ["intoeing from internal tibial torsion", "internal torsion of the tibia", "medial tibial torsion"],
    category: "Developmental variant",
    topic: "Orthopedics",
    question: "My toddler's feet point in when she walks. Is it her feet or her shins?",
    clues: [
      { label: "First steps", text: "The family first spotted it when she began walking. Both feet turn in a little." },
      { label: "Foot shape", text: "The outer edges of her feet look straight when she's sitting." },
      { label: "Walking toward you", text: "Her kneecaps face you even though her toes point inward." },
      { label: "On the plinth", text: "Lying on her tummy with her knees at right angles, her feet angle inward relative to her thighs." },
      { label: "Anatomy", text: "The inward twist lies in the shinbone between the knee and ankle." }
    ],
    explanation: "The direction of the kneecap is a useful landmark. Here the knee points ahead and the foot points in. An inward thigh-foot angle helps localize the turn to the lower leg.",
    sources: [
      { org: "Pediatric Orthopaedic Society of North America", title: "Torsional Problems", url: "https://posna.org/physician-education/study-guide/torsional-problems" },
      { org: "Shriners Children's", title: "Intoeing", url: "https://www.shrinerschildrens.org/en/pediatric-care/intoeing" },
      { org: "AAOS OrthoInfo", title: "Intoeing", url: "https://www.orthoinfo.org/bodypart/foot-ankle/intoeing/" }
    ],
    followup: {
      prompt: "The family asks whether corrective shoes will straighten their two-year-old's shins. She runs comfortably. What would you tell them?",
      options: ["An insole can gradually rotate each shin outward", "A night splint will correct the twist as she sleeps", "Ordinary shoes are fine. The rotation usually improves with growth."],
      correct: 2,
      rationale: "Most toddlers grow out of internal tibial torsion. Corrective shoes and splints have shown no benefit for this developmental twist.",
      source: 2
    }
  },
  {
    id: "increased-femoral-anteversion",
    answer: "Increased femoral anteversion",
    aliases: ["femoral anteversion", "excessive femoral anteversion", "increased femoral antetorsion", "increased femoral anteversion angle", "excessive femoral torsion", "hip anteversion"],
    category: "Developmental variant",
    topic: "Orthopedics",
    question: "Why do my daughter's knees and feet both turn in when she runs?",
    clues: [
      { label: "Age", text: "It's particularly noticeable now, at six. She runs without pain." },
      { label: "Floor play", text: "She often chooses to sit with her knees together and a foot out to either side." },
      { label: "Standing", text: "When she stands comfortably, her kneecaps turn in along with her toes." },
      { label: "Hip movement", text: "With her pelvis steady, both hips turn inward much farther than they turn outward." },
      { label: "Anatomy", text: "The neck of each femur points farther forward relative to the lower end of the bone than usual." }
    ],
    explanation: "Increased femoral anteversion gives the hip more inward rotation. That helps explain why W-sitting feels comfortable and why the knees can point in during walking.",
    sources: [
      { org: "AAOS OrthoInfo", title: "Intoeing", url: "https://www.orthoinfo.org/bodypart/foot-ankle/intoeing/" },
      { org: "Pediatric Orthopaedic Society of North America", title: "Torsional Problems", url: "https://posna.org/physician-education/study-guide/torsional-problems" }
    ],
    followup: {
      prompt: "A child runs with both knees and feet turned inward. Which part of your examination best checks for a hip contribution?",
      options: ["Compare inward and outward hip rotation with the pelvis steady", "Measure the thigh-foot angle with both knees bent", "Trace a line from the middle of the heel toward the toes"],
      correct: 0,
      rationale: "Hip rotation tests the suspected level. The thigh-foot angle helps assess tibial rotation, and the heel-bisector line helps assess the shape of the forefoot.",
      source: 1
    }
  },
  {
    id: "metatarsus-adductus",
    answer: "Metatarsus adductus",
    aliases: ["metatarsus varus", "forefoot adduction"],
    category: "Foot alignment",
    topic: "Orthopedics",
    question: "Our newborn's foot curves inward. How can you tell whether it's clubfoot?",
    clues: [
      { label: "At birth", text: "The curve was visible before the baby ever put weight on the foot." },
      { label: "From below", text: "The outside edge of the sole curves like a letter C." },
      { label: "Heel position", text: "Viewed from behind, the heel sits upright." },
      { label: "Flexibility", text: "Supporting the heel, the examiner can gently bring the front of this baby's foot back to straight." },
      { label: "Where it turns", text: "The toes and forefoot point toward the midline relative to the hindfoot." }
    ],
    explanation: "Metatarsus adductus affects the forefoot. A mild, flexible curve often straightens as the baby grows. The heel position and ankle motion help distinguish it from clubfoot.",
    sources: [
      { org: "Pediatric Orthopaedic Society of North America", title: "Metatarsus Adductus", url: "https://posna.org/physician-education/study-guide/metatarsus-adductus" },
      { org: "Pediatric Orthopaedic Society of North America", title: "Clubfoot", url: "https://posna.org/physician-education/study-guide/clubfoot" },
      { org: "Shriners Children's", title: "Intoeing", url: "https://www.shrinerschildrens.org/en/pediatric-care/intoeing" }
    ],
    followup: {
      prompt: "Which additional finding would point toward clubfoot in a newborn with an inward-curving forefoot?",
      options: ["A curved outer border to the forefoot", "A heel tilted inward with the ankle fixed pointing down", "A mild curve that straightens with gentle pressure"],
      correct: 1,
      rationale: "Clubfoot involves the hindfoot and ankle as well as the forefoot. Inward heel tilt (varus) and a fixed downward ankle position (equinus) are characteristic findings.",
      source: 1
    }
  },
  {
    id: "physiologic-genu-varum",
    answer: "Physiologic genu varum",
    aliases: ["genu varum", "physiological genu varum", "physiologic bowing", "bow legs", "bowlegs", "bowed legs", "physiological bow legs"],
    category: "Developmental variant",
    topic: "Orthopedics",
    question: "My 18-month-old's legs look curved. Is this how legs usually grow?",
    clues: [
      { label: "At home", text: "The shape became more obvious when the child began to walk." },
      { label: "Both legs", text: "The curve looks much the same on the left and right. The child walks comfortably." },
      { label: "Over time", text: "Family photos taken several months apart show the legs gradually straightening." },
      { label: "Standing", text: "When the ankles meet, there's still a gap between the knees." },
      { label: "Measurement", text: "The gap to record is the distance between the inner femoral condyles." }
    ],
    explanation: "Symmetrical bowing often becomes easier to see as toddlers start to walk. It usually improves by age two or three. Checking how each leg changes with growth is more useful than a single photograph.",
    sources: [
      { org: "Royal Children's Hospital Melbourne", title: "Bowed legs – genu varum", url: "https://www.rch.org.au/ortho/for_health_professionals/Bowed_legs_%E2%80%93_genu_varum/" },
      { org: "Royal Children's Hospital Melbourne", title: "Bow legs and knock knees in children", url: "https://www.rch.org.au/uploadedFiles/Main/Content/ortho/factsheets/BOWLEGS.pdf" }
    ],
    followup: {
      prompt: "At follow-up, which change would prompt you to refer a toddler with bowed legs for orthopedic assessment?",
      options: ["One leg is becoming more bowed while the other straightens", "The gap between the knees is shrinking on repeat measurements", "Both legs still have a slight, improving curve at 20 months"],
      correct: 0,
      rationale: "Progressive bowing on one side warrants assessment for an underlying cause. Age, symmetry and the direction of change all matter.",
      source: 0
    }
  },
  {
    id: "physiologic-genu-valgum",
    answer: "Physiologic genu valgum",
    aliases: ["genu valgum", "physiological genu valgum", "knock knees", "knock-knees", "knocked knees", "physiologic knock knees"],
    category: "Developmental variant",
    topic: "Orthopedics",
    question: "My four-year-old's knees touch when she stands. Will her legs straighten?",
    clues: [
      { label: "Age", text: "This pattern is especially common between ages three and five." },
      { label: "Growth", text: "As a toddler, her legs curved the other way. Now both sides have changed together." },
      { label: "Function", text: "She plays without pain or a limp. Her knees look evenly angled when she faces you." },
      { label: "Standing", text: "With the knees just touching, there is space between the inner ankle bones." },
      { label: "Measurement", text: "The intermalleolar distance records the size of that space." }
    ],
    explanation: "Mild, symmetrical knock knees are common in preschoolers. For most children the angle decreases as they grow, usually by around age eight.",
    sources: [
      { org: "Royal Children's Hospital Melbourne", title: "Knocked knees – genu valgum", url: "https://www.rch.org.au/ortho/for_health_professionals/Knocked_knees_%E2%80%93_genu_valgum/" },
      { org: "Royal Children's Hospital Melbourne", title: "Bow legs and knock knees in children", url: "https://www.rch.org.au/uploadedFiles/Main/Content/ortho/factsheets/BOWLEGS.pdf" }
    ],
    followup: {
      prompt: "A four-year-old stands with knees touching and ankles apart. You want to track the alignment over time. Which measurement will you record?",
      options: ["The gap between the knees with the ankles touching", "The angle of the feet during walking", "The gap between the inner ankle bones with the knees touching"],
      correct: 2,
      rationale: "Record the intermalleolar distance in standing. Using the same position each time makes it easier to see whether the knee angle is improving.",
      source: 0
    }
  }
];
