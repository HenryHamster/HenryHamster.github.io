---
title: KANs
summary: Injecting physical priors into networks through linear projection.
date: '2026-11-30'
draft: false
---
**TL;DR:** KANs utilize physical priors better than MLPs. 

## Intro / Background

This project is on interpretability of Kolmogorov–Arnold Networks (KANs), project originating from John, one of the amazing PhDs @ ICON Lab. The project didn't end up going too far, but I got some cool results which I thought might be worth sharing.

Project question: can we find common patterns in KANs that let us construct minimal base networks for task families?

I ended up focusing on the dual question: can we provide known physical priors to KANs to simplify them?

## Technical Formulation

For a given task, the network receives an input $x$. Assume we know a set of task-relevant priors $\phi(x) = (\phi_1(x), \dots, \phi_m(x))$, that can be defined as functions of the input. We assume an optimal solution to the task would use $\phi(x)$, but the priors are not necessarily exhaustive nor fully correct. We want to give the network $\phi(x)$ so it can use these priors instead of rediscovering them, with the hope that this also simplifies the remaining structure.

We compare two ways of providing these priors:

1\. Appending to the input, i.e. $x' = [x; \phi(x)]$ (as in KAN 2.0).

2\. Learned linear projection into every layer:

$$
h_{l+1} = \mathrm{KAN}_l(h_l) + W_l\,\phi(x)
$$

with $W_l$ initialized at zero. This is simplified FiLM (Perez et al., 2018), which we also run.

## Setup

These results are on quadrotor trajectory tracking. Input is drone position, velocity, orientation, angular velocity and target position/velocity; output is four motor commands.

We provide 30 rotation priors: position, velocity, their targets and gravity, each rotated into and out of the drone's frame.

We train a 19/48/4 KAN with BC then evaluate it on executed paths in MuJoCo. We report tracking error, also against a 19/152/152/4 MLP of about the same size.

## Results

![Tracking error for an MLP and a KAN, with no priors, priors appended to the input, full FiLM, and priors projected into every layer](/images/uploads/7e2de731-6f00-41b4-a94b-77afcf847d68.png "Faster paths. Bars are medians over three seeds, dots are individual seeds.")

-   Priors help KANs but harm MLPs. Prior-projected KAN gets close to MLP performance.
-   Projection into every layer improves performance much more than input aug. Linear projection here beats more complex FiLM.
-   I tried some more complex methods, but none of them beat just projecting into every layer even if it feels inefficient (details not shown here).

## Limitations

-   Still lacks interpretable structure. Adding L1 helps, but structure remains inconsistent.
-   Small experiment.
-   Did not work when priors were more complex/random (e.g. output of another network).

## Code

-   No code for this project bc it's not under my GH.
