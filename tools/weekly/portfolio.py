"""Project reviewed fields independently. Store review evidence outside the public site."""
import datetime as dt
import hashlib
import re
from urllib.parse import unquote
from lxml import html
from evidence import ROOT, REPORT, TODAY, Sources, check, norm, read, save
from inventory import registry, policies, FIXED, APPS, APPLE
from prices import update_aia, update_lcl, TABLES

PUBLIC = ROOT/'weekly-data.json'
MONITOR = ROOT/'data/weekly-documents.json'
VERSION = re.compile(r'[a-zA-Z0-9][a-zA-Z0-9._+/-]{0,100}')


def date(value):
    when = dt.date.fromisoformat(value[:10]).isoformat()
    check(when<=TODAY,'future publication '+when)
    return when


def machine(kind, url, data):
    if kind=='release':
        repo = url.split('/repos/')[1].split('/releases')[0]
        tag = data['tag_name']
        check(VERSION.fullmatch(tag) and not data['draft'] and not data['prerelease']
              and unquote(data['html_url']).lower()==f'https://github.com/{repo}/releases/tag/{tag}'.lower(),
              'wrong project or unstable release '+str(tag)[:90])
        return dict(tag=tag, published=date(data['published_at']))
    if kind=='commit':
        repo = url.split('/repos/')[1].split('/commits/')[0]
        revision = data['sha']
        check(re.fullmatch('[a-f0-9]{40}',revision) and
              data['html_url'].lower()==f'https://github.com/{repo}/commit/{revision}'.lower(),
              'repository HEAD does not match cited repository')
        return dict(revision=revision,modified=date(data['commit']['committer']['date']))
    if kind=='model':
        name = url.split('/api/models/')[1]
        check(name.lower()==data['modelId'].lower() and re.fullmatch('[a-f0-9]{40}',data['sha'])
              and data['private'] is False and data['gated'] in [False,'auto','manual',True],
              'publisher/revision mismatch: '+str(data.get('modelId'))[:130])
        return dict(revision=data['sha'],gated=data['gated'],modified=date(data['lastModified']))
    if kind=='doi':
        message = data['message']
        check(data['status']=='ok' and message['DOI'].lower()==url.split('/works/')[1].lower()
              and message['title'][0] and message['publisher'],'Crossref work mismatch')
        return dict(doi=message['DOI'],updates=sorted(x['DOI'] for x in message.get('update-to',[])),
                    relations=sorted(message.get('relation',{}).keys()))
    if kind=='openrouter':
        rows = data['data']
        ids = [m['id'] for m in rows if m['id'].endswith(':free') and
               float(m['pricing']['prompt'])==float(m['pricing']['completion'])==0 and
               all(float(m['pricing'].get(f,0) or 0)==0 for f in ['request','image','internal_reasoning'])
               and 'text' in m['architecture']['output_modalities']]
        check(ids and len(set(ids))==len(ids) and all(re.fullmatch(r'[\w~./-]+:free',i) for i in ids),
              'empty or duplicate text models')
        return dict(zeroListedTokenPrices=sorted(ids))


def paper(url, body):
    page = html.fromstring(body)
    code = url.split('/')[-1]
    header = page.xpath('//meta[@name="citation_arxiv_id"]/@content')
    check(header==[code] or any(code in name for name in page.xpath('//title/text()')),'paper identifier missing')
    history = norm(page.find_class('submission-history')[0].text_content())
    revisions = re.findall(r'\[v(\d+)\]\s*(?:\w+, )?(\d{1,2} \w{3} \d{4}) ',history)
    check(revisions and [int(v) for v,d in revisions]==list(range(1,len(revisions)+1)),'invalid revision history')
    v,stamp = revisions[-1]
    return dict(version=int(v),revised=date(dt.datetime.strptime(stamp,'%d %b %Y').date().isoformat()))


def document(body):
    # A document change is only a review signal. Do not refresh claims or checkedAt.
    doc = html.fromstring(body)
    for el in doc.xpath('//script|//style|//svg|//nav|//aside|//footer|//noscript|//header'):
        el.drop_tree()
    main = (doc.xpath('//main|//article') or [doc])[0]
    title = norm(' '.join(doc.xpath('//title/text()')[:1]))[:135]
    content = norm(' '.join(main.itertext()))
    check(len(content)>220 and title and not re.search(r'just a moment|access denied|not found|captcha|attention required|verify you are human|request blocked|enable javascript|^error|^404',title,re.I),
          'no substantive document '+title[:60])
    # Only short section identifiers, revision hints and hashes leave the runner.
    heads = [norm(' '.join(e.itertext()))[:60] for e in main.xpath('.//h1|.//h2|.//h3')]
    hints = re.findall(r'\b(?:20\d{2}-\d\d-\d\d|[vV]?\d{1,3}\.\d{1,3}\.\d{1,3})\b',content)
    return dict(sha256=hashlib.sha256(content.encode()).hexdigest(),title=title,
                sections=list(dict.fromkeys(x for x in heads if x))[:4],versions=list(dict.fromkeys(hints))[:6])


class Observations:
    def __init__(self):
        self.rules = registry()
        self.s = Sources('portfolio')
        self.s.evidence = read(REPORT/'sources.json')
        check(set(self.s.evidence)==set(self.rules),'weekly source registry mismatch')
        for url,proof in self.s.evidence.items():
            if 'error' not in proof:
                p = self.s.directory/hashlib.sha256(url.encode()).hexdigest()
                check(proof['checked']==TODAY and proof['url']==url and
                      hashlib.sha256(p.read_bytes()).hexdigest()==proof['sha256'],'invalid evidence bundle')
                self.s.files[url] = p
        self.prior = read(PUBLIC)['observations'] if PUBLIC.exists() else {}
        self.docs = read(MONITOR) if MONITOR.exists() else {}
        self.data = {u:r for u,r in self.prior.items() if u in self.rules}
        self.fresh = set()
        self.changes = []
        self.reviews = []
        self.failed = []
        self.checked_docs = set()

    def source(self,url):
        return self.s.path(url)

    def review(self,url,reason,old,new):
        self.reviews.append(dict(url=url,apps=self.rules[url]['apps'],reason=reason,previous=old,observed=new))

    def attempt(self,url,fn):
        try:
            self.source(url)
            fn()
        except (ValueError, KeyError, IndexError, TypeError, UnicodeError, AttributeError) as e:
            self.failed.append(dict(url=url, apps=self.rules[url]['apps'],reason=str(e)[-230:]))
            if url in self.prior:
                self.data[url] = self.prior[url]
            else:
                self.data.pop(url,None)
            self.fresh.discard(url)

    def record(self,url,value):
        check(value,'empty observation')
        before = self.prior.get(url,{})
        rule = self.rules[url]
        if before and before['value']!=value:
            if rule['kind']=='paper':
                check(value['version']>=before['value']['version'],'paper version regressed')
            for field in ['modified','published','revised']:
                if field in value:
                    check(value[field]>=before['value'][field],field+' regressed')
            self.review(url,'Updated observation, review dependent claims',before['value'],value)
        self.data[url]=dict(**rule,value=value,checkedAt=TODAY)
        self.fresh.add(url)

    def scan(self,url,kind):
        if kind in ['model','release','commit','doi','openrouter']:
            self.record(url,machine(kind,url,self.s.json(url)))
        elif kind=='paper':
            self.record(url,paper(url,self.source(url).read_bytes()))
        elif kind in ['document','listing']:
            row = document(self.source(url).read_bytes())
            old = self.docs.get(url)
            if old and row!=old:
                self.review(url,'Source text changed',old,row)
            if kind=='listing':
                self.review(url,'Market listing needs exact SKU, availability, shipping and tax review',None,row)
            self.docs[url] = row
            self.checked_docs.add(url)

    def run(self):
        for url,rule in self.rules.items():
            if url in TABLES or url in APPLE.values():
                continue
            self.attempt(url,lambda: self.scan(url,rule['kind']))
        update_aia(self)
        update_lcl(self)
        for model in read(APPS/'lcl/public/data/v1/catalog.json')['models']:
            url = model['modelCardUrl'].replace('huggingface.co/','huggingface.co/api/models/')
            if url in self.fresh and self.data[url]['value']['revision']!=model['revision']:
                self.review(url,'Pinned LCL artifact differs from publisher HEAD',model['revision'],self.data[url]['value']['revision'])
        for r in self.reviews:
            if 'wfm' in r['apps'] and r['reason']=='Source text changed':
                r['reason']='Research source changed, see wfm.json'
        check(set(self.rules)==self.fresh|self.checked_docs|{x['url'] for x in self.failed},'unaccounted source')
        result = {}
        for c,p in policies().items():
            if c=='cld':
                continue
            urls = [u for u,r in self.rules.items() if c in r['apps']]
            result[c] = {**p,'fixed':c in FIXED,'sources':len(urls),
                         'observed':len(self.fresh.intersection(urls)), 'documents':len(self.checked_docs.intersection(urls)),
                         'review':sum(c in r['apps'] for r in self.reviews),
                         'unavailable':sum(c in r['apps'] for r in self.failed)}
        save(REPORT/'portfolio.json',dict(day=TODAY,apps=result,changes=self.changes,
                                          failures=self.failed,review=self.reviews,
                                          observations=len(self.fresh),documents=len(self.checked_docs)))
        check(self.fresh,'all structured sources failed')
        save(PUBLIC,{'schemaVersion':1,
                     'scope':{'tr':'Ayrı kaynak gözlemleri. Ürün uyumluluğunu, uygunluğu veya tüm dersin güncelliğini doğrulamaz.',
                              'en':'Independent source observations. Compatibility, eligibility and course content require separate review.'},
                     'observations':dict(sorted(self.data.items()))})
        save(MONITOR,{u:self.docs[u] for u in sorted(self.docs) if u in self.rules})
        print(len(self.fresh),'structured observations,',len(self.checked_docs),'documents,',
              len(self.failed),'unavailable,',len(self.reviews),'review signals')


if __name__=='__main__':
    Observations().run()
