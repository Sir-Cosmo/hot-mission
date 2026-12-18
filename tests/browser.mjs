// Shared browser setup for the tests: a seeded Math.random, a virtual clock, a fake speech
// engine and no network, so a run is the same every time and never waits in real time.
// Time only moves when a test calls advance(page, ms): timers fire and animation frames run
// (one every 16 ms) in order, as if that much time had passed.
import { chromium } from 'playwright';
import { existsSync } from 'node:fs';

export async function launch() {
  // use an installed Chrome when there is one (set CHROME_PATH to pick another), else Playwright's own
  const exe = process.env.CHROME_PATH || ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => existsSync(p));
  return chromium.launch(exe ? { executablePath: exe } : {});
}

const INIT = `(()=>{
  let now=0,id=1,frames=[];const timers=new Map();
  const add=(fn,ms,args,rep)=>{const i=id++;ms=Math.max(0,+ms||0);timers.set(i,{t:now+ms,fn,args,rep:rep?Math.max(1,ms):0});return i};
  window.setTimeout=(fn,ms,...a)=>add(fn,ms,a,false);window.setInterval=(fn,ms,...a)=>add(fn,ms,a,true);
  window.clearTimeout=window.clearInterval=i=>{timers.delete(i)};
  window.requestAnimationFrame=fn=>{const i=id++;frames.push([i,fn]);return i};
  window.cancelAnimationFrame=i=>{frames=frames.filter(f=>f[0]!==i)};
  // size changes are reported on the virtual frames too, not whenever the real browser gets round to it
  const ROS=new Set();
  window.ResizeObserver=class{constructor(cb){this.cb=cb;this.els=new Map();ROS.add(this)}
    observe(el){this.els.set(el,null)}unobserve(el){this.els.delete(el)}disconnect(){this.els.clear()}};
  const resized=()=>{for(const ro of ROS){const ch=[];for(const [el,last] of ro.els){const r=el.getBoundingClientRect(),k=r.width+'x'+r.height;if(k!==last){ro.els.set(el,k);ch.push({target:el,contentRect:r})}}if(ch.length)try{ro.cb(ch,ro)}catch(e){reportError(e)}}};
  performance.now=()=>now;const T0=Date.UTC(2026,5,1,12);Date.now=()=>T0+now;
  window.__advance=ms=>{const end=now+ms;
    for(;;){let nt=Infinity,ni=0;for(const [i,t] of timers)if(t.t<nt){nt=t.t;ni=i}
      const nf=(Math.floor(now/16)+1)*16;
      if(Math.min(nt,nf)>end)break;
      if(nt<=nf){now=Math.max(now,nt);const t=timers.get(ni);if(t.rep)t.t+=t.rep;else timers.delete(ni);try{typeof t.fn==="function"&&t.fn(...t.args)}catch(e){reportError(e)}}
      else{now=nf;resized();const run=frames;frames=[];for(const [,fn] of run){try{fn(now)}catch(e){reportError(e)}}}}
    now=end};
  let seed=20261218;
  window.__rc=0;window.__rh={};Math.random=()=>{window.__rc++;if(window.__dbg){const l=new Error().stack.split('\\n')[2]||'';const k=l.replace(/\\(.*?:(\\d+):(\\d+)\\)/,'@$1:$2').trim();window.__rh[k]=(window.__rh[k]||0)+1}seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  let cur=null,queue=[];window.__tts=[];
  const next=()=>{cur=queue.shift();if(!cur)return;window.__tts.push(cur.text);const u=cur;setTimeout(()=>{if(cur===u){cur=null;u.onend&&u.onend({});next()}},Math.min(2500,u.text.length*35))};
  const fake={get speaking(){return !!cur},get pending(){return queue.length>0},paused:false,onvoiceschanged:null,
    speak(u){queue.push(u);if(!cur)next()},cancel(){const all=[cur,...queue].filter(Boolean);cur=null;queue=[];for(const u of all)u.onerror&&u.onerror({})},
    getVoices(){return [{lang:'en-GB',name:'A'},{lang:'en-US',name:'B'},{lang:'en-AU',name:'C'},{lang:'en-IN',name:'D'}]},pause(){},resume(){}};
  Object.defineProperty(window,'speechSynthesis',{value:fake,configurable:true});
  window.SpeechSynthesisUtterance=function(t){this.text=t};
})()`;

export async function prepare(browser, viewport = { width: 1440, height: 900 }) {
  const page = await browser.newPage({ viewport });
  await page.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.addInitScript(INIT);
  return page;
}

export const advance = (page, ms) => page.evaluate(ms => window.__advance(ms), ms);
