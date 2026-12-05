---
title: Perfect solutions for 3-p Leduc Poker (and more)
summary: >-
  First exact solutions for three-player Leduc poker in 430 seconds on one CPU
  thread.
date: '2026-11-29'
draft: false
featured: true
seoTitle: 'Perfect solutions for 3-player Leduc poker: exact Nash equilibria'
seoDescription: >-
  First exact Nash equilibrium solutions for three-player Leduc poker, computed
  in 430 seconds on one CPU thread. Downloadable strategies for 3- to 7-player
  Kuhn, Leduc, Goofspiel and other games, verified with OpenSpiel.
keywords:
  - three-player Leduc poker
  - 3-player Leduc poker solution
  - exact Nash equilibrium
  - multiplayer poker equilibrium
  - Kuhn poker
  - Goofspiel
  - OpenSpiel
  - game solver
datasetUrl: 'https://github.com/HenryHamster/equilibria'
datasetLicense: 'https://creativecommons.org/licenses/by/4.0/'
---
Results of experimentation off solver research @ ICON Lab. Credits to Ryan Park, Prof. Negar Mehr, and Prof. David Fridovich-Keil.

**TL;DR:** First exact solutions for three-player Leduc poker, computed in 430 seconds on one CPU thread. See [Dataset](#dataset).

## Intro / Background

As part of my research at Icon Lab I derived a more efficient exact approximator for general sum BNE. While the writeup for that methodology is going on, I wanted to run it on a few more games than just the ones used for the paper.

We present (with accompanying datasets) exact solutions for Kuhn poker with 3 to 6 players, three-player Leduc poker (plus versions with 5 and 6 ranks), and Goofspiel with 3 and 4 players, with the longest solve taking 48 minutes (three-player Leduc with 6 ranks). AFAIK, CFR methods hold the best performance for these, but they have no NE convergence guarantee in 3p general sum and also underperform our method.

Here is a list of previous SOTA results for their respective games (as far as I could find):

-   **Three-player Leduc:**  ${1.17 \times 10^{-6}}$ (PDCFR+, [Li & Huang 2026](https://arxiv.org/abs/2610.29300)). 
-   **Four-player Kuhn:** $0.0093$ ([Lanctot 2014](https://aamas.csc.liv.ac.uk/Proceedings/aamas2014/aamas/p1257.pdf)).
-   **Three-player Kuhn:** solved exactly ([Szafron, Gibson & Sturtevant 2013](https://www.cs.du.edu/~sturtevant/papers/szafron2013kuhn.html)).
-   **Multiplayer Goofspiel:** exact solutions only for 2p ([Rhoads & Bartholdi 2012](https://arxiv.org/abs/1202.0695)).
-   **Remainders:** No published equilibria.

## Results

Gain defined as gain from unilateral deviation. 

| Game | Information sets | Largest gain | Solve time |
| --- | --- | --- | --- |
| Kuhn, 3 players | 48 | ${8.0 \times 10^{-10}}$ | under 1 s |
| Kuhn, 4 players | 160 | ${4.0 \times 10^{-10}}$ | under 1 s |
| Kuhn, 5 players | 480 | ${3.3 \times 10^{-10}}$ | 4 s |
| Kuhn, 6 players | 1,344 | ${3.4 \times 10^{-11}}$ | 604 s |
| Leduc, 3 players | 25,800 | ${3.9 \times 10^{-10}}$ | 430 s |
| Leduc, 3 players, 5 ranks | 41,370 | ${2.8 \times 10^{-10}}$ | 1,130 s |
| Leduc, 3 players, 6 ranks | 60,588 | ${3.6 \times 10^{-10}}$ | 2,886 s |
| Goof spiel, 3 players, 4 cards | 414 | ${6.3 \times 10^{-10}}$ | under 1 s |
| Goof spiel, 3 players, 5 cards | 7,506 | ${9.6 \times 10^{-10}}$ | 41 s |
| Goof spiel, 4 players, 4 cards | 812 | ${8.8 \times 10^{-10}}$ | 4 s |

Times are on one CPU thread (AMD Ryzen 7 9800X3D) also under additional load, one run. 

![Three-player Leduc: largest best-response gain over time](/images/uploads/6faf9596-fc0c-4519-97f2-38e3f3b5f290.png "Three-player Leduc, one CPU thread, same machine, one run each. CFR and CFR+ are OpenSpiel's C++ solvers. Dashed line: best published value (Li &amp; Huang 2026, 65,536 iterations; no time reported).")

## Dataset

-   Solutions and checker at [github.com/HenryHamster/equilibria](https://github.com/HenryHamster/equilibria).

## Limits

-   Poker still too big. I have been able to achieve a 7.6x speedup per step using GPU parallelization + up to 30-50x per step from solving linear system along the game tree. Not enough for poker but the runtimes in this blog can probably be dropped.
-   Email me if you have extra compute and a similar game you want to solve.

## References

1.  B. Li and L. Huang. When Are We Near Nash? Certifying Solutions in General-Sum Games. arXiv:2610.29300, 2026.
2.  M. Lanctot. Further Developments of Extensive-Form Replicator Dynamics using the Sequence-Form Representation. AAMAS 2014.
3.  D. Szafron, R. Gibson and N. Sturtevant. A Parameterized Family of Equilibrium Profiles for Three-Player Kuhn Poker. AAMAS 2013.
4.  G. C. Rhoads and L. Bartholdi. Computer Solution to the Game of Pure Strategy. Games 3(4):150-156, 2012.

Update: Added 6 more games.
