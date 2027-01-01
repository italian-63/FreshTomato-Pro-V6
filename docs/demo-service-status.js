/* Italian63 — Pro V6 R32. Demo UI only: read simulated state in passive indicators,
   and suspend offscreen CSS traffic animation. No network or configuration writes. */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports){module.exports=api;return;}
 if(root.document)api.mount(root);
})(typeof window!=='undefined'?window:globalThis,function(){
 'use strict';
 const services=Object.freeze([
  ['dhcp','DHCP','Basic → Network','basic-network.html'],
  ['dns','DNS','Advanced → DHCP/DNS/TFTP','advanced-dhcpdns.html'],
  ['ddns','DDNS','Basic → DDNS','basic-ddns.html'],
  ['adblock','Adblock','Advanced → Adblock','advanced-adblock.html'],
  ['ovpnclient','OpenVPN Client','VPN → OpenVPN Client','vpn-client.html'],
  ['ovpnserver','OpenVPN Server','VPN → OpenVPN Server','vpn-server.html'],
  ['wireguard','WireGuard','VPN → WireGuard','vpn-wireguard.html'],
  ['tinc','Tinc VPN','VPN → Tinc','vpn-tinc.html'],
  ['pptpclient','PPTP Client','VPN → PPTP Client','vpn-pptp.html'],
  ['pptpserver','PPTP Server','VPN → PPTP Server','vpn-pptp-server.html'],
  ['ssh','SSH','Administration → Admin Access','admin-access.html'],
  ['telnet','Telnet','Administration → Admin Access','admin-access.html'],
  ['ftp','FTP','USB and NAS → FTP Server','nas-ftp.html'],
  ['smb','Samba','USB and NAS → File Sharing','nas-samba.html'],
  ['media','Media Server','USB and NAS → Media Server','nas-media.html'],
  ['upnp','UPnP','Port Forwarding → UPnP IGD & PCP','forward-upnp.html']
 ].map(Object.freeze));
 const any=(u,keys)=>keys.some(k=>u[k]===true||u[k]===1||u[k]==='1');
 function states(n,svc){
  const u=svc?.vpnUnits?.(),runtime=svc?.runtimeUnits?.();
  const running=key=>runtime?any(runtime,[key]):null;
  return {dhcp:running('dhcp'),dns:running('dnsmasq'),
   ddns:typeof svc?.ddnsOn==='function'?!!svc.ddnsOn():null,
   adblock:running('adblock'),ovpnclient:u?any(u,['vpnclient1','vpnclient2']):null,
   ovpnserver:u?any(u,['vpnserver1','vpnserver2']):null,wireguard:u?any(u,['wireguard0','wireguard1','wireguard2']):null,
   tinc:u?any(u,['tinc']):null,pptpclient:u?any(u,['pptpclient']):null,pptpserver:u?any(u,['pptpd']):null,
   ssh:running('dropbear'),telnet:running('telnetd'),ftp:running('ftpd'),smb:running('samba'),media:running('minidlna'),upnp:running('miniupnpd')};
 }
 function mount(win){
  const d=win.document;
  if(!win.FTDemoTheme?.pro||win.__ftServiceStatusR28)return;
  win.__ftServiceStatusR28=true;
  const page=win.FT_DEMO_PAGE||d.documentElement.dataset.ftDemoPage||'';
  const id=k=>d.getElementById(k);
  const el=(tag,cls,text)=>{const e=d.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
  function renderStatus(){
   const sys=id('sesdiv_system');if(!sys)return;
   let panel=id('ft-service-status');
   if(!panel){
    panel=el('section');panel.id='ft-service-status';panel.setAttribute('aria-label','Service Status');
    const heading=el('div','ft-svc-heading');
    heading.append(el('span','','Service Status'),el('span','ft-svc-sim','Simulated'));
    const grid=el('div','ft-svc-grid');grid.setAttribute('role','list');
    for(const [key,name,dest] of services){
     const a=el('div','ft-svc-row');a.setAttribute('role','listitem');a.id='ft-r28-svc-'+key;a.title=dest;
     const dot=el('span','ft-svc-dot');dot.setAttribute('aria-hidden','true');
     a.append(dot,el('span','ft-svc-name',name),el('span','ft-svc-state','–'));
     grid.appendChild(a);
    }
    panel.append(heading,grid,el('div','ft-svc-note','Simulated runtime state · No real services started'));
    sys.appendChild(panel);
   }
   const data=states(null,win.FTDemoServices);
   for(const [key,name,dest] of services){
    const row=id('ft-r28-svc-'+key);if(!row)continue;
    const value=data[key],state=value===null?'unknown':String(value),label=value===null?'N/A':value?'ON':'OFF';
    if(row.dataset.active===state)continue;
    row.dataset.active=state;row.querySelector('.ft-svc-state').textContent=label;
    row.setAttribute('aria-label',name+' — '+label+' — '+dest);
   }
  }
  function watermark(frame){
   const mark=el('div','ft-watermark');mark.setAttribute('aria-hidden','true');
   const img=el('img');img.src='favicon.ico';img.alt='';
   mark.append(img,el('span','','FreshTomato'));frame.appendChild(mark);
  }
  function shell(){
   const node=id('term-div');if(!node)return;
   if(node.parentNode.classList.contains('ft-watermark-frame')){win.FTServiceUiWatermarkReady=true;return;}
   const frame=el('div','ft-watermark-frame ft-terminal-frame');
   node.parentNode.insertBefore(frame,node);watermark(frame);frame.appendChild(node);
   // termOpen() uses the native colors unless this Pro-only frame was installed.
   win.FTServiceUiWatermarkReady=true;
  }
  win.ftDemoMountShellWatermark=shell;
  function scripts(){
   const editors=Array.from(d.querySelectorAll('textarea.as-script'));if(!editors.length)return;
   const parent=editors[0].parentNode;
   if(parent.classList.contains('ft-watermark-frame')||editors.some(e=>e.parentNode!==parent))return;
   const frame=el('div','ft-watermark-frame ft-script-frame');
   parent.insertBefore(frame,editors[0]);watermark(frame);
   for(const editor of editors)frame.appendChild(editor);
  }
  function setupFlow(){
   let map=null,observer=null,visible=true;
   function update(){
    if(!map)return;
    map.classList.toggle('ft-flow-outside-view',d.hidden||!visible);
   }
   function observe(){
    const next=id('ft-control-center');
    if(next===map||!next)return;
    if(observer)observer.disconnect();
    map=next;visible=true;
    if(typeof win.IntersectionObserver==='function'){
     observer=new win.IntersectionObserver(entries=>{
      for(const entry of entries)if(entry.target===map){visible=entry.isIntersecting;update();}
     },{threshold:0});
     observer.observe(map);
    }
    update();
   }
   function start(){
    observe();
    if(!map){
     const content=id('content');
     if(content&&typeof win.MutationObserver==='function'){
      const boot=new win.MutationObserver(()=>{observe();if(map)boot.disconnect();});
      boot.observe(content,{childList:true,subtree:true});
      // This is only a late-mount fallback; never keep observing forever.
      win.setTimeout(()=>boot.disconnect(),15000);
     }
    }
   }
   d.addEventListener('visibilitychange',update);
   win.addEventListener('load',observe,{once:true});
   start();
  }
  function ready(){
   if(page==='status-overview.html'){
    renderStatus();setupFlow();
    win.addEventListener('ft-demo-service-change',renderStatus);
    win.addEventListener('pageshow',renderStatus);
    win.addEventListener('storage',e=>{if(e.key==='ft-demo-settings')renderStatus();});
   }else if(page==='tools-shell.html')shell();
   else if(page==='admin-scripts.html')scripts();
  }
  if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
 }
 return {services,states,mount};
});
