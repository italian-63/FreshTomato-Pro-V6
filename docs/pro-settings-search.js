/* Italian63 R33: read-only local search of visible setting metadata. */
(function(root,factory){
 'use strict';const api=factory();
 if(typeof module==='object'&&module.exports){module.exports=api;return;}
 root.FTProSettingsSearch=api;
 if(root.document){api.mountHighlight(root);api.mountClassic(root);}
})(typeof window!=='undefined'?window:globalThis,function(){
 'use strict';
 const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\bwi[\s-]*fi\b/g,'wifi').replace(/\bqr[\s-]*codes?\b/g,'qr code').replace(/[^a-z0-9]+/g,' ').trim();
 const words=s=>norm(s).split(' ').filter(Boolean);
 const acronyms=new Set('udp tcp icmp igmp arp ip ipv4 ipv6 dns dnssec dhcp dhcpv6 ddns nat snat dnat lan wan wlan vpn mtu mss ssh ssid bssid ntp qos vlan usb ftp sftp http https tls ssl mac wps wds upnp pppoe pptp smb cifs jffs tftp aes cpu ram gui led'.split(' '));
 const synonyms={'mtu':['maximum transmission unit'],'ssh':['secure shell'],'ssid':['network name'],'nat loopback':['hairpin nat'],'ddns':['dynamic dns'],'dhcp reservation':['static dhcp','static lease'],'wifi':['wireless','wi fi'],'wireless':['wifi'],'tx power':['transmit power'],'jumbo frames':['jumbo frame'],'samba':['smb','file sharing']};
 const aliases={'basic-network':['wifi','wireless','wan','lan','internet connection','network settings'],'advanced-wireless':['wifi','wireless settings'],'advanced-wlanvifs':['virtual wifi'],'tools-qr':['wifi qr code','wifi qrcode','wireless qr code'],'basic-time':['ntp'],'admin-access':['admin access','administration access'],'advanced-adblock':['adblock','ad block','ad blocker'],'nas-samba':['samba','smb','file sharing'],'basic-static':['dhcp reservation','static lease','static dhcp'],'forward-basic':['port forwarding','port forward'],'forward-basic-ipv6':['ipv6 port forwarding'],'vpn-wireguard':['wireguard'],'vpn-client':['openvpn client'],'vpn-server':['openvpn server'],'advanced-ctnf':['conntrack','connection tracking','netfilter']};
 const keyOf=s=>String(s||'').split(/[?#]/)[0].split('/').pop().replace(/\.(asp|html)$/i,'');
 const exactWord=(w,t)=>w===t||(/^(?:lan|wan|wlan|vlan)$/.test(t)&&new RegExp('^'+t+'[0-9]+$').test(w));
 function match(text,t){return words(text).some(w=>acronyms.has(t)?exactWord(w,t):w===t||(t.length>=2&&w.startsWith(t)));}
 function every(text,ts){return ts.every(t=>match(text,t));}
 function extra(label){const t=' '+norm(label)+' ';return Object.entries(synonyms).filter(([k])=>t.includes(' '+k+' ')).flatMap(([,a])=>a).join(' ');}
 function rank(label,q,tokens){
  const n=norm(label);
  if(n===q)return 500;
  if(n.startsWith(q+' '))return 400;
  if((' '+n+' ').includes(' '+q+' '))return 360;
  if(every(n,tokens))return tokens.every(t=>words(n).some(w=>exactWord(w,t)))?320:275;
  if(every(extra(label),tokens))return 230;
  return 0;
 }
 function search(query,pages,index,limit=40,available=()=>true){
  const q=norm(query),ts=words(q);if(!ts.length)return [];
  const out=[],seenPages=new Set(),order=new Map(pages.map((p,i)=>[p.key,i])),pageExactExists=pages.some(p=>norm(p.label)===q||(aliases[p.key]||[]).some(a=>norm(a)===q));
  for(const p of pages){
   if(seenPages.has(p.key))continue;seenPages.add(p.key);
   const pa=(aliases[p.key]||[]).map(norm),pl=norm(p.label),group=norm(p.group),pageExact=pl===q||pa.includes(q),
     pageScore=Math.max(rank(p.label,q,ts),pageExact?550:0,...pa.map(a=>rank(a,q,ts)?rank(a,q,ts)-55:0),group===q?215:0);
   const fields=[],seen=new Set();
   const readOnly=/^(?:status-|bwm-|ipt-)/.test(p.key)||['qos-graphs','qos-detailed','qos-ctrate','vpn-pptp-online'].includes(p.key);
   for(const [label,field='',flag=0,section='',template=''] of readOnly?[]:index[p.key]||[]){
    const kind=flag===1?'section':'field',n=norm(label);if(!n||kind==='section'&&n===pl||!available(p,{label,field,kind,section,template}))continue;
    const context=[p.label,...pa,section].join(' ');
    let score=rank(label,q,ts);
    if(!score&&!pageExactExists){
     // Context qualifies a real option, but never matches an unrelated option by itself.
     const relevant=ts.some(t=>match(label+' '+extra(label),t));
     if(relevant&&every(label+' '+extra(label)+' '+context,ts)){
      // Exact protocol tokens must occur in label or actual section, not in unrelated menu text.
      if(ts.every(t=>!acronyms.has(t)||match(label+' '+section,t)||match(p.label,t)))score=180;
     }
    }
    if(!score)continue;
    const id=[n,field,norm(section),kind].join('|');if(seen.has(id))continue;seen.add(id);
    fields.push({...p,label,field,section,template,kind,score:score+(kind==='field'?8:0)});
   }
   fields.sort((a,b)=>b.score-a.score||a.label.localeCompare(b.label)||a.section.localeCompare(b.section));
   // An exact page query returns the page, not every generic control on it.
   let page=pageScore?{...p,kind:'page',label:p.label,field:'',section:'',score:pageScore}:null;
   if(pageExact){out.push({...page,pageLabel:p.label,alternatives:[]});continue;}
   if(!page&&!fields.length)continue;
   const best=fields[0];
   const primary=best&&(!page||best.score>page.score)?best:page;
   // For general menu searches collapse to one page; retain concrete field matches for specific queries.
   const alternatives=primary.kind==='page'&&pageScore>=360?[]:fields.filter(r=>r!==primary);
   // Exact same title with no usable distinction is one destination.
   const unique=[],keys=new Set([norm(primary.label)+'|'+norm(primary.section)+'|'+primary.field]);
   for(const r of alternatives){const k=norm(r.label)+'|'+norm(r.section)+'|'+r.field;if(!keys.has(k)){keys.add(k);unique.push(r);}}
   out.push({...primary,pageLabel:p.label,alternatives:unique.slice(0,12)});
  }
  out.sort((a,b)=>b.score-a.score||(order.get(a.key)-order.get(b.key))||a.label.localeCompare(b.label));
  return out.slice(0,limit);
 }
 function destination(r){
  const path=r.href;
  if(!/^[a-zA-Z0-9_-]+\.(?:html|asp)$/.test(path))return '#';
  if(r.kind==='page')return path;
  const p=new URLSearchParams({ft_find:r.label});if(r.field)p.set('ft_field',r.field);if(r.section)p.set('ft_section',r.section);if(r.template)p.set('ft_template',r.template);
  return path+'?'+p.toString();
 }
 function inventory(win,links){
  const seen=new Set(),out=[];
  const names={'vpn-client':'OpenVPN Client','vpn-server':'OpenVPN Server','forward-basic':'Port Forwarding','forward-basic-ipv6':'IPv6 Port Forwarding','admin-access':'Admin Access'};
  const plain=s=>String(s||'').replace(/&amp;/g,'&').replace(/&nbsp;/g,' ');
  for(const l of links){
   if(!l.path||l.external)continue;
   const path=l.path==='/'?'status-overview.html':l.path.replace(/^\//,'');
   const key=keyOf(path);
   if(!/^[a-zA-Z0-9_-]+\.html$/.test(path)||seen.has(key))continue;
   seen.add(key);out.push({key,href:path,label:names[key]||plain(l.name||l.label||key),group:plain(l.group||'Settings')});
  }
  return out;
 }
 // Evaluate only the known visibility conditions from the native network page.
 // No form values are indexed; only the few non-sensitive mode/feature flags are read.
 function configAvailable(p,r,n={},wanHidden={}){
  if(p.key!=='basic-network'||r.kind!=='field')return true;
  const count=Math.max(1,Math.min(4,Number(n.mwan_num)||1)),units=Array.from({length:count},(_,i)=>i?String(i+1):'');
  const get=(u,k)=>String(n['wan'+u+'_'+k]??'');
  const protos=units.map(u=>get(u,'proto'));
  const allDisabled=protos.every(x=>x==='disabled');
  if(r.field==='f_automatic_ip')return allDisabled;
  if(['lan_gateway','f_dns_1','f_dns_2'].includes(r.field))return allDisabled&&String(n.lan_dhcp)!=='1';
  if(r.template){
   const t=r.template;
   return units.some((u)=>{
    const proto=get(u,'proto'),hidden=wanHidden[proto]||[];
    if(hidden.includes(t))return false;
    if(t.endsWith('_ppp_passwd')&&hidden.includes('wan{wan}_ppp_username'))return false;
    if(['wan{wan}_gateway','wan{wan}_ipaddr','wan{wan}_netmask'].includes(t)&&['pptp','l2tp'].includes(proto)&&get(u,'pptp_dhcp')==='1')return false;
    if(['wan{wan}_ppp_idletime','wan{wan}_ppp_demand_dnsip','wan{wan}_ppp_redialperiod'].includes(t)){
     if(hidden.includes('wan{wan}_ppp_demand'))return false;
     const demand=get(u,'ppp_demand')==='1';if(t.endsWith('_ppp_redialperiod')?demand:!demand)return false;
    }
    if(t.endsWith('_modem_band')&&(get(u,'modem_speed')!=='03'||get(u,'modem_type')==='qmi_wwan'||hidden.includes('wan{wan}_modem_speed')))return false;
    if((t.endsWith('_ckmtd')||t.endsWith('_ck_pause'))&&String(n.mwan_cktime)==='0')return false;
    if(t.endsWith('_ckmtd')&&get(u,'ck_pause')==='1')return false;
    return true;
   });
  }
  return true;
 }
 function visible(win,e){return !!(e&&e.getClientRects().length&&win.getComputedStyle(e).visibility!=='hidden');}
 function fieldIds(r,n={}){
  const count=Math.max(1,Math.min(4,Number(n.mwan_num)||1));
  if(r.field)return [r.field];
  if(r.template&&/^(?:f_)?wan\{wan\}_\w+$/.test(r.template))return Array.from({length:count},(_,i)=>r.template.replace('{wan}',i?String(i+1):''));
  return [];
 }
 function findRows(win,r){
  const d=win.document,content=d.getElementById('content');if(!content)return [];
  const out=[];
  for(const field of fieldIds(r,win.nvram||{}))for(const e of [d.getElementById('_'+field),d.getElementById(field),...d.getElementsByName(field)]){
   if(e&&content.contains(e)&&e.type!=='hidden'&&visible(win,e))out.push(e.closest('tr')||e.closest('label')||e);
  }
  if(out.length)return [...new Set(out)];
  const hits=Array.from(content.querySelectorAll('td.title,label,.section-title')).filter(e=>visible(win,e)&&norm(e.textContent)===norm(r.label));
  function inSection(e){const panel=e.closest('.section'),title=panel?.previousElementSibling;if(!title)return false;const n=norm(title.textContent),c=norm(r.section);return n===c||c==='wan settings'&&/^wan[0-9]+ settings$/.test(n)||c==='wireless'&&n.startsWith('wireless ')||c==='wireless settings'&&n.startsWith('wireless settings ')||c==='dynamic dns client'&&n.startsWith(c+' ');}
  const preferred=r.section?hits.filter(inSection):hits;
  return [...new Set((preferred.length?preferred:hits).map(e=>e.closest('tr')||e))];
 }
 function availableFor(win,p,r){
  const current=keyOf(win.FT_DEMO_PAGE||win.location.pathname);
  // Current page DOM is authoritative, including unsaved field visibility.
  if(p.key===current&&win.document.getElementById('content'))return findRows(win,r).length>0;
  return configAvailable(p,r,win.nvram||{},win.FTProWanHidden||{});
 }
 function classicLinks(win){
  const d=win.document,nav=d.getElementById('navi'),list=[],seen=new Set();
  function add(href,label,group){
   const file=String(href||'').split(/[?#]/)[0].split('/').pop();if(!/^[A-Za-z0-9_-]+\.html$/.test(file)||seen.has(file))return;
   seen.add(file);list.push({path:'/'+file,name:label.trim(),group});
  }
  if(nav)for(const main of nav.querySelectorAll('a.indent1[name]')){
   const panel=main.nextElementSibling;if(!panel||!/^menu_/.test(panel.id||''))continue;
   for(const a of panel.querySelectorAll('a.indent2[href]')){if(a.origin===win.location.origin)add(a.getAttribute('href'),a.textContent,main.textContent.replace(/^[^a-z0-9]+/i,''));}
  }
  for(const g of win.FT_DEMO_ADVANCED_GROUPS||[])for(const l of g.links)if(!l.external)add(l.href,l.label,g.label);
  return list;
 }
 function mountClassic(win){
  const d=win.document;
  const init=()=>{
   if(win.FTDemoTheme?.pro!==false||d.getElementById('ftps-native-launch'))return;
   const h=d.getElementById('header');if(!h||!d.getElementById('navi'))return;
   const b=d.createElement('input');b.id='ftps-native-launch';b.type='button';b.value='Search Settings';b.setAttribute('aria-haspopup','dialog');
   h.classList.add('ftps-native-header');h.appendChild(b);
   b.addEventListener('click',()=>open(win,classicLinks(win)));
  };
  if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',init,{once:true});else init();
 }
 function open(win,links){
  const d=win.document,pages=inventory(win,links),index=win.FTProSettingsIndex||{};
  let dialog=d.getElementById('ft-pro-settings-search');
  if(dialog){dialog.remove();}
  const el=(tag,cls,text)=>{const e=d.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
  dialog=el('dialog','ftp-dialog ftps-dialog');dialog.id='ft-pro-settings-search';dialog.setAttribute('aria-label','Search Settings');
  if(win.FTDemoTheme?.pro===false){dialog.classList.add('ftps-classic');const c=d.getElementById('content')||d.body;const st=win.getComputedStyle(c),body=win.getComputedStyle(d.body);const bg=st.backgroundColor;dialog.style.setProperty('--ftps-bg',bg&&bg!=='rgba(0, 0, 0, 0)'&&bg!=='transparent'?bg:body.backgroundColor||'#eee');dialog.style.setProperty('--ftps-fg',st.color||body.color||'#222');}
  const head=el('div','ftp-dialog-head'),close=el('button','ftp-btn ftp-close','Close');close.type='button';
  head.append(el('strong','','Search Settings'),close);dialog.appendChild(head);
  const body=el('div','ftp-dialog-body'),label=el('label','ftp-label','Find a page or setting');label.htmlFor='ftps-query';
  const input=el('input','ftp-input');input.id='ftps-query';input.type='search';input.autocomplete='off';input.placeholder='MTU, SSH, DNSSEC, SSID…';
  const stats=el('div','ftp-help');stats.setAttribute('role','status');
  const results=el('div','ftp-link-list ftps-results');body.append(label,input,stats,results);dialog.appendChild(body);d.body.appendChild(dialog);
  const previous=d.activeElement;
  let current=[];
  function makeLink(r,alternative){
   const a=el('a',alternative?'ftps-alternative':'ftp-page-link');
   a.href=destination(r);a.appendChild(el(alternative?'span':'strong','',r.label));
   if(!alternative||r.section)a.appendChild(el('small','',alternative?r.section:r.group+' › '+r.pageLabel+(r.kind==='page'?'':r.section?' › '+r.section:' · Setting')));
   return a;
  }
  function render(){
   current=search(input.value,pages,index,40,(p,r)=>availableFor(win,p,r));results.replaceChildren();if(!norm(input.value)){stats.textContent='';return;}
   stats.textContent=current.length?current.length+' matching page'+(current.length===1?'':'s'):'No matching settings.';
   for(const r of current){const box=el('div','ftps-result');box.appendChild(makeLink(r,false));for(const alt of r.alternatives)box.appendChild(makeLink(alt,true));results.appendChild(box);}
  }
  close.addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{if(previous?.focus)previous.focus();});
  input.addEventListener('input',render);input.addEventListener('keydown',e=>{if(e.key==='Enter'&&current.length){e.preventDefault();win.location.assign(destination(current[0]));}});
  render();dialog.showModal();input.focus();
 }
 function mountHighlight(win){
  const d=win.document,params=new URLSearchParams(win.location.search),target=params.get('ft_find'),field=params.get('ft_field'),section=params.get('ft_section');
  if(!target||target.length>120)return;
  let done=false;
  function highlight(){
   if(done)return;
   const rows=findRows(win,{label:target,field:field||'',section:section||'',template:params.get('ft_template')||''});
   if(!rows.length)return;done=true;
   for(const row of rows)row.classList.add('ftps-highlight');rows[0].scrollIntoView({block:'center',behavior:'smooth'});
   win.setTimeout(()=>rows.forEach(row=>row.classList.remove('ftps-highlight')),5000);
  }
  win.addEventListener('load',highlight);[150,500,1300].forEach(t=>win.setTimeout(highlight,t));
  win.setTimeout(()=>{if(!done){const c=d.getElementById('content');if(c){const note=d.createElement('div');note.className='ftps-note';note.setAttribute('role','status');note.textContent='Setting on this page: '+target+' — field hidden or not available in the current configuration.';c.insertBefore(note,c.firstChild);}}},1800);
 }
 return {norm,search,destination,inventory,open,mountHighlight,mountClassic,keyOf,configAvailable,availableFor,findRows,classicLinks};
});
