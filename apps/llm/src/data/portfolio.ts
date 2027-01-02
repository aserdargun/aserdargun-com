/** Learning links; never runtime integration or matching inputs. */
export const portfolio = {
  "schemaVersion": 1,
  "revision": "2027-01-02",
  "source": "https://aserdargun.com/",
  "systemRole": "core-learning",
  "routes": [
    {
      "code": "aia",
      "title": {
        "en": "AI Ecosystem Atlas",
        "tr": "AI Ecosystem Atlas"
      },
      "href": "https://aia.aserdargun.com/",
      "description": {
        "tr": "Ürün ekosisteminden çalışma zamanı katmanına gel.",
        "en": "Connect the product ecosystem to the runtime layer."
      }
    },
    {
      "code": "gpu",
      "title": {
        "en": "GPU Kernel Engineering — Kernel Atlas",
        "tr": "GPU Kernel Engineering — Kernel Atlas"
      },
      "href": "https://gpu.aserdargun.com/",
      "description": {
        "tr": "Çekirdekler, GPU belleği ve profil çıkarmayı incele.",
        "en": "Study kernels, GPU memory and profiling."
      }
    },
    {
      "code": "usl",
      "title": {
        "en": "Unsloth Studio Learning Atlas",
        "tr": "Unsloth Studio Learning Atlas"
      },
      "href": "https://usl.aserdargun.com/",
      "description": {
        "tr": "Eğitim, LoRA ve çıktı biçimini sunum yoluna bağla.",
        "en": "Connect training, LoRA and output formats to serving."
      }
    },
    {
      "code": "ctx",
      "title": {
        "en": "Context & Knowledge Engineering",
        "tr": "Bağlam ve Bilgi Mühendisliği"
      },
      "href": "https://ctx.aserdargun.com/",
      "description": {
        "tr": "Bağlam bütçesi, erişim ve kaynak desteğini tasarla.",
        "en": "Design context budgets, retrieval and grounding."
      }
    },
    {
      "code": "hns",
      "title": {
        "en": "Harness Engineering Observatory",
        "tr": "Harness Engineering Observatory"
      },
      "href": "https://hns.aserdargun.com/",
      "description": {
        "tr": "Model sunumundan araç ve ajan yürütme sınırlarına geç.",
        "en": "Continue from serving to tool and agent execution boundaries."
      }
    },
    {
      "code": "tfl",
      "title": {
        "en": "TFL — Token Flow Laboratory",
        "tr": "TFL — Token Akışı Laboratuvarı"
      },
      "href": "https://aserdargun.com/tfl/",
      "description": {
        "tr": "Kuyruk, prefill, KV ve decode akışını simülasyonda izle; süreler gerçek çıkarım ölçümü değildir.",
        "en": "Explore queueing, prefill, KV and decode in a simulation; timings are not measured inference."
      }
    },
    {
      "code": "dlm",
      "title": {
        "en": "DLM — Diffusion Language Models Lab",
        "tr": "DLM — Difüzyon Dil Modelleri Laboratuvarı"
      },
      "href": "https://aserdargun.com/dlm/",
      "description": {
        "en": "Fill two gaps in a shift note. Compare the next token with parallel predictions and repair a conflicting pair.",
        "tr": "Vardiya notundaki iki boşluğu doldur. Sıradaki tokenı paralel tahminlerle karşılaştır ve çelişen çifti düzelt."
      }
    }
  ]
} as const
