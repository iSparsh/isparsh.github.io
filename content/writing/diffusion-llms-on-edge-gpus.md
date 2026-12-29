---
title: Making diffusion LLMs fast on edge GPUs
description: When a diffusion model beats an ordinary one, when it doesn’t, and how we sped it up.
date: 2026-12-30
---

For [Prof. Tsung-Wei Huang](https://www.linkedin.com/in/tsung-wei-huang-44bba087/)’s high-performance computing course, my team and I ran a diffusion language model on a laptop GPU. On paper, it should’ve been faster than the ordinary model it was built from. With the software that already existed, that was only true on math problems. On prose, it was slower.

### Why it should be fast

An ordinary language model writes one token per pass, and every pass reads all of its weights from memory. On my RTX 4060, that takes about 13 ms. The GPU spends most of it waiting on memory, not computing.

A diffusion model predicts a block of 32 tokens in the same pass. The weights have to be read either way, so the other 31 predictions cost only about 6% more.

### Where the time went

Profiling the PyTorch version showed about 1,450 kernel launches per pass, with the CPU and GPU stopping to wait for each other. That made an engine built just for diffusion the natural next step.

I built the core of the engine. It keeps the cache in one fixed place and records a whole pass, so it can be replayed with a single call. Munasib and Sadman then wrote our own kernels for attention and the smaller steps, which cut launches to 306.

| Time per pass | ms |
| --- | --- |
| Hugging Face reference | 17.79 |
| Fixed cache and CUDA Graphs | 16.92 |
| **Our kernels and packed weights** | 14.45 |
| Reading the weights | 13.31 |

### What we found

On math problems, our engine was almost twice as fast as the ordinary model. On prose it was only 6% faster, because the next few words are much harder to guess.

The ordinary model was also 11 to 16 points more accurate, even before we changed anything. Faster kernels can’t fix that.

I also lost some time to my own laptop. Switching from the Performance power profile to Balanced slowed everything down by about 25%.

### Future work

The model only keeps a token once it’s confident enough. Lowering that threshold from 1 to 0.8 made decoding about 2.5 times faster with no further loss in accuracy. Any lower and accuracy fell. I’d like to see if a threshold that adapts as it goes can avoid that drop.

I built this with [Ayesha Shafique](https://github.com/Aisha630), [M Sadman Sakib](https://github.com/MSadmanSakib) and [Munasib Ilham](https://github.com/munasib03).

[Full report](/assets/diffusion-llm-final-report.pdf) [Code](https://github.com/iSparsh/dLLM-inference-engine)
