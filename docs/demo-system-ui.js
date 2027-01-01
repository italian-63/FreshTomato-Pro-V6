/* Standalone simulated lifecycle pages: no router probing, login or credentials. */
(function(){
 const s=window.FTDemoSystem,page=window.FT_DEMO_PAGE;
 const id=x=>document.getElementById(x),title=id('system-title'),description=id('system-description'),count=id('system-count'),primary=id('system-primary'),cancel=id('system-cancel');
 const back=s.safeReturn(new URLSearchParams(location.search).get('return'));
 const go=url=>location.replace(url);
 function button(label,fn){primary.hidden=false;primary.textContent=label;primary.onclick=fn;}
 function cancelButton(){cancel.hidden=false;cancel.onclick=()=>go(back);}
 function bootScreen(){title.textContent='Rebooting virtual router…';description.textContent='The demo will return to the dashboard automatically. Settings are preserved.';primary.hidden=true;cancel.hidden=true;count.hidden=false;function tick(){let n=s.remaining();count.textContent=String(n)+' s';if(n===0&&s.completeBoot()){go('status-overview.html');return}if(s.mode()!=='rebooting'){go('status-overview.html');return}setTimeout(tick,250);}tick();}
 if(page==='reboot.html'){
  if(s.mode()==='rebooting')bootScreen();else{title.textContent='Reboot virtual router?';description.textContent='The demo will restart in about 10 seconds. No real device will restart.';button('Reboot',()=>{s.begin('reboot');bootScreen()});cancelButton();}
 }else if(page==='shutdown.html'){
  function offline(){title.textContent='Virtual router offline';description.textContent='The simulated router is powered off. To continue, turn it on again.';count.hidden=true;cancel.hidden=true;button('Power on',()=>go(s.begin('power')));}
  if(s.mode()==='halted')offline();else{title.textContent='Halt virtual router?';description.textContent='The demo will go offline until you power it on again. No real device will shut down.';button('Halt',()=>{s.begin('halt');offline()});cancelButton();}
 }else{
  if(s.mode()!=='loggedout')s.begin('logout');title.textContent='Logged out';description.textContent='Your simulated session has ended. No credentials are required to enter the demo.';button('Enter demo',()=>{s.login();go('status-overview.html')});cancel.hidden=true;count.hidden=true;
 }
})();
