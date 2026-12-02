/* Marcus Wedding Studio: UI sounds + skeleton loaders.
   - Sounds are synthesised in the browser (Web Audio), so there are no audio files to load.
     Every cue is a soft glass-like bell run through a gentle low-pass filter, a compressor and a small room reverb.
   - SFX.play("tap" | "toggleOn" | "toggleOff" | "success" | "error" | "notify") plays a cue from any script.
   - The Sounds button (saved as localStorage "sound") mutes everything.
   - Skeletons: images, film thumbnails, the film player, collab logos, tool pictures and the 3D hero
     show a soft shimmer until they are ready. The look lives in css/site.css (search "Skeleton loaders"). */
(()=>{
"use strict";

/* ================= Sounds ================= */
const AC=window.AudioContext||window.webkitAudioContext;
let ctx=null,dry=null,verb=null;
const last={};
const enabled=()=>{try{return localStorage.getItem("sound")!=="off"}catch(e){return true}};

/* A short, warm room: decaying noise, softened, built once */
const room=c=>{const n=Math.floor(c.sampleRate*1.5),b=c.createBuffer(2,n,c.sampleRate);
 for(let k=0;k<2;k++){const d=b.getChannelData(k);let s=0;for(let i=0;i<n;i++){s+=((Math.random()*2-1)-s)*.3;d[i]=s*Math.pow(1-i/n,2.8)}}
 return b};

const boot=()=>{
 if(ctx||!AC)return ctx;
 ctx=new AC({latencyHint:"interactive"});
 const comp=ctx.createDynamicsCompressor();
 comp.threshold.value=-20;comp.knee.value=18;comp.ratio.value=3;comp.attack.value=.004;comp.release.value=.18;
 const out=ctx.createGain();out.gain.value=.9;
 const tone=ctx.createBiquadFilter();tone.type="lowpass";tone.frequency.value=6800;tone.Q.value=.4;
 verb=ctx.createConvolver();verb.buffer=room(ctx);
 const wet=ctx.createGain();wet.gain.value=.4;
 dry=tone;tone.connect(comp);verb.connect(wet);wet.connect(comp);comp.connect(out);out.connect(ctx.destination);
 return ctx};

/* One note: a stack of partials, each with its own soft envelope.
   o = {f: pitch Hz, at: start delay s, vol, dur: s, send: reverb 0-1, type, glide, atk, parts: [[multiple, level, decay], ...]} */
const voice=o=>{
 const t=ctx.currentTime+(o.at||0),dur=o.dur||.3,vol=o.vol||.06,atk=o.atk||.005;
 const mix=ctx.createGain(),send=ctx.createGain();
 send.gain.value=o.send||0;mix.connect(dry);mix.connect(send);send.connect(verb);
 (o.parts||[[1,1,1]]).forEach(([m,v,d])=>{
  const os=ctx.createOscillator(),g=ctx.createGain(),end=t+dur*d;
  os.type=o.type||"sine";
  os.frequency.setValueAtTime(o.f*m,t);
  if(o.glide)os.frequency.exponentialRampToValueAtTime(o.f*m*o.glide,t+Math.min(dur*.7,.08));
  os.detune.value=(Math.random()*2-1)*4;           /* a few cents of life, so repeats never sound mechanical */
  g.gain.setValueAtTime(.0001,t);
  g.gain.exponentialRampToValueAtTime(Math.max(.0002,vol*v),t+atk);
  g.gain.exponentialRampToValueAtTime(.0001,end);
  os.connect(g);g.connect(mix);os.start(t);os.stop(end+.05)})};

/* Glass-bell partials: a clean fundamental with a quiet octave and two shimmering overtones */
const BELL=[[1,1,1],[2,.26,.55],[2.76,.09,.22],[5.4,.035,.1]];
const bell=(f,at,vol,dur,send)=>voice({f,at,vol,dur,send,parts:BELL});
const soft=(f,at,vol,dur,send)=>voice({f,at,vol,dur,send,type:"triangle",atk:.012,parts:[[1,1,1],[2,.1,.5]]});

const CUES={
 /* the everyday tap: a soft, rounded click (higher on buttons and links, lower elsewhere) */
 tap:hi=>voice({f:hi?880:560,vol:.075,dur:.11,glide:.62,send:.05,atk:.004,parts:[[1,1,1],[2,.16,.4]]}),
 /* switched on: two quick notes rising a fifth */
 toggleOn:()=>{bell(783.99,0,.05,.24,.14);bell(1174.66,.06,.055,.34,.2)},
 /* switched off: lower, quieter, falling */
 toggleOff:()=>{bell(659.25,0,.04,.22,.1);bell(440,.06,.036,.3,.1)},
 /* done: an unhurried rising arpeggio that rings out in the room */
 success:()=>{[523.25,659.25,783.99,1046.5].forEach((f,i)=>bell(f,i*.085,.055+(i===3?.02:0),.7+i*.12,.38));
  bell(1318.51,.36,.022,1,.5)},
 /* didn't work: two rounded, low notes falling a minor third. Gentle, never a buzzer. */
 error:()=>{soft(392,0,.1,.24,.12);soft(311.13,.12,.1,.38,.12)},
 /* a quiet heads-up: one bell with its fifth above */
 notify:()=>{bell(880,0,.055,.9,.35);bell(1318.51,.09,.036,1,.4)}
};

const play=(name,arg)=>{try{
 if(!AC||!CUES[name]||!enabled()||document.hidden)return;
 const now=performance.now(),gap=name==="tap"?60:120;
 if(last[name]&&now-last[name]<gap)return;last[name]=now;
 if(!boot())return;
 if(ctx.state==="suspended")ctx.resume();
 CUES[name](arg)}catch(e){}};
window.SFX={play,enabled};

/* Browsers only allow audio after a first tap or key press. Get ready then, so a later cue
   (such as "success" after the form has been sent) plays on time. */
const unlock=()=>{try{if(enabled()&&boot()&&ctx.state==="suspended")ctx.resume()}catch(e){}};
["pointerdown","keydown"].forEach(ev=>addEventListener(ev,unlock,{once:true,capture:true,passive:true}));

/* Taps and key presses: a soft click. The Sounds button plays its own cue, and ticks have their own cue. */
const isTick=t=>{if(t.closest("input[type=checkbox],input[type=radio]"))return true;
 const l=t.closest("label");return !!(l&&l.querySelector("input[type=checkbox],input[type=radio]"))};
document.addEventListener("click",e=>{const t=e.target;if(!t||!t.closest)return;
 if(t.closest("#snd,#sndrow,.sb-snd")||isTick(t))return;
 play("tap",!!t.closest("a,button,summary,select,label,input,[role=button]"))},{passive:true});
/* Ticking a box: on and off sound different. Changes made by a script (such as a package preset) stay silent. */
document.addEventListener("change",e=>{const t=e.target;if(!t||!t.matches)return;
 if(t.matches("input[type=checkbox]"))play(t.checked?"toggleOn":"toggleOff");
 else if(t.matches("input[type=radio]"))play("toggleOn")},true);


/* ================= Skeleton loaders ================= */
/* Any image that is still loading shows a shimmer. Film thumbnails put it on their card. */
const watchImg=img=>{
 if(img.__sk||(img.complete&&img.naturalWidth)||img.closest("[data-nosk]"))return;
 img.__sk=1;
 const film=img.closest(".film"),mark=film||img,cls=film?"sk-wait":"sk-img";
 mark.classList.add(cls);
 const done=()=>{
  if(!img.complete)return;                          /* a fallback picture is still on its way */
  img.removeEventListener("load",done);img.removeEventListener("error",done);
  mark.classList.remove(cls);
  if(img.naturalWidth)img.classList.add("sk-in")};
 img.addEventListener("load",done);img.addEventListener("error",done)};
const scan=n=>{if(n.nodeType!==1)return;if(n.tagName==="IMG")watchImg(n);if(n.querySelectorAll)n.querySelectorAll("img").forEach(watchImg)};
scan(document.documentElement);
new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(scan))).observe(document.documentElement,{childList:true,subtree:true});

/* Pictures that are set in CSS or as masks have no load event, so they are loaded here first */
const gate=(host,url,after)=>{if(!url)return;host.classList.add("sk-wait");
 const im=new Image(),done=()=>{host.classList.remove("sk-wait");if(after)after()};
 im.onload=im.onerror=done;im.src=url};
document.querySelectorAll(".cb-logo").forEach(el=>{
 const m=/url\(["']?([^"')]+)/.exec(el.getAttribute("style")||"");
 if(m)gate(el.closest(".cb-tile")||el,new URL(m[1],location.href).href,()=>el.classList.add("sk-in"))});
document.querySelectorAll(".ts-pic").forEach(el=>{
 const m=/url\(["']?([^"')]+)/.exec(getComputedStyle(el).getPropertyValue("--img")||"");
 if(!m)return;
 const sheet=document.querySelector('link[href*="toolslider.css"]');
 gate(el,new URL(m[1],sheet?sheet.href:location.href).href)});

/* The film player: shimmer until YouTube has loaded in the frame */
const yt=document.getElementById("yt");
if(yt){
 const arm=()=>{const s=yt.getAttribute("src");yt.classList.toggle("sk-img",!!(s&&/youtube/.test(s)))};
 yt.addEventListener("load",()=>yt.classList.remove("sk-img"));
 new MutationObserver(arm).observe(yt,{attributes:true,attributeFilter:["src"]})}

/* The 3D hero: two faint rings breathe where the real rings will appear */
const hero=document.getElementById("hero"),root=document.documentElement;
if(hero&&document.getElementById("gl")){
 const ready=()=>hero.classList.contains("gl-on")||root.classList.contains("no-gl");
 if(!ready()){
  const sk=document.createElement("div");sk.className="sk-hero";sk.setAttribute("aria-hidden","true");sk.innerHTML="<i></i><i></i>";
  hero.insertBefore(sk,hero.firstChild);
  const mo=new MutationObserver(()=>{if(ready())out()});
  const out=()=>{mo.disconnect();clearTimeout(cap);sk.classList.add("out");setTimeout(()=>sk.remove(),800)};
  const cap=setTimeout(out,7000);
  mo.observe(hero,{attributes:true,attributeFilter:["class"]});mo.observe(root,{attributes:true,attributeFilter:["class"]})}}
})();
