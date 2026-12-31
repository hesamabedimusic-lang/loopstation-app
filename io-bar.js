/* "interface & mixer" (built by /assets/io-panel.js) lives in one thin bar, closed on every load */
(()=>{
/* listen to whatever the tool sends to the speakers, so the lamps can show its level */
const taps=[],connect=AudioNode.prototype.connect;
AudioNode.prototype.connect=function(to,...rest){
  if(to&&to===this.context.destination){
    let t=taps.find(a=>a.context===this.context);
    if(!t){t=this.context.createAnalyser();t.fftSize=1024;taps.push(t)}
    connect.call(this,t);
  }
  return connect.call(this,to,...rest);
};
addEventListener('DOMContentLoaded',()=>{
  const bar=document.createElement('details');bar.id='iobar';
  bar.innerHTML='<summary><span id="iolamps"></span>interface &amp; mixer</summary>';
  const head=document.querySelector('header:not(.site-header)');
  head?head.after(bar):(document.querySelector('main')||document.body).prepend(bar);
  const lamps=bar.querySelector('#iolamps');
  ['214,122,128','204,190,112','112,186,130','112,186,210','170,140,208'].forEach(c=>{const l=document.createElement('i');l.style.setProperty('--c',c);lamps.append(l)});
  bar.firstChild.addEventListener('click',()=>setTimeout(()=>bar.firstChild.blur()));
  const grid=document.querySelector('main > .grid');if(grid)document.getElementById('unit').before(grid);
  const title=/interface\s*&\s*mixer/i,help=/log\s*&\s*help/i;
  function claim(){
    let el=[...document.body.querySelectorAll('*')].find(e=>!bar.contains(e)&&!/^(SCRIPT|STYLE)$/.test(e.tagName)&&title.test(e.textContent)&&![...e.children].some(k=>title.test(k.textContent)));
    while(el&&!help.test(el.textContent))el=el.parentElement;
    if(!el||el===document.body||el.contains(bar))return false;
    bar.append(el);return true;
  }
  if(!claim()){const watch=new MutationObserver(()=>{if(claim())watch.disconnect()});watch.observe(document.body,{childList:true,subtree:true})}
  const buf=new Float32Array(1024);let held=0;
  (function draw(){
    requestAnimationFrame(draw);
    let peak=0;for(const a of taps){a.getFloatTimeDomainData(buf);for(const x of buf)peak=Math.max(peak,Math.abs(x))}
    held=Math.max(1+20*Math.log10(peak||1e-6)/48,held-.02,0);
    [...lamps.children].forEach((l,i)=>l.classList.toggle('lit',held*5>i+.25));
  })();
  requestAnimationFrame(()=>dispatchEvent(new Event('resize')));
});
})();
