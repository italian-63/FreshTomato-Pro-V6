/* Responsive topology wiring — demo-only. The original wide map is untouched. */
(function(){
 if(window.FT_DEMO_PAGE!=='status-overview.html')return;
 const NS='http://www.w3.org/2000/svg',id=x=>document.getElementById(x);
 const style=document.createElement('style');
 style.textContent=`
 #ft-control-center.demo-compact-map .ft-cc-diagram{box-sizing:border-box!important;padding:18px 34px!important;gap:30px!important}
 #ft-control-center.demo-compact-map #ports.ft-cc-ports-integrated{margin-top:42px!important}
 #ft-control-center.demo-compact-map #ft-pro-map-wiring,#ft-control-center.demo-compact-map #ft-speed-wires,#ft-control-center.demo-compact-map #ft-lan-port-wiring,#ft-control-center.demo-compact-map #ft-cc-lan-port-link{display:none!important}
 #ft-control-center #demo-compact-wires{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;pointer-events:none!important;overflow:hidden!important;z-index:2;display:none}
 #ft-control-center.demo-compact-map #demo-compact-wires{display:block!important}
 @media(max-width:520px){#ft-control-center.demo-compact-map .ft-cc-diagram{padding-left:24px!important;padding-right:24px!important}}
 `;
 document.head.appendChild(style);
 let svg=null,last='',queued=false,observed=null;
 const round=n=>Math.round(n*10)/10;
 function route(start,end,blocks,W,H,used){
  const pad=4,edge=3;
  const ob=blocks.map(r=>({l:r.l-pad,r:r.r+pad,t:r.t-pad,b:r.b+pad}));
  const between=(v,a,b)=>v>a+.1&&v<b-.1;
  function clear(a,b){
   return !ob.some(r=>a.x===b.x?between(a.x,r.l,r.r)&&Math.max(a.y,b.y)>r.t+.1&&Math.min(a.y,b.y)<r.b-.1:between(a.y,r.t,r.b)&&Math.max(a.x,b.x)>r.l+.1&&Math.min(a.x,b.x)<r.r-.1);
  }
  // Start and destination rectangles are included in the obstacle set. Only
  // the short leads from an edge to its exterior anchor may enter them.
  function leads(r){
   const others=blocks.filter(b=>b!==r);
   let x=round((r.l+r.r)/2),y=round((r.t+r.b)/2);
   const options=[[{x:r.l,y},{x:round(r.l-pad-1),y}],[{x:r.r,y},{x:round(r.r+pad+1),y}],[{x,y:r.t},{x,y:round(r.t-pad-1)}],[{x,y:r.b},{x,y:round(r.b+pad+1)}]];
   return options.filter(([a,b])=>b.x>=edge&&b.x<=W-edge&&b.y>=edge&&b.y<=H-edge&&!others.some(r=>a.x===b.x?between(a.x,r.l-1,r.r+1)&&Math.max(a.y,b.y)>r.t&&Math.min(a.y,b.y)<r.b:between(a.y,r.t-1,r.b+1)&&Math.max(a.x,b.x)>r.l&&Math.min(a.x,b.x)<r.r));
  }
  const starts=leads(start),ends=leads(end);
  if(!starts.length||!ends.length)return [];
  const xs=new Set([edge,round(W-edge)]),ys=new Set([edge,round(H-edge)]);
  for(const r of ob){for(const x of [r.l-1,r.r+1])if(x>=edge&&x<=W-edge)xs.add(round(x));for(const y of [r.t-1,r.b+1])if(y>=edge&&y<=H-edge)ys.add(round(y));}
  for(const [,p] of starts.concat(ends)){xs.add(p.x);ys.add(p.y)}
  const X=[...xs].sort((a,b)=>a-b),Y=[...ys].sort((a,b)=>a-b),nx=X.length,ny=Y.length;
  const ix=new Map(X.map((v,i)=>[v,i])),iy=new Map(Y.map((v,i)=>[v,i]));
  const key=p=>iy.get(p.y)*nx+ix.get(p.x),pos=k=>({x:X[k%nx],y:Y[Math.floor(k/nx)]});
  const valid=new Uint8Array(nx*ny);
  for(let k=0;k<valid.length;k++){const a=pos(k);valid[k]=!ob.some(r=>between(a.x,r.l,r.r)&&between(a.y,r.t,r.b))}
  const dests=new Map(ends.map(a=>[key(a[1]),a[0]]));
  const dist=new Float64Array(nx*ny*3);dist.fill(Infinity);
  const prev=new Int32Array(dist.length);prev.fill(-1);
  const first=new Map(),heap=[];
  function push(v,c){let i=heap.length;heap.push([v,c]);while(i){const p=(i-1)>>1;if(heap[p][1]<=c)break;heap[i]=heap[p];i=p}heap[i]=[v,c]}
  function pop(){const a=heap[0],z=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let j=i*2+1;if(j+1<heap.length&&heap[j+1][1]<heap[j][1])j++;if(heap[j][1]>=z[1])break;heap[i]=heap[j];i=j}heap[i]=z}return a}
  for(const a of starts){const k=key(a[1]);if(valid[k]){dist[k*3]=0;first.set(k*3,a[0]);push(k*3,0)}}
  let found=-1;
  while(heap.length){
   const [state,c]=pop();if(c!==dist[state])continue;
   const k=Math.floor(state/3),dir=state%3,a=pos(k);
   if(dests.has(k)){found=state;break}
   const x=k%nx,y=Math.floor(k/nx);
   for(const [j,d] of [[x>0?k-1:-1,1],[x+1<nx?k+1:-1,1],[y>0?k-nx:-1,2],[y+1<ny?k+nx:-1,2]]){
    if(j<0||!valid[j])continue;
    const b=pos(j);if(!clear(a,b))continue;
    const len=Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
    // Discourage exactly shared segments, without ever cutting across a card.
    const reuse=used.some(s=>d===1&&s.a.y===s.b.y&&s.a.y===a.y&&Math.min(a.x,b.x)<Math.max(s.a.x,s.b.x)&&Math.max(a.x,b.x)>Math.min(s.a.x,s.b.x)||d===2&&s.a.x===s.b.x&&s.a.x===a.x&&Math.min(a.y,b.y)<Math.max(s.a.y,s.b.y)&&Math.max(a.y,b.y)>Math.min(s.a.y,s.b.y));
    const cost=c+len+(dir&&dir!==d?12:0)+(reuse?len*.7:0),next=j*3+d;
    if(cost<dist[next]){dist[next]=cost;prev[next]=state;push(next,cost)}
   }
  }
  if(found<0)return [];
  const path=[dests.get(Math.floor(found/3))];
  for(let i=found;i>=0;i=prev[i]){path.push(pos(Math.floor(i/3)));if(prev[i]===-1){path.push(first.get(i));break}}
  path.reverse();
  const simple=[];for(const p of path){if(!p)continue;const a=simple[simple.length-2],b=simple[simple.length-1];if(a&&b&&((a.x===b.x&&b.x===p.x)||(a.y===b.y&&b.y===p.y)))simple.pop();simple.push(p)}
  for(let i=1;i<simple.length;i++)used.push({a:simple[i-1],b:simple[i]});
  return simple;
 }
 function draw(){
  queued=false;const map=id('ft-control-center');if(!map)return;
  const m=map.getBoundingClientRect(),compact=m.width>0&&(m.width<1040||window.innerWidth<1050);
  map.classList.toggle('demo-compact-map',compact);
  if(!compact){last='';return}
  if(!svg||svg.parentElement!==map){svg=document.createElementNS(NS,'svg');svg.id='demo-compact-wires';svg.setAttribute('aria-hidden','true');map.appendChild(svg);last=''}
  const W=map.clientWidth,H=map.clientHeight;if(!W||!H)return;
  const ox=m.left+map.clientLeft,oy=m.top+map.clientTop;
  const boxes=new Map();
  function add(name,e){if(!e||e.hidden)return null;const r=e.getBoundingClientRect();if(r.width<2||r.height<2)return null;const b={l:round(r.left-ox),r:round(r.right-ox),t:round(r.top-oy),b:round(r.bottom-oy)};boxes.set(name,b);return b}
  const keys=['wan','wifi0','wifi1','lan','device-list'];
  for(const k of keys)add(k,id('ftcc-'+k));
  add('router',id('ftcc-router')?.querySelector('.ft-pro-router-glyph'));
  add('router-label',id('ftcc-router')?.querySelector('.ft-cc-label'));
  for(const k of ['system','logs','security','nas','web','tools','traffic','network','ddns','wifi-settings','vpn-settings'])add(k,id('ft-pro-control-'+k));
  add('vpn',id('ft-vpn-led-widget'));
  const ports=id('ports');
  add('ports-title',ports?.querySelector('.section-title'));
  add('ports-config',ports?.querySelector('.ft-cc-config-inline'));
  const portNames=ports?.querySelector('tr.ft-cc-port-names');
  const speeds=[];
  for(let i=0;i<5;i++){
   const cap=id('ethcap_'+i),speed=parseInt(cap?.textContent||'',10)||0;speeds.push(speed);
   const label=portNames?.cells[i]?.querySelector('b')||id('ethsvg_'+i);add('port'+i,label);
  }
  const signature=JSON.stringify([W,H,[...boxes],speeds,id('ftcc-wan')?.getAttribute('data-state')]);if(signature===last)return;last=signature;
  svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.replaceChildren();
  const blocks=[...boxes.values()],used=[];
  const edges=[['wan','router','#75d8a1'],['router','wifi0','#c7d7e5'],['router','wifi1','#c7d7e5'],['router','lan','#8bcaec'],['router','nas','#bb9bdc',1],['router','system','#9bb9db',1],['router','logs','#9bb9db',1],['router','security','#e59a7a',1],['router','tools','#dbba7a',1],['router','traffic','#d9bd6c',1],['router','network','#8cdbd7',1],['network','device-list','#8cdbd7',1],['network','ddns','#8cdbd7',1],['wan','web','#9bb9db',1],['lan','vpn','#8bcaec'],['vpn','vpn-settings','#9bb9db',1],['wifi1','wifi-settings','#9bb9db',1]];
  for(let i=0;i<5;i++)if(speeds[i]>0)edges.push([i===0?'wan':'lan','port'+i,speeds[i]===10?'#f5d451':speeds[i]===100?'#66e58e':'#68b8ff']);
  for(const [a,b,color,dashed] of edges){const start=boxes.get(a),end=boxes.get(b);if(!start||!end)continue;const points=route(start,end,blocks,W,H,used);if(points.length<2)continue;
   const path=document.createElementNS(NS,'path');path.setAttribute('d',points.map((p,i)=>(i?'L':'M')+p.x+' '+p.y).join(' '));path.setAttribute('fill','none');path.setAttribute('stroke',color);path.setAttribute('stroke-width','2');path.setAttribute('stroke-linejoin','round');path.setAttribute('stroke-linecap','round');if(dashed)path.setAttribute('stroke-dasharray','5 3');svg.appendChild(path);
  }
  if(observed!==map&&window.ResizeObserver){observed=map;new ResizeObserver(schedule).observe(map)}
 }
 function schedule(){if(!queued){queued=true;requestAnimationFrame(draw)}}
 window.addEventListener('resize',schedule);window.addEventListener('pageshow',schedule);document.addEventListener('click',()=>setTimeout(schedule,100));setInterval(schedule,1000);schedule();
})();
