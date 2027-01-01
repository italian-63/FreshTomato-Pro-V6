/* R21: local UI preference only. Loaded synchronously before GUI resources. */
(function(){
 'use strict';
 const KEY='ft-demo-ui-theme';
 const available=Object.freeze(['italian63','default','usbred','red','black','blue','bluegreen','bluegreen2','brown','cyan','olive','pumpkin','asus','rtn66u','asusred','linksysred','at-dark','at-red','at-blue','at-green']);
 const valid=v=>available.includes(v);
 let theme='italian63';
 try{const saved=localStorage.getItem(KEY);if(valid(saved))theme=saved;}catch(e){}
 const pro=theme==='italian63';
 if(window.nvram)window.nvram.web_css=theme;
 document.documentElement.dataset.ftUiTheme=theme;
 function save(next){
  if(!valid(next))return false;
  try{localStorage.setItem(KEY,next);return localStorage.getItem(KEY)===next;}catch(e){return false;}
 }
 const root=document.currentScript;
 if(root?.dataset.proStyle){
  const href=pro?root.dataset.proStyle:theme+'.css';
  // All paths here are fixed build-time assets or values from the allowlist.
  document.write('<link rel="stylesheet" type="text/css" href="'+href+'"'+(root.dataset.guiId?' id="guicss"':'')+'>');
  document.write('<link rel="stylesheet" href="pro-settings-search.css?v=34">');
  document.write('<script src="pro-settings-index.js?v=34"><\/script><script src="pro-settings-search.js?v=34"><\/script>');
  if(pro&&root.dataset.demoStyle)document.write('<link rel="stylesheet" href="demo.css?v=10">');
  if(!pro)document.write('<link rel="stylesheet" href="demo-classic.css?v=21">');
 }
 function proScript(file){
  if(pro&&['italian63.js?v=35','italian63-overview.js?v=35','italian63.js?v=34','italian63-overview.js?v=34','italian63.js?v=20','italian63-overview.js?v=20','italian63-overview.js?v=22','italian63-overview.js?v=23','italian63-overview.js?v=24','italian63-overview.js?v=25','italian63-overview.js?v=26','italian63-overview.js?v=27','italian63-overview.js?v=31','italian63-overview.js?v=31h'].includes(file))
   document.write('<script src="'+file+'"><\/script>');
 }
 window.FTDemoTheme=Object.freeze({theme,pro,available,valid,save,proScript});
})();
