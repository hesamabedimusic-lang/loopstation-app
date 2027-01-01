/* Jazz and hip hop kits as E-Percussion presets. Synthesized live, no samples. */
(()=>{
let buf,bus,tune=1,len=1,bright=1,reg=1;const loops={};
const hz=f=>Math.min(18000,f*tune*reg);
const env=(v,dec,to=bus,at=0)=>{const g=C.createGain(),t=C.currentTime+at;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.002);g.gain.exponentialRampToValueAtTime(.0001,t+dec*len);g.connect(to);return g};
function mode(f,v,dec,drop=1,type='sine',to){const o=C.createOscillator(),t=C.currentTime;o.type=type;o.frequency.setValueAtTime(hz(f)*drop,t);o.frequency.exponentialRampToValueAtTime(hz(f),t+.05);o.connect(env(v,dec,to));o.start();o.stop(t+dec*len+.05)}
function noise(type,f,Q,v,dec,at=0){const s=C.createBufferSource(),b=C.createBiquadFilter(),t=C.currentTime+at;s.buffer=buf;b.type=type;b.frequency.value=Math.min(18000,hz(f)*bright);b.Q.value=Q;s.connect(b);b.connect(env(v,dec,bus,at));s.start(t,Math.random());s.stop(t+dec*len+.05)}
const skin=(f,v,dec)=>[1,1.59,2.14,2.3,2.65,2.92].forEach((r,i)=>mode(f*r*(1+Math.random()*.006),v*.5*(i?v*bright/(i+1):1),dec/(1+i*.6),1+v*.08));
const metal=(f,v,dec,n)=>{for(let i=0;i<n;i++)mode(f*(1+i*.73+Math.random()*.02)*(1+i%3*.11),v*bright/(n*.6),dec*(1-i/(n*1.5)))};
const kick=v=>{skin(62,v,.55);noise('lowpass',900,1,v*.3,.03)},snare=v=>{skin(190,v*.7,.22);noise('highpass',2200,.7,v*.5,.2)};
const brush=(v,d=.45)=>{noise('bandpass',3200,.6,v*.5,d);for(let i=0;i<5;i++)noise('highpass',4000,1,v*.12,.04,i*.028)};
const tom=f=>v=>skin(f,v,.7),ride=(v,d=2.4)=>{metal(410,v*.35,d,14);noise('highpass',7000,1,v*.12,d/2)};
const rim=v=>{mode(440,v*.5,.07,1,'triangle');mode(1710,v*.3,.04)},hat=(v,d)=>{metal(540,v*.2,d,9);noise('highpass',8000,1,v*.3,d)};
const sub=(f,v,d,drop=3.5)=>{const s=C.createWaveShaper();s.curve=Float32Array.from({length:257},(_,i)=>Math.tanh((i/128-1)*(1+v*2)));s.connect(bus);mode(f,v*.8,d,drop,'sine',s)};
const punch=v=>{mode(52,v,.35,5);noise('lowpass',3000,1,v*.35,.015)},hsn=v=>{mode(200,v*.5,.14,1.6,'triangle');noise('bandpass',2600,.8,v*.9,.19)};
const clap=v=>[0,.011,.023,.035].forEach((a,i)=>noise('bandpass',1300,1.2,v*.9,i<3?.03:.22,a));
const tick=(v,d,f=8500)=>noise('highpass',f,1,v*.5,d);
const after=(fn,...ms)=>v=>ms.forEach((m,i)=>setTimeout(()=>fn(v*(i<ms.length-1?.4:1)),m));
/* [label, sound, repeats per beat while held] in the order of the pad ids below */
const IDS='dum low tone mid ka tek rimtek slap snap sweep btap mute bend flick pelang ghost rub shell shellroll crossroll four glass rumble rimtrill trill'.split(' ');
const KITS={'Jazz drums':[
['Kick',kick],['Low tom',tom(82)],['Mid tom',tom(120)],['High tom',tom(165)],['Snare',snare],['Ride',ride],['Ride bell',v=>metal(880,v*.5,1.8,7)],['Rim shot',v=>{snare(v);rim(v)}],['Foot hat',v=>hat(v,.07)],
['Brush sweep',v=>brush(v,.8)],['Brush tap',v=>brush(v,.12)],['Muted snare',v=>skin(190,v*.6,.06)],['Flam',after(snare,0,32)],['Cross stick',rim],['Drag',after(snare,0,45,90)],['Ghost note',v=>snare(v*.25)],
['Brush stir',v=>brush(v*.6,.5),2],['Shell tap',v=>mode(330,v*.6,.09,1,'triangle')],['Open hat',v=>hat(v,.7)],['Crash',v=>{metal(300,v*.45,3,16);noise('highpass',4500,.7,v*.35,1.8)}],['Kick and ride',v=>{kick(v);ride(v)}],['Ride pattern',v=>ride(v*.6,1),3],['Tom roll',v=>skin(90+Math.random()*80,v*.6,.4),6],['Buzz roll',v=>snare(v*.35),10],['Press roll',v=>snare(v*.5),7]],
'Hip hop drums':[
['808 low',v=>sub(43.65,v,1.6)],['808 third',v=>sub(51.9,v,1.4)],['808 fifth',v=>sub(65.4,v,1.2)],['Punch kick',punch],['Snare',hsn],['Closed hat',v=>tick(v,.045)],['Rim',v=>mode(1650,v*.6,.045,1.3,'triangle')],['Clap',clap],['Snap',v=>{noise('bandpass',2400,3,v*1.4,.06);noise('highpass',5000,1,v*.3,.02)}],
['808 slide',v=>sub(43.65,v,1.5,.5)],['Soft kick',v=>mode(55,v*.8,.3,2)],['Short 808',v=>sub(43.65,v,.22)],['Snare flam',after(hsn,0,28)],['Open hat',v=>tick(v,.4,7500)],['Kick double',after(punch,0,110)],['Ghost snare',v=>hsn(v*.25)],
['Hat triplets',v=>tick(v,.03),3],['Perc block',v=>mode(820,v*.6,.08,1.2,'triangle')],['Hat 32nds',v=>tick(v*.8,.025),8],['Reverse swell',v=>[0,1,2,3,4,5].forEach(i=>noise('highpass',6000,1,v*.07*(i+1),.08,i*.06))],['Layered hit',v=>{clap(v);hsn(v);punch(v)}],['Cowbell',v=>{mode(540,v*.3,.3,1,'square');mode(800,v*.3,.3,1,'square')}],['808 pulse',v=>sub(43.65,v,.25),2],['Snare roll',v=>hsn(v*.45),8],['Hat 16ths',v=>tick(v,.035),4]]};
const kit=()=>isDrum()&&KITS[$('#preset').value];
const was={list,idFor,sound:EDrum.sound,down:EDrum.down,up:EDrum.up,knobs:[...KNOBS]};
EDrum.names.push(...Object.keys(KITS));
/* drum knobs, placed after every existing knob so learned assignments stay put */
const panel=document.createElement('section');panel.className='pn bar';panel.hidden=true;
[...document.querySelectorAll('.k')].pop().closest('.pn,section,div').after(panel);
[['Drum tune',.5,n=>tune=2**(n*2-1)],['Drum decay',.5,n=>len=4**(n-.5)],['Drum tone',.5,n=>bright=4**(n-.5)],['Drum level',.7,n=>bus&&(bus.gain.value=n*1.4)]].forEach(k=>knob(panel,...k));
EDrum.sound=name=>{const k=KITS[name];panel.hidden=!k;
 KNOBS.splice(0,8,...(k?['Drum tune','Drum decay','Drum tone','Drum level','Drive','Echo','Reverb','Master']:was.knobs));
 if(!k)return was.sound(name);
 if(!bus){bus=C.createGain();bus.gain.value=knobEl('Drum level').ariaValueNow/100*1.4;bus.connect(src);buf=C.createBuffer(1,C.sampleRate*3,C.sampleRate);const d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}};
EDrum.down=(id,v)=>{const k=kit();if(!k)return was.down(id,v);const p=k[IDS.indexOf(id)];if(!p||!bus)return;
 const r=reg;reg=1;const go=()=>{const old=reg;reg=r;p[1](v);reg=old};go();clearInterval(loops[id]);if(p[2])loops[id]=setInterval(go,60000/bpm/p[2])};
EDrum.up=id=>{clearInterval(loops[id]);was.up(id)};
window.list=()=>{const k=kit();return was.list().map(p=>{const q=k&&k[IDS.indexOf(p[0])];return q?[p[0],p[1],q[0],!!q[2],...p.slice(4)]:p})};
/* keys outside C3 to C5 play lower or higher tunings of the same strokes */
window.idFor=(ch,n)=>{reg=kit()&&ch!==9?2**((n<48?-Math.ceil((48-n)/12):n>72?Math.ceil((n-72)/12):0)*5/12):1;return was.idFor(ch,n)};
})();
