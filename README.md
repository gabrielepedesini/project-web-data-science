# Repository Setup and Usage

## Setup

Python 3.12 is required. After cloning the repository, open a terminal in the project directory and run:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

In VS Code, select `.venv\Scripts\python.exe` as the Python interpreter and notebook kernel. To start JupyterLab:

```powershell
.\.venv\Scripts\python.exe -m jupyter lab
```

Start with [01_data_exploration.ipynb](notebooks/01_data_exploration.ipynb), then run [02_data_cleaning_and_preparation.ipynb](notebooks/02_data_cleaning_and_preparation.ipynb) from top to bottom. The preparation notebook requires `transactions.csv` and `products.csv` in `data/raw/` and writes intermediate CSV files to `data/processed/`. `cereal_sales_by_product.csv` contains cleaned cereal product rows; `cereal_sales_by_store_week.csv` contains weekly totals with promotion percentages, the percentage of products below their reference price, and the average reduction among those products. The notebook displays coverage checks, store eligibility and input hashes. Both prepared datasets contain only stores with cereal rows in every calendar week; the notebook displays all stores and their eligibility. The weekly file also contains a retrospective product-coverage flag that must not be used as a forecast input. The weekly file keeps all eligible store-weeks, including rows with missing price summaries, to preserve sales history. Product rows with missing prices remain in the product file. The files are not yet model-ready. The processed directory is ignored by Git.

Run [03_feature_engineering.ipynb](notebooks/03_feature_engineering.ipynb) after preparation. It reads `data/processed/cereal_sales_by_store_week.csv` and writes `data/processed/cereal_features.csv` with sales history and calendar features. It keeps all weeks, including rows without enough prior history and rows with missing prices. Handle these missing model inputs when preparing model-specific datasets. The notebook lists candidate inputs for the two information settings.


Run [04_experimental_setup.ipynb](notebooks/04_experimental_setup.ipynb) after feature engineering. It reads `data/processed/cereal_features.csv` and writes `train.csv`, `validation.csv` and `test.csv` under each of `data/processed/splits/naive/`, `sarimax/`, `xgboost/` and `timestral/`, using the same 104/26/26 chronological split. Each method receives its candidate input columns and observed sales. Rows and missing values are retained. For rolling forecasts, combine the necessary preceding splits and use only sales observed by each forecast origin. Future price and promotion availability is unverified; use these columns only in the corresponding conditional information setting. Timestral data must be converted to arrays for inference. The notebook does not train models or evaluate forecasts.

Run [05_naive.ipynb](notebooks/05_naive.ipynb) after notebook 04. It reads the three Naive splits, produces one-week rolling forecasts from the most recent observed sales for each store, and writes `data/forecasts/naive/sales_only.csv`. The file includes all validation and test rows, forecast origins, the date and age of the latest observation, actual sales, predictions and exclusion reasons. The notebook presents MAE, WAPE, RMSE and bias separately, with overall test values and visualizations of store-level errors, including the distribution of store RMSE. The displayed metrics use available Naive observations and are preliminary until common evaluation observations are defined. If recent sales are missing, the method uses the latest earlier observation and reports its age.

Run [07_xgboost.ipynb](notebooks/07_xgboost.ipynb) after notebook 04 and install the updated requirements first. Run its cells in order: it reads the XGBoost splits, selects one of 100 model configurations separately for each setting using validation MAE, and then compares global models with and without target-week price and promotion summaries. Both settings use the same complete-case training and evaluation rows. Each candidate is fitted on training for validation; selected configurations are then fitted once on training plus validation and remain fixed during test. Early stopping is not used. One-week sales history inputs update as new observations become available. The notebook writes validation and test forecasts to `data/forecasts/xgboost/setting_a.csv` and `setting_b.csv`. The results show each setting and the evaluated test store-weeks, with store-level plots for MAE, WAPE, RMSE and bias; RMSE shows the distribution across stores. They are preliminary until common evaluation observations are defined across methods. Setting B is conditional on knowing target-week price and promotion summaries in advance; their availability is not verified. Validation fits 100 candidates per setting once each, so the run may take time. Existing forecasts must be regenerated after changing the model fitting schedule. On macOS, XGBoost also needs the OpenMP runtime; with Homebrew, install it using `brew install libomp`.

Forecasts are stored under `data/forecasts/`, with one folder per method. Naive writes one `sales_only.csv` because it does not use calendar, price or promotion inputs. For methods that support both information settings, use `setting_a.csv` for sales history and calendar and `setting_b.csv` for the corresponding setup with prices and promotions. Save validation and test rows with a period label for later comparison. Generated forecasts are ignored by Git.

## Forecast accuracy metrics

Use the shared functions to calculate MAE, WAPE (%), RMSE and bias separately. In a notebook started from the repository root or `notebooks/`, import and use it as follows:

```python
from pathlib import Path
import sys

root = Path.cwd().resolve()
if not (root / "scripts" / "metrics.py").is_file():
    root = root.parent
if not (root / "scripts" / "metrics.py").is_file():
    raise FileNotFoundError("Open the notebook from the project root or notebooks/ folder")
sys.path.insert(0, str(root))

from scripts.metrics import mae, wape, rmse, bias

# Replace these columns with aligned observations and forecasts
actual = results["actual"]
prediction = results["prediction"]
metrics = {
    "n": len(actual),
    "mae": mae(actual, prediction),
    "wape": wape(actual, prediction),
    "rmse": rmse(actual, prediction),
    "bias": bias(actual, prediction),
}
```

The inputs must be non-empty, one-dimensional and in matching observation order. The function rejects missing or infinite values and negative actual sales; it does not select or align store-weeks. Select the same eligible observations for each comparison before calling it. WAPE is `NaN` when total actual sales are zero. Bias is forecast minus actual. Call the function separately for each group when reporting results by store or promotion status.

## Data

- `data/original/`: original Excel workbook
- `data/raw/`: workbook sheets exported as CSV
- `data/processed/`: data prepared for analysis

If the original workbook is available at `data/original/dunnhumby.xlsx`, regenerate the CSV files with:

```powershell
.\.venv\Scripts\python.exe scripts/convert_excel_to_csv.py
```

The `.venv` environment is local and should not be committed.
