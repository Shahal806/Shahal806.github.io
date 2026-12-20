from pathlib import Path
from html import escape
import json

base = 'https://shahal806.github.io'
gh = 'https://github.com/Shahal806'
releases = json.loads(Path('releases.json').read_text())

projects = [
    (
        'orbit',
        'Orbit',
        'Calendar calculator for Windows and Linux',
        'Turn a year wheel to compare the same date across years, paired with a scientific keypad, unit converter, custom formulas, and dated notes.',
        'calendar',
        'v1.0.0-rc.2',
        'Extract the archive for your operating system, or install the Debian package on Debian-based Linux. Windows builds are unsigned. Notes, formulas, and readings stay locally in SQLite.',
        'Windows · Linux',
        '0BSD',
        'orbit calendar calculator year wheel scientific units formulas notes desktop windows linux'
    ),
    (
        'pocket-llama-portable',
        'Pocket Llama',
        'Portable offline model runner for Windows x64',
        'Self-contained Windows release bundling Qwen2.5 1.5B Instruct and the llama.cpp CPU runtime so it runs directly from a PC folder or USB drive.',
        'pocket',
        'Windows · 1.0.0',
        'Download Pocket-Llama-Windows-x64.zip, extract the full folder (allow 3 GB while unpacking), and open Pocket Llama.exe. The executable is unsigned. The repository source ZIP contains launcher scripts only; the standalone GGUF requires a compatible runtime.',
        'Windows x64',
        'Apache-2.0',
        'pocket llama portable offline windows usb qwen llama.cpp gguf desktop'
    ),
    (
        'kairo',
        'Kairo',
        'Desktop workbench and Chromium extension',
        'Search local tools, compare two texts, and keep a fast working scratchpad (Alt+J) without switching apps.',
        'kairo',
        'Preview · 0.3.0',
        'Extract the Windows or Linux x64 archive and open Kairo (both builds are unsigned). For Chromium, unpack extension.zip and choose Load unpacked in developer mode. Optional network providers may send data externally; export your local notes before upgrading.',
        'Windows · Linux · Chromium',
        'Open source',
        'kairo workbench desktop chromium extension notes scratchpad diff compare search'
    ),
    (
        'fixmydoc',
        'FixMyDoc',
        'Private, offline-ready PDF & document studio',
        '48 standalone tools to merge, split, compress, edit, redact, protect, OCR, and convert PDFs, Word, Excel, Markdown, and JSON locally in your browser.',
        'fixmydoc',
        'Browser',
        'Open any standalone tool directly by hash (#merge, #split, #redact, #ocr, #word, #excel) or press Ctrl+K to jump between tools. Everything runs on your device, works offline after the first visit, and exports clean UTF-8 and Arabic PDFs.',
        'Web · Offline PWA',
        'MIT',
        'fixmydoc pdf merge split compress edit redact sign protect unlock ocr word docx excel xlsx markdown json arabic browser'
    ),
    (
        'local-model-scorecard',
        'Local Model Scorecard',
        'Blind side-by-side answer grading',
        'Paste two outputs, score them blind without seeing their labels, then reveal which source produced each answer.',
        'local-model-scorecard',
        'Browser',
        'Paste both answers, start a blind review, score each response, and reveal the original labels. Everything stays in your browser with zero uploads or external calls.',
        'Web · Zero uploads',
        'MIT',
        'scorecard blind review compare grade two answers browser'
    ),
    (
        'document-desk',
        'Document Desk',
        'Local text search with line citations',
        'Search local manuals, logs, or Markdown notes and pull exact matching passages with line numbers.',
        'document-desk',
        'Browser',
        'Open a local UTF-8 TXT or Markdown file (or paste text) and search by phrase to view matching excerpts and exact line numbers. Nothing leaves your browser.',
        'Web · Zero uploads',
        'MIT',
        'document desk search markdown text passages line citations browser'
    ),
    (
        'checksum-verify-local',
        'Local SHA-256 Checker',
        'Browser-local file integrity verification',
        'Verify any downloaded archive against a publisher’s 64-character SHA-256 fingerprint without uploading the file.',
        'checksum-verify-local',
        'Browser',
        'Copy the 64-character SHA-256 digest beside a download, select the file locally, and verify identical bytes in-browser using Web Crypto.',
        'Web · Web Crypto',
        'MIT',
        'checksum sha256 sha-256 verify hash fingerprint integrity download browser'
    ),
]

extras = [
    ('local-reference-assistant', 'Local Reference Assistant', 'Offline code and advice CLI with optional read-only Excel and CSV row lookup.', 'Python · CLI', 'local reference assistant excel csv cli llama.cpp'),
    ('tri-lingual-eval-cards', 'Multilingual Eval Cards', '18 structured evaluation prompts across English, Malayalam, Tamil, Hindi, Arabic, and Spanish.', 'JSONL · 6 Languages', 'multilingual eval cards english malayalam tamil hindi arabic spanish'),
    ('folder-diff-report', 'Folder Diff Report', 'Compare a backup directory against its source without modifying either folder.', 'Python · CLI', 'folder diff report backup compare directories cli'),
    ('jsonl-clean-check', 'JSONL Clean Check', 'Catch malformed JSON Lines records, missing required keys, and duplicate IDs before import.', 'Python · CLI', 'jsonl clean check validator json lines dataset cli'),
    ('retro-library-check', 'Retro Library Check', 'Read-only directory counts and byte totals for auditing retro game libraries.', 'Python · CLI', 'retro library check roms folders audit sizes cli'),
]


def fmt_size(n):
    if n >= 1024 ** 3:
        return f'{n / (1024 ** 3):.2f} GB'
    if n >= 1024 ** 2:
        return f'{n / (1024 ** 2):.1f} MB'
    if n >= 1024:
        return f'{n / 1024:.1f} KB'
    return f'{n} B'


def left_rail(active='overview'):
    def link(href, label, key, cnt=''):
        cls = 'rail-link active' if active == key else 'rail-link'
        c = f'<span class="rail-cnt">{cnt}</span>' if cnt else ''
        return f'<a class="{cls}" href="{href}"><span>{escape(label)}</span>{c}</a>'

    return (
        '<aside class="rail-left" aria-label="Workspace navigation">'
        '<div class="rail-group">'
        '<div class="rail-label">Workspace</div>'
        + link('/#overview', 'Overview', 'overview')
        + link('/#browser', 'Browser studios', 'browser', '4')
        + link('/#work', 'Desktop apps', 'work', '3')
        + link('/#utilities', 'CLI utilities', 'utilities', '5')
        + link('/#relay', 'Relay', 'relay')
        + '</div>'
        '<div class="rail-group rail-extra">'
        '<div class="rail-label">Quick launch</div>'
        + link('/fixmydoc/', 'FixMyDoc ↗', 'fixmydoc')
        + link('/checksum-verify-local/', 'SHA-256 Checker ↗', 'checksum')
        + link('/document-desk/', 'Document Desk ↗', 'docdesk')
        + '</div>'
        '<div class="rail-group rail-extra">'
        '<div class="rail-label">Profiles</div>'
        + link(gh, 'GitHub ↗', 'gh')
        + link('https://huggingface.co/sharah', 'Hugging Face ↗', 'hf')
        + link('/sitemap.xml', 'Sitemap', 'sitemap')
        + '</div>'
        '</aside>'
    )


def home_inspector():
    return (
        '<aside class="rail-right" aria-label="Profile and release inspector">'
        '<div class="insp-card">'
        '<div class="insp-title">About · Bio</div>'
        '<div class="bio-head"><span class="avatar" aria-hidden="true">K</span><div><b>Shahal (Kaizen)</b><small>@Shahal806</small></div></div>'
        '<p>Independent developer building private, offline-first software—browser studios, desktop apps, and focused CLI utilities that stay on your machine.</p>'
        '</div>'
        '<div class="insp-card">'
        '<div class="insp-title">Studio specs</div>'
        '<ul class="spec-list">'
        '<li><span>Processing</span><strong>100% Local</strong></li>'
        '<li><span>Tracking / Ads</span><strong>None</strong></li>'
        '<li><span>Browser studios</span><strong>4 Live</strong></li>'
        '<li><span>Desktop builds</span><strong>SHA-256 Verified</strong></li>'
        '<li><span>CLI utilities</span><strong>5 Open-Source</strong></li>'
        '</ul></div>'
        '<div class="insp-card">'
        '<div class="insp-title">Latest verified builds</div>'
        '<div class="rel-links">'
        '<a class="rel-link" href="/projects/orbit/#downloads"><span>Orbit</span><small>v1.0.0-rc.2</small></a>'
        '<a class="rel-link" href="/projects/kairo/#downloads"><span>Kairo</span><small>v0.3.0</small></a>'
        '<a class="rel-link" href="/projects/pocket-llama-portable/#downloads"><span>Pocket Llama</span><small>v1.0.0</small></a>'
        '</div></div>'
        '<div class="insp-card">'
        '<div class="insp-title">How I build</div>'
        '<ul class="principles-list">'
        '<li><strong>On-device first:</strong> Files never leave your computer or browser tab.</li>'
        '<li><strong>Verifiable builds:</strong> Every release publishes SHA-256 checksums.</li>'
        '<li><strong>Zero bloat:</strong> Clean static code and native apps built to last.</li>'
        '</ul></div>'
        '</aside>'
    )


def detail_inspector(p, repo):
    slug, name, short, desc, pic, status, how, platform, lic, _ = p
    rel_block = ''
    if slug in releases:
        r = releases[slug]
        rel_block = (
            '<div class="insp-card">'
            '<div class="insp-title">Release verification</div>'
            '<ul class="spec-list">'
            f'<li><span>Tag</span><strong>{escape(r["tag_name"])}</strong></li>'
            f'<li><span>Artifacts</span><strong>{len(r["assets"])} files</strong></li>'
            '<li><span>Checksums</span><strong>SHA-256</strong></li>'
            '</ul>'
            f'<a class="pill-btn" href="{r["html_url"]}">Release notes ↗</a>'
            '</div>'
        )
    else:
        rel_block = (
            '<div class="insp-card">'
            '<div class="insp-title">Runtime guarantees</div>'
            '<ul class="spec-list">'
            '<li><span>Uploads</span><strong>0 bytes</strong></li>'
            '<li><span>Accounts</span><strong>Not required</strong></li>'
            '<li><span>Local run</span><strong>Supported</strong></li>'
            '</ul>'
            f'<a class="pill-btn pri" href="/{slug}/">Launch in browser ↗</a>'
            '</div>'
        )
    return (
        '<aside class="rail-right" aria-label="Project specifications">'
        '<div class="insp-card">'
        '<div class="insp-title">Project specs</div>'
        '<ul class="spec-list">'
        f'<li><span>Project</span><strong>{escape(name)}</strong></li>'
        f'<li><span>Status</span><strong>{escape(status)}</strong></li>'
        f'<li><span>Platform</span><strong>{escape(platform)}</strong></li>'
        f'<li><span>License</span><strong>{escape(lic)}</strong></li>'
        '</ul>'
        f'<a class="pill-btn" href="{repo}">View source ↗</a>'
        '</div>'
        + rel_block
        + '<div class="insp-card">'
        '<div class="insp-title">Author</div>'
        '<div class="bio-head"><span class="avatar" aria-hidden="true">K</span><div><b>Shahal (Kaizen)</b><small>@Shahal806</small></div></div>'
        '<p>Independent offline-first software. Browse all tools on the <a href="/">studio home</a>.</p>'
        '</div>'
        '</aside>'
    )


def page(path, title, desc, body, pic, kind, active='overview', inspector='', show_search=False):
    url = base + path
    data = {
        '@context': 'https://schema.org',
        '@type': kind,
        'url': url,
        'name': title,
        'description': desc,
        'image': base + '/images/' + pic + '.png',
        'author': {'@type': 'Person', 'name': 'Shahal (Kaizen)', 'sameAs': [gh]}
    }
    if kind == 'SoftwareApplication':
        if path.endswith('portable/'):
            data['operatingSystem'] = 'Windows'
        elif path.endswith('orbit/'):
            data['operatingSystem'] = 'Windows, Linux'
        elif path.endswith('kairo/'):
            data['operatingSystem'] = 'Windows, Linux, Chromium'
        else:
            data['operatingSystem'] = 'Web browser'
    search_html = (
        '<label class="top-search">'
        '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="9" cy="9" r="6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M13.5 13.5L17.5 17.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
        '<input id="studio-q" type="search" placeholder="Search tools, apps, or utilities…" aria-label="Search portfolio" autocomplete="off">'
        '<span class="kbd" aria-hidden="true">Ctrl K</span>'
        '</label>'
        if show_search
        else '<span style="flex:1"></span>'
    )
    html = (
        f'<!doctype html><html lang="en"><head>'
        f'<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
        f'<title>{escape(title)} · Shahal806</title>'
        f'<meta name="description" content="{escape(desc)}">'
        f'<meta name="theme-color" content="#0b57d0">'
        f'<link rel="canonical" href="{url}">'
        f'<meta property="og:type" content="website">'
        f'<meta property="og:url" content="{url}">'
        f'<meta property="og:title" content="{escape(title)}">'
        f'<meta property="og:description" content="{escape(desc)}">'
        f'<meta property="og:image" content="{data["image"]}">'
        f'<link rel="stylesheet" href="/portfolio.css">'
        f'<script type="application/ld+json">{json.dumps(data)}</script>'
        f'<script defer src="/copy.js"></script>'
        f'</head><body>'
        f'<header class="studio-top"><div class="studio-top-in">'
        f'<a class="mark" href="/"><span class="mark-badge" aria-hidden="true">K</span><span>Shahal<b>806</b></span><span class="mark-sub">Studio</span></a>'
        f'{search_html}'
        f'<div class="top-actions">'
        f'<a class="pill-btn hide-sm" href="{gh}">GitHub ↗</a>'
        f'<a class="pill-btn pri" href="/fixmydoc/">FixMyDoc ↗</a>'
        f'</div></div></header>'
        f'<div class="studio-shell">'
        f'{left_rail(active)}'
        f'<main class="studio-main">{body}</main>'
        f'{inspector}'
        f'</div>'
        f'<footer class="site-footer" id="contact"><div class="site-footer-in">'
        f'<span><strong>Shahal · Kaizen</strong> — Private, offline-first software.</span>'
        f'<nav class="foot-nav" aria-label="Footer">'
        f'<a href="{gh}">GitHub ↗</a>'
        f'<a href="https://huggingface.co/sharah">Hugging Face ↗</a>'
        f'<a href="/sitemap.xml">Sitemap</a>'
        f'</nav></div></footer></body></html>'
    )
    if path == '/studio/':
        html = html.replace('href="/#', 'href="/studio/#')
    dest = Path('.' + path) / 'index.html'
    dest.parent.mkdir(exist_ok=True, parents=True)
    dest.write_text(html)


def detail(p):
    return '/projects/' + p[0] + '/'


def card(p):
    slug, name, short, desc, pic, status, _, platform, lic, kw = p
    is_browser = status == 'Browser'
    cat = 'browser' if is_browser else 'desktop'
    badge_cls = 'tag live' if is_browser else 'tag'
    href = f'/{slug}/' if is_browser else f'{detail(p)}#downloads'
    primary = (
        f'<a href="/{slug}/">Open tool ↗</a><a class="sec-a" href="{detail(p)}">Details →</a>'
        if is_browser
        else f'<a href="{detail(p)}#downloads">Downloads &amp; SHA-256 ↓</a><a class="sec-a" href="{detail(p)}">Overview →</a>'
    )
    return (
        f'<article class="card" data-item data-cat="{cat}" data-href="{href}" '
        f'data-title="{escape(name)}" data-sub="{escape(short)}" data-badge="{escape(status)}" data-search="{escape(kw)}">'
        f'<a class="shot {pic}" href="{detail(p)}">'
        f'<img loading="lazy" src="/images/{pic}.png" alt="{escape(name)} interface"></a>'
        f'<div class="card-body">'
        f'<div class="line"><h3><a href="{detail(p)}">{escape(name)}</a></h3><span class="{badge_cls}">{escape(status)}</span></div>'
        f'<p>{escape(desc)}</p>'
        f'<div class="spec-strip"><span class="tag">{escape(platform)}</span><span class="tag">{escape(lic)}</span></div>'
        f'<div class="card-links">{primary}</div>'
        f'</div></article>'
    )


home = (
    '<section class="studio-hero" id="overview">'
    '<span class="over">Shahal · Kaizen · Independent Software</span>'
    '<h1>Private, offline-first software built for everyday work.</h1>'
    '<p class="lead">Fast, self-contained browser studios, desktop applications, and focused CLI utilities. Everything stays on your device—no accounts, no telemetry, and SHA-256 verified downloads.</p>'
    '<div class="launcher-box">'
    '<div class="launcher-row">'
    '<input id="launcher-q" type="search" placeholder="What do you need to do? (e.g. merge pdf, verify sha256, orbit, folder diff…)" aria-label="Quick tool launcher" autocomplete="off">'
    '<button type="button" class="pill-btn pri" id="launcher-go">Open</button>'
    '</div>'
    '<div class="starter-chips" aria-label="Quick suggestions">'
    '<button type="button" class="starter-chip" data-starter="pdf">Merge or redact PDF</button>'
    '<button type="button" class="starter-chip" data-starter="sha256">Verify SHA-256</button>'
    '<button type="button" class="starter-chip" data-starter="orbit">Compare dates across years</button>'
    '<button type="button" class="starter-chip" data-starter="markdown">Search local Markdown</button>'
    '<button type="button" class="starter-chip" data-starter="diff">Diff two folders</button>'
    '<button type="button" class="starter-chip" data-starter="kairo">Open Kairo workbench</button>'
    '</div>'
    '<div class="launcher-results hide" id="launcher-results" aria-live="polite"></div>'
    '</div>'
    '</section>'
    '<div class="filter-bar">'
    '<div class="filter-chips" role="group" aria-label="Filter catalog">'
    '<button type="button" class="fchip" data-filter="all" aria-pressed="true">All (13)</button>'
    '<button type="button" class="fchip" data-filter="browser" aria-pressed="false">Browser studios (4)</button>'
    '<button type="button" class="fchip" data-filter="desktop" aria-pressed="false">Desktop apps (4)</button>'
    '<button type="button" class="fchip" data-filter="cli" aria-pressed="false">CLI utilities (5)</button>'
    '</div>'
    '<span class="tag live">All local · Zero uploads</span>'
    '</div>'
    '<section class="cat-sec" id="browser" data-cat-sec>'
    '<div class="sec-head"><div><h2>Browser studios</h2>'
    '<p>Run directly in your browser tab—offline-ready with zero server uploads.</p></div>'
    '<a class="sec-link" href="/fixmydoc/">Launch FixMyDoc ↗</a></div>'
    '<div class="pair">' + ''.join(map(card, projects[3:])) + '</div>'
    '</section>'
    '<section class="cat-sec" id="work" data-cat-sec>'
    '<div class="sec-head" id="desktop"><div><h2>Desktop applications</h2>'
    '<p>Portable releases for Windows and Linux with published SHA-256 checksums.</p></div>'
    '<a class="sec-link" href="/projects/orbit/#downloads">Orbit downloads ↓</a></div>'
    '<div class="trio">' + ''.join(map(card, projects[:3])) + '</div>'
    '</section>'
    '<section class="cat-sec" id="utilities" data-cat-sec>'
    '<div class="sec-head"><div><h2>Command-line &amp; open-source utilities</h2>'
    '<p>Single-purpose Python scripts and evaluation sets with minimal dependencies.</p></div></div>'
    '<div class="list-card">'
)
for i, (slug, name, desc, spec, kw) in enumerate(extras, 1):
    home += (
        f'<div class="row" data-item data-cat="cli" data-href="{gh}/{slug}" '
        f'data-title="{escape(name)}" data-sub="{escape(desc)}" data-badge="{escape(spec)}" data-search="{escape(kw)}">'
        f'<span class="no">0{i}</span>'
        f'<h3>{escape(name)}</h3><p>{escape(desc)}</p>'
        f'<a href="{gh}/{slug}">Source ↗</a></div>'
    )
home += (
    '</div></section>'
    '<section class="cat-sec" id="relay" data-cat-sec>'
    '<div class="feature-card" data-item data-cat="desktop" data-href="https://github.com/Shahal806/relay" '
    'data-title="Relay" data-sub="Account-free peer-to-peer file &amp; clipboard transfer" data-badge="In development" data-search="relay flutter webrtc p2p transfer clipboard android windows linux">'
    '<div><span class="over" style="margin-bottom:8px">In active development</span>'
    '<h3>Relay</h3>'
    '<p>Account-free peer-to-peer file and clipboard transfer between phones and computers using Flutter and WebRTC.</p></div>'
    '<a class="pill-btn" href="https://github.com/Shahal806/relay">View repository ↗</a>'
    '</div></section>'
)

page(
    '/studio/',
    'Shahal (Kaizen) — Private, Offline-First Software',
    'Independent software studio by Shahal (Kaizen): FixMyDoc, Orbit, Kairo, Pocket Llama, Relay, and offline-first browser and CLI tools.',
    home,
    'fixmydoc',
    'WebSite',
    active='overview',
    inspector=home_inspector(),
    show_search=True
)

for p in projects:
    slug, name, short, desc, pic, status, how, platform, lic, _ = p
    repo = gh + '/' + slug if slug != 'kairo' else gh + '/Shahal806.github.io/tree/main/_kairo'
    action = (
        '<a class="action" href="#downloads">Downloads &amp; SHA-256 ↓</a>'
        if slug in releases
        else f'<a class="action" href="/{slug}/">Open tool ↗</a>'
    )
    body = (
        f'<nav class="crumb" aria-label="Breadcrumb"><a href="/">Workspace</a><span aria-hidden="true">/</span><span>{escape(name)}</span></nav>'
        f'<div class="detail-head">'
        f'<span class="over">{escape(status)}</span>'
        f'<h1>{escape(name)}</h1>'
        f'<p class="lead">{escape(desc)}</p>'
        f'<div class="detail-actions">{action}<a class="pill-btn" href="{repo}">Source on GitHub ↗</a></div>'
        f'</div>'
        f'<a class="preview-wrap" href="/images/{pic}.png"><img class="preview" alt="{escape(name)} screenshot" src="/images/{pic}.png"></a>'
        f'<div class="detail-notes"><h2>{escape(short)}</h2><p>{escape(how)}</p></div>'
    )
    if slug in releases:
        r = releases[slug]
        body += (
            f'<section class="cat-sec" id="downloads">'
            f'<div class="sec-head"><div><h2>Downloads &amp; SHA-256</h2>'
            f'<p>Version {escape(r["tag_name"])} · <a href="{r["html_url"]}">Release notes ↗</a>. '
            f'Verify the 64-character SHA-256 digest with the <a href="/checksum-verify-local/">local checker</a> before opening.</p></div></div>'
            f'<div class="files-list">'
        )
        for a in r['assets']:
            n = a['name']
            body += (
                f'<div class="file">'
                f'<div class="line"><a href="{a["browser_download_url"]}">{escape(n)} ↓</a>'
                f'<small>{fmt_size(a["size"])} ({a["size"]:,} bytes)</small></div>'
                f'<div class="hash-row"><code>{a["digest"][7:]}</code>'
                f'<button type="button" aria-label="Copy SHA-256 for {escape(n)}">Copy</button></div>'
                f'</div>'
            )
        body += '</div></section>'
    active_key = 'browser' if status == 'Browser' else 'work'
    page(
        detail(p),
        name,
        desc,
        body,
        pic,
        'SoftwareApplication',
        active=active_key,
        inspector=detail_inspector(p, repo),
        show_search=False
    )

urls = ['/'] + [detail(p) for p in projects] + ['/' + p[0] + '/' for p in projects[3:]]
urls += ['/studio/'] + ['/' + p.parent.as_posix() + '/' for p in sorted(Path('workshop/projects').glob('*/index.html'))]
Path('sitemap.xml').write_text(
    '<?xml version="1.0" encoding="UTF-8"?>\n'
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + ''.join(f'  <url><loc>{base + u}</loc></url>\n' for u in urls)
    + '</urlset>\n'
)
