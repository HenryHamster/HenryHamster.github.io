---
title: Training VLAs without visual detail (using vision encoders)
summary: Maybe if visual fidelity was expensive.
date: '2026-11-30'
draft: false
---
**TL;DR: You can finetune VLAs using low fidelity scenes by abstracting away visual detail w/ visual encoders. 40/40 after only finetuning on collision geometry.**

## Intro / Background

In the quest for better simulators and zero-shot deployment, we might have to run high visual fidelity sims so that our model doesn't suddenly go OOD in the real world. But high visual fidelity can be expensive (particularly if you go towards raytracing). It would be preferable to not have to worry that training on a simplified sim scene will lead to robustness issues in deployment.

We propose finetuning VLA image encoder using an MSE loss to make high and low fidelity scenes output the same image tokens. Unsurprisingly, you can use this to finetune the model.

## Technical / Setup

![The same simulator state, rendered two ways](/images/uploads/b9dade39-663d-443a-9e5f-f7b11e1d233b.png "Left: the normal render. Right: collision geometry only.")

Copy the image encoder $E$ into $E_{\text{sim}}$, freeze $E$, and train $E_{\text{sim}}$ so the collision-only render $\tilde{x}_s$ gives the tokens of the full render $x_s$:

$$
\mathcal{L} = \mathbb{E}_{s}\left[\lVert E_{\text{sim}}(\tilde{x}_s) - E(x_s) \rVert_2^2\right]
$$

Then fine-tune the policy on collision-only images passed through $E_{\text{sim}}$, and deploy it with the original encoder $E$ on the full render.

Model: π0.5, libero\_goal

E\_sim: ~220k paired states to train; AdamW, lr 5e-5, batch 32, 8k steps.

## Results

Fine-tuned on collision-only, policy scores 40/40 and 8/40 on the full render with and w/o E\_sim respectively (former equivalent to full render finetuning).

![Success on the full render after fine-tuning on each kind of image](/images/uploads/5927734a-9e67-4d43-8200-f1f4f6e8e780.png "Tasks renamed to codewords ('task alpha', 'task beta', …) so the base policy can't do them. LoRA, 2,000 steps, one seed, 40 episodes each, all deployed on the full render with the original encoder.")

E\_sim also works w/o finetuning: on a frozen policy, collision-only goes from 63.1% to 96.9% (full render: 98.1%).

## Limits

-   Sim experiments. + 40/40 is quite discrete. 
-   Unless raytraced adding textures is not much more expensive for rendering.
-   Need to train a visual encoder (so need paired scenes across distribution).
-   Kinda obvious.
