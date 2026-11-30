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
| SARIMAX | Separate fitted model for each store | Implemented and run; convergence diagnostics recorded |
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

SARIMAX, XGBoost and Timestral use three expanding validation folds:

| Fold | Earlier weeks available | Validation weeks |
| --- | --- | --- |
| 1 | 1-52 | 53-78 |
| 2 | 1-78 | 79-104 |
| 3 | 1-104 | 105-130 |

Within each block, forecasts roll forward one week at a time. At each origin, use only sales observed by the end of the preceding week. Earlier validation or test sales become available for later forecasts after they are observed. Calendar features for the forecast week are known; price and promotion features require the assumption above. Naive has no settings to select and its notebook retains a single validation reference.

SARIMAX fits a separate model per store with annual Fourier calendar terms. It compares all eight non-seasonal orders with p, d and q each in {0, 1}, selecting a shared order separately for A and B by pooled validation MAE. Models with d=0 include a constant; models with d=1 have no constant or drift. An order is eligible for selection only if every validation fit converges and it predicts every candidate evaluation observation; exact ties follow the fixed candidate order. It fits once before each validation block and once before test, keeping parameters fixed while updating the state after each observed week. Missing regressors are imputed using fitting-window store medians (zero if entirely missing) and scaled using that window; missing sales remain missing. Both settings require complete calendar and commercial inputs for SARIMAX evaluation; the final comparison must align valid observations across methods separately. Convergence, warnings and failures are recorded. One-step predictions use a single forward filtering pass, with each forecast made before the corresponding actual is incorporated. Non-converged test fits are flagged and retained.

XGBoost selects depth, learning rate and boosting rounds separately for A and B using pooled validation MAE and the absolute-error objective. For each fold, it fits on complete earlier rows and remains fixed within that block. After selection, it fits a new model for each setting on weeks 1-130 and remains fixed during test, while sales-history inputs update each week. Timestral selects one history length shared by A and B from 26 weeks, 52 weeks and all available history, using the mean of their pooled validation MAEs. It is not retrained on this dataset.

The test period has already been inspected during development, and model choices were subsequently revised. **Validation and test results are exploratory**, not independent final estimates. The first fold has only 52 weeks of prior history, so the SARIMAX search is restricted to simple non-seasonal orders and uses sine and cosine calendar regressors rather than an annual seasonal ARIMA component.

## Evaluation and outputs

Use MAE as the primary measure, with WAPE, RMSE and bias as additional measures. Calculate overall metrics from individual store-weeks, not averages of store-level scores. Bias is forecast minus actual; WAPE is undefined when total actual sales are zero. Report counts and, where sample sizes allow, metrics by store and by promotional versus non-promotional week. Define promotional classification before reporting those subgroups.

XGBoost and Timestral currently use complete candidate inputs for both settings; exclusions based on forecast-week availability can affect representativeness. Define the final common evaluation observations across all methods and report exclusions before making the full comparison. The previously saved SARIMAX, XGBoost and Timestral evaluable test keys matched under the earlier shared input mask; the revised SARIMAX notebook has not yet been rerun, so its existing saved outputs are stale. Naive contained one additional evaluable store-week in that earlier run. The promotional subgroup rule remains outstanding.

Save test forecasts under `data/forecasts/<method>/`, including store and week identifiers, forecast origin, actual, prediction, period and exclusion information. Naive uses `sales_only.csv`; methods with both settings use `setting_a.csv` and `setting_b.csv`. Validation forecasts are used for selection but are not exported as comparison files. `scripts/metrics.py` computes the shared metrics and does not align observations.

Model notebooks should explain the objective, inputs, method, validation, test procedure, results and forecast output in that order. Describe missing-input handling and how history is updated at each origin. Keep the results section focused on test, with separate MAE, WAPE, RMSE and bias subsections. Show units and observation counts, explain how to read legible store-level plots, and mark undefined values. Keep comparisons preliminary until observations are aligned.

## Current results and limitations

The following results come from the earlier eight-order SARIMAX search and evaluation mask. A subsequent exploratory search also considered four orders with p=2 or q=2 and retained the same selected orders and validation MAEs; those four additional candidates have since been removed from the notebook grid. The integrated multi-window validation has been run on 5,925 complete store-weeks: 1,976, 1,974 and 1,975 in folds 1, 2 and 3. XGBoost selected depth 3, learning rate 0.05 and 125 rounds for A (MAE 115.30 units), and depth 5, learning rate 0.04 and 125 rounds for B (MAE 102.05 units). Timestral selected all available history; its pooled MAE was 99.53 for A and 90.83 for B. These validation scores were used for selection and are not independent estimates of accuracy. The SARIMAX search selected (1, 1, 1) for A (MAE 104.25 units) and (0, 1, 1) for B (MAE 95.75 units), each on 5,925 store-weeks. All 228 selected-order validation fits converged for each setting. A produced 29 starting-parameter warnings; B produced none. For B, (1, 1, 1) and (1, 0, 1) were ineligible because 3 and 16 fits did not converge, respectively. The A winner was only 0.74 units better than the next eligible candidate; neither winner was best in every fold. The search used statsmodels 0.15.0 and the L-BFGS optimizer with a maximum of 200 iterations, with OPENBLAS_NUM_THREADS, OMP_NUM_THREADS and MKL_NUM_THREADS set to 1. These validation results were used for selection.

The saved forecasts and notebook outputs give the following exploratory test results on the 1,975 store-weeks common to all implemented methods:

| Method | MAE (units) | WAPE (%) | RMSE (units) | Bias (units) |
| --- | ---: | ---: | ---: | ---: |
| Naive | 94.75 | 22.49 | 136.09 | +3.46 |
| SARIMAX A | 110.83 | 26.30 | 141.27 | +55.95 |
| SARIMAX B | 95.95 | 22.77 | 127.73 | +37.04 |
| XGBoost A | 82.86 | 19.67 | 121.65 | +0.87 |
| XGBoost B | 81.76 | 19.40 | 117.08 | +6.23 |
| Timestral A | 90.84 | 21.56 | 124.31 | +20.58 |
| Timestral B | 79.49 | 18.87 | 111.00 | +12.06 |

Promotion subgroups are still missing from the planned comparison. SARIMAX produced forecasts for all 1,976 test store-weeks, but one is excluded from both settings because a candidate input is missing. All 76 test fits converged for each setting; 12 A fits had starting-parameter warnings and B had none. The positive SARIMAX bias indicates substantial average overprediction on this exploratory test. Setting B relies on the advance-availability assumption. Earlier development used different validation windows, objectives and model configurations; those results must not be mixed with the current protocol.

## Remaining work

1. Verify source licensing, price definitions, product coverage and whether future commercial inputs are available at each forecast origin.
2. Investigate SARIMAX errors and its positive test bias without treating test-driven changes as independent evaluation.
3. Define common evaluation observations and promotional-week classification; compare all methods and settings on aligned test store-weeks, reporting subgroup counts and exclusions.
4. Complete error analysis, the technical report, the AI-use document and the presentation. Consider a four-week horizon only if feasible.

Record data provenance, selection decisions, split dates, inputs, configurations, versions, seeds and runtime settings. Keep reusable transformations and evaluation code separate from notebooks where appropriate; do not commit restricted raw data or credentials.

The SARIMAX test-results section aligns evaluable store-weeks between settings A and B before calculating pooled and store-level metrics. This within-SARIMAX intersection does not replace the final alignment across all methods.

The SARIMAX results section now uses the same types of store-level metric plots as the XGBoost and Timestral notebooks, while retaining its common A/B evaluation rows and model-specific diagnostics. The revised plots have not yet been generated; rerun the notebook to refresh its outputs.

The SARIMAX notebook exports only the two test forecast files. Validation scores and fit diagnostics remain available in the notebook during execution and are not exported as separate files.

The SARIMAX notebook explanations now follow the concise style of the other model notebooks. Its previous fixed numerical interpretation was replaced with a description of the displayed validation results so that it does not present stale values as current.

The SARIMAX validation section is organized into forecast generation, order selection and comparison of selected models, matching the XGBoost notebook structure. The selection and convergence criteria are unchanged.

A descriptive review of the currently saved forecasts aligned 1,975 common test store-weeks across Naive and SARIMAX A and B. Naive MAE and bias were 94.75 and +3.46 units; SARIMAX A had 110.83 and +55.95, and B had 95.96 and +37.05. SARIMAX A had greater mean absolute error than Naive in 59 of 76 stores, B in 38. These are exploratory test observations, not proof of an implementation error or of a particular cause. SARIMAX model parameters remain fixed over the test block; further diagnosis should investigate calendar effects and responsiveness without treating test-driven changes as independently evaluated.

The SARIMAX grid was expanded experimentally with four orders having p=2 or q=2. The displayed validation selection remained (1, 1, 1) for A and (0, 1, 1) for B, with MAEs 104.25 and 95.75 respectively. The four additional orders were then removed from the grid; existing notebook outputs were retained without rerunning.
