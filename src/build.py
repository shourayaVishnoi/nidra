# Run inside src/: python3 build.py  ->  writes ../public
import base64,re,subprocess
p=open('page.html').read()
# every colour in the styles becomes a variable that a theme can repaint
seen=[]
def var(m):
    c=m.group(1)
    if c not in seen: seen.append(c)
    return f'var(--c-{c})'
hexv=lambda s:re.sub(r'#([0-9a-f]{8}|[0-9a-f]{6})\b',var,s)
p=re.sub(r'(<style>)(.*?)(</style>)',lambda m:m[1]+hexv(m[2])+m[3],p,flags=re.S)
for c in re.findall(r'var\(--c-([0-9a-f]{6,8})\)',p):
    if c not in seen: seen.append(c)
p=p.replace('/*FONTS*/','/*FONTS*/\n:root{'+';'.join(f'--c-{c}:#{c}' for c in seen)+'}',1)
p=p.replace('/*THEME*/',open('theme.js').read()+'const PAGE='+repr(seen)+';',1)
f=lambda n:base64.b64encode(open(n,'rb').read()).decode()
F='fonts/'
fonts=f"""/* Tenor Sans and Albert Sans, SIL Open Font License 1.1 */
@font-face{{font-family:"Tenor Sans";font-display:swap;src:url(data:font/woff2;base64,{f(F+'tenor-sans-latin-400-normal.woff2')}) format("woff2")}}
@font-face{{font-family:"Albert Sans Variable";font-display:swap;font-weight:100 900;src:url(data:font/woff2;base64,{f(F+'albert-sans-latin-wght-normal.woff2')}) format("woff2")}}"""
for fam,wt,path in (('Forum',400,'forum-latin-400-normal.woff2'),('Josefin Sans',300,'josefin-sans-latin-300-normal.woff2'),('Gowun Batang',400,'gowun-batang-latin-400-normal.woff2'),('Zen Old Mincho',400,'zen-old-mincho-latin-400-normal.woff2'),('Jost',300,'jost-latin-300-normal.woff2'),('Marcellus',400,'marcellus-latin-400-normal.woff2'),('Poiret One',400,'poiret-one-latin-400-normal.woff2'),('Kurale',400,'kurale-latin-400-normal.woff2')):
    fonts+=f'\n@font-face{{font-family:"{fam}";font-display:swap;font-weight:{wt};src:url(data:font/woff2;base64,{f(F+path)}) format("woff2")}}'

G=open('voice/lines.json').read().replace('</','<\\/')
for k,v in (('/*GUIDES*/',G),('/*FONTS*/',fonts),('/*DSP*/',open('dsp.js').read()),('/*SCENE*/',open('scene.js').read()+open('worlds.js').read()+open('worlds2.js').read())):
    assert p.count(k)==1,k; p=p.replace(k,v)
# the hosted app: same page, plus what a browser needs to install it and run it offline
import os,hashlib
os.makedirs('../public',exist_ok=True)
head='''<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Nidra"><meta name="apple-mobile-web-app-status-bar-style" content="black">
<meta name="description" content="Sleep and meditation sounds, with a moon that keeps time.">
<script>window.NIDRA_APP=1</script>
'''
a=re.sub(r'<meta name="claude:search"[^>]*>\n','',p).replace('<claude-share></claude-share>','')
a=a.replace('<style>',head+'<style>',1)
open('../public/index.html','w').write(a)
v=hashlib.sha256(a.encode()).hexdigest()[:10]
open('../public/sw.js','w').write("""const C='nidra-%s',VO='nidra-voice',FILES=['./','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable.png','apple-touch-icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!=C&&x!=VO).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// the page itself: newest when online, the kept copy when not
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!='GET'||new URL(r.url).origin!=location.origin)return;
  if(r.mode=='navigate')e.respondWith(fetch(r).then(x=>{if(x.ok){const y=x.clone();e.waitUntil(caches.open(C).then(c=>c.put('./',y)))}return x}).catch(()=>caches.match('./')));
  else if(r.url.includes('/voice/'))e.respondWith(caches.open(VO).then(async c=>{const h=await c.match(r.url);if(h)return h;const x=await fetch(r.url);if(x.ok)await c.put(r.url,x.clone());return x})); // each voice is kept once heard
  else e.respondWith(caches.match(r).then(x=>x||fetch(r)))});
""" % v)
open('../public/manifest.webmanifest','w').write('''{"name":"Nidra","short_name":"Nidra","description":"Sleep and meditation sounds, with a moon that keeps time.","id":"./","start_url":"./","scope":"./","display":"standalone","background_color":"#21151b","theme_color":"#21151b","categories":["health","lifestyle","music"],"icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png"},{"src":"icon-maskable.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]}''')
