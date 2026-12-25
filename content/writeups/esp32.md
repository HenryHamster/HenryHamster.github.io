---
title: LM pre-training on an ESP32
summary: 1.06M parameters on 2 MB of PSRAM using rotation rounding
date: '2026-12-22'
draft: false
featured: true
---
Board: ESP32-S3 (Adafruit Feather TFT), two 240 MHz cores, 2 MB of PSRAM, 4 MB of flash.

![The board after training, showing its final status and a title it wrote](/images/uploads/4f1875b7-0cd1-4e95-8196-a8b0d5c5f3af.jpg "small:")

Model: **1.06M** parameters, 10 bits each (1.33 MB), no optimizer state.

Trained for 7 days on arXiv cs.CL paper titles.

Rotation rounding (RR) as in [last post](/writing/2bit). Model performance on ESP32 is limited mostly by CPU speed.

## Model

```demo
esp32-titles
```

## Comparison

Note: graph results are from simulated runs. RR and stochastic rounding (SR) models above were trained on the ESP32 and score within 0.3% of their simulated runs on title text.

![Validation bits per character over 7 days of board time for RR, SR and three fp32 methods](/images/uploads/36e497b5-b043-48d5-a9f8-b2e1dd88ea4e.png)
