---
title: Minecraft PvP
summary: Supervised learning with inverse labeling
date: '2026-11-03'
draft: false
---
TL;DR: my roommates lose to 5 hrs of video data\*.

## Intro / Background

I've mainly done work in RL. Supervised learning and big datasets are not very conducive to cool independent work (see scaling laws), but pure self-play RL (while it works) is also quite inefficient when there is a huge trove of half decent strategies just sitting there. 

The domain here is Hypixel 1.8.9 classic duels (not on the actual server), input is just pixels, output is standard keyboard mouse inputs. There's a bunch of somewhat clean duels footage, conveniently a lot of them have key and click labeling from overlay highlights. So the question then becomes: "Can we train a data-starved competent policy with no RL?" 

## Technical / Setup

Labels are VPT's Inverse Dynamic Model (IDM) guesses, corrected w/ the keystroke overlay where there is one. Overlay is masked from model's input (otherwise it just reads the answer).

Data: 18 videos (17 train, 1 val), 1,180 duels, 5.7 hrs @ 60 FPS. Health read off the HUD w/ OCR.

Model: VPT 1x + GRU, 72M params.

Input: 128×128 pixels, health and last action; Output: movement keys and mouse movement, hotbar item.

Training: plain BC, a few stages (1 hr data, then 5.7 hrs, then cleaned); released checkpoint is update 2,966 of the last stage.

Eval: local 1.8.9 server vs scripted bots (stationary, strafing, chasing), 60 Hz, 20 s cap.

## Results

-   Model with okay-ish win rates on evals: 4/6 vs scripted bots.
-   Let my roommates play it and they lost initially until they learnt to walk behind it.

![Imitation-only model vs chasing bot, by start angle](/images/uploads/780087de-a5eb-4325-9f0e-7362f6d44a63.png "312 fights against the chasing bot, 24 per start angle, 95% Wilson intervals.")

## Interesting decisions

-   Hotbar normalization (do item switches by what item becomes selected instead of slot #); make hotbar selection a constant output rather than at transitions only. Point-blank bow 81 → 0 frames, empty hand 22% → 0% of the time.
    
-   Ungated camera: VPT first predicts "move camera or not", then how much. But the camera bins already include 0, so it can just output 0 if it doesn't want to move so the gate is unnecessary. 
    
-   60 Hz decisions: footage is 60 FPS; same model at 20 or 30 Hz wins 0/12 vs 5/12.
    

## Model Download

[github.com/HenryHamster/minecraft-duels](https://github.com/HenryHamster/minecraft-duels)

## Limits

-   It doesn't learn what to do when opponent goes off screen since footage largely keeps player on screen (ppl are good at tracking).
-   Only uses sword (no good bow or rod usage).
-   Classic duels is simple and aimbot will always beat human players (i.e reaction time). 

\* initial fights, they were also not on their own setups
