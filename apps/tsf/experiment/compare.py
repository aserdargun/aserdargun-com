"""Independent check of the three P-101 comparisons. Python standard library."""
import argparse
from collections import Counter
import json
import math
from pathlib import Path
from statistics import fmean

SCENARIOS = ("bias", "resistance", "mismatch", "nominal")
TARGETS = ("sensor", "process")
MODELS = ("chronos", "timesfm", "moirai")
GROUPS = {"models": MODELS, "all": ("last", *MODELS, "twin"), "original": ("last", "chronos", "twin")}


def load_runs():
    read = lambda name: json.loads(Path(name).read_text())
    rows = read("traces.json")
    keys = [(s, n) for s in SCENARIOS for n in range(1, 101)]
    assert [(r["id"], r["seed"]) for r in rows] == keys
    metadata = read(Path(__file__).with_name("models.json"))
    for model in MODELS:
        predictions = read(metadata[model]["file"])
        if model != "chronos":
            assert predictions["model"] == model and predictions["revision"] == metadata[model]["revision"]
            predictions = predictions["runs"]
        assert [(r["id"], r["seed"]) for r in predictions] == keys
        for row, prediction in zip(rows, predictions, strict=True):
            row[model] = prediction["p50"]
    for row in rows:
        assert len(row["past"]) == 21 and all(map(math.isfinite, row["past"]))
        row["last"] = [row["past"][-1]] * 60
        for key in TARGETS + GROUPS["all"]:
            assert len(row[key]) == 60 and all(map(math.isfinite, row[key]))
    return rows


def summarize(rows, horizon):
    def scores(target):
        return [{m: fmean(abs(x - y) for x, y in zip(r[m][:horizon], r[target][:horizon]))
                 for m in GROUPS["all"]} for r in rows]

    errors = {t: scores(t) for t in TARGETS}
    result = {"mae": {t: {m: fmean(e[m] for e in errors[t]) for m in GROUPS["all"]} for t in TARGETS}}
    for scope, methods in GROUPS.items():
        winners = {t: [min(methods, key=e.get) for e in errors[t]] for t in TARGETS}
        changes = [r["seed"] for r, a, b in zip(rows, winners["sensor"], winners["process"]) if a != b]
        result[scope] = dict(wins={t: Counter(winners[t]) for t in TARGETS}, changes=changes)
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--horizon", type=int, choices=(10, 30, 60), default=60)
    args = parser.parse_args()
    data = load_runs()
    print(json.dumps({s: summarize([r for r in data if r["id"] == s], args.horizon)
                      for s in SCENARIOS}, indent=2))
