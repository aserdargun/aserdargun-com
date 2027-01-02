from pathlib import Path
import tempfile
import unittest
from cld import amount, aws, meter, observe, positive, r2_price, exchange
from evidence import ROOT, read
from inventory import policies, registry, FIXED
from prices import tokens
from portfolio import machine, document


class WeeklyTests(unittest.TestCase):
    def test_scope(self):
        self.assertEqual(set(policies()),{app['code'] for app in read(ROOT/'data/living-system.json')['applications'] if app['visibility']=='public'})
        reports = registry()
        self.assertTrue(all('cld' not in x['apps'] for x in reports.values()))
        self.assertTrue(all(set(r['apps']).isdisjoint(FIXED) for r in reports.values()))

    def test_constructed_urls_and_secondary_collections(self):
        rules = registry()
        def urls(code,kind):
            return {url for url,r in rules.items() if code in r['apps'] and r['kind']==kind}
        self.assertIn('https://arxiv.org/abs/2301.08243',urls('jpa','paper'))
        self.assertGreaterEqual(len(urls('jpa','paper')),11)
        self.assertIn('https://api.github.com/repos/facebookresearch/ijepa/commits/HEAD',urls('jpa','commit'))
        self.assertNotIn('https://arxiv.org/abs/',rules)
        self.assertIn('https://arxiv.org/abs/2308.00352',urls('swi','paper'))
        self.assertIn('https://api.github.com/repos/mitre-atlas/atlas-data/releases/latest',urls('sec','release'))
        self.assertEqual(urls('bld','release'),{'https://api.github.com/repos/anomalyco/blood/releases/latest'})
        self.assertEqual(urls('aud','paper'),{'https://arxiv.org/abs/'+v for v in ['2212.04356','2410.00037','2507.02915']})
        self.assertEqual(urls('aud','model'),{'https://huggingface.co/api/models/'+v for v in ['Supertone/supertonic-3','Systran/faster-whisper-small']})
        self.assertEqual(urls('tsf','model'),{'https://huggingface.co/api/models/'+v for v in [
            'amazon/chronos-bolt-tiny','google/timesfm-2.5-200m-pytorch','Salesforce/moirai-2.0-R-small'] })
        self.assertEqual(urls('dlm','paper'),{'https://arxiv.org/abs/'+v for v in ['2406.07524','2502.09992','2612.08309']})
        self.assertEqual(urls('rlv','paper'),{'https://arxiv.org/abs/'+v for v in ['2411.15124','2402.03300','2209.13085','2210.10760']})
        self.assertIn('https://blood-lang.org/',urls('bld','document'))
        self.assertNotIn('https://github.com/facebookresearch/',rules)

    def test_repository_identity_is_bound_to_revision(self):
        url='https://api.github.com/repos/org/p/commits/HEAD'
        row=dict(sha='a'*40,html_url='https://github.com/org/p/commit/'+'a'*40,
                 commit={'committer':{'date':'2025-01-10T12:00:00Z'}})
        self.assertEqual(machine('commit',url,row)['revision'],row['sha'])
        with self.assertRaises(ValueError):
            machine('commit',url,dict(row,sha='c'*40))

    def test_reject_missing_ambiguous_and_nonpositive(self):
        for value in [0,-1,'NaN','Infinity']:
            with self.assertRaises(ValueError):
                positive(value)
        with self.assertRaises(ValueError):
            amount('A $1 A $2',r'A \$#','A')
        with self.assertRaises(ValueError):
            amount('B $2',r'A \$#','A')
        self.assertEqual(amount('A $2 B $3',r'A \$#','A'),2)

    def test_azure_meter_and_region(self):
        spec = read(Path(__file__).with_name('azure.json'))['azure-retail-vm-d4as-v5']
        row = dict(spec,retailPrice=.25,unitPrice=.25,type='Consumption',currencyCode='USD',effectiveStartDate='2026-01-01')
        self.assertEqual(float(meter({'Items':[row]},spec,'2027-01-01')),.25)
        for key,bad in [('unitOfMeasure','1 GB'),('currencyCode','EUR'),('armRegionName','eastus'),('type','Spot'),
                        ('effectiveStartDate','2028-01-01'),('meterId','another'),('unitPrice',3)]:
            with self.assertRaises(ValueError):
                meter({'Items':[dict(row,**{key:bad})]},spec,'2027-01-01')

    def test_exact_aws_sku(self):
        row={'rateCode':'one.id','unit':'Request','pricePerUnit':{'USD':'0.0000002'},'beginRange':'0','description':'Frankfurt'}
        raw={'terms':{'OnDemand':{'one':{'r':{'priceDimensions':{'x':row}}}}}}
        self.assertEqual(aws(raw,'one','Frankfurt','Request')*1000000,positive('0.2'))
        with self.assertRaises(ValueError):
            aws(raw,'one','Dublin','Request')

    def test_ecb_latest_crosscheck(self):
        with tempfile.TemporaryDirectory() as tmp:
            csv = Path(tmp)/'rate.csv'
            xml = Path(tmp)/'rate.xml'
            csv.write_text('KEY,CURRENCY,CURRENCY_DENOM,OBS_STATUS,TIME_PERIOD,OBS_VALUE\nEXR.D.USD.EUR.SP00.A,USD,EUR,A,2027-01-08,1.2\n')
            xml.write_text('<d><day time="2027-01-08"><rate currency="USD" rate="1.2"/></day></d>')
            class Fixture:
                def path(self,k):
                    return xml if k=='ecb-xml' else csv

                def collect(self,urls):
                    pass
            ref={'rate':{'date':'2027-01-01'},'source':{}}
            new=exchange(Fixture(),ref,'2027-01-10')
            self.assertEqual(new['rate']['date'],'2027-01-08')
            self.assertEqual(new['source']['accessedAt'],'2027-01-10')
            for day in ['2027-01-07','2027-01-20']:
                with self.assertRaises(ValueError):
                    exchange(Fixture(),ref,day)
            xml.write_text(xml.read_text().replace('1.2','1.3'))
            with self.assertRaises(ValueError):
                exchange(Fixture(),ref,'2027-01-10')
            csv.write_text(csv.read_text().replace('USD,EUR','EUR,USD'))
            with self.assertRaises(ValueError):
                observe(csv)

    def test_r2_boundaries(self):
        source = '$0.015 / GB-month to $0.0185 / GB-month New pay-as-you-go subscriptions January 1, 2027 Existing pay-as-you-go subscriptions March 15, 2027 10 GB-month / month'
        self.assertEqual(r2_price(source,'2026-12-31')[0],.015)
        self.assertEqual(r2_price(source,'2027-01-01'),(.0185,None))
        with self.assertRaises(ValueError):
            r2_price(source.replace('10 GB','5 GB'),'2027-01-01')

    def test_api_price_header_and_units(self):
        text='Model | Input | Cached Input | Cached Input Storage | Output\nGLM-5 | $1 | $0.2 | Limited-time Free | $3.2'
        self.assertEqual(tokens(text,'glm')['glm-5']['cachedInputPerMillionUsd'],.2)
        with self.assertRaises(ValueError):
            tokens(text.replace('Cached Input','Output'),'glm')
        with self.assertRaises(ValueError):
            tokens(text.replace('$3.2','€3.2'),'glm')

    def test_stable_releases_only(self):
        url='https://api.github.com/repos/org/p/releases/latest'
        row=dict(tag_name='v2',html_url='https://github.com/org/p/releases/tag/v2',draft=False,prerelease=False,published_at='2025-01-01')
        self.assertEqual(machine('release',url,row)['tag'],'v2')
        with self.assertRaises(ValueError):
            machine('release',url,dict(row,prerelease=True))
        with self.assertRaises(ValueError):
            machine('release',url,dict(row,html_url='https://github.com/another/p/releases/tag/v2'))

    def test_no_success_on_a_challenge_page(self):
        with self.assertRaises(ValueError):
            document(b'<html><title>Just a moment</title><main>'+b'please wait '*100+b'</main></html>')
