import json,hashlib,re,sys,subprocess,xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urlsplit
urls=[v.text for v in ET.parse('sitemap.xml').iterfind('.//{*}loc')]
assert len(urls)==len(set(urls))
showcases=list(Path('workshop/projects').glob('*/index.html'))
assert len(showcases)==16
assert all('https://shahal806.github.io/'+p.parent.as_posix()+'/' in urls for p in showcases)
assert 'https://shahal806.github.io/' in urls and 'https://shahal806.github.io/studio/' in urls
assert 'Dolce far niente' in Path('index.html').read_text()
assert 'noindex' not in Path('index.html').read_text()
assert Path('google0a1030c0186d0958.html').read_text().strip()=='google-site-verification: google0a1030c0186d0958.html'
for slug,r in json.load(open('releases.json')).items():
 text=Path('projects',slug,'index.html').read_text()
 for a in r['assets']:
  digest=a['digest'][7:]
  assert re.fullmatch('[0-9a-f]{64}',digest) and digest in text and a['browser_download_url'] in text
  if slug=='kairo' and a['name'] in ['source.zip','extension.zip']:
   assert hashlib.sha256(Path('kairo',a['name']).read_bytes()).hexdigest()==digest
  if '--assets' in sys.argv:
   with subprocess.Popen(['curl','-fsSL',a['browser_download_url']],stdout=subprocess.PIPE) as proc:
    assert hashlib.file_digest(proc.stdout,'sha256').hexdigest()==digest and proc.wait()==0
if '--browser' in sys.argv:
 from playwright.sync_api import sync_playwright
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  t=b.new_page(permissions=['clipboard-read','clipboard-write'])
  for w in [360,768,1320]:
   t.set_viewport_size({'width':w,'height':850})
   for u in urls[:7]:
    t.goto('http://localhost:8172'+urlsplit(u).path)
    assert t.locator('link[rel=canonical]').get_attribute('href')==u
    assert t.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,u)
    if t.locator('.file button').count():
     t.locator('.file button').first.click()
     assert t.evaluate('navigator.clipboard.readText()')==t.locator('code').first.inner_text()
    if u==urls[0]:t.screenshot(path='/tmp/site%d.png'%w,full_page=True)
  b.close()
print('Checks passed')

# Catalog navigation and project status are part of the published interface.
shelf = Path('studio/index.html').read_text()
assert shelf.count('type="search"') == 1, 'Classic Catalog should have one search field'
assert shelf.count('data-project-card') == 17, 'Project shelf should show all 17 projects'
assert 'data-filter="all"' in shelf and 'data-filter="development"' in shelf
home = Path('index.html').read_text()
assert 'href="#developments"' in home and 'id="developments"' in home
assert home.index('id="project-gallery"') < home.index('id="developments"') < home.index('id="relay"')
assert home.count('id="relay"') == 1
assert '/studio/' in home
for page in (home, shelf):
 assert 'href="/wakethief/"' in page
 assert 'href="https://github.com/Shahal806/wakethief"' in page
assert shelf.count('class="project-fact"') == 17, 'Each project needs a distinct fun fact'

# Last Bar: the page, its files and the playable copy belong together.
game = Path('workshop/projects/last-bar/index.html').read_text()
assert 'href="/last-bar/"' in game and Path('workshop/assets/last-bar.mp4').exists()
for name in ('index.html', 'style.css', 'rules.js', 'game.js', 'icon.png'):
 assert Path('last-bar', name).exists(), name
