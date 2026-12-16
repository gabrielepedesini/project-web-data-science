# Web & Data Science Project

This repository contains the project for the course "Web & Data Science", part of the Computer Science and Engineering degree at Politecnico di Milano (2026/2027).

**Professor:** Francesco Pierri

## The team

- [Stefan Calugaru](https://github.com/stefancal)
- [Gabriele Pedesini](https://github.com/gabrielepedesini)

## The project

The project compares weekly sales forecasts across four retail categories and multiple stores. It evaluates a Naive benchmark, SARIMAX, XGBoost and zero-shot Timestral, and explores whether forecast-week price and promotion information improves accuracy.

Explore the [interactive website](https://wds-project.pages.dev/) and the [project specification](project-specification.md), which documents the experimental design, results and limitations.

## Documents

- [Technical report](deliverables/18_technical_report.pdf)
- [AI-use and error analysis](deliverables/18_AI_use_error_analysis.pdf)
- [Presentation](deliverables/18_presentation_slides.pdf)

## Setup

Install Python 3.12 and Git. From the repository root, run:

**Windows (PowerShell)**

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m jupyter lab
```

**macOS and Linux**

```sh
python3.12 -m venv .venv
./.venv/bin/python -m pip install -r requirements.txt
./.venv/bin/python -m jupyter lab
```

Timestral needs internet access to install its pinned implementation and download model weights. It uses CUDA when available; exact GPU reproducibility is not guaranteed. XGBoost on macOS also requires OpenMP.

## Reproduce the analysis

Run the numbered notebooks in `notebooks/` in order.

## Project files

- `notebooks/` contains the analysis and forecasting workflow
- `scripts/` contains shared code
- `data/` contains input, processed and forecast files
- `latex/` contains the report and AI-use document sources
- `presentation/` contains the slides and speaking notes

To regenerate the presentation's backup bias and store-level MAE charts from the saved forecasts, run `python presentation/generate_backup_figures.py`. The script updates the vector charts in the HTML presentation; export it to PDF after changing the slides.
- `website/` contains the interactive site
- `colab/` contains timing notebooks and recorded measurements

