import type { AtlasDataset } from "@/data/schema";
import type { atlasViewLabels, availabilityLabels, comparisonStatusLabels, freshnessLabels } from "./labels";

export const availabilityTr: typeof availabilityLabels = {
  available: "Var", limited: "Sınırlı", "not-available": "Yok",
  "not-documented": "Belgelenmemiş", unknown: "Bilinmiyor",
};
export const comparisonTr: typeof comparisonStatusLabels = {
  "strong-parity": "Büyük ölçüde benzer", "partial-parity": "Kısmen benzer",
  "different-approach": "Farklı yaklaşım", "vendor-specific": "Sağlayıcıya özgü",
  "insufficient-evidence": "Kanıt yetersiz",
};
export const freshnessTr: typeof freshnessLabels = { current: "Güncel", aging: "Eskimekte", stale: "Eski" };
export const viewsTr: typeof atlasViewLabels = { explorer: "Keşfet", vendors: "İki sağlayıcı", "all-vendors": "Tüm sağlayıcılar" };

const categories: Record<string, string> = {
  "models": "Modeller",
  "chat-knowledge-work": "Sohbet ve bilgi işleri",
  "coding-agents": "Kodlama ajanları",
  "agentic-workflows": "Ajan iş akışları",
  "customization": "Özelleştirme",
  "skills-plugins": "Beceriler ve eklentiler",
  "connectors-mcp": "Bağlayıcılar ve MCP",
  "memory-context": "Bellek ve bağlam",
  "files-artifacts": "Dosyalar ve çıktılar",
  "research-web": "Araştırma ve web",
  "computer-browser-voice": "Bilgisayar, tarayıcı ve ses",
  "local-cloud-environments": "Yerel ortamlar ve bulut",
  "automation-scheduling": "Otomasyon ve zamanlama",
  "permissions-security": "İzinler ve güvenlik",
  "api-sdk": "API ve SDK",
  "enterprise-governance": "Kurumsal yönetim",
  "pricing-plans": "Fiyatlar ve planlar"
};

const questions: Record<string, [string, string]> = {
  "frontier-model-lineup": [
    "Öne çıkan modeller",
    "Hangi model aileleri genel kullanıma sunulmuş?"
  ],
  "context-window": [
    "Bağlam penceresi",
    "Model tek seferde ne kadar girdiyi dikkate alabiliyor?"
  ],
  "multimodal-input": [
    "Çok kipli girdi",
    "Model metnin yanında görüntü veya ses de alabiliyor mu?"
  ],
  "native-image-generation": [
    "Görsel üretimi",
    "Bir metin tarifinden görsel üretebiliyor mu?"
  ],
  "conversational-chat": [
    "Sohbet",
    "Karşılıklı konuşma hangi arayüzde yürütülüyor?"
  ],
  "projects": [
    "Projeler",
    "Bir işe ait dosyalar ve konuşmalar birlikte saklanabiliyor mu?"
  ],
  "delegated-knowledge-work": [
    "İş devri",
    "Bir araştırma veya yazım görevi devredilebiliyor mu?"
  ],
  "long-running-work": [
    "Uzun süreli görevler",
    "Uzun bir çalışma nasıl yürütülüyor ve izleniyor?"
  ],
  "primary-coding-agent": [
    "Kodlama ajanı",
    "Sağlayıcı hangi kodlama yardımcısını sunuyor?"
  ],
  "terminal-cli": [
    "Komut satırı",
    "Yardımcı terminalde çalışabiliyor mu?"
  ],
  "ide-integration": [
    "Geliştirme ortamı",
    "Editörden ayrılmadan yardım alınabiliyor mu?"
  ],
  "desktop-coding": [
    "Masaüstünde kodlama",
    "Kod çalışmaları için bir masaüstü uygulaması var mı?"
  ],
  "browser-cloud-coding": [
    "Tarayıcıdan kodlama",
    "Bir bulut ortamında kod değiştirilebiliyor mu?"
  ],
  "custom-subagents": [
    "Özel alt ajanlar",
    "Belirli bir işi üstlenen yardımcılar tanımlanabiliyor mu?"
  ],
  "multi-agent-orchestration": [
    "Çoklu ajan yönetimi",
    "Görevler farklı ajanlar arasında nasıl paylaştırılıyor?"
  ],
  "hosted-agent-runtime": [
    "Barındırılan çalışma ortamı",
    "Ajanın yürütülmesi için yönetilen bir ortam var mı?"
  ],
  "function-tool-calling": [
    "Araç çağrısı",
    "Uygulama, modele hangi işlevleri sunabiliyor?"
  ],
  "project-instruction-file": [
    "Proje talimat dosyası",
    "Depodaki çalışma kuralları nereden okunuyor?"
  ],
  "configuration-scopes": [
    "Ayar kapsamları",
    "Proje ve kullanıcı ayarları ayrılabiliyor mu?"
  ],
  "lifecycle-hooks": [
    "Olay kancaları",
    "Bir işlemden önce veya sonra özel bir adım çalıştırılabiliyor mu?"
  ],
  "custom-agent-definitions": [
    "Özel ajan tanımları",
    "Kullanıcı bir ajanın görevini ve araçlarını seçebiliyor mu?"
  ],
  "agent-skills": [
    "Ajan becerileri",
    "Tekrarlanan görevler için yeniden kullanılabilir talimatlar var mı?"
  ],
  "plugin-packaging": [
    "Eklenti paketleme",
    "Bir uzantının kaynakları nasıl bir araya getiriliyor?"
  ],
  "plugin-distribution": [
    "Eklenti dağıtımı",
    "Hazırlanan eklenti başkalarıyla nasıl paylaşılıyor?"
  ],
  "mcp-client": [
    "MCP istemcisi",
    "Uygulama MCP üzerinden bir sunucuya bağlanabiliyor mu?"
  ],
  "remote-connectors": [
    "Uzak bağlayıcılar",
    "Harici hizmetler hangi yolla bağlanabiliyor?"
  ],
  "local-connectors": [
    "Yerel bağlayıcılar",
    "Cihazdaki bir araçla bağlantı kurulabiliyor mu?"
  ],
  "chat-memory": [
    "Sohbet belleği",
    "Yeni sohbette önceki konuşmalardan bilgi kullanılabiliyor mu?"
  ],
  "project-memory": [
    "Proje belleği",
    "Bilgi aynı projenin içinde kalabiliyor mu?"
  ],
  "coding-auto-memory": [
    "Kodlama belleği",
    "Kodlama yardımcısı çalışma bağlamını hangi yolla hatırlıyor?"
  ],
  "cross-provider-import": [
    "Sağlayıcılar arası aktarım",
    "Başka bir hizmetten bağlam alınabiliyor mu?"
  ],
  "file-analysis": [
    "Dosya inceleme",
    "Hangi dosyaların içeriği incelenebiliyor?"
  ],
  "document-generation": [
    "Belge üretimi",
    "İndirilebilir bir belge oluşturulabiliyor mu?"
  ],
  "interactive-artifacts": [
    "Etkileşimli çıktı",
    "Üretilen araç aynı arayüzde denenebiliyor mu?"
  ],
  "sandboxed-code-execution": [
    "Yalıtılmış kod yürütme",
    "Kodun çalıştığı ortam nasıl ayrılıyor?"
  ],
  "web-search": [
    "Web araması",
    "Güncel kaynaklar web üzerinden aranabiliyor mu?"
  ],
  "deep-research": [
    "Derin araştırma",
    "Bir soruyu birden fazla adımda inceleme desteği var mı?"
  ],
  "source-citations": [
    "Kaynak gösterme",
    "Yanıttaki iddiadan ilgili kaynağa gidilebiliyor mu?"
  ],
  "web-fetch": [
    "Web sayfası okuma",
    "Belirli bir adresin içeriği alınabiliyor mu?"
  ],
  "computer-use-product": [
    "Bilgisayar kullanımı",
    "Ürünün kullanıcı arayüzünde hangi eylemler sunuluyor?"
  ],
  "computer-use-api": [
    "Bilgisayar kullanım API’si",
    "Ekran etkileşimi için geliştirici arayüzü var mı?"
  ],
  "browser-control": [
    "Tarayıcı yönetimi",
    "Tarayıcıda bir görev yürütülebiliyor mu?"
  ],
  "voice-mode": [
    "Sesli görüşme",
    "Sesli konuşma desteği hangi üründe bulunuyor?"
  ],
  "local-execution": [
    "Yerel çalışma",
    "Görev kullanıcının bilgisayarında çalıştırılabiliyor mu?"
  ],
  "managed-cloud-environments": [
    "Yönetilen bulut ortamı",
    "Yürütme ortamını sağlayıcı hazırlayabiliyor mu?"
  ],
  "worktree-isolation": [
    "Ayrı çalışma ağaçları",
    "Kod değişiklikleri ayrı Git çalışma ağaçlarında tutulabiliyor mu?"
  ],
  "execution-sandbox": [
    "Çalışma alanı yalıtımı",
    "Bir görevin erişebildiği kaynaklar nasıl sınırlandırılıyor?"
  ],
  "scheduled-tasks": [
    "Zamanlanmış görevler",
    "Bir iş belirlenen saatte başlayabiliyor mu?"
  ],
  "background-continuation": [
    "Arka planda sürdürme",
    "Ekran kapansa da çalışma devam edebiliyor mu?"
  ],
  "event-driven-automation": [
    "Olayla başlatma",
    "Belirli bir olay yeni bir görevi tetikleyebiliyor mu?"
  ],
  "permission-modes": [
    "İzin kipleri",
    "Onay gerektiren adımlar nasıl seçiliyor?"
  ],
  "fine-grained-permission-rules": [
    "Ayrıntılı izinler",
    "Araç bazında izin tanımlanabiliyor mu?"
  ],
  "full-autonomy-mode": [
    "Özerk çalışma",
    "Hangi işlemler tekrar onay alınmadan yürütülebiliyor?"
  ],
  "enterprise-policy": [
    "Kurum politikası",
    "Yönetici hangi ortak kuralları uygulayabiliyor?"
  ],
  "core-model-api": [
    "Model API’si",
    "Bir uygulama modele nasıl istek gönderiyor?"
  ],
  "agent-sdk": [
    "Ajan geliştirme kiti",
    "Ajan döngüsü için hangi yazılım araçları sağlanıyor?"
  ],
  "built-in-api-tools": [
    "Yerleşik API araçları",
    "Sağlayıcı hangi araçları kullanıma hazır sunuyor?"
  ],
  "api-mcp": [
    "API üzerinden MCP",
    "Geliştirici bir MCP sunucusu bağlayabiliyor mu?"
  ],
  "team-enterprise-plans": [
    "Ekip ve kurum planları",
    "Kurum hesabı hangi olanakları kapsıyor?"
  ],
  "sso-scim": [
    "Tek oturum ve SCIM",
    "Kimlik ve hesap yönetimi nasıl yapılıyor?"
  ],
  "audit-logs": [
    "Denetim kayıtları",
    "Hangi kullanıcı işlemleri geriye dönük incelenebiliyor?"
  ],
  "data-retention-controls": [
    "Veri saklama",
    "Kurum saklama süresini yönetebiliyor mu?"
  ],
  "consumer-plans": [
    "Bireysel planlar",
    "Kişisel kullanım için hangi seçenekler belgelenmiş?"
  ],
  "business-plans": [
    "İşletme planları",
    "Ekiplere sunulan abonelik seçenekleri neler?"
  ],
  "enterprise-pricing": [
    "Kurumsal fiyatlandırma",
    "Kurumsal fiyat hangi yolla öğreniliyor?"
  ],
  "api-token-pricing": [
    "API kullanım fiyatı",
    "Girdi ve çıktı birimleri nasıl ücretlendiriliyor?"
  ]
};

// Localize the view without changing source text, product names, evidence or review status.
export function localizedAtlas(data: AtlasDataset, tr: boolean): AtlasDataset {
  return {
    ...data,
    categories: !tr ? data.categories : data.categories.map(c => ({ ...c, name: categories[c.id] ?? c.name, shortName: categories[c.id] ?? c.shortName })),
    capabilities: data.capabilities.map(c => {
      const prompt = questions[c.id];
      if (!prompt) return c;
      return tr ? { ...c, name: prompt[0], description: prompt[1], tags: [...c.tags, c.name, c.description] }
        : { ...c, tags: [...c.tags, ...prompt] };
    }),
  };
}
