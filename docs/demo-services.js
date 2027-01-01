/* Simulation only: store booleans, never VPN keys or DDNS credentials. */
(function(){
 const key='ft-demo-services-v1';
 const units=['wireguard0','wireguard1','wireguard2','vpnclient1','vpnclient2','vpnserver1','vpnserver2','pptpd'];
 let state={units:{wireguard0:true},ddns:false};
 try{
  const saved=JSON.parse(localStorage.getItem(key)||'null');
  if(saved&&typeof saved==='object'){
   const safe={};for(const unit of units)if(typeof saved.units?.[unit]==='boolean')safe[unit]=saved.units[unit];
   state={units:safe,ddns:saved.ddns===true};
  }
 }catch(e){}
 function save(){
  try{localStorage.setItem(key,JSON.stringify(state))}catch(e){}
  window.dispatchEvent?.(new Event('ft-demo-service-change'));
 }
 function vpnOn(){return units.some(u=>state.units[u]===true)}
 function setVpn(enabled){for(const unit of units)state.units[unit]=false;if(enabled)state.units.wireguard0=true;save()}
 function setUnit(unit,enabled){if(!units.includes(unit))return false;state.units[unit]=!!enabled;save();return true}
 function vpnUnits(){return Object.fromEntries(units.map(u=>[u,state.units[u]?1:0]))}
 function ddnsOn(){return state.ddns}
 function setDdns(enabled){state.ddns=!!enabled;save()}
 function ddnsFields(){
  const active=ddnsOn();
  return {ddnsx_msg:[active?'Simulated update successful (demo)':'Service disabled','','',''],ddnsx_last:[active?'Simulated update — no request sent':'','','',''],ddnsx_wanip:'198.51.100.42',ddnsx2_wanip:'0.0.0.0',ddnsx3_wanip:'0.0.0.0',ddnsx4_wanip:'0.0.0.0',ddnsx0_ip_get:'wan',ddnsx1_ip_get:'wan',ddnsx2_ip_get:'wan',ddnsx3_ip_get:'wan'};
 }
 window.FTDemoServices={vpnOn,setVpn,setUnit,vpnUnits,ddnsOn,setDdns,ddnsFields};
})();
