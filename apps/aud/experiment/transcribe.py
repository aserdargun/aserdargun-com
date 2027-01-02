"""Run separately from the web build. The player only reads these observations."""
from hashlib import sha256
import json
import soundfile as sf
from pathlib import Path
from faster_whisper import WhisperModel
from huggingface_hub import snapshot_download

ROOT = Path(__file__).resolve().parents[1]
REVISION = "536b0662742c02347bc0e980a01041f333bce120"
snapshot = snapshot_download("Systran/faster-whisper-small", revision=REVISION,
                             allow_patterns=["config.json", "model.bin", "tokenizer.json", "vocabulary.*"])
model = WhisperModel(snapshot, device="cpu", compute_type="int8", cpu_threads=4)
results = {}
for lang in ("tr", "en"):
    results[lang] = {}
    for condition in ("clean", "noisy"):
        wav = ROOT / "public" / "audio" / f"{lang}-{condition}.wav"
        samples, rate = sf.read(wav, dtype="float32")
        assert rate == 16000 and samples.ndim == 1
        segments, _ = model.transcribe(samples, language=lang, beam_size=5, temperature=0,
                                        condition_on_previous_text=False)
        results[lang][condition] = {
            "sha256": sha256(wav.read_bytes()).hexdigest(),
            "text": "".join(segment.text for segment in segments).strip()
        }
print(json.dumps(results, ensure_ascii=False, indent=2))
