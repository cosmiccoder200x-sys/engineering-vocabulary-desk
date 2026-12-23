import {lab,setting as S,capped,toggle as T,F,series,range,cell,row,graph,node,edge,table,tr,seq,msg,stats} from './engine.mjs';
const D='Web development';
// Turn a list of [from,to,text,state] messages into one frame per message.
const conversation=(actors,steps,title='')=>steps.map((s,i)=>F(s.note,s.values,s.labels,[],s.metric??'',[
  seq(actors,steps.slice(0,i+1).map((x,k)=>msg(x.from,x.to,x.text,x.fail?'bad':k===i?'active':''))),
  ...(s.extra??[])]));

lab(D,'http','HTTP','Follow one request and response, including timing and status.',[S('Network RTT ms',10,200,60,10),S('Server work ms',5,300,80,5),T('Resource exists',1)],([r,w,ok])=>conversation(['Browser','Server'],[
  {from:0,to:1,text:'GET /items/1',note:'The request takes half the round trip: '+r/2+' ms.',values:[r/2],labels:['Elapsed ms']},
  {from:1,to:1,text:'look up resource',note:'The server works for '+w+' ms.',values:[r/2+w],labels:['Elapsed ms']},
  {from:1,to:0,text:ok?'200 OK + body':'404 Not Found',note:(ok?'200 OK':'404 Not Found')+' arrives after '+(r+w)+' ms in total.',values:[r,w],labels:['Network ms','Server ms'],metric:'Total '+(r+w)+' ms',extra:[stats(['Status',ok?200:404,ok?'done':'bad'],['Total ms',r+w])]}]));

lab(D,'dns','DNS','Resolve a hostname from cache or by walking the DNS hierarchy.',[S('Latency per query ms',5,80,20,5),T('Resolver cache',0,['Miss','Hit'])],([r,hit])=>{
  const path=hit?[[0,1,'A example.com?'],[1,0,'cached: 93.184.0.1']]:[[0,1,'A example.com?'],[1,2,'where is .com?'],[2,1,'ask the .com servers'],[1,3,'where is example.com?'],[3,1,'ask its name server'],[1,4,'A example.com?'],[4,1,'93.184.0.1 (TTL 300)'],[1,0,'93.184.0.1']];
  let t=0;return conversation(['Client','Resolver','Root','.com','Auth'],path.map(([from,to,text],i)=>{const queried=from<to;if(queried)t+=r;return {from,to,text,note:queried?'Query sent ('+r+' ms round trip).':i===path.length-1?'Resolver answers the client'+(hit?' straight from its cache.':' and caches the record for its TTL.'):'Referral or answer returns to the resolver.',values:[t],labels:['Elapsed ms'],extra:[stats(['Elapsed ms',t])]}}));
});

lab(D,'rest-apis','REST APIs','Repeat a request and see which methods are safe to retry.',[S('Requests',2,8,4),T('Method',1,['POST','PUT'])],([n,put])=>series(n,i=>{
  const count=put?1:i+1;
  return F((put?'PUT /items/1':'POST /items')+' attempt '+(i+1)+' → '+(put&&i?'200 OK (replaced)':'201 Created')+'.',[count],['Resources'],[],put?'PUT is idempotent':'POST is not idempotent',[
    seq(['Client','API'],[msg(0,1,put?'PUT /items/1':'POST /items','active'),msg(1,0,put&&i?'200 OK':'201 Created')]),
    table('Server collection',['id','name'],range(count).map(j=>tr([j+1,'Widget'],!put&&j===i?'active':put&&j===0?'active':''))),
    stats(['Attempts',i+1],['Resources',count,!put&&count>1?'bad':'done'])]);
}));

lab(D,'jwt','JWT','Check the signature and expiry of a token. No real cryptography is performed.',[S('Token lifetime min',1,15,5),T('Signature',1,['Tampered','Valid']),S('Minutes until request',0,20,7)],([ttl,sig,t])=>{
  const fresh=t<ttl,ok=sig&&fresh;
  const parts=(a,b)=>row('header . payload . signature',[cell('header','alg: HS256'),cell('payload','exp: +'+ttl+' min',b),cell('signature',sig?'matches':'mismatch',a)]);
  return conversation(['Client','API'],[
    {from:1,to:0,text:'issue token (exp +'+ttl+'m)',note:'The server signs a token that expires in '+ttl+' minutes.',values:[ttl],labels:['Expiry min'],extra:[parts('','')]},
    {from:0,to:1,text:'Authorization: Bearer … at +'+t+'m',note:'The client presents the token '+t+' minutes later.',values:[t],labels:['Minutes'],extra:[parts('','')]},
    {from:1,to:1,text:'verify signature, then exp',note:'Signature '+(sig?'verifies':'does NOT verify')+'; token is '+(fresh?'still within its lifetime':'expired')+'.',values:[sig,fresh?1:0],labels:['Signature OK','Not expired'],extra:[parts(sig?'done':'bad',fresh?'done':'bad')]},
    {from:1,to:0,text:ok?'200 OK':'401 Unauthorized',fail:!ok,note:ok?'Accept the token.':'Reject the token.',values:[ok?1:0],labels:['Accepted'],extra:[parts(sig?'done':'bad',fresh?'done':'bad')]}]);
});

lab(D,'oauth','OAuth','Authorization code flow with PKCE and scope checks.',[T('User consent',1),T('Requested scope',1,['Not granted','Granted']),T('PKCE verifier',1,['Wrong','Correct'])],([c,s,p])=>{
  const step=(from,to,text,note,v,fail)=>({from,to,text,note,values:[v],labels:['OK'],fail});
  const list=[step(0,1,'authorize + code_challenge','The app redirects the user to the authorization server with a PKCE challenge.',1),
    step(1,1,c?'user consents':'user refuses',c?'The user signs in and approves.':'The user refuses consent. The flow stops here.',c,!c)];
  if(c){list.push(step(1,0,'authorization code','A short-lived code is returned to the app.',1),step(0,1,'code + code_verifier','The app exchanges the code and proves it started the flow.',1),
    step(1,0,p?'access token':'invalid_grant',p?'PKCE matches, so a token is issued.':'PKCE does not match, so no token is issued. The flow stops here.',p,!p));
    if(p)list.push(step(0,2,'API call with token','The app calls the API with the access token.',1),step(2,0,s?'200 data':'403 insufficient_scope',s?'The token carries the needed scope.':'The token is valid but lacks the required scope.',s,!s))}
  return conversation(['App','Auth server','API'],list);
});

lab(D,'cors','CORS','How a browser treats a cross-origin request that needs preflight.',[T('Origins',0,['Different','Same']),T('Origin allowed',1),T('Method allowed',1)],([same,o,m])=>{
  const step=(from,to,text,note,v,fail)=>({from,to,text,note,values:[v],labels:['OK'],fail});
  if(same)return conversation(['Browser','API'],[step(0,1,'DELETE /items/1','Same origin: no CORS check and no preflight.',1),step(1,0,'200 OK','The page reads the response.',1)]);
  const ok=o&&m,list=[step(0,1,'OPTIONS (preflight)','The browser first asks whether this origin and method are allowed.',1),step(1,0,ok?'Allow-Origin + Allow-Methods':o?'method not allowed':'origin not allowed',ok?'Both permissions are present.':'The permission headers do not cover this request.',ok?1:0,!ok)];
  if(ok)list.push(step(0,1,'DELETE /items/1','Preflight passed, so the real request is sent.',1),step(1,0,'200 OK','The page may read the response.',1));
  else list.push(step(0,0,'blocked by CORS','The browser never sends the real request.',0,true));
  return conversation(['Browser','API'],list);
});

export const overhead=(n,h,f)=>({polling:n*h,socket:h+n*f});
lab(D,'websockets','WebSockets','Compare repeated HTTP requests with frames on one open connection.',[S('Messages',2,12,6),S('HTTP header bytes',100,1000,500,100),S('Frame overhead bytes',2,20,6)],([n,h,f])=>series(n,i=>{
  const {polling,socket}=overhead(i+1,h,f);
  return F('Message '+(i+1)+': polling adds '+h+' header bytes, the socket frame only '+f+'.',[polling,socket],['Polling overhead','WebSocket overhead'],[],'Illustrative overhead only',[
    seq(['Client','Server'],[msg(0,1,'one upgrade handshake ('+h+' B)'),msg(1,0,'frame '+(i+1)+' (+'+f+' B)','active')]),
    {type:'bars',title:'Total overhead bytes so far',items:[{v:polling,label:'HTTP polling',state:'bad'},{v:socket,label:'WebSocket',state:'done'}]}]);
}));

lab(D,'cookies-and-sessions','Cookies and sessions','The browser sends a session ID; the server looks it up and checks expiry.',[S('Session lifetime min',1,10,5),T('Browser sends cookie',1),S('Minutes elapsed',0,12,6)],([ttl,c,t])=>{
  const ok=c&&t<ttl,store=state=>table('Server session store',['session id','user','expires'],[tr(['s_91f','asha','+'+ttl+' min'],state)]);
  return conversation(['Browser','Server'],[
    {from:0,to:1,text:'POST /login',note:'The user signs in.',values:[1],labels:['OK']},
    {from:1,to:0,text:'Set-Cookie: sid=s_91f; HttpOnly',note:'The server stores a session and sends only its ID.',values:[1],labels:['Session record'],extra:[store('active')]},
    {from:0,to:1,text:c?'GET /me (Cookie: sid)':'GET /me (no cookie)',note:t+' minute'+(t===1?'':'s')+' later the browser '+(c?'sends the cookie.':'sends no cookie.'),values:[c],labels:['Cookie present'],extra:[store('')]},
    {from:1,to:0,text:ok?'200 OK':'401 Unauthorized',fail:!ok,note:ok?'Session found and unexpired.':!c?'No session ID, so the request is rejected.':'The session has expired.',values:[ok?1:0],labels:['Session valid'],extra:[store(ok?'done':c?'bad':'')]}]);
});

lab(D,'dom','DOM','Append list items, then remove part of the tree.',[S('Children to insert',1,8,5),capped(S('Children to remove',0,8,2),p=>p[0])],([n,k])=>{
  const view=(kids,hot,removing=0)=>[graph([node('b','body',.5,0),node('u','ul',.5,.45,'',''),...range(kids).map(i=>node('li'+i,'li'+(i+1),kids<2?.5:i/(kids-1),1,i>=kids-removing?'bad':i===hot?'active':'done'))],[edge('b','u'),...range(kids).map(i=>edge('u','li'+i))],230),stats(['Element nodes',2+kids])];
  const r=Math.min(k,n),fs=series(n,i=>F('ul.appendChild(li'+(i+1)+')',[3+i],['Element nodes'],[0],'',view(i+1,i)));
  if(r){fs.push(F('Select the last '+r+' <li> element'+(r>1?'s':'')+' to remove.',[2+n],['Element nodes'],[0],'',view(n,-1,r)));fs.push(F('They are detached from the tree.',[2+n-r],['Element nodes'],[0],'',view(n-r,-1)))}
  return fs;
});

lab(D,'javascript-event-loop','JavaScript event loop','Synchronous code, then all microtasks, then timer callbacks one by one.',[S('Microtasks',1,6,3),S('Timers',1,6,2)],([m,t])=>{
  const fs=[],out=[];
  const snap=(note,stack,micro,timers)=>fs.push(F(note,[stack?1:0,micro,timers],['Stack','Microtasks','Timers'],[],'',[
    row('Call stack',stack?[cell(stack,'','active')]:[]),
    row('Microtask queue',range(micro).map(i=>cell('P'+(m-micro+i+1),'','wait'))),
    row('Timer (macrotask) queue',range(timers).map(i=>cell('T'+(t-timers+i+1),'','wait'))),
    row('Executed, in order',out.map(x=>cell(x,'','done')))]));
  snap('The script runs and schedules '+m+' promise callback'+(m>1?'s':'')+' and '+t+' timer'+(t>1?'s':'')+'.','script',m,t);out.push('script');
  for(let i=1;i<=m;i++){snap('Stack is empty: run microtask P'+i+'.','P'+i,m-i,t);out.push('P'+i)}
  for(let i=1;i<=t;i++){snap('Microtask queue is empty: run timer T'+i+'.','T'+i,0,t-i);out.push('T'+i)}
  snap('Everything has run.',null,0,0);
  return fs;
});
