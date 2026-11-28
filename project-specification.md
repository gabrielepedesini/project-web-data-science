# Project specification: Weekly retail sales forecasting

## Research question

**Which forecasting method most accurately predicts weekly category sales in each of multiple stores, and does knowing future prices and promotions improve forecast accuracy?**

This is a predictive study, not a causal estimate of promotional effects. The planned deliverables are a reproducible repository, a 6-8 page technical report, an AI-use and error-analysis document, and a presentation. The internal deadline is **10 December 2026**; the presentation is on **17 December 2026 at 08:30**.

## Data and preparation

The source is dunnhumby's [Breakfast at the Frat: A Time Series Analysis](https://www.dunnhumby.com/source-files/). The provider describes the data as real-world-inspired; do not present it as verified unmodified transactions. Local coverage, field meanings and licensing still need verification before redistribution.

The selected category is **COLD CEREAL**, based on the initial exploration. The source grain is `UPC / STORE_NUM / WEEK_END_DATE`; the forecasting grain is `CATEGORY / STORE_NUM / WEEK_END_DATE`, with product units summed within each store and week. The initial data contained 15 recorded cereal products, 77 stores, 156 weeks and 169,689 product sales rows; median observed category-store weekly sales were 417 units. These figures do not establish complete product coverage.

The preparation currently selects the 76 stores with cereal rows in every week of the observed sales calendar. This is a retrospective eligibility rule, not evidence of complete product availability. Missing product rows must not automatically be treated as zero sales. Retain missing sales as missing and investigate changing assortment and product coverage. Retrospective coverage flags must not become forecast inputs.

History features include sales lags of one, two and four weeks and a four-week mean based on earlier sales. Calendar features are month and ISO week of year. Price and promotion summaries use equally weighted recorded products, not future sales. For each store-week, the preparation calculates promotion-flag percentages, the share of recorded products with `PRICE` below same-week `BASE_PRICE`, and the mean percentage reduction among those products. The share is missing if any recorded product lacks comparable prices; the mean can describe only the comparable reduced-price products. Both are zero when all prices are comparable and none is reduced; both are missing when no product can be compared. Their interpretation depends on recorded product coverage. The meaning of `BASE_PRICE` remains unverified.

## Forecasting methods and inputs

| Method | Approach | Status |
| --- | --- | --- |
| Naive | Most recent observed sales for each store | Implemented; no covariate variant |
| SARIMAX | Separate fitted model for each store | Planned; settings and update schedule remain to be defined |
| XGBoost | One global model across stores, with store identifiers | Implemented |
| Timestral | Pretrained model used zero-shot for each store | Implemented |

Compare two information settings for methods that support them:

- **A:** sales history and calendar.
- **B:** the same setup plus forecast-week price and promotion summaries.

Advance availability of these summaries is not established. Setting B is therefore **conditional on knowing them in advance**, not a verified operational forecast. The [official Timestral implementation](https://github.com/mistralai/timestral/) supports past-only and known-future covariates. Record method-specific limitations and do not assume all methods use identical inputs.

Timestral uses `mistralai/Timestral-209M` at revision `9874d252ab0aae16f7f7c999f98f98d6ad7d8365`, with its predictive median as the point forecast. Its training-data documentation does not establish that this dataset was excluded. Report possible contamination as an uncertainty, not as a verified occurrence. PyTorch deterministic settings are enabled, but Timestral temporarily disables the deterministic check in its CUDA scaler; exact GPU reproducibility is not guaranteed.

## Experimental protocol

The primary horizon is one week. Four weeks is an extension if feasible; do not use actual sales within a multi-week forecast horizon. All methods must ultimately be compared on the same eligible store series, forecast origins and test weeks.

The 156 weeks are chronologically ordered. The last 26 weeks, 131-156, form the test period. The first 130 weeks support model selection and final fitting. The stored files divide them into weeks 1-104 (`train.csv`) and 105-130 (`validation.csv`); these filenames do not define the entire cross-validation procedure.

For XGBoost and Timestral, compare settings using three expanding validation folds:

| Fold | Earlier weeks available | Validation weeks |
| --- | --- | --- |
| 1 | 1-52 | 53-78 |
| 2 | 1-78 | 79-104 |
| 3 | 1-104 | 105-130 |

Within each block, forecasts roll forward one week at a time. At each origin, use only sales observed by the end of the preceding week. Earlier validation or test sales become available for later forecasts after they are observed. Calendar features for the forecast week are known; price and promotion features require the assumption above. Naive has no settings to select and its notebook retains a single validation reference.

XGBoost selects depth, learning rate and boosting rounds separately for A and B using pooled validation MAE and the absolute-error objective. For each fold, it fits on complete earlier rows and remains fixed within that block. After selection, it fits a new model for each setting on weeks 1-130 and remains fixed during test, while sales-history inputs update each week. Timestral selects one history length shared by A and B from 26 weeks, 52 weeks and all available history, using the mean of their pooled validation MAEs. It is not retrained on this dataset.

The test period has already been inspected during development, and model choices were subsequently revised. **Validation and test results are exploratory**, not independent final estimates. The first fold has only 52 weeks of prior history; assess whether this is sufficient before using it for seasonal SARIMAX selection.

## Evaluation and outputs

Use MAE as the primary measure, with WAPE, RMSE and bias as additional measures. Calculate overall metrics from individual store-weeks, not averages of store-level scores. Bias is forecast minus actual; WAPE is undefined when total actual sales are zero. Report counts and, where sample sizes allow, metrics by store and by promotional versus non-promotional week. Define promotional classification before reporting those subgroups.

XGBoost and Timestral currently use complete candidate inputs for both settings; exclusions based on forecast-week availability can affect representativeness. Define the final common evaluation observations across all methods and report exclusions before making the full comparison. SARIMAX and the promotional subgroup rule remain outstanding.

Save test forecasts under `data/forecasts/<method>/`, including store and week identifiers, forecast origin, actual, prediction, period and exclusion information. Naive uses `sales_only.csv`; methods with both settings use `setting_a.csv` and `setting_b.csv`. Validation forecasts are used for selection but are not exported as comparison files. `scripts/metrics.py` computes the shared metrics and does not align observations.

Model notebooks should explain the objective, inputs, method, validation, test procedure, results and forecast output in that order. Describe missing-input handling and how history is updated at each origin. Keep the results section focused on test, with separate MAE, WAPE, RMSE and bias subsections. Show units and observation counts, explain how to read legible store-level plots, and mark undefined values. Keep comparisons preliminary until observations are aligned.

## Current results and limitations

The integrated multi-window validation has been run on 5,925 complete store-weeks: 1,976, 1,974 and 1,975 in folds 1, 2 and 3. XGBoost selected depth 3, learning rate 0.05 and 125 rounds for A (MAE 115.30 units), and depth 5, learning rate 0.04 and 125 rounds for B (MAE 102.05 units). Timestral selected all available history; its pooled MAE was 99.53 for A and 90.83 for B. These validation scores were used for selection and are not independent estimates of accuracy.

The saved forecasts and notebook outputs give the following exploratory test results on the 1,975 store-weeks common to the methods currently implemented:

| Method | MAE (units) | WAPE (%) | RMSE (units) | Bias (units) |
| --- | ---: | ---: | ---: | ---: |
| Naive | 94.75 | 22.49 | 136.09 | +3.46 |
| XGBoost A | 82.86 | 19.67 | 121.65 | +0.87 |
| XGBoost B | 81.76 | 19.40 | 117.08 | +6.23 |
| Timestral A | 90.84 | 21.56 | 124.31 | +20.58 |
| Timestral B | 79.49 | 18.87 | 111.00 | +12.06 |

These are not the complete planned comparison: SARIMAX and promotion subgroups are missing. Setting B relies on the advance-availability assumption. Earlier development used different validation windows, objectives and model configurations; those results must not be mixed with the current protocol.

## Remaining work

1. Verify source licensing, price definitions, product coverage and whether future commercial inputs are available at each forecast origin.
2. Implement per-store SARIMAX and document its fitting, missing-input handling and update schedule.
3. Define common evaluation observations and promotional-week classification; compare all methods and settings on aligned test store-weeks, reporting subgroup counts and exclusions.
4. Complete error analysis, the technical report, the AI-use document and the presentation. Consider a four-week horizon only if feasible.

Record data provenance, selection decisions, split dates, inputs, configurations, versions, seeds and runtime settings. Keep reusable transformations and evaluation code separate from notebooks where appropriate; do not commit restricted raw data or credentials.
