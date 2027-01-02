"""Active records only. Do not crawl links or execute downloaded code."""
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
import hashlib
from pathlib import Path
import re
import time
from urllib.parse import urlsplit
from evidence import ROOT, REPORT, Sources, read, save, check, fetch

APPS = ROOT / 'apps'
SCOPE = Path(__file__).with_name('scope.md')
APPLE = {'price-'+m+'-mac-studio-base': 'https://www.apple.com/'+prefix+'shop/buy-mac/mac-studio'
         for m,prefix in [('us',''),('de','de/'),('tr','tr/')]}
ROUTER = 'https://openrouter.ai/api/v1/models'

FIXED = set('cpu aos pol ant bee pdt cvl ilm lha vla'.split())
REPOS = {
    'llm':'ollama/ollama mlc-ai/mlc-llm openvinotoolkit/openvino.genai triton-inference-server/server pytorch/executorch InternLM/lmdeploy',
    'usl':'unslothai/unsloth', 'cul':'microsoft/playwright',
    'arl':'openai/openai-agents-python','tfl':'vllm-project/vllm huggingface/transformers',
    'dcl':'vllm-project/vllm', 'gpu':'vllm-project/vllm pytorch/pytorch',
    'adp':'huggingface/peft', 'bld':'anomalyco/blood',
}


def policies():
    result = {}
    for line in SCOPE.read_text().splitlines():
        if not re.match(r'^\| [a-z]{3} \|',line):
            continue
        code,paths,primary,automatic,manual = (v.strip() for v in line.split('|')[1:-1])
        files = paths.split(', ')
        check(code not in result and all((APPS/code/f).is_file() for f in files),code+' invalid inventory')
        result[code] = dict(files=files,primary=primary,automatic=automatic,manual=manual)
    catalog = read(ROOT/'data/living-system.json')['applications']
    check(set(result)=={a['code'] for a in catalog if a['visibility']=='public'}, 'update the scope for every catalog change')
    return result


def extract(text):
    return set(u.rstrip('.,;)') for u in re.findall(r'https://[^\s"<>\x60\'\\}{\]]+',text))


def registry():
    by_url = defaultdict(set)
    kinds = {}
    def add(c,u,kind='document'):
        u = u.split('#')[0]
        part = urlsplit(u)
        check(part.scheme == 'https' and not part.username and part.hostname and
              re.fullmatch(r'[A-Za-z0-9.-]+\.[A-Za-z]{2,}',part.hostname), c+' invalid URL '+u[:64])
        by_url[u].add(c)
        check(kinds.get(u,kind)==kind, 'conflicting source type')
        kinds[u] = kind
    for code,policy in policies().items():
        if code in FIXED or code=='cld':
            continue
        base = APPS/code
        if code=='agr':
            add(code,ROUTER,'openrouter')
            continue
        if code in ['hns','sec','ctx','wfm']:
            urls = [row['url'] for row in read(base/policy['files'][0])]
        elif code=='jpa':
            catalog = (base/'src/sources.ts').read_text()
            entries = re.findall(r"^    id: '([^']+)'",catalog,re.M)
            check(len(entries)==catalog.count('    year: ') and entries,'JPA bibliography format changed')
            urls = [v if v.startswith('https://') else 'https://arxiv.org/abs/'+v for v in entries]
            urls += ['https://github.com/facebookresearch/'+s for s in re.findall(r"code: repo \+ '([\w.-]+)'",catalog)]
            urls += re.findall(r"code: '(https://github.com/[^']+)'",catalog)
        elif code=='swi':
            urls = {r['url'] for f in policy['files'] for r in read(base/f) if r.get('url')}
        elif code=='lcl':
            catalog = read(base/'public/data/v1/catalog.json')
            for item in catalog['prices']:
                if item['id'] not in APPLE:
                    add(code,item['sourceUrl'],'listing')
            for u in APPLE.values():
                add(code,u,'apple')
            urls = [r['url'] for r in catalog['sources']] + [r['modelCardUrl'] for r in catalog['models']]
        elif code=='aia':
            source = (base/'src/data/sources.ts').read_text()
            # Taxonomy and benchmark evidence are dated citations. Watch the vendor
            # directory plus publisher model-card revisions without running models.
            urls = extract(source.split('export const taxonomySources')[0])
            urls |= {u for u in extract(source) if u.startswith('https://huggingface.co/')}
        elif code=='dcl':
            urls = [r['url'] for r in read(base/'src/ils/sources.json')['records']]
        else:
            urls = extract((base/policy['files'][0]).read_text())
        repos = set(REPOS.get(code,'').split())
        for u in sorted(urls):
            site = urlsplit(u).hostname
            if not site or '.' not in site or any(h in site for h in ('aserdargun','localhost','example.', 'schema.org','fonts.','w3.org')):
                continue
            if site=='github.com':
                m = re.match(r'https://github.com/([\w.-]+/[\w.-]+)(?:/|$)',u)
                if m and code=='jpa':
                    add(code,'https://api.github.com/repos/'+m[1]+'/commits/HEAD','commit')
                elif m and code in ['llm','hns','aia','sec','ctx','gpu','arl','hex','dtr']:
                    repos.add(m[1])
                continue
            if site=='huggingface.co':
                m = re.fullmatch(r'https://huggingface.co/([\w.-]+/[\w.-]+)/?',u)
                if m and not m[1].startswith(('docs/','datasets/','spaces/','blog/','collections/','papers/')) and not m[1].endswith('/models'):
                    add(code,'https://huggingface.co/api/models/'+m[1],'model')
                    continue
                if code=='aia':
                    continue
            paper = re.match(r'https://arxiv.org/(?:abs|pdf)/(\d{4}\.\d{4,5})',u)
            if paper:
                add(code,'https://arxiv.org/abs/'+paper[1],'paper')
                continue
            if site=='doi.org':
                if code in ('vis','swi','jpa','dtr','prh','ctx'):
                    add(code, 'https://api.crossref.org/works/'+u.split('doi.org/')[1],'doi')
                continue
            if (code=='usl' and 'unsloth.ai' not in site) or u.endswith(('.sh','.png','.jpg','.zip','.pdf','.svg','.css')):
                continue
            if u not in kinds or kinds[u]=='document':
                add(code,u)
        for repo in sorted(repos):
            add(code,'https://api.github.com/repos/'+repo+'/releases/latest','release')
    check(set.union(*by_url.values())==set(policies())-FIXED-{'cld'},'missing monitoring assignment')
    return {url:dict(apps=sorted(codes),kind=kinds[url]) for url,codes in sorted(by_url.items())}


def collect():
    rules = registry()
    s = Sources('portfolio')
    lanes = defaultdict(list)
    for url,r in rules.items():
        cat = r['kind']
        lanes[cat if cat in ['paper','release','commit','model','doi'] else 'web'].append(url)
    def series(group):
        kind,urls = group
        result = {}
        if kind=='web':
            s.collect(dict(zip(urls,urls)),workers=7,quick=True)
            return
        for url in urls:
            file = s.directory / hashlib.sha256(url.encode()).hexdigest()
            try:
                result[url] = fetch(url,file,quick=True)
            except Exception as e:
                result[url] = dict(url=url,error=str(e)[:140])
            time.sleep({'paper':3.1,'release':0.5,'commit':0.65,'model':0.55,'doi':1.05}[kind])
        return result
    print('Source queues', {k:len(v) for k,v in lanes.items()},flush=True)
    with ThreadPoolExecutor(5) as pool:
        details = list(pool.map(series,lanes.items()))
    for group in details:
        if group:
            s.evidence.update(group)
    check(set(s.evidence)==set(rules),'incomplete collection')
    save(REPORT/'sources.json',s.evidence)


if __name__ == '__main__':
    collect()
