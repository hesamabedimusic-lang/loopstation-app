/* shared mixer + interface panel. load in <head>, before the instrument's own scripts. */
(() => {
  const Base = window.AudioContext || window.webkitAudioContext;
  if (!Base || window.__io) return;
  window.__io = true;
  const chains = [];
  let volume = 1, sink = '', keys = '', onKeys = () => {};
  const connect = AudioNode.prototype.connect, disconnect = AudioNode.prototype.disconnect;
  const route = (node, args) => { const c = chains.find(x => x.ctx.destination === args[0]); if (c && node !== c.gain) args[0] = c.gain; return args; };
  AudioNode.prototype.connect = function (...a) { return connect.apply(this, route(this, a)); };
  AudioNode.prototype.disconnect = function (...a) { return disconnect.apply(this, route(this, a)); };
  window.AudioContext = window.webkitAudioContext = class extends Base {
    constructor(...a) {
      super(...a);
      const gain = this.createGain(), meter = this.createAnalyser();
      gain.gain.value = volume; connect.call(gain, this.destination); connect.call(gain, meter);
      chains.push({ ctx: this, gain, meter });
      if (sink && this.setSinkId) this.setSinkId(sink).catch(() => {});
    }
  };
  // midi filter and lamp, for tools that use onmidimessage
  const proto = window.MIDIInput && MIDIInput.prototype;
  const desc = proto && Object.getOwnPropertyDescriptor(proto, 'onmidimessage');
  if (desc) Object.defineProperty(proto, 'onmidimessage', { configurable: true, get: desc.get, set(fn) {
    desc.set.call(this, fn && (e => {
      const [s, , v] = e.data, on = (s & 240) === 144 && v > 0, off = (s & 240) === 128 || ((s & 240) === 144 && !v);
      if (keys && this.id !== keys && !off) return;
      if (on) onKeys(this.name);
      fn.call(this, e);
    }));
  } });

  function build() {
    const host = document.createElement('div');
    host.style.cssText = 'position:relative;z-index:8'; // stay above animated backgrounds
    (document.querySelector('main') || document.body).after(host);
    const root = host.attachShadow({ mode: 'open' });
    const colors = ['#d98c97', '#dcbd7c', '#7fc6a0', '#7fb4d6', '#ae98d6'];
    root.innerHTML = `<style>
      section{max-width:760px;margin:24px auto;padding:12px 16px;border-block:1px solid rgba(120,150,210,.2);color:#c0bcb4;background:#050609;font:14px "EB Garamond",Georgia,serif;text-transform:lowercase}
      .r{display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center;margin:6px 0}
      i{display:inline-block;width:6px;height:6px;border-radius:50%;margin-right:4px;background:var(--c);opacity:.2}
      i.on{opacity:1;box-shadow:0 0 6px var(--c)}
      select,button{font:inherit;text-transform:lowercase;color:inherit;background:#050609;border:0;border-bottom:1px solid rgba(120,150,210,.3);max-width:170px;cursor:pointer}
      input{width:90px;accent-color:#9ab6dc;vertical-align:middle}
      pre{height:80px;overflow:auto;font-size:11px;white-space:pre-wrap}
    </style><section aria-label="interface and mixer">
      <div class="r"><span style="flex:1">${colors.map(c => `<i class="on" style="--c:${c}"></i>`).join('')} interface &amp; mixer</span>
        <span><i id="run" style="--c:#7fb4d6"></i>audio</span><span><i id="midi" style="--c:#ae98d6"></i>midi</span><button id="find">find devices</button></div>
      <div class="r"><label>in <select id="in"><option value="">input off</option></select></label><span id="min" role="img" aria-label="input level"></span></div>
      <div class="r"><label>out <select id="out"><option value="">default output</option></select></label><span id="mout" role="img" aria-label="output level"></span>
        <label>volume <input id="vol" type="range" min="0" max="1" step="0.01" value="1"></label></div>
      <div class="r"><label>keys <select id="keys"><option value="">all midi devices</option></select></label></div>
      <details><summary>log &amp; help</summary><pre id="log" role="log"></pre>
        <p>check that your computer plays through your interface, then press find devices. a condenser mic needs 48v phantom power. input only lights the lamps.</p></details>
    </section>`;
    const $ = id => root.getElementById(id);
    const log = m => { $('log').textContent = ($('log').textContent + m + '\n').slice(-4000); };
    let midi, stream, inCtx, inMeter, blink, req = 0;
    const save = (k, v) => { try { localStorage.setItem('io-' + k, v); } catch {} };
    const done = {};
    function fill(sel, list, first) {
      const keep = sel.value;
      sel.replaceChildren(new Option(first, ''), ...list.map(d => new Option(d.label || d.name, d.deviceId || d.id)));
      if ([...sel.options].some(o => o.value === keep)) sel.value = keep;
    }
    async function refresh() {
      if (midi) fill($('keys'), [...midi.inputs.values()], 'all midi devices');
      if (!navigator.mediaDevices) return;
      const all = await navigator.mediaDevices.enumerateDevices();
      const pick = k => all.filter(d => d.kind === k && d.deviceId && d.deviceId !== 'default');
      fill($('in'), pick('audioinput'), 'input off');
      fill($('out'), pick('audiooutput'), 'default output');
      for (const id of ['in', 'out']) {
        const sel = $(id);
        if (done[id] || sel.options.length < 2) continue;
        let saved = null; try { saved = localStorage.getItem('io-' + id); } catch {}
        const hit = [...sel.options].find(o => saved !== null ? o.text === saved : /saffire/i.test(o.text));
        if (hit) { done[id] = true; if (hit.value) { sel.value = hit.value; apply[id](); } }
      }
    }
    const apply = {
      async in() {
        const me = ++req, id = $('in').value;
        stream?.getTracks().forEach(t => t.stop()); inCtx?.close(); stream = inCtx = inMeter = null;
        if (!id) return;
        try {
          const st = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: { exact: id }, echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
          if (me !== req) return st.getTracks().forEach(t => t.stop());
          stream = st; inCtx = new Base(); inMeter = inCtx.createAnalyser();
          connect.call(inCtx.createMediaStreamSource(st), inMeter); // meter only, no feedback
        } catch (e) { log('input failed: ' + e.message); }
      },
      async out() {
        sink = $('out').value;
        for (const { ctx } of chains) {
          if (!ctx.setSinkId) return log('this browser cannot switch outputs. use system sound settings.');
          try { await ctx.setSinkId(sink); } catch (e) { log('output failed: ' + e.message); }
        }
      }
    };
    for (const id of ['in', 'out']) $(id).onchange = () => { done[id] = true; save(id, $(id).selectedOptions[0].text); apply[id](); };
    $('keys').onchange = () => keys = $('keys').value;
    $('vol').oninput = () => { volume = +$('vol').value; chains.forEach(c => c.gain.gain.value = volume); };
  const knob = inp => {
    const k = document.createElement('span'), line = document.createElement('b');
    k.style.cssText = 'display:inline-block;position:relative;width:26px;height:26px;border-radius:50%;border:1px solid #6b7590;vertical-align:middle;margin-left:6px;cursor:ns-resize;touch-action:none';
    line.style.cssText = 'position:absolute;left:11px;top:2px;width:2px;height:10px;background:#9ab6dc;transform-origin:1px 10px';
    k.append(line); inp.after(k);
    inp.style.cssText = 'position:absolute;opacity:0;width:1px';
    const turn = () => line.style.transform = 'rotate(' + (inp.value * 270 - 135) + 'deg)';
    const set = v => { inp.value = Math.min(1, Math.max(0, v)); inp.dispatchEvent(new Event('input')); };
    let y = null, v0 = 0;
    k.onpointerdown = e => { e.preventDefault(); k.setPointerCapture(e.pointerId); y = e.clientY; v0 = +inp.value; };
    k.onpointermove = e => { if (y !== null) set(v0 + (y - e.clientY) / 120); };
    k.onpointerup = k.onpointercancel = () => y = null;
    k.ondblclick = () => set(1);
    inp.addEventListener('input', turn);
    inp.onfocus = () => k.style.outline = '1px solid #e8edf5';
    inp.onblur = () => k.style.outline = '';
    turn();
  };
  knob($('vol'));
    $('find').onclick = async () => {
      chains.forEach(c => c.ctx.resume()); inCtx?.resume();
      try { (await navigator.mediaDevices.getUserMedia({ audio: true })).getTracks().forEach(t => t.stop()); } catch { log('no microphone permission.'); }
      try { if (!midi) { midi = await navigator.requestMIDIAccess(); midi.addEventListener('statechange', refresh); } } catch { log('midi not available.'); }
      await refresh();
    };
    const flash = () => { $('midi').classList.add('on'); clearTimeout(blink); blink = setTimeout(() => $('midi').classList.remove('on'), 120); };
    onKeys = name => { flash(); log('note from ' + name); };
    for (const id of ['min', 'mout']) $(id).innerHTML = [2, 2, 2, 2, 2, 1, 1, 0].map(n => `<i style="--c:${colors[n]}"></i>`).join('');
    const data = new Float32Array(2048);
    const level = an => { if (!an) return -60; an.getFloatTimeDomainData(data); let p = 0; for (const v of data) p = Math.max(p, Math.abs(v)); return 20 * Math.log10(p || .001); };
    const lamps = (id, db) => [...$(id).children].forEach((d, i) => d.classList.toggle('on', db > [-50, -40, -32, -24, -18, -12, -6, -1][i]));
    setInterval(() => {
      lamps('min', level(inMeter)); lamps('mout', Math.max(-60, ...chains.map(c => level(c.meter))));
      $('run').classList.toggle('on', chains.some(c => c.ctx.state === 'running'));
    }, 100);
    navigator.mediaDevices?.addEventListener('devicechange', refresh);
    refresh();
  }
  addEventListener('DOMContentLoaded', build);
})();
