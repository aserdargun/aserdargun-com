"""One consistent CLD price book. A failed claim cannot receive a new date."""
import csv
import datetime as dt
import hashlib
import json
from decimal import Decimal
from pathlib import Path
import re
import subprocess
import xml.etree.ElementTree as ET
from evidence import ROOT, WORK, TODAY, REPORT, Sources, check, read, save

DATA = ROOT / 'apps/cld/src/data'
ECB = 'https://data-api.ecb.europa.eu/service/data/EXR/D.USD.EUR.SP00.A?'
NUMBER = r'(\d+(?:\.\d+)?)'
REGIONAL = ('compute', 'gpu', 'run', 'sql', 'storage')


def positive(value):
    n = Decimal(str(value))
    check(n.is_finite() and 0 < n < 1000000000, f'invalid numeric value {value}')
    return n


def number(value):
    n = positive(value)
    return int(n) if n == int(n) else float(n)


def single(rows, key):
    rows = list(rows)
    check(len(rows) == 1, f'{key}: expected one exact result, found {len(rows)}')
    return rows[0]


def amount(text, pattern, key):
    matches = set(re.findall(pattern.replace('#', NUMBER), text, re.I))
    if len(matches) != 1:
        anchor = re.split('[^A-Za-z0-9 ]', pattern, maxsplit=1)[0].strip()
        where = text.lower().find(anchor.lower()) if len(anchor) > 3 else -1
        context = text[where:where+110] if where >= 0 else ''
        raise ValueError(f'{key} expected {pattern}, observed {str(matches)[:76]} {context}')
    return positive(matches.pop())


def observe(path):
    with path.open(encoding='utf-8-sig') as f:
        rows = list(csv.DictReader(f))
    check(rows and all(r['KEY'] == 'EXR.D.USD.EUR.SP00.A' and r['CURRENCY'] == 'USD'
                       and r['CURRENCY_DENOM'] == 'EUR' and r['OBS_STATUS'] == 'A' for r in rows),
          'unexpected ECB currency, series or status')
    newest = max(x['TIME_PERIOD'] for x in rows)
    row = single((r for r in rows if r['TIME_PERIOD'] == newest), 'ECB')
    return newest, positive(row['OBS_VALUE'])


def exchange(s, previous, day):
    date, rate = observe(s.path('ecb-last'))
    gap = dt.date.fromisoformat(day) - dt.date.fromisoformat(date)
    check(0 <= gap.days <= 5 and date >= previous['rate']['date'], f'ECB regression or gap {date}')
    xml = ET.parse(s.path('ecb-xml'))
    paired = [(d.get('time'), positive(c.get('rate'))) for d in xml.findall('.//*[@time]')
              for c in d if c.get('currency') == 'USD']
    check(paired == [(date, rate)], f'ECB XML {paired} differs from CSV {date} {rate}')
    url = ECB + f'startPeriod={date}&endPeriod={date}&format=csvdata'
    s.collect({'ecb-day': url})
    check(observe(s.path('ecb-day')) == (date, rate), 'dated ECB extract disagrees')
    sid = 'ecb-exr-' + date
    return {'rate': dict(previous['rate'], date=date, rate=number(rate), sourceId=sid,
                         id='ecb-eur-usd-' + date),
            'source': dict(previous['source'], id=sid, title='ECB · EUR/USD · ' + date,
                           url=url, accessedAt=day)}


def meter(payload, spec, day):
    rows = [r for r in payload['Items'] if all(r.get(k) == v for k, v in spec.items())
            and r['type'] == 'Consumption' and r['currencyCode'] == 'USD'
            and r['effectiveStartDate'][:10] <= day]
    row = single(rows, spec['meterId'])
    check(row['retailPrice'] == row['unitPrice'], 'unit/retail mismatch')
    if spec['unitOfMeasure'] == '10':
        check(any(x['meterId'] == spec['meterId'] and x['tierMinimumUnits'] == 0 and
                  x['retailPrice'] == 0 for x in payload['Items']), 'missing free execution band')
    return positive(row['retailPrice'])


def aws(payload, sku, phrase, unit):
    dimensions = [d for t in payload['terms']['OnDemand'][sku].values()
                  for d in t['priceDimensions'].values() if phrase in d['description']
                  and d['unit'] == unit and d['beginRange'] == '0' and d['rateCode'].startswith(sku+'.')]
    return positive(single(dimensions, sku)['pricePerUnit']['USD'])


def r2_price(text, day):
    # New PAYG subscriptions only. Do not apply the existing-customer date.
    markers = ('$0.015 / GB-month to $0.0185 / GB-month', 'January 1, 2027',
               'March 15, 2027', '10 GB-month / month', 'new pay-as-you-go subscriptions',
               'existing pay-as-you-go subscriptions')
    if all(s.lower() in text.lower() for s in markers):
        if day < '2027-01-01':
            return 0.015, {'effectiveOn': '2027-01-01', 'price': 0.0185}
        return 0.0185, None
    check(day >= '2027-03-15' and '10 GB-month / month' in text and
          'Storage $0.0185 / GB-month $0.01 / GB-month' in text and
          'price change' not in text.lower() and 'pricing change' not in text.lower(),
          'R2 tariff or eligibility changed')
    return 0.0185, None


class Book:
    def __init__(self, sources, day):
        self.s = sources
        self.day = day
        self.items = {name: read(DATA / (name+'.json')) for name in
                      ('offers', 'providers', 'sources', 'free-tiers', 'reference-rate')}
        self.offers = {x['id']: x for x in self.items['offers']}
        self.tiers = {x['id']: x for x in self.items['free-tiers']}
        self.en = read(DATA.parent / 'i18n/en.json')
        self.verified = set()
        self.priced = set()
        self.quotas = set()
        self.deltas = []

    def text(self, key):
        if key in ['gcp-'+name+'-pricing' for name in REGIONAL]:
            text = (WORK/key).read_text()
            check('Belgium (europe-west1)' in text, key+' wrong region')
            self.s.evidence[key]['belgiumView'] = hashlib.sha256(text.encode()).hexdigest()
            anchor = {'gcp-storage-pricing':'Region Belgium (europe-west1)',
                      'gcp-compute-pricing':'e2-micro machine type. Belgium (europe-west1)',
                      'gcp-sql-pricing':'Enterprise edition - General Purpose machine series Belgium (europe-west1)',
                      'gcp-gpu-pricing':'Other GPU models Belgium (europe-west1)',
                      'gcp-run-pricing':'Requests - 2 million requests free per month Belgium (europe-west1)'}[key]
            check(anchor in text,key+' section mismatch')
            return text.split(anchor,1)[1][:{'gcp-storage-pricing':215,'gcp-sql-pricing':260}.get(key,890)]
        return self.s.text(key, key in ['azure-purchase-methods','gcp-purchase-currency','gcp-cdn-pricing'])

    def need(self, key, *phrases):
        text = ' '.join(self.text(key).lower().split())
        for phrase in phrases:
            if phrase.lower() not in text:
                token = max(re.findall('[a-zA-Z]{4,}', phrase) or [''], key=len)
                idx = text.find(token.lower()) if token else -1
                sample = text[max(0,idx-32):idx+75] if idx >= 0 else '(missing)'
                raise ValueError(f'{key}: expected {phrase}, observed {sample}')
        self.verified.add(key)

    def extract(self, key, pattern):
        value = amount(self.text(key), pattern, key)
        self.verified.add(key)
        return value

    def change(self, record, target, key, value):
        if value != target.get(key):
            self.deltas.append([record, key, target.get(key), value])
            if value is None:
                target.pop(key)
            else:
                target[key] = value

    def price(self, key, value, cap=None, index=0):
        row = self.offers[key]
        part = row['prices'][index]
        check((cap is not None) == ('monthlyCap' in part), key+' cap mismatch')
        for field, new in [('price', value), ('monthlyCap', cap)]:
            if new is None:
                continue
            new = number(new)
            check(0.5 <= new / part[field] <= 2, f'{key} review {part[field]} -> {new}')
            self.change(key, part, field, new)
        self.priced.add((key,index))

    def azure(self):
        for k, spec in read(Path(__file__).with_name('azure.json')).items():
            x = single((x for x in self.offers.values() if x['sourceIds'][0] == k), k)
            n = meter(self.s.json(k), spec, self.day)
            if k == 'azure-retail-functions':
                n *= 100000
            self.price(x['id'], n)
            self.verified.add(k)

    def google(self):
        for cpu in [2,4,8]:
            self.price(f'gcp-e2-standard-{cpu}-belgium', self.extract('gcp-compute-pricing',
                       rf'e2-standard-{cpu} {cpu} {cpu*4} GiB \$# / 1 hour'))
        self.price('gcp-t4-gpu-belgium', self.extract('gcp-gpu-pricing', r'NVIDIA T4 1 GPU 16 GB GDDR6 \$# / 1 hour'))
        self.price('gcp-storage-standard-belgium', self.extract('gcp-storage-pricing',
                   r'Standard storage Nearline storage Coldline storage Archive storage (?:Rapid Cache storage )?\$# / 1 gibibyte month'))
        sql = self.extract('gcp-sql-pricing', r'(?<!HA )vCPUs \$# / 1 hour')
        memory = self.extract('gcp-sql-pricing', r'(?<!HA )Memory \$# / 1 gibibyte hour')
        self.price('gcp-cloud-sql-custom-belgium', sql + Decimal('3.75') * memory)
        self.price('gcp-cloud-run-requests-belgium', self.extract('gcp-run-pricing', r'Requests \(per 1,000,000\) N/A \$# '))
        self.price('gcp-cloud-cdn-europe', self.extract('gcp-cdn-pricing', r'Europe \| 0 byte to 10 tebibyte \$# / 1 gibibyte'))
        self.price('gcp-gke-cluster-belgium', self.extract('gcp-gke-pricing', r'flat cluster management fee of \$# per cluster per hour'))

    def amazon(self):
        key = 'aws-lightsail-pricing'
        linux = self.text(key).split('Bundles with public IPv4 address Linux/Unix Windows Linux/Unix General Purpose ',1)[1].split('Memory optimized',1)[0]
        self.verified.add(key)
        for ram,cpu,ssd,tb in [(4,2,80,4),(16,4,320,6),(32,8,640,7)]:
            pattern = rf'\$# USD/mo {ram} GB Memory {cpu} vCPUs {ssd} GB SSD Disk {tb} TB'
            self.price(f'aws-lightsail-linux-{ram}gb-frankfurt', amount(linux,pattern,key))
        self.price('aws-lightsail-database-standard-frankfurt', self.extract(key,
                   r'\$# Standard plan USD/mo \$[\d.]+ High availability plan USD/mo 1 GB Memory 1 Core Processor 40 GB SSD Disk 100 GB Transfer'))
        self.price('aws-cloudfront-pro-global',self.extract('aws-cloudfront-pricing',r'\$0/month No overage charges \$#/month No overage charges'))
        for k, sku, phrase, unit, item in [
            ('aws-sagemaker-price-list','VXE3WDJXX6P8ECXB','Training ml.g5.xlarge for EU (Frankfurt)','Hrs','aws-sagemaker-g5-xlarge-training-frankfurt'),
            ('aws-lambda-sku','CKZQ3D25MV9ET243','Total Requests - EU (Frankfurt)','Request','aws-lambda-requests-frankfurt'),
            ('aws-ls-sku','UEMM8EFM5ECHH5H9','Storage Bundle:100GB in EU (Frankfurt)','Bundles','aws-lightsail-object-100gb-frankfurt'),
            ('aws-eks-sku','ZBNJ9UP88NDWN85W','Amazon EKS cluster usage in EU (Frankfurt)','Hours','aws-eks-standard-support-frankfurt')]:
            value = aws(self.s.json(k),sku,phrase,unit)
            if unit == 'Bundles':
                check(value == self.extract(key, r'\$# USD/mo Storage: 100 GB Transfer: 250 GB'), 'Lightsail API conflict')
            self.price(item, value * (1000000 if unit == 'Request' else 1))
            self.verified.add(k)

    def hetzner(self):
        for code,cpu,ram,disk in [('CPX22',2,4,80),('CPX32',4,8,160)]:
            base = f'{code} {cpu} AMD {ram} GB {disk} GB NVMe from /month € '
            cap = self.extract('hetzner-regular',base+'# per month, excl. VAT')
            hourly = self.extract('hetzner-regular',base+r'[\d.]+ per month, excl. VAT from /month /hour € # per hour')
            self.price('hetzner-'+code.lower()+'-nuremberg',hourly,cap)

    def oracle(self):
        raw = self.s.json('oracle-price-json')['rangeItems']
        def value(k, start):
            rows = raw[k]['USD']
            check(len(rows) == 2 and rows[0]['value']==0 and rows[0]['rangeMax']==rows[1]['rangeMin']==start,
                  'OCI band changed '+k)
            return positive(rows[1]['value'])
        for gb in (6,12):
            self.price(f'oracle-a1-two-ocpu-{gb}gb-frankfurt',2*value('B93297',3000) + gb*value('B93298',18000))
        self.price('oracle-object-standard-frankfurt',value('B91628',10))
        self.verified.add('oracle-price-json')

    def cloudflare(self):
        k = 'cloudflare-workers-pricing'
        self.price('cloudflare-workers-paid-global',self.extract(k, r'minimum charge of \$# USD per month for an account'))
        self.price('cloudflare-workers-paid-global',self.extract(k, r'Standard 10 million included per month \+\$# per additional million'),index=1)
        key = 'cloudflare-r2-standard-global'
        value, change = r2_price(self.text('cloudflare-r2-pricing'),self.day)
        self.price(key,value)
        self.change(key,self.offers[key]['prices'][0],'change',change)
        self.verified.add('cloudflare-r2-pricing')

    def digitalocean(self):
        k = 'digitalocean-droplets-pricing'
        for ram,cpu,transfer,disk in [(4,2,'4,000',80),(16,8,'6,000',320)]:
            base = rf'{ram} GiB {cpu} vCPUs {transfer} GiB {disk} GiB \$'
            self.price(f'digitalocean-basic-{ram}gb-fra1',self.extract(k,base+r'# \$ '),self.extract(k,base+r'[\d.]+ \$ # '))
        for i,pattern in enumerate([r'Storage subscription is \$# per month', r'beyond this allotment costs \$# per GiB per month',
                                    r'additional outbound transfer is \$# per GiB']):
            self.price('digitalocean-spaces-fra1',self.extract('digitalocean-spaces-pricing',pattern), index=i)

    def vultr(self):
        check(any(r['id']=='fra' and r['city']=='Frankfurt' for r in self.s.json('vultr-regions-api')['regions']), 'fra unavailable')
        check(any(r['region']=='ams' and r['deploy']=='yes' for r in self.s.json('vultr-object-clusters-api')['clusters']), 'ams unavailable')
        for cpu in [2,4]:
            code = f'vc2-{cpu}c-{cpu*2}gb'
            row = single((r for r in self.s.json('vultr-plans-api')['plans'] if r['id']==code),code)
            check('fra' in row['locations'] and row['vcpu_count']==cpu and row['ram']==2048*cpu
                  and row['bandwidth']==(3072 if cpu==2 else 4096), code+' configuration changed')
            self.price('vultr-'+code+'-frankfurt', row['hourly_cost'],row['monthly_cost'])
        self.verified.update(['vultr-regions-api','vultr-object-clusters-api','vultr-plans-api'])
        for i,pattern in enumerate([r'Standard Tier : \$# per month', r'Standard Tier : \$[\d.]+ per month, with additional storage billed at \$# per GB',
                                    r'outbound transfer billed at \$# per GB']):
            self.price('vultr-object-standard-amsterdam',self.extract('vultr-object-pricing',pattern),index=i)


    def quota(self, key, pattern, fixed=None):
        tier = self.tiers[key]
        source = tier['sourceIds'][0]
        if fixed is not None:
            self.need(source, pattern)
            check(tier['quota']['amount'] == fixed, key+' unit conflict')
        else:
            match = single(set(re.findall(pattern.replace('#',r'(\d{1,3}(?:,\d{3})*|\d+)'),
                                          self.text(source), re.I)), key+' '+pattern)
            n = int(match.replace(',',''))
            old = tier['quota']['amount']
            check(0.5 <= n/old <= 2, f'{key} review quota {old} -> {n}')
            if old != n:
                for field in ['eligibilityNote','overageNote','automaticChargeNote']:
                    tr = tier[field]
                    en = self.en[tr]
                    tr_new = tr.replace(f'{old:,}'.replace(',','.'),f'{n:,}'.replace(',','.'))
                    en_new = en.replace(f'{old:,}',f'{n:,}')
                    check((tr_new == tr) == (en_new == en), key+' bilingual quota mismatch')
                    if tr_new != tr:
                        self.en[tr_new] = en_new
                        tier[field] = tr_new
                self.change(key,tier['quota'],'amount',n)
            self.verified.add(source)
        self.quotas.add(key)

    def free(self):
        # Limits tied to SKU IDs, price bands, arithmetic examples or plan types
        # require joint review if changed. Independent caps have numeric captures.
        for row in [
            ('azure-new-account-credit',r'\$# credit Spending protection'),
            ('azure-vm-750-hours','12 months Azure Virtual Machines for Linux or Windows 750 hours each of B1s, B2pts v2',750),
            ('azure-container-registry-100gb','12 months Azure Container Registry 1 Standard tier registry with 100 GB storage and 10 webhooks',100),
            ('azure-sql-serverless-vcore-seconds',r'Always Azure SQL Database # vCore seconds of SQL database serverless usage per month with 32 GB of storage'),
            ('azure-postgres-flex-750-hours','12 months Azure Database for PostgreSQL 750 hours of Flexible Server—Burstable B1MS Instance, 32 GB storage, and 32 GB backup storage',750),
            ('azure-functions-flex-executions','monthly free grant of 250,000 executions',0.25),
            ('azure-functions-flex-execution-time',r'250,000 executions and # GB-s of resource consumption per month per subscription in pay-as-you-go on-demand'),
            ('gcp-welcome-credit',r'\$# Welcome credit to spend over 90 days'),
            ('gcp-e2-micro-us','1 non-preemptible e2-micro VM instance per month',1),
            ('gcp-cloud-storage-5gb-us','Cloud Storage 5 GB-months of regional storage (US regions only) per month',5),
            ('gcp-cloud-run-2m-requests','Cloud Run Limits for request-based billing: 2 million requests per month',2),
            ('gcp-cloud-run-functions-2m','Cloud Run functions 2 million invocations per month',2),
            ('gcp-gke-one-cluster','One free Autopilot or zonal Standard cluster per month',1),
            ('aws-new-account-credit','$100 in credits immediately',100),
            ('aws-lambda-million-requests','free tier includes one million requests',1),
            ('aws-lambda-400k-gb-seconds',r'one million requests and # GB-seconds per month'),
            ('aws-dynamodb-25gb',r'DynamoDB Standard, the first # GB of storage are included in the AWS Free Tier'),
            ('aws-sqs-million-requests','All customers can make 1 million Amazon SQS requests for free each month',1),
            ('oracle-a1-ocpu-hours','first 1,500 OCPU hours and 9,000 GB hours per month for free',1500),
            ('oracle-a1-memory-hours','9,000 GB hours per month for free for VM instances using the VM.Standard.A1.Flex',9000),
            ('oracle-block-volume-200gb','200 GB of Always Free block volume storage',200),
            ('oracle-object-storage-20gb','20 GB of combined Standard tier, Infrequent Access tier, and Archive tier data',20),
            ('oracle-autonomous-two-databases','two Always Free Oracle Autonomous AI Databases',2)
        ]:
            self.s.check(row[0],lambda: self.quota(*row))

    def guards(self):
        for key, *phrases in [
            ('azure-purchase-methods','Turkiye | ✔ | | | ✔ | ✔'),
            ('azure-regions','West Europe'),
            ('azure-front-pricing','Zone 6 - Europe','First 10 TB'),
            ('azure-bsv2-specs','Standard_B2ls_v2 2 4'),
            ('azure-dasv5-specs','Standard_D4as_v5 4 16','Standard_D8as_v5 8 32'),
            ('azure-a100-specs','Standard_NC24ads_A100_v4 24 220','NC24ads_A100_v4 1 80'),
            ('azure-gpu-specs','NC4as_T4_v3 4 28'),
            ('azure-postgres-compute-specs','B1ms 1 2 GiB'),
            ('azure-free-account','30 days','B2ats v2','credit card won’t be charged','pay-as-you-go'),
            ('azure-functions-flex-free-grants','Always Ready','Flex Consumption'),
            ('gcp-purchase-currency','Turkey | TRY'),
            ('gcp-regions','Global Locations - Regions & Zones','global geography and regions'),
            ('gcp-gke-pricing','$74.40 in monthly credits per billing account'),
            ('gcp-free-program','November 16, 2026','us-west1','us-east1','us-central1',
             'Paid billing account',"you won't be billed",'Gemini API in AI Studio'),
            ('aws-turkey-purchase','Visa','Mastercard','banka havalesi'),
            ('aws-cloudfront-network','Frankfurt','Europe'),
            ('aws-g5-specs','g5.xlarge 1 24 4 16 1 x 250'),
            ('aws-cloudfront-pricing','5GB 50GB','1M 10M','100GB 50TB','Pro'),
            ('aws-eks-pricing','standard support','per cluster per hour'),
            ('aws-lambda-pricing','one million requests','GB-seconds per month'),
            ('aws-free-program','up to $100 more','closes on its own 6 months','Paid plan'),
            ('hetzner-payment','PayPal','SEPA'),
            ('hetzner-cost','CX23 not available','CAX11 not available'),
            ('hetzner-regular','incl. IPv4','FSN NBG HEL','never exceed its monthly price cap'),
            ('hetzner-regions','Nuremberg nbg1'),
            ('oracle-purchase-free-faq','credit/debit card'),
            ('oracle-regions','Germany Central (Frankfurt)'),
            ('oracle-price-list','Ampere A1','Object Storage'),
            ('oracle-a1-flex-shape','VM.Standard.A1.Flex'),
            ('oracle-always-free','home region','Always Free'),
            ('cloudflare-billing-profile','PayPal'),
            ('cloudflare-network','Istanbul, TR','Frankfurt, DE'),
            ('digitalocean-payment','PayPal'),
            ('digitalocean-regions','FRA1 Frankfurt, Germany fra1'),
            ('digitalocean-droplets-pricing','60 seconds or $0.01'),
            ('digitalocean-spaces-pricing','250 GiB','1,024 GiB'),
            ('vultr-payment','PayPal'),
            ('vultr-object-pricing','1000 GB of file storage','1000 GB of outbound')
        ]:
            self.s.check(key,lambda: self.need(key,*phrases))
        def frankfurt():
            text = self.s.path('aws-regions').read_text().replace('\\"','"')
            check('"Europe (Frankfurt)","available":true' in text, 'AWS Frankfurt region availability')
            self.verified.add('aws-regions')
        self.s.check('aws-regions',frankfurt)

    def ecb(self):
        old = self.items['reference-rate']
        new = exchange(self.s,old,self.day)
        if old['rate'] != new['rate']:
            self.deltas.append(['ecb','EUR/USD',old['rate'],new['rate']])
        self.items['reference-rate'] = new

    def validate(self):
        for method in [self.guards,self.free,self.azure,self.google,self.amazon,self.hetzner,
                       self.oracle,self.cloudflare,self.digitalocean,self.vultr,self.ecb]:
            self.s.check(method.__name__,method)
        for k,actual,expected in [
            ('sources', self.verified, {r['id'] for r in self.items['sources']}),
            ('offers', self.priced, {(r['id'],i) for r in self.offers.values() for i in range(len(r['prices']))}),
            ('tiers',self.quotas,set(self.tiers))]:
            if actual != expected:
                self.s.issues.append({'record': k, 'reason': str(sorted(expected ^ actual))})
        for k,r in self.s.evidence.items():
            if 'error' in r:
                self.s.issues.append({'record':k,'reason':r['error']})
        return not self.s.issues

    def apply(self):
        check(not self.s.issues and len(self.priced)>0 and self.day == TODAY, 'invalid snapshot')
        for name in ('sources','free-tiers','offers','providers'):
            field = 'accessedAt' if name == 'sources' else 'verifiedAt'
            for row in self.items[name]:
                check(row[field] <= self.day,'future verification')
                row[field] = self.day
        for name, rows in self.items.items():
            p = DATA / (name+'.json')
            if rows == read(p):
                continue
            if name == 'providers':
                text = re.sub(r'"verifiedAt":"[\d-]+"','"verifiedAt":"'+self.day+'"',p.read_text())
                check(json.loads(text) == rows,'provider schema drift')
                p.write_text(text)
            else:
                save(p,rows)
        en = DATA.parent / 'i18n/en.json'
        if self.en != read(en):
            save(en,self.en)
        snap = DATA / 'snapshot.ts'
        snap.write_text(re.sub(r"catalogSnapshotDate = '[\d-]+'",f"catalogSnapshotDate = '{self.day}'",snap.read_text()))


def main():
    s = Sources('cld')
    book = Book(s,TODAY)
    urls = {x['id']:x['url'] for x in book.items['sources']}
    urls['ecb-last'] = ECB+'lastNObservations=8&format=csvdata'
    urls['ecb-xml'] = 'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml'
    browser = subprocess.Popen(['node','tools/weekly/belgium.mjs'],cwd=ROOT)
    s.collect(urls)
    check(browser.wait(timeout=540) == 0, 'browser failure')
    ok = book.validate()
    report = dict(day=TODAY, complete=ok, sources=s.evidence, issues=s.issues, changes=book.deltas,
                  prices=len(book.priced), offers=len(book.offers), free=len(book.quotas),
                  reference=book.items['reference-rate'])
    save(REPORT/'cld.json',report)
    print('CLD',ok,len(book.priced),len(book.quotas),book.items['reference-rate']['rate'])
    for issue in s.issues:
        print('Review:',issue)
    if ok:
        book.apply()


if __name__ == '__main__':
    main()
