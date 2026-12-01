---
title: Expanding networks
summary: Exposition about DENNs (even if they are bad).
date: '2026-11-02'
draft: false
---
**TL;DR: Expanding networks ...**

## Intro / Background

Dynamically Expandable Neural Networks (DENNs) are bad.

For true lifelong continual learning, parameter expansion is required. A fixed-size network can only hold a fixed amount of 'knowledge' so will always be insufficient.

Empirically, this is not much of a problem. While expensive, it's easier to retrain a foundation model with more parameters or, at worst, distill the previous model rather than assume the parameters should get directly expanded from (which in and of itself is an unsolved problem).

More than that, any improvement to the training process likely necessitates re-training from scratch since working off the old model's weights could lead to outdated foundations and subpar performance.

Despite this, DENNs are interesting in principle. Think of it as forcing a network to learn a low-complexity abstraction to a solution space and then iteratively refining it until it's right. There are a lot of issues with this, most notably that the smaller representation may not necessarily be easily extended into the more complex representation.

When I was working on DENNs, the one good use I found for them was in MARL. Specifically, the task-as-head structure transfers pretty well to genetic algorithms where agents occupy a subset of the network and can easily expand capacity (split neurons) whenever gradients conflict and more capacity is needed. There is some promise here that agents will be able to share foundational knowledge amongst each other.

However, it doesn't solve much of the rest of the issues in MARL, e.g. non-stationarity & diversity. I was inspired to go dig up my previous experiment results, so here they are.

## Setup

Environment: MPE2 `simple_spread_v3`, cooperative. PPO, 160k env steps, 5 seeds.

-   **Independent:** each agent gets its own network.
-   **Fixed sharing:** one shared network, private input / output heads per agent.
-   **Splitting:** fixed sharing with expansion heuristic using cosine disagreement on gradients.

## Results

Same return, but splitting just gets bigger for no reason.

![Final return vs parameter count](/images/uploads/4a767603-03da-402f-bc0d-82def7d36827.png "Dots: individual seeds. Diamonds: means. Independent and splitting means overlap.")

## Limits

-   One expansion heuristic on one task (little reason to expand).
-   I ran a lot more experiments before this, but they mostly just have the same story of expanding networks being not much better than just a bigger/independent networks.
