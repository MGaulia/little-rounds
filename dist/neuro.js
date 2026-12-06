window.NEURO_CASES = [
  {
    id: "hip-surveillance",
    answer: "Hip surveillance",
    aliases: ["Cerebral palsy hip surveillance", "Hip surveillance in cerebral palsy", "CP hip surveillance"],
    category: "Surveillance",
    topic: "Neurorehabilitation",
    clues: [
      { label: "Purpose", text: "A child with cerebral palsy returns for regular checks even though sitting is comfortable and the family reports no pain." },
      { label: "Timing", text: "The interval between checks depends partly on the child’s age and Gross Motor Function Classification System level." },
      { label: "Examination", text: "At a visit, the team asks about pain and measures how far each thigh can move away from the midline." },
      { label: "Imaging", text: "The team also uses a front-view pelvic X-ray taken with the child lying on their back." },
      { label: "Measurement", text: "Migration percentage tracks how much of the femoral head extends beyond the outer edge of the socket." }
    ],
    explanation: "Hip surveillance combines repeated clinical checks with standardized pelvic X-rays. Tracking femoral head migration can identify displacement early enough for specialist assessment.",
    sources: [
      { org: "AACPDM", title: "Hip Surveillance in Cerebral Palsy", url: "https://www.aacpdm.org/publications/care-pathways/hip-surveillance-in-cerebral-palsy" }
    ]
  },
  {
    id: "developmental-coordination-disorder",
    answer: "Developmental coordination disorder",
    aliases: ["DCD", "Developmental co-ordination disorder", "Developmental motor coordination disorder", "Dyspraxia"],
    category: "Condition",
    topic: "Motor development",
    clues: [
      { label: "History", text: "A child may reach early milestones on time but struggle to learn new movement skills as play becomes more demanding." },
      { label: "Participation", text: "These difficulties persist and interfere with everyday activities such as schoolwork or playground games." },
      { label: "Examples", text: "Catching a ball, learning to ride a bicycle or using scissors may take unusual effort despite chances to practice." },
      { label: "Assessment", text: "A therapist can measure motor performance with standardized testing. The assessment also considers vision, neurological conditions and intellectual development." },
      { label: "Defining feature", text: "Learning and carrying out coordinated movements falls well below expectations for the child’s age and opportunity to learn." }
    ],
    explanation: "DCD affects how children learn and perform motor skills. Assessment brings together early history, daily impact and motor testing, and checks whether another condition better explains the difficulties.",
    sources: [
      { org: "Canadian Paediatric Society", title: "Assessment, diagnosis, and management of developmental coordination disorder", url: "https://cps.ca/en/documents/position/developmental-coordination-disorder" },
      { org: "NHS", title: "Developmental co-ordination disorder (dyspraxia) in children", url: "https://www.nhs.uk/conditions/developmental-coordination-disorder-dyspraxia/" }
    ]
  },
  {
    id: "constraint-induced-movement-therapy",
    answer: "Constraint-induced movement therapy",
    aliases: ["CIMT", "Constraint induced movement therapy", "mCIMT", "Modified constraint-induced movement therapy", "Constraint therapy"],
    category: "Intervention",
    topic: "Neurorehabilitation",
    clues: [
      { label: "Population", text: "This approach can help children who have difficulty using one arm after a childhood stroke or because of cerebral palsy." },
      { label: "Goal", text: "Sessions give the more affected arm repeated chances to take the lead in practical tasks." },
      { label: "Program design", text: "Some programs follow this one-handed practice with a separate phase of two-handed activities." },
      { label: "Equipment", text: "A removable cast or glove can form part of the practice session." },
      { label: "Defining feature", text: "For part of the session, a mitt limits the less affected hand so the child can practice with the other." }
    ],
    explanation: "CIMT pairs intensive practice of meaningful tasks with temporary restriction of the less affected limb. Bimanual training practices how the two hands work together and can follow CIMT.",
    sources: [
      { org: "Cincinnati Children’s", title: "Constraint Induced Movement Therapy (CIMT) plus Bimanual Training (BIT)", url: "https://www.cincinnatichildrens.org/service/o/ot-pt/services/cimt" },
      { org: "NICE", title: "Spasticity in under 19s: management, recommendation 1.2.11", url: "https://www.nice.org.uk/guidance/cg145/resources/spasticity-in-under-19s-management-pdf-35109572514757#page=14" }
    ]
  },
  {
    id: "central-hypotonia",
    answer: "Central hypotonia",
    aliases: ["Centrally mediated hypotonia", "Central low muscle tone", "Central hypotonicity"],
    category: "Movement finding",
    topic: "Motor development",
    clues: [
      { label: "Function", text: "An infant with this finding may have difficulty getting into sitting or maintaining a position to reach for a toy." },
      { label: "Distribution", text: "It may affect the neck, trunk and limbs together, or be more noticeable in particular body regions." },
      { label: "Associated findings", text: "Weakness and reduced joint stability may accompany this change in muscle tone." },
      { label: "Examination", text: "The examiner feels less resistance than expected when moving a relaxed limb passively." },
      { label: "Localization", text: "The full term specifies that the low tone arises from dysfunction within the central nervous system." }
    ],
    explanation: "Central hypotonia describes low muscle tone of central nervous system origin. Passive movement helps assess tone, while observing activities such as reaching or sitting shows how the child’s movement is affected.",
    sources: [
      { org: "AACPDM", title: "Central Hypotonia", url: "https://www.aacpdm.org/publications/care-pathways/central-hypotonia" }
    ]
  },
  {
    id: "dystonia",
    answer: "Dystonia",
    aliases: ["Dystonia in cerebral palsy", "Cerebral palsy with dystonia"],
    category: "Movement finding",
    topic: "Neurorehabilitation",
    clues: [
      { label: "Context", text: "In children with cerebral palsy, this movement disorder can interfere with sitting comfortably and with daily care." },
      { label: "Trigger", text: "Trying to make a purposeful movement may bring the unwanted movement on or make it more apparent." },
      { label: "Overflow", text: "As the child moves one body part, muscles elsewhere may activate involuntarily." },
      { label: "Pattern", text: "The movement often follows a recognizable twisting pattern and can sometimes look tremulous." },
      { label: "Contractions", text: "Involuntary contractions may hold the child in a posture or come and go, causing repetitive movements." }
    ],
    explanation: "Dystonia produces patterned postures or movements and can become more evident during a task. A child with predominantly spastic cerebral palsy can also have dystonia.",
    sources: [
      { org: "AACPDM", title: "Cerebral Palsy and Dystonia", url: "https://www.aacpdm.org/publications/care-pathways/dystonia-in-cerebral-palsy" }
    ]
  },
  {
    id: "gowers-sign",
    answer: "Gowers sign",
    aliases: ["Gowers' sign", "Gower's sign", "Gower sign", "Gowers maneuver", "Gowers manoeuvre", "Gowers' maneuver", "Gowers' manoeuvre"],
    category: "Movement finding",
    topic: "Neurorehabilitation",
    clues: [
      { label: "Observation", text: "Watch a child get up from the floor after playing. The way they get there matters as much as whether they reach standing." },
      { label: "Location", text: "It points to weakness in muscles around the hips and upper legs." },
      { label: "Clinical setting", text: "The finding is associated with Duchenne muscular dystrophy and can occur in other conditions that cause proximal weakness." },
      { label: "Task", text: "The therapist watches how the child moves from the floor to standing and where they place their hands." },
      { label: "Movement pattern", text: "The child pushes with their hands against their own legs to bring the trunk upright." }
    ],
    explanation: "Gowers sign describes using the arms to help overcome proximal lower-limb weakness when rising. It identifies a movement pattern with several possible causes.",
    sources: [
      { org: "National Library of Medicine", title: "MedGen: Gowers sign", url: "https://www.ncbi.nlm.nih.gov/medgen/65865" },
      { org: "Muscular Dystrophy Association", title: "Duchenne Muscular Dystrophy Fact Sheet", url: "https://www.mda.org/sites/default/files/2026/03/Duchenne-Muscular-Dystrophy-DMD-Fact-Sheet.pdf#page=3" }
    ]
  },
  {
    id: "corrected-age",
    answer: "Corrected age",
    aliases: ["Adjusted age", "Age corrected for prematurity", "Age adjusted for prematurity"],
    category: "Developmental concept",
    topic: "Motor development",
    clues: [
      { label: "Purpose", text: "A baby born early comes for follow-up. The date of birth tells only part of the story when you discuss new skills." },
      { label: "Population", text: "The American Academy of Pediatrics describes its use for developmental expectations during the first two years after a preterm birth." },
      { label: "Dates", text: "It takes account of both the infant’s actual birthday and the estimated due date." },
      { label: "Worked example", text: "For a baby born six weeks early and seen 20 weeks after birth, this value is 14 weeks." },
      { label: "Calculation", text: "Start with the time since birth and subtract the number of weeks the baby arrived before their due date." }
    ],
    explanation: "Corrected age uses the estimated due date as the starting point. It helps families and clinicians interpret early motor milestones in infants born prematurely.",
    sources: [
      { org: "American Academy of Pediatrics", title: "Corrected Age for Preemies", url: "https://www.healthychildren.org/English/ages-stages/baby/preemie/pages/Corrected-Age-For-Preemies.aspx" }
    ]
  },
  {
    id: "tummy-time",
    answer: "Tummy time",
    aliases: ["Supervised tummy time", "Awake tummy time", "Supervised prone play", "Prone play", "Awake prone positioning", "Supervised awake prone positioning"],
    category: "Intervention",
    topic: "Motor development",
    clues: [
      { label: "Setting", text: "A caregiver can make this brief play activity part of everyday routines, such as after a diaper change." },
      { label: "Engagement", text: "A familiar face or a toy to reach for can help the infant engage in the activity." },
      { label: "Movement", text: "It gives an infant practice using muscles involved in rolling and crawling." },
      { label: "Safety", text: "The infant stays awake with an adult closely supervising. The recommended starting position for sleep is on the back." },
      { label: "Position", text: "The baby plays lying on their front, with the belly against the supporting surface." }
    ],
    explanation: "Tummy time is supervised play in prone while the infant is awake. It gives babies opportunities to reach and build movement skills during the day.",
    sources: [
      { org: "American Academy of Pediatrics", title: "Back to Sleep, Tummy to Play: Give Your Baby a Safe, Strong Start", url: "https://www.healthychildren.org/English/ages-stages/baby/sleep/Pages/back-to-sleep-tummy-to-play.aspx" }
    ]
  }
];
