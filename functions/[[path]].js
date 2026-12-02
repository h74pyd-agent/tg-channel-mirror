// Private Telegram channel reader. All routes live under /<SECRET>/ ; anything else is a bare 404.
const CH = 'grinzaig';
const DAYS = 7;
const FONT_FILES = ['noto-400.woff', 'noto-600.woff'];

const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
@font-face{font-family:'Noto Sans Hebrew';font-weight:400;src:url(noto-400.woff) format('woff')}
@font-face{font-family:'Noto Sans Hebrew';font-weight:500 700;src:url(noto-600.woff) format('woff')}
html,body{height:100%}
body{font-family:'Noto Sans Hebrew',system-ui,Arial,sans-serif;background:#8fa88a;background-image:radial-gradient(circle at 20% 20%,#9db796 0,transparent 45%),radial-gradient(circle at 80% 70%,#7e9a8c 0,transparent 50%);color:#000;font-size:16px;line-height:1.4;display:flex;flex-direction:column;height:100dvh}
header{background:#517da2;color:#fff;padding:10px 16px;flex:none;display:flex;align-items:center;gap:12px;box-shadow:0 1px 3px rgba(0,0,0,.3)}
.av{width:40px;height:40px;border-radius:50%;background:#e17076;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:18px;flex:none}
header h1{font-size:16px;font-weight:600;line-height:1.2}
header p{font-size:12.5px;color:#d3e3f3}
header p.err{color:#ffd9a8}
#c{flex:1;overflow-y:auto;display:flex;flex-direction:column-reverse;padding:8px 10px 14px;max-width:720px;width:100%;margin:0 auto;gap:4px;overflow-anchor:none}
.pill{align-self:center;margin:10px 0 6px}
.pill span{background:rgba(60,80,60,.55);color:#fff;font-size:13px;padding:3px 12px;border-radius:14px;font-weight:500}
.b{align-self:flex-start;max-width:92%;background:#fff;border-radius:14px 14px 14px 4px;padding:6px 10px 5px;box-shadow:0 1px 1px rgba(0,0,0,.15);overflow-wrap:anywhere;margin-bottom:3px}
.n{font-size:14px;font-weight:600;color:#3390ec;margin-bottom:2px}
.fw{font-size:13px;color:#3390ec;margin-bottom:2px;border-inline-start:2px solid #3390ec;padding-inline-start:6px}
.t{unicode-bidi:plaintext;font-size:15.5px}
.b img{display:block;max-width:100%;height:auto;border-radius:8px;margin:4px 0 6px}
.b img{cursor:zoom-in}
.vid{display:block;position:relative;color:#168acd;text-decoration:none;font-size:14px;margin:4px 0}
.vid img{cursor:pointer}
.vid .pl{position:absolute;top:50%;left:50%;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;background:rgba(0,0,0,.55);color:#fff;font-size:26px;display:flex;align-items:center;justify-content:center;padding-left:4px}
.vid .cap{display:block;margin-top:2px}
.b video{display:block;width:100%;max-height:70vh;background:#000;border-radius:8px;margin:4px 0 6px}
#lb{position:fixed;inset:0;z-index:50;background:rgba(0,0,0,.97);opacity:0;visibility:hidden;transition:opacity .22s,visibility 0s .22s;direction:ltr;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden}
#lb.on{opacity:1;visibility:visible;transition:opacity .22s}
#tr{position:absolute;inset:0;will-change:transform}
#lb .sl{position:absolute;top:0;bottom:0;width:100%}
#lb .sl:nth-child(1){left:-100%}
#lb .sl:nth-child(2){left:0}
#lb .sl:nth-child(3){left:100%}
#lb img{position:absolute;top:50%;left:50%;max-width:100%;max-height:100%;transform:translate(-50%,-50%);transform-origin:center center;will-change:transform;-webkit-user-drag:none;cursor:default;border-radius:0;margin:0}
#lb button{position:absolute;background:rgba(255,255,255,.14);color:#fff;border:0;border-radius:50%;width:44px;height:44px;font-size:24px;line-height:44px;text-align:center;cursor:pointer;z-index:2;font-family:inherit}
#lb .x{top:max(12px,env(safe-area-inset-top));right:12px}
#lb .pv{left:10px;top:50%;margin-top:-22px}
#lb .nx{right:10px;top:50%;margin-top:-22px}
#lb .ct{position:absolute;top:max(22px,env(safe-area-inset-top));left:16px;color:#fff;font-size:15px;z-index:2}
#lb button[hidden]{display:none}

.m{display:flex;justify-content:flex-end;gap:8px;font-size:12px;color:#8a9aa6;margin-top:2px;direction:ltr}
.m a{color:#8a9aa6;text-decoration:none}
a{color:#168acd}
pre,code{font-family:ui-monospace,Menlo,monospace;font-size:14px;direction:ltr;unicode-bidi:plaintext;white-space:pre-wrap}
`;

const JS = `
'use strict';
const WD=['יום ראשון','יום שני','יום שלישי','יום רביעי','יום חמישי','יום שישי','שבת'];
const WDEN=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jerusalem',year:'numeric',month:'numeric',day:'numeric',weekday:'long',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function parts(ms){const o={};for(const p of fmt.formatToParts(new Date(ms)))o[p.type]=p.value;return o;}
function dayLabel(ms){const p=parts(ms);return WD[WDEN.indexOf(p.weekday)]+' '+Number(p.day)+'.'+Number(p.month)+'.'+p.year;}
function hhmm(ms){const p=parts(ms);return p.hour+':'+p.minute;}
function dayKey(ms){const p=parts(ms);return p.year+'-'+p.month+'-'+p.day;}
const ALLOWED={b:'b',strong:'b',i:'i',em:'i',u:'u',s:'s',code:'code',pre:'pre'};
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function build(nodes,parent){
  for(const n of nodes){
    if(typeof n==='string'){parent.appendChild(document.createTextNode(n));continue;}
    if(!Array.isArray(n)||typeof n[0]!=='string')continue;
    const t=n[0];
    if(t==='br'){parent.appendChild(document.createElement('br'));continue;}
    if(t==='a'){
      const href=String(n[1]||'');
      if(!/^https?:\\/\\//i.test(href)){build(n[2]||[],parent);continue;}
      const a=document.createElement('a');a.setAttribute('href',href);a.setAttribute('rel','noopener noreferrer nofollow');a.setAttribute('target','_blank');
      build(n[2]||[],a);parent.appendChild(a);continue;
    }
    if(ALLOWED[t]){const e=document.createElement(ALLOWED[t]);build(n[1]||[],e);parent.appendChild(e);}
  }
}
function postEl(p){
  const b=el('div','b');
  b.appendChild(el('div','n','אבישי גרינצייג - עדכונים'));
  if(p.fw)b.appendChild(el('div','fw','הועבר'));
  for(const u of p.photos||[]){const im=document.createElement('img');im.setAttribute('loading','lazy');im.setAttribute('alt','');im.setAttribute('src',String(u));b.appendChild(im);}
  if(p.video){
    const a=el('a','vid');a.setAttribute('href','https://t.me/${CH}/'+Number(p.id));a.setAttribute('rel','noopener noreferrer');a.setAttribute('target','_blank');
    const poster=(typeof p.video==='string'&&p.video!=='1')?p.video:'';
    if(poster){const im=document.createElement('img');im.setAttribute('loading','lazy');im.setAttribute('alt','');im.setAttribute('src',poster);a.appendChild(im);}
    if(p.vsrc){
      a.appendChild(el('span','pl','▶'));
      a.addEventListener('click',function(ev){
        ev.preventDefault();
        const v=document.createElement('video');
        v.setAttribute('controls','');v.setAttribute('playsinline','');v.setAttribute('preload','metadata');
        if(poster)v.setAttribute('poster',poster);
        v.setAttribute('src',String(p.vsrc));
        a.replaceWith(v);
        const pr=v.play();if(pr&&pr.catch)pr.catch(function(){});
      });
    }else{a.appendChild(el('span','cap','▶ וידאו, פתיחה בטלגרם'));}
    b.appendChild(a);
  }
  if(p.text&&p.text.length){const t=el('div','t');build(p.text,t);b.appendChild(t);}
  const m=el('div','m');
  m.appendChild(el('span',null,(p.views||'')+' 👁'));
  const l=el('a',null,hhmm(p.ts));l.setAttribute('href','https://t.me/${CH}/'+Number(p.id));l.setAttribute('rel','noopener noreferrer');l.setAttribute('target','_blank');
  m.appendChild(l);b.appendChild(m);
  return b;
}
const c=document.getElementById('c'),st=document.getElementById('st');
let last='';
function render(posts){
  const sorted=posts.slice().sort((a,b)=>b.id-a.id);
  const sig=JSON.stringify(sorted);
  if(sig===last)return;last=sig;
  const atBottom=c.scrollTop>-2&&c.scrollTop<2;
  const before=c.scrollHeight;const top=c.scrollTop;
  const frag=document.createDocumentFragment();
  for(let i=0;i<sorted.length;i++){
    frag.appendChild(postEl(sorted[i]));
    const nk=i+1<sorted.length?dayKey(sorted[i+1].ts):null;
    if(nk!==dayKey(sorted[i].ts)){const pl=el('div','pill');pl.appendChild(el('span',null,dayLabel(sorted[i].ts)));frag.appendChild(pl);}
  }
  c.replaceChildren(frag);
  if(!atBottom){c.scrollTop=top-(c.scrollHeight-before);}
}
const lb=el('div');lb.id='lb';
const tr=el('div');tr.id='tr';
const sls=[0,1,2].map(function(){const d=el('div','sl');const im=document.createElement('img');im.setAttribute('alt','');d.appendChild(im);tr.appendChild(d);return im;});
const lbi=sls[1];
const bx=el('button','x','✕'),bp=el('button','pv','‹'),bn=el('button','nx','›'),ct=el('div','ct');
bx.setAttribute('aria-label','סגירה');bp.setAttribute('aria-label','הקודמת');bn.setAttribute('aria-label','הבאה');
lb.append(tr,bx,bp,bn,ct);document.body.appendChild(lb);
let gal=[],gi=0,sc=1,tx=0,ty=0,anim=false;
const BASE='translate(-50%,-50%)';
function apply(){lbi.style.transform=BASE+' translate('+tx+'px,'+ty+'px) scale('+sc+')';}
function setTr(x,y,ms){tr.style.transition=ms?'transform '+ms+'ms cubic-bezier(.2,.8,.2,1)':'none';tr.style.transform='translate('+x+'px,'+y+'px)';}
function at(i){return gal[(i%gal.length+gal.length)%gal.length];}
function fill(){
  sc=1;tx=0;ty=0;apply();
  sls[1].setAttribute('src',at(gi));
  if(gal.length>1){sls[0].setAttribute('src',at(gi-1));sls[2].setAttribute('src',at(gi+1));}
  else{sls[0].removeAttribute('src');sls[2].removeAttribute('src');}
  ct.textContent=gal.length>1?(((gi%gal.length)+gal.length)%gal.length+1)+' / '+gal.length:'';
  bp.hidden=bn.hidden=gal.length<2;
}
function go(dir){
  if(anim||gal.length<2)return;
  anim=true;
  setTr(-dir*lb.clientWidth,0,280);
  setTimeout(function(){gi=((gi+dir)%gal.length+gal.length)%gal.length;setTr(0,0,0);fill();anim=false;},290);
}
function openLb(src){
  gal=[...c.querySelectorAll('.b > img')].reverse().map(function(x){return x.getAttribute('src');});
  const i=gal.indexOf(src);if(i<0)return;
  gi=i;setTr(0,0,0);lb.style.background='';fill();lb.classList.add('on');
}
function closeLb(){lb.classList.remove('on');setTimeout(function(){if(!lb.classList.contains('on'))for(const im of sls)im.removeAttribute('src');},260);}
c.addEventListener('click',function(ev){const t=ev.target;if(t&&t.tagName==='IMG'&&t.parentNode.classList.contains('b'))openLb(t.getAttribute('src'));});
bx.addEventListener('click',closeLb);
bp.addEventListener('click',function(){go(-1);});
bn.addEventListener('click',function(){go(1);});
document.addEventListener('keydown',function(e){
  if(!lb.classList.contains('on'))return;
  if(e.key==='Escape')closeLb();else if(e.key==='ArrowLeft')go(-1);else if(e.key==='ArrowRight')go(1);
});
let pd=0,ps=1,sx=0,sy=0,stx=0,sty=0,moved=false,lastTap=0,axis='',pinch=false,st0=0;
lb.addEventListener('click',function(e){if((e.target===lb||e.target.classList.contains('sl')||e.target===tr)&&!moved)closeLb();});
lb.addEventListener('wheel',function(e){e.preventDefault();sc=Math.min(6,Math.max(1,sc*(e.deltaY<0?1.15:0.87)));if(sc===1){tx=0;ty=0;}apply();},{passive:false});
function dist(t){return Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);}
lb.addEventListener('touchstart',function(e){
  if(anim||e.target.tagName==='BUTTON')return;
  moved=false;axis='';
  if(e.touches.length===2){pinch=true;pd=dist(e.touches);ps=sc;}
  else if(e.touches.length===1){pinch=false;sx=e.touches[0].clientX;sy=e.touches[0].clientY;stx=tx;sty=ty;st0=Date.now();}
},{passive:true});
lb.addEventListener('touchmove',function(e){
  if(anim)return;
  if(e.touches.length===2){moved=true;pinch=true;sc=Math.min(6,Math.max(1,ps*dist(e.touches)/pd));if(sc===1){tx=0;ty=0;}apply();return;}
  if(e.touches.length!==1||pinch)return;
  const dx=e.touches[0].clientX-sx,dy=e.touches[0].clientY-sy;
  if(Math.abs(dx)+Math.abs(dy)>8)moved=true;
  if(sc>1){tx=stx+dx;ty=sty+dy;apply();return;}
  if(!axis&&moved)axis=Math.abs(dx)>Math.abs(dy)?'x':'y';
  if(axis==='x'&&gal.length>1)setTr(dx,0,0);
  else if(axis==='y'){setTr(0,dy,0);lb.style.background='rgba(0,0,0,'+Math.max(.3,.97-Math.abs(dy)/500)+')';}
},{passive:true});
lb.addEventListener('touchend',function(e){
  if(e.touches.length>0){return;}
  if(pinch){pinch=false;return;}
  if(anim||e.target.tagName==='BUTTON')return;
  const ch=e.changedTouches[0];const dx=ch.clientX-sx,dy=ch.clientY-sy;const fast=Date.now()-st0<250;
  if(sc<=1.02&&axis==='x'&&gal.length>1){
    if(Math.abs(dx)>lb.clientWidth*0.2||(fast&&Math.abs(dx)>30))go(dx<0?1:-1);else setTr(0,0,200);
  }else if(sc<=1.02&&axis==='y'){
    if(Math.abs(dy)>100||(fast&&Math.abs(dy)>50)){closeLb();setTimeout(function(){setTr(0,0,0);lb.style.background='';},300);}
    else{setTr(0,0,200);lb.style.background='';}
  }else if(!moved&&e.target===lbi){
    const n=Date.now();
    if(n-lastTap<300){sc=sc>1?1:2.5;tx=0;ty=0;lbi.style.transition='transform .2s';apply();setTimeout(function(){lbi.style.transition='';},220);lastTap=0;}else lastTap=n;
  }
},{passive:true});
let busy=false;
async function tick(){
  if(busy||document.hidden)return;busy=true;
  try{
    const r=await fetch('data.json',{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
    if(!r.ok)throw new Error('http '+r.status);
    const d=await r.json();
    render(Array.isArray(d.posts)?d.posts:[]);
    st.className='';st.textContent='שבוע אחרון · נבדק לאחרונה '+hhmm(Number(d.checked)||Date.now());
  }catch(e){st.className='err';st.textContent='אין חיבור לעדכון, מנסה שוב';}
  busy=false;
}
document.addEventListener('visibilitychange',tick);
setInterval(tick,60000);
tick();
`;

const encoder = new TextEncoder();
let hashes = null;
async function sha256b64(s) {
  const d = await crypto.subtle.digest('SHA-256', encoder.encode(s));
  let bin = ''; for (const b of new Uint8Array(d)) bin += String.fromCharCode(b);
  return btoa(bin);
}
async function csp() {
  if (!hashes) hashes = { js: await sha256b64(JS), css: await sha256b64(CSS) };
  return "default-src 'none'; script-src 'sha256-" + hashes.js + "'; style-src 'sha256-" + hashes.css +
    "'; img-src 'self'; media-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; " +
    "require-trusted-types-for 'script'; trusted-types 'none'";
}
const BASE_HEADERS = {
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-Robots-Tag': 'noindex, nofollow, noarchive, nosnippet',
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
  'Permissions-Policy': 'geolocation=(), camera=(), microphone=(), payment=(), usb=(), interest-cohort=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
};
function notFound() { return new Response('Not found', { status: 404, headers: { ...BASE_HEADERS, 'Cache-Control': 'no-store' } }); }

// ---------- scraping ----------
function decodeEntities(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (m, e) => {
    const l = e.toLowerCase();
    if (l === 'amp') return '&'; if (l === 'lt') return '<'; if (l === 'gt') return '>';
    if (l === 'quot') return '"'; if (l === 'apos') return "'"; if (l === 'nbsp') return '\u00a0';
    try { const cp = l[1] === 'x' ? parseInt(l.slice(2), 16) : parseInt(l.slice(1), 10); return cp > 0 && cp < 0x110000 ? String.fromCodePoint(cp) : ''; } catch { return ''; }
  });
}
const TXT_TAGS = { b: 1, strong: 1, i: 1, em: 1, u: 1, s: 1, code: 1, pre: 1 };
function parseText(html) {
  const root = []; const stack = [{ kids: root, tag: null }]; let emoji = 0;
  const push = (n) => stack[stack.length - 1].kids.push(n);
  for (const tok of html.split(/(<[^>]*>)/)) {
    if (!tok) continue;
    if (tok[0] !== '<') { if (!emoji || true) { const t = decodeEntities(tok); if (t) push(t); } continue; }
    const m = /^<(\/?)([a-zA-Z0-9]+)([^>]*)>$/.exec(tok); if (!m) continue;
    const close = m[1] === '/'; const tag = m[2].toLowerCase(); const attrs = m[3];
    if (tag === 'br') { if (!close) push(['br']); continue; }
    if (emoji && tag !== 'i') continue;
    if (!close) {
      if (tag === 'i' && /class="[^"]*emoji/.test(attrs)) { emoji++; stack.push({ kids: stack[stack.length - 1].kids, tag: 'emoji' }); continue; }
      if (tag === 'a') {
        const h = /href="([^"]*)"/.exec(attrs); const href = h ? decodeEntities(h[1]) : '';
        const node = ['a', href, []]; push(node); stack.push({ kids: node[2], tag: 'a' }); continue;
      }
      if (TXT_TAGS[tag]) { const node = [tag, []]; push(node); stack.push({ kids: node[1], tag }); continue; }
      stack.push({ kids: stack[stack.length - 1].kids, tag: 'x' });
    } else {
      if (stack.length > 1) { const top = stack.pop(); if (top.tag === 'emoji') emoji--; }
    }
  }
  return root;
}
function absUrl(u) { return u.startsWith('//') ? 'https:' + u : u; }
function imgPath(u) {
  u = decodeEntities(absUrl(u));
  try { const x = new URL(u); if (x.protocol !== 'https:' || !/(^|\.)telesco\.pe$/.test(x.hostname)) return null; } catch { return null; }
  return 'img/' + btoa(u).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function vidPath(u) {
  u = decodeEntities(absUrl(u));
  try { const x = new URL(u); if (x.protocol !== 'https:' || !/(^|\.)telesco\.pe$/.test(x.hostname)) return null; } catch { return null; }
  return 'vid/' + btoa(u).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
async function fetchPage(before) {
  const r = await fetch('https://t.me/s/' + CH + (before ? '?before=' + before : ''), { headers: { 'User-Agent': 'Mozilla/5.0 (private reader)', 'Accept-Language': 'he,en;q=0.8' }, cf: { cacheTtl: 0 } });
  if (!r.ok) throw new Error('t.me ' + r.status);
  return r.text();
}
async function scrape() {
  const cutoff = Date.now() - DAYS * 864e5; const posts = new Map(); let before = null;
  for (let page = 0; page < 12; page++) {
    const html = await fetchPage(before);
    const blocks = html.split('<div class="tgme_widget_message_wrap').slice(1);
    if (!blocks.length) break;
    let minId = Infinity, minTs = Infinity;
    for (const b of blocks) {
      const m = new RegExp('data-post="' + CH + '/(\\d+)"').exec(b); const t = /<time datetime="([^"]+)"/.exec(b);
      if (!m || !t) continue;
      const id = Number(m[1]); const ts = Date.parse(t[1]); if (!Number.isFinite(ts)) continue;
      if (id < minId) { minId = id; minTs = ts; }
      if (ts < cutoff) continue;
      const tx = /<div class="tgme_widget_message_text js-message_text"[^>]*>([\s\S]*?)<\/div>/.exec(b);
      const photos = [...b.matchAll(/tgme_widget_message_photo_wrap[^>]*background-image:url\('([^']+)'\)/g)].map(x => imgPath(x[1])).filter(Boolean);
      const vd = /tgme_widget_message_video_thumb"[^>]*background-image:url\('([^']+)'\)/.exec(b);
      const vs = /<video[^>]*\ssrc="([^"]+)"/.exec(b);
      const hasVideo = /tgme_widget_message_video_player|tgme_widget_message_roundvideo/.test(b);
      const vw = /tgme_widget_message_views">([^<]+)</.exec(b);
      posts.set(id, {
        id, ts, text: tx ? parseText(tx[1]) : [], photos,
        vsrc: vs ? vidPath(vs[1]) : null,
        video: hasVideo ? ((vd && imgPath(vd[1])) || '1') : null,
        views: vw ? decodeEntities(vw[1]).slice(0, 12) : '',
        fw: /tgme_widget_message_forwarded_from/.test(b),
      });
    }
    if (!Number.isFinite(minId) || minTs < cutoff) break;
    before = minId;
  }
  return [...posts.values()].sort((a, b) => a.id - b.id);
}
async function getData(ctx) {
  const key = new Request('https://cache.invalid/data-v2');
  const hit = await caches.default.match(key);
  if (hit) return hit.text();
  const posts = await scrape();
  if (!posts.length) throw new Error('empty');
  const body = JSON.stringify({ checked: Date.now(), posts });
  ctx.waitUntil(caches.default.put(key, new Response(body, { headers: { 'Cache-Control': 'max-age=45' } })));
  return body;
}

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const secret = env.SECRET;
  if (url.pathname === '/health' && (request.method === 'GET' || request.method === 'HEAD')) {
    // Public status only: no secret, no content. 200 if Telegram preview is readable and recent; 503 otherwise.
    let status = 503, body = { ok: false };
    try {
      const d = JSON.parse(await getData(context));
      const newest = d.posts.length ? d.posts[d.posts.length - 1].ts : 0;
      const ageH = newest ? Math.round((Date.now() - newest) / 36e5) : null;
      const ok = d.posts.length > 0 && ageH !== null && ageH < 48;
      status = ok ? 200 : 503; body = { ok, posts: d.posts.length, newest_post_age_hours: ageH };
    } catch (e) { body = { ok: false, error: 'upstream' }; }
    return new Response(JSON.stringify(body), { status, headers: { ...BASE_HEADERS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  }
  if (!secret || request.method !== 'GET' && request.method !== 'HEAD') return notFound();
  const prefix = '/' + secret + '/';
  if (!url.pathname.startsWith(prefix)) return notFound();
  const rest = url.pathname.slice(prefix.length);
  const c = await csp();

  if (rest === '') {
    const html = '<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><meta name="referrer" content="no-referrer"><title>אבישי גרינצייג - עדכונים</title><style>' + CSS +
      '</style></head><body><header><div class="av">א</div><div><h1>אבישי גרינצייג - עדכונים</h1><p id="st">טוען…</p></div></header><div id="c"></div><script>' + JS + '</script></body></html>';
    return new Response(html, { headers: { ...BASE_HEADERS, 'Content-Security-Policy': c, 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
  }
  if (rest === 'data.json') {
    try {
      const body = await getData(context);
      return new Response(body, { headers: { ...BASE_HEADERS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
    } catch (e) {
      return new Response('{"error":"upstream"}', { status: 502, headers: { ...BASE_HEADERS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
    }
  }
  if (rest.startsWith('img/')) {
    let target;
    try {
      const b = rest.slice(4).replace(/-/g, '+').replace(/_/g, '/');
      target = new URL(atob(b + '='.repeat((4 - b.length % 4) % 4)));
    } catch { return notFound(); }
    if (target.protocol !== 'https:' || !/(^|\.)telesco\.pe$/.test(target.hostname)) return notFound();
    const r = await fetch(target.toString(), { headers: { 'User-Agent': 'Mozilla/5.0 (private reader)' }, cf: { cacheTtl: 86400, cacheEverything: true } });
    const ct = r.headers.get('content-type') || '';
    if (!r.ok || !/^image\/(jpeg|png|webp|gif)/.test(ct)) return notFound();
    return new Response(r.body, { headers: { ...BASE_HEADERS, 'Content-Type': ct.split(';')[0], 'Cache-Control': 'private, max-age=86400', 'Content-Security-Policy': "default-src 'none'; sandbox" } });
  }
  if (rest.startsWith('vid/')) {
    let target;
    try {
      const b = rest.slice(4).replace(/-/g, '+').replace(/_/g, '/');
      target = new URL(atob(b + '='.repeat((4 - b.length % 4) % 4)));
    } catch { return notFound(); }
    if (target.protocol !== 'https:' || !/(^|\.)telesco\.pe$/.test(target.hostname)) return notFound();
    const h = { 'User-Agent': 'Mozilla/5.0 (private reader)' };
    const rg = request.headers.get('Range'); if (rg && /^bytes=\d*-\d*$/.test(rg)) h['Range'] = rg;
    const r = await fetch(target.toString(), { headers: h });
    const ct = r.headers.get('content-type') || '';
    if (!(r.status === 200 || r.status === 206) || !/^video\/(mp4|webm|quicktime)/.test(ct)) return notFound();
    const oh = { ...BASE_HEADERS, 'Content-Type': ct.split(';')[0], 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, max-age=3600', 'Content-Security-Policy': "default-src 'none'; sandbox" };
    for (const k of ['Content-Length', 'Content-Range']) { const v = r.headers.get(k); if (v) oh[k] = v; }
    return new Response(r.body, { status: r.status, headers: oh });
  }
  if (FONT_FILES.includes(rest)) {
    const r = await env.ASSETS.fetch(request);
    if (!r.ok) return notFound();
    return new Response(r.body, { headers: { ...BASE_HEADERS, 'Content-Type': 'font/woff', 'Cache-Control': 'private, max-age=86400' } });
  }
  return notFound();
}
