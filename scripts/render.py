from pathlib import Path
from html import escape
import json
base='https://shahal806.github.io'
gh='https://github.com/Shahal806'
releases=json.loads(Path('releases.json').read_text())
projects=[
('orbit','Orbit','Calendar calculator for Windows and Linux','Turn a year wheel to compare the same date across years. Keep measurements and notes alongside the calculation.','calendar','Release candidate · 1.0.0-rc.2','Extract the archive for your operating system, or use the Debian package. Windows builds are unsigned. Historical data comes from your own records or imported data.'),
('pocket-llama-portable','Pocket Llama','Offline chat for Windows x64','The portable Windows release includes Qwen2.5 1.5B Instruct and the llama.cpp CPU runtime. The repository source ZIP includes neither.','pocket','Windows · 1.0.0','For the desktop app, download Pocket-Llama-Windows-x64.zip. Extract the whole folder and open Pocket Llama.exe. Allow 3 GB while unpacking. The executable is unsigned. The manual launcher needs separate runtime and model downloads. The GGUF alone requires a compatible runtime.'),
('kairo','Kairo','A desktop workbench and Chromium extension','Search local tools, compare two texts and save a working note without switching apps. Open the scratchpad from any tool with Alt+J.','kairo','Preview · 0.3.0','Extract the Windows or Linux x64 archive and launch Kairo. Both are unsigned. For Chromium, extract extension.zip and choose Load unpacked in developer mode. AI requires a provider. Online features may send data externally. Export your notes before updating.'),
('fixmydoc','FixMyDoc','Private PDF & document studio','Merge, split, compress, edit, redact, protect, OCR and convert PDFs, Word, Excel and Markdown locally in your browser.','fixmydoc','Browser','Open any standalone tool directly by hash or press Ctrl+K to switch tools. Everything runs locally on your device, works offline after the first visit, and exports clean UTF-8 and Arabic PDFs.'),
('local-model-scorecard','Local Model Scorecard','Blind comparison','Choose between two answers before revealing the model names.','local-model-scorecard','Browser','Paste both answers and choose the stronger one. This compares supplied answers and does not run the models.'),
('document-desk','Document Desk','Text search','Find a passage in local text or Markdown and cite its line numbers.','document-desk','Browser','Choose a text document and search for a phrase. Scanned PDFs require text extraction first.'),
('checksum-verify-local','Local SHA-256 Checker','File verification','Check a file against a published SHA-256 fingerprint without uploading it.','checksum-verify-local','Browser','Copy the 64-character fingerprint next to a download. Open the checker, select your file and compare the values. A match confirms identical bytes. It does not establish who created them.')]
extras=[('local-reference-assistant','Local Reference Assistant','Run a local model with optional spreadsheet references.'),('tri-lingual-eval-cards','Multilingual Eval Cards','Compare responses to 18 prompts across six languages.'),('folder-diff-report','Folder Diff Report','Check a backup against its source without modifying either folder.'),('jsonl-clean-check','JSONL Clean Check','Locate malformed records and missing fields in JSON Lines files.'),('retro-library-check','Retro Library Check','Review file counts and folder sizes in a game library.')]
def page(path,title,desc,body,pic,kind):
 url=base+path
 data={'@context':'https://schema.org','@type':kind,'url':url,'name':title,'description':desc,'image':base+'/images/'+pic+'.png','author':{'@type':'Person','name':'Shahal','sameAs':[gh]}}
 if kind=='SoftwareApplication':data['operatingSystem']='Windows' if path.endswith('portable/') else 'Windows, Linux' if path.endswith('orbit/') else 'Windows, Linux, Chromium' if path.endswith('kairo/') else 'Web browser'
 html=f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{escape(title)} · Shahal806</title>
<meta name="description" content="{escape(desc)}"><link rel="canonical" href="{url}"><meta property="og:type" content="website"><meta property="og:url" content="{url}"><meta property="og:title" content="{escape(title)}"><meta property="og:description" content="{escape(desc)}"><meta property="og:image" content="{data['image']}">
<link rel="stylesheet" href="/portfolio.css"><script type="application/ld+json">{json.dumps(data)}</script><script defer src="/copy.js"></script></head>
<body><header><a class="mark" href="/">Shahal<b>806</b></a><nav><a href="/#work">Apps</a><a href="/#browser">Browser tools</a><a href="{gh}">GitHub ↗</a></nav></header><main>{body}</main>
<footer id="contact"><span>Shahal · Kaizen</span><nav><a href="{gh}">GitHub ↗</a><a href="https://huggingface.co/sharah">Hugging Face ↗</a><a href="/sitemap.xml">Sitemap</a></nav></footer></body></html>'''
 dest=Path('.'+path)/'index.html'
 dest.parent.mkdir(exist_ok=True,parents=True)
 dest.write_text(html)
def detail(p):return '/projects/'+p[0]+'/'
def card(p):
 slug,name,short,desc,pic,status,_=p
 action=f'<a href="/{slug}/">Open tool ↗</a>' if status=='Browser' else f'<a href="{detail(p)}#downloads">Downloads &amp; SHA-256 ↓</a>'
 return f'<article><a class="shot {pic}" href="{detail(p)}"><img loading="lazy" src="/images/{pic}.png" alt="{name} interface"></a><div class="line"><h3><a href="{detail(p)}">{name}</a></h3><span class="tag">{status}</span></div><p>{desc}</p>{action}</article>'
home='''<div class="hero"><div><p class="over">Shahal / Independent software</p><h1>Tools I build for my own desk.</h1><p>Orbit compares dates across years. Pocket Llama runs from a USB drive. Small tools for checking files and answers.</p><a class="action" href="/projects/orbit/">Explore Orbit →</a></div><figure><img src="/images/scientific.png" alt="Orbit scientific keypad"><img src="/images/calendar.png" alt="Orbit year wheel"></figure></div>
<section id="work"><div class="line"><h2>Desktop apps</h2><a href="/projects/orbit/#downloads">Orbit downloads &amp; SHA-256 ↓</a></div><div class="pair">'''+''.join(map(card,projects[1:3]))+'''</div></section><section id="browser"><h2>Open in your browser</h2><div class="pair">'''+''.join(map(card,projects[3:]))+'</div></section><section><h2>More projects</h2>'
for i,(slug,name,desc) in enumerate(extras,1):
 home+=f'<div class="row"><span class="no">0{i}</span><h3>{name}</h3><p>{desc}</p><a href="{gh}/{slug}">Source ↗</a></div>'
home+='''</section><section><p class="over">In development</p><h2>Relay</h2><p>Account-free file transfer between a phone and a computer using Flutter and WebRTC. Source only.</p><a href="https://github.com/Shahal806/relay">View development ↗</a></section>'''
page('/','Shahal’s software portfolio','Explore Orbit, Pocket Llama, Kairo, FixMyDoc and browser tools for documents, model comparisons and file verification.',home,'calendar','WebSite')
for p in projects:
 slug,name,short,desc,pic,status,how=p
 repo=gh+'/'+slug if slug!='kairo' else gh+'/Shahal806.github.io/tree/main/_kairo'
 action='<a class="action" href="#downloads">Downloads &amp; SHA-256 ↓</a>' if slug in releases else f'<a class="action" href="/{slug}/">Open tool ↗</a>'
 body=f'<div class="detail"><p class="over">{status}</p><h1>{name}</h1><p>{desc}</p>{action} &nbsp; <a href="{repo}">Source ↗</a></div><section><div class="pair"><div><h2>{short}</h2><p>{how}</p></div><a href="/images/{pic}.png"><img class="preview" alt="{name} screenshot" src="/images/{pic}.png"></a></div></section>'
 if slug in releases:
  r=releases[slug]
  body+=f'''<section id="downloads"><h2>Downloads</h2><p>Version {r['tag_name']} · <a href="{r['html_url']}">Release notes</a></p><p>Copy the SHA-256 value beside your file and compare it with the <a href="/checksum-verify-local/">local checker</a> before opening it.</p>'''
  for a in r['assets']:
   n=a['name']
   body+=f'''<div class="file"><div class="line"><a href="{a['browser_download_url']}">{n} ↓</a><small>{a['size']:,} bytes</small></div><small>SHA-256</small><div class="line"><code>{a['digest'][7:]}</code><button aria-label="Copy SHA-256 for {n}">Copy</button></div></div>'''
  body+='</section>'
 page(detail(p),name,desc,body,pic,'SoftwareApplication')
urls=['/']+[detail(p) for p in projects]+['/'+p[0]+'/' for p in projects[3:]]
Path('sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'  <url><loc>{base+u}</loc></url>\n' for u in urls)+'</urlset>\n')
