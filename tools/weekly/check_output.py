"""Reject unplanned application mutations before committing a candidate."""
import re
import subprocess
from evidence import ROOT, REPORT, TODAY, check, read
from inventory import policies, registry

ALLOWED = re.compile(
    r'apps/(?:aia/src/data/models\.ts|'
    r'cld/src/(?:data/(?:(?:offers|free-tiers|sources|providers|reference-rate)\.json|snapshot\.ts)|i18n/en\.json)|'
    r'lcl/(?:src/data/(?:catalog-seed|change-log)\.ts|public/(?:(?:data/v1/)?(?:manifest|changes)|data/v1/catalog)\.json))'
)


def validate():
    changes = subprocess.check_output(['git','diff','--name-only','HEAD','--','apps'],text=True).splitlines()
    for path in changes:
        check(ALLOWED.fullmatch(path), 'unexpected app change '+path)
    cld = read(REPORT/'cld.json')
    if any(p.startswith('apps/cld/') for p in changes):
        check(cld['complete'] and cld['day']==TODAY and not cld['issues'],'incomplete CLD mutation')
    report = read(REPORT/'portfolio.json')
    check(set(report['apps'])==set(policies())-{'cld'},'incomplete scope')
    data = read(ROOT/'weekly-data.json')
    check(set(data['scope'])=={'tr','en'},'missing translations')
    rules = registry()
    old = subprocess.run(['git','show','HEAD:weekly-data.json'],capture_output=True,text=True)
    if old.returncode==0:
        import json
        before = json.loads(old.stdout)['observations']
        for issue in report['failures']:
            url = issue['url']
            check(data['observations'].get(url)==before.get(url),'failed evidence was modified')
    for url,entry in data['observations'].items():
        check(url in rules and entry['apps']==rules[url]['apps'] and entry['value'] and
              entry['checkedAt']<=TODAY,'unexpected observation '+url)
    if any(p.startswith('apps/lcl') for p in changes):
        folder = ROOT/'apps/lcl/public'
        for filename in ['changes.json','manifest.json']:
            check(read(folder/filename)==read(folder/'data/v1'/filename),'LCL aliases diverged')
        for row in read(folder/'data/v1/catalog.json')['prices']:
            if row['observedAt']==TODAY and row['sourceUrl'] in data['observations']:
                check(row['amount']==data['observations'][row['sourceUrl']]['value']['amount'],'LCL price mismatch')


if __name__=='__main__':
    validate()
