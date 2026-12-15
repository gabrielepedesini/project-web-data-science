# Repository setup and usage

This repository contains notebooks for preparing weekly retail sales data, generating forecasts, comparing methods and producing the technical report. See [project-specification.md](project-specification.md) for the research design, current results and outstanding work.

## Setup

Install Python 3.12 and Git. From the repository root in PowerShell:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

Select `.venv` as the notebook kernel in VS Code. Alternatively, start JupyterLab with:

```powershell
.\.venv\Scripts\python.exe -m jupyter lab
```

Run notebooks from the repository root or `notebooks/`. Timestral requires internet access to install the pinned Git implementation and download the pinned model weights. It uses CUDA when available and otherwise the CPU; exact GPU reproducibility is not guaranteed. For a CUDA-specific PyTorch installation, follow the [PyTorch installation instructions](https://pytorch.org/get-started/locally/). XGBoost on macOS also requires OpenMP.

## Data and generated files

The planned source is dunnhumby's [Breakfast at the Frat](https://www.dunnhumby.com/source-files/). Place `transactions.csv`, `products.csv`, `stores.csv` and `glossary.csv` in `data/raw/`. If `data/original/dunnhumby.xlsx` is available, the CSVs can be produced with:

```powershell
.\.venv\Scripts\python.exe scripts/convert_excel_to_csv.py
```

Notebooks 02 and 03 create or update category datasets in `data/processed/`; model notebooks write test forecasts to `data/forecasts/`. The current checkout contains raw, processed and forecast files, and some are tracked by Git.

## Notebook workflow

Run in the following order when rebuilding the experiment:

1. [01_data_exploration.ipynb](notebooks/01_data_exploration.ipynb): inspect the four categories, coverage and potential inputs. Its final correlation section requires the processed files from notebooks 02 and 03.
2. [02_data_cleaning_and_preparation.ipynb](notebooks/02_data_cleaning_and_preparation.ipynb): prepare weekly category-store data and coverage.
3. [03_feature_engineering.ipynb](notebooks/03_feature_engineering.ipynb): add sales-history, calendar and commercial features.
4. [04_experimental_setup.ipynb](notebooks/04_experimental_setup.ipynb): describe the shared periods and inputs.
5. [05_naive.ipynb](notebooks/05_naive.ipynb): produce the most-recent-sales benchmark.
6. [06_sarimax.ipynb](notebooks/06_sarimax.ipynb): select and evaluate SARIMAX forecasts.
7. [07_xgboost.ipynb](notebooks/07_xgboost.ipynb): select and evaluate XGBoost forecasts.
8. [08_timestral.ipynb](notebooks/08_timestral.ipynb): select a history length and evaluate zero-shot Timestral forecasts.
9. [09_model_comparison.ipynb](notebooks/09_model_comparison.ipynb): align saved forecasts and compare accuracy by category, store and information setting.
10. [10_technical_report.ipynb](notebooks/10_technical_report.ipynb): assemble the report from saved forecasts, processed inputs and `colab/results/*_timing.json`; it exports five report figures as 300 DPI PNG files in `latex-draft/technical-report_files/`.

Notebook 02 overwrites the category datasets that notebook 03 augments. After rerunning 02, rerun 03 before the later notebooks. Model notebooks use [scripts/data_setup.py](scripts/data_setup.py) to assign shared periods at load time. SARIMAX, XGBoost and Timestral use three expanding validation folds and the final 26 weeks for test; Naive has no parameters to select. Model selection and forecasting can take substantial time.

The final save section of each model notebook writes test forecasts to:

- `data/forecasts/naive/<category>_forecast.csv`
- `data/forecasts/<method>/<category>/setting_a.csv` and `setting_b.csv`, where `<method>` is `sarimax`, `xgboost` or `timestral`

The comparison notebooks use saved forecasts; their presence does not establish how the Timestral files were produced. Verify its run and configuration before treating its results as definitive. [scripts/metrics.py](scripts/metrics.py) provides MAE, WAPE, RMSE and bias; [scripts/figures.py](scripts/figures.py) provides store-level plots. Notebook 10 defines the shared style for its configuration-colour figures.

## Timing runs

The [Colab timing notebooks](colab/README.md) measure validation and test time separately for settings A and B and write `colab/results/<method>_timing.json`. Timestral timing selects history separately for each setting, unlike the saved forecast experiment. The current model measurements were made locally.

## LaTeX report

[latex/technical-report.tex](latex/technical-report.tex) is a snapshot of notebook 10, not an automatically generated live view. It uses [polimi-title-page.tex](latex/polimi-title-page.tex), the logo in `latex/polimi-assets/` and the five PNG figures in `latex/technical-report_files/`. The cover is adapted from the Politecnico di Milano 3I classical-format template, while the report styling follows the article-format template. Edit the bracketed cover fields in `technical-report.tex` before delivery; this is not the unmodified thesis template.

To compile the report with the project-local Tectonic installation, run from the repository root (the first run downloads required LaTeX packages):

```powershell
cd latex
..\.venv\tectonic\tectonic.exe technical-report.tex
```

Alternatively, use `tectonic technical-report.tex` from `latex/` if Tectonic is on your PATH.

Alternatively, with a LaTeX distribution providing `pdflatex`, run twice from `latex/`:

```powershell
pdflatex -interaction=nonstopmode -halt-on-error technical-report.tex
pdflatex -interaction=nonstopmode -halt-on-error technical-report.tex
```

The generated PDF and compilation files are ignored by Git. The LaTeX snapshot must be updated separately after changes to notebook text or figures. Notebook 10 can also be exported as HTML without code:

```powershell
.\.venv\Scripts\python.exe -m jupyter nbconvert --to html --no-input notebooks/10_technical_report.ipynb
```

The standalone AI-use and error-analysis document is [latex/ai-use-and-error-analysis.tex](latex/ai-use-and-error-analysis.tex). Compile it from `latex/` with `pdflatex -interaction=nonstopmode -halt-on-error ai-use-and-error-analysis.tex`.

## Tests

Do not create, add or run software tests in this repository. This restriction does not refer to the experiment's chronological test period.

## Figure accessibility previews

After generating the report figures, run `.\.venv\Scripts\python.exe scripts/figures.py audit` from the repository root to regenerate the color-vision and grayscale contact sheets and contrast measurements in `accessibility-audit/`. The previews use the Machado et al. simulation implemented by Colorspacious; they are not a certification of accessibility.


## Oral presentation

Open [presentation/presentation.html](presentation/presentation.html) in a browser to view the twelve slides. To regenerate the PDF in Chrome, open the HTML file, print to PDF with backgrounds enabled, and disable headers and footers. The page size is defined in the HTML. The speaking plan and timings are in [presentation/oral-presentation-plan.md](presentation/oral-presentation-plan.md).

## Interactive website

See [website/README.md](website/README.md) for local setup and Vercel or Cloudflare Pages build settings. The complete static site builds to `website/dist/` from pre-generated `website/deploy-assets/`; builds do not regenerate forecasts or require Python. Document links open the team 18 deliverables in the repository on GitHub.

To regenerate the category WAPE figure from the saved forecasts, run `.venv/bin/python scripts/figures.py wape` (or `.\.venv\Scripts\python.exe scripts/figures.py wape` on Windows). The script aligns evaluable test forecasts across all seven variants within each category.

To regenerate the matrix of relative MAE changes, run `.venv/bin/python scripts/figures.py commercial-matrix` (or `.\.venv\Scripts\python.exe scripts/figures.py commercial-matrix` on Windows).

To regenerate the accuracy and runtime plot, run `.venv/bin/python scripts/figures.py accuracy-runtime` (or `.\.venv\Scripts\python.exe scripts/figures.py accuracy-runtime` on Windows). It reads saved forecasts and the recorded timing JSON files.
