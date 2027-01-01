import { createRoot } from "react-dom/client";
import { ExperimentDemo } from "@/components/experiment/experiment-demo";
import copy from "@/lib/tr.json";

const phrases: Record<string, string> = {
  ...copy,
  process: "süreç",
  physics: "fizik",
  vibration: "titreşim",
  "time-split": "zamana göre ayırma",
  "leave-one-regime-out": "bir çalışma rejimini dışarıda tutma",
  "physics-residual": "fiziksel model farkı",
  "isolation-forest": "izolasyon ormanı",
  autoencoder: "otomatik kodlayıcı",
  "Replay exported with the complete evidence package.":
    "Kayıt, kanıt paketinin tamamıyla dışa aktarıldı.",
  "Checking replay evidence…": "Kayıttaki kanıtlar denetleniyor…",
  "Replay verified and restored. This confirms fixture consistency, not plant validity.":
    "Kayıt denetlendi ve geri yüklendi. Bu denetim yalnızca örneğin tutarlılığını doğrular. Sahada geçerlilik göstermez.",
  "Replay could not be read. The current fixture was kept.":
    "Kayıt okunamadı. Geçerli örnek korundu.",
  "Default fixture restored.": "Varsayılan örnek geri yüklendi.",
  "Incomplete evidence package. The current fixture was kept.":
    "Kanıt paketi eksik. Geçerli örnek korundu.",
  "Unsupported experiment configuration. No result was generated.":
    "Deney yapılandırması desteklenmiyor. Sonuç üretilmedi.",
  "Evidence does not match this version of the deterministic fixture. The current fixture was kept.":
    "Kanıt bu deney sürümüyle eşleşmiyor. Geçerli örnek korundu.",
  "Replay files must be 100 KB or smaller. The current fixture was kept.":
    "Dosya en fazla 100 KB olabilir. Geçerli örnek korundu.",
  "Invalid replay JSON. The current fixture was kept.":
    "Geçersiz JSON kaydı. Geçerli örnek korundu.",
  "Unsupported replay schema. The current fixture was kept.":
    "Kayıt şeması desteklenmiyor. Geçerli örnek korundu.",
};
function translate(text: string): string {
  if (Object.hasOwn(phrases, text)) return phrases[text];
  const comparison = text.match(/^(.+) compared under (.+)\.$/);
  if (comparison)
    return `${translate(comparison[1])} için ${translate(comparison[2])} yöntemiyle karşılaştırma yapıldı.`;
  if (
    text.startsWith("Invalid ") &&
    text.endsWith("selection rejected. The current fixture was kept.")
  )
    return "Geçersiz seçim reddedildi. Geçerli örnek korundu.";
  return text
    .replace(/^Evidence updated: /, "Kanıt güncellendi · ")
    .replace(/ alerts\/month$/, " uyarı/ay")
    .replace(/ sensors$/, " sensör")
    .replace(/ days$/, " gün");
}

const existing = document.querySelector(".experiment-demo");
if (existing) {
  const container = document.createElement("div");
  existing.replaceWith(container);
  createRoot(container).render(<ExperimentDemo t={translate} />);
}
