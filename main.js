const {app,BrowserWindow,Menu,systemPreferences}=require('electron');
app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');
app.whenReady().then(async()=>{
  await systemPreferences.askForMediaAccess('microphone');
  const w=new BrowserWindow({width:1280,height:860,backgroundColor:'#02040a',title:'Loopstation',webPreferences:{backgroundThrottling:false}});
  w.loadFile('index.html');
  // website links have no page to open inside the app
  w.webContents.on('will-navigate',e=>e.preventDefault());
  w.webContents.setWindowOpenHandler(({frameName})=>frameName.startsWith('lp-')?{action:'allow',overrideBrowserWindowOptions:{backgroundColor:'#04060d'}}:{action:'deny'});
  w.on('closed',()=>app.quit());
  const plug=(label,id)=>({label,click:()=>w.webContents.executeJavaScript(`lpPlugin('${id}')`,true)});
  Menu.setApplicationMenu(Menu.buildFromTemplate([{role:'appMenu'},{role:'editMenu'},{role:'viewMenu'},{label:'Plug-ins',submenu:[plug('Modeled drums','drums'),plug('Sound map','map')]},{role:'windowMenu'}]));
  w.webContents.on('did-finish-load',()=>w.webContents.insertCSS('#sitenav,.back{display:none!important}body::after{content:"Hesam Abedi  \\00a9 2026";display:block;text-align:center;padding:12px;font-size:12px;color:#7b889b}'));
});
app.on('window-all-closed',()=>app.quit());
