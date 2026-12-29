"use client";

import { useState } from "react";
import Link from "next/link";
import { useTurkish } from "../language";

const choices = [
  ["Context window", "Bağlam penceresi", "This describes input length. A long text window can still accept text alone.", "Girdinin uzunluğunu gösterir. Çok uzun bir metni alabilen bir model yalnızca metinle çalışıyor olabilir."],
  ["Multimodal input", "Çok kipli girdi", "Right. Check if images are among the supported input types. Compare two model records and open their sources.", "Doğru. Desteklenen girdi türleri arasında görsel olup olmadığını kontrol et. İki modelin kayıtlarını ve kaynaklarını aç."],
  ["Image generation", "Görsel üretimi", "This is an output. Reading your existing photograph requires an input.", "Burada görsel bir çıktıdır. Fotoğrafı incelemek için görseli girdi olarak verebilmen gerekir."],
];

export function FirstComparison() {
  const tr = useTurkish();
  const [choice, select] = useState<number | null>(null);
  return (
    <section className="aia-first" aria-labelledby="first-task">
      <div>
        <p>{tr ? "İlk karşılaştırman" : "Your first comparison"}</p>
        <h2 id="first-task">{tr
          ? "Bir fotoğraftaki yazıyı okutmak istiyorsun. Önce neyi kontrol edersin?"
          : "You want a model to read text in a photo. What would you check first?"}</h2>
      </div>
      <div>
        <div className="aia-answers">
          {choices.map((option, i) => (
            <button key={option[0]} type="button" onClick={() => select(i)} aria-pressed={choice === i}>
              {option[tr ? 1 : 0]}
            </button>
          ))}
        </div>
        <div aria-live="polite">{choice !== null && <p>{choices[choice][tr ? 3 : 2]}</p>}</div>
        {choice === 1 && <>
          <a href={tr ? "?lang=tr&q=%C3%A7ok+kipli+girdi#filter-toolbar" : "?lang=en&q=multimodal+input#filter-toolbar"}>
            {tr ? "Tabloda yalnızca bu özelliği göster" : "Show this capability in the table"} ↓
          </a>
          <details>
            <summary>{tr ? "İleri · Bu ölçüt neyi göstermez?" : "Advanced · What is still unknown?"}</summary>
            <p>{tr ? "Görsel desteği okuma doğruluğunu ölçmez. Aynı fotoğraftaki metni iki modele okut ve doğru yazımla karşılaştır. Tarihi ve model sürümünü kaydet." : "Image support tells you nothing about reading accuracy. Use the same photo with both models and compare their transcriptions with the original text. Record the date and model version."}</p>
            <Link href={tr ? "/learn/hallucination?lang=tr" : "/learn/hallucination"}>{tr ? "Yanıtları doğrulama dersi" : "Learn about grounding"} →</Link>
          </details>
        </>}
      </div>
    </section>
  );
}
