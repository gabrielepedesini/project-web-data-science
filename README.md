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

Start with [01_data_exploration.ipynb](notebooks/01_data_exploration.ipynb), then run [02_cereal_preparation.ipynb](notebooks/02_cereal_preparation.ipynb) from top to bottom. The preparation notebook requires `transactions.csv` and `products.csv` in `data/raw/` and writes intermediate CSV files to `data/processed/`. `cereal_sales_by_product.csv` contains cleaned cereal product rows; `cereal_sales_by_store_week.csv` contains weekly totals with promotion percentages, the percentage of products below their reference price, and the average reduction among those products. The notebook displays coverage checks and input hashes. Missing prices and missing weekly totals remain missing; prepare missing model inputs after defining the training period. The files are not yet model-ready. The processed directory is ignored by Git.

## Data

- `data/original/`: original Excel workbook
- `data/raw/`: workbook sheets exported as CSV
- `data/processed/`: data prepared for analysis

If the original workbook is available at `data/original/dunnhumby.xlsx`, regenerate the CSV files with:

```powershell
.\.venv\Scripts\python.exe scripts/convert_excel_to_csv.py
```

The `.venv` environment is local and should not be committed.
