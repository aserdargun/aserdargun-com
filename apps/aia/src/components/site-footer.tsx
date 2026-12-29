"use client";
import { useTurkish } from "./language";
import { learningPath } from "@/data/learning-path";
import { learningPathLabels } from "@/lib/labels";

export function SiteFooter() {
  const tr = useTurkish();
  const lang = tr ? "tr" : "en";
  const links = {
    GPU: "https://aserdargun.com/gpu/" + (tr ? "" : "en/"),
    USL: "https://aserdargun.com/usl/" + lang + "/",
    LLM: "https://aserdargun.com/llm/" + lang + "/",
  };
  return (
    <footer className="site-footer">
      <nav className="learning-path" aria-label="Continue learning / Öğrenmeye devam et">
        <h2>{learningPathLabels[lang].title}</h2>
        <p>{learningPathLabels[lang].description}</p>
        <ul>
          {learningPath.map((app) => (
            <li key={app.code}><a href={links[app.code]}><strong>{app.code}</strong> {app[lang]}</a></li>
          ))}
        </ul>
        <a href={tr ? "https://aserdargun.com/tr/" : "https://aserdargun.com/"}>
          aserdargun.com · {learningPathLabels[lang].home} ↗
        </a>
      </nav>
      <div className="site-footer__inner">
        <p>
          {tr ? "Tarihler her kaynağın kontrol edildiği günü gösterir. Bir özelliğin belgelenmemiş olması, özelliğin bulunmadığını göstermez. Derslerde birincil kaynakları da incele." : <>Evidence dates belong to individual records. Unknown and not-documented
          states do not establish that a capability is unavailable. Learning
          explanations are editorial material; follow their linked primary sources.</>}
        </p>
        <a
          href="https://github.com/aserdargun/aserdargun-com/tree/main/apps/aia#updating-the-atlas"
          target="_blank"
          rel="noreferrer"
        >
          {tr ? "Güncelleme sürecini incele" : "Review the public update workflow"}
        </a>
      </div>
    </footer>
  );
}
