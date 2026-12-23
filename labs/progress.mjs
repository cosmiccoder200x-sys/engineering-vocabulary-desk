// Pure progress rules (XP, streaks, completion) so they can be unit tested.
export const dayKey=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
export const emptyProgress=()=>({passed:{},solved:{},days:{},xp:0});

// Carries over data saved by the earlier version: 10 XP per stored answer.
export function migrate(oldPassed={},oldActivity={}){
  const p=emptyProgress();
  Object.assign(p.passed,oldPassed);
  for(const a of Object.values(oldActivity)){if(a?.date)p.days[a.date]=true;p.xp+=10}
  return p;
}
// XP is awarded once per question per lab; changing sliders cannot farm it.
export function record(p,labId,question,firstTry,now=new Date()){
  const key=labId+':'+question;
  p.passed[labId]=true;p.days[dayKey(now)]=true;
  if(p.solved[key])return 0;
  const gained=firstTry?10:5;p.solved[key]=gained;p.xp+=gained;return gained;
}
export function streak(days,now=new Date()){
  const d=new Date(now.getFullYear(),now.getMonth(),now.getDate(),12);let n=0;
  if(!days[dayKey(d)])d.setDate(d.getDate()-1);
  while(days[dayKey(d)]){n++;d.setDate(d.getDate()-1)}
  return n;
}
