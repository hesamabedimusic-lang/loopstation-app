addEventListener('DOMContentLoaded',()=>{
const make=(h)=>{const e=document.createElement('section');e.className='pn';e.innerHTML=h;return e};
const panes={drums:make(`<h2>Modeled drums</h2><div id="kp" style="display:flex;flex-wrap:wrap;gap:6px"></div>
<label>Low to high <input id="kt" type="range" min="-12" max="12" value="0"></label><p>Tap near the top of a pad for soft, near the bottom for hard.</p>
`),map:make(`<h2>Sound map</h2><div id="kl" style="display:flex;flex-wrap:wrap;gap:10px"></div>
<canvas id="km" width="960" height="360" style="width:100%;background:var(--bg)"></canvas><p id="kn">Play or loop something. White marks where sounds meet.</p><button id="ks">Save meetings (CSV)</button>`)},wins={};
const box={querySelector:s=>panes.drums.querySelector(s)||panes.map.querySelector(s)};
function plug(id){if(wins[id]&&!wins[id].closed)return wins[id].focus();
 const w=open('','lp-'+id,id==='map'?'width=1000,height=620':'width=620,height=520');if(!w)return;wins[id]=w;
 const d=w.document;d.head.innerHTML='';d.body.innerHTML='';d.title=id==='map'?'Loopstation: sound map':'Loopstation: modeled drums';
 document.querySelectorAll('style,link[rel=stylesheet]').forEach(n=>d.head.append(d.importNode(n,true)));
 d.body.style.padding='12px';d.body.append(d.adoptNode(panes[id]));if(id==='map')init()}
window.lpPlugin=plug;
addEventListener('beforeunload',()=>Object.values(wins).forEach(w=>w.close()));
const bar=document.createElement('nav');bar.setAttribute('aria-label','Plug-ins');
bar.style.cssText='position:fixed;right:12px;bottom:6px;display:flex;align-items:center;padding:2px 14px;width:180px;justify-content:center;background:#070b17;border:1px solid var(--ln);border-radius:9px;z-index:20';
[['drums','Modeled drums','#a8878c'],['map','Sound map','#849caf']].forEach(([id,n,c],i)=>{const t=document.createElement('button');t.title=n;t.setAttribute('aria-label',n);
 t.style.cssText=`width:14px;height:14px;padding:0;border:0;border-radius:50%;background:${c};margin-left:${i?-4:0}px`;t.onclick=()=>plug(id);bar.append(t)});
document.body.append(bar);
const q=s=>box.querySelector(s);let out,direct,noiseBuf,an,log=[],t0=0,ready;
const names=['Track 1','Track 2','Track 3','Track 4','Track 5','Track 6','Live input','Drums'];
const col=['#a8878c','#a99a85','#a5a487','#8aa193','#84a0a4','#849caf','#968fab','#a58c9f'];
q('#kl').innerHTML=names.map((n,i)=>`<span style="color:${col[i]}">■ ${n}</span>`).join('');
async function init(){await start();if(!ready)ready=(()=>{
 out=C.createGain();direct=C.createGain();out.connect(fx.f);out.connect(direct);direct.connect(fx.master);
 noiseBuf=C.createBuffer(1,C.sampleRate*3,C.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 an=[...fx.tr.map(t=>t.lp),src,out].map(n=>{const a=C.createAnalyser();a.fftSize=8192;a.smoothingTimeConstant=.6;n.connect(a);return a});
 t0=C.currentTime;setInterval(map,50);return true})()}
const env=(v,dec,to=out,at=0)=>{const g=C.createGain(),t=C.currentTime+at;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.002);g.gain.exponentialRampToValueAtTime(.0001,t+dec);g.connect(to);return g};
/* one resonant mode; drop = pitch fall at the strike */
function mode(f,v,dec,drop=1,type='sine',to){const o=C.createOscillator(),t=C.currentTime;o.type=type;o.frequency.setValueAtTime(f*drop,t);o.frequency.exponentialRampToValueAtTime(f,t+.05);o.connect(env(v,dec,to));o.start();o.stop(t+dec+.05)}
function noise(type,f,Q,v,dec,at=0){const s=C.createBufferSource(),b=C.createBiquadFilter(),t=C.currentTime+at;s.buffer=noiseBuf;b.type=type;b.frequency.value=f;b.Q.value=Q;s.connect(b);b.connect(env(v,dec,out,at));s.start(t,Math.random());s.stop(t+dec+.05)}
/* struck membrane: circular-head mode ratios; harder hits excite upper modes and vary each time */
const skin=(f,v,dec)=>[1,1.59,2.14,2.3,2.65,2.92].forEach((r,i)=>mode(f*r*(1+Math.random()*.006),v*.5*(i?v/(i+1):1),dec/(1+i*.6),1+v*.08));
const metal=(f,v,dec,n)=>{for(let i=0;i<n;i++)mode(f*(1+i*.73+Math.random()*.02)*(1+i%3*.11),v/(n*.6),dec*(1-i/(n*1.5)))};
const KITS={Jazz:{
 Kick:(v,k)=>{skin(62*k,v,.55);noise('lowpass',900,1,v*.3,.03)},
 Snare:(v,k)=>{skin(190*k,v*.7,.22);noise('highpass',2200*k,.7,v*.5,.2)},
 Brush:(v,k)=>{noise('bandpass',3200*k,.6,v*.5,.45);for(let i=0;i<5;i++)noise('highpass',4000,1,v*.12,.04,i*.028)},
 'Rim click':(v,k)=>{mode(440*k,v*.5,.07,1,'triangle');mode(1710*k,v*.3,.04)},
 Tom:(v,k)=>skin(105*k,v,.7),
 Ride:(v,k)=>{metal(410*k,v*.35,2.4,14);noise('highpass',7000,1,v*.12,1.2)},
 'Ride bell':(v,k)=>metal(880*k,v*.5,1.8,7),
 'Foot hat':(v,k)=>{metal(540*k,v*.2,.07,9);noise('highpass',8000,1,v*.3,.06)}},
'Hip hop':{
 '808 low':(v,k)=>{const s=C.createWaveShaper();s.curve=Float32Array.from({length:257},(_,i)=>Math.tanh((i/128-1)*(1+v*2)));s.connect(out);mode(43.65*k,v*.8,1.6,3.5,'sine',s)},
 'Punch kick':(v,k)=>{mode(52*k,v,.35,5);noise('lowpass',3000,1,v*.35,.015)},
 Snare:(v,k)=>{mode(200*k,v*.5,.14,1.6,'triangle');noise('bandpass',2600*k,.8,v*.9,.19)},
 Clap:(v,k)=>[0,.011,.023,.035].forEach((a,i)=>noise('bandpass',1300*k,1.2,v*.9,i<3?.03:.22,a)),
 Rim:(v,k)=>mode(1650*k,v*.6,.045,1.3,'triangle'),
 'Closed hat':(v,k)=>noise('highpass',8500*k,1,v*.5,.045),
 'Hat roll':(v,k)=>{for(let i=0;i<6;i++)noise('highpass',(8000+i*300)*k,1,v*.4,.03,i*30/bpm/6)},
 'Open hat':(v,k)=>noise('highpass',7500*k,1,v*.45,.4)}};
for(const kit in KITS){const h=document.createElement('h2');h.textContent=kit;h.style.width='100%';q('#kp').append(h);
 for(const n in KITS[kit]){const b=document.createElement('button');b.textContent=n;b.style.cssText='flex:1 1 100px;min-height:56px;touch-action:none';
  const hit=async v=>{await init();direct.gain.value=fx.mon.gain.value?0:1;KITS[kit][n](v,2**(q('#kt').value/12))};
  b.onpointerdown=e=>{const r=b.getBoundingClientRect();hit(.3+.7*(e.clientY-r.top)/r.height)};b.onclick=e=>e.detail||hit(.8);q('#kp').append(b)}}
const cv=q('#km'),x=cv.getContext('2d'),N=96,W=cv.width/N,NOTE='C C# D D# E F F# G G# A A# B'.split(' ');
const hz=i=>30*(16000/30)**(i/N),note=f=>{const m=Math.round(69+12*Math.log2(f/440));return NOTE[m%12]+(Math.floor(m/12)-1)};
function map(){const spec=an.map(a=>{const d=new Float32Array(a.frequencyBinCount);a.getFloatFrequencyData(d);return d}),bw=C.sampleRate/8192;
 x.drawImage(cv,0,3);x.clearRect(0,0,cv.width,3);let best;
 for(let i=0;i<N;i++){const lo=Math.floor(hz(i)/bw),hi=Math.max(lo+1,Math.floor(hz(i+1)/bw));
  const p=spec.map((d,s)=>[Math.max(...d.subarray(lo,hi)),s]).filter(a=>a[0]>-65).sort((a,b)=>b[0]-a[0]);
  if(!p.length)continue;const meet=p[1]&&p[0][0]-p[1][0]<12;
  x.globalAlpha=Math.min(1,(p[0][0]+70)/40);x.fillStyle=meet?'#e6e8ec':col[p[0][1]];x.fillRect(i*W,0,W-1,3);
  if(meet&&(!best||p[1][0]>best.l))best={l:p[1][0],f:hz(i+.5),a:names[p[0][1]],b:names[p[1][1]]}}
 x.globalAlpha=1;
 if(best){const f=Math.round(best.f);q('#kn').textContent=`${best.a} meets ${best.b} near ${f} Hz (about ${note(f)})`;log.push([(C.currentTime-t0).toFixed(2),f,note(f),best.a,best.b])}}
q('#ks').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['seconds,hz,note,sound_a,sound_b\n'+log.join('\n')],{type:'text/csv'}));a.download='meetings.csv';a.click()};
q('#km').onclick=init;
});
