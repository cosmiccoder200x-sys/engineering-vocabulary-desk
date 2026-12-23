// Draws the view parts produced by the simulations. DOM only; no simulation logic here.
const NS='http://www.w3.org/2000/svg';
const h=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const s=(tag,attrs={},text)=>{const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(text!==undefined)e.textContent=text;return e};
const st=x=>x?' is-'+x:'';

function cells(p){
  const box=h('div','v-cells'+(p.kind?' v-'+p.kind:''));
  for(const c of p.cells){
    const e=h('div','v-cell'+st(c.state));
    if(c.heat!==undefined)e.style.setProperty('--heat',Math.round(Math.max(0,Math.min(1,c.heat))*75)+'%'),e.classList.add('heated');
    e.append(h('strong','',c.v),h('span','',c.sub));box.append(e);
  }
  if(!p.cells.length)box.append(h('div','v-empty','empty'));
  return box;
}
function bars(p){
  const box=h('div','v-bars'),max=Math.max(1,...p.items.map(i=>Math.abs(i.v)));
  for(const i of p.items){
    const col=h('div','v-bar'+st(i.state)),track=h('div','v-track'),fill=h('i');
    fill.style.height=Math.max(2,Math.abs(i.v)/max*100)+'%';track.append(fill);
    col.append(h('strong','',i.v),track,h('span','',i.label??''));box.append(col);
  }
  return box;
}
function table(p){
  const wrap=h('div','v-tablewrap'),t=h('table','v-table'),head=h('tr');
  for(const c of p.cols)head.append(h('th','',c));
  t.append(head);
  for(const r of p.rows){const tr=h('tr',st(r.state).trim());for(const c of r.cells)tr.append(h('td','',c));t.append(tr)}
  if(!p.rows.length){const tr=h('tr'),td=h('td','v-empty','no rows');td.colSpan=p.cols.length;tr.append(td);t.append(tr)}
  wrap.append(t);return wrap;
}
function graph(p,width){
  const W=Math.max(width,200),H=p.height,R=17,svg=s('svg',{viewBox:`0 0 ${W} ${H}`,width:W,height:H,class:'v-graph'});
  const widthOf=n=>Math.max(R*2,n.label.length*7.5+14);
  const pad=Math.max(28,...p.nodes.map(n=>Math.max(widthOf(n),String(n.sub).length*6)/2+4));
  const at=new Map(p.nodes.map(n=>[n.id,{x:pad+n.x*(W-2*pad),y:24+n.y*(H-56),half:widthOf(n)/2}]));
  for(const e of p.edges){
    const a=at.get(e.a),b=at.get(e.b);if(!a||!b)continue;
    const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;
    const reach=q=>Math.min(q.half/(Math.abs(ux)||1e-9),R/(Math.abs(uy)||1e-9));
    const x1=a.x+ux*reach(a),y1=a.y+uy*reach(a),x2=b.x-ux*reach(b),y2=b.y-uy*reach(b);
    svg.append(s('line',{x1,y1,x2,y2,class:'v-edge'+st(e.state)}));
    if(e.directed)svg.append(s('path',{d:`M${x2} ${y2}L${x2-ux*9-uy*5} ${y2-uy*9+ux*5}L${x2-ux*9+uy*5} ${y2-uy*9-ux*5}Z`,class:'v-arrow'+st(e.state)}));
    if(e.label)svg.append(s('text',{x:(x1+x2)/2+(-uy)*11,y:(y1+y2)/2+ux*11+4,class:'v-elabel'},e.label));
  }
  for(const n of p.nodes){
    const {x,y}=at.get(n.id),g=s('g',{class:'v-node'+st(n.state),'data-node':n.id});
    const w=widthOf(n);
    g.append(s('rect',{x:x-w/2,y:y-R,width:w,height:R*2,rx:n.label.length>3?8:R}),s('text',{x,y:y+4.5},n.label));
    if(n.sub)g.append(s('text',{x,y:y+R+14,class:'v-sub'},n.sub));
    svg.append(g);
  }
  return svg;
}
function plot(p,width,compact){
  const W=Math.max(width,200),H=compact?150:230,L=44,B=34,T=10,R=12,svg=s('svg',{viewBox:`0 0 ${W} ${H}`,width:W,height:H,class:'v-plot'});
  let [x0,x1]=p.x;const [y0,y1]=p.y;
  // Diagrams use equal units on both axes, so a ring is drawn as a circle.
  if(p.bare){const half=(y1-y0)*(W-L-R)/(H-T-B)/2,mid=(x0+x1)/2;x0=mid-half;x1=mid+half}
  const X=v=>L+(v-x0)/(x1-x0||1)*(W-L-R),Y=v=>T+(1-(v-y0)/(y1-y0||1))*(H-T-B);
  const fmt=v=>String(Math.round(v*100)/100);
  for(let i=0;i<=4;i++){
    const vy=y0+(y1-y0)*i/4,vx=x0+(x1-x0)*i/4;
    if(p.bare)continue;
    if(!p.hideY)svg.append(s('line',{x1:L,x2:W-R,y1:Y(vy),y2:Y(vy),class:'v-grid'}),s('text',{x:L-6,y:Y(vy)+4,class:'v-tick v-end'},fmt(vy)));
    svg.append(s('text',{x:X(vx),y:H-B+15,class:'v-tick'},fmt(vx)));
  }
  svg.append(s('text',{x:(L+W-R)/2,y:H-4,class:'v-tick'},p.bare?'slot 0 at top, clockwise':(p.xlabel||'x')+(p.hideY?'':'  (vertical: '+(p.ylabel||'y')+')')));
  const clip='clip-'+Math.round(W),cp=s('clipPath',{id:clip});cp.append(s('rect',{x:L-7,y:T-7,width:W-L-R+14,height:H-T-B+14}));svg.append(cp);
  const g=s('g',{'clip-path':`url(#${clip})`});
  const safe=v=>Math.max(-1e5,Math.min(1e5,v));
  for(const l of p.lines)g.append(s('polyline',{points:l.pts.map(([a,b])=>safe(X(a))+','+safe(Y(b))).join(' '),class:'v-line'+st(l.state)}));
  for(const q of p.points){
    const cx=safe(X(q.x)),cy=safe(Y(q.y));
    g.append(q.shape==='x'?s('path',{d:`M${cx-7} ${cy-7}l14 14m0-14l-14 14`,class:'v-cross'+st(q.state)}):s('circle',{cx,cy,r:q.r||5.5,class:'v-point'+st(q.state)}));
    if(q.text)g.append(s('text',{x:cx,y:cy-10,class:'v-tick'},q.text));
  }
  svg.append(g);
  if(p.legend){const box=h('div','v-legend');for(const [name,state] of p.legend)box.append(h('span',st(state).trim(),name));const f=document.createDocumentFragment();f.append(svg,box);return f}
  return svg;
}
function seq(p,width){
  const W=Math.max(width,200),n=p.actors.length,row=38,H=52+p.msgs.length*row,svg=s('svg',{viewBox:`0 0 ${W} ${H}`,width:W,height:H,class:'v-seq'});
  const col=(W)/n,X=i=>col*i+col/2;
  p.actors.forEach((a,i)=>{svg.append(s('line',{x1:X(i),x2:X(i),y1:32,y2:H,class:'v-life'}),s('rect',{x:X(i)-Math.min(col-6,120)/2,y:4,width:Math.min(col-6,120),height:28,rx:7,class:'v-actor'}),s('text',{x:X(i),y:23,class:'v-actorname'},a))});
  p.msgs.forEach((m,i)=>{
    const y=66+i*row,a=X(m.from),b=X(m.to),g=s('g',{class:'v-msg'+st(m.state)});
    if(m.from===m.to){g.append(s('circle',{cx:a,cy:y,r:5,class:'v-head'}),s('text',{x:Math.min(Math.max(a,W*.3),W*.7),y:y-10},m.text))}
    else{const d=b>a?1:-1;g.append(s('line',{x1:a,x2:b-d*2,y1:y,y2:y}),s('path',{d:`M${b} ${y}l${-d*9} -5v10Z`,class:'v-head'}),s('text',{x:Math.min(Math.max((a+b)/2,W*.25),W*.75),y:y-7},m.text))}
    svg.append(g);
  });
  return svg;
}
function lanes(p){
  const box=h('div','v-lanes'),grid=h('div','v-lanegrid');
  grid.style.gridTemplateColumns=`minmax(58px,max-content) repeat(${p.ticks},minmax(30px,1fr))`;
  for(const l of p.lanes){
    grid.append(h('span','v-lanename',l.name));
    for(let t=0;t<p.ticks;t++){const c=l.cells[t]||{};const e=h('span','v-slot'+st(c.state),c.text||'');grid.append(e)}
  }
  grid.append(h('span','v-lanename','time'));
  for(let t=0;t<p.ticks;t++)grid.append(h('span','v-time',String(t)));
  box.append(grid);return box;
}
function stats(p){
  const box=h('div','v-stats');
  for(const q of p.pairs){const e=h('div','v-stat'+st(q.state));e.append(h('strong','',q.v),h('span','',q.k));box.append(e)}
  return box;
}
const draw={cells,bars,table,graph,plot,seq,lanes,stats};

export function renderView(root,parts){
  const sx=root.scrollLeft,sy=root.scrollTop;
  const cs=getComputedStyle(root),width=Math.floor(root.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight))-1;
  const compact=parts.filter(p=>p.type==='plot').length>1;
  root.replaceChildren(...parts.map(p=>{
    const sec=h('div','v-part v-part-'+p.type);
    if(p.title)sec.append(h('h4','',p.title));
    sec.append(draw[p.type](p,width,compact));return sec;
  }));
  root.scrollLeft=sx;root.scrollTop=sy;
  // Keep the highlighted item visible inside the stage without ever scrolling the page.
  const hot=root.querySelector('.v-cell.is-active,.v-bar.is-active,.v-slot.is-active,.v-msg.is-active,.v-table tr.is-active');
  if(hot){const a=hot.getBoundingClientRect(),b=root.getBoundingClientRect();
    if(a.bottom>b.bottom)root.scrollTop+=a.bottom-b.bottom+8;else if(a.top<b.top)root.scrollTop-=b.top-a.top+8;
    if(a.right>b.right)root.scrollLeft+=a.right-b.right+8;else if(a.left<b.left)root.scrollLeft-=b.left-a.left+8;}
}
