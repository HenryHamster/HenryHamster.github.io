---
title: Escaping local minima in RL w/ goal-aware optimizers
summary: Less hyperparam tuning with modified Adam
date: '2026-12-25'
draft: false
---
**TL;DR: We modify Adam to reset the network with strength proportionate to its distance from a given target score. With limited hyperparam/reward tuning, we achieve target gaits for a simulated Spot on 29/32 seeds, beating baselines like Adam (4/32), L2 Init (3/32), Shrink and Perturb, MoMo-Adam, and TRAC (0/32 each).**

![Spot](/images/uploads/6806c11b-f35d-4f71-9cb1-885b94c7ecb3.webp "Same seed. Top: Adam. Middle: Shrink and Perturb. Bottom: ours.")

## Intro / Background

RL has a balance between exploration & exploitation. This is handled mainly through action noise, which shrinks as the policy settles into a minimum. However, many local minima are undesirable/degenerate, but can be easy for a policy to settle in. Preventing these undesirable minima generally requires hyperparam tuning/reward shaping to push the policy away, in a bit of a whack-a-mole situation.

When an optimal reward/behavior is known, we can quite obviously tell whether a policy is at a good minimum or not by observing the achieved reward. Therefore, we design an optimizer built for environments with the following assumptions: #1 we have access to a target reward #2 the target reward is RL achievable (i.e. random seeds can get there) #3 we can achieve a non-negligible percentage of the target reward in a bounded # of steps (in our experiment this is 2M steps).

Of course, this optimizer is helpful mainly when there are prominent local minima that policies can collapse into.

## Method

We propose a basic modification to plain Adam. We add a decay towards a random weight initialization every N steps scaled to how far we are from the target reward. We formalize this below:

$$
d = \mathrm{clip}\left(\frac{x - J}{x - J_{\text{0}}},\ 0,\ 1\right), \qquad w \leftarrow (1 - d)\,w + d\,\tilde{w}
$$

-   $w$ = weights and PPO's log action noise, $J$ = current score, $J_{\text{0}}$ = baseline score achieved by a random policy, $\tilde{w}$ = fresh random init drawn iid. We also reset Adam optimizer state.

## Setup

Algorithm: PPO, 32 seeds per method on Spot, 64 on HalfCheetah.

Tasks: [Spot](https://github.com/google-deepmind/mujoco_menagerie/tree/main/boston_dynamics_spot), [HalfCheetah](https://gymnasium.farama.org/environments/mujoco/half_cheetah/)

Reward functions: Forward speed only for Spot; forward speed minus control cost for HalfCheetah.

Target $x$: 5.2 m/s for Spot ([fastest real one](https://arxiv.org/abs/2504.17857) \[1\]), 9,000 for HalfCheetah.

Hyperparam: $N$ = 2M steps, picked on HalfCheetah, then reused on Spot as is.

Baselines: Adam, SGDR \[2\], Muon \[3\], L2 Init \[4\], Shrink and Perturb \[5\] (every update), continual backprop \[6\], UPGD \[7\], TRAC \[8\], DrM \[9\] (reset only), and MoMo-Adam \[10\] (also gets $x$). Each uses the best of 3 to 13 settings per task, tuned on separate seeds.

Metric: # of seeds that reach $x$, and median final score.

## Results

![Spot](/images/uploads/0aa87aa0-43f2-442a-abbc-cb17ceb8ff21.png "Median of 32 seeds. Shaded: middle half of ours.")

On Spot, ours reaches $x$ on 29/32 seeds. The next best is Adam with 4/32. Most other runs stay stuck on their back at 1-2 m/s. Shrink and Perturb gets 12/32 upright, but none of them pass 4 m/s.

![HalfCheetah](/images/uploads/d40a532b-d9b2-4084-8d02-b6cb52db1b0c.png "Same for HalfCheetah, 64 seeds. Scores include action noise, so are lower than the final scores.")

![HalfCheetah clip](/images/uploads/1ad44175-ecf6-40d8-84a3-1e09f542bbf5.webp "A seed where Adam gets stuck on its back. Top: Adam. Middle: Shrink and Perturb. Bottom: ours.")

Fewer seeds get stuck on HalfCheetah, so the advantage is smaller. Adam ends up on its back on 10/64 seeds, ours on 0. Ours reaches $x$ on 44/64 seeds, DrM on 42/64, and TRAC on 29/64. Ours (median 10,161) ties with DrM (10,421) and beats the rest, the closest being TRAC (8,827).

DrM is also a similar reset method, but chooses reset strength based on # of inactive neurons, which mostly stays constant here. It therefore always resets 40% on HalfCheetah and 10% on Spot, both picked by tuning. On HalfCheetah it also resets action noise like ours does, since it scores much lower without it.

## Limits

-   Assumptions on environment as listed in intro (mainly RL feasibility of the target)
-   Requires privileged knowledge of $x$. If it's too high, it can cull all learning. If it's too low, it's just Adam.
-   Choice of $N$ affects performance. Spot ablation: 14/16 seeds reach $x$ with $N$ = 2M, 3/16 with 1M, and 8/16 with 4M. It probably makes a lot of sense to use some adjusting (e.g. exponential backoff) pattern for N based on performance, but such design is left up to the reader.
-   Update: we tried a rule to replace N, reset when the score rises slower than its average since the last reset. It ties $N$ = 2M on HalfCheetah and on Walker2d (median 6,394, Adam 5,556), is worse on Spot (9/16 vs 14/16 seeds reach $x$), and fails on Pendulum.

![Walker2d clip](/images/uploads/571069ea-94aa-4db4-9fbd-e35aa7b633c3.webp "small: Walker2d, a typical seed of each. Left: Adam. Right: ours without N.")

-   All of these envs alr have known methods to deal with local minima (e.g. ending the run when Spot falls), ours just does it generally.
-   Sim only

## Code

[github.com/HenryHamster/goal-aware-optimizer](https://github.com/HenryHamster/goal-aware-optimizer)

## References

1.  AJ Miller, F. Yu, M. Brauckmann and F. Farshidian. High-Performance Reinforcement Learning on Spot: Optimizing Simulation Parameters with Distributional Measures. arXiv:2504.17857, 2025.
2.  I. Loshchilov and F. Hutter. SGDR: Stochastic Gradient Descent with Warm Restarts. ICLR 2017.
3.  K. Jordan, Y. Jin, V. Boza, J. You, F. Cesista, L. Newhouse and J. Bernstein. [Muon: An optimizer for hidden layers in neural networks](https://kellerjordan.github.io/posts/muon/). 2024.
4.  S. Kumar, H. Marklund and B. Van Roy. Maintaining Plasticity in Continual Learning via Regenerative Regularization. arXiv:2308.11958, 2023. (L2 Init)
5.  J. T. Ash and R. P. Adams. On Warm-Starting Neural Network Training. NeurIPS 2020. (Shrink and Perturb)
6.  S. Dohare, J. F. Hernandez-Garcia, Q. Lan, P. Rahman, A. R. Mahmood and R. S. Sutton. Loss of plasticity in deep continual learning. Nature 632:768-774, 2024. (continual backprop)
7.  M. Elsayed and A. R. Mahmood. Addressing Loss of Plasticity and Catastrophic Forgetting in Continual Learning. ICLR 2024. (UPGD)
8.  A. Muppidi, Z. Zhang and H. Yang. Fast TRAC: A Parameter-Free Optimizer for Lifelong Reinforcement Learning. arXiv:2405.16642, 2024.
9.  G. Xu, R. Zheng, Y. Liang, X. Wang, Z. Yuan, T. Ji, Y. Luo, X. Liu, J. Yuan, P. Hua, S. Li, Y. Ze, H. Daumé III, F. Huang and H. Xu. DrM: Mastering Visual Reinforcement Learning through Dormant Ratio Minimization. ICLR 2024.
10.  F. Schaipp, R. Ohana, M. Eickenberg, A. Defazio and R. M. Gower. MoMo: Momentum Models for Adaptive Learning Rates. arXiv:2305.07583, 2023.
