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

Place `transactions.csv` and `products.csv` in `data/raw/`. If the source workbook is available at `data/original/dunnhumby.xlsx`, generate the CSV files with:

```powershell
.\.venv\Scripts\python.exe scripts/convert_excel_to_csv.py
```

The notebooks write intermediate files to `data/processed/` and forecasts to `data/forecasts/`. Check the data license before sharing source or derived files. Do not assume these directories are ignored by Git; inspect changes before committing.

## Run the notebooks

Run the notebooks from the repository root or the `notebooks/` directory, in this order:

1. [01_data_exploration.ipynb](notebooks/01_data_exploration.ipynb): explore the source data.
2. [02_data_cleaning_and_preparation.ipynb](notebooks/02_data_cleaning_and_preparation.ipynb): prepare the eligible COLD CEREAL stores and weekly sales.
3. [03_feature_engineering.ipynb](notebooks/03_feature_engineering.ipynb): create historical and calendar features.
4. [04_experimental_setup.ipynb](notebooks/04_experimental_setup.ipynb): prepare the method-specific split files and display the validation windows.
5. [05_naive.ipynb](notebooks/05_naive.ipynb): generate the Naive benchmark.
6. [06_sarimax.ipynb](notebooks/06_sarimax.ipynb): compare eight per-store SARIMAX orders on validation and evaluate the selected forecasts.
7. [07_xgboost.ipynb](notebooks/07_xgboost.ipynb): select and evaluate the two XGBoost settings.
8. [08_timestral.ipynb](notebooks/08_timestral.ipynb): select and evaluate the two Timestral settings.

The split files are stored under `data/processed/splits/<method>/`. SARIMAX, XGBoost and Timestral use three expanding validation windows from the first 130 weeks and use the final 26 weeks for test. Naive has no parameters to select. Run the model notebooks from top to bottom to regenerate forecasts; the validation searches can take considerable time.

Timestral requires internet access to install its pinned implementation and download its pinned model weights. The default 209M weights occupy about 837 MB. The notebook enables PyTorch's deterministic settings, but Timestral temporarily disables the deterministic check in its CUDA scaler, so exact GPU reproducibility is not guaranteed.

The model notebooks save test forecasts, including excluded rows and forecast origins, to:

- `data/forecasts/naive/sales_only.csv`
- `data/forecasts/sarimax/setting_a.csv` and `setting_b.csv` (plus `fit_diagnostics.csv`, `validation_scores.csv` and `validation_fold_scores.csv` and `resource_usage.csv`)
- `data/forecasts/xgboost/setting_a.csv` and `setting_b.csv`
- `data/forecasts/timestral/setting_a.csv` and `setting_b.csv`

Setting A uses sales history and calendar; setting B adds forecast-week price and promotion summaries. SARIMAX compares eight non-seasonal orders with calendar regressors, selecting separately for A and B on validation. Inspect the convergence diagnostics and validation score files. The search can take considerable time.

The notebooks use `scripts/metrics.py` for MAE, WAPE, RMSE and bias. The functions require aligned, non-empty and finite observations. They do not select common store-weeks; WAPE is undefined when total actual sales are zero. See [project-specification.md](project-specification.md) for the experiment, current results and limitations.
