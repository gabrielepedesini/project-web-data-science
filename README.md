# Retail Promotional Sales Forecasting

Web & Data Science project at Politecnico di Milano. We investigate whether planned prices and promotions improve weekly product sales forecasts across stores, comparing Timestral, if feasible, with simpler baselines.

The dataset is dunnhumby's [Breakfast at the Frat](https://www.dunnhumby.com/source-files/). This is a predictive analysis, not a causal estimate of promotion effects. See [summary.md](summary.md) for the full proposal.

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

Start with [01_data_exploration.ipynb](notebooks/01_data_exploration.ipynb).

## Data

- `data/original/`: original Excel workbook
- `data/raw/`: workbook sheets exported as CSV
- `data/processed/`: data prepared for analysis

If the original workbook is available at `data/original/dunnhumby.xlsx`, regenerate the CSV files with:

```powershell
.\.venv\Scripts\python.exe scripts/convert_excel_to_csv.py
```

Check dunnhumby's terms before redistributing the dataset. The `.venv` environment is local and should not be committed.
