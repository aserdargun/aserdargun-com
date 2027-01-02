import type { T } from './copy'

export const papers = (t: T) => [
  {
    name: 'Simple and Effective Masked Diffusion Language Models',
    author: 'Sahoo et al. · NeurIPS 2024',
    url: 'https://arxiv.org/abs/2406.07524',
    note: t(
      'MDLM, farklı gürültü düzeylerinde maskelenmiş tokenları tahmin etmeyi öğrenir. Makale bu eğitim hedefini maskeli dil modelleme kayıplarıyla ilişkilendirir.',
      'MDLM learns to predict masked tokens at different noise levels. The paper connects the training objective to masked language modeling losses.',
    ),
  },
  {
    name: 'Large Language Diffusion Models',
    author: 'Nie et al. · 2025',
    url: 'https://arxiv.org/abs/2502.09992',
    note: t(
      'LLaDA’da eğitim ve üretim ayrı süreçlerdir. Ek bölümde rastgele ve düşük güvene dayalı yeniden maskeleme karşılaştırılır. Bu derste alanı sen seçersin.',
      'LLaDA separates training and generation. Its appendix compares random and low-confidence remasking. In this lesson you choose the field yourself.',
    ),
  },
  {
    name: 'Training-Free Correlation-Aware Parallel Decoding for Diffusion Language Models',
    author: 'Alperovich et al. · 2026',
    url: 'https://arxiv.org/abs/2612.08309',
    note: t(
      'CAPDEC ön baskısı, birlikte seçilecek konumlar için gizli durum benzerliğinden bir bağımlılık cezası türetir. Burada gizli durumlar yok. Yalnızca seçimden sonra kayıtları denetliyoruz.',
      'The CAPDEC preprint uses hidden-state similarity to penalize selecting dependent positions together. This lab has no hidden states. It checks records after selection.',
    ),
  },
]
