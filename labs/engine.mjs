export const labs=[];
export const setting=(label,min,max,value,step=1)=>({label,min,max,value,step});
export const F=(note,values,labels=[],active=[],metric='')=>({note,values:values.map(v=>Number(v)),labels,active,metric});
export function lab(category,id,title,description,controls,simulate,question,answer,application){
  labs.push({category,id,title,description,controls,simulate,question,answer,application});
}
export const range=n=>Array.from({length:n},(_,i)=>i);
export const round=x=>Math.round(x*100)/100;
export const series=(n,fn)=>range(n).map(fn);
export const numbers=(n,seed)=>series(n,i=>1+((i*37+seed*17+i*i*3)%89));
export const frame=(a,note,active=[],metric='')=>F(note,[...a],a.map((_,i)=>'Index '+i),active,metric);
export const count=(label='Elements',max=12,value=8)=>setting(label,3,max,value);
