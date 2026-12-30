<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/banner_dark.svg">
  <img src="assets/banner_light.svg" width="100%" alt="Sketch First, Details Later: Reliability-Guided Self-Supervised Cross-View Geo-Localization">
</picture>

<p align="center"><strong>RSGeo &nbsp;·&nbsp; AAAI-27</strong></p>

<p align="center">
  Hongrui Yin<sup>*</sup> &nbsp; Hongyang Zhang<sup>*</sup> &nbsp; Ziyi Wang &nbsp; Man On Pun<sup>†</sup><br>
  <sup>*</sup> Equal contribution &nbsp;&nbsp; <sup>†</sup> Corresponding author
</p>

<p align="center">
  School of Science and Engineering<br>
  The Chinese University of Hong Kong (Shenzhen) · CUHK-Shenzhen
</p>

<p align="center">
  <a href="https://arxiv.org/abs/2612.15437"><strong>Paper (arXiv)</strong></a> &nbsp;·&nbsp;
  <a href="https://angelocaduto927.github.io/Official_RSGeo/"><strong>Project</strong></a> &nbsp;·&nbsp;
  <a href="#overview">Overview</a> &nbsp;·&nbsp;
  <a href="#results">Results</a> &nbsp;·&nbsp;
  <a href="#citation">BibTeX</a><br>
  Code coming soon.
</p>

**RSGeo** matches a street panorama to a satellite image without ground-truth training pairs. A synthetic overhead view can preserve the layout of a road while inventing details on a rooftop. RSGeo first learns from the spatial structure that survives synthesis, then uses real imagery to distinguish places with similar layouts.

## News

- **2026-12-09** · We released the [RSGeo preprint](https://arxiv.org/abs/2612.15437v1) on arXiv.

## Highlights

- **Estimate reliability locally.** RSGeo shifts the panorama horizontally and synthesizes several views of the same place. Regions that agree across views receive more weight.
- **Learn from real matches.** The model progressively mines panorama–satellite pairs from unpaired collections to learn details that distinguish individual locations.
- **Retrieve by encoding each view independently.** Satellite descriptors can be computed in advance, so a new panorama can be matched against an indexed gallery.

## Overview

[![RSGeo architecture showing structure-centric training on synthetic views followed by progressive discriminant learning on real images](assets/method.png)](assets/method.png)

*Figure 2 from the paper.* In **Stage I**, the Cross-View Anchor Identifier and Spatial Reliability Generator guide alignment between panoramas and synthetic views. In **Stage II**, the model refines its representation with mined pairs of real images.

## Results

In-domain panorama-to-satellite retrieval with **0% ground-truth training pairs**. Values are recall (%) from [Table 1](https://arxiv.org/html/2612.15437v1#Sx3.T1). Higher is better.

| Benchmark | R@1 | R@5 | R@10 | R@1% |
|:--|--:|--:|--:|--:|
| CVUSA | **94.16** | 97.37 | 97.90 | 99.08 |
| CVACT Val | **88.35** | 96.37 | 97.40 | 98.77 |
| CVACT Test | **62.86** | 90.52 | 93.46 | 98.70 |

## Citation

```bibtex
@misc{yin2026sketch,
  title         = {Sketch First, Details Later: Reliability-Guided Self-Supervised Cross-View Geo-Localization},
  author        = {Hongrui Yin and Hongyang Zhang and Ziyi Wang and Man On Pun},
  year          = {2026},
  eprint        = {2612.15437},
  archivePrefix = {arXiv},
  primaryClass  = {cs.CV},
  url           = {https://arxiv.org/abs/2612.15437}
}
```
