ï»¿# Repository setup and usage

## Setup

Install Python 3.12 and Git. In a PowerShell terminal opened at the repository root, create the environment and install the requirements:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

Select `.venv` as the notebook kernel in VS Code. To use JupyterLab instead, run:

```powershell
.\.venv\Scripts\python.exe -m jupyter lab
```

Timestral uses CUDA when PyTorch detects a compatible NVIDIA GPU and otherwise uses the CPU. To install the CUDA 12.6 build on Windows with a compatible driver, run the command below after installing the requirements, then restart the notebook kernel:

```powershell
.\.venv\Scripts\python.exe -m pip install --force-reinstall --no-deps "torch==2.14.1+cu126" --index-url https://download.pytorch.org/whl/cu126
```

For other systems or CUDA versions, follow the [PyTorch installation guide](https://pytorch.org/get-started/locally/). On macOS, XGBoost also requires OpenMP; with Homebrew, run `brew install libomp`.

## Data

Place `transactions.csv`, `products.csv`, `stores.csv` and `glossary.csv` in `data/raw/`. If the source workbook is available at `data/original/dunnhumby.xlsx`, generate the CSV files with:

```powershell
.\.venv\Scripts\python.exe scripts/convert_excel_to_csv.py
```

The notebooks write intermediate files to `data/processed/` and forecasts to `data/forecasts/`. Check the data license before sharing source or derived files. `data/processed/` contains generated files that can be committed. Check the source license before sharing source or derived data, and inspect changes before committing.

## Run the notebooks

Run the notebooks from the repository root or the `notebooks/` directory, in this order:

1. [01_data_exploration.ipynb](notebooks/01_data_exploration.ipynb): explore the source data.
2. [02_data_cleaning_and_preparation.ipynb](notebooks/02_data_cleaning_and_preparation.ipynb): prepare eligible category-store series and weekly sales for all four categories.
3. [03_feature_engineering.ipynb](notebooks/03_feature_engineering.ipynb): create historical and calendar features for each category-store series.
4. [04_experimental_setup.ipynb](notebooks/04_experimental_setup.ipynb): define the shared chronological periods and display the validation windows.
5. [05_naive.ipynb](notebooks/05_naive.ipynb): generate the Naive benchmark by category and pooled across categories.
6. [06_sarimax.ipynb](notebooks/06_sarimax.ipynb): compare eight SARIMAX orders per category and setting, then evaluate per-series forecasts.
7. [07_xgboost.ipynb](notebooks/07_xgboost.ipynb): select and evaluate both XGBoost settings separately for each category.
8. [08_timestral.ipynb](notebooks/08_timestral.ipynb): select a history length per category and evaluate both Timestral settings.
9. [09_model_comparison.ipynb](notebooks/09_model_comparison.ipynb): compare forecasts on aligned observations by category, store, price-reduction subgroup and information setting, with a pooled summary. Missing model outputs are reported; rerun after the model notebooks finish.

Notebooks 02 and 03 create one weekly feature CSV per category and one coverage CSV in `data/processed/`. Notebook 02 writes the weekly datasets; notebook 03 adds features to the same files. If notebook 02 is rerun, rerun notebook 03 before notebook 04 and the model notebooks. Product-level rows are not exported.

Notebook 04 describes the periods and model inputs. The model notebooks use `scripts/data_setup.py` to assign the shared periods at load time; no separate model or split CSVs are required. SARIMAX, XGBoost and Timestral use three expanding validation windows from the first 130 weeks and use the final 26 weeks for test. Naive has no parameters to select. Model validation searches can take considerable time.

Timestral requires internet access to install its pinned implementation and download its pinned model weights. The default 209M weights occupy about 837 MB. The notebook enables PyTorch's deterministic settings, but Timestral temporarily disables the deterministic check in its CUDA scaler, so exact GPU reproducibility is not guaranteed.

The final save section of each model notebook writes test forecasts, including excluded rows and forecast origins, to:

- `data/forecasts/naive/<category>_forecast.csv`
- `data/forecasts/sarimax/<category>/setting_a.csv` and `setting_b.csv`
- `data/forecasts/xgboost/<category>/setting_a.csv` and `setting_b.csv`
- `data/forecasts/timestral/<category>/setting_a.csv` and `setting_b.csv`

Setting A uses sales history and calendar; setting B adds forecast-week price and promotion summaries. SARIMAX compares eight non-seasonal orders with calendar regressors, selecting separately for A and B on validation. Inspect the convergence diagnostics and validation scores displayed in the notebook. The search can take considerable time, and results are written only after the final save section runs.

The notebooks use `scripts/forecast_plots.py` for store-level metric plots. The notebooks use `scripts/metrics.py` for MAE, WAPE, RMSE and bias. The functions require aligned, non-empty and finite observations. They do not select common store-weeks; WAPE is undefined when total actual sales are zero. See [project-specification.md](project-specification.md) for the experiment, current results and limitations.

## Colab runtime measurements

For a standalone copy of the four model notebooks, prepared inputs and timing instructions, see [colab_timing/README.md](colab_timing/README.md). The copy measures validation and test when rerun; it does not write forecast files. Its derived CSVs are local and ignored by Git. Check the data licence before uploading or sharing them.
