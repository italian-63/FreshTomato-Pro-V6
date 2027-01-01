/* Demo-only compatibility for native overview and Basic/Advanced navigation. */
(function(){
 const pro=window.FTDemoTheme?.pro!==false;
 const groups=window.FT_DEMO_ADVANCED_GROUPS||[];
 let mode='basic',panel=null;
 const pagePath=window.FT_DEMO_PATH||location.pathname;
 let userSelected=false;
 const id=x=>document.getElementById(x);
 function getMode(){
  try{return JSON.parse(localStorage.getItem('ft-pro-ui-prefs-v1')||'{}').mode==='advanced'?'advanced':'basic';}catch(e){return 'basic'}
 }
 function persistMode(next){
  try{const p=JSON.parse(localStorage.getItem('ft-pro-ui-prefs-v1')||'{}');p.mode=next;p.navDefault=2;localStorage.setItem('ft-pro-ui-prefs-v1',JSON.stringify(p));}catch(e){}
 }
 function drawPanel(){
  if(!pro)return;
  const nav=id('navi');if(!nav||!groups.length)return;
  if(!panel){panel=document.createElement('div');panel.id='demo-advanced-nav';nav.appendChild(panel)}
  // Prefer the original contextual submenu. Use a single contextual fallback only if it is absent.
  document.documentElement.dataset.demoNavMode=mode;
  const buttons=nav.querySelectorAll('button[data-mode]');
  for(const b of buttons)b.setAttribute('aria-pressed',String(b.getAttribute('data-mode')===mode));
  const nativeSubmenu=id('ftp-demo-submenu');
  const current=groups.find(g=>g.links.some(l=>!l.external&&pagePath.endsWith('/'+l.href)));
  panel.hidden=overview||mode!=='advanced'||!current||!!nativeSubmenu?.querySelector('a');
  panel.replaceChildren();
  if(panel.hidden)return;
  const links=document.createElement('div');links.className='demo-advanced-links';
  links.setAttribute('aria-label',current.label+' pages');
  for(const route of current.links){const a=document.createElement('a');a.href=route.href;a.textContent=route.label;if(route.external){a.target='_blank';a.rel='noopener noreferrer';a.title='Open external Cloudflare Speedtest';}if(pagePath.endsWith('/'+route.href))a.setAttribute('aria-current','page');links.appendChild(a)}
  panel.append(links);
 }
 function changeMode(next){
  mode=next==='advanced'?'advanced':'basic';userSelected=true;
  // Keep the mode switch independent of the fallback navigation rail.
  persistMode(mode);
  try{if(typeof window.ftDemoSetNavigationMode==='function')window.ftDemoSetNavigationMode(mode)}catch(err){console.warn('Demo navigation compatibility:',err)}
  drawPanel();
  try{window.ftDemoRefreshTopology?.(mode)}catch(e){console.warn("Demo topology switch:",e)}
 }
 // Capture the mode button before legacy firmware handlers or form logic.
 window.addEventListener('click',e=>{
  const b=e.target.closest?.('#ft-pro-mode-switch button[data-mode], #navi button[data-mode]');
  if(!b)return;
  const next=b.getAttribute('data-mode');if(next!=='basic'&&next!=='advanced')return;
  e.preventDefault();e.stopImmediatePropagation();changeMode(next);
 },true);
 const overview=/\/(?:status-overview\.html|index\.html)?$/i.test(pagePath);
 function ensurePorts(){
  if(!overview)return;const ports=id('ports');if(!ports)return;
  // Try the native renderer first; preserve its original icons and labels.
  if(!ports.querySelector('#ethsvg_0'))try{window.ethstates?.()}catch(e){console.warn('Native port renderer:',e)}
  if(ports.querySelector('#ethsvg_0'))return;
  let markup='<div class="section-title">Ethernet Ports State</div><div class="section"><table class="fields"><tbody><tr>';
  const labels=['WAN0','LAN0','LAN1','LAN2','LAN3'], speeds=labels.map((_,i)=>parseInt(DEMO_FIXTURES.etherstates["port"+i],10)||0);
  for(let i=0;i<5;i++)markup+='<td class="title"><input id="ethdesc_'+i+'" type="text" value="'+['Internet','Desktop','TV','NAS','Legacy'][i]+'" maxlength="8" aria-label="Port name"></td>';
  markup+='</tr><tr>';
  for(const l of labels)markup+='<td class="title"><b>'+l+'</b></td>';
  markup+='</tr><tr>';
  for(let i=0;i<5;i++)markup+='<td class="title"><span class="eth-icon" id="ethsvg_'+i+'"></span><span id="ethcap_'+i+'">'+(speeds[i]?speeds[i]+' Mbps Full':'Unplugged')+'</span></td>';
  markup+='</tr><tr><td colspan="5"><a href="basic-network.html">Configure ⚙️</a></td></tr></tbody></table></div>';
  ports.innerHTML=markup;ports._ether_ports_built=1;
  for(let i=0;i<5;i++){const e=id('ethsvg_'+i);try{window.renderEthIcon(e,String(speeds[i]),'FD','')}catch(err){e.textContent=speeds[i]?'●':'○'}}
 }
 function panelJump(key){
  const targets={wan:'wan-title',router:'sesdiv_system-title',lan:'sesdiv_lan-title',wifi0:'wl0-title',wifi1:'wl1-title'};
  let target=id(targets[key]);if(!target&&key==='lan')target=id('ports');
  if(!target){window.demoNotice?.('This panel requires additional firmware simulation.');return}
  const section=target.nextElementSibling;
  if(section?.classList.contains('section')&&section.style.display==='none')section.style.display='';
  target.style.scrollMarginTop=((id('navi')?.offsetHeight||0)+16)+'px';
  target.scrollIntoView({block:'start',behavior:'smooth'});
 }
 // Let the original traffic selection/listeners run, then guarantee the jump.
 window.addEventListener('click',e=>{
  let b=e.target.closest?.('#ft-control-center [data-jump]');if(!b)return;
  let key=b.getAttribute('data-jump');if(!['wan','router','lan','wifi0','wifi1'].includes(key))return;
  setTimeout(()=>{if(key==='lan')ensurePorts();panelJump(key)},70);
 },true);
 const services=window.FTDemoServices;
 function refreshServiceUi(){
  if(!services)return;
  const vpn=services.vpnOn(),ddns=services.ddnsOn();
  const word=id('ft-vpn-state-word'),widget=id('ft-vpn-led-widget');
  if(word)word.textContent=vpn?'VPN UP':'VPN DOWN';
  if(widget){widget.classList.remove('vpn-unknown','vpn-on','vpn-off');widget.classList.add(vpn?'vpn-on':'vpn-off')}
  const card=id('ft-pro-control-ddns');
  if(card){const detail=card.querySelector('small');if(detail)detail.textContent=ddns?'DDNS UP':'DDNS DOWN';card.classList.toggle('demo-ddns-on',ddns);card.classList.toggle('demo-ddns-off',!ddns)}
  if(pagePath.endsWith('/basic-ddns.html')){
   Object.assign(window,services.ddnsFields());
   for(let i=0;i<4;i++){const u=id('str-update'+i),r=id('str-response'+i);if(u)u.textContent=window.ddnsx_last[i]||'–';if(r)r.textContent=window.ddnsx_msg[i];}
  }
 }
 function setupServiceControls(){
  if(!services)return;
  const vpnPage=/\/vpn-[^/]+\.html$/i.test(pagePath),ddnsPage=pagePath.endsWith('/basic-ddns.html'),usbPage=pagePath.endsWith('/nas-usb.html');
  const nativeUnits={'admin-access.html':{_sshd_button:'dropbear',_telnetd_button:'telnetd'},'nas-ftp.html':{_ftpd_button:'ftpd'},'nas-samba.html':{_samba_button:'samba'},'nas-media.html':{_minidlna_button:'minidlna'}}[window.FT_DEMO_PAGE]||{};
  const nativePage=Object.keys(nativeUnits).length>0||window.FT_DEMO_PAGE==='forward-upnp.html';
  function syncVpn(){if(window.isup)Object.assign(window.isup,services.runtimeUnits?.(),services.vpnUnits());let nativeShown=false;if(vpnPage||nativePage)try{if(typeof window.show==='function'){window.show();nativeShown=true;}}catch(e){}
   if(vpnPage)for(const [unit,on] of Object.entries(services.vpnUnits())){const b=id('_'+unit+'_button');if(!b)continue;b.disabled=false;b.value=(on?'Stop':'Start')+' Now';const n=id('_'+unit+'_notice');if(n&&!nativeShown){n.innerHTML=on?'<span class="service_up">▲ Up</span>':'<span class="service_down">▽ Down</span>';}const spin=id('spin'+(unit.match(/\d$/)?.[0]||''))||id('spin');if(spin)spin.style.display='none';}
   for(const [button,unit] of Object.entries(nativeUnits)){const b=id(button);if(!b)continue;const on=services.runtimeUnits?.()[unit];if(on===undefined)continue;b.disabled=false;b.value=(on?'Stop':'Start')+' Now';const n=id(button.replace('_button','_notice'));if(n&&!nativeShown)n.innerHTML=on?'<span class="service_up">▲ Up</span>':'<span class="service_down">▽ Down</span>';const spin=id(unit==='telnetd'?'spin2':'spin');if(spin)spin.style.display='none';}
  }
  // Use only existing native controls. Bypass real credential validation for
  // the simulated start/stop and save actions, never read or save passwords.
  window.addEventListener('click',e=>{
   const b=e.target.closest?.('input[type="button"], button');if(!b)return;
   if(Object.hasOwn(nativeUnits,b.id)&&services.runtimeUnits){e.preventDefault();e.stopImmediatePropagation();const unit=nativeUnits[b.id];services.setRuntime(unit,!services.runtimeUnits()[unit]);window.demoNotice?.('Service '+(services.runtimeUnits()[unit]?'started':'stopped')+' (simulated)');return;}
   const m=vpnPage&&b.id.match(/^_(wireguard[0-2]|vpnclient[12]|vpnserver[12]|pptpd|pptpclient|tinc)_button$/);
   if(m){e.preventDefault();e.stopImmediatePropagation();services.setUnit(m[1],!services.vpnUnits()[m[1]]);window.demoNotice?.('Simulated VPN service '+(services.vpnUnits()[m[1]]?'started':'stopped')+' — no real connection.');return;}
   if(b.id==='save-button'&&ddnsPage){e.preventDefault();e.stopImmediatePropagation();services.setProviders(Array.from({length:4},(_,i)=>id('_f_service'+i)?.value||''));for(let i=0;i<4;i++){const force=id('_f_force'+i);if(force)force.checked=false;}window.ftDemoSavedNotice?.();return;}
   if(b.id==='save-button'&&usbPage){e.preventDefault();e.stopImmediatePropagation();services.setUsb(!!id('_f_usb')?.checked,!!id('_f_usb2')?.checked,!!id('_f_usb3')?.checked);window.ftDemoSavedNotice?.();return;}
  },true);
  window.addEventListener('ft-demo-service-change',()=>{syncVpn();refreshServiceUi()});
  syncVpn();refreshServiceUi();
  if(overview){setTimeout(refreshServiceUi,1000);setTimeout(refreshServiceUi,2200);}
  if(vpnPage||nativePage)setTimeout(syncVpn,500);
 }
 function ready(){
  const c=id('content');if(!c)return;
  if(!id('demo-ribbon')){let ribbon=document.createElement('div');ribbon.id='demo-ribbon';ribbon.innerHTML='<span><strong>VIRTUAL DEMO · R34</strong> · Simulated R7000 · No connection to a real router</span><button type="button" id="demo-reset">Reset demo</button>';c.prepend(ribbon);id('demo-reset').onclick=()=>{for(let k of Object.keys(localStorage))if(k.startsWith('ft')||k.startsWith('ftp'))localStorage.removeItem(k);location.href="status-overview.html"}}
  if(!document.querySelector('#navi a')){let n=id('navi');if(n&&typeof navi==='function'){let old=window.W;window.W=s=>n.insertAdjacentHTML('beforeend',s);try{navi()}catch(e){}window.W=old}}
  setupServiceControls();
  if(!pro){const ribbon=id('demo-ribbon');if(ribbon&&window.FT_DEMO_PAGE!=='admin-access.html'){const a=document.createElement('a');a.href='admin-access.html';a.textContent='Change theme';ribbon.insertBefore(a,id('demo-reset'));}}
  mode=getMode();
  drawPanel();
  // Re-run the real port encoder after the initial native page finishes.
  if(overview){window.addEventListener('load',ensurePorts);setTimeout(ensurePorts,700);setTimeout(()=>{window.ftDemoRefreshTopology?.(mode)},850);setTimeout(()=>{window.ftDemoRefreshTopology?.(mode)},1700)}
  setTimeout(()=>{if(!userSelected&&getMode()!==mode){mode=getMode();drawPanel()}if(window.__demoErrors?.length){let t=document.createElement('div');t.id='demo-fallback';t.textContent='Preview: some native controls on this page need additional firmware simulation. No real router operations are available.';c.appendChild(t)}},1800)
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();
})();
