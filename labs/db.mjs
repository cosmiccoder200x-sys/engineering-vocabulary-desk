import {lab,setting as S,toggle as T,F,series,range,cell,row,graph,node,edge,table,tr,lanes,stats} from './engine.mjs';
const D='Databases';

export function joinRows(c,o,left){
  const orders=range(o).map(i=>({id:101+i,customer:i%Math.max(1,c-1)})),out=[];
  for(let i=0;i<c;i++){const m=orders.filter(x=>x.customer===i);if(m.length)m.forEach(x=>out.push([i,x.id]));else if(left)out.push([i,null])}
  return {orders,out};
}
lab(D,'sql-joins','SQL joins','Join customers to orders with INNER or LEFT JOIN.',[S('Customers',2,8,5),S('Orders',1,12,6),T('Join type',1,['INNER','LEFT'])],([c,o,left])=>{
  const {orders,out}=joinRows(c,o,left);
  return series(c,i=>{
    const m=orders.filter(x=>x.customer===i),sofar=out.filter(r=>r[0]<=i);
    return F('Customer C'+i+': '+(m.length?m.length+' matching order'+(m.length>1?'s':''):'no match'+(left?', so LEFT JOIN keeps it with NULL':', so INNER JOIN drops it'))+'.',[m.length,sofar.length],['Matches','Output rows'],[1],'ON orders.customer_id = customers.id',[
      row('customers.id',range(c).map(j=>cell('C'+j,'',j===i?'active':j<i?'done':''))),
      row('orders (order id / customer_id)',orders.map(x=>cell(x.id,'C'+x.customer,x.customer===i?'active':''))),
      table('Result so far',['customers.id','orders.id'],sofar.map(([a,b])=>tr(['C'+a,b??'NULL'],a===i?'active':'')))]);
  });
});

export function btreeBuild(fan){
  const nodes=[];
  const make=(lo,hi,depth)=>{const n={id:lo+'-'+hi+'-'+depth,lo,hi,depth,kids:[]};nodes.push(n);
    if(hi-lo+1>fan){const span=Math.ceil((hi-lo+1)/fan);for(let s=lo;s<=hi;s+=span)n.kids.push(make(s,Math.min(hi,s+span-1),depth+1))}return n};
  return {root:make(0,63,0),nodes};
}
export function btreePath(fan,key){const path=[btreeBuild(fan).root];while(path.at(-1).kids.length)path.push(path.at(-1).kids.find(k=>key>=k.lo&&key<=k.hi));return path}
lab(D,'b-tree-indexing','B-tree indexing','Search keys 0–63 in a multiway index by following one child per level.',[S('Index fanout',2,6,4),S('Key to find',0,63,37)],([fan,key])=>{
  const path=btreePath(fan,key),depth=path.length-1;
  return path.map((cur,i)=>{
    // Draw the followed path and, at each level, the children that could have been chosen.
    const nodes=[],edges=[];
    nodes.push(node(path[0].id,path[0].lo+'–'+path[0].hi,.5,0,i===0?'active':'done'));
    for(let d=1;d<=i;d++){const kids=path[d-1].kids;kids.forEach((k,j)=>{nodes.push(node(k.id,k.lo===k.hi?k.lo:k.lo+'–'+k.hi,kids.length<2?.5:j/(kids.length-1),d/Math.max(1,depth),k===path[d]?(d===i?'active':'done'):'muted'));edges.push(edge(path[d-1].id,k.id,k===path[d]?'done':''))})}
    const leaf=!cur.kids.length;
    const keys=range(cur.hi-cur.lo+1).map(x=>cur.lo+x);
    return F(leaf?'Reached the leaf: scan it for key '+key+'.':'Key '+key+' lies in '+cur.lo+'–'+cur.hi+': pick the child range that covers it.',[cur.lo,cur.hi],['Range start','Range end'],[],'Level '+i+' of '+depth+' · page reads '+(i+1),[
      graph(nodes,edges,Math.max(130,70+depth*48)),
      leaf?row('Leaf keys',keys.map(k=>cell(k,'',k===key?'done':''))):stats(['Keys still possible',keys.length],['Page reads',i+1])]);
  });
});

const money=(a,b,state=['',''])=>row('Account balances',[cell('₹'+a,'A',state[0]),cell('₹'+b,'B',state[1])]);
lab(D,'transactions','Transactions','Transfer funds atomically, or restore the initial state on rollback.',[S('Transfer amount',1,100,30),T('Outcome',1,['Rollback','Commit'])],([a,commit])=>{
  const snap=(note,cur,committed,log,state)=>F(note,cur,['A','B'],[],'Other transactions still see committed data: A=₹'+committed[0]+', B=₹'+committed[1],[money(...cur,state),table('Undo log (old values)',['Write','Old value'],log)]);
  const l1=tr(['A','₹100']),l2=tr(['B','₹50']);
  return [snap('BEGIN. Initial balances.',[100,50],[100,50],[]),
    snap('Debit A by ₹'+a+' (not yet committed).',[100-a,50],[100,50],[l1],['active','']),
    snap('Credit B by ₹'+a+' (not yet committed).',[100-a,50+a],[100,50],[l1,l2],['wait','active']),
    commit?snap('COMMIT: both writes become visible together.',[100-a,50+a],[100-a,50+a],[],['done','done']):snap('ROLLBACK: the undo log restores both balances.',[100,50],[100,50],[],['done','done'])];
});

lab(D,'acid-properties','ACID properties','A transfer meets a nonnegative-balance constraint.',[S('Transfer amount',10,150,120,10),T('CHECK (balance ≥ 0)',1,['Off','On'])],([a,safe])=>{
  const violates=a>100,reject=safe&&violates,fin=reject?[100,50]:[100-a,50+a];
  const view=(cur,checks,state)=>[money(...cur,state),table('What is being guaranteed',['Property','Status'],[['Atomicity',checks[0]],['Consistency',checks[1]],['Isolation',checks[2]],['Durability',checks[3]]].map(([k,v])=>tr([k,v],v.startsWith('Violated')?'bad':v.startsWith('Held')?'done':'')))];
  return [F('Before the transaction: total is ₹150.',[100,50],['A','B'],[],'',view([100,50],['Pending','Pending','Pending','Pending'])),
    F('Tentative debit and credit of ₹'+a+'.',[100-a,50+a],['A','B'],[],'Not committed yet',view([100-a,50+a],['Pending','Pending','Held: others cannot see this','Pending'],[violates?'bad':'active','active'])),
    F(reject?'A would become ₹'+(100-a)+': the constraint fails, so everything rolls back.':violates?'No constraint declared, so a negative balance is committed.':'The constraint holds: COMMIT.',fin,['A','B'],[],'Total stays ₹150',view(fin,[reject?'Held: both writes undone':'Held: both writes applied',!safe&&violates?'Violated: negative balance':'Held: invariant respected','Held: result appears at once',reject?'Held: old state remains':'Held: survives a crash'],!safe&&violates?['bad','done']:['done','done']))];
});

lab(D,'normalization','Normalization','Move repeated customer details into their own table.',[S('Customers',1,8,3),S('Orders each',1,10,5)],([n,k])=>{
  const names=['Asha','Ben','Chitra','Dev','Esha','Farid','Gita','Hari'],shown=Math.min(n,3),ex=Math.min(k,3);
  const flat=range(shown).flatMap(i=>range(ex).map(j=>tr([101+i*k+j,names[i],'City '+(i+1),names[i].toLowerCase()+'@mail'])));
  return [F('Unnormalized: every order repeats the customer’s name, city and email.',[n*k,n*k*3],['Order rows','Customer field copies'],[],'Updating one email means editing '+k+' row'+(k>1?'s':''),[table('orders_flat (sample)',['order','name','city','email'],flat),stats(['Copies of customer fields',n*k*3,'bad'])]),
    F('Normalized: customers stored once; orders keep only a customer_id foreign key.',[n,n*3],['Customer rows','Customer field copies'],[],'Orders remain '+n*k,[table('customers',['id','name','city','email'],range(shown).map(i=>tr([i+1,names[i],'City '+(i+1),names[i].toLowerCase()+'@mail'],'done'))),table('orders (sample)',['order','customer_id'],range(shown).flatMap(i=>range(ex).map(j=>tr([101+i*k+j,i+1])))),stats(['Copies of customer fields',n*3,'done'],['Fields to edit per email change',1,'done'])])];
});

export const queryWork=(hundreds,pct)=>{const n=hundreds*100,m=Math.ceil(n*pct/100);return {n,m,scan:n,index:Math.ceil(Math.log2(n))+4*m}};
lab(D,'query-execution','Query execution','Compare a full scan with an index lookup using a toy cost model.',[S('Rows × 100',1,100,50),S('Match percentage',1,100,5)],([h,p])=>{
  const {n,m,scan,index}=queryWork(h,p),best=index<scan?'Index scan':'Full table scan';
  const bar=(a,b)=>({type:'bars',title:'Estimated cost (toy units)',items:[{v:scan,label:'Full scan',state:a},{v:index,label:'Index scan',state:b}]});
  return [F('Full scan reads all '+n+' rows sequentially: cost '+scan+'.',[scan],['Scan cost'],[0],m+' rows match',[bar('active','muted')]),
    F('Index scan: log₂(n) to find the first match, then a random fetch (cost 4) per match: '+index+'.',[index],['Index cost'],[0],'',[bar('muted','active')]),
    F('The planner picks the cheaper plan: '+best+'.',[scan,index],['Scan cost','Index cost'],[],'Real planners also weigh pages, caching and statistics',[bar(best==='Full table scan'?'done':'muted',best==='Index scan'?'done':'muted'),stats(['Matching rows',m],['Chosen plan',best,'done'])])];
});

export function lockRun(dur,arrive){
  const startB=Math.max(dur,arrive),end=startB+2,ticks=[];
  for(let t=0;t<=end;t++)ticks.push({owner:t<dur?'A':t>=startB&&t<end?'B':null,waiting:t>=arrive&&t<startB});
  return {startB,waited:startB-arrive,ticks};
}
lab(D,'database-locking','Database locking','Two writers request the same exclusive row lock.',[S('Writer A duration',1,6,4),S('Writer B arrival',0,5,1)],([a,b])=>{
  const {ticks}=lockRun(a,b);
  return ticks.map((x,t)=>F('Tick '+t+': '+(x.owner?'writer '+x.owner+' holds the lock':'the lock is free')+(x.waiting?'; B is blocked waiting.':'.'),[x.owner==='A'?1:0,x.owner==='B'?1:0,x.waiting?1:0],['A owns','B owns','B waits'],[],'B arrives at tick '+b,[
    lanes('Lock timeline',['A','B'].map(w=>({name:'Writer '+w,cells:ticks.slice(0,t+1).map((y,k)=>y.owner===w?{state:k===t?'active':'done',text:'🔒'}:w==='B'&&y.waiting?{state:'wait',text:'…'}:{})})),ticks.length),
    stats(['Row lock',x.owner?'Held by '+x.owner:'Free',x.owner?'active':'done'])]));
});

lab(D,'isolation-levels','Isolation levels','Compare a repeated read under read committed and a snapshot.',[S('Initial row',1,20,5),S('Concurrent committed value',1,20,12),T('Isolation level',0,['Read committed','Snapshot'])],([a,b,s])=>{
  const view=(k,second)=>[{type:'seq',actors:['Txn A','Database','Txn B'],msgs:[{from:0,to:1,text:'SELECT → '+a},{from:2,to:1,text:'UPDATE = '+b+'; COMMIT'},{from:0,to:1,text:'SELECT again → '+second}].slice(0,k+1).map((m,i)=>({...m,state:i===k?'active':''}))},stats(['Committed row',k>0?b:a],['A’s first read',a],['A’s second read',k>1?second:'?',k>1?(second===a?'done':'wait'):''])];
  const second=s?a:b;
  return [F('Transaction A reads the row: '+a+'.',[a],['A reads'],[],'',view(0,second)),
    F('Transaction B updates the row to '+b+' and commits.',[b],['Committed row'],[],'',view(1,second)),
    F('A reads again and sees '+second+(s?': its snapshot hides B’s later commit.':': each statement sees the latest committed data.'),[second,b],['A sees','Latest'],[],s?'Repeatable read':a===b?'Same value, but not guaranteed':'Non-repeatable read',view(2,second))];
});
