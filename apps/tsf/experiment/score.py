"""MAE of each forecast for two distinct targets. Standard library only."""
import json,statistics,collections,math
from pathlib import Path
runs=json.loads(Path('traces.json').read_text())
preds=json.loads(Path('predictions.json').read_text())
methods=['last','chronos','twin']
targets=['sensor','process']
assert len(runs)==len(preds)==400
def mae(xs,ys):
    assert len(xs)==len(ys)==60 and all(math.isfinite(x) for x in xs+ys)
    return statistics.mean(abs(x-y) for x,y in zip(xs,ys))
def best(score):
    return min(methods,key=lambda m:score[m])
group=collections.defaultdict(list)
for run,pred in zip(runs,preds):
    assert (run['id'],run['seed'])==(pred['id'],pred['seed'])
    hist=run['past']
    assert len(hist)==21
    estimates=dict(last=[hist[-1]]*60,chronos=pred['p50'],twin=run['twin'])
    scores={target:{m:mae(arr,run[target]) for m,arr in estimates.items()} for target in targets}
    group[run['id']].append((run['seed'],scores))
summary={}
for s,entries in group.items():
    assert [x for x,_ in entries]==list(range(1,101))
    average={t:{m:statistics.mean(r[t][m] for _,r in entries) for m in methods} for t in targets}
    winners={t:dict(collections.Counter(best(r[t]) for _,r in entries)) for t in targets}
    flip=sum(best(r['sensor'])!=best(r['process']) for _,r in entries)
    summary[s]=dict(mae=average,wins=winners,changed_best=flip)
    print(s,summary[s])
Path('summary.json').write_text(json.dumps(summary,indent=2))
