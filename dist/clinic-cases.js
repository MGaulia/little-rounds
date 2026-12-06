window.CLINIC_CASES = [
  {
    id: 'patellofemoral-pain', answer: 'Patellofemoral pain', aliases: ['PFP', 'PFPS', 'patellofemoral pain syndrome', "runner’s knee"],
    topic: 'Orthopedics', category: 'Condition',
    question: 'Why does my knee ache on the stairs after basketball?',
    clues: [
      {label: 'History', text: 'A 14-year-old has been playing more basketball lately. There was no fall or single painful landing.'},
      {label: 'At school', text: 'Getting up after a whole lesson sitting with the knee bent brings on the same ache.'},
      {label: 'In the gym', text: 'Squatting and going downstairs both reproduce it.'},
      {label: 'Where it hurts', text: 'The ache spreads around and behind the kneecap. The bump at the top of the shin is comfortable.'},
      {label: 'Assessment', text: 'Other causes of anterior knee pain have been assessed. Loading the joint between the kneecap and thigh bone brings on the familiar pain.'}
    ],
    explanation: 'The location and the activities that bring the pain on belong together. Stairs, squats and prolonged sitting with a bent knee are familiar triggers. A tender tibial tubercle would point the examination in a different direction.',
    sources: [
      {org:'Pediatric Orthopaedic Society of North America',title:'Patellofemoral knee pain',url:'https://posna.org/physician-education/study-guide/patellofemoral-knee-pain'},
      {org:'American Academy of Pediatrics',title:'Knee pain and patellofemoral pain syndrome',url:'https://www.healthychildren.org/English/health-issues/injuries-emergencies/sports-injuries/Pages/knee-pain-and-patellofemoral-pain-syndrome.aspx'}
    ],
    followup: {prompt:'A teen with assessed patellofemoral pain wants to stay fit. Jump drills hurt, but easy cycling feels fine. What would you suggest for this week?',options:['Keep the jumping volume and add a longer warm-up.','Swap painful drills for comfortable, low-resistance cycling.','Pause all exercise until stairs are completely comfortable.'],correct:1,rationale:'Easy cycling gives this player a way to keep moving while reducing the load that brings on their pain. Progress back toward basketball as symptoms and function allow.',source:1}
  },
  {
    id:'scfe',answer:'Slipped capital femoral epiphysis',aliases:['SCFE','SUFE','slipped upper femoral epiphysis','slipped capital femoral epiphysis of the hip'],
    topic:'Orthopedics',category:'Condition',question:'He limps off the field with knee pain. What could we miss by examining only the knee?',
    clues:[
      {label:'At the door',text:'A 13-year-old comes in with a limp and points to one knee. There was no clear injury.'},
      {label:'Walking',text:'The foot on the painful side turns out. The knee itself does little to explain the limp.'},
      {label:'Hip movement',text:'Hip internal rotation is restricted. As the hip bends, the thigh turns outward.'},
      {label:'Referral',text:'The team suspects a hip disorder that needs urgent orthopedic assessment. The child is kept off their feet.'},
      {label:'Imaging',text:'The femoral head has shifted relative to the neck across the growth plate.'}
    ],
    explanation:'A growing teenager can feel hip pain entirely at the knee. The outward turn as the hip flexes is an important clue. Suspected SCFE needs urgent orthopedic assessment with the child kept non-weight-bearing.',
    sources:[
      {org:'The Royal Children’s Hospital Melbourne',title:'Slipped upper femoral epiphysis · Emergency department guideline',url:'https://www.rch.org.au/clinicalguide/guideline_index/fractures/Slipped_upper_femoral_epiphysis_SUFE_-_Emergency_Department/'}
    ],
    followup:{prompt:'A limping teenager has knee pain and the thigh turns outward as the hip flexes. You suspect a slip at the hip growth plate. What happens next?',options:['Arrange a routine hip X-ray and allow walking as tolerated.','Keep the child off sport and reassess range next week.','Keep the child non-weight-bearing and arrange emergency assessment.'],correct:2,rationale:'A suspected slip needs urgent orthopedic assessment, even when the young person can still walk. Stop weight-bearing while arranging transfer.',source:0}
  },
  {
    id:'juvenile-idiopathic-arthritis',answer:'Juvenile idiopathic arthritis',aliases:['JIA','juvenile arthritis'],topic:'Orthopedics',category:'Condition',
    question:'Why is getting down the stairs hardest first thing in the morning?',
    clues:[
      {label:'At breakfast',text:'A child limps on the way to the kitchen. By lunchtime, walking looks easier.'},
      {label:'After a rest',text:'The knee feels stiff again after a long car ride. Moving around gradually helps.'},
      {label:'On examination',text:'The knee has stayed swollen for weeks. The child reports little pain despite losing the last few degrees of extension.'},
      {label:'Distribution',text:'One joint or several can be inflamed. The pediatric rheumatology team checks for other explanations.'},
      {label:'Name',text:'The term covers several forms of persistent arthritis that begin before age 16 and have no identified cause.'}
    ],
    explanation:'Ask what mornings look like at home. Swelling and stiffness after rest can be more revealing than a pain score, especially in a younger child. Pediatric rheumatology assesses the pattern and other possible causes.',
    sources:[
      {org:'American Academy of Pediatrics',title:'Juvenile idiopathic arthritis in children and teens',url:'https://www.healthychildren.org/English/health-issues/conditions/chronic/Pages/Juvenile-Idiopathic-Arthritis.aspx'},
      {org:'American College of Rheumatology',title:'2026 juvenile idiopathic arthritis guideline summary · Nonpharmacologic therapies',url:'https://assets.contentstack.io/v3/assets/bltee37abb6b278ab2c/blt4e307b8933591fa5/jia-guidelines-summary-2026.pdf#page=6'}
    ],
    followup:{prompt:'A child with juvenile idiopathic arthritis has started medication. Their family asks whether to keep the physiotherapy appointment. How does the ACR guidance frame this?',options:['Physiotherapy and physical activity can be part of care alongside medication.','Wait until medication has completely settled every joint.','Use physiotherapy only if medication cannot be given.'],correct:0,rationale:'The ACR conditionally recommends PT, OT and physical activity regardless of whether a child is taking medication. The team can tailor activity to the child and their symptoms.',source:1}
  },
  {
    id:'return-to-sport',answer:'Graduated return to sport after concussion',aliases:['return to play progression','graduated return to play','return to sport progression','return to sport','return to play','graduated return to sport','six-step return to play','graduated return to sport protocol'],
    topic:'Neurorehabilitation',category:'Rehabilitation plan',question:'She’s back at school after a concussion. When can she play a match?',
    clues:[
      {label:'Starting point',text:'A student athlete is back to usual daily activities and has medical approval to begin rebuilding sports participation.'},
      {label:'First session',text:'Light aerobic activity comes early. Intensity increases in later sessions.'},
      {label:'At practice',text:'The athlete works through heavier non-contact drills before returning to full-contact practice.'},
      {label:'Pacing',text:'In the CDC progression each step usually takes at least 24 hours. The team checks for returning or new symptoms.'},
      {label:'Finish',text:'Competition comes last in this six-step plan for returning after a concussion.'}
    ],
    explanation:'School, non-contact drills, contact practice and competition place different demands on the athlete. The CDC progression separates them so the healthcare team can monitor symptoms as the load increases.',
    sources:[{org:'CDC HEADS UP',title:'Returning to sports · Six-step return-to-play progression',url:'https://www.cdc.gov/heads-up/guidelines/returning-to-sports.html'}],
    followup:{prompt:'A teen’s concussion headache returns during non-contact drills in the CDC return-to-sport progression. What should the coach do now?',options:['Repeat the drill at the same pace to see if the headache settles.','Stop the activity and contact the athlete’s healthcare provider.','Finish practice without contact and advance if tomorrow is symptom-free.'],correct:1,rationale:'Returning symptoms are a reason to stop and check in. Once symptoms have settled and the provider advises it, the athlete can resume at the previous step.',source:0}
  }
];
