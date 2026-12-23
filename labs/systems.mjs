import {lab,setting as S,capped,toggle as T,F,series,range,round,cell,row,graph,node,edge,plot,stats} from './engine.mjs';
const D='System design', request=S('Requests',3,20,12), keyCount=S('Keys',3,20,12), nodes=S('Nodes',2,6,3);
const spread=(i,n)=>n<2?.5:i/(n-1);

lab(D,'load-balancing','Load balancing','Distribute requests round-robin over healthy workers.',[request,nodes,capped(S('Failed worker (0 = none)',0,6,0),p=>p[1])],([n,k,failed])=>{
  const alive=range(k).filter(i=>i!==failed-1),load=range(k).map(()=>0);
  return series(n,i=>{const j=alive[i%alive.length];load[j]++;
    return F('Request '+(i+1)+' goes to worker W'+(j+1)+'.',load,range(k).map(x=>'W'+(x+1)),[j],failed>0&&failed<=k?'Health check removed W'+failed:'All workers healthy',[
      graph([node('lb','Balancer',.5,0,'active'),...range(k).map(x=>node('w'+x,'W'+(x+1),spread(x,k),1,x===failed-1?'bad':x===j?'active':'',x===failed-1?'down':load[x]+' req'))],range(k).map(x=>edge('lb','w'+x,x===j?'active':x===failed-1?'bad':'','',x===j)),220)]);
  });
});

// A fixed stream with a few popular keys, so every key the slider promises really occurs.
const STREAM=[0,1,0,2,0,1,3,0,4,1,0,5,2,6,0,7,1,3,0,2];
export function lruRun(n,c,k){
  let a=[],hits=0,misses=0;
  return series(n,i=>{const key=STREAM[i%STREAM.length]%k,found=a.includes(key);let evicted=null;
    if(found){hits++;a.splice(a.indexOf(key),1)}else{misses++;if(a.length===c)evicted=a.shift()}a.push(key);
    return {key,found,evicted,cache:[...a],hits,misses}});
}
lab(D,'caching','Caching','A bounded least-recently-used (LRU) cache.',[request,S('Cache capacity',1,6,3),S('Distinct keys',2,8,5)],([n,c,k])=>{
  const steps=lruRun(n,c,k);
  return steps.map((s,i)=>F((s.found?'Hit':'Miss')+' for key '+s.key+(s.evicted!==null?'; evict least recently used key '+s.evicted:'')+'.',[s.hits,s.misses],['Hits','Misses'],[s.found?0:1],'Hit rate '+round(s.hits/(i+1)*100)+'%',[
    row('Request stream',steps.map((x,j)=>cell(x.key,'',j===i?'active':j<i?(x.found?'done':'bad'):''))),
    row('Cache: least recent → most recent',range(c).map(j=>cell(s.cache[j]??'–','',s.cache[j]===s.key?(s.found?'done':'active'):''))),
    stats(['Hits',s.hits,'done'],['Misses',s.misses,'bad'])]));
});

export function bucketRun(c,r,b){
  let tokens=c,accepted=0,rejected=0;
  return series(10,i=>{if(i)tokens=Math.min(c,tokens+r);const before=tokens,take=Math.min(tokens,b);tokens-=take;accepted+=take;rejected+=b-take;return {before,take,drop:b-take,tokens,accepted,rejected}});
}
lab(D,'rate-limiting','Rate limiting','A token bucket refills each tick and rejects excess requests.',[S('Bucket capacity',1,10,5),S('Refill per tick',1,5,2),S('Requests per tick',1,10,4)],([c,r,b])=>bucketRun(c,r,b).map((x,i)=>F('Tick '+i+': '+x.before+' token'+(x.before===1?'':'s')+' available; accept '+x.take+', reject '+x.drop+'.',[x.tokens,x.accepted,x.rejected],['Tokens left','Accepted total','Rejected total'],[],i?'Refilled up to '+r:'Bucket starts full',[
  row('Token bucket (after this tick)',range(c).map(j=>cell(j<x.tokens?'●':'○','',j<x.tokens?'done':'muted'))),
  row('This tick’s requests',range(b).map(j=>cell(j<x.take?'✓':'✕',j<x.take?'200':'429',j<x.take?'done':'bad'))),
  stats(['Accepted',x.accepted,'done'],['Rejected',x.rejected,'bad'])])));

export function queueRun(p,w,n){let backlog=0,done=0,id=0,q=[];return series(n,()=>{for(let i=0;i<p;i++)q.push(++id);const taken=q.splice(0,w);done+=taken.length;backlog=q.length;return {queue:[...q],taken,backlog,done}})}
lab(D,'message-queues','Message queues','A producer adds jobs and a worker drains them in order.',[S('Jobs per tick',1,10,5),S('Worker capacity',1,10,3),S('Ticks',3,15,8)],([p,w,n])=>queueRun(p,w,n).map((x,i)=>F('Tick '+(i+1)+': produce '+p+', process '+x.taken.length+'.',[x.backlog,x.done],['Backlog','Completed'],[0],p>w?'Arrivals exceed capacity: backlog grows':'Worker keeps up',[
  row('Worker is processing',x.taken.map(j=>cell('#'+j,'','active'))),
  row('Queue (oldest first)',x.queue.slice(0,30).map(j=>cell('#'+j,'','wait'))),
  stats(['Backlog',x.backlog,x.backlog?'wait':'done'],['Completed',x.done,'done'])])));

export function ringRun(n,k){
  const old=range(k).map(i=>(i*31+7)%100).sort((a,b)=>a-b),added=[...old,95].sort((a,b)=>a-b),keys=range(n).map(i=>(i*17+9)%100);
  const owner=(x,s)=>s.find(v=>v>=x)??s[0];
  return {old,added,keys,before:keys.map(x=>owner(x,old)),after:keys.map(x=>owner(x,added))};
}
lab(D,'consistent-hashing','Consistent hashing','Each key belongs to the next server clockwise on a 100-slot ring.',[S('Keys',5,30,15),S('Original servers',2,5,3)],([n,k])=>{
  const {old,added,keys,before,after}=ringRun(n,k);
  const view=(servers,own,isNew)=>{
    const at=(v,r)=>({x:r*Math.sin(v/100*2*Math.PI),y:r*Math.cos(v/100*2*Math.PI)});
    const circle={pts:range(101).map(i=>{const p=at(i,1);return [p.x,p.y]}),state:'muted'};
    return [plot({x:[-2.2,2.2],y:[-1.3,1.3],bare:true,lines:[circle],points:[...keys.map((x,i)=>({...at(x,1),r:4,state:isNew&&before[i]!==after[i]?'bad':''})),...servers.map(v=>({...at(v,1.17),r:9,state:v===95?'active':'done',text:'S@'+v}))],legend:[['server','done'],['new server','active'],['key',''],['moved key','bad']]}),
      {type:'table',title:'Keys per server',cols:['Server at slot','Keys'],rows:servers.map(v=>({cells:[String(v),String(own.filter(o=>o===v).length)],state:v===95?'active':''}))}];
  };
  const moved=keys.filter((_,i)=>before[i]!==after[i]).length;
  return [F('Original servers at slots '+old.join(', ')+'.',before,keys.map(x=>'Key '+x),[],'',view(old,before,false)),
    F('Add a server at slot 95: only keys in the interval it captures move.',after,keys.map(x=>'Key '+x),[],'Moved '+moved+' of '+n+' keys',view(added,after,true))];
});

export function shardRun(n,k){const keys=range(n);return {keys,moved:keys.filter(x=>x%k!==x%(k+1)).length}}
lab(D,'sharding','Sharding','Route keys with key mod N, then add a shard.',[keyCount,nodes],([n,k])=>{
  const {keys,moved}=shardRun(n,k);
  const view=(m,isNew)=>range(m).map(i=>row('Shard '+i+(isNew&&i===m-1?' (new)':''),keys.filter(x=>x%m===i).map(x=>cell(x,'',isNew&&x%k!==x%m?'bad':'done'))));
  return [F('Each key goes to shard key mod '+k+'.',range(k).map(i=>keys.filter(x=>x%k===i).length),range(k).map(i=>'Shard '+i),[],'',view(k,false)),
    F('With '+(k+1)+' shards, key mod '+(k+1)+' changes many owners (marked red).',range(k+1).map(i=>keys.filter(x=>x%(k+1)===i).length),range(k+1).map(i=>'Shard '+i),[],'Moved '+moved+' of '+n+' keys',view(k+1,true))];
});

export function replicaRun(w,l){return series(10,i=>({primary:w*(i+1),replica:w*Math.max(0,i+1-l)}))}
lab(D,'replication','Replication','A primary commits writes; a replica applies them after a lag.',[S('Writes per tick',1,6,3),S('Replica lag ticks',0,5,2)],([w,l])=>replicaRun(w,l).map((x,i)=>F('Tick '+i+': primary is at version '+x.primary+', replica at '+x.replica+'.',[x.primary,x.replica],['Primary version','Replica version'],[1],'Version gap '+(x.primary-x.replica),[
  graph([node('c','Client',0,.5),node('p','Primary',.5,.5,'active','v'+x.primary),node('r','Replica',1,.5,x.primary===x.replica?'done':'wait','v'+x.replica)],[edge('c','p','active','write',true),edge('p','r',l?'wait':'done',l?'lag '+l:'in sync',true)],120),
  stats(['Writes not yet replicated',x.primary-x.replica,x.primary-x.replica?'wait':'done'])])));

export function capRun(n,ap){
  let a=0,b=0,rejected=0,lost=0;
  return series(n+2,i=>{const cut=i<n;
    if(cut){if(ap){a+=1;b+=2}else rejected+=2}
    else{if(i===n&&a!==b){lost=Math.min(a,b);a=b=Math.max(a,b)}a++;b=a}
    return {cut,a,b,rejected,lost}});
}
lab(D,'cap-theorem','CAP theorem','During a network partition, stay available or stay consistent.',[S('Partition duration',1,8,4),T('Behaviour',1,['CP (consistent)','AP (available)'])],([n,ap])=>capRun(n,ap).map((x,i)=>F(x.cut?'Partition, tick '+(i+1)+': '+(ap?'both sides accept writes and diverge.':'writes are rejected because the nodes cannot agree.'):i===n&&ap?'Link restored: last-write-wins discards '+x.lost+' conflicting write'+(x.lost===1?'':'s')+'.':'Link healthy: writes reach both nodes.',[x.a,x.b,x.rejected],['Node A','Node B','Rejected'],[],x.cut?'Partitioned':'Connected',[
  graph([node('a','Node A',.12,.5,x.cut?(ap?'active':'bad'):'done','version '+x.a),node('b','Node B',.88,.5,x.cut?(ap?'active':'bad'):'done','version '+x.b)],[edge('a','b',x.cut?'bad':'done',x.cut?'✕ cut':'linked')],130),
  stats(['Rejected writes',x.rejected,x.rejected?'bad':''],['Nodes agree',x.a===x.b?'Yes':'No',x.a===x.b?'done':'bad'])])));

export function breakerRun(limit,outage,cooldown){
  let state='Closed',fails=0,openUntil=0,ok=0,failed=0,blocked=0;
  return series(15,i=>{let msg;
    if(state==='Open'&&i>=openUntil)state='Half-open';
    const healthy=i>=outage,probe=state==='Half-open';
    if(state==='Open'){blocked++;msg='open, so the call is skipped'}
    else if(state==='Half-open'){if(healthy){ok++;state='Closed';fails=0;msg='probe succeeds; close the circuit'}else{failed++;state='Open';openUntil=i+cooldown+1;msg='probe fails; reopen immediately'}}
    else if(healthy){ok++;fails=0;msg='request succeeds'}
    else{failed++;fails++;msg='request fails ('+fails+' in a row)';if(fails>=limit){state='Open';openUntil=i+cooldown+1;msg+='; open the circuit'}}
    return {state,probe,msg,ok,failed,blocked,healthy}});
}
lab(D,'circuit-breakers','Circuit breakers','Open after consecutive failures, wait, then send one probe.',[S('Failure threshold',1,5,3),S('Outage ticks',2,10,5),S('Cooldown ticks',1,5,3)],([l,o,c])=>breakerRun(l,o,c).map((x,i)=>F('Tick '+i+': '+x.msg+'.',[x.ok,x.failed,x.blocked],['Success','Failure','Blocked'],[],'Dependency '+(x.healthy?'healthy':'down'),[
  graph([node('Closed','Closed',.08,.2,x.state==='Closed'&&!x.probe?'done':''),node('Open','Open',.92,.2,x.state==='Open'&&!x.probe?'bad':''),node('Half-open','Half-open',.5,1,x.probe?'wait':'')],[edge('Closed','Open','','failures ≥ '+l,true),edge('Open','Half-open','','after '+c,true),edge('Half-open','Closed','','success',true)],190),
  stats(['State after this tick',x.state,x.state==='Open'?'bad':'done'],['Success',x.ok],['Failed',x.failed],['Blocked',x.blocked])])));

lab(D,'cdn','CDN','An edge cache answers repeat requests close to the user.',[request,S('Origin latency ms',40,300,140,10),S('Edge latency ms',5,40,15,5),S('Distinct assets',1,6,3)],([n,o,e,k])=>series(n,i=>{
  const key=i%k,hit=i>=k,time=hit?e:o+e;
  return F('Request '+(i+1)+' for asset '+key+': '+(hit?'edge hit.':'edge miss, fetch from the origin and cache it.'),[o,time],['Direct origin ms','CDN request ms'],[1],'Hits '+Math.max(0,i+1-k)+' of '+(i+1),[
    graph([node('u','User',0,.5),node('e','Edge',.5,.5,hit?'done':'active',e+' ms'),node('o','Origin',1,.5,hit?'muted':'active',o+' ms')],[edge('u','e','active','',true),edge('e','o',hit?'':'active','',!hit)],120),
    row('Cached at the edge',range(Math.min(k,i+1)).map(j=>cell('asset '+j,'',j===key?'active':'done'))),
    stats(['This request ms',time,hit?'done':'wait'],['Without a CDN',o])]);
}));
