window.ASSESSMENT_CASES = [
  {
    id: "gmfcs",
    answer: "Gross Motor Function Classification System",
    aliases: ["GMFCS", "GMFCS-E&R", "GMFCS-ER", "Gross Motor Function Classification System Expanded and Revised"],
    category: "Classification",
    topic: "Neurorehabilitation",
    clues: [
      { label: "Purpose", text: "At a school meeting, the family and therapist need a common way to describe how a child with cerebral palsy gets around." },
      { label: "Daily life", text: "How the child gets around at home, at school, and in the community guides the choice." },
      { label: "Movement", text: "Consider how the child sits, transfers, and moves from place to place, including any mobility devices they use." },
      { label: "Age bands", text: "The descriptions change with age. The expanded version includes a band for young people aged 12 to 18." },
      { label: "Structure", text: "Choose the best fit from five levels of gross motor function, labeled I through V." }
    ],
    explanation: "The GMFCS classifies a child's usual gross motor performance. A child may show a skill once in the clinic while relying on different ways of moving through a full school day. Those everyday choices matter when identifying the level.",
    sources: [
      { org: "CanChild, McMaster University", title: "GMFCS Expanded and Revised · Introduction and user instructions", url: "https://canchild.ca/wp-content/uploads/2025/03/GMFCS-ER_English-ACCESS.pdf?license=yes" }
    ]
  },
  {
    id: "aims",
    answer: "Alberta Infant Motor Scale",
    aliases: ["AIMS"],
    category: "Assessment",
    topic: "Motor development",
    clues: [
      { label: "Age range", text: "This measure follows emerging movement skills from birth through independent walking." },
      { label: "Observation", text: "The examiner watches how the infant moves. The total can be plotted against age to find a percentile." },
      { label: "Movement detail", text: "For each skill, look at the infant's posture, where weight is supported, and which movements lift against gravity." },
      { label: "Positions", text: "The examiner watches the infant in four positions. These are lying on the tummy, lying on the back, sitting, and standing." },
      { label: "Development", text: "A team at the University of Alberta developed this 58-item infant scale." }
    ],
    explanation: "The AIMS gives a structured account of an infant's gross motor development across four positions. Its age-based percentile helps put the observed skills in the context of the reference group.",
    sources: [
      { org: "University of Alberta", title: "Piper and colleagues · Construction and validation of the Alberta Infant Motor Scale", url: "https://pubmed.ncbi.nlm.nih.gov/1468050/" },
      { org: "Elsevier", title: "Piper and Darrah · Motor Assessment of the Developing Infant, 2nd edition", url: "https://shop.elsevier.com/books/motor-assessment-of-the-developing-infant/piper/978-0-323-76057-7" }
    ]
  },
  {
    id: "fms",
    answer: "Functional Mobility Scale",
    aliases: ["FMS", "Functional Mobility Scale version 2"],
    category: "Assessment",
    topic: "Neurorehabilitation",
    clues: [
      { label: "Daily life", text: "A child with cerebral palsy may walk in the kitchen and use a wheelchair on an outing. This measure makes room for both." },
      { label: "Method", text: "Ask the child or a parent what they use on an ordinary day." },
      { label: "Setting", text: "Home, school, and the wider community each have their own rating." },
      { label: "Mobility aids", text: "Each rating reflects the child's usual way of covering that distance, including the use of crutches, a walker, or wheeled mobility." },
      { label: "Distances", text: "The three reference distances are 5, 50, and 500 meters." }
    ],
    explanation: "The FMS was developed in Melbourne for children with cerebral palsy aged 4 to 18. Reporting the three ratings separately preserves differences that a single mobility score could hide.",
    sources: [
      { org: "The Royal Children's Hospital Melbourne", title: "The Functional Mobility Scale · Version 2", url: "https://www.rch.org.au/uploadedFiles/Main/Content/ortho/MOBILITYSCALE.pdf" }
    ]
  },
  {
    id: "gmfm",
    answer: "Gross Motor Function Measure",
    aliases: ["GMFM", "GMFM-88", "GMFM-66", "Gross Motor Function Measure 88", "Gross Motor Function Measure 66"],
    category: "Assessment",
    topic: "Neurorehabilitation",
    clues: [
      { label: "Purpose", text: "A child with cerebral palsy has been practicing getting up from the floor. The therapist wants to track what changes between visits." },
      { label: "Method", text: "Watch the child try each task and score how much they manage." },
      { label: "Skills", text: "Tasks range from moving on the floor to standing, running, and jumping." },
      { label: "Structure", text: "The original measure groups tasks into five dimensions. Crawling and kneeling share a dimension." },
      { label: "Versions", text: "The original version contains 88 items. A second version uses a subset of 66." }
    ],
    explanation: "The GMFM measures change in the gross motor tasks a child can perform. A child can gain items on this measure while their broad classification of everyday mobility stays the same.",
    sources: [
      { org: "CanChild, McMaster University", title: "Gross Motor Function Measure · GMFM-88 and GMFM-66", url: "https://canchild.ca/resources/44-gross-motor-function-measure-gmfm/" },
      { org: "CanChild, McMaster University", title: "GMFM score sheet · Instrument description and dimensions", url: "https://canchild.ca/system/tenon/assets/attachments/000/003/355/original/gmfm-88_and_66_scoresheet-V4.pdf?license=yes" }
    ]
  },
  {
    id: "hine",
    answer: "Hammersmith Infant Neurological Examination",
    aliases: ["HINE", "Hammersmith Infant Neurological Evaluation", "Hammersmith Infant Neurologic Examination", "Hammersmith Infant Neurological Exam"],
    category: "Assessment",
    topic: "Motor development",
    clues: [
      { label: "Purpose", text: "This exam documents an infant's neurological findings during a short clinical visit." },
      { label: "Clinical context", text: "The AACPDM includes it alongside brain MRI in an early detection pathway for infants at risk of cerebral palsy." },
      { label: "Observation", text: "The examiner records developmental milestones and behavior separately from the scored neurological findings." },
      { label: "Domains", text: "The scored exam covers cranial nerves, posture, movement, muscle tone, and reflexes and reactions." },
      { label: "Structure", text: "There are 26 neurological items, each worth up to three points. A complete exam has a maximum score of 78." }
    ],
    explanation: "The HINE brings together several aspects of an infant's neurological examination in one profile. Age matters when interpreting a score because typical responses on some tone and reflex items change during infancy.",
    sources: [
      { org: "Mac Keith Press", title: "Hammersmith Infant Neurological Examination · Guidance notes", url: "https://www.mackeith.co.uk/wp-content/uploads/2025/06/Hammersmith-Infant-Neurological-Examination-HINE-Guidance-notes-update-10.06.2025.pdf" },
      { org: "AACPDM", title: "Early Detection of Cerebral Palsy · Care pathway", url: "https://www.aacpdm.org/publications/care-pathways/early-detection-of-cerebral-palsy/" }
    ]
  },
  {
    id: "hat",
    answer: "Hypertonia Assessment Tool",
    aliases: ["HAT"],
    category: "Assessment",
    topic: "Neurorehabilitation",
    clues: [
      { label: "Purpose", text: "A clinician finds increased muscle tone and wants to describe which type is present." },
      { label: "Population", text: "The developers give instructions for children and young people aged 4 to 19 with increased tone in at least one limb." },
      { label: "Method", text: "Each affected limb is examined separately. More than one tone pattern can be identified in the same limb." },
      { label: "Findings", text: "The examiner is looking for spasticity, dystonia and rigidity." },
      { label: "Format", text: "Holland Bloorview's tool uses seven yes-or-no items to identify types of hypertonia." }
    ],
    explanation: "The HAT helps identify which forms of hypertonia are present in each examined limb. Findings from more than one group can describe mixed tone, a useful distinction when communicating what the examiner felt or observed.",
    sources: [
      { org: "Holland Bloorview Kids Rehabilitation Hospital", title: "Hypertonia Assessment Tool · Clinician education", url: "https://research.hollandbloorview.ca/research-education/bloorview-research-institute/outcome-measures/hypertonia-assessment-tool-hat/hat" }
    ]
  },
  {
    id: "chop-intend",
    answer: "CHOP INTEND",
    aliases: ["CHOP-INTEND", "Children's Hospital of Philadelphia Infant Test of Neuromuscular Disorders", "Childrens Hospital of Philadelphia Infant Test of Neuromuscular Disorders", "Infant Test of Neuromuscular Disorders"],
    category: "Assessment",
    topic: "Neurorehabilitation",
    clues: [
      { label: "Purpose", text: "A small movement on the mat can earn credit for a baby with severe neuromuscular weakness." },
      { label: "Movement", text: "The examiner considers movements the infant makes spontaneously as well as responses elicited during the exam." },
      { label: "Development", text: "Infants with type 1 spinal muscular atrophy took part in developing this measure." },
      { label: "Format", text: "Sixteen items contribute to a total of up to 64 points." },
      { label: "Name", text: "The name begins with the initials of the children's hospital in Philadelphia where the test was developed." }
    ],
    explanation: "CHOP INTEND records motor performance even when an infant has little movement against gravity. Its full name is the Children's Hospital of Philadelphia Infant Test of Neuromuscular Disorders.",
    sources: [
      { org: "Children's Hospital of Philadelphia", title: "Glanzman and colleagues · CHOP INTEND development and reliability", url: "https://pubmed.ncbi.nlm.nih.gov/20074952/" },
      { org: "POD-NMD", title: "CHOP-INTEND · Measurement framework", url: "https://pod-nmd.org/assessment/chop/" }
    ]
  },
  {
    id: "nsaa",
    answer: "North Star Ambulatory Assessment",
    aliases: ["NSAA", "North Star", "Northstar Ambulatory Assessment", "North Star Ambulatory Assessment for Duchenne muscular dystrophy"],
    category: "Assessment",
    topic: "Neurorehabilitation",
    clues: [
      { label: "Purpose", text: "At each neuromuscular clinic visit, the team checks which standing and walking tasks the child can still manage." },
      { label: "Population", text: "Physiotherapists developed it specifically for walking children with Duchenne muscular dystrophy." },
      { label: "Activities", text: "Activities include getting up from the floor, standing on one leg, and hopping." },
      { label: "Timed tasks", text: "The examiner records how long it takes to rise from the floor and to run or walk 10 meters." },
      { label: "Structure", text: "Seventeen items are each rated from zero to two, giving a maximum total of 34." }
    ],
    explanation: "The NSAA captures several components of mobility that matter in Duchenne muscular dystrophy. The total score summarizes performance across tasks, while the timed floor rise and 10-meter run or walk provide additional detail.",
    sources: [
      { org: "UK North Star Clinical Network", title: "North Star Ambulatory Assessment · Manual", url: "https://www.pod-nmd.org/wp-content/uploads/2023/11/NSAA-_Manual_-15102020-Copy.pdf" },
      { org: "Shirley Ryan AbilityLab", title: "North Star Ambulatory Assessment · RehabMeasures Database", url: "https://www.sralab.org/rehabilitation-measures/north-star-ambulatory-assessment" }
    ]
  }
];
