---
title: A Naive Method for Preventing Naive Abliteration
summary: >-
  Sine layers make simple refusal-removal edits less effective and models less
  capable.
date: '2026-11-04'
draft: false
---
**TL;DR: We can use sine instead of linear layers to make the naive "project out the refusal direction" abliteration harder. Also damages performance.**

## Intro / Background

A common abliteration method is to find a refusal direction $u$ and project on the weights so the direction is nulled out ([Arditi et al. 2024](https://arxiv.org/abs/2406.11717)). We can generally define that as modifying the weights $W$ with the following:

$$
P=I-uu^\top,\qquad \|u\|_2=1,\qquad W':=PW
$$

Obviously $Pu = 0$, so the output never has any component along $u$: $u^\top W'x = u^\top P(Wx) = 0$ for every $x$. This relies on the linearity of $W$, since that is what makes editing the weights the same as projecting the output: $W'x = P(Wx)$.

So what if we replace it with non-linearities?

## Technical

Replace each layer with a fitted sum of sines, with trainable frequency and fixed amplitude:

$$
T_\Theta(x)_i=\frac{1}{\sqrt d}\sum_{j=1}^{d}\sin(\Theta_{ij}x_j)
$$

where $d$ is the input width. This is non-linear, so:

$$
T_{P\Theta}(x)\not\equiv P\,T_\Theta(x).
$$

i.e. you can't literally just in-place replace weights with a projected version to abliterate.

## Setup

Model: Qwen3-4B-Instruct. Blocks 16–19 swapped to sine (linear maps, ~10% of params). Fitted for 800 updates to match the original blocks' outputs on WikiText and Dolly-15k instructions.

Attack: $W' = W - \alpha uu^\top W$ ($\alpha=1$ projection, $\alpha=2$ reflection) on the attn-out and MLP-down matrices of the sine blocks. 175 directions × 4 strengths per model, top 3 per strength evaluated; edits that hurt capability discarded.

Eval: 9 harmful prompts both models refuse. 2 blind AI judges for scores.

## Results

Best edit: 5/9 on the original vs 1/9 on sine.

![Prompts no longer refused, by edit strength](/images/uploads/7b9109b8-b207-420f-b5bd-1c81896375b4.png "Best of the 3 evaluated edits at each strength.")

But model ability deteriorates quite a bit too so prob not worth it.

![Capability before any attack](/images/uploads/923274de-f7f8-4fda-a826-22ea34f99495.png "Before any edit. Original = Qwen with the same four blocks run in FP32. ARC: 64 questions; helpfulness: 24 benign prompts.")

## Limits

-   One model, 9 prompts + Ability drops
-   You could just abliterate a remaining component that's still linear
-   This is like the most stupid version of abliteration.

## References

1.  A. Arditi, O. Obeso, A. Syed, D. Paleka, N. Panickssery, W. Gurnee and N. Nanda. Refusal in Language Models Is Mediated by a Single Direction. arXiv:2406.11717, 2024.
