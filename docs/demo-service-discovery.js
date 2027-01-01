/* R35: isolated demo-only TCP discovery. No network sockets, HTTP requests,
   external links or router commands. All results are deterministic fixtures. */
(function(root){
 'use strict';
 const RASPBERRY={name:'Raspberry Pi',ip:'192.168.50.107',mac:'02:00:00:00:51:07'};
 const devices=[
  {name:'Desktop',ip:'192.168.50.101',mac:'02:00:00:00:51:01',ports:[[135,'RPC'],[445,'SMB'],[3389,'Remote Desktop']]},
  {name:'Smart TV',ip:'192.168.50.102',mac:'02:00:00:00:51:02',ports:[[8008,'Web service','http'],[8443,'Secure web service','https']]},
  {name:'NAS',ip:'192.168.50.103',mac:'02:00:00:00:51:03',ports:[[22,'SSH'],[139,'NetBIOS'],[445,'SMB'],[2049,'NFS'],[5000,'NAS Web UI','http'],[5001,'NAS Web UI','https']]},
  {name:'Phone',ip:'192.168.50.104',mac:'02:00:00:00:51:04',ports:[]},
  {name:'Laptop',ip:'192.168.50.105',mac:'02:00:00:00:51:05',ports:[[22,'SSH']]},
  {name:'Legacy',ip:'192.168.50.106',mac:'02:00:00:00:51:06',ports:[[80,'Web UI','http']]},
  {...RASPBERRY,ports:[[22,'SSH'],[1883,'MQTT'],[5900,'VNC'],[8080,'Web UI','http'],[18888,'Custom TCP service']]}
 ];
 const byKey=Object.fromEntries(devices.map(d=>[d.mac,d]));
 const QUICK=[21,22,23,25,53,80,110,135,139,143,443,445,554,631,993,995,1883,2049,3000,3389,5000,5001,5900,8000,8008,8080,8123,8443,8883,9000,9090];
 const MODES={quick:'Quick Scan',custom:'Custom Scan',full:'Full Scan'};
 const STORAGE='ft-demo-service-discovery-v1';
 function withRaspberry(rows,kind){
  if(!Array.isArray(rows))return [];
  if(kind!=='arplist'&&kind!=='dhcpd_lease')return rows.slice();
  const mi=kind==='arplist'?1:2;
  const r=rows.filter(row=>String(row[mi]).toLowerCase()!==RASPBERRY.mac);
  return [...r,kind==='arplist'?[RASPBERRY.ip,RASPBERRY.mac,'br0',RASPBERRY.name]:[RASPBERRY.name,RASPBERRY.ip,RASPBERRY.mac,'0 days, 12:45:00']];
 }
 function parsePorts(raw){
  if(typeof raw!=='string'||raw.length>200||!raw.trim())throw Error('Enter TCP ports, e.g. 22,8080,8100-8120.');
  const ranges=raw.split(',').map(p=>{const m=p.trim().match(/^(\d{1,5})(?:\s*-\s*(\d{1,5}))?$/);if(!m)throw Error('Use numbers and ranges separated by commas.');const a=Number(m[1]),b=Number(m[2]||m[1]);if(a<1||b>65535||b<a)throw Error('Ports must be between 1 and 65535; ranges must be ascending.');return [a,b]}).sort((a,b)=>a[0]-b[0]);
  const merged=[];for(const [a,b] of ranges){const last=merged[merged.length-1];if(last&&a<=last[1]+1)last[1]=Math.max(last[1],b);else merged.push([a,b]);}return merged;
 }
 function makePlan(mode,raw){
  if(mode==='quick')return QUICK.map(p=>[p,p]);if(mode==='full')return [[1,65535]];if(mode==='custom')return parsePorts(raw);throw Error('Select a scan mode.');
 }
 const count=r=>r.reduce((n,[a,b])=>n+b-a+1,0);
 const collect=(dev,r)=>dev.ports.filter(([p])=>r.some(([a,b])=>a<=p&&p<=b)).slice().sort((a,b)=>a[0]-b[0]);
 const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const radar='<span class="ftsd-radar" aria-hidden="true"></span>';
 const api={withRaspberry,parsePorts,makePlan,count,collect,devices};
 if(typeof module==='object'&&module.exports){module.exports=api;return;}
 const document=root.document;
 let records={};try{const saved=JSON.parse(root.localStorage.getItem(STORAGE)||'{}');for(const d of devices){const x=saved[d.mac];if(!x||!Object.hasOwn(MODES,x.mode)||!Number.isFinite(x.time))continue;try{records[d.mac]={time:x.time,mode:x.mode,ranges:makePlan(x.mode,x.raw),raw:x.mode==='custom'?x.raw:''}}catch(e){}}}catch(e){}
 let selected=null,job=null,panel=null,opener=null;
 const id=x=>document.getElementById(x);
 const getResult=d=>records[d.mac];
 function save(){try{const storage={};for(const [k,v] of Object.entries(records))storage[k]={mode:v.mode,time:v.time,raw:v.raw};root.localStorage.setItem(STORAGE,JSON.stringify(storage));}catch(e){}}
 function chip(d,entry){const [p,label,proto]=entry;const title=escape(label+' · TCP '+p+(proto?' · Show simulated web address':''));return proto?`<button type="button" class="ftsd-chip ftsd-web" data-ftsd-web="${d.mac}" data-ftsd-port="${p}" title="${title}">${escape(label)} :${p} <span aria-hidden="true">↗</span></button>`:`<span class="ftsd-chip" title="${title}">${escape(label)} :${p}</span>`;}
 function inline(d){const r=getResult(d);let s=`<button type="button" class="ftsd-launch" data-ftsd-device="${d.mac}" title="Discover TCP services on ${escape(d.name)}" aria-label="Discover services on ${escape(d.name)}">${radar}<span>${job?.dev===d?'Scanning…':r?'Services':'Discover'}</span></button>`;if(r){const found=collect(d,r.ranges);s+=`<span class="ftsd-inline-result">${found.length?found.slice(0,3).map(e=>chip(d,e)).join(''):'<span class="ftsd-muted">No open ports</span>'}${found.length>3?`<button type="button" class="ftsd-more" data-ftsd-device="${d.mac}">+${found.length-3} more</button>`:''}</span>`;}return s;}
 function match(e){const d=byKey[String(e.mac).toLowerCase()];return d&&d.ip===e.ip?d:null;}
 function cell(e){const d=match(e);return d&&!e.wan&&(e.lan||e.freq)?`<span class="ftsd-cell" data-ftsd-cell="${d.mac}">${inline(d)}</span>`:'';}
 function ipCell(e){const c=cell(e);return c?`<span class="ftsd-ip-value">${escape(e.ip)}</span>${c}`:e.ip;}
 function topologyCell(e){const d=match(e);if(!d||e.kind==='wan')return null;const span=document.createElement('span');span.className='ftsd-cell ftsd-topology-cell';span.dataset.ftsdCell=d.mac;span.innerHTML=inline(d);return span;}
 function refreshCells(){for(const el of document.querySelectorAll('[data-ftsd-cell]')){const d=byKey[el.dataset.ftsdCell];if(d)el.innerHTML=inline(d);}}
 function makePanel(){
  if(panel)return panel;const mount=id('ftsd-mount');if(!mount)return null;
  panel=document.createElement('section');panel.id='ftsd-panel';panel.hidden=true;panel.setAttribute('aria-labelledby','ftsd-heading');
  panel.innerHTML=`<div class="section-title ftsd-head"><span id="ftsd-heading">${radar} Service Discovery</span><button type="button" id="ftsd-close" class="ftsd-action" aria-label="Close service discovery">×</button></div>
  <div class="section ftsd-body">
   <div class="ftsd-target"><div><strong id="ftsd-name"></strong><span id="ftsd-ip" class="ftsd-address"></span></div><span class="ftsd-demo">SIMULATED SCAN</span></div>
   <div class="ftsd-config"><label for="ftsd-mode">Scan mode</label><select id="ftsd-mode"><option value="quick">Quick Scan · ${QUICK.length} common TCP ports</option><option value="custom">Custom Scan · select ports</option><option value="full">Full Scan · TCP 1–65535</option></select><button type="button" class="ftsd-action ftsd-primary" id="ftsd-start">Start Scan</button><button type="button" class="ftsd-action" id="ftsd-stop" hidden>Stop</button></div>
   <div class="ftsd-custom" id="ftsd-custom-row" hidden><label for="ftsd-custom">TCP ports</label><input id="ftsd-custom" maxlength="200" placeholder="22,8080,18880-18900" autocomplete="off" spellcheck="false"><small>Use commas and ranges (1–65535).</small></div>
   <div id="ftsd-warning" hidden class="ftsd-muted">Full Scan covers all TCP ports in accelerated demo time.</div>
   <div id="ftsd-progress-area" hidden><progress id="ftsd-progress" max="100" value="0"></progress><span id="ftsd-progress-text"></span></div>
   <p id="ftsd-status" role="status" aria-live="polite" class="ftsd-status">Ready to scan this device.</p>
   <div id="ftsd-results" hidden></div>
   <p class="ftsd-help">Results are fictional. No packets are sent and no firewall rules are changed. Only TCP ports in the selected scan are reported.</p>
  </div>`;mount.appendChild(panel);
  id('ftsd-mode').addEventListener('change',setModeUi);id('ftsd-start').addEventListener('click',start);id('ftsd-stop').addEventListener('click',stop);id('ftsd-close').addEventListener('click',close);
  id('ftsd-custom').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();start()}});
  return panel;
 }
 function setModeUi(){const m=id('ftsd-mode').value;id('ftsd-custom-row').hidden=m!=='custom';id('ftsd-warning').hidden=m!=='full';}
 function status(msg,error=false){const e=id('ftsd-status');e.textContent=msg;e.classList.toggle('ftsd-error',error);}
 function displayResults(d){
  const el=id('ftsd-results'),r=getResult(d);el.replaceChildren();el.hidden=!r;if(!r)return;
  const found=collect(d,r.ranges);const h=document.createElement('div');h.className='ftsd-summary';h.textContent=`${found.length} open TCP port${found.length===1?'':'s'} · ${count(r.ranges).toLocaleString()} checked · ${MODES[r.mode]} · ${new Date(r.time).toLocaleString()}`;el.append(h);
  if(!found.length){const p=document.createElement('p');p.textContent='No open TCP ports found in this simulated scan.';el.append(p);return;}
  const t=document.createElement('table');t.className='ftsd-table';t.innerHTML='<thead><tr><th>Port</th><th>Service (simulated)</th><th>Status</th><th>Access</th></tr></thead><tbody>'+found.map(([p,label,proto])=>`<tr><td>${p}/TCP</td><td>${escape(label)}</td><td><span class="ftsd-open">● Open</span></td><td>${proto?`<button type="button" class="ftsd-action ftsd-link" data-ftsd-web="${d.mac}" data-ftsd-port="${p}">Open web UI ↗</button>`:'—'}</td></tr>`).join('')+'</tbody>';el.append(t);
 }
 function open(d,button){
  if(!makePanel())return;
  if(job&&job.dev!==d){root.demoNotice?.('Stop the current scan before selecting another device.');return;}
  const same=selected===d;selected=d;opener=button;panel.hidden=false;id('ftsd-name').textContent=d.name;id('ftsd-ip').textContent=d.ip;
  if(!job){if(!same){const r=getResult(d);id('ftsd-mode').value=r?.mode||'quick';id('ftsd-custom').value=r?.raw||'';}setModeUi();id('ftsd-progress-area').hidden=true;status(getResult(d)?'Last completed scan shown below.':'Ready to scan this device.');displayResults(d);}
  panel.scrollIntoView({block:'nearest',behavior:'smooth'});id(job?'ftsd-stop':'ftsd-start').focus({preventScroll:true});
 }
 function controls(busy){id('ftsd-start').disabled=busy;id('ftsd-mode').disabled=busy;id('ftsd-custom').disabled=busy;id('ftsd-stop').hidden=!busy;}
 function start(){
  if(!selected||job)return;let ranges;const mode=id('ftsd-mode').value,raw=id('ftsd-custom').value;
  try{ranges=makePlan(mode,raw)}catch(e){status(e.message,true);id('ftsd-custom').focus();return;}
  const dev=selected,total=count(ranges),duration=mode==='full'?8500:mode==='quick'?1500:Math.min(5000,1500+total*3);
  job={dev,mode,raw,ranges,total,started:Date.now(),duration,timer:null};controls(true);id('ftsd-progress-area').hidden=false;id('ftsd-progress').value=0;id('ftsd-progress-text').textContent=`0 / ${total.toLocaleString()} TCP ports`;status(`Scanning ${dev.ip} (simulation)…`);refreshCells();
  function tick(){const j=job;if(!j||j.dev!==dev)return;const progress=Math.min(1,(Date.now()-j.started)/j.duration);id('ftsd-progress').value=progress*100;id('ftsd-progress-text').textContent=`${Math.floor(progress*j.total).toLocaleString()} / ${j.total.toLocaleString()} TCP ports`;if(progress<1){j.timer=root.setTimeout(tick,100);return;}records[dev.mac]={mode:j.mode,raw:j.raw,time:Date.now(),ranges:j.ranges};job=null;save();controls(false);displayResults(dev);status('Scan completed.');refreshCells();}
  job.timer=root.setTimeout(tick,100);
 }
 function stop(){if(!job)return;root.clearTimeout(job.timer);job=null;controls(false);id('ftsd-progress-area').hidden=true;status('Scan cancelled. Previous completed result kept, if available.');refreshCells();}
 function close(){if(!panel)return;if(job)stop();panel.hidden=true;const el=opener?.isConnected?opener:document.querySelector(`[data-ftsd-device="${selected?.mac}"]`);el?.focus();}
 function showWeb(d,port){const r=getResult(d),entry=r&&collect(d,r.ranges).find(x=>x[0]===port&&x[2]);if(!entry)return;let dialog=id('ftsd-web-dialog');if(!dialog){dialog=document.createElement('dialog');dialog.id='ftsd-web-dialog';dialog.setAttribute('aria-labelledby','ftsd-web-heading');dialog.innerHTML='<h3 id="ftsd-web-heading">Web service</h3><p id="ftsd-web-label"></p><label for="ftsd-web-address">Simulated address</label><input id="ftsd-web-address" readonly><p class="ftsd-help">This demo never opens an actual LAN address. On the firmware, a verified web service could open in a new tab.</p><div class="ftsd-web-controls"><button type="button" class="ftsd-action" id="ftsd-copy">Copy address</button><button type="button" class="ftsd-action" id="ftsd-web-close">Close</button></div><p role="status" id="ftsd-copy-status"></p>';document.body.append(dialog);if(root.getComputedStyle){const st=root.getComputedStyle(id('content')||document.body),body=root.getComputedStyle(document.body),bg=st.backgroundColor;dialog.style.setProperty('--ftsd-dialog-bg',bg&&bg!=='rgba(0, 0, 0, 0)'&&bg!=='transparent'?bg:body.backgroundColor||'#eee');dialog.style.setProperty('--ftsd-dialog-fg',st.color||body.color||'#222');}id('ftsd-web-close').onclick=()=>dialog.close();id('ftsd-copy').onclick=async()=>{const f=id('ftsd-web-address');try{await root.navigator.clipboard.writeText(f.value);id('ftsd-copy-status').textContent='Address copied.'}catch(e){f.focus();f.select();id('ftsd-copy-status').textContent='Address selected. Press Ctrl+C to copy.'}};}
  id('ftsd-web-label').textContent=d.name+' · '+entry[1];id('ftsd-web-address').value=entry[2]+'://'+d.ip+':'+port+'/';id('ftsd-copy-status').textContent='';if(!dialog.open)dialog.showModal();
 }
 document.addEventListener('click',e=>{const b=e.target.closest?.('[data-ftsd-device],[data-ftsd-web]');if(!b)return;const d=byKey[b.dataset.ftsdDevice||b.dataset.ftsdWeb];if(!d)return;e.preventDefault();e.stopPropagation();if(b.dataset.ftsdWeb)showWeb(d,Number(b.dataset.ftsdPort));else open(d,b);},true);
 root.FTServiceDiscovery=Object.freeze({...api,cell,ipCell,topologyCell});
})(typeof window==='undefined'?null:window);
