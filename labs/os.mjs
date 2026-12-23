import {lab,setting as S,toggle as T,F,range,cell,row,graph,node,edge,table,tr,lanes,stats} from './engine.mjs';
const D='Operating systems', name=i=>'ABC'[i];

export function schedule(quantum,rr,burstA){
  const burst=[burstA,4,3],left=[...burst],queue=[0,1,2],finish=[0,0,0],slices=[];let t=0;
  while(queue.length){const i=queue.shift(),n=rr?Math.min(quantum,left[i]):left[i];slices.push({i,from:t,n});left[i]-=n;t+=n;if(left[i])queue.push(i);else finish[i]=t}
  return {burst,slices,finish,total:t,waiting:finish.map((f,i)=>f-burst[i])};
}
lab(D,'cpu-scheduling','CPU scheduling','Compare FCFS and round-robin when all jobs arrive together.',[S('Round robin quantum',1,5,2),T('Policy',1,['FCFS','Round robin']),S('Job A burst',1,8,5)],([q,rr,a])=>{
  const {burst,slices,total,finish,waiting}=schedule(q,rr,a),left=[...burst],fs=[];
  const snap=(note,k)=>{
    const done=slices.slice(0,k+1),cur=slices[k];
    fs.push(F(note,left,['A remaining','B remaining','C remaining'],cur?[cur.i]:[],'Time '+(cur?cur.from+cur.n:0),[
      lanes('Gantt chart',range(3).map(j=>{const cells=[];done.forEach((s,x)=>{if(s.i===j)for(let t=s.from;t<s.from+s.n;t++)cells[t]={state:x===k?'active':'done',text:name(j)}});return {name:'Job '+name(j),cells}}),total),
      table('Jobs',['Job','Burst','Remaining','Finish','Waiting'],burst.map((b,j)=>tr([name(j),b,left[j],left[j]?'—':finish[j],left[j]?'—':waiting[j]],cur&&cur.i===j?'active':left[j]?'':'done')))]));
  };
  snap('All three jobs are ready at time 0.',-1);
  slices.forEach((s,k)=>{left[s.i]-=s.n;snap('Run job '+name(s.i)+' for '+s.n+' unit'+(s.n>1?'s':'')+(left[s.i]?'; it goes to the back of the queue.':'; it finishes.'),k)});
  return fs;
});

export function pageRun(k,n){
  const refs=range(n).map(i=>[1,2,3,1,4,2,5,1,2,3,4,5][i%12]),frames=Array(k).fill(null),steps=[];let next=0,faults=0;
  for(const p of refs){let slot=frames.indexOf(p);const hit=slot>=0;let evicted=null;
    if(!hit){faults++;slot=next;evicted=frames[slot];frames[slot]=p;next=(next+1)%k}
    steps.push({p,hit,slot,evicted,faults,frames:[...frames],next})}
  return {refs,steps,faults};
}
lab(D,'paging','Paging','FIFO page replacement with a limited number of physical frames.',[S('Physical frames',1,5,3),S('Page references',3,15,10)],([k,n])=>{
  const {refs,steps}=pageRun(k,n);
  return steps.map((s,t)=>F('Reference page '+s.p+': '+(s.hit?'hit, already in frame '+s.slot+'.':'page fault'+(s.evicted===null?', load into empty frame '+s.slot+'.':', evict oldest page '+s.evicted+'.')),s.frames.map(x=>x??0),s.frames.map((_,j)=>'Frame '+j),[s.slot],'Faults '+s.faults,[
    row('Reference string',refs.map((p,i)=>cell(p,i<=t?(steps[i].hit?'hit':'fault'):'',i===t?'active':i<t?(steps[i].hit?'done':'bad'):''))),
    row('Physical frames (FIFO)',s.frames.map((p,j)=>cell(p??'–','frame '+j+(j===s.next&&p!==null?' · oldest':''),j===s.slot?(s.hit?'done':'active'):''))),
    stats(['Hits',t+1-s.faults,'done'],['Faults',s.faults,'bad'])]));
});

export const translate=(addr,size)=>{const page=Math.floor(addr/size),offset=addr%size,frame=(page*5+3)%32;return {page,offset,frame,physical:frame*size+offset}};
lab(D,'virtual-memory','Virtual memory','Translate a virtual address to a physical address with a toy page table.',[S('Virtual address',0,127,37),S('Page size (bytes)',4,16,8,4)],([addr,size])=>{
  const {page,offset,frame,physical}=translate(addr,size);
  const rows=hi=>range(5).map(i=>Math.max(0,page-2)+i).map(p=>tr([p,(p*5+3)%32],hi&&p===page?'active':''));
  const view=(stage)=>[stats(['Virtual address',addr,stage===0?'active':''],['Page number',stage>=1?page:'?'],['Offset',stage>=1?offset:'?',stage>=1?'wait':'']),table('Page table (slice)',['Virtual page','Physical frame'],rows(stage>=2)),stats(['Frame',stage>=2?frame:'?'],['Physical address',stage>=3?physical:'?',stage>=3?'done':''])];
  return [F('A program asks for virtual address '+addr+'.',[addr],['Address'],[0],'',view(0)),
    F('Split: page = ⌊'+addr+' / '+size+'⌋ = '+page+', offset = '+addr+' mod '+size+' = '+offset+'.',[page,offset],['Page','Offset'],[],'',view(1)),
    F('Look up page '+page+' in the page table: it maps to frame '+frame+'.',[page,frame],['Virtual page','Physical frame'],[1],'',view(2)),
    F('Physical = frame × page size + offset = '+frame+' × '+size+' + '+offset+' = '+physical+'.',[physical],['Physical address'],[0],'The offset is copied unchanged',view(3))];
});

lab(D,'deadlocks','Deadlocks','Two threads acquire two locks in opposite or identical order.',[T('Lock order',0,['Opposite','Consistent'])],([safe])=>{
  const fs=[];
  // hold = [owner of L1, owner of L2]; wait = [lock A waits for, lock B waits for]
  const snap=(note,hold,wait,metric,done=[])=>{
    const dead=wait[0]!==null&&wait[1]!==null&&hold[wait[0]]==='B'&&hold[wait[1]]==='A';
    const edges=[];
    hold.forEach((o,l)=>{if(o)edges.push(edge('L'+(l+1),o,dead?'bad':'done','held by',true))});
    wait.forEach((l,t)=>{if(l!==null)edges.push(edge('AB'[t],'L'+(l+1),dead?'bad':'wait','waits for',true))});
    fs.push(F(note,hold.map(o=>o==='A'?1:o==='B'?2:0),['Lock 1 owner','Lock 2 owner'],[],metric,[
      graph([node('A','Thread A',0,.5,dead?'bad':done.includes('A')?'done':wait[0]!==null?'wait':''),node('B','Thread B',1,.5,dead?'bad':done.includes('B')?'done':wait[1]!==null?'wait':''),node('L1','Lock 1',.5,0,hold[0]?'active':''),node('L2','Lock 2',.5,1,hold[1]?'active':'')],edges,290,'Resource allocation graph'),
      stats(['Cycle in graph',dead?'Yes':'No',dead?'bad':'done'],['A needs',safe?'L1 then L2':'L1 then L2'],['B needs',safe?'L1 then L2':'L2 then L1'])]));
  };
  snap('Both locks are free.',[null,null],[null,null],'');
  snap('A acquires lock 1.',['A',null],[null,null],'');
  if(!safe){
    snap('B acquires lock 2.',['A','B'],[null,null],'Each thread holds one lock');
    snap('A requests lock 2, held by B, so A waits.',['A','B'],[1,null],'No cycle yet');
    snap('B requests lock 1, held by A. Neither can proceed.',['A','B'],[1,0],'Deadlock: A → L2 → B → L1 → A');
  }else{
    snap('B also needs lock 1 first, so B waits. It holds nothing.',['A',null],[null,0],'');
    snap('A acquires lock 2.',['A','A'],[null,0],'No circular wait');
    snap('A finishes and releases both locks.',[null,null],[null,0],'No circular wait',['A']);
    snap('B acquires lock 1.',['B',null],[null,null],'',['A']);
    snap('B acquires lock 2.',['B','B'],[null,null],'',['A']);
    snap('B finishes. No deadlock occurred.',[null,null],[null,null],'Both threads completed',['A','B']);
  }
  return fs;
});

export function threadRun(n,c,w){
  const left=range(n).map(()=>w),ticks=[];let queue=range(n);
  while(queue.length){const run=queue.splice(0,c);run.forEach(i=>left[i]--);queue.push(...run.filter(i=>left[i]>0));ticks.push({run,left:[...left]})}
  return ticks;
}
lab(D,'threads','Threads','Time-slice runnable threads across CPU cores, round-robin.',[S('Threads',2,8,5),S('Cores',1,4,2),S('Work units each',1,6,3)],([n,c,w])=>{
  const ticks=threadRun(n,c,w);
  return ticks.map((x,t)=>F('Tick '+t+': run '+x.run.map(i=>'T'+i).join(', ')+'.',x.left,range(n).map(i=>'T'+i),x.run,'Finished '+x.left.filter(v=>!v).length+' of '+n,[
    lanes('Which thread ran when',range(n).map(i=>{const cells=ticks.slice(0,t+1).map((y,k)=>y.run.includes(i)?{state:k===t?'active':'done',text:'▶'}:{});return {name:'T'+i+' ('+x.left[i]+' left)',cells}}),ticks.length),
    stats(['Cores',c],['Ticks so far',t+1],['Running in parallel',x.run.length])]));
});

lab(D,'race-conditions','Race conditions','Interleave two read-modify-write increments with or without a lock.',[S('Initial counter',0,10,3),T('Mutex',0,['No lock','Lock'])],([v,l])=>{
  const fs=[];let counter=v,A=null,B=null,owner=null;
  const snap=(note,who)=>fs.push(F(note,[counter],['Counter'],[0],'Expected final value '+(v+2),[
    graph([node('A','Thread A',0,.1,who==='A'?'active':'','local = '+(A??'–')),node('C','counter = '+counter,.5,.8,'done'),node('B','Thread B',1,.1,who==='B'?'active':who==='Bwait'?'wait':'','local = '+(B??'–'))],[edge('C','A',who==='A'?'active':''),edge('C','B',who==='B'?'active':'')],200),
    stats(['Lock owner',l?owner??'free':'no lock'],['Counter',counter,counter<v+2&&A!==null&&B!==null&&counter===v+1&&!l?'bad':''])]));
  snap('counter++ is three steps: read, add 1, write.','');
  if(l){owner='A';snap('A takes the lock.','A')}
  A=counter;snap('A reads '+A+'.','A');
  if(l)snap('B wants the lock and must wait.','Bwait');else{B=counter;snap('B reads the same value '+B+' before A writes.','B')}
  counter=A+1;snap('A writes '+counter+'.','A');
  if(l){owner='B';snap('A unlocks; B takes the lock.','B');B=counter;snap('B reads the updated value '+B+'.','B')}
  counter=B+1;owner=null;snap('B writes '+counter+(l?' and unlocks. Correct.':'. One increment was lost.'),'B');
  return fs;
});

export function semaphoreRun(p,n){
  const rounds=[];let waiting=range(n).map(i=>i+1),done=[];
  while(waiting.length){const active=waiting.splice(0,p);rounds.push({waiting:[...waiting],active,done:[...done]});done.push(...active);rounds.push({waiting:[...waiting],active:[],done:[...done]})}
  return rounds;
}
lab(D,'semaphores','Semaphores','A counting semaphore limits how many tasks use a pool at once.',[S('Permits',1,5,2),S('Tasks',2,10,7)],([p,n])=>semaphoreRun(p,n).map(r=>F(r.active.length?'acquire(): '+r.active.map(i=>'T'+i).join(', ')+(r.active.length>1?' take ':' takes ')+r.active.length+' permit'+(r.active.length>1?'s':'')+'.':'release(): the workers return their permits.',[p-r.active.length,r.active.length,r.waiting.length],['Available','Active','Waiting'],[1],'Completed '+r.done.length+' of '+n,[
  row('Waiting queue',r.waiting.map(i=>cell('T'+i,'','wait'))),
  row('Permit slots',range(p).map(j=>cell(r.active[j]?'T'+r.active[j]:'free','permit '+(j+1),r.active[j]?'active':''))),
  row('Finished',r.done.map(i=>cell('T'+i,'','done'))),
  stats(['Available permits',p-r.active.length])])));
