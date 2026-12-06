window.CONSULTATIONS = {
  "congenital-muscular-torticollis": {
    question: "Why does my baby always turn to the same side in family photos?",
    followup: {
      prompt: "A baby referred for a head tilt also has trouble following a face with their eyes. What should the physiotherapist do next?",
      options: ["Increase time spent practicing neck rotation", "Discuss the visual finding with the baby’s primary care clinician", "Recheck vision once neck movement is symmetrical"],
      correct: 1,
      rationale: "Poor visual tracking is a reason to look beyond muscle tightness. The torticollis guideline recommends consulting the infant’s primary care clinician when screening suggests another cause of asymmetry.",
      source: 1
    }
  },
  "clubfoot": {
    question: "The casts are off and our baby’s foot looks straight. Why do we still need boots and a bar?",
    followup: {
      prompt: "After Ponseti casting, a baby’s foot looks well corrected. What are the prescribed boots and bar for?",
      options: ["Holding the correction as the foot grows", "Strengthening the calf before the first steps", "Helping both feet reach the same shoe size"],
      correct: 0,
      rationale: "A corrected clubfoot can turn inward again, even after successful casting. The brace helps maintain the position gained with treatment.",
      source: 0
    }
  },
  "perthes-disease": {
    question: "My seven-year-old points to his knee. Why are you checking his hip?",
    followup: {
      prompt: "A seven-year-old has an intermittent limp and knee pain. The knee exam is unremarkable. Which movement check is especially useful when considering Perthes disease?",
      options: ["Knee extension and patellar mobility", "Ankle dorsiflexion with the knee bent and straight", "Hip internal rotation and abduction"],
      correct: 2,
      rationale: "Hip conditions can be felt at the knee. Perthes disease commonly restricts turning the thigh inward and moving it out to the side. These findings help direct further assessment.",
      source: 0
    }
  },
  "sever-disease": {
    question: "Why do my heels hurt after soccer practice, even when I haven’t landed awkwardly?",
    followup: {
      prompt: "A parent asks whether an X-ray will prove that their runner’s heel pain is Sever disease. What is the most accurate answer?",
      options: ["Matching changes in both heels establish the diagnosis", "The heel can look similar in children with and without pain", "A visible growth plate confirms the source of the pain"],
      correct: 1,
      rationale: "The history and heel examination matter. An X-ray can help investigate another cause, such as a fracture, when the presentation calls for it.",
      source: 0
    }
  },
  "osgood-schlatter-disease": {
    question: "There’s a sore bump below my kneecap. Do I have to sit out the whole basketball season?",
    followup: {
      prompt: "A basketball player with diagnosed Osgood-Schlatter disease has a mild ache that settles soon after practice. They move comfortably and have no limp. What advice fits?",
      options: ["Continue as tolerated and adjust if pain starts to affect play", "Wait until the bump disappears before playing again", "Avoid running and jumping until the growth plate closes"],
      correct: 0,
      rationale: "With mild symptoms, a player can usually stay involved. A limp, substantial pain at rest, or pain that interferes with participation calls for reviewing the activity plan.",
      source: 0
    }
  },
  "developmental-dysplasia-hip": {
    question: "Our baby was breech and seems comfortable. Why did the doctor ask for a hip scan?",
    followup: {
      prompt: "A six-week-old born breech needs hip imaging. Which study can show how the femoral head sits in the socket at this age?",
      options: ["A standing pelvis radiograph", "A CT scan of both hips", "A hip ultrasound"],
      correct: 2,
      rationale: "Ultrasound shows the position of the femoral head in a young infant. Breech presentation increases the chance of hip dysplasia even when the baby appears comfortable.",
      source: 1
    }
  },
  "adolescent-idiopathic-scoliosis": {
    question: "One side of my teenager’s back sticks out when she ties her shoes. What are you looking for?",
    followup: {
      prompt: "A teenager bends forward during a scoliosis screen. Which finding gives the examiner a reason to investigate further?",
      options: ["Their fingertips stop above their shoes", "The ribs are more prominent on one side", "Their upper back rounds evenly"],
      correct: 1,
      rationale: "The forward bend brings rib asymmetry into view. If a spinal curve is suspected, radiographs show its size and shape.",
      source: 0
    }
  },
  "flexible-flatfoot": {
    question: "My child’s arches disappear when he stands. Do we need to buy special shoes?",
    followup: {
      prompt: "A child’s arches return on tiptoe. Both feet are comfortable, and the child keeps up at play. What would you tell the family?",
      options: ["Painless flexible flatfoot usually needs no treatment", "Order custom inserts now to help form the arches", "Start heel-cord stretches solely to change the foot shape"],
      correct: 0,
      rationale: "An arch that reappears on tiptoe is typical of a flexible foot. Whether the child has pain or difficulty with activity matters more for treatment than the standing footprint.",
      source: 0
    }
  },
  gmfcs: {
    question: "She took a few steps in clinic but uses a walker at school. Which should count when we describe her mobility?",
    followup: {
      prompt: "An eight-year-old with cerebral palsy takes a few steps without support in therapy. How should the team choose a GMFCS level?",
      options: ["Use the best unaided steps seen in the clinic", "Use the level the team hopes the child will reach", "Ask how the child usually gets around across everyday settings"],
      correct: 2,
      rationale: "The age-band descriptions reflect everyday performance. A new skill seen once in clinic and a goal for next year can both be worth recording separately.",
      source: 0
    }
  },
  aims: {
    question: "She’s getting stronger on her tummy, but sitting is still hard. How would you look at the whole picture?",
    followup: {
      prompt: "You have watched an infant move on their tummy and back during an Alberta Infant Motor Scale assessment. What else is part of the observation?",
      options: ["Grasping and transferring objects", "Movement in sitting and standing", "Feeding and visual tracking"],
      correct: 1,
      rationale: "The AIMS covers four positions. Watching the infant in sitting and standing as well as on the floor helps capture a wider range of gross motor skills.",
      source: 0
    }
  },
  fms: {
    question: "He walks from the sofa to the table but uses his chair on a school trip. How do we put both on the form?",
    followup: {
      prompt: "A child with cerebral palsy walks at home, uses crutches at school and uses a wheelchair for long outings. How should the Functional Mobility Scale capture that?",
      options: ["Rate usual mobility separately over 5, 50 and 500 meters", "Choose the most independent method and use it for all distances", "Average the three methods into one rating"],
      correct: 0,
      rationale: "Short, medium and long distances stand for different parts of a child’s day. Each distance gets its own rating based on what the child or family says they usually do.",
      source: 0
    }
  },
  gmfm: {
    question: "Getting up from the floor is easier now. How can we show that progress at the next visit?",
    followup: {
      prompt: "A child with cerebral palsy still uses the same mobility aid but is learning to stand from the floor. Which measure was designed to track changes in gross motor skills over time?",
      options: ["Gross Motor Function Classification System", "Functional Mobility Scale", "Gross Motor Function Measure"],
      correct: 2,
      rationale: "The GMFM records performance on individual motor tasks. It can capture gains in a skill even when the child’s broad mobility classification stays the same.",
      source: 0
    }
  },
  hine: {
    question: "At this infant’s follow-up, how can we document posture, movement and reflexes in a consistent way?",
    followup: {
      prompt: "In the AACPDM early-detection pathway for an eight-month-old at risk of cerebral palsy, which investigation is interpreted alongside the HINE when available?",
      options: ["An anteroposterior pelvis radiograph", "A brain MRI", "A lower-limb nerve conduction study"],
      correct: 1,
      rationale: "The pathway uses the infant’s neurological examination together with evidence of brain injury on MRI. It also gives guidance for assessment where MRI is unavailable.",
      source: 1
    }
  },
  hat: {
    question: "The same arm feels stiff when I move it and twists when he reaches. Can both findings be present?",
    followup: {
      prompt: "A child’s Hypertonia Assessment Tool exam has positive findings for spasticity and for dystonia in the same arm. How should this be recorded?",
      options: ["As a mixed pattern in that limb", "As whichever type has more positive items", "As an inconclusive assessment to be repeated"],
      correct: 0,
      rationale: "The HAT allows more than one type of hypertonia in a limb. A positive item in each of two groups supports recording both types.",
      source: 0
    }
  },
  "chop-intend": {
    question: "This baby can move a leg along the mat but can’t lift it yet. Which assessment will pick up that change?",
    followup: {
      prompt: "A team wants to track small gains in an infant with marked neuromuscular weakness. What makes CHOP INTEND suitable?",
      options: ["It uses supported standing time as its main outcome", "It classifies walking at home, school and in the community", "It gives credit for movement when the effect of gravity is reduced"],
      correct: 2,
      rationale: "The scale can capture movement before an infant can lift the limb against gravity. Its items were designed for infants with very limited strength.",
      source: 1
    }
  },
  nsaa: {
    question: "Our patient with Duchenne still walks. What can we track now that will be useful at his next visit?",
    followup: {
      prompt: "At follow-up for a walking child with Duchenne muscular dystrophy, which pair of timings belongs with the North Star Ambulatory Assessment?",
      options: ["Climbing four steps and walking for six minutes", "Rising from the floor and covering 10 meters", "Standing on one foot and sitting from standing"],
      correct: 1,
      rationale: "The NSAA records floor-rise time and the time to run or walk 10 meters alongside the task scores. A timing can change while a child still completes the task.",
      source: 0
    }
  },
  "hip-surveillance": {
    question: "His hips don’t hurt. Why does the cerebral palsy team keep asking for pelvic X-rays?",
    followup: {
      prompt: "A child with cerebral palsy has no hip pain. A standardized pelvic X-ray shows 35% migration. What does the AACPDM hip surveillance pathway recommend?",
      options: ["Refer to a pediatric orthopedic surgeon", "Wait for pain before referring", "Reassess only if walking ability changes"],
      correct: 0,
      rationale: "In this pathway, migration above 30% warrants orthopedic referral even without pain. The referral is for specialist assessment and does not determine treatment.",
      source: 0
    }
  },
  "developmental-coordination-disorder": {
    question: "He wants to catch a ball with his classmates. Why does it take so much practice when other children pick it up?",
    followup: {
      prompt: "A child with developmental coordination disorder wants to join a catching game at recess. What is the most direct first therapy activity for that goal?",
      options: ["Start with general grip strengthening", "Work through a sequence of balance exercises", "Practice catching with a partner at a manageable distance"],
      correct: 2,
      rationale: "The Canadian Paediatric Society favors task-specific practice. Starting with a catch the child can nearly manage lets them work on the game they want to join.",
      source: 0
    }
  },
  "constraint-induced-movement-therapy": {
    question: "She can use her left hand, but the right one takes over every time. How can we give the left a chance to practice?",
    followup: {
      prompt: "After a block of one-handed practice, a child’s goal is to open their lunchbox. Which task fits the bimanual phase of therapy?",
      options: ["Reach for the lunchbox with the more affected hand alone", "Hold the box steady with one hand and work the latch with the other", "Have an adult stabilize the box while the child opens the latch"],
      correct: 1,
      rationale: "Bimanual practice gives each hand a job in the same task. Stabilizing the box is just as much a part of opening a lunchbox as releasing the latch.",
      source: 0
    }
  },
  "central-hypotonia": {
    question: "She topples over when she reaches for a toy. How much support should I give her so she can still do the reaching?",
    followup: {
      prompt: "An infant with central hypotonia wants a toy but loses balance when reaching in sitting. Which setup best encourages active practice?",
      options: ["Support the trunk enough for the infant to reach for the toy", "Guide the infant’s hand through every reach", "Delay reaching games until the infant sits independently"],
      correct: 0,
      rationale: "A stable base frees the infant to try the movement. The AACPDM pathway encourages child-initiated play with enough support for the child to take part.",
      source: 0
    }
  },
  dystonia: {
    question: "Why does his arm twist as he reaches for his cup, even though it looks relaxed a moment earlier?",
    followup: {
      prompt: "A child with cerebral palsy has intermittent twisting postures that are hard to see at rest. What observation would best capture their effect on dressing?",
      options: ["Measure passive elbow range while the child rests", "Test resistance to a quick passive stretch in lying", "Watch the child reach into a sleeve and note which muscles activate"],
      correct: 2,
      rationale: "Purposeful movement can bring out dystonia, including unwanted activity in other muscles. Watching a familiar task shows which part of dressing becomes difficult.",
      source: 0
    }
  },
  "gowers-sign": {
    question: "Why does my child push up on his thighs to get off the floor?",
    followup: {
      prompt: "A child rises from the floor by pushing on their thighs with both hands. What does that observation most directly suggest?",
      options: ["Restricted ankle dorsiflexion is the main barrier", "The arms are helping compensate for weakness around the hips and thighs", "The child has weaker handgrip than expected"],
      correct: 1,
      rationale: "Using the hands on the legs helps the child bring the trunk upright. This finding can occur with more than one cause of proximal weakness, so the cause needs its own assessment.",
      source: 0
    }
  },
  "corrected-age": {
    question: "Our baby came eight weeks early. Which age should we use when we talk about new movement skills?",
    followup: {
      prompt: "An infant born at 32 weeks of gestation is now 24 weeks past birth. Which age gives the family a starting point for discussing motor milestones?",
      options: ["16 weeks", "24 weeks", "32 weeks"],
      correct: 0,
      rationale: "The baby arrived eight weeks before the estimated due date. Subtracting those eight weeks from 24 gives a corrected age of 16 weeks.",
      source: 0
    }
  },
  "tummy-time": {
    question: "My newborn protests the minute I put her on her front. What would a manageable start look like?",
    followup: {
      prompt: "A healthy newborn tolerates only a short spell of play on their tummy. How can the family start?",
      options: ["Wait for steady head control before trying again", "Save up the day’s practice for one long session", "Try brief supervised spells while awake, with a familiar face nearby"],
      correct: 2,
      rationale: "A few short opportunities, such as after a diaper change, are a workable starting point. Build up as the baby gets comfortable and place them on their back for sleep.",
      source: 0
    }
  }
};
