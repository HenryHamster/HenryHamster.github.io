---
title: Zero-state 2-bit training
summary: improving stochastic rounding
date: '2026-12-02'
draft: false
---
**TL;DR:** We improve stochastic rounding by introducing correlation. Improves performance with no additional state.

## Intro / Background

This is a result from a current project for Berkeley's CS 182 course, in partnership with Ethelyn, Frederic, and Mark. We focus on rotation rounding, one of the methods from this project.

On brief motivation: 2-bit models are usually trained with shadow weights + optimizer states that are far larger than the quantized model. If we want to finetune 2-bit models on edge devices, we have to use a low state optimizer.

The standard stateless method on 2-bit is SR ([Zhao et al. 2025](https://arxiv.org/abs/2412.04787)), which samples a uniform threshold $u$ i.i.d. each step and bumps $w_{t+1}$ up a level if its fractional part is above $u$. The errors are independent and thereby form a random walk. By random walk properties (as long as $w_{t+1}$ doesn't keep landing exactly on a grid level), the variance grows linearly in # of steps. 

## Method

We instead define rotation rounding (RR), which takes its thresholds from the following:

$$
u_t = \mathrm{frac}(u_0 + t\varphi), \qquad \varphi = \tfrac{\sqrt5 - 1}{2} \approx 0.618
$$

where $u_0$ is a random offset per weight, recomputed from a seed each step, so still no state.

Each single $u_t$ is uniformly random, same as SR. Say a weight gets the same update every step, a fraction $p$ of a codebook gap. RR rounds up about once every $1/p$ steps, since thresholds spaced by $\varphi$ cover $[0,1)$ evenly, so the # of round-ups never drifts from $pN$ by more than $O(\log N)$ ([Kuipers & Niederreiter 1974](https://web.maths.unsw.edu.au/~josefdick/preprints/KuipersNied_book.pdf)). So the variance after $N$ steps is $O(\log^2 N)$, much lower than SR's $O(N)$.

## Setup

Model/Data: 2-bit transformers trained from scratch on byte-level WikiText-103. Embeddings, LayerNorm, and output head stay full precision.

Sizes: 10.6M (8k steps, 3 seeds), 49.2M (30k steps, 2 seeds), 99.1M (60k steps, 2 seeds).

Metric: validation bits per byte (bpb), mean over seeds.

## Results

![](/images/uploads/b4b70509-1d0d-48f2-bb57-072460652260.png "Shaded gap is RR's gain over SR. 99.1M has no 4-bit run.")

-   RR is always better than SR in our runs. 
-   Gain grows with training length (8 bits: 0.002 bpb at 8k steps, ~0.017 at 30k–60k).
-   Works also with intermediate states if given extra bits.

## Limitations

-   Quantization is simulated.
-   Models under 100M params. 
-   Still far from fp training at stateless.

## Code

[github.com/HenryHamster/182Proj](https://github.com/HenryHamster/182Proj)

## References

1.  K. Zhao, T. Tabaru, K. Kobayashi, T. Honda, M. Yamazaki and Y. Tsuruoka. Direct Quantized Training of Language Models with Stochastic Rounding. arXiv:2412.04787, 2025.
2.  L. Kuipers and H. Niederreiter. Uniform Distribution of Sequences. Wiley, 1974.
