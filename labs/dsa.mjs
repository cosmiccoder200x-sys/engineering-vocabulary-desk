import {lab,setting as S,capped,F,range,numbers,count,cell,row,bars,graph,node,edge,stats} from './engine.mjs';
const D='DSA', common=[count(),S('Data seed',1,20,3)];

for(const [id,title,binary] of [['binary-search','Binary search',true],['linear-search','Linear search',false]]){
lab(D,id,title,binary?'Repeatedly discard half of a sorted search interval.':'Inspect elements in sequence until a match is found.',[...common,capped(S('Target index',0,11,4),p=>p[0]-1)],([n,seed,t])=>{
  let a=numbers(n,seed);if(binary)a.sort((x,y)=>x-y);
  const target=a[t%n],fs=[];let lo=0,hi=n-1,checks=0;
  const snap=(note,m,found)=>fs.push(F(note,a,a.map((_,i)=>'Index '+i),m<0?[]:[m],'Target '+target+' · comparisons '+checks,[
    row(binary?'Sorted array: faded cells are ruled out':'Array: faded cells are already checked',a.map((v,i)=>cell(v,[i,binary&&i===lo?'lo':'',i===m?(binary?'mid':'i'):'',binary&&i===hi?'hi':''].filter(x=>x!=='').join(' '),found&&i===m?'done':i===m?'active':i<lo||i>hi?'muted':''))),
    stats(['Target',target],binary?['Interval',lo+'–'+hi]:['Next index',lo],['Comparisons',checks])]));
  snap(binary?'Start with the whole array as the search interval.':'Start at index 0.',-1);
  while(lo<=hi){
    const m=binary?Math.floor((lo+hi)/2):lo;checks++;
    if(a[m]===target){snap('Found '+target+' at index '+m,m,true);break}
    snap(a[m]+' ≠ '+target+(binary?(a[m]>target?': it is too large, so discard the right half.':': it is too small, so discard the left half.'):': move to the next element.'),m);
    if(binary&&a[m]>target)hi=m-1;else lo=m+1;
  }
  return fs;
});
}

const sorts=[['bubble-sort','Bubble sort','Adjacent swaps move larger values to the end.'],['selection-sort','Selection sort','Select the smallest remaining value and place it next.'],['insertion-sort','Insertion sort','Insert each element into the sorted prefix.'],['merge-sort','Merge sort','Divide into halves, then merge sorted halves.'],['quicksort','Quicksort','Partition around a pivot, then sort each side.']];
for(const [id,title,desc] of sorts)lab(D,id,title,desc,common,([n,seed])=>{
  const a=numbers(n,seed),fs=[],fixed=new Set();let comparisons=0,writes=0;
  const push=(note,active=[],extra={})=>{
    const {lo=0,hi=n-1,pivot=-1,buffers}=extra;
    const view=[bars('',a.map((v,i)=>({v,label:i===pivot?'pivot':i,state:i===pivot?'pivot':active.includes(i)?'active':fixed.has(i)?'done':i<lo||i>hi?'muted':''})))];
    if(buffers)view.push(row('Left half',buffers[0].map((v,i)=>cell(v,'',i<buffers[2]?'muted':''))),row('Right half',buffers[1].map((v,i)=>cell(v,'',i<buffers[3]?'muted':''))));
    view.push(stats(['Comparisons',comparisons],[id==='merge-sort'?'Array writes':'Swaps',writes]));
    fs.push(F(note,a,a.map((_,i)=>'Index '+i),active,'Green = in final position',view));
  };
  const swap=(i,j,extra)=>{if(i===j)return;[a[i],a[j]]=[a[j],a[i]];writes++;push('Swap positions '+i+' and '+j+'.',[i,j],extra)};
  push('Unsorted input.');
  if(id==='bubble-sort'){for(let i=0;i<n-1;i++){let changed=false;for(let j=0;j<n-i-1;j++){comparisons++;push('Pass '+(i+1)+': compare '+a[j]+' and '+a[j+1]+'.',[j,j+1]);if(a[j]>a[j+1]){swap(j,j+1);changed=true}}fixed.add(n-i-1);if(!changed){push('No swaps in this pass, so the rest is already sorted.');break}}}
  if(id==='selection-sort'){for(let i=0;i<n-1;i++){let m=i;for(let j=i+1;j<n;j++){comparisons++;push('Smallest so far is '+a[m]+'; compare it with '+a[j]+'.',[m,j]);if(a[j]<a[m])m=j}swap(i,m);fixed.add(i);push('Position '+i+' now holds its final value '+a[i]+'.')}}
  if(id==='insertion-sort'){for(let i=1;i<n;i++){let j=i;while(j>0){comparisons++;push('Insert into the sorted prefix: compare '+a[j-1]+' and '+a[j]+'.',[j-1,j],{hi:i});if(a[j-1]<=a[j])break;swap(j-1,j,{hi:i});j--}}}
  if(id==='merge-sort'){const merge=(l,r)=>{if(l>=r)return;const m=(l+r)>>1;merge(l,m);merge(m+1,r);const L=a.slice(l,m+1),R=a.slice(m+1,r+1);let i=0,j=0,k=l;push('Merge sorted ranges '+l+'–'+m+' and '+(m+1)+'–'+r+'.',[],{lo:l,hi:r,buffers:[L,R,0,0]});while(i<L.length||j<R.length){if(i<L.length&&j<R.length)comparisons++;a[k]=j===R.length||(i<L.length&&L[i]<=R[j])?L[i++]:R[j++];writes++;push('Write '+a[k]+' into position '+k+'.',[k],{lo:l,hi:r,buffers:[L,R,i,j]});k++}};merge(0,n-1)}
  if(id==='quicksort'){const quick=(l,r)=>{if(l>r)return;if(l===r){fixed.add(l);return}const p=a[r];let i=l;push('Partition range '+l+'–'+r+' around pivot '+p+'.',[],{lo:l,hi:r,pivot:r});for(let j=l;j<r;j++){comparisons++;push('Is '+a[j]+' ≤ pivot '+p+'?',[j],{lo:l,hi:r,pivot:r});if(a[j]<=p){swap(i,j,{lo:l,hi:r,pivot:r});i++}}swap(i,r,{lo:l,hi:r});fixed.add(i);push('Pivot '+p+' is now in its final position '+i+'.',[],{lo:l,hi:r,pivot:i});quick(l,i-1);quick(i+1,r)};quick(0,n-1)}
  range(n).forEach(i=>fixed.add(i));push('Sorted in ascending order.');return fs;
});

for(const [id,title,lifo] of [['stack','Stack',true],['queue','Queue',false]])lab(D,id,title,lifo?'Last in, first out.':'First in, first out.',[count('Items',9,5),capped(S('Remove operations',1,5,3),p=>p[0])],([n,k])=>{
  const a=[],out=[],fs=[];
  const snap=(note,active)=>fs.push(F(note,a,a.map(String),active,'Size '+a.length,[
    row(lifo?'Stack: push and pop at the top':'Queue: enqueue at the rear, dequeue at the front',(lifo?[...a].reverse():a).map((v,i)=>{const end=lifo?i===0:i===0||i===a.length-1;return cell(v,lifo?(i===0?'top':''):(i===0?'front':i===a.length-1?'rear':''),end?'active':'')}),{kind:lifo?'stack':'queue'}),
    row('Removed, in order',out.map(v=>cell(v,'','done')))]));
  for(let i=1;i<=n;i++){a.push(i);snap((lifo?'Push ':'Enqueue ')+i,[a.length-1])}
  for(let i=0;i<Math.min(k,n);i++){const v=lifo?a.pop():a.shift();out.push(v);snap('Remove '+v+(lifo?' from the top.':' from the front.'),[])}
  return fs;
});

lab(D,'linked-list','Linked list','Nodes hold values and references to successors.',[count('Nodes',8,5),capped(S('Insertion index',0,8,2),p=>p[0])],([n,p])=>{
  p=Math.min(p,n);const a=range(n).map(i=>i+1),fs=[];
  const draw=(note,list,{cur=-1,fresh=false,linked=0}={},values=list)=>{
    const m=list.length+(fresh&&linked<2?1:0),x=i=>m<2?.5:i/(m-1);
    // While node 99 is not yet linked in, it sits below the gap it will fill.
    const nodes=list.map((v,i)=>node('n'+v,v,list.length<2?.5:i/(list.length-1),.2,i===cur?'active':v===99?'done':'',i===0?'head':''));
    const edges=[];
    for(let i=0;i<list.length-1;i++)if(!(linked===2&&i===p-1&&list[i+1]!==99))edges.push(edge('n'+list[i],'n'+list[i+1],list[i]===99||list[i+1]===99?'done':'','',true));
    if(fresh&&linked<2){nodes.push(node('n99',99,list.length<2?.5:Math.max(0,p-.5)/(list.length-1),.9,'done','new'));if(linked===1&&p<list.length)edges.push(edge('n99','n'+list[p],'done','',true))}
    fs.push(F(note,values,values.map(String),cur<0?[]:[cur],'Arrows are next pointers',[graph(nodes,edges,210)]));
  };
  draw('Insert 99 at index '+p+'.',a);
  for(let i=0;i<p;i++)draw(i===p-1?'Reached the predecessor at index '+i+'.':'Follow next from index '+i+'.',a,{cur:i});
  draw('Allocate node 99.',a,{fresh:true});
  draw(p<n?'Point 99.next at the node currently at index '+p+'.':'99 becomes the tail, so 99.next is null.',a,{fresh:true,linked:1});
  const done=[...a.slice(0,p),99,...a.slice(p)];
  draw(p===0?'Move head to node 99.':'Point the predecessor’s next at node 99.',done,{cur:p});
  return fs;
});

// Undirected graph: a binary tree plus two cross edges, so BFS and DFS visibly differ.
export function studyGraph(n){
  const edges=range(n).slice(1).map(i=>[(i-1)>>1,i]);
  for(const [a,b] of [[3,4],[2,3]])if(Math.max(a,b)<n)edges.push([a,b]);
  const adj=range(n).map(()=>[]);for(const [a,b] of edges){adj[a].push(b);adj[b].push(a)}
  adj.forEach(l=>l.sort((a,b)=>a-b));
  const pos=range(n).map(i=>{const d=Math.floor(Math.log2(i+1)),k=i-(2**d-1);return [(k+.5)/2**d,d/Math.max(1,Math.floor(Math.log2(n)))]});
  return {edges,adj,pos};
}
for(const [id,title,bfs] of [['bfs','Breadth-first search',true],['dfs','Depth-first search',false]])lab(D,id,title,bfs?'Visit nodes layer by layer using a queue.':'Follow one branch as deep as possible using a stack.',[count('Vertices',12,8),capped(S('Start vertex',0,11,0),p=>p[0]-1)],([n,start])=>{
  const {edges,adj,pos}=studyGraph(n),s=start%n,fs=[],order=[],parent=range(n).map(()=>-1),dist=range(n).map(()=>null);
  let frontier=[s];const seen=new Set(),queued=new Set([s]);dist[s]=0;
  const snap=(note,u)=>fs.push(F(note,range(n).map(i=>seen.has(i)?1:0),range(n).map(i=>'V'+i),u<0?[]:[u],'Visited '+seen.size+'/'+n,[
    graph(range(n).map(i=>node(i,i,pos[i][0],pos[i][1],i===u?'active':seen.has(i)?'done':frontier.includes(i)?'wait':'',bfs&&dist[i]!==null?'d='+dist[i]:'')),edges.map(([a,b])=>edge(a,b,parent[b]===a&&seen.has(b)||parent[a]===b&&seen.has(a)?'done':'')),270),
    row(bfs?'Queue (front on the left)':'Stack (top on the right)',frontier.map((v,i)=>cell(v,'',(bfs?i===0:i===frontier.length-1)?'active':'wait'))),
    row('Visit order',order.map(v=>cell(v,'','done')))]));
  snap('Start: put vertex '+s+(bfs?' in the queue.':' on the stack.'),-1);
  while(frontier.length){
    const u=bfs?frontier.shift():frontier.pop();if(seen.has(u))continue;
    seen.add(u);order.push(u);
    let added;
    if(bfs){added=adj[u].filter(v=>!queued.has(v));for(const v of added){queued.add(v);parent[v]=u;dist[v]=dist[u]+1;frontier.push(v)}}
    else{added=adj[u].filter(v=>!seen.has(v)).reverse();for(const v of added){parent[v]=u;frontier.push(v)}}
    snap('Visit '+u+(added.length?'; add '+added.join(', ')+' to the '+(bfs?'queue.':'stack.'):'; nothing new to add.'),u);
  }
  snap('Traversal complete: '+order.join(' → '),-1);
  return fs;
});

lab(D,'two-pointers','Two pointers','Move inward from both ends of a sorted list.',[...common,S('Target sum',10,150,85)],([n,seed,target])=>{
  const a=numbers(n,seed).sort((x,y)=>x-y),fs=[];let l=0,r=n-1;
  const snap=(note,found,active=[l,r])=>fs.push(F(note,a,a.map((_,i)=>'Index '+i),active,'Target '+target,[
    row('Sorted array',a.map((v,i)=>cell(v,i===l&&i===r?'L R':i===l?'L':i===r?'R':i,found&&(i===l||i===r)?'done':active.includes(i)?'active':i<l||i>r?'muted':''))),
    stats(['Target',target],['a[L] + a[R]',l<r?a[l]+a[r]:'—',found?'done':''])]));
  while(l<r){const s=a[l]+a[r];
    if(s===target){snap('Pair found: '+a[l]+' + '+a[r]+' = '+target,true);return fs}
    snap(a[l]+' + '+a[r]+' = '+s+(s<target?' is too small: move L right.':' is too large: move R left.'),false);
    if(s<target)l++;else r--}
  snap('The pointers met: no pair adds up to '+target+'.',false,[]);
  return fs;
});

lab(D,'sliding-window','Sliding window','Update a running sum by removing the outgoing value and adding the incoming one.',[...common,capped(S('Window width',1,6,3),p=>p[0])],([n,seed,k])=>{
  const a=numbers(n,seed);k=Math.min(k,n);let total=0,best=-1;
  return range(n-k+1).map(i=>{
    const prev=total;total=i?total-a[i-1]+a[i+k-1]:a.slice(0,k).reduce((s,x)=>s+x,0);best=Math.max(best,total);
    return F(i?'Slide: '+prev+' − '+a[i-1]+' + '+a[i+k-1]+' = '+total:'First window: add its '+k+' values to get '+total,a,a.map((_,j)=>'Index '+j),range(k).map(j=>i+j),'Window '+(i+1)+' of '+(n-k+1),[
      row('Window of width '+k,a.map((v,j)=>cell(v,j===i-1?'out':i&&j===i+k-1?'in':j,j>=i&&j<i+k?'active':j===i-1?'bad':''))),
      stats(['Window sum',total],['Best so far',best,'done'])]);
  });
});

lab(D,'dynamic-programming','Dynamic programming','Fill a table of Fibonacci numbers, reusing each earlier answer.',[S('Maximum index',3,15,10)],([n])=>{
  const a=[0,1],fs=[];
  const snap=(note,active)=>fs.push(F(note,a,a.map((_,i)=>'F('+i+')'),active,'Table entries '+a.length+' of '+(n+1),[
    row('Memo table',range(n+1).map(i=>cell(i<a.length?a[i]:'?','F('+i+')',active.at(-1)===i?'active':active.includes(i)?'wait':i<a.length?'done':'muted'))),
    stats(['Additions with the table',a.length-2],['Calls by naive recursion for F('+n+')',naive(n)])]));
  snap('Base cases: F(0)=0 and F(1)=1.',[0,1]);
  for(let i=2;i<=n;i++){a.push(a[i-1]+a[i-2]);snap('F('+i+') = F('+(i-1)+') + F('+(i-2)+') = '+a[i-1]+' + '+a[i-2]+' = '+a[i],[i-2,i-1,i])}
  return fs;
});
function naive(n){let a=1,b=1;for(let i=2;i<=n;i++)[a,b]=[b,a+b+1];return b}
