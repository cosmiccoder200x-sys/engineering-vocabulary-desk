import './dsa.mjs';import './ml.mjs';import './systems.mjs';import './db.mjs';import './web.mjs';import './os.mjs';
import {labs} from './engine.mjs';import {examples} from './examples.mjs';import {content} from './content.mjs';
import {renderView} from './views.mjs';import {emptyProgress,migrate,record,streak} from './progress.mjs';

const $=id=>document.getElementById(id), KEY='vocab-playground-v2', OLD='vocab-playground-v1', STEP_MS=1200;
const el=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e};
const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
const load=()=>{const saved=read(KEY);return saved?{...emptyProgress(),...saved}:migrate(read(OLD)??{},read(OLD+'-activity')??{})};
let progress=load(),current,params,frames,step=0,timer=null,questions=[],qIndex=0;
const missed=new Set();

function stats(){
  const days=streak(progress.days);
  $('completed').textContent=labs.filter(l=>progress.passed[l.id]).length+' / '+labs.length;
  $('streak').textContent=days+(days===1?' day':' days');
  $('xp').textContent=progress.xp;
}
function save(){try{localStorage.setItem(KEY,JSON.stringify(progress))}catch{}stats()}

function menu(){
  const top=$('list').scrollTop,q=$('search').value.trim().toLowerCase(),c=$('category').value,focused=document.activeElement?.dataset?.labId;
  const found=labs.filter(x=>(!c||x.category===c)&&(x.title+' '+x.description).toLowerCase().includes(q));
  $('list').replaceChildren();
  for(const cat of new Set(found.map(l=>l.category))){
    const all=labs.filter(l=>l.category===cat);
    $('list').append(el('div',cat+' · '+all.filter(l=>progress.passed[l.id]).length+'/'+all.length,'group'));
    for(const l of found.filter(x=>x.category===cat)){
      const b=el('button',l.title+(progress.passed[l.id]?' ✓':''));b.type='button';b.dataset.labId=l.id;
      b.setAttribute('aria-current',String(current?.id===l.id));b.onclick=()=>select(l);$('list').append(b);
    }
  }
  if(!found.length)$('list').append(el('p','No matching labs.'));
  $('list').scrollTop=top;
  if(focused)$('list').querySelector(`[data-lab-id="${focused}"]`)?.focus({preventScroll:true});
}

function playLabel(){if(!frames)return;const ended=frames.length>1&&step===frames.length-1;$('play').textContent=timer?'Ⅱ Pause':ended?'↻ Replay':'▶ Play';$('play').disabled=frames.length<2}
function pause(){clearTimeout(timer);timer=null;playLabel()}
function tick(){timer=setTimeout(()=>{step++;render();if(step<frames.length-1)tick();else pause()},STEP_MS/Number($('speed').value))}
function play(){
  if(timer){pause();return}
  if(step>=frames.length-1){step=0;render()}
  if(frames.length<2)return;
  tick();playLabel();
}
function go(to){pause();step=Math.max(0,Math.min(frames.length-1,to));render();playLabel()}

function render(){
  const f=frames[step];
  renderView($('viz'),f.view);
  $('viz').setAttribute('aria-label',f.labels.map((l,i)=>l+': '+f.values[i]).join(', ')||f.note);
  $('note').textContent=f.note;$('metric').textContent=f.metric;
  $('position').textContent=(step+1)+' / '+frames.length;
  $('timeline').max=frames.length-1;$('timeline').value=step;
  $('prev').disabled=step===0;$('next').disabled=step===frames.length-1;
}

function showQuestion(){
  const q=questions[qIndex];
  $('challenge').textContent=q.q;
  $('qnumber').textContent='Question '+(qIndex+1)+' of '+questions.length+(progress.solved[current.id+':'+qIndex]?' · solved before':'');
  const box=$('answer-box');box.replaceChildren();
  if(q.o){
    const set=el('div',undefined,'options');set.setAttribute('role','group');set.setAttribute('aria-labelledby','challenge');
    for(const o of q.o){const b=el('button',o,'quiet');b.type='button';b.onclick=()=>{set.querySelectorAll('button').forEach(x=>x.classList.remove('chosen'));b.classList.add('chosen');grade(o===q.a)};set.append(b)}
    box.append(set);
  }else{
    const label=el('label','Your prediction');label.htmlFor='prediction';
    const input=el('input');input.type='number';input.step='any';input.id='prediction';input.required=true;input.placeholder='Enter a number';input.inputMode='decimal';
    box.append(label,input,el('button','Check answer'));
  }
  $('feedback').textContent='';$('feedback').className='';
}
function grade(correct){
  const q=questions[qIndex];
  const id=current.id+':'+qIndex;
  if(!correct){missed.add(id);$('feedback').textContent='Not quite. Step through the trace and try again.';$('feedback').className='incorrect';return}
  const gained=record(progress,current.id,qIndex,!missed.has(id));
  $('feedback').textContent='Correct! '+(gained?'+'+gained+' XP. ':'')+q.why;$('feedback').className='correct';
  save();menu();
}

// Keep dependent sliders inside their valid range.
function applyCaps(){
  current.controls.forEach((c,i)=>{if(!c.cap)return;const max=Math.min(c.max,c.cap(params)),input=$('param-'+i);params[i]=Math.min(params[i],max);input.max=max;input.value=params[i];input.parentElement.querySelector('output').value=params[i]});
}
function rebuild(){
  pause();applyCaps();frames=current.simulate(params);step=0;
  questions=content[current.id].challenges(params,frames);qIndex=Math.min(qIndex,questions.length-1);
  render();playLabel();showQuestion();
}
function code(){const ex=examples[current.id];$('code-area').hidden=!ex;if(ex)$('code').textContent=ex[$('language').value]}
function control(c,i){
  const box=el('div',undefined,'control');
  if(c.options){
    const set=el('div',undefined,'segmented');set.setAttribute('role','group');set.setAttribute('aria-label',c.label);
    c.options.forEach((name,v)=>{const b=el('button',name);b.type='button';b.setAttribute('aria-pressed',String(params[i]===v));b.onclick=()=>{params[i]=v;[...set.children].forEach((x,k)=>x.setAttribute('aria-pressed',String(k===v)));rebuild()};set.append(b)});
    box.append(el('span',c.label,'control-name'),set);
  }else{
    const label=el('label',c.label),out=el('output',String(c.value)),input=el('input');
    input.type='range';input.id='param-'+i;label.htmlFor=input.id;input.min=c.min;input.max=c.max;input.step=c.step;input.value=c.value;
    input.oninput=()=>{params[i]=Number(input.value);out.value=input.value;rebuild()};
    label.append(out);box.append(label,input);
  }
  return box;
}
function select(l){
  current=l;params=l.controls.map(c=>c.value);qIndex=0;
  try{history.replaceState(null,'','#'+l.id)}catch{}
  const c=content[l.id];
  $('domain').textContent=l.category;$('title').textContent=l.title;$('description').textContent=l.description;
  $('explain').textContent=c.explain;$('application').textContent=c.example;
  $('controls').replaceChildren(...l.controls.map(control));
  $('viz').scrollTo(0,0);
  rebuild();code();menu();
}

function theme(){
  const dark=document.documentElement.dataset.theme==='dark';
  $('theme').textContent=dark?'Light mode':'Dark mode';
  $('theme').setAttribute('aria-label',dark?'Switch to light mode':'Switch to dark mode');
  $('theme').setAttribute('aria-pressed',String(dark));
  document.querySelector('meta[name=theme-color]').content=dark?'#101a15':'#edf0e8';
}

$('timeline').oninput=()=>go(Number($('timeline').value));
$('reset').onclick=()=>{go(0);$('viz').scrollTo(0,0)};
$('prev').onclick=()=>go(step-1);$('next').onclick=()=>go(step+1);$('play').onclick=play;
$('speed').onchange=()=>{if(timer){clearTimeout(timer);tick()}};
$('search').oninput=menu;$('category').onchange=menu;$('language').onchange=code;
$('new-challenge').onclick=()=>{qIndex=(qIndex+1)%questions.length;showQuestion()};
$('quiz').onsubmit=e=>{e.preventDefault();if(questions[qIndex].o)return;const v=$('prediction').valueAsNumber;grade(Number.isFinite(v)&&Math.abs(v-questions[qIndex].a)<.011)};
$('theme').onclick=()=>{const root=document.documentElement;root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem('vocab-desk-theme',root.dataset.theme)}catch{}theme()};
$('expand').onclick=()=>{const on=document.body.classList.toggle('focused');$('expand').textContent=on?'Exit focus mode':'Focus mode';$('expand').setAttribute('aria-pressed',String(on));render()};

for(const cat of new Set(labs.map(l=>l.category)))$('category').append(new Option(cat,cat));
$('total').textContent=labs.length;stats();theme();
select(labs.find(x=>x.id===location.hash.slice(1))||labs[0]);
window.addEventListener('hashchange',()=>{const l=labs.find(x=>x.id===location.hash.slice(1));if(l&&l!==current)select(l)});
window.addEventListener('storage',e=>{if(e.key===KEY){progress=load();stats();menu()}if(e.key==='vocab-desk-theme'){document.documentElement.dataset.theme=e.newValue==='dark'?'dark':'light';theme()}});
let width=innerWidth,resizing;window.addEventListener('resize',()=>{if(innerWidth===width)return;width=innerWidth;clearTimeout(resizing);resizing=setTimeout(render,120)});
// Refresh the streak if the page stays open past midnight.
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else stats()});
