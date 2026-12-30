"""Pin changed app trees, never assign a global research date for one revised price."""
import json
import re
import subprocess
import sys
from evidence import ROOT, REPORT, TODAY, read, save, check


def pin(codes):
    path = ROOT/'data/living-system.json'
    text = path.read_text()
    entries = read(path)['applications']
    for code in codes:
        check(code in ['cld','lcl','aia'],'unexpected app '+code)
        current = next(x for x in entries if x['code']==code)
        sha = subprocess.check_output(['git','log','-1','--format=%H','--','apps/'+code],text=True).strip()
        check(re.fullmatch('[a-f0-9]{40}',sha),'invalid source revision')
        if current['releaseSha']==sha:
            continue
        fields = dict(updatedAt=TODAY,lastVerified=TODAY,lastReleased=TODAY,releaseSha=sha)
        if code=='cld':
            d = ROOT/'apps/cld/src/data'
            dates = {x['verifiedAt'] for k in ['offers','free-tiers','providers'] for x in read(d/(k+'.json'))}
            check(len(dates)==1 and max(dates)<=TODAY,'inconsistent CLD verification')
            fields.update(researchCutoff=max(dates),sourceCount=len(read(d/'sources.json'))+1)
        start = text.index('"code": "'+code+'"')
        end = text.index('"upstreamApps"',start)
        section = text[start:end]
        for key,value in fields.items():
            before = json.dumps(key)+': '+json.dumps(current[key])
            check(section.count(before)==1,'unexpected catalog row: '+before)
            section = section.replace(before,json.dumps(key)+': '+json.dumps(value))
        text = text[:start]+section+text[end:]
    json.loads(text)
    path.write_text(text)


if __name__=='__main__':
    pin(sys.argv[1:])
