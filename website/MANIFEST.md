# Scientific sources and visualization inventory

Paths refer to the repository root. R refers to `latex/technical-report.tex`, P to `presentation/presentation.html`, N01 to `notebooks/01_data_exploration.ipynb`, N02 to `notebooks/02_data_cleaning_and_preparation.ipynb` and N09 to `notebooks/09_model_comparison.ipynb`. The app uses excerpts from R sections 1–6, P slides 1–6 and the evaluation and timing notes in `project-specification.md`. Punctuation, capitalization and TeX formatting are normalized for display.

| View and purpose | Source and original form | Inputs and aggregation | Interaction |
|---|---|---|---|
| Weekly sales history | N01 §9 sales histograms, N02 §10 weekly table | Recorded units summed by category, store and week in processed files | Select store or retained-store total, date window, weekly line or monthly bars |
| Price reductions and promotion flags | N01 §9 weekly lines, N02 §§11–12 | Recorded-product summaries for one store or weekly median of available store values | Switch field and scope, inspect table |
| Seasonality | N01 §9 monthly bars | Median store-week sales by month of week ending across retained stores, with counts | Category and hover |
| Store coverage | N01 §§8–9, N02 §13 tables | Coverage counts for all stores in category, including ineligible series | Category, selected store highlight |
| Expanding validation and final fitting | P slides 3–5 timeline and comparison, R §§3–4 | Week bounds from protocol, no aggregation | Select fold for exact date boundaries, method selector and metric disclosures |
| Actual versus predicted | Saved rows from notebooks 05–08, R §4 protocol, originally tabular | One series and variant, actuals at candidate dates and predictions on common dates | Compare method lines for A, B or both, inspect origins, raw values and exclusions |
| Weekly errors | R §4 signed error formula, N09 §7 aggregate bars | Prediction minus actual on each common week, no averaging | Synchronized signed lines, zero reference and date window |
| Category WAPE and overall scores | R tables 1–2 and Fig. 1, P slides 7–8, N09 §4 | Common rows per category or pooled, separate arithmetic mean of four category WAPEs | Shared-scale bars and sortable scope table |
| Commercial inputs | R Fig. 2 and P slide 9 heatmaps | 100 × (MAE A − MAE B) / MAE A from unrounded category scores | Signed cells and hover |
| Sales correlations | N01 section 10 | Pearson correlations of store-centered sales and each commercial indicator using complete pairs from eligible store histories over the full period | Heatmap, sample-size range and hover |
| Store MAE distribution | R Fig. 3, N09 §6 boxplots | One MAE per store, linear quartiles and 1.5 IQR whiskers | Category, hover and store table |
| Forecast bias | R Fig. 4, N09 §7 bars | Mean signed error over pooled common rows | Signed bar hover |
| Accuracy and execution time | R Fig. 5, P slide 10, validation bars and test scatter | Recorded procedure seconds on log axes, equal-weight WAPE for accuracy | Hover, device and time table |

The five referenced PNGs in `latex/technical-report_files/` are `wape_by_category`, `commercial_input_mae_matrix`, `store_mae_distribution`, `forecast_bias_overall` and `accuracy_runtime`. The website renders from values. The weekly forecast and signed-error views expose the underlying saved rows.

## View definitions

- The interactive overview profile displays saved test-period actuals and Timestral B forecasts for Cold Cereal at store 10019, the explorer default. Predictions use the common sample and the week selector is keyboard-operated. The overview title and question come from the R cover and introduction. Names follow P slide 1. Resource links point to the named team 18 PDFs in `Deliverables/` on the repository main branch.
- Sales totals use available recorded units from the selected store or retained stores only. Counts show contributing stores per week. Monthly totals group the selected weekly observations by year and month of the week ending. Tooltips show contributing weeks and store-weeks. Partial months remain partial and empty groups remain null. These controls are display aggregations, separate from the experiment.
- Commercial fields use the processed feature, display, TPR-only and price reduction summaries. The all-store view takes the weekly median of nonmissing values. Seasonality uses the N01 median by month of week ending across all years, optionally restricted to one store. Coverage uses the counts in the existing store coverage table.
- The timeline uses R §4 and P slide 4 with the verified first week ending 14 January 2009, a seven-day interval, histories through weeks 52, 78 and 104 and final fitting through 130. The reference periods follow `scripts/data_setup.py`.
- Forecast dates and errors share a window. Actuals remain visible on candidate weeks. Predictions and errors use the common flag by default and each variant’s own evaluability flag in individual mode. No scores are recalculated from UI selections.
- The paired bars use upper A and lower B, with one Naive row. The timing scatter uses method colors and diamond A versus circle B markers from `scripts/figures.py`. The two timing axes for seconds are logarithmic.

## Export and alignment

- `data/processed/<slug>.csv` and `store_coverage.csv` feed four category JSON files. The calendar contains week ending, month, ISO week and the reference period from `scripts/data_setup.py`. Each store history follows that calendar and the supplied field order. Only eligible series have processed histories. Coverage records counts for all 308 category-store pairs. No weekly records are reconstructed for excluded stores. Only price-reduction summaries are available in processed files.
- `data/forecasts/naive/<slug>_forecast.csv` and `data/forecasts/{sarimax,xgboost,timestral}/<slug>/setting_{a,b}.csv` supply 28 test files. Each store's forecast rows contain target date, origin, common flag, actual and seven triples of prediction, evaluable flag and exclusion reason in summary variant order. Null preserves missing values. Zero remains numeric. A finite saved prediction may carry a false evaluable flag.
- Candidates use the union of category, store string, week ending, forecast origin and period keys. `scripts/figures.py::common_category_forecasts` intersects unique evaluable test keys with finite actuals and predictions and checks agreement of actuals. `scripts/metrics.py` produces MAE, WAPE, RMSE and bias in that order. Pooled scores use concatenated common rows. Undefined WAPE is null and appears as a dash.
- `summary.json` contains variant labels, category and store scores, counts, commercial comparisons, pooled scores, mean category WAPE and timing records from `colab/results/*_timing.json`. Seconds and UTC timestamps are retained separately for validation and test. Naive uses the earlier single CPU record. The other three local records separate A and B. The JSON files contain device and timestamps but no environment or model-loading field. Local run context comes from the specification. Timestral timing used separate history selection by setting, unlike the shared selection for saved forecasts.
- Store names, cities and states in `summary.json` come from `data/raw/stores.csv`. The export retains distinct identifiers, requires a unique name and location per identifier, and does not export the conflicting segment values. State totals and medians use eligible stores within the selected category and state. The deployable snapshot includes these location fields.

| Category | Candidates | Common | Excluded | Retained stores |
|---|---:|---:|---:|---:|
| Bag Snacks | 1,976 | 1,975 | 1 | 76 |
| Cold Cereal | 1,976 | 1,975 | 1 | 76 |
| Frozen Pizza | 1,976 | 1,964 | 12 | 76 |
| Oral Hygiene Products | 1,950 | 1,947 | 3 | 75 |
| Total | 7,878 | 7,861 | 17 | 303 series |

The 28 files span target week endings 13 July 2011 through 4 January 2012. The exporter matches each target to the processed test calendar and its recorded sales, and requires a seven-day interval from origin. N09 restricts files to test rows before merging on its four keys. The figure helper also includes the constant test-period column in its merge. The processed share of products below base contains 65, 10, 68 and 23 missing store-week values respectively in the category order above. These counts cover the full historical calendar, independently of the test exclusions.

The export agrees with R on sample counts, pooled scores, mean category WAPEs, displayed category leaders and commercial changes at reported precision. The saved files do not establish Timestral run provenance. Advance availability of commercial inputs remains an assumption.

## Source differences

- AGENTS.md describes selecting one category. The updated specification, report and saved outputs cover four.
- The root README and specification reference notebook 10 and a draft report directory. The checkout has numbered notebooks 01–09 and the report under `latex/`.
- Eight PNGs are present. R references five. The other three are `mae_by_category.png`, `commercial_input_mae_difference.png` and `runtime_by_model.png`.
- The timing documentation mentions environment and separate loading metadata absent from the current JSON schema. The site does not assign model-loading time to either measured phase.
- The planned promotional versus non-promotional evaluation is absent from R. No new subgroup experiment was added.
