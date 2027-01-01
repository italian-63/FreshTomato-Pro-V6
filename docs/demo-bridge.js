/* Sandbox: all router requests answered locally; no command is ever executed. */
(function(){
 if(window.__FT_DEMO_BRIDGE)return;window.__FT_DEMO_BRIDGE=true;
 const D=DEMO_FIXTURES;
 const services=window.FTDemoServices;
 const nativeConfirm=window.confirm;
 const start=Date.now();
 const q=s=>"'"+String(s).replace(/\\/g,'\\x5c').replace(/'/g,'\\x27').replace(/\r/g,'\\x0d').replace(/\n/g,'\\x0a')+"'";
 const serialize=v=>typeof v==='string'?q(v):typeof v==='number'?String(Math.round(v)):Array.isArray(v)?'['+v.map(serialize).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).map(k=>q(k)+':'+serialize(v[k])).join(',')+'}':'0';
 const emit=(o)=>Object.keys(o).map(k=>k+'='+serialize(o[k])+';').join('\n');
 function notice(msg){let n=document.getElementById('demo-toast');if(!n){n=document.createElement('div');n.id='demo-toast';n.setAttribute('role','status');document.body.appendChild(n)}n.textContent=msg;n.hidden=false;clearTimeout(n._timer);n._timer=setTimeout(()=>n.hidden=true,4500);}
 window.demoNotice=notice;
 let tick=0;
 function netdev(){
  tick++;let t=Math.floor((Date.now()-start)/1000)+tick;
  return {vlan2:{rx:2200000000+t*1500000+tick*33000,tx:420000000+t*240000},br0:{rx:500000000+t*280000,tx:1500000000+t*1100000},eth1:{rx:100000000+t*80000,tx:240000000+t*180000},eth2:{rx:400000000+t*180000,tx:680000000+t*640000}};
 }
 /* R31 graph fixtures: local fictional counters, no network requests. */
 const graphClients=D.dhcpd_lease.slice(0,4).map((row,i)=>({ip:row[1],rx:420000-i*72000,tx:76000+i*23000}));
 function clientCounters(){
  const t=Math.max(0,Math.floor((Date.now()-start)/1000));
  return Object.fromEntries(graphClients.map(({ip,rx,tx},i)=>[ip,{rx:120000000*(i+1)+t*rx,tx:28000000*(i+1)+t*tx}]));
 }
 function graphHistory(kind){
  const defs=kind==='ipt'?graphClients.map(c=>[c.ip,c.rx,c.tx]):[['vlan2',1500000,240000],['br0',280000,1100000],['eth1',80000,180000],['eth2',180000,640000]];
  const history={_next:30},minute=Math.floor(Date.now()/60000);
  for(const [name,rx,tx] of defs){
   const series=(rate,phase)=>Array.from({length:1440},(_,i)=>Math.round(rate*60*(.52+.22*Math.sin((minute-1440+i)*.037+phase)+.13*Math.sin((minute-1440+i)*.23+phase))));
   history[name]={rx:series(rx,1),tx:series(tx,2),count:1440,up:1};
  }
  return history;
 }
 function graphIPTraffic(){
  const counters=clientCounters();
  return graphClients.map(({ip},i)=>{const a=counters[ip];return [ip,a.rx,a.tx,Math.floor(a.rx/1100),Math.floor(a.tx/1100),Math.floor(a.rx/2300),Math.floor(a.tx/2300),Math.floor(a.rx/4500),Math.floor(a.tx/4500),7+i*2,2+i];});
 }
 function graphQos(){
  const on=services.wanOn()&&String(nvram.qos_enable)==='1';
  const marks=on?[4,14,21,11,8,3,2,1,1,1,0]:Array(11).fill(0);
  const irates=on?[0,620000,480000,370000,180000,65000,42000,18000,12000,5000,0]:Array(11).fill(0),orates=on?[0,120000,95000,60000,33000,18000,8000,4000,2000,1000,0]:Array(11).fill(0);
  const rows=a=>Array.from({length:5},(_,i)=>i===1?a:Array(11).fill(0));
  return {nfmarks:marks,qrates_in:rows(irates),qrates_out:rows(orates)};
 }
 function persist(form){
   const state={};try{Object.assign(state,JSON.parse(localStorage.getItem('ft-demo-settings')||'{}'))}catch(e){}
   for(const k of Object.keys(state))if(/^ddnsx/i.test(k)||['ftp_users','smbd_user'].includes(k))delete state[k];
   for(const e of Array.from(form?.elements||[])){if(!e.name||e.disabled||e.name.startsWith('_')||e.name.startsWith('f_')||/^ddnsx/i.test(e.name)||['ftp_users','smbd_user'].includes(e.name)||/pass|secret|key|token|username|cert/i.test(e.name)||e.type==='file'||e.type==='password'||(['checkbox','radio'].includes(e.type)&&!e.checked))continue;state[e.name]=e.value;nvram[e.name]=e.value}
   try{localStorage.setItem('ft-demo-settings',JSON.stringify(state))}catch(e){}
 }
 function savedNotice(){notice('Operazione simulata. Nessun dato inviato a un router.');for(const id of ['save-button','cancel-button']){let e=document.getElementById(id);if(e)e.disabled=false}let msg=document.getElementById('footer-msg');if(msg){msg.innerHTML='Saved (demo)';msg.style.display='inline';setTimeout(()=>msg.style.display='none',2400)}}
 window.ftDemoSavedNotice=savedNotice;
 function refreshOverview(){if(window.FT_DEMO_PAGE!=='status-overview.html')return;try{Object.assign(window.stats,services.statusFields());window.wlstats=services.wirelessStats();window.formatStats?.(window.nvram,window.sysinfo,window.wlstats,window.stats);window.show?.()}catch(e){console.warn('Demo status refresh:',e)}}
 window.addEventListener('ft-demo-service-change',refreshOverview);
 function action(f,url){
   url=String(url||f?.getAttribute?.('action')||'');
   if(/logout/.test(url)){navigateSystem('logout');return}
   if(/shutdown/.test(url)){navigateSystem('halt');return}
   if(/reboot/.test(url)||f?._reboot?.value==='1'){navigateSystem('reboot');return}
   const field=(k)=>String(f?.[k]?.value||'');
   const serviceCommands=field('_service').split(',');
   let handled=false;
   if(url.includes('wlradio.cgi')){let m=field('_wl_unit').match(/^([01])(?:\.0)?$/);if(m)handled=services.setRadio(Number(m[1]),field('enable')==='1');}
   else if(url.includes('dhcpc.cgi')&&field('prefix')==='wan'&&['renew','release'].includes(field('exec'))){services.setWan(field('exec')==='renew','dhcp');handled=true;}
   else if(url.includes('service.cgi')||/^vpn-/.test(window.FT_DEMO_PAGE||'')){for(const cmd of field('_service').split(',')){
    const m=cmd.match(/^(wireguard[0-2]|vpnclient[12]|vpnserver[12]|pptpd|pptpclient|tinc)-(start|stop)$/);if(m){services.setUnit(m[1],m[2]==='start');handled=true;}else if(/^wan1-(restart|stop|start)$/.test(cmd)){services.setWan(!cmd.endsWith('-stop'));handled=true;}
   }}
   if(window.FT_DEMO_PAGE==='basic-ddns.html'){const ids=Array.from({length:4},(_,i)=>document.getElementById('_f_service'+i)?.value||'');services.setProviders(ids);handled=true;}
   if(window.FT_DEMO_PAGE==='nas-usb.html'){services.setUsb(!!document.getElementById('_f_usb')?.checked,!!document.getElementById('_f_usb2')?.checked,!!document.getElementById('_f_usb3')?.checked);handled=true;}
   if(!handled&&!/^vpn-|^basic-ddns\.html$|^nas-usb\.html$|^status-overview\.html$/.test(window.FT_DEMO_PAGE||''))persist(f);
   if(!handled){services.applyConfiguredServices();for(const cmd of serviceCommands)services.runtimeCommand(cmd);}
   savedNotice();
 }
 function response(url,body){
   let p=new URLSearchParams((url.split('?')[1]||'')+'&'+(typeof body==='string'?body:''));
   let exec=p.get('exec')||'';
   if(url.includes('status-data')){let runtime=Object.assign({},D.sysinfo,{jiffies:[12000+tick*40,1500,2200,84000+tick*200].join(' '),cputemp:61+(tick%3),uptime_s:window.FTDemoSystem.uptime()});tick++;
   return emit({nvram:Object.assign({},nvram),nvstat:D.nvstat,sysinfo:runtime,wlstats:services.wirelessStats(),etherstates:D.etherstates,etherwans:D.etherwans,anonupdate:D.anonupdate,stats:{time:new Date().toLocaleString('sv-SE'),...services.statusFields()}})}
   if(exec==='netdev')return emit({netdev:netdev()});
   if(exec==='iptmon'&&window.FT_DEMO_PAGE==='ipt-realtime.html')return emit({iptmon:clientCounters()});
   if(exec==='iptraffic'&&window.FT_DEMO_PAGE==='ipt-graphs.html')return emit({iptraffic:graphIPTraffic()});
   if(exec==='bandwidth'&&p.get('arg0')==='speed'&&['bwm-24.html','ipt-24.html'].includes(window.FT_DEMO_PAGE))return emit({speed_history:graphHistory(p.get('arg1')==='ipt'?'ipt':'bwm')});
   if(exec==='devlist')return emit({arplist:D.arplist,wldev:D.wldev,wlnoise:D.wlnoise,dhcpd_lease:D.dhcpd_lease,nvram:Object.assign({},nvram),gc_time:60});
   if(exec==='usbdevices')return 'usbdev=[];';
   if(exec==='showlog')return window.FTDemoSystem.logText(Number(p.get('arg1'))||0);
   if(exec==='qrate')return emit(window.FT_DEMO_PAGE==='qos-graphs.html'?graphQos():{nfmarks:D.nfmarks,qrates_in:D.qrates_in,qrates_out:D.qrates_out});
   if(url.includes('shell.cgi')){let c=p.get('command')||'';
    const m=window.FT_DEMO_PAGE==='advanced-adblock.html'&&c.match(/^\/usr\/sbin\/adblock (status-gui|start|stop|enable|disable|update|reset|clear|snapshot)$/);
    if(m){const op=m[1];if(op==='start'||op==='stop')services.setRuntime('adblock',op==='start');
     if(op==='enable'||op==='disable'){services.setStartup('adblock',op==='enable',false);const box=document.getElementById('_f_adblock_enable');if(box)box.checked=op==='enable';}
     const running=services.runtimeUnits().adblock;return 'cmdresult='+q('<code>Adblock: '+(running?'LOADED':'UNLOADED')+' (simulated)</code>\nStartup: '+(nvram.adblock_enable==='1'?'Enabled':'Disabled')+'\n'+(running?'Demo blacklist active. No actual DNS filtering.':'Demo blacklist inactive.'))+';';
    }if(c.includes('FT_VPN_'))return services.vpnOn()?'FT_VPN_STATE=UP':'FT_VPN_STATE=NONE';if(c.includes('FT_USB'))return 'FT_USB_STATE=UNKNOWN';return "cmdresult='Demo mode: command not executed.';"}
   if(url.includes('upnp.js'))return emit({mupnp_data:''});
   if(url.includes('isup'))return emit(Object.assign({isup:Object.assign({dnsmasq:1},services.runtimeUnits?.(),services.vpnUnits()),nvram:{wan_dns:'1.1.1.1 9.9.9.9',wan_proto:'dhcp'},stats:{dns:[['1.1.1.1','9.9.9.9'],[],[],[]]}},services.ddnsFields()));
   if(url.includes('service.cgi'))for(const cmd of (p.get('_service')||'').split(','))services.runtimeCommand(cmd);
   if(/tomato\.cgi|service\.cgi|wlradio\.cgi|dhcpc\.cgi|shutdown\.cgi/.test(url)){notice('Operazione simulata. Nessun comando inviato.');return '@msg:Saved (demo)'}
   return '';
 }
 class FakeXHR {
  constructor(){this.readyState=0;this.status=0;this.responseText='';this.responseXML=null;this.timeout=0}
  open(method,url){this.url=String(url);this.method=method;this.readyState=1}
  setRequestHeader(){} getResponseHeader(){return 'text/plain'} getAllResponseHeaders(){return 'content-type: text/plain'}
  send(body){this.timer=setTimeout(()=>{this.status=200;this.readyState=4;try{this.responseText=response(this.url,body)}catch(e){this.responseText=''};this.response=this.responseText;this.onreadystatechange?.();this.onload?.();this.onloadend?.()},80)}
  abort(){clearTimeout(this.timer);this.onabort?.()}
  addEventListener(name,fn){this['on'+name]=fn}
 }
 window.XMLHttpRequest=FakeXHR;
 window.fetch=async (url)=>{let u=String(url);if(u.includes('api.ipify.org'))return new Response(JSON.stringify({ip:services.wanOn()?'198.51.100.42':'0.0.0.0'}),{headers:{'Content-Type':'application/json'}});if(u.includes('nas-usb')){const v=services.usbState();return new Response('usb_enable: '+Number(v.core)+'; usb_usb2: '+Number(v.two)+'; usb_usb3: '+Number(v.three)+';');}return new Response('Demo mode: request blocked',{status:403})};
 window.WebSocket=function(){throw new Error('Demo: network blocked')};
 window.EventSource=function(){throw new Error('Demo: network blocked')};
 try{navigator.sendBeacon=()=>false}catch(e){}
 window.open=function(url){notice('Link esterno disabilitato nella demo.');return null};
 HTMLFormElement.prototype.submit=function(){action(this,this.getAttribute('action'))};
 HTMLFormElement.prototype.requestSubmit=function(){action(this,this.getAttribute('action'))};
 document.addEventListener('submit',e=>{e.preventDefault();e.stopImmediatePropagation();action(e.target,e.target.getAttribute('action'))},true);
 document.addEventListener('click',e=>{let a=e.target.closest?.('a[href]');if(!a)return;let h=a.getAttribute('href')||'';if(h.startsWith('javascript:')||h.startsWith('#'))return;try{let u=new URL(h,location.href);if(u.href==='https://speed.cloudflare.com/'&&a.target==='_blank'&&e.isTrusted){a.rel='noopener noreferrer';return;}if(u.origin!==location.origin||/\/(?:cfe|nvram|logs|ipt|ip6t)\//.test(u.pathname)||/\.cgi|\.sh|logout\.html|shutdown\.html|reboot\.html/.test(u.pathname)){e.preventDefault();e.stopImmediatePropagation();notice('Azione simulata — nessun collegamento esterno.')}}catch(e){e.preventDefault()}},true);
 function navigateSystem(cmd){location.href=window.FTDemoSystem.request(cmd)}
 window.reboot=()=>navigateSystem('reboot');window.halt=()=>navigateSystem('halt');window.logout=()=>navigateSystem('logout');
 if(window.form){form.submit=(f,async,url)=>action(typeof f==='string'?document.getElementById(f):f,url);form.submitHidden=(url,fields)=>{const u=String(url||'');if(u.includes('logout'))navigateSystem('logout');else if(u.includes('shutdown'))navigateSystem('halt');else if(fields?._reboot===1||fields?._reboot==='1'||u.includes('reboot'))navigateSystem('reboot');else notice('Operazione simulata: Apply');};}
 window.addEventListener('error',e=>{if(e.error){window.__demoErrors=(window.__demoErrors||[]).concat(String(e.error.message||e.error)).slice(-20)}});
})();
