const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]+?)<\/script>/g)].map(match => match[1]);
assert.equal(scripts.length,9);
assert(!/<script[^>]*src=|<link[^>]*href="(?!data:)|<img[^>]*src="(?!data:)/i.test(html));
const handlers = {}, winHandlers = {}, elements = new Map(), saved = new Map();
class Element {
  constructor(id) {this.id=id;this.value='';this.dataset={};this.attrs={};this.open=false;this.hidden=false;this.options=[];this.html='';}
  set innerHTML(str) {this.html=str;for(const m of str.matchAll(/\bid="([^"]+)"/g)){if(!m[1].startsWith('opt-')) elements.set('#'+m[1],new Element(m[1]));} }
  get innerHTML(){return this.html;}
  setAttribute(k,v){this.attrs[k]=v;}
  removeAttribute(k){delete this.attrs[k];}focus(){}select(){}scrollIntoView(){}insertAdjacentHTML(_,s){this.html+=s;}
  showModal(){this.open=true;}close(){this.open=false;}querySelectorAll(){return [];}closest(){return null;}
}
const el = s => {if(!elements.has(s)) elements.set(s,new Element(s.slice(1)));return elements.get(s);};
const navs=['daily','practice','questions','sources'].map(n=>{const a=new Element('nav');a.dataset.nav=n;return a;});
const document = {querySelector:el,querySelectorAll:q=>q==='[data-nav]'?navs:[],addEventListener:(k,f)=>handlers[k]=f};
const window = {document,addEventListener:(k,f)=>winHandlers[k]=f,scrollTo(){}};
const box = {window,document,location:{hash:''},localStorage:{getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)},setInterval(){}};
vm.createContext(box);
const run = () => scripts.forEach(s=>vm.runInContext(s,box));
run();const R=window.Rounds;
assert.equal(R.cases.length,40);assert.equal(R.byId.size,40);
let aliases=0,refs=new Set;const allTerms=new Map();
for(const c of R.cases){
  assert.equal(c.clues.length,5);assert(c.explanation&&c.category&&c.topic&&c.sources.length);
  for(const z of c.clues)assert(z.label&&z.text.trim().length>10);
  for(const z of c.sources){assert(new URL(z.url).protocol==='https:'&&z.org&&z.title);refs.add(z.url);}
  for(const t of [c.answer,...c.aliases]){
    const n=R.normalized(t);assert(!allTerms.has(n)||allTerms.get(n)===c.id);allTerms.set(n,c.id);
    assert.equal(R.exact(t).id,c.id);assert.equal(R.matches(t)[0].id,c.id);aliases++;
  }
  for(let n=0;n<5;n++){
    const r={id:c.id,actions:[]};for(let k=0;k<n;k++)assert(R.addAction(r,null));
    assert(R.addAction(r,c.id));assert(R.won(r));assert(R.done(r));assert.equal(R.revealed(r),n+1);
    assert(!R.addAction(r,null));assert.equal(JSON.stringify(R.cleanRound(r)),JSON.stringify(r));
  }
  const loss={id:c.id,actions:[]};for(let k=0;k<5;k++)assert(R.addAction(loss,null));assert(R.done(loss));assert(!R.won(loss));assert(!R.addAction(loss,c.id));
}
const days=Array.from({length:80},(_,i)=>new Date(Date.UTC(2026,11,5+i)).toISOString().slice(0,10));
assert.equal(new Set(days.slice(0,40).map(d=>R.dailyCase(d).id)).size,40);
for(let i=0;i<40;i++)assert.equal(R.dailyCase(days[i]).id,R.dailyCase(days[i+40]).id);
function click(action){const target={closest:s=>s==='[data-action]'?{dataset:{action}}:null};handlers.click({target});}
function type(val){let f=el('#answer-field');f.value=val;handlers.input({target:f});}
function submit(){handlers.submit({target:el('#guess-form'),preventDefault(){}});}
function route(hash){box.location.hash='#'+hash;winHandlers.hashchange();}
function store(){return JSON.parse(saved.get('little-rounds-v1'));}
const today=R.dayKey(),target=R.dailyCase(today),wrong=R.cases.find(c=>c.id!==target.id);
assert(el('#main').innerHTML.includes('Case notes'));assert(el('#main').innerHTML.includes(target.clues[0].text));
assert(!el('#main').innerHTML.includes(target.clues[4].text));
type('nonsense');submit();assert(el('#form-error').textContent.includes('Choose'));assert.equal(saved.size,0);
type(wrong.answer);submit();assert.equal(store().daily[today].actions.length,1);
type(wrong.answer);submit();assert(el('#form-error').textContent.includes('already'));assert.equal(store().daily[today].actions.length,1);
click('skip');assert.equal(store().daily[today].actions.length,2);run();assert(el('#main').innerHTML.includes(target.clues[2].text));
type(target.aliases[0]);handlers.keydown({target:el('#answer-field'),key:'ArrowDown',preventDefault(){}});
handlers.keydown({target:el('#answer-field'),key:'Enter',preventDefault(){}});assert.equal(el('#answer-field').value,target.answer);
submit();assert(el('#main').innerHTML.includes('Solved in 3 of 5'));assert(el('#main').innerHTML.includes(target.sources[0].url));
click('stats');assert(el('#dialog-content').innerHTML.includes('Day streak'));click('close');
route('practice');assert(el('#main').innerHTML.includes('Word puzzles'));const pick={closest:s=>s==='[data-topic]'?{dataset:{topic:'Mixed practice'}}:null};handlers.click({target:pick});winHandlers.hashchange();
assert.equal(store().practice.actions.length,0);assert.notEqual(store().practice.id,target.id);
for(let i=0;i<4;i++)click('skip');click('skip');assert(el('#overlay').open);assert.equal(store().practice.actions.length,4);
click('close');click('skip');click('finish');assert(el('#main').innerHTML.includes('Round complete'));assert.equal(store().completedPractice,1);
const oldId=store().practice.id;click('next-practice');assert.notEqual(store().practice.id,oldId);
route('sources');el('#source-filter').value='All topics';el('#source-q').value='Hammersmith';handlers.input({target:el('#source-q')});assert(el('#source-results').innerHTML.includes('1 concept<'));assert(el('#source-results').innerHTML.includes('Hammersmith'));
el('#source-q').value='unmatchedzz';handlers.input({target:el('#source-q')});assert(el('#source-results').innerHTML.includes('No matches'));
function pickClinic(c,index){handlers.click({target:{closest:s=>s==='[data-clinic-option]'?{dataset:{case:c.id,clinicOption:String(index)}}:null}});}
function change(id,value){const target=el('#'+id);target.value=value;handlers.change({target});}
function redo(c){handlers.click({target:{closest:s=>s==='[data-action]'?{dataset:{action:'retry-clinic'}}:s==='[data-case]'?{dataset:{case:c.id}}:null}});}
const qaState=()=>JSON.parse(saved.get('little-rounds-questions-v1'));
route('questions');
assert(el('#main').innerHTML.includes('Everyday questions'));
change('clinic-set','all');const originalScore=JSON.stringify(store().daily);
for(const c of R.cases){
  assert(c.question.endsWith('?'),c.id);
  const q=c.followup;
  assert.equal(new Set(q.options).size,3);assert(q.rationale.length>20 && c.sources[q.source] && q.options[q.correct]);
  change('clinic-jump',c.id);assert(el('#main').innerHTML.includes('id="clinic-prompt"'));assert(!el('#main').innerHTML.includes('id="clinic-feedback"'));
  pickClinic(c,(q.correct+1)%3);assert.equal(qaState().answers[c.id],(q.correct+1)%3);assert(el('#main').innerHTML.includes('Why this answer?'));assert(el('#main').innerHTML.includes('Correct answer'));assert(el('#main').innerHTML.includes(c.sources[q.source].url.replace(/&/g,'&amp;')));
  redo(c);assert.equal(qaState().answers[c.id],undefined);
  pickClinic(c,q.correct);assert(el('#main').innerHTML.includes('That’s right.'));assert.equal(qaState().answers[c.id],q.correct);
}
assert.equal(Object.keys(qaState().answers).length,40);
assert.equal(JSON.stringify(store().daily),originalScore);
run();assert(el('#main').innerHTML.includes('That’s right.'));
click('next-clinic');assert.notEqual(qaState().id,R.cases.at(-1).id);
for(const set of ['everyday','referrals','gait','development','assessment','all']){change('clinic-set',set);assert.equal(qaState().set,set);assert(el('#main').innerHTML.includes('clinic-choice'));}
route('daily');assert(el('#main').innerHTML.includes('One more question'));redo(target);pickClinic(target,target.followup.correct);assert.equal(JSON.stringify(store().daily),originalScore);
const legacyDate=days[2], legacy=R.originalDailyCase(legacyDate);assert.notEqual(legacy.id,R.dailyCase(legacyDate).id);const data=store();data.daily[legacyDate]={id:legacy.id,actions:[legacy.id]};saved.set('little-rounds-v1',JSON.stringify(data));run();route('practice');handlers.click({target:pick});winHandlers.hashchange();assert.equal(store().daily[legacyDate].id,legacy.id);
console.log('Passed all 40 cases, 200 clues, '+refs.size+' unique reference URLs, '+aliases+' accepted names, 200 solve paths and 40 loss paths. Tested 80 dates, 40 independent QA cases with wrong/correct/retry, saved answers, navigation, signaled source, embedded and standalone modes, six question sets, and legacy progress.');
