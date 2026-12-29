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
 function persist(form){
   const state={};try{Object.assign(state,JSON.parse(localStorage.getItem('ft-demo-settings')||'{}'))}catch(e){}
   for(const k of Object.keys(state))if(/^ddnsx/i.test(k))delete state[k];
   for(const e of Array.from(form?.elements||[])){if(!e.name||e.disabled||e.name.startsWith('_')||e.name.startsWith('f_')||/^ddnsx/i.test(e.name)||/pass|secret|key|token|username|cert/i.test(e.name)||e.type==='file'||e.type==='password'||(['checkbox','radio'].includes(e.type)&&!e.checked))continue;state[e.name]=e.value;nvram[e.name]=e.value}
   try{localStorage.setItem('ft-demo-settings',JSON.stringify(state))}catch(e){}
 }
 function action(f,url){
   if(/logout/.test(url||'')){notice('Logout simulato — nessuna sessione reale.');return}
   if(/shutdown|reboot/.test(url||'')||f?._reboot?.value==='1'){notice('Riavvio simulato. Il router reale non è coinvolto.');return}
   const commands=String(f?._service?.value||'').split(',');
   let handled=false;
   for(const cmd of commands){const m=cmd.match(/^(wireguard[0-2]|vpnclient[12]|vpnserver[12]|pptpd)-(start|stop)$/);if(m){services.setUnit(m[1],m[2]==='start');handled=true}}
   if(handled){Object.assign(window.isup||{},services.vpnUnits());try{window.show?.()}catch(e){}}
   if(window.FT_DEMO_PAGE==='basic-ddns.html'&&f?.elements){const providers=Array.from(f.elements).filter(e=>/^ddnsx[0-3]$/.test(e.name));if(providers.length){services.setDdns(providers.some(e=>!!String(e.value||'').split('<')[0]));Object.assign(window,services.ddnsFields());}}
   persist(f);notice('Operazione simulata. Nessun dato inviato a un router.');
   for(const id of ['save-button','cancel-button']){let e=document.getElementById(id);if(e)e.disabled=false}
   let msg=document.getElementById('footer-msg');if(msg){msg.innerHTML='Saved (demo)';msg.style.display='inline';setTimeout(()=>msg.style.display='none',2400)}
 }
 function response(url,body){
   let p=new URLSearchParams((url.split('?')[1]||'')+'&'+(typeof body==='string'?body:''));
   let exec=p.get('exec')||'';
   if(url.includes('status-data')){let runtime=Object.assign({},D.sysinfo,{jiffies:[12000+tick*40,1500,2200,84000+tick*200].join(' '),cputemp:61+(tick%3),uptime_s:'2 days, 04:32:'+String((18+tick)%60).padStart(2,'0')});tick++;
   return emit({nvram:Object.assign({},nvram),nvstat:D.nvstat,sysinfo:runtime,wlstats:D.wlstats,etherstates:D.etherstates,etherwans:D.etherwans,anonupdate:D.anonupdate,stats:{time:new Date().toLocaleString('sv-SE'),wanlease:['12:45:00','','',''],wanuptime:['2 days, 04:32:18','','',''],wanup:[1,0,0,0],dns:[['1.1.1.1','9.9.9.9'],[],[],[]],wanstatus:['Connected','Disconnected','Disconnected','Disconnected']}})}
   if(exec==='netdev')return emit({netdev:netdev()});
   if(exec==='devlist')return emit({arplist:D.arplist,wldev:D.wldev,wlnoise:D.wlnoise,dhcpd_lease:D.dhcpd_lease,nvram:Object.assign({},nvram),gc_time:60});
   if(exec==='usbdevices')return 'usbdev=[];';
   if(exec==='showlog')return new Date().toLocaleString('en-GB')+'\nDec 29 12:28:01 daemon.info dnsmasq[610]: DHCP lease assigned to Desktop\nDec 29 12:28:15 user.notice demo: WAN connected (simulated)\nDec 29 12:29:01 daemon.info demo: WireGuard interface ready\nDec 29 12:30:04 user.info demo: system healthy\n';
   if(exec==='qrate')return emit({nfmarks:D.nfmarks,qrates_in:D.qrates_in,qrates_out:D.qrates_out});
   if(url.includes('shell.cgi')){let c=p.get('command')||'';if(c.includes('FT_VPN_'))return services.vpnOn()?'FT_VPN_STATE=UP':'FT_VPN_STATE=NONE';if(c.includes('FT_USB'))return 'FT_USB_STATE=UNKNOWN';return "cmdresult='Demo mode: command not executed.';"}
   if(url.includes('isup'))return emit(Object.assign({isup:Object.assign({dnsmasq:1},services.vpnUnits()),nvram:{wan_dns:'1.1.1.1 9.9.9.9',wan_proto:'dhcp'},stats:{dns:[['1.1.1.1','9.9.9.9'],[],[],[]]}},services.ddnsFields()));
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
 window.fetch=async (url)=>{let u=String(url);if(u.includes('api.ipify.org'))return new Response(JSON.stringify({ip:'198.51.100.42'}),{headers:{'Content-Type':'application/json'}});if(u.includes('nas-usb'))return new Response('usb_enable: 1; usb_usb2: 1; usb_usb3: 1;');return new Response('Demo mode: request blocked',{status:403})};
 window.WebSocket=function(){throw new Error('Demo: network blocked')};
 window.EventSource=function(){throw new Error('Demo: network blocked')};
 try{navigator.sendBeacon=()=>false}catch(e){}
 window.open=function(url){notice('Link esterno disabilitato nella demo.');return null};
 HTMLFormElement.prototype.submit=function(){action(this,this.getAttribute('action'))};
 HTMLFormElement.prototype.requestSubmit=function(){action(this,this.getAttribute('action'))};
 document.addEventListener('submit',e=>{e.preventDefault();e.stopImmediatePropagation();action(e.target,e.target.getAttribute('action'))},true);
 document.addEventListener('click',e=>{let a=e.target.closest?.('a[href]');if(!a)return;let h=a.getAttribute('href')||'';if(h.startsWith('javascript:')||h.startsWith('#'))return;try{let u=new URL(h,location.href);if(u.href==='https://speed.cloudflare.com/'&&a.target==='_blank'&&e.isTrusted){a.rel='noopener noreferrer';return;}if(u.origin!==location.origin||/\/(?:cfe|nvram|logs|ipt|ip6t)\//.test(u.pathname)||/\.cgi|\.sh|logout\.html|shutdown\.html|reboot\.html/.test(u.pathname)){e.preventDefault();e.stopImmediatePropagation();notice('Azione simulata — nessun collegamento esterno.')}}catch(e){e.preventDefault()}},true);
 if(window.form){form.submit=(f,async,url)=>action(typeof f==='string'?document.getElementById(f):f,url);form.submitHidden=(url,fields)=>{notice('Operazione simulata: '+(url.includes('logout')?'Logout':url.includes('shutdown')?'Halt':'Apply'));};}
 window.addEventListener('error',e=>{if(e.error){window.__demoErrors=(window.__demoErrors||[]).concat(String(e.error.message||e.error)).slice(-20)}});
})();
