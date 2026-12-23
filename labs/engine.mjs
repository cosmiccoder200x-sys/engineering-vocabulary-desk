export const labs=[];
export const setting=(label,min,max,value,step=1)=>({label,min,max,value,step});
// A setting whose maximum depends on the settings before it.
export const capped=(s,cap)=>({...s,cap});
export const toggle=(label,value,options=['No','Yes'])=>({label,min:0,max:1,value,step:1,options});
export const F=(note,values,labels=[],active=[],metric='',view=[])=>({note,values:values.map(v=>Number(v)),labels,active,metric,view});
export function lab(category,id,title,description,controls,simulate){
  labs.push({category,id,title,description,controls,simulate});
}
export const range=n=>Array.from({length:n},(_,i)=>i);
export const round=x=>Math.round(x*100)/100;
export const series=(n,fn)=>range(n).map(fn);
export const sum=a=>a.reduce((s,x)=>s+x,0);
export const numbers=(n,seed)=>series(n,i=>1+((i*37+seed*17+i*i*3)%89));
export const count=(label='Elements',max=12,value=8)=>setting(label,3,max,value);
// View parts. A frame's view is a list of these; views.mjs draws them.
export const cell=(v,sub='',state='',heat)=>({v:String(v),sub:String(sub),state,heat});
export const row=(title,cells,opts={})=>({type:'cells',title,cells,...opts});
export const bars=(title,items)=>({type:'bars',title,items});
export const node=(id,label,x,y,state='',sub='')=>({id:String(id),label:String(label),x,y,state,sub:String(sub)});
export const edge=(a,b,state='',label='',directed=false)=>({a:String(a),b:String(b),state,label:String(label),directed});
export const graph=(nodes,edges,height=240,title='')=>({type:'graph',nodes,edges,height,title});
export const table=(title,cols,rows)=>({type:'table',title,cols,rows});
export const tr=(cells,state='')=>({cells:cells.map(String),state});
export const plot=(o)=>({type:'plot',points:[],lines:[],...o});
export const seq=(actors,msgs)=>({type:'seq',actors,msgs});
export const msg=(from,to,text,state='')=>({from,to,text,state});
export const lanes=(title,list,ticks)=>({type:'lanes',title,lanes:list,ticks});
export const stats=(...pairs)=>({type:'stats',pairs:pairs.map(([k,v,state=''])=>({k,v:String(v),state}))});
