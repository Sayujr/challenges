#!/usr/bin/env python3
"""Regenerates the static SEO files from data/*.json. Safe to rerun.
Writes tasks/<slug>/index.html, tasks/index.html, sitemap.xml, robots.txt,
and updates the marked blocks in index.html and kids/index.html."""
import json, re, html, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://challenges.wanderingmirages.com'
def J(p): return json.load(open(os.path.join(ROOT, p), encoding='utf-8'))
COPY, TASKS, CH, RB = J('data/copy.json'), J('data/tasks.json')['tasks'], J('data/challenges.json'), J('data/riku-books.json')
TM = {t['id']: t for t in TASKS}
MAIN, ADV = CH['mirage']['main'], CH['mirage']['advanced']
REST = [t['id'] for t in TASKS if t['id'] not in MAIN + ADV]
LISTED = MAIN + ADV + [i for i in REST if not TM[i].get('mergedInto')]
ALL = MAIN + ADV + REST
e = lambda s: html.escape(str(s), quote=True)
N = COPY['notes']
TITLE = 'The 2027 Reading Challenge: 21 Tasks, Book Bingo and Book Lists'
SITE_NAME = COPY['app']['title']
IMG = SITE + '/img/mirage-card.png'

def slugs():
    seen, out = {}, {}
    for i in ALL:
        s = re.sub(r'[^a-z0-9]+', '-', TM[i]['short'].lower()).strip('-')
        if s in seen: s = s + '-' + re.sub(r'[^a-z0-9]+', '-', i.lower())
        seen[s] = i; out[i] = s
    return out
SL = slugs()
def url(i): return '%s/tasks/%s/' % (SITE, SL[i])

def short_desc(text, n=158):
    if len(text) <= n: return text
    out = ''
    for s in re.split(r'(?<=[.!?])\s+', text):
        if len(out) + len(s) + 1 > n: break
        out = (out + ' ' + s).strip()
    return out or text[:n]

def gr_img(key): return 'https://i.gr-assets.com/images/S/compressed.photo.goodreads.com/books/%s._SY180_.jpg' % key
HEAD_ASSETS = '''<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,400;6..72,500;6..72,600&family=Inter:wght@400;500;600;700;800&display=swap">
<link rel="stylesheet" href="https://unpkg.com/@phosphor-icons/web@2.1.1/src/duotone/style.css">
<link rel="stylesheet" href="https://unpkg.com/@phosphor-icons/web@2.1.1/src/bold/style.css">
<link rel="stylesheet" href="/style.css">'''

META = '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
def head(title, desc, canon, extra=''):
    return '''<title>%s</title>
<meta name="description" content="%s">
<link rel="canonical" href="%s">
<meta property="og:type" content="website">
<meta property="og:site_name" content="%s">
<meta property="og:title" content="%s">
<meta property="og:description" content="%s">
<meta property="og:url" content="%s">
<meta property="og:image" content="%s">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="%s">
<meta name="twitter:description" content="%s">
<meta name="twitter:image" content="%s">%s''' % (e(title), e(desc), canon, e(SITE_NAME), e(title), e(desc), canon, IMG, e(title), e(desc), IMG, extra)

def ld(o): return '\n<script type="application/ld+json">%s</script>' % json.dumps(o, ensure_ascii=False)

def task_page(i):
    x = TM[i]
    title = '%s: Book Suggestions | 2027 Reading Challenge' % x['name']
    desc = short_desc(x['note'])
    b = '<div class="top"><a class="bk" href="/tasks/" aria-label="%s"><i class="ph-bold ph-arrow-left"></i></a><div><div class="ttl">%s</div></div></div>' % (e(COPY['app']['back']), e(SITE_NAME))
    b += '<div class="td"><div class="sh">%s</div><h1 class="h1">%s: 2027 reading challenge</h1><p class="tnote">%s</p>' % (e(x['short']), e(x['name']), e(x['note']))
    if x.get('links'):
        b += '<div class="sgx tl">' + ''.join('<a href="%s" rel="noopener"><i class="ph-duotone ph-arrow-square-out"></i>%s</a>' % (e(l['url']), e(l['label'])) for l in x['links']) + '</div>'
    sg = [(g, RB[g]) for g in x.get('suggest', []) if g in RB]
    if sg:
        b += '<h2 class="sgh">%s</h2><div class="sgl">' % e(N['suggestions'])
        for g, k in sg:
            avg = ''
            if k.get('gr_avg'):
                r = round(float(k['gr_avg']))
                st = ''.join('<i class="ph-duotone ph-star%s"></i>' % (' on' if n <= r else '') for n in range(1, 6))
                avg = '<span class="gr"><span class="stars gs">%s</span><em>%s</em></span>' % (st, e(N['grAvg'].format(avg='%.2f' % float(k['gr_avg']))))
            rv = '<a class="rv" href="%s">%s</a>' % (e(k['review']), e(N['review'])) if k.get('review') else ''
            b += '<div class="sg" data-bookcard="1" data-gr-id="%s"><img alt="" loading="lazy" width="40" height="60" src="%s"><div><b>%s</b><span>%s</span>%s<span class="rg"><span class="sx">★</span>%s</span>%s</div></div>' % (e(g), gr_img(k['cover']), e(k['title']), e(k['author']), avg, e(N['rikuGave'].format(n=k['rating'])), rv)
        b += '</div>'
    q = re.sub(r'%20', '+', __import__('urllib.parse').parse.quote(x.get('q') or x['short']))
    b += '<div class="sgx"><a href="https://www.goodreads.com/search?q=%s&amp;search_type=lists" rel="noopener"><i class="ph-duotone ph-arrow-square-out"></i>%s</a><a href="https://www.nytimes.com/search?query=%s" rel="noopener"><i class="ph-duotone ph-arrow-square-out"></i>%s</a>' % (q, e(N['goodreads']), q, e(N['nyt']))
    if x.get('blog'): b += '<a href="https://wanderingmirages.wordpress.com/browse-reviews/" rel="noopener"><i class="ph-duotone ph-arrow-square-out"></i>%s</a>' % e(N['blog'])
    b += '</div></div><a class="cta" href="/#/start/task/%s">Start the challenge</a>' % SL[i]
    page = '<!DOCTYPE html>\n<html lang="en">\n<head>\n' + META + head(title, desc, url(i), ld({
        '@context': 'https://schema.org', '@type': 'WebPage', 'name': title, 'url': url(i), 'description': desc,
        'isPartOf': {'@type': 'WebSite', 'name': SITE_NAME, 'url': SITE + '/'}})) + '\n' + HEAD_ASSETS + '\n</head>\n<body>\n<main class="app">' + b + '</main>\n<script src="/books-hover.js" defer></script>\n</body>\n</html>\n'
    d = os.path.join(ROOT, 'tasks', SL[i]); os.makedirs(d, exist_ok=True)
    open(os.path.join(d, 'index.html'), 'w', encoding='utf-8').write(page)

def tasks_index():
    title = 'All Tasks: 2027 Reading Challenge'
    desc = COPY['start']['welcome'][1].split('(')[0].strip() if False else 'The main challenge has 21 tasks, with three harder ones for anyone who wants more.'
    def lst(ids): return '<ul class="tl2">' + ''.join('<li><a href="/tasks/%s/"><b>%s</b><span>%s</span></a></li>' % (SL[i], e(TM[i]['short']), e(TM[i]['name'])) for i in ids) + '</ul>'
    b = '<div class="top"><a class="bk" href="/" aria-label="%s"><i class="ph-bold ph-arrow-left"></i></a><div><h1 class="ttl">%s</h1></div></div>' % (e(COPY['app']['back']), e(SITE_NAME))
    b += '<div class="td"><h2 class="sgh">Main challenge tasks</h2>%s<h2 class="sgh">Advanced tasks</h2>%s<h2 class="sgh">More tasks</h2>%s</div><a class="cta" href="/#/sizes">Start the challenge</a>' % (lst(MAIN), lst(ADV), lst([i for i in REST if not TM[i].get('mergedInto')]))
    page = '<!DOCTYPE html>\n<html lang="en">\n<head>\n' + META + head(title, desc, SITE + '/tasks/') + '\n' + HEAD_ASSETS + '\n</head>\n<body>\n<main class="app">' + b + '</main>\n</body>\n</html>\n'
    os.makedirs(os.path.join(ROOT, 'tasks'), exist_ok=True)
    open(os.path.join(ROOT, 'tasks', 'index.html'), 'w', encoding='utf-8').write(page)

def sub(path, tag, content):
    p = os.path.join(ROOT, path); s = open(p, encoding='utf-8').read()
    a, z = '<!--%s-start-->' % tag, '<!--%s-end-->' % tag
    assert a in s and z in s, (path, tag)
    s = re.sub(re.escape(a) + '.*?' + re.escape(z), lambda m: a + content + z, s, flags=re.S)
    open(p, 'w', encoding='utf-8').write(s)

def home():
    desc = 'The main challenge has 21 tasks, with three harder ones for anyone who wants more. Each task tries to point you to a book you might not have picked up on your own.'
    items = [{'@type': 'ListItem', 'position': n + 1, 'name': TM[i]['name'], 'url': url(i)} for n, i in enumerate(MAIN + ADV)]
    j = ld({'@context': 'https://schema.org', '@graph': [
        {'@type': 'WebSite', 'name': SITE_NAME, 'url': SITE + '/', 'description': desc},
        {'@type': 'ItemList', 'name': TITLE, 'numberOfItems': len(items), 'itemListElement': items}]})
    sub('index.html', 'seo-head', '\n' + head(TITLE, desc, SITE + '/', j) + '\n')
    li = lambda ids: '<ul>' + ''.join('<li><a href="/tasks/%s/">%s</a></li>' % (SL[i], e(TM[i]['name'])) for i in ids) + '</ul>'
    w = COPY['start']['welcome']; S = COPY['start']; X = COPY['seo']
    way = lambda href, label, line: '<li><a href="%s"><b>%s</b></a> %s</li>' % (href, e(label), e(line))
    ways = '<h2>%s</h2><ul class="ways">%s%s%s</ul>' % (e(X['waysTitle']),
        way('/#/start/riku', S['joinRiku'], S['joinRikuSub']),
        way('/#/make', S['make'], S['makeSub']),
        way('/#/start/mirage', S['join'], S['joinSub']))
    bingo = '<p>%s <a href="/#/riku">%s</a> &middot; <a href="/tasks/">%s</a></p>' % (e(X['bingo']), e(X['bingoLink']), e(X['listsLink']))
    body = '<div class="seo"><h1>%s</h1><p>%s</p>%s%s<h2>Main challenge tasks</h2>%s<h2>Advanced tasks</h2>%s<p><a href="/tasks/">%s</a></p></div>' % (e(TITLE), e(re.sub(r'\[([^\]]+)\]\([^)]*\)', r'\1', w[0])), ways, bingo, li(MAIN), li(ADV), e(X['allTasks'].format(n=len(LISTED))))
    sub('index.html', 'seo-body', body)

def kids():
    t, d = COPY['kids']['pageTitle'], '%s. %s.' % (COPY['kids']['pageTitle'], COPY['kids']['footRight'])
    sub('kids/index.html', 'seo-head', '\n' + head(t, d, SITE + '/kids/') + '\n')

def maps():
    urls = [SITE + '/', SITE + '/tasks/', SITE + '/kids/'] + [url(i) for i in ALL]
    open(os.path.join(ROOT, 'sitemap.xml'), 'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join('<url><loc>%s</loc></url>\n' % u for u in urls) + '</urlset>\n')
    open(os.path.join(ROOT, 'robots.txt'), 'w').write('User-agent: *\nAllow: /\n\nSitemap: %s/sitemap.xml\n' % SITE)

for i in ALL: task_page(i)
tasks_index(); home(); kids(); maps()
print('built', len(ALL), 'task pages')
