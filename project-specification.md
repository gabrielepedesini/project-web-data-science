# Project specification: Weekly retail sales forecasting

## Research question

**Which forecasting method most accurately predicts weekly category sales in each of multiple stores, and does knowing future prices and promotions improve forecast accuracy?**

This is a predictive study, not a causal estimate of promotional effects. The planned deliverables are a reproducible repository, a 6-8 page technical report, an AI-use and error-analysis document, and a presentation. The internal deadline is **10 December 2026**; the presentation is on **17 December 2026 at 08:30**.

## Latest comparison of saved forecasts

Notebook 09 was executed using the forecast files currently present for all four methods and categories. Their presence does not establish how or when the Timestral files were produced; verify the run provenance and configuration before treating them as definitive. This supersedes earlier availability statements below, not the need to verify the Timestral execution. The strict common sample contains 1,975 BAG SNACKS, 1,975 COLD CEREAL, 1,964 FROZEN PIZZA and 1,947 ORAL HYGIENE PRODUCTS store-weeks, or 7,861 pooled. On this exploratory sample the lowest MAE is XGBoost B for BAG SNACKS and ORAL HYGIENE PRODUCTS, Timestral B for COLD CEREAL, and SARIMAX B for FROZEN PIZZA. Pooled MAE is lowest for Timestral B at 33.21 units; differences in category sales scales affect this pooled result. Test data were inspected during development and setting B assumes advance knowledge of commercial inputs.

Notebook 09 presents the pooled MAE ranking before the category panels, labels bars with MAE in units, and charts subgroup errors with counts. The A/B chart reports MAE A minus MAE B in sales units. The comparison reports candidate coverage, store-level metrics and distributions, and promotional subgroups. A week is classified as promotional if at least one recorded product has a price below its base price, non-promotional if all recorded products have comparable prices and none is reduced, and unknown when the comparison is incomplete. This is a descriptive price-reduction proxy, subject to recorded-product coverage and the unverified meaning of base price, not a causal classification.

## Scope extension in progress

The requested study now includes all four categories: COLD CEREAL, BAG SNACKS, FROZEN PIZZA and ORAL HYGIENE PRODUCTS. The intended comparison retains separate category-store series and one global XGBoost model per category. The exploration notebook has been adapted to describe all four categories using the current retrospective coverage rule. The preparation notebook has also been adapted and run for all four categories, writing separate category outputs. Feature engineering and experimental setup have also been adapted and run for all four categories. The Naive notebook has been adapted and run for all four categories. SARIMAX and XGBoost have been adapted and run for all four categories. Timestral has been adapted to all categories; full execution and results must be verified before reporting them. Existing results below concern COLD CEREAL only and are exploratory.

## Data and preparation

The source is dunnhumby's [Breakfast at the Frat: A Time Series Analysis](https://www.dunnhumby.com/source-files/). The provider describes the data as real-world-inspired; do not present it as verified unmodified transactions. Local coverage, field meanings and licensing still need verification before redistribution.

The selected category is **COLD CEREAL**, based on the initial exploration. The source grain is `UPC / STORE_NUM / WEEK_END_DATE`; the forecasting grain is `CATEGORY / STORE_NUM / WEEK_END_DATE`, with product units summed within each store and week. The initial data contained 15 recorded cereal products, 77 stores, 156 weeks and 169,689 product sales rows; median observed category-store weekly sales were 417 units. These figures do not establish complete product coverage.

Notebook 01 now explores retained-store and product coverage, sales distributions and lag relationships, and the price and promotion summaries used by later models. Its full-period descriptive analysis includes the subsequently designated test weeks; it does not establish product availability, causal effects or advance knowledge of commercial inputs.

The preparation currently selects the 76 stores with cereal rows in every week of the observed sales calendar. This is a retrospective eligibility rule, not evidence of complete product availability. Missing product rows must not automatically be treated as zero sales. Retain missing sales as missing and investigate changing assortment and product coverage. Retrospective coverage flags must not become forecast inputs.

History features include sales lags of one, two and four weeks and a four-week mean based on earlier sales. Calendar features are month and ISO week of year. Price and promotion summaries use equally weighted recorded products, not future sales. For each store-week, the preparation calculates promotion-flag percentages, the share of recorded products with `PRICE` below same-week `BASE_PRICE`, and the mean percentage reduction among those products. The share is missing if any recorded product lacks comparable prices; the mean can describe only the comparable reduced-price products. Both are zero when all prices are comparable and none is reduced; both are missing when no product can be compared. Their interpretation depends on recorded product coverage. The meaning of `BASE_PRICE` remains unverified.

### Processed data organization

Processed data consist of one weekly feature CSV per category and one combined store coverage CSV under `data/processed/`. Notebook 02 writes the weekly category files; notebook 03 adds features to those files. Product-level and per-model split CSVs are not exported. Generated processed files are intended for version control at the user's request; verify the data license before redistribution. All models load the relevant category file and assign periods using `scripts/data_setup.py`.

### Four-category SARIMAX adaptation

Notebook 06 now selects the SARIMAX order separately for each category and information setting from the existing eight-order grid, using the existing convergence and complete-prediction rules. Models are still fitted separately per category-store series. It displays validation diagnostics and saves category-specific test forecasts, and calculates category and pooled metrics on the common evaluable observations between settings A and B. The pooled result is withheld if any category has no common A/B observations. Comparison with other methods still requires a common evaluation sample. The four-category execution has finished; outputs and diagnostics are saved under `data/forecasts/sarimax/`.

### Four-category XGBoost adaptation

Notebook 07 now fits one global XGBoost model across eligible stores per category and setting. It selects configurations independently per category and setting using the existing 100-candidate grid and three expanding validation folds, with the same complete-input rule for both settings. It displays validation scores and selections, saves category-specific test forecasts and computes category and pooled metrics on common A/B observations. Comparison across methods requires further alignment. The four-category execution has finished; test forecasts are saved under `data/forecasts/xgboost/`.

### Four-category Timestral adaptation

The full four-category run was interrupted at the user's request; complete Timestral forecasts are not available.

Notebook 08 now applies zero-shot Timestral separately to each category-store series and selects one shared A/B history length per category from 26, 52 and all available weeks using three validation folds. It preserves the previous complete-input scoring rule and requires complete predictions for validation candidates. It displays validation scores and selected histories, saves category-specific test forecasts, and computes category and pooled scores on observations common to settings A and B. Further alignment is needed for comparisons across methods. Full multi-category execution and results are not yet established.

### Processed data simplification

Notebook 02 writes four category-week CSVs and a combined store coverage CSV; notebook 03 adds features to the category files. Notebook 04 documents and validates the calendar without exporting per-model splits. The model notebooks load category files and assign periods with `scripts/data_setup.py`. The regenerated category files matched the preceding feature files on all columns and rows. An XGBoost notebook refactoring had left the final-fit configuration lookup filtered by setting alone; it now filters by both category and setting. The previously saved forecasts were produced before that refactoring.

### Forecast export placement

SARIMAX, XGBoost and Timestral retain validation results and forecasts in memory until the final save section, which writes only the category-level setting A and B test forecast files. Interrupted executions do not persist partial results for the current run. Existing saved forecasts remain from earlier completed runs until overwritten.

### Model notebook presentation

Notebooks 05-08 follow the same order: objective, data, inputs, method, validation, test, results and saved forecasts. Separate MAE, WAPE, RMSE and bias sections show store-level distributions by category using the shared plotting functions in `scripts/forecast_plots.py`. SARIMAX and XGBoost plots were regenerated from saved common A/B forecasts; Timestral plots require its pending forecasts. This presentation change does not revise model selection or the forecasting protocol.

### Final comparison notebook

Notebook 09 closes with a summary of the research questions, the pooled MAE and equal-weight WAPE results, the direction of A/B changes, and limitations of the saved-forecast comparison.

Alongside pooled MAE, notebook 09 provides a complementary ranking by the arithmetic mean of the four category WAPEs. Each category receives equal weight, and the ranking requires defined WAPE for all variants in all four categories on the common evaluation samples.

Notebook 09 includes a dedicated bias comparison across methods and settings on the strict common sample, with a pooled chart and one category comparison panel per method. Pooled bias can hide offsetting overprediction and underprediction across categories.

Notebook 09 reads the four-category forecast files, reports availability and exclusions, and compares methods and settings on observations shared by Naive and all six model-setting variants, with a pooled four-category result only when all four category samples are available. MAE remains primary; the notebook also reports WAPE, RMSE and bias. Pooled scores are computed from individual observations, not averaged category metrics. A/B differences describe predictive setups conditional on advance commercial information, not causal effects. Notebook 09 has been executed with the currently available Naive, SARIMAX and XGBoost outputs; the interrupted Timestral run prevents a complete all-method comparison.

### Four-category Naive benchmark

Notebook 05 has been run for all four categories, with separate category-store histories and one-week rolling forecasts. Test MAE / WAPE on Naive evaluable rows are: BAG SNACKS 25.72 units / 12.98% (1,976 observations), COLD CEREAL 94.75 / 22.48% (1,976), FROZEN PIZZA 31.06 / 27.74% (1,976), and ORAL HYGIENE PRODUCTS 11.67 / 25.21% (1,950). Pooling all 7,878 category-store-weeks gives MAE 40.90 units and WAPE 20.98%. Pooled MAE weights observations equally; pooled WAPE is total absolute error divided by total actual sales. These are Naive's available observations, not the eventual common sample across methods. Cereal test results remain exploratory and differ in sample from the previous 1,975-row common comparison. Category-level forecasts are saved directly as `<category>_forecast.csv` under `data/forecasts/naive/`; combined and store-level metrics are calculated in the notebooks.

### Four-category feature and split update

Notebooks 03 and 04 have been run using the four category-specific prepared datasets. Lag and rolling features are calculated independently for each category-store series. Each series has the same 156 consecutive weekly dates; the shared category files retain CATEGORY and model inputs are selected when loaded. The 104/26/26 period labels and the three expanding validation windows remain unchanged. Identical dates and eligible series do not by themselves establish a common evaluation sample: forecasts must still be aligned after model-specific exclusions. SARIMAX, XGBoost and Timestral now read all four category-specific paths.

### Four-category preparation update

Notebook 02 applies the existing complete-calendar rule separately to each category-store pair. In the current local data, it retained 76 of 77 observed stores for BAG SNACKS, COLD CEREAL and FROZEN PIZZA, and 75 of 77 for ORAL HYGIENE PRODUCTS. This retrospective rule does not establish product completeness. Coverage tables and eligible product and weekly records are saved in category-specific folders.

One BAG SNACKS row has a recorded PRICE of zero. Its meaning is unverified: the original value and the sales are retained, but zero prices are treated as missing when building commercial summaries. Negative or nonnumeric prices still stop preparation. Notebook 01 uses the recorded zero price in its descriptive comparisons, so its price summaries can differ from the prepared model inputs.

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

The 156 weeks are chronologically ordered. The last 26 weeks, 131-156, form the test period. The first 130 weeks support model selection and final fitting. At load time, the shared calendar assigns weeks 1-104 to training and 105-130 to the stored validation reference; these labels do not define the entire cross-validation procedure.

SARIMAX, XGBoost and Timestral use three expanding validation folds:

| Fold | Earlier weeks available | Validation weeks |
| --- | --- | --- |
| 1 | 1-52 | 53-78 |
| 2 | 1-78 | 79-104 |
| 3 | 1-104 | 105-130 |

Within each block, forecasts roll forward one week at a time. At each origin, use only sales observed by the end of the preceding week. Earlier validation or test sales become available for later forecasts after they are observed. Calendar features for the forecast week are known; price and promotion features require the assumption above. Naive has no settings to select and its notebook retains a single validation reference.

SARIMAX fits a separate model per store with annual Fourier calendar terms. It compares all eight non-seasonal orders with p, d and q each in {0, 1}, selecting a shared order separately for each category and setting by pooled validation MAE. Models with d=0 include a constant; models with d=1 have no constant or drift. An order is eligible for selection only if every validation fit converges and it predicts every candidate evaluation observation; exact ties follow the fixed candidate order. It fits once before each validation block and once before test, keeping parameters fixed while updating the state after each observed week. Missing regressors are imputed using fitting-window store medians (zero if entirely missing) and scaled using that window; missing sales remain missing. Both settings require complete calendar and commercial inputs for SARIMAX evaluation; the final comparison must align valid observations across methods separately. Convergence, warnings and failures are recorded in notebook outputs during execution. One-step predictions use a single forward filtering pass, with each forecast made before the corresponding actual is incorporated. Non-converged test fits are flagged and retained.

XGBoost selects depth, learning rate and boosting rounds separately for A and B using pooled validation MAE and the absolute-error objective. For each fold, it fits on complete earlier rows and remains fixed within that block. After selection, it fits a new model for each setting on weeks 1-130 and remains fixed during test, while sales-history inputs update each week. Timestral selects one history length per category, shared by A and B, from 26 weeks, 52 weeks and all available history, using the mean of their pooled validation MAEs. It is not retrained on this dataset.

The test period has already been inspected during development, and model choices were subsequently revised. **Validation and test results are exploratory**, not independent final estimates. The first fold has only 52 weeks of prior history, so the SARIMAX search is restricted to simple non-seasonal orders and uses sine and cosine calendar regressors rather than an annual seasonal ARIMA component.

## Evaluation and outputs

Use MAE as the primary measure, with WAPE, RMSE and bias as additional measures. Calculate overall metrics from individual store-weeks, not averages of store-level scores. Bias is forecast minus actual; WAPE is undefined when total actual sales are zero. Report counts and, where sample sizes allow, metrics by store and by promotional versus non-promotional week. Define promotional classification before reporting those subgroups.

XGBoost and Timestral currently use complete candidate inputs for both settings; exclusions based on forecast-week availability can affect representativeness. Define the final common evaluation observations across all methods and report exclusions before making the full comparison. After the revised SARIMAX notebook was rerun, the seven saved forecast files were aligned on store, forecast week, forecast origin and period: their intersection contains 1,975 evaluable test store-weeks. Naive has 1,976 evaluable store-weeks; each other forecast file has 1,975. The promotional subgroup rule remains outstanding.

Save test forecasts under `data/forecasts/<method>/`, including store and week identifiers, forecast origin, actual, prediction, period and exclusion information. Naive uses `sales_only.csv`; methods with both settings use `setting_a.csv` and `setting_b.csv`. Validation forecasts are used for selection but are not exported as comparison files. `scripts/metrics.py` computes the shared metrics and does not align observations.

Model notebooks should explain the objective, inputs, method, validation, test procedure, results and forecast output in that order. Describe missing-input handling and how history is updated at each origin. Keep the results section focused on test, with separate MAE, WAPE, RMSE and bias subsections. Show units and observation counts, explain how to read legible store-level plots, and mark undefined values. Keep comparisons preliminary until observations are aligned.

## Current results and limitations

The following results include the rerun eight-order SARIMAX search and the common evaluation observations from the saved forecast files. A subsequent exploratory search also considered four orders with p=2 or q=2 and retained the same selected orders and validation MAEs; those four additional candidates have since been removed from the notebook grid. The integrated multi-window validation has been run on 5,925 complete store-weeks: 1,976, 1,974 and 1,975 in folds 1, 2 and 3. XGBoost selected depth 3, learning rate 0.05 and 125 rounds for A (MAE 115.30 units), and depth 5, learning rate 0.04 and 125 rounds for B (MAE 102.05 units). Timestral selected all available history; its pooled MAE was 99.53 for A and 90.83 for B. These validation scores were used for selection and are not independent estimates of accuracy. The SARIMAX search selected (1, 1, 1) for A (MAE 104.25 units) and (0, 1, 1) for B (MAE 95.75 units), each on 5,925 store-weeks. All 228 selected-order validation fits converged for each setting. A produced 29 starting-parameter warnings; B produced none. For B, (1, 1, 1) and (1, 0, 1) were ineligible because 3 and 16 fits did not converge, respectively. The A winner was only 0.74 units better than the next eligible candidate; neither winner was best in every fold. The search used statsmodels 0.15.0 and the L-BFGS optimizer with a maximum of 200 iterations, with OPENBLAS_NUM_THREADS, OMP_NUM_THREADS and MKL_NUM_THREADS set to 1. These validation results were used for selection.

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
3. Document the common evaluation observations and exclusions; define promotional-week classification and report subgroup counts and comparisons.
4. Complete error analysis, the technical report, the AI-use document and the presentation. Consider a four-week horizon only if feasible.

A first working draft of the technical report is available in `technical-report-draft.md`. It proposes a 6–8 page structure and records the currently saved results as exploratory; it is not a completed or final report.

Record data provenance, selection decisions, split dates, inputs, configurations, versions, seeds and runtime settings. Keep reusable transformations and evaluation code separate from notebooks where appropriate; do not commit restricted raw data or credentials.

The SARIMAX test-results section aligns evaluable store-weeks between settings A and B before calculating pooled and store-level metrics. This within-SARIMAX intersection does not replace the final alignment across all methods.

The SARIMAX results section now uses the same types of store-level metric plots as the XGBoost and Timestral notebooks, while retaining its common A/B evaluation rows and model-specific diagnostics. The revised notebook has now been rerun and its outputs refreshed.

The earlier cereal-only SARIMAX notebook exported two test forecast files; the current four-category version displays validation scores and fit diagnostics in the notebook.

The SARIMAX notebook explanations now follow the concise style of the other model notebooks. Its previous fixed numerical interpretation was replaced with a description of the displayed validation results so that it does not present stale values as current.

The SARIMAX validation section is organized into forecast generation, order selection and comparison of selected models, matching the XGBoost notebook structure. The selection and convergence criteria are unchanged.

A descriptive review of the currently saved forecasts aligned 1,975 common test store-weeks across Naive and SARIMAX A and B. Naive MAE and bias were 94.75 and +3.46 units; SARIMAX A had 110.83 and +55.95, and B had 95.96 and +37.05. SARIMAX A had greater mean absolute error than Naive in 59 of 76 stores, B in 38. These are exploratory test observations, not proof of an implementation error or of a particular cause. SARIMAX model parameters remain fixed over the test block; further diagnosis should investigate calendar effects and responsiveness without treating test-driven changes as independently evaluated.

The SARIMAX grid was expanded experimentally with four orders having p=2 or q=2. The displayed validation selection remained (1, 1, 1) for A and (0, 1, 1) for B, with MAEs 104.25 and 95.75 respectively. The four additional orders were then removed from the grid. The notebook has since been rerun with the eight-order grid; the selected orders and rounded validation and test metrics remain unchanged.

### Colab timing package

A standalone `colab_timing/` package contains local copies of the four prepared category datasets, required scripts and four model notebooks instrumented to record elapsed validation and test time. Timestral model loading is outside the measured phases. The notebook copies do not save forecasts; completed phase timings and environment details are written to JSON. Timings cover all categories and settings combined and are not yet measured results. Naive recomputes its history-based forecasts separately for its validation reference and test, while the other methods include their existing selection or final-fitting procedures. Each notebook installs shared dependencies and its own method-specific dependencies. The package has not been executed on Colab; dependency and runtime compatibility remain to be verified. Data licence verification remains necessary before upload or redistribution.
