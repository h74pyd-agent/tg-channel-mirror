#!/usr/bin/env python3
"""Mirror last 7 days of public Telegram channel preview to a private Cloudflare Pages site.
Env: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID. Files .secret .project in this dir. usage: mirror.py [--dry]"""
import os, re, sys, json, time, hashlib, shutil, subprocess, datetime, urllib.request, html as H
from html.parser import HTMLParser
from zoneinfo import ZoneInfo
CH='grinzaig'; DAYS=7; TZ=ZoneInfo('Asia/Jerusalem')
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(HERE,'site')
SECRET=os.environ.get('MIRROR_SECRET') or open(f'{HERE}/.secret').read().strip(); PROJECT=os.environ.get('MIRROR_PROJECT') or open(f'{HERE}/.project').read().strip()
dry='--dry' in sys.argv
def get(u,binary=False):
    for i in range(3):
        try:
            b=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0 (private reader)'}),timeout=30).read()
            return b if binary else b.decode('utf-8','replace')
        except Exception as e: err=e; time.sleep(2)
    print('fetch failed',u[:80],err); return None
shutil.rmtree(OUT,ignore_errors=True); D=f'{OUT}/{SECRET}'; os.makedirs(f'{D}/img'); [shutil.copy(f'{HERE}/noto-{w}.woff',f'{D}/noto-{w}.woff') for w in (400,600)]
class San(HTMLParser):
    OK={'b','i','u','s','code','pre','br','strong','em'}
    def __init__(s): super().__init__(convert_charrefs=True); s.o=[]; s.open=[]; s.skip=0
    def handle_starttag(s,t,a):
        a=dict(a)
        if t=='i' and 'emoji' in (a.get('class') or ''): s.skip_i=True
        if t in s.OK: s.o.append(f'<{t}>' if t!='br' else '<br>'); s.open.append(t) if t!='br' else None
        elif t=='a':
            h=a.get('href') or ''
            if re.match(r'https?://',h) or h.startswith('tg://'): s.o.append(f'<a rel="noopener noreferrer nofollow" href="{H.escape(h)}">'); s.open.append('a')
            else: s.open.append('x')
        else: s.open.append('x') if t not in('img','hr') else None
    def handle_endtag(s,t):
        if t=='br': return
        if s.open:
            x=s.open.pop()
            if x!='x': s.o.append(f'</{x}>')
    def handle_data(s,d): s.o.append(H.escape(d))
def clean(h):
    h=re.sub(r'<i class="emoji"[^>]*>(<b>)?(.*?)(</b>)?</i>',r'\2',h,flags=re.S)
    p=San(); p.feed(h); r=''.join(p.o); r=re.sub(r'(<br>\s*){3,}','<br><br>',r); return re.sub(r'^(<br>\s*)+|(<br>\s*)+$','',r)
def img(url):
    if not url: return None
    if url.startswith('//'): url='https:'+url
    n=hashlib.sha256(url.split('?')[0].encode()).hexdigest()[:20]+'.jpg'
    f=f'{D}/img/{n}'
    if not os.path.exists(f):
        b=get(url,True)
        if not b: return None
        open(f,'wb').write(b)
    return f'img/{n}'
cut=datetime.datetime.now(datetime.timezone.utc)-datetime.timedelta(days=DAYS)
posts={}; before=None; pages=0
while pages<60:
    s=get(f'https://t.me/s/{CH}'+(f'?before={before}' if before else ''))
    if not s: break
    pages+=1
    blocks=re.split(r'<div class="tgme_widget_message_wrap',s)[1:]
    if not blocks: break
    ids=[]
    for b in blocks:
        m=re.search(r'data-post="%s/(\d+)"'%CH,b); t=re.search(r'<time datetime="([^"]+)"',b)
        if not m or not t: continue
        i=int(m.group(1)); ids.append(i)
        dt=datetime.datetime.fromisoformat(t.group(1))
        tx=re.search(r'class="tgme_widget_message_text js-message_text"[^>]*>(.*?)</div>\s*(?=<div class="tgme_widget_message_(?:reactions|footer|info)|<a class="tgme_widget_message_link_preview|$)',b,re.S)
        ph=re.findall(r'tgme_widget_message_photo_wrap[^>]*background-image:url\(\'([^\']+)\'\)',b)
        vd=re.search(r'tgme_widget_message_video_thumb" style="background-image:url\(\'([^\']+)\'\)',b)
        vw=re.search(r'tgme_widget_message_views">([^<]+)<',b)
        fw=bool(re.search('tgme_widget_message_forwarded_from',b))
        rp=re.search(r'tgme_widget_message_reply [^>]*href="[^"]*/(\d+)"',b)
        posts[i]=dict(id=i,dt=dt,text=clean(tx.group(1)) if tx else '',photos=ph,video=vd.group(1) if vd else None,views=vw.group(1) if vw else '',fw=fw,reply=rp.group(1) if rp else None)
    if not ids: break
    before=min(ids)
    if min(p['dt'] for p in posts.values() if p['id']==before)<cut: break
    time.sleep(0.6)
sel=sorted([p for p in posts.values() if p['dt']>=cut],key=lambda p:p['id'],reverse=True)
print('pages',pages,'posts',len(sel))
if not sel: sys.exit('no posts, abort (keeping old site)')
HEB=['שני','שלישי','רביעי','חמישי','שישי','שבת','ראשון']
def dayname(d): return f'יום {HEB[d.weekday()] if d.weekday()!=6 else "ראשון"} {d.day}.{d.month}.{d.year}'
def dn(d): return ['יום שני','יום שלישי','יום רביעי','יום חמישי','יום שישי','שבת','יום ראשון'][d.weekday()]+f' {d.day}.{d.month}.{d.year}'
body=[]
for k,p in enumerate(sel):
    l=p['dt'].astimezone(TZ); d=l.date()
    ims=''.join(f'<img loading="lazy" alt="" src="{img(u)}">' for u in p['photos'] if img(u)) if p['photos'] else ''
    vid=''
    if p['video']:
        t=img(p['video']); vid=f'<a class="vid" rel="noopener noreferrer" href="https://t.me/{CH}/{p["id"]}">'+(f'<img loading="lazy" alt="" src="{t}">' if t else '')+'<span>▶ וידאו, פתיחה בטלגרם</span></a>'
    tag='<div class="fw">הועבר</div>' if p['fw'] else ''
    txt=f'<div class="t">{p["text"]}</div>' if p['text'] else ''
    body.append(f'<div class="b"><div class="n">אבישי גרינצייג - עדכונים</div>{tag}{ims}{vid}{txt}<div class="m"><span>{H.escape(p["views"])} 👁</span><a rel="noopener noreferrer" href="https://t.me/{CH}/{p["id"]}">{l.strftime("%H:%M")}</a></div></div>')
    nxt=sel[k+1]['dt'].astimezone(TZ).date() if k+1<len(sel) else None
    if nxt!=d: body.append(f'<div class="pill"><span>{dn(d)}</span></div>')
now=datetime.datetime.now(TZ)
CSP="default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
page=f'''<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="{CSP}"><meta name="robots" content="noindex,nofollow,noarchive"><meta name="referrer" content="no-referrer"><meta name="viewport" content="width=device-width,initial-scale=1"><title>אבישי גרינצייג - עדכונים</title><style>
@font-face{{font-family:'Noto Sans Hebrew';font-weight:400;src:url(noto-400.woff) format('woff')}}@font-face{{font-family:'Noto Sans Hebrew';font-weight:500 700;src:url(noto-600.woff) format('woff')}}
*{{box-sizing:border-box;margin:0;padding:0}}html,body{{height:100%}}body{{font-family:"Noto Sans Hebrew",system-ui,Arial,sans-serif;background:#8fa88a;background-image:radial-gradient(circle at 20% 20%,#9db796 0,transparent 45%),radial-gradient(circle at 80% 70%,#7e9a8c 0,transparent 50%);color:#000;font-size:16px;line-height:1.4;display:flex;flex-direction:column;height:100dvh}}
header{{background:#517da2;color:#fff;padding:10px 16px;flex:none;display:flex;align-items:center;gap:12px;box-shadow:0 1px 3px rgba(0,0,0,.3)}}
.av{{width:40px;height:40px;border-radius:50%;background:#e17076;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:18px;flex:none}}
header h1{{font-size:16px;font-weight:600;line-height:1.2}}header p{{font-size:12.5px;color:#d3e3f3}}
#c{{flex:1;overflow-y:auto;display:flex;flex-direction:column-reverse;padding:8px 10px 14px;max-width:720px;width:100%;margin:0 auto;gap:4px}}
.pill{{align-self:center;margin:10px 0 6px}}.pill span{{background:rgba(60,80,60,.55);color:#fff;font-size:13px;padding:3px 12px;border-radius:14px;font-weight:500}}
.b{{align-self:flex-start;max-width:92%;background:#fff;border-radius:14px 14px 14px 4px;padding:6px 10px 5px;box-shadow:0 1px 1px rgba(0,0,0,.15);overflow-wrap:anywhere;margin-bottom:3px}}
.n{{font-size:14px;font-weight:600;color:#3390ec;margin-bottom:2px}}.fw{{font-size:13px;color:#3390ec;margin-bottom:2px;border-inline-start:2px solid #3390ec;padding-inline-start:6px}}
.t{{unicode-bidi:plaintext;font-size:15.5px}}.b img{{display:block;max-width:100%;height:auto;border-radius:8px;margin:4px 0 6px}}
.vid{{display:block;color:#168acd;text-decoration:none;font-size:14px;margin:4px 0}}
.m{{display:flex;justify-content:flex-end;gap:8px;font-size:12px;color:#8a9aa6;margin-top:2px;direction:ltr}}.m a{{color:#8a9aa6;text-decoration:none}}a{{color:#168acd}}
</style></head>
<body><header><div class="av">א</div><div><h1>אבישי גרינצייג - עדכונים</h1><p>שבוע אחרון · עודכן {now.strftime("%d.%m %H:%M")}</p></div></header><div id="c">{"".join(body)}</div></body></html>'''
sig=hashlib.sha1(json.dumps([(p['id'],p['text'],p['photos'],p['video']) for p in sel],ensure_ascii=False).encode()).hexdigest()[:16]
page=page.replace('<head>',f'<head><!--sig:{sig} t:{int(time.time())}-->',1)
open(f'{D}/index.html','w',encoding='utf-8').write(page)
live=get(f'https://{PROJECT}.pages.dev/{SECRET}/')
mm=re.search(r'<!--sig:(\w+) t:(\d+)-->',live or '')
if mm and mm.group(1)==sig and time.time()-int(mm.group(2))<3300 and '--force' not in sys.argv:
    print('unchanged, skip deploy'); sys.exit(0)
open(f'{OUT}/404.html','w').write('<!DOCTYPE html><meta charset="utf-8"><meta name="robots" content="noindex"><title>404</title>')
open(f'{OUT}/robots.txt','w').write('User-agent: *\nDisallow: /\n')
open(f'{OUT}/_headers','w').write(f"""/*
  Content-Security-Policy: {CSP}
  Referrer-Policy: no-referrer
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  X-Robots-Tag: noindex, nofollow, noarchive, nosnippet
  Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
  Permissions-Policy: geolocation=(), camera=(), microphone=(), payment=(), usb=(), interest-cohort=()
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Resource-Policy: same-origin
  Cache-Control: no-store
""")
print('size MB',sum(os.path.getsize(os.path.join(r,f)) for r,_,fs in os.walk(OUT) for f in fs)/1e6)
if dry: sys.exit(0)
subprocess.check_call(['npx','-y','wrangler@latest','pages','deploy',OUT,'--project-name='+PROJECT,'--branch=main','--commit-dirty=true'])
T=os.environ['CLOUDFLARE_API_TOKEN'];A=os.environ['CLOUDFLARE_ACCOUNT_ID']
def api(m,p):
    return json.loads(urllib.request.urlopen(urllib.request.Request('https://api.cloudflare.com/client/v4'+p,method=m,headers={'Authorization':'Bearer '+T}),timeout=60).read())
deps=api('GET',f'/accounts/{A}/pages/projects/{PROJECT}/deployments')['result']; deps.sort(key=lambda x:x['created_on'],reverse=True)
for dp in deps[1:]:
    try: api('DELETE',f'/accounts/{A}/pages/projects/{PROJECT}/deployments/{dp["id"]}?force=true')
    except Exception as e: print('could not delete',dp['id'][:8],e)
print('LIVE deployed')
