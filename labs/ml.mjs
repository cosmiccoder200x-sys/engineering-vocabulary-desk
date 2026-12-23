import {lab,setting as S,F,series,range,round,sum,cell,row,graph,node,edge,plot,table,tr,stats} from './engine.mjs';
const D='AI / ML', sigmoid=x=>1/(1+Math.exp(-x)), data=[1,2,3,4,5], lr=S('Learning rate × 100',1,20,5), it=S('Iterations',3,15,10);
const curve=(f,lo,hi,state='')=>({pts:range(61).map(i=>{const x=lo+(hi-lo)*i/60;return [x,f(x)]}),state});
const span=v=>{const lo=Math.min(...v),hi=Math.max(...v),pad=(hi-lo||1)*.12;return [lo-pad,hi+pad]};
const lossPlot=(hist,i)=>plot({title:'Loss by iteration',x:[0,Math.max(1,hist.length-1)],y:[0,Math.min(1000,Math.max(...hist))*1.1||1],xlabel:'iteration',ylabel:'loss',lines:[{pts:hist.slice(0,i+1).map((l,k)=>[k,l])}],points:[{x:i,y:hist[i],state:'active'}]});

export function linreg(rate,n,m){let w=0;return series(n,()=>{const err=data.map(x=>w*x-m*x),loss=sum(err.map(e=>e*e))/5,grad=sum(err.map((e,j)=>2*e*data[j]))/5,cur={w,loss,grad};w-=rate/100*grad;return cur})}
lab(D,'linear-regression','Linear regression','Fit y = wx to data by gradient descent on squared error.',[lr,it,S('True slope',1,5,3)],([rate,n,m])=>{
  const h=linreg(rate,n,m),diverging=h.at(-1).loss>h[0].loss;
  return h.map((s,i)=>F('Iteration '+i+': w = '+round(s.w)+', gradient = '+round(s.grad)+'.',data.map(x=>round(s.w*x)),data.map(x=>'x='+x),[],'MSE '+round(s.loss)+(diverging?' · learning rate too high: diverging':''),[
    plot({title:'Data and fitted line',x:[0,6],y:[0,m*6+2],ylabel:'y',points:data.map(x=>({x,y:m*x,state:'done'})),lines:[curve(x=>s.w*x,0,6,'active')],legend:[['data','done'],['model','active']]}),lossPlot(h.map(q=>q.loss),i),stats(['w',round(s.w)],['Target slope',m])]));
});

export function logreg(rate,n,b){let w=0,c=0;return series(n,()=>{const p=data.map(x=>sigmoid(w*(x-3)+c)),y=data.map(x=>x>=b?1:0),loss=-sum(p.map((v,j)=>y[j]*Math.log(v)+(1-y[j])*Math.log(1-v)))/5,cur={w,c,p,y,loss};const e=p.map((v,j)=>v-y[j]);w-=rate/100*sum(e.map((v,j)=>v*(data[j]-3)));c-=rate/100*sum(e);return cur})}
lab(D,'logistic-regression','Logistic regression','Fit a sigmoid probability to binary labels.',[lr,it,S('Class boundary',2,4,3)],([rate,n,b])=>{
  const h=logreg(rate,n,b);
  return h.map((s,i)=>F('Iteration '+i+': predict probabilities, then step down the gradient.',s.p.map(round),data.map(x=>'x='+x),[],'w='+round(s.w)+' · bias='+round(s.c)+' · log loss '+round(s.loss),[
    plot({title:'Labels and predicted probability',x:[0,6],y:[-.1,1.1],ylabel:'P(class 1)',points:data.map((x,j)=>({x,y:s.y[j],state:s.y[j]?'done':'bad'})),lines:[curve(x=>sigmoid(s.w*(x-3)+s.c),0,6,'active')],legend:[['class 1','done'],['class 0','bad'],['model','active']]}),lossPlot(h.map(q=>q.loss),i)]));
});

export function descent(x,r,n){return series(n,()=>{const cur=x;x-=r/10*2*x;return cur})}
lab(D,'gradient-descent','Gradient descent','Minimize f(x) = x² by stepping against the gradient.',[S('Start x',1,10,7),S('Learning rate × 10',1,12,3),it],([x0,r,n])=>{
  const xs=descent(x0,r,n),lim=Math.min(60,Math.max(...xs.map(Math.abs)))*1.15;
  return xs.map((x,i)=>F('Step '+i+': x = '+round(x)+', gradient = 2x = '+round(2*x)+'.',[round(x),round(x*x)],['x','loss'],[0],r>10?'Step too large: diverging':r===10?'Oscillates forever':r>5?'Overshoots but converges':'Converging',[
    plot({title:'Position on the loss curve',x:[-lim,lim],y:[0,lim*lim],ylabel:'f(x)',lines:[curve(v=>v*v,-lim,lim,'muted'),{pts:xs.slice(0,i+1).map(v=>[v,v*v])}],points:[{x,y:x*x,state:'active',r:7}]}),stats(['x',round(x)],['loss',round(x*x)])]));
});

export function network(a,b,w){const h=[Math.max(0,a*w+b),Math.max(0,b*w-a)],z=h[0]-h[1];return {h,z,out:sigmoid(z)}}
lab(D,'neural-networks','Neural networks','A tiny network: weighted sums, ReLU, then a sigmoid output.',[S('Input A',-5,5,3),S('Input B',-5,5,2),S('Weight w',-3,3,1)],([a,b,w])=>{
  const {h,z,out}=network(a,b,w);
  const view=stage=>[graph([node('a',a,0,.1,stage===0?'active':'done','A'),node('b',b,0,.9,stage===0?'active':'done','B'),node('h1',stage?h[0]:'?',.5,.1,stage===1?'active':stage>1?'done':'','h1 = ReLU'),node('h2',stage?h[1]:'?',.5,.9,stage===1?'active':stage>1?'done':'','h2 = ReLU'),node('o',stage>1?round(out):'?',1,.5,stage===2?'active':'','σ')],[edge('a','h1',stage===1?'active':'','×'+w),edge('b','h1',stage===1?'active':'','×1'),edge('a','h2',stage===1?'active':'','×−1'),edge('b','h2',stage===1?'active':'','×'+w),edge('h1','o',stage===2?'active':'','×1'),edge('h2','o',stage===2?'active':'','×−1')],250)];
  return [F('Inputs A = '+a+', B = '+b+'.',[a,b],['A','B'],[],'',view(0)),
    F('h1 = ReLU(A·w + B) = '+h[0]+', h2 = ReLU(B·w − A) = '+h[1]+'.',h,['h1','h2'],[],'',view(1)),
    F('Output = σ(h1 − h2) = σ('+z+') = '+round(out)+'.',[round(out)],['Probability'],[],'Logit '+z,view(2))];
});

lab(D,'activation-functions','Activation functions','Read ReLU, sigmoid and tanh at any input.',[S('Input x',-6,6,2)],([x])=>[['ReLU',v=>Math.max(0,v),[-6,6]],['Sigmoid',sigmoid,[-.1,1.1]],['Tanh',Math.tanh,[-1.2,1.2]]].map(([nm,f,y])=>F(nm+'('+x+') = '+round(f(x))+'.',[round(f(x))],[nm],[0],'',[
  plot({title:nm,x:[-6,6],y,ylabel:nm,lines:[curve(f,-6,6)],points:[{x,y:f(x),state:'active',r:7}]}),
  stats(['ReLU',round(Math.max(0,x)),nm==='ReLU'?'active':''],['Sigmoid',round(sigmoid(x)),nm==='Sigmoid'?'active':''],['Tanh',round(Math.tanh(x)),nm==='Tanh'?'active':''])])));

const PTS=[0,2,3,6,8,10,12];
export function kmeans(a,b,n){
  const out=[];for(let i=0;i<n;i++){const groups=PTS.map(x=>Math.abs(x-a)<=Math.abs(x-b)?0:1),mean=(g,old)=>{const m=PTS.filter((_,j)=>groups[j]===g);return m.length?sum(m)/m.length:old};const na=mean(0,a),nb=mean(1,b);out.push({a,b,na,nb,groups});const stop=na===a&&nb===b;a=na;b=nb;if(stop)break}return out;
}
lab(D,'k-means','K-means','Alternate between assigning points and moving each centre to its mean.',[S('First centre',0,6,1),S('Second centre',4,12,10),S('Max iterations',2,8,5)],([a,b,n])=>{
  const view=(ca,cb,groups)=>[plot({x:[-1,13],y:[-1,1],hideY:true,xlabel:'value',points:[...PTS.map((x,i)=>({x,y:0,state:groups?(groups[i]?'bad':'done'):''})),{x:ca,y:.45,shape:'x',state:'done',text:'A '+round(ca)},{x:cb,y:-.45,shape:'x',state:'bad',text:'B '+round(cb)}],legend:[['cluster A','done'],['cluster B','bad']]})];
  const fs=[F('Two starting centres.',[a,b],['Center A','Center B'],[],'',view(a,b,null))];
  for(const [i,s] of kmeans(a,b,n).entries()){
    fs.push(F('Iteration '+(i+1)+': assign every point to its nearest centre.',[round(s.a),round(s.b)],['Center A','Center B'],[],'',view(s.a,s.b,s.groups)));
    const same=s.na===s.a&&s.nb===s.b;
    fs.push(F(same?'Centres did not move: converged.':'Move each centre to the mean of its points.',[round(s.na),round(s.nb)],['Center A','Center B'],[],same?'Converged':'',view(s.na,s.nb,s.groups)));
  }
  return fs;
});

const KNN=[[1,0],[2,0],[4,0],[7,1],[8,1],[11,1]];
export function knnRun(q,k){const near=[...KNN].sort((a,b)=>Math.abs(a[0]-q)-Math.abs(b[0]-q)||a[0]-b[0]).slice(0,k),votes=near.filter(p=>p[1]).length;return {near,votes,label:votes>k/2?1:0}}
lab(D,'knn','K-nearest neighbors','Classify a query by a vote of its nearest labelled points.',[S('Query coordinate',0,12,6),S('Neighbours k',1,5,3,2)],([q,k])=>range(k).map(i=>{
  const {near}=knnRun(q,k),sel=near.slice(0,i+1),yes=sel.filter(p=>p[1]).length,last=i===k-1;
  return F('Neighbour '+(i+1)+': x='+sel[i][0]+' (class '+sel[i][1]+') at distance '+Math.abs(sel[i][0]-q)+'.',sel.map(p=>Math.abs(p[0]-q)),sel.map(p=>'x='+p[0]),[i],last?'Prediction: class '+(yes>k/2?1:0):'',[
    plot({x:[-1,13],y:[-1,1],hideY:true,xlabel:'feature value',lines:sel.map(p=>({pts:[[q,.4],[p[0],0]],state:'muted'})),points:[...KNN.map(p=>({x:p[0],y:0,state:p[1]?'done':'bad',r:sel.includes(p)?9:5})),{x:q,y:.4,shape:'x',state:'active',text:'query '+q}],legend:[['class 1','done'],['class 0','bad'],['query','active']]}),
    stats(['Votes for class 1',yes,'done'],['Votes for class 0',i+1-yes,'bad'])]);
}));

export function treeSplit(t){
  const pts=range(10),label=x=>x>=6?1:0,g=a=>{if(!a.length)return 0;const p=sum(a.map(label))/a.length;return 2*p*(1-p)},l=pts.filter(x=>x<t),r=pts.filter(x=>x>=t);
  return {pts,l,r,label,root:g(pts),left:g(l),right:g(r),weighted:(l.length*g(l)+r.length*g(r))/10};
}
lab(D,'decision-trees','Decision trees','Split labelled points at a threshold and measure Gini impurity.',[S('Split threshold',1,9,5)],([t])=>{
  const s=treeSplit(t),cls=x=>cell(x,'class '+s.label(x),s.label(x)?'done':'bad'),ratio=a=>a.filter(s.label).length+' of '+a.length+' class 1';
  const tree=split=>graph([node('r','x < '+t+' ?',.5,0,split?'done':'active','gini '+round(s.root)),...(split?[node('l',ratio(s.l),.15,1,'active','gini '+round(s.left)),node('rr',ratio(s.r),.85,1,'active','gini '+round(s.right))]:[])],split?[edge('r','l','','yes',true),edge('r','rr','','no',true)]:[],190);
  return [F('Root: all ten points together.',[round(s.root)],['Gini'],[],'',[tree(false),row('Training points',s.pts.map(cls))]),
    F('Split at x < '+t+'.',[round(s.left),round(s.right)],['Left Gini','Right Gini'],[],'Weighted impurity '+round(s.weighted),[tree(true),row('Left child',s.l.map(cls)),row('Right child',s.r.map(cls)),stats(['Weighted Gini',round(s.weighted)],['Impurity reduction',round(s.root-s.weighted),'done'])])];
});

export function attend(q,t){const keys=[-2,0,2,3],v=[5,1,4,8],scores=keys.map(k=>q*k/t),m=Math.max(...scores),e=scores.map(x=>Math.exp(x-m)),w=e.map(x=>x/sum(e));return {keys,v,scores,w,out:sum(w.map((x,i)=>x*v[i]))}}
lab(D,'attention','Attention','Turn query–key scores into weights and average the values.',[S('Query',-3,3,2),S('Temperature',1,5,2)],([q,t])=>{
  const {keys,v,scores,w,out}=attend(q,t),names=['1','2','3','4'];
  const view=stage=>[row('Keys',keys.map((k,i)=>cell(k,'K'+names[i]))),row('Scores q·k / T',scores.map((s,i)=>cell(round(s),'',stage===0?'active':''))),...(stage>0?[row('Softmax weights (darker = more attention)',w.map((x,i)=>cell(round(x),'w'+names[i],'',x)))]:[]),row('Values',v.map((x,i)=>cell(x,'V'+names[i]))),...(stage>1?[row('weight × value',w.map((x,i)=>cell(round(x*v[i]),'','done'))),stats(['Output',round(out),'done'])]:[])];
  return [F('Score every key against query '+q+'.',scores.map(round),['K1','K2','K3','K4'],[],'',view(0)),F('Softmax turns scores into weights that sum to 1.',w.map(round),['K1','K2','K3','K4'],[],'',view(1)),F('Output is the weighted average of the values: '+round(out)+'.',w.map((x,i)=>round(x*v[i])),['V1','V2','V3','V4'],[],'Output '+round(out),view(2))];
});

export function overfit(noise,max){
  const xs=[-2,-1,0,1,2,3],ys=xs.map((x,i)=>x*x+noise*(i%2?1:-1)),hx=[-1.5,-.5,.5,1.5,2.5];
  function fit(d){const a=range(d+1).map(i=>[...range(d+1).map(j=>sum(xs.map(z=>z**(i+j)))),sum(xs.map((z,j)=>ys[j]*z**i))]);
    for(let i=0;i<=d;i++){let best=i;for(let r=i+1;r<=d;r++)if(Math.abs(a[r][i])>Math.abs(a[best][i]))best=r;[a[i],a[best]]=[a[best],a[i]];const p=a[i][i];a[i]=a[i].map(v=>v/p);for(let j=0;j<=d;j++)if(j!==i){const z=a[j][i];a[j]=a[j].map((v,k)=>v-z*a[i][k])}}
    return a.map(r=>r[d+1])}
  return series(max,i=>{const c=fit(i+1),pred=x=>sum(c.map((v,j)=>v*x**j)),mse=(x,y)=>sum(x.map((v,j)=>(pred(v)-y[j])**2))/x.length;return {degree:i+1,pred,xs,ys,hx,train:mse(xs,ys),hold:mse(hx,hx.map(x=>x*x))}});
}
lab(D,'overfitting','Overfitting','Raise polynomial degree and compare training with holdout error.',[S('Noise amplitude',0,6,3),S('Maximum degree',1,5,5)],([noise,max])=>{
  const h=overfit(noise,max);
  return h.map((s,i)=>F('Degree '+s.degree+': training MSE '+round(s.train)+', holdout MSE '+round(s.hold)+'.',[round(s.train),round(s.hold)],['Train MSE','Holdout MSE'],[],'True curve is y = x²',[
    plot({title:'Fitted polynomial',x:[-2.3,3.3],y:[-8,18],ylabel:'y',lines:[curve(x=>x*x,-2.3,3.3,'muted'),curve(s.pred,-2.3,3.3,'active')],points:[...s.xs.map((x,j)=>({x,y:s.ys[j],state:'done'})),...s.hx.map(x=>({x,y:x*x,state:'bad',r:4}))],legend:[['training','done'],['holdout','bad'],['model','active'],['truth','muted']]}),
    table('Error by degree',['Degree','Train','Holdout'],h.slice(0,i+1).map((q,k)=>tr([q.degree,round(q.train),round(q.hold)],k===i?'active':'')))]));
});
