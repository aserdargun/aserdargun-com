"""Only bind numeric observations that have one unambiguous billing basis."""
import datetime as dt
import json
import re
import subprocess
from bs4 import BeautifulSoup
from evidence import TODAY, check, read, norm
from inventory import APPS, APPLE


def apple_price(body, row):
    market = row['market']
    currency, tax, field = {
        'TR': ('TRY','vat-included','KDV (%20) dahildir'),
        'DE': ('EUR','vat-included','Mehrwertsteuer (19 %)'),
        'US': ('USD','sales-tax-excluded','Sales tax'),
    }[market]
    check(row['deviceId']=='apple-mac-studio-m5-max-36' and row['configuration']=='36GB unified memory + 512GB SSD'
          and row['currency']==currency and row['taxBasis']==tax, 'configuration/market mismatch')
    soup = BeautifulSoup(body,'lxml')
    text = norm(soup.get_text(' ',strip=True))
    check(re.search(r'M5 Max.{1,30}18.{1,20}CPU.{1,10}32.{1,20}GPU.{1,10}36 ?GB.{1,32}512 ?GB',text,re.I),
          'M5 Max 18/32 base configuration not listed')
    check(field.lower() in norm(body).lower(),'tax evidence missing: '+field)
    offers = []
    for el in soup.select('script[type="application/ld+json"]'):
        product = json.loads(el.get_text())
        if product.get('@type')=='Product' and product.get('name')=='Mac Studio':
            offers.extend(product['offers'])
    check(len(offers)==1,'ambiguous product')
    offer = offers[0]
    check(offer['@type']=='AggregateOffer' and offer['priceCurrency']==currency and
          offer['hasMerchantReturnPolicy']['applicableCountry']==market,'store/market mismatch')
    shipping = offer['shippingDetails']['shippingRate']
    check(shipping['currency']==currency and shipping['value']==0,'shipping changed')
    prices = []
    for m in re.finditer(r'"m5max-18-32":(?=\{)',body):
        obj,_ = json.JSONDecoder().raw_decode(body[m.end():])
        if 'currentPrice' in obj:
            check(obj.get('promoSavings') is None and float(obj['currentPrice']['raw_amount'])==obj['amount'],
                  'promotional or conflicting configuration price')
            prices.append(obj['amount'])
    check(prices==[offer['lowPrice']] and 0 < prices[0] < 10000000,'storefront and base SKU disagree')
    price = prices[0]
    check(abs(price-row['amount'])/row['amount'] <= .35, f"35% guard: {row['amount']} -> {price}")
    return int(price) if price==int(price) else price


def update_lcl(obs):
    base = APPS/'lcl'
    rows = read(base/'public/data/v1/catalog.json')['prices']
    seed = base/'src/data/catalog-seed.ts'
    text = seed.read_text()
    changed = []
    for row in rows:
        key = row['id']
        if key not in APPLE:
            continue
        url = APPLE[key]
        def update():
            nonlocal text
            n = apple_price(obs.source(url).read_text(),row)
            obs.record(url,dict(sku='m5max-18-32',configuration=row['configuration'],market=row['market'],
                                taxBasis=row['taxBasis'],currency=row['currency'],amount=n))
            if row['observedAt']==TODAY and n==row['amount'] and row['sourceUrl']==url:
                return
            lines = [l for l in text.splitlines() if "id: '"+key+"'" in l]
            check(len(lines)==1 and "sourceUrl: '"+row['sourceUrl']+"'" in lines[0]
                  and 'amount: '+str(row['amount'])+',' in lines[0],'price seed disagrees with the published snapshot')
            old = lines[0]
            # A regional price is not proof of availability or delivery time.
            new = old.replace(row['sourceUrl'],url).replace('amount: '+str(row['amount'])+',','amount: '+str(n)+',')
            new = re.sub(r"observedAt: (?:checkedAt|'[\d-]+')",f"observedAt: '{TODAY}'",new)
            new = re.sub(r"stock: '[^']+'","stock: 'unknown'",new)
            check(f"observedAt: '{TODAY}'" in new and new!=old,'price slot not recognized')
            text = text.replace(old,new)
            changed.append(f"{row['market']} {row['amount']} → {n} {row['currency']}")
        obs.attempt(url,update)
    if changed:
        now = dt.datetime.now(dt.timezone.utc)
        check(now.date().isoformat()==TODAY,'day boundary during price refresh')
        stamp = now.isoformat(timespec='milliseconds').replace('+00:00','Z')
        text,count = re.subn(r"const generatedAt = '[^']+'",f"const generatedAt = '{stamp}'",text)
        check(count==1,'LCL generatedAt missing')
        seed.write_text(text)
        log = base/'src/data/change-log.ts'
        old = log.read_text()
        header = 'export const changeLog: ChangeEntry[] = ['
        key = f'change-{TODAY}-apple-'+now.strftime('%H%M%S')
        details = ', '.join(changed)
        entry = dict(id=key,date=TODAY,type='price',severity='info',
                     title=dict(tr='Mac Studio başlangıç fiyatları',en='Mac Studio base prices'),
                     summary=dict(tr='Apple mağazası, M5 Max 36 GB / 512 GB. Stok doğrulanmadı. '+details,
                                  en='Apple Store, M5 Max 36 GB / 512 GB. Stock unconfirmed. '+details),
                     entityIds=['apple-mac-studio-m5-max-36'],sourceIds=['apple-studio'])
        check(old.count(header)==1,'LCL history missing')
        log.write_text(old.replace(header,header+'\n  '+json.dumps(entry,ensure_ascii=False)+','))
        subprocess.run(['npm','run','refresh:data'],cwd=base,check=True)
        fresh = read(base/'public/data/v1/catalog.json')
        check(len(fresh['prices'])==len(rows) and all(r in fresh['prices'] for r in rows
              if r['id'] not in APPLE or APPLE[r['id']] not in obs.fresh),'unrelated price drift')
        obs.changes.extend({'app':'lcl','change':c} for c in changed)


TABLES = {
    'https://platform.claude.com/docs/en/about-claude/pricing': 'claude',
    'https://developers.openai.com/api/docs/pricing':'gpt',
    'https://docs.z.ai/guides/overview/pricing':'glm',
    'https://platform.minimax.io/docs/guides/pricing-paygo':'minimax',
    'https://api-docs.deepseek.com/quick_start/pricing/':'deepseek',
}
FIELDS = ('inputPerMillionUsd','cachedInputPerMillionUsd','outputPerMillionUsd')


def tokens(table, family):
    # Select standard short-context token prices only. Never guess a tier from a dollar sign.
    lines = table.splitlines()
    expected = {
        'claude':'Name | Input | Output | 5m writes | 1h writes | Hits and refreshes',
        'gpt':'Model | Input | Output | Cached input | 30m write | 12h write',
        'glm':'Model | Input | Cached Input | Cached Input Storage | Output',
        'minimax':'Model | Input $ / M tokens | Output $ / M tokens | Prompt caching Read $ / M tokens',
        'deepseek':'MODEL | deepseek-flash (1) | deepseek-v4-pro',
    }[family]
    check(expected in lines, 'price header changed: '+expected)
    lines = lines[lines.index(expected)+1:]
    data = {}
    def insert(name, values):
        model_id = re.sub('[^a-z0-9]+','-',name.lower()).strip('-')
        check(model_id not in data and len(values)==3 and all(0 < v < 1000 for v in values),model_id+' ambiguous price')
        data[model_id] = dict(zip(FIELDS,values))
    if family=='deepseek':
        check('DeepSeek-V4.1-Flash-' in table and 'DeepSeek-V4-Pro-' in table,'alias changed')
        for index,model in enumerate(['deepseek-v4-1-flash','deepseek-v4-pro']):
            pairs = []
            for field in ['1M INPUT TOKENS (CACHE MISS)','1M INPUT TOKENS (CACHE HIT)','1M OUTPUT TOKENS']:
                line = [l for l in lines if field in l and 'OFF-PEAK' in l]
                check(len(line)==1,'DeepSeek price basis changed')
                peak = lines[lines.index(line[0])+1]
                check(peak.startswith('PEAK |'),'peak band unavailable')
                pairs.append([float(re.findall(r'\$([\d.]+)',l)[index]) for l in [line[0],peak]])
            insert(model,[x[0] for x in pairs])
            data[model]['peak'] = [v[1] for v in pairs]
        return data
    for line in lines:
        if line==expected:
            break
        fields = line.split(' | ')
        name = fields[0]
        if family=='claude' and len(fields)==6 and re.fullmatch(r'Claude [A-Za-z]+ [\d.]+(?: (?:For |The ).*)?',name):
            if all(re.fullmatch(r'\$[\d.]+ / MTok',f) for f in fields[1:]):
                insert(' '.join(name.split()[:3]),[float(fields[i].split()[0][1:]) for i in (1,5,2)])
        if family=='gpt' and len(fields)==6 and name.startswith('gpt-') and all(
                re.fullmatch(r'Short \$[\d.]+ Long \$[\d.]+',f) for f in fields[1:]):
            insert(name,[float(fields[i].split()[1][1:]) for i in (1,3,2)])
        if family=='glm' and len(fields)==5 and name.startswith('GLM-') and fields[3]=='Limited-time Free':
            insert(name,[float(fields[i].removeprefix('$')) for i in (1,2,4) if re.fullmatch(r'\$[\d.]+',fields[i])])
        if family=='minimax' and re.fullmatch(r'MiniMax-[\w.-]+',name) and len(fields)==4:
            insert(name,[float(fields[i][1:]) for i in (1,3,2) if re.fullmatch(r'\$[\d.]+',fields[i])])
    check(data,'no matching token price')
    return data


def update_aia(obs):
    file = APPS/'aia/src/data/models.ts'
    text = file.read_text()
    model_ids = set(re.findall(r'^    id: "([^"]+)"',text,re.M))
    for url,family in TABLES.items():
        def process():
            nonlocal text
            data = tokens(obs.s.text(url,True),family)
            obs.record(url,{'unit':'USD / 1M tokens','table':family,'models':data})
            known = {m for m in model_ids if m.startswith(family+'-')}
            added = sorted(set(data)-known)
            if added:
                obs.review(url,'New price rows for editorial review',[],added)
            for model in sorted(known):
                part = text.split('    id: "'+model+'",',1)[1].split('\n  },',1)[0]
                if 'lifecycle: "current"' not in part or 'pricing: {' not in part:
                    continue
                if model not in data:
                    obs.review(url,model+' no comparable rate or protected tier',model,None)
                    continue
                values = data[model]
                new = part
                for field in FIELDS:
                    match = re.search('('+field+r': )([\d.]+),',part)
                    if not match or float(match[2])==values[field]:
                        continue
                    if 'pricingNote:' in part or family in ('deepseek','gpt') or not .5 <= values[field]/float(match[2]) <= 2:
                        obs.review(url,model+' '+field+' tier/notes',float(match[2]),values[field])
                        new = part
                        break
                    new = new.replace(match[0],match[1]+str(values[field])+',')
                if new != part:
                    check(text.count(part)==1,'model block ambiguous')
                    text = text.replace(part,new)
                    obs.changes.append({'app':'aia','model':model,'pricing':values})
        obs.attempt(url,process)
    if text!=file.read_text():
        file.write_text(text)
