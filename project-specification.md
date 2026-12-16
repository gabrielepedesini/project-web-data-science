# Project specification: Weekly retail sales forecasting

## Research question and scope

**Which forecasting method most accurately predicts weekly category sales in each of multiple stores, and does knowing future prices and promotions improve forecast accuracy?**

This is a predictive study, not a causal estimate of promotion effects, profit optimization or customer retention. The original plan was to choose one category after exploration. During the work, the user requested a report for all four categories: BAG SNACKS, COLD CEREAL, FROZEN PIZZA and ORAL HYGIENE PRODUCTS. Each eligible category-store pair remains a separate weekly sales series; XGBoost is global across stores within each category.

The deliverables are a reproducible repository, a technical report, an AI-use and error-analysis document, and a presentation. Submission instructions specify a 6–8 page technical report, although the limit was removed during drafting; check the delivered report against the submission requirements. The internal deadline is **10 December 2026** and the presentation is **17 December 2026 at 08:30**.

## Data and preparation

The planned source is dunnhumby's [Breakfast at the Frat: A Time Series Analysis](https://www.dunnhumby.com/source-files/). The provider describes it as real-world-inspired; it must not be presented as verified unmodified real-world transactions. Source rows are at `UPC / STORE_NUM / WEEK_END_DATE`; weekly sales are aggregated to `CATEGORY / STORE_NUM / WEEK_END_DATE` by summing recorded units.

The local data span 156 consecutive weeks, from 14 January 2009 to 4 January 2012. The current retrospective complete-calendar rule retains 76 stores for each of Bag Snacks, Cold Cereal and Frozen Pizza and 75 for Oral Hygiene Products. A complete weekly calendar does not establish complete product availability or demand. Missing product rows must be investigated rather than assumed to be zero sales, and retrospective coverage flags must not become forecast inputs.

Notebook 02 prepares four category datasets and `store_coverage.csv` in `data/processed/`; notebook 03 adds the forecasting features to the category files. History features include sales lags of one, two and four weeks and a four-week mean based on earlier sales. Calendar features are month and ISO week of year. Price and promotion summaries use recorded products with equal product weights, not weights based on the sales of the week being forecast. Price-reduction features compare recorded price with recorded base price; their interpretation depends on product coverage and the unverified meaning of base price. One recorded zero price in Bag Snacks is retained in the source but treated as missing when building commercial summaries.

## Forecasting methods and inputs

The implemented comparison uses:

| Method | Configuration |
| --- | --- |
| Naive | Most recent observed weekly sales for each category-store series; no commercial-input variant |
| SARIMAX | One model per category-store series; eight non-seasonal orders compared per category and setting |
| XGBoost | One global model across eligible stores per category and setting, with store identifiers and lag features |
| Timestral | Pretrained model used zero-shot for each category-store series, with a selected history length |

For supported methods, **setting A** uses sales history and calendar; **setting B** adds forecast-week price and promotion summaries. Method-specific input handling differs. Advance availability of the commercial summaries has not been established. Setting B is therefore a conditional comparison that assumes the information is known at the forecast origin, not a verified operational forecast or a causal estimate.

The configured Timestral model is `mistralai/Timestral-209M`, revision `9874d252ab0aae16f7f7c999f98f98d6ad7d8365`, with the predictive median used as the point forecast. The implementation uses deterministic PyTorch settings but temporarily disables the deterministic check in the CUDA scaler, so exact GPU reproducibility is not guaranteed. Available model documentation does not establish whether the source dataset was excluded from training; contamination is possible but unconfirmed.

## Chronological protocol

The main horizon is one week. The 156 weeks are ordered chronologically: the first 130 support selection and final fitting and the final 26, weeks 131-156, are the test period. Shared period labels mark weeks 1-104 as training, 105-130 as the validation reference and 131-156 as test; these labels do not by themselves define the full validation procedure.

SARIMAX, XGBoost and Timestral use three expanding validation folds:

| Fold | History available through | Validation weeks |
| --- | ---: | --- |
| 1 | Week 52 | 53-78 |
| 2 | Week 78 | 79-104 |
| 3 | Week 104 | 105-130 |

Forecasts roll forward one week at a time. At each origin, sales are available only through the preceding week; an observed validation or test sale can be used for later forecasts. For a possible four-week extension, actual sales inside the forecast horizon must not be used.

SARIMAX uses one model per store with annual Fourier calendar terms. It selects among the eight orders with p, d and q in `{0, 1}` separately by category and setting using pooled validation MAE, requiring complete eligible predictions and converged validation fits. Parameters remain fixed within each evaluation block while the state updates with observed sales. XGBoost selects depth, learning rate and boosting rounds separately for each category and setting; its model remains fixed within a block while history features update. Timestral selects a history of 26, 52 or all available weeks per category, shared by settings A and B, using validation results; it is not retrained on this dataset. Naive has no selection procedure.

The test period was inspected during development and model choices were subsequently revised. Validation was used for selection. The resulting comparison is exploratory and is not an independent final estimate of generalization.

## Evaluation and current saved results

MAE is the primary metric; WAPE, RMSE and signed bias provide complementary views. Bias is forecast minus actual sales. WAPE is undefined when total actual sales are zero. Pooled scores are calculated across individual observations; notebook 10 also reports the arithmetic mean of category WAPEs, giving each category equal weight. Store-level plots give one MAE per store. A lower aggregate absolute bias does not necessarily mean lower MAE, because positive and negative errors can cancel.

Notebooks 09 and 10 align the available forecasts on category, store, forecast week, forecast origin and period and keep observations evaluable for all seven variants. The current saved files yield:

| Category | Candidate store-weeks | Common store-weeks | Excluded | Stores |
| --- | ---: | ---: | ---: | ---: |
| BAG SNACKS | 1,976 | 1,975 | 1 | 76 |
| COLD CEREAL | 1,976 | 1,975 | 1 | 76 |
| FROZEN PIZZA | 1,976 | 1,964 | 12 | 76 |
| ORAL HYGIENE PRODUCTS | 1,950 | 1,947 | 3 | 75 |
| Total | 7,878 | 7,861 | 17 | 303 category-store series |

On these saved exploratory forecasts, Timestral B has the lowest pooled MAE, 33.21 units, compared with 40.93 for Naive; pooled WAPE is 17.02% and 20.98%, respectively. XGBoost B has pooled WAPE of 17.55%. The lowest observed category MAE is XGBoost B for Bag Snacks (20.85) and Oral Hygiene Products (8.56), Timestral B for Cold Cereal (79.49), and SARIMAX B for Frozen Pizza (20.95). Adding commercial inputs reduces MAE in 9 of 12 method-category comparisons and increases it in three. The scores are based on the files currently present, not proof of their execution history or of statistical significance.

The present report does not include a promotional versus non-promotional subgroup analysis. That analysis remains a research requirement where sample sizes allow: define the classification, report subgroup sizes and MAE/WAPE, and explain zero-denominator WAPE. Any price-reduction classification is a descriptive proxy affected by recorded-product coverage and the meaning of base price.

## Exploratory analysis

Notebook 01 examines associations between weekly sales and commercial indicators using all 156 weeks, including the test period. For each category and indicator, it retains complete store-week pairs, subtracts each store's mean from both variables and calculates Pearson's correlation on the pooled deviations. The website presents the same analysis with pair counts.

The correlations for flyer feature, display and share of products below base price are, respectively: Bag Snacks 0.276, 0.231 and 0.188; Cold Cereal 0.440, 0.383 and 0.349; Frozen Pizza 0.495, 0.491 and 0.510; Oral Hygiene Products 0.285, 0.179 and 0.288. Notebook 01 contains the remaining indicators and counts. These are descriptive associations, not causal effects. The analysis does not control for seasonality, holidays, product mix, coverage or simultaneous promotions, and provides no uncertainty estimates. It does not replace the planned promotional subgroup analysis.

## Runtime measurements

The timing notebooks in `colab/` record validation and test procedures separately for settings A and B. On 10 December 2026, the SARIMAX, XGBoost and Timestral procedures ran locally on Windows. The recorded elapsed seconds are:

| Method | Device | Validation A | Validation B | Test A | Test B |
| --- | --- | ---: | ---: | ---: | ---: |
| SARIMAX | CPU | 297.50 | 1102.90 | 18.21 | 46.02 |
| XGBoost | CPU | 186.37 | 207.19 | 2.08 | 3.84 |
| Timestral | CUDA | 822.45 | 1105.92 | 97.33 | 161.53 |

These are single measurements with different workloads and devices, not evidence of forecast provenance. Data loading is excluded; Timestral model loading took a separate 2.34 seconds. The Timestral timing procedure selects history separately for each setting, unlike the shared selection in the saved forecast experiment. Naive uses an earlier aggregate timing record. Full precision and environment details are in `colab/results/`.

## Repository and deliverables

- `notebooks/01`?`04` cover exploration, preparation, features and the shared setup; `05`?`08` implement forecasting; `09` compares saved forecasts; `10` presents the report.
- `scripts/` contains shared data setup, metrics and figure code. The figure script can regenerate the report's WAPE comparison, commercial-input matrix and accuracy-runtime plot, as well as accessibility previews.
- `colab/` contains timing notebooks, inputs and recorded measurements.
- `latex/` contains the report and AI-use document sources. The report is a snapshot of notebook 10 and is not automatically synchronized with it.
- The report source describes the dataset as a representation of sales and promotions. The report PDFs were updated directly to match the two revised passages because a LaTeX compiler was unavailable; rebuild them from the source when a compiler is available.
- Figure 5 uses the blue and orange from the store-error and bias figures. Its regenerated image was inserted into both report PDFs.
- `presentation/` contains the HTML presentation, PDF export and speaking notes. Two backup slides show pooled forecast bias and the distribution of store-level MAE, using the same common test observations as the report; their chart generator reads the saved forecasts.
- `deliverables/` contains the team 18 report, AI-use and error-analysis document, and presentation PDFs. Their presence does not establish submission or final readiness.
- `website/` contains the [interactive companion](https://wds-project.pages.dev/), deployed to Cloudflare Pages on 15 December 2026. Its static build uses a pre-generated data snapshot and links to the deliverable PDFs on GitHub. All-category totals give more weight to higher-volume categories, and forecast errors can cancel.

See [README.md](README.md) for setup and execution. Submission instructions specify a 6?8 page technical report; check the current PDF, its cover and the deliverable links before submission. The internal deadline was 10 December 2026; the presentation is scheduled for 17 December 2026 at 08:30.

## Remaining work and limitations

1. Verify licensing, price and base-price definitions, product coverage, and whether forecast-week commercial inputs are known at each origin.
2. Verify or reproduce the saved Timestral run and configuration before treating its ranking as definitive. Model pretraining contamination is possible but unconfirmed.
3. Where sample sizes allow, complete the promotional versus non-promotional error analysis, define the classification and report subgroup sizes and MAE/WAPE. Investigate the positive SARIMAX Cold Cereal bias without presenting test-driven changes as independent evaluation.
4. Review the report, AI-use document and presentation PDFs for submission, including the report page limit and consistency with their sources; rehearse the presentation.
5. For stronger future evidence, freeze the protocol and evaluate on an untouched future period or an external dataset. Consider a four-week horizon only if leakage can be prevented.
