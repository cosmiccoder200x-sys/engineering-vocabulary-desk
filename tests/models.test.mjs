import {test} from 'node:test';import assert from 'node:assert/strict';
import '../labs/dsa.mjs';import '../labs/ml.mjs';import '../labs/systems.mjs';import '../labs/db.mjs';import '../labs/web.mjs';import '../labs/os.mjs';
import {labs} from '../labs/engine.mjs';import {examples} from '../labs/examples.mjs';import {content} from '../labs/content.mjs';
import {studyGraph} from '../labs/dsa.mjs';import {schedule,pageRun,translate,threadRun} from '../labs/os.mjs';
import {joinRows,btreePath,lockRun} from '../labs/db.mjs';import {lruRun,bucketRun,queueRun,breakerRun,capRun} from '../labs/systems.mjs';
import {emptyProgress,migrate,record,streak,dayKey} from '../labs/progress.mjs';
const lab=id=>labs.find(x=>x.id===id), last=(id,p)=>lab(id).simulate(p).at(-1);
function* settings(l){
  const choices=l.controls.map(c=>{const all=[];for(let v=c.min;v<=c.max;v+=c.step)all.push(v);return all.length>9?[c.min,all[1],c.value,all[all.length>>1],c.max]:all});
  yield* choices.reduce((a,c)=>a.flatMap(p=>c.map(v=>[...p,v])),[[]]);
}
test('60 unique labs in six domains, each with content',()=>{assert.equal(labs.length,60);assert.equal(new Set(labs.map(l=>l.id)).size,60);assert.equal(new Set(labs.map(l=>l.category)).size,6);assert.equal(Object.keys(examples).length,15);assert.deepEqual(Object.keys(content).sort(),labs.map(l=>l.id).sort())});
for(const l of labs)test(l.id+': frames and challenges are valid across settings',()=>{
  const {explain,example,challenges}=content[l.id];assert.ok(explain&&example);
  for(const p of settings(l)){
    const frames=l.simulate(p);assert.ok(frames.length,String(p));
    for(const f of frames){assert.ok(f.note&&f.view.length,String(p));assert.ok(f.values.every(Number.isFinite),String(p));assert.doesNotMatch(JSON.stringify(f),/undefined|NaN/)}
    const questions=challenges(p,frames);assert.ok(questions.length>=2);
    for(const q of questions){assert.ok(q.q&&q.why);if(q.o)assert.ok(q.o.includes(q.a),q.q+' '+p);else assert.ok(Number.isFinite(q.a),q.q+' '+p)}
  }
});
test('every sort ends with the sorted input',()=>{for(const id of ['bubble-sort','selection-sort','insertion-sort','merge-sort','quicksort'])for(let n=3;n<=12;n++)for(let seed=1;seed<=20;seed++){const f=lab(id).simulate([n,seed]);assert.deepEqual(f.at(-1).values,[...f[0].values].sort((a,b)=>a-b),id)}});
test('searches find the target; binary search stays within its bound',()=>{for(const id of ['binary-search','linear-search'])for(let n=3;n<=12;n++)for(let seed=1;seed<=20;seed++)for(let t=0;t<12;t++){const f=lab(id).simulate([n,seed,t]);assert.match(f.at(-1).note,/^Found/);if(id==='binary-search')assert.ok(f.length-1<=Math.floor(Math.log2(n))+1)}});
test('two pointers agrees with brute force',()=>{for(let seed=1;seed<=20;seed++)for(let target=10;target<=150;target++){const frames=lab('two-pointers').simulate([10,seed,target]),a=frames[0].values;assert.equal(frames.at(-1).note.startsWith('Pair found'),a.some((x,i)=>a.some((y,j)=>i<j&&x+y===target)))}});
test('BFS visits in non-decreasing distance; DFS visits every vertex once',()=>{for(let n=3;n<=12;n++)for(let s=0;s<n;s++){const {adj}=studyGraph(n),dist=Array(n).fill(Infinity),q=[s];dist[s]=0;for(const u of q)for(const v of adj[u])if(dist[v]===Infinity){dist[v]=dist[u]+1;q.push(v)}
  for(const id of ['bfs','dfs']){const order=last(id,[n,s]).note.split(': ')[1].split(' → ').map(Number);assert.equal(new Set(order).size,n);if(id==='bfs')order.slice(1).forEach((v,i)=>assert.ok(dist[v]>=dist[order[i]]))}}});
test('linked list inserts at the chosen index',()=>{assert.deepEqual(last('linked-list',[5,2]).values,[1,2,99,3,4,5]);assert.deepEqual(last('linked-list',[3,8]).values,[1,2,3,99])});
test('stack and queue remove in the expected order',()=>{assert.match(last('stack',[5,1]).note,/Remove 5/);assert.match(last('queue',[5,1]).note,/Remove 1/)});
test('CPU scheduling matches hand-worked results',()=>{assert.deepEqual(schedule(2,0,5).waiting,[0,5,9]);assert.deepEqual(schedule(2,1,5).finish,[12,10,11])});
test('FIFO paging matches a hand-traced reference string',()=>{assert.equal(pageRun(3,12).faults,10);assert.equal(pageRun(4,12).faults,10)});
test('address translation, threads, locks and B-tree search',()=>{assert.deepEqual(translate(37,8),{page:4,offset:5,frame:23,physical:189});assert.equal(threadRun(5,2,3).length,8);assert.equal(lockRun(4,1).waited,3);for(let fan=2;fan<=6;fan++)for(let key=0;key<64;key++){const leaf=btreePath(fan,key).at(-1);assert.ok(leaf.lo<=key&&key<=leaf.hi)}});
test('join row counts',()=>{assert.equal(joinRows(5,6,0).out.length,6);assert.equal(joinRows(5,6,1).out.length,7)});
test('deadlock only with opposite lock order',()=>{assert.match(last('deadlocks',[0]).metric,/Deadlock/);assert.match(last('deadlocks',[1]).metric,/completed/)});
test('isolation and rollback',()=>{assert.equal(last('isolation-levels',[5,12,1]).values[0],5);assert.equal(last('isolation-levels',[5,12,0]).values[0],12);assert.deepEqual(last('transactions',[30,0]).values,[100,50])});
test('system models conserve work',()=>{for(const x of bucketRun(5,2,4))assert.ok(x.tokens>=0&&x.tokens<=5);assert.equal(queueRun(5,3,8).at(-1).backlog,16);assert.equal(lruRun(12,8,5).at(-1).misses,new Set(lruRun(12,8,5).map(s=>s.key)).size);assert.equal(capRun(4,0).at(-1).rejected,8);assert.equal(capRun(4,1).at(-1).lost,4);assert.equal(breakerRun(3,5,3)[2].state,'Open')});
test('XP is once per question; streak counts consecutive days',()=>{
  const p=emptyProgress(),d=new Date(2026,11,23,23,30);
  assert.equal(record(p,'bfs',0,true,d),10);assert.equal(record(p,'bfs',0,true,d),0);assert.equal(record(p,'bfs',1,false,d),5);assert.equal(p.xp,15);assert.ok(p.passed.bfs);
  assert.equal(streak(p.days,d),1);assert.equal(streak(p.days,new Date(2026,11,24)),1);assert.equal(streak(p.days,new Date(2026,11,25)),0);
  p.days[dayKey(new Date(2026,11,22))]=true;assert.equal(streak(p.days,d),2);
});
test('earlier saved progress is carried over',()=>{const p=migrate({stack:true},{a:{date:'2026-12-01'},b:{date:'2026-12-01'}});assert.equal(p.xp,20);assert.ok(p.passed.stack&&p.days['2026-12-01'])});
test('every distinct cache key the slider promises is requested',()=>{for(let k=2;k<=8;k++)assert.equal(new Set(lruRun(20,3,k).map(s=>s.key)).size,k)});
test('the circuit breaker exposes its half-open probe',()=>{assert.ok(breakerRun(3,5,3).some(x=>x.probe))});
