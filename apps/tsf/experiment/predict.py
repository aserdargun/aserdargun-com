"""Optional, offline inference. Reads only the past flow measurements."""
import os, json, hashlib, sys
from pathlib import Path
os.environ["HF_HUB_OFFLINE"]="1"
os.environ["HF_HUB_DISABLE_TELEMETRY"]="1"
os.environ["TOKENIZERS_PARALLELISM"]="false"
import torch
from chronos import BaseChronosPipeline

model = Path(sys.argv[1] if len(sys.argv)>1 else 'model').resolve()
for name, sha in [('model.safetensors','75068728d376d2bec670379eeef4bfb4d24c0cfe24d957451f8d19b447030a32'),
                  ('config.json','278f0086733031635fb1c861cb01c1bad6477420c7fcb19381a2993e335785e0')]:
    assert hashlib.sha256((model/name).read_bytes()).hexdigest()==sha, name
torch.set_num_threads(2)
torch.manual_seed(0)
data=json.loads(Path('traces.json').read_text())
past=torch.tensor([d['past'] for d in data],dtype=torch.float32)
assert past.shape==(400,21)
pipe=BaseChronosPipeline.from_pretrained(str(model),device_map="cpu",local_files_only=True)
pipe.model.eval()
with torch.inference_mode():
    def predict(x):
        quantiles,_=pipe.predict_quantiles(x,prediction_length=60,quantile_levels=[0.5])
        assert quantiles.shape==(len(x),60,1)
        assert torch.isfinite(quantiles).all()
        return quantiles[:,:,0]
    preds=torch.cat([predict(batch) for batch in past.split(50)])
    for i in [0,100,200,300]:
        assert torch.allclose(predict(past[i:i+1])[0],preds[i],rtol=1e-5,atol=1e-5)
Path('predictions.json').write_text(json.dumps([dict(id=d['id'],seed=d['seed'],p50=p) for d,p in zip(data,preds.tolist())],separators=(',',':')))
print(type(pipe).__name__,tuple(preds.shape))
