"""Offline FP32 P50 inference on the original P-101 histories. See README.md."""
import argparse
import hashlib
import json
import os
from pathlib import Path

os.environ.update(HF_HUB_OFFLINE="1", HF_HUB_DISABLE_TELEMETRY="1", CUDA_VISIBLE_DEVICES="")
import numpy as np
import torch

MODELS = json.loads(Path(__file__).with_name("models.json").read_text())
TRACES_SHA = "c73874ceddd55bfde9219933ac32e13252dfce3cce5dc714e9fb131e3ceb12b3"


def verify(path, sha):
    with path.open("rb") as f:
        if hashlib.file_digest(f, "sha256").hexdigest() != sha:
            raise ValueError(f"Unexpected SHA-256 for {path}")


def timesfm_forecaster(folder, config):
    import timesfm

    model = timesfm.TimesFM_2p5_200M_torch(torch_compile=False)
    model.load_checkpoint(str(folder))
    # As in the model card, using the smallest full context and output patches.
    model.compile(timesfm.ForecastConfig(
        max_context=32, max_horizon=128, per_core_batch_size=50,
        normalize_inputs=True, use_continuous_quantile_head=True,
        force_flip_invariance=True, infer_is_positive=True, fix_quantile_crossing=True,
    ))
    # The first output channel is the mean, followed by the configured quantiles.
    index = 1 + config["quantiles"].index(0.5)

    def predict(histories):
        points, quantiles = model.forecast(horizon=60, inputs=list(histories))
        assert quantiles.shape == (len(histories), 60, 10)
        np.testing.assert_array_equal(points, quantiles[:, :, index])
        return quantiles[:, :, index]

    return predict


def moirai_forecaster(folder, config):
    from safetensors.torch import load_file
    from uni2ts.model.moirai2 import Moirai2Forecast, Moirai2Module

    module = Moirai2Module(**config)
    module.load_state_dict(load_file(folder / "model.safetensors"), strict=True)
    model = Moirai2Forecast(
        module=module, prediction_length=60, context_length=21, target_dim=1,
        feat_dynamic_real_dim=0, past_feat_dynamic_real_dim=0,
    ).eval()
    index = module.quantile_levels.index(0.5)

    def predict(histories):
        quantiles = model.predict(past_target=list(histories))
        assert quantiles.shape == (len(histories), 9, 60)
        return quantiles[:, index, :]

    return predict


@torch.inference_mode()
def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model", choices=("timesfm", "moirai"))
    parser.add_argument("checkpoint", type=Path)
    args = parser.parse_args()
    meta = MODELS[args.model]
    verify(args.checkpoint / "config.json", meta["config"])
    verify(args.checkpoint / "model.safetensors", meta["weights"])
    verify(Path("traces.json"), TRACES_SHA)
    traces = json.loads(Path("traces.json").read_text())
    past = np.array([r["past"] for r in traces], dtype=np.float32)
    assert past.shape == (400, 21) and np.isfinite(past).all()

    torch.set_num_threads(2)
    torch.manual_seed(0)
    config = json.loads((args.checkpoint / "config.json").read_text())
    factory = timesfm_forecaster if args.model == "timesfm" else moirai_forecaster
    predict = factory(args.checkpoint, config)
    p50 = np.concatenate([predict(batch) for batch in np.split(past, 8)])
    assert p50.shape == (400, 60) and np.isfinite(p50).all()
    for i in (0, 100, 200, 300):
        np.testing.assert_allclose(predict(past[i:i+1])[0], p50[i], rtol=1e-5, atol=1e-5)

    rows = [dict(id=r["id"], seed=r["seed"], p50=values)
            for r, values in zip(traces, p50.tolist(), strict=True)]
    result = dict(model=args.model, revision=meta["revision"], runs=rows)
    Path(meta["file"]).write_text(json.dumps(result, separators=(",", ":"), allow_nan=False))
    print(meta["name"], meta["revision"], p50.shape, p50.dtype)


if __name__ == "__main__":
    main()
