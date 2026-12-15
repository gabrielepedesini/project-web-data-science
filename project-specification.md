# Project specification: Weekly retail sales forecasting

## Research question and scope

**Which forecasting method most accurately predicts weekly category sales in each of multiple stores, and does knowing future prices and promotions improve forecast accuracy?**

This is a predictive study, not a causal estimate of promotion effects, profit optimization or customer retention. The original plan was to choose one category after exploration. During the work, the user requested a report for all four categories: BAG SNACKS, COLD CEREAL, FROZEN PIZZA and ORAL HYGIENE PRODUCTS. Each eligible category-store pair remains a separate weekly sales series; XGBoost is global across stores within each category.

The deliverables are a reproducible repository, a technical report, an AI-use and error-analysis document, and a presentation. The initial report target was 6-8 pages; the page limit was removed during report drafting. The internal deadline is **10 December 2026** and the presentation is **17 December 2026 at 08:30**.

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

On these saved exploratory forecasts, Timestral B has the lowest pooled MAE, 33.21 units, compared with 40.93 for Naive; pooled WAPE is 17.02% and 20.98%, respectively. The lowest observed category MAE is XGBoost B for Bag Snacks (20.85) and Oral Hygiene Products (8.56), Timestral B for Cold Cereal (79.49), and SARIMAX B for Frozen Pizza (20.95). Adding commercial inputs reduces MAE in 9 of 12 method-category comparisons and increases it in three. The scores are based on the files currently present, not proof of their execution history or of statistical significance.

The present report does not include a promotional versus non-promotional subgroup analysis. That analysis remains a research requirement where sample sizes allow: define the classification, report subgroup sizes and MAE/WAPE, and explain zero-denominator WAPE. Any price-reduction classification is a descriptive proxy affected by recorded-product coverage and the meaning of base price.

## Repository and deliverables

- `website/` provides a local interactive companion, with a separate section for experimental design and methods. Its Data and Forecast views include weekly all-category totals; forecasts use the common evaluable category-store observations, while commercial indicators remain category-specific. Higher-volume categories contribute more to totals and forecast errors can cancel. The Results view ends with conclusions and limitations based on the technical report. It also includes method-specific store-level MAE, WAPE, RMSE and bias distributions on the common evaluable sample, which can differ from the individual notebook samples. Data exploration includes counts of distinct products by category and distinct stores by state from the original lookup tables, plus promotion indicator frequencies and price-to-base comparisons by indicator combination across original sales rows. Category exploration also shows the distribution of recorded store-week sales. The complete Vite site can be built for Vercel or Cloudflare Pages from the pre-generated `website/deploy-assets/` snapshot, without Python or model fitting during deployment. The complete site was deployed to Cloudflare Pages at https://wds-project.pages.dev/ on 15 December 2026 using a direct upload of the static build. The report introduction links to the interactive site; the updated PDF is included in the website snapshot and deployed build.

- `notebooks/01`-`04` cover exploration, preparation, features and the shared setup; `05`-`08` implement the forecasting methods; `09` compares saved forecasts; `10` presents the technical report.
- `scripts/data_setup.py`, `scripts/metrics.py` and `scripts/figures.py` provide shared loading, metrics and model-notebook plots. Notebook 10 defines the shared styling and PNG export for its report figures. `scripts/figures.py` with the `audit` action generates color-vision and grayscale previews and contrast measurements in `accessibility-audit/`.
- `colab/` contains timing notebook copies, dependencies, data and four timing JSON files. Naive retains the previous aggregate record; SARIMAX, XGBoost and Timestral contain the local measurements by setting documented below. These are single procedure durations with different workloads and computational configurations; they do not establish forecast provenance.
- `latex-draft/technical-report.tex`, `polimi-title-page.tex`, `polimi-assets/` and `technical-report_files/` contain the editable LaTeX report and its five PNG figures. The cover is adapted from the Politecnico di Milano classical-format template and names Calugaru Stefan and Pedesini Gabriele; student IDs and advisor fields remain placeholders. The report is a snapshot of notebook 10, not an automatically synchronized export. A compiled nine-page version including the cover was visually inspected; generated PDFs and LaTeX auxiliary files are ignored by Git.
- `presentation/` contains the earlier `update1` and `update2` slides, the oral presentation plan, and a twelve-slide HTML presentation with a PDF export. The presentation summarizes the saved exploratory comparison and assumes forecast-week commercial inputs are known in advance. Rehearsal and final review remain outstanding. `latex/ai-use-and-error-analysis.tex` contains the standalone AI-use and error-analysis document, based on the team journal for 17, 18 and 26 November.

See [README.md](README.md) for setup, execution and report compilation. Do not create, add or run software tests; this instruction does not apply to the forecasting experiment's test period.

## Open work and decisions

1. Verify price and base-price definitions, product coverage, and whether forecast-week commercial inputs are known at each origin.
2. Verify or reproduce the saved Timestral run and configuration before treating its ranking as definitive. Preserve model versions, inputs, seeds and runtime settings.
3. Complete the planned promotional/non-promotional subgroup analysis and error analysis; investigate the positive SARIMAX Cold Cereal bias without presenting test-driven changes as independent evaluation.
4. Review the report and LaTeX snapshot for submission, prepare the AI-use and error-analysis document and finalize the presentation. Keep report text aligned with the actual evidence and limitations.
5. For stronger future evidence, freeze the protocol and evaluate on an untouched future period or an external dataset. Consider the four-week horizon only if leakage can be prevented.


The LaTeX report category comparison figure shows WAPE on the common evaluable sample. `scripts/figures.py` with the `wape` action regenerates it from the saved forecasts; MAE remains the primary metric for the overall comparison and the other MAE analyses.

The report uses a matrix of percentage MAE reductions from setting A to B, calculated from unrounded MAE values on the same common sample. Regenerate it with `scripts/figures.py commercial-matrix`.

The report and presentation use the current setting-specific timing JSON records, alongside the earlier Naive timing. Regenerate the report figure with `scripts/figures.py accuracy-runtime`. The timings use different workloads and devices and do not establish forecast provenance.

The accuracy and runtime figure also shows recorded validation procedure durations in a separate panel. These are different workloads; Naive has no model selection and its validation reference covers weeks 105--130.

The presentation category comparison uses WAPE calculated on the same common evaluable store-weeks as the report; the four category panels share a 0--32% bar scale.

The presentation uses a slide-specific heatmap of percentage MAE reductions matching the report values for the price and promotion comparison.

The presentation uses slide-specific charts with the report timings to compare setting-specific training, validation and test durations with forecast accuracy.

The presentation conclusions summarize the same four findings as the report: overall accuracy, XGBoost B as an alternative, category-specific leaders, and the conditional contribution of commercial inputs.

## Setting-specific timing notebooks

Dedicated Colab notebooks measure SARIMAX, XGBoost and Timestral validation and test procedures separately for settings A and B, using all four categories. Each setting repeats category preparation. Timestral timing selects history per category and setting, unlike the shared selection in the saved forecast experiment; these runs do not replace saved forecasts. Data loading is outside measured phases and Timestral model loading is excluded. The environment field distinguishes local and Colab runs; a rerun overwrites the corresponding model JSON. A notebook or plan is not evidence that a timing run completed; consult the resulting JSON for completed phases, device and measurement environment.

On 10 December 2026, the three local timing procedures completed sequentially on Windows. The recorded elapsed seconds are:

| Method | Device | Validation A | Validation B | Test A | Test B |
| --- | --- | ---: | ---: | ---: | ---: |
| SARIMAX | CPU | 297.50 | 1102.90 | 18.21 | 46.02 |
| XGBoost | CPU | 186.37 | 207.19 | 2.08 | 3.84 |
| Timestral | CUDA | 822.45 | 1105.92 | 97.33 | 161.53 |

Timestral loading took 2.34 seconds separately. These are single local observations with different workloads and devices; they are not Colab measurements and do not establish the provenance of the saved accuracy forecasts. The per-setting Timestral selection differs from the saved forecast protocol. Full precision, timestamps, device and environment are in the three `<method>_timing.json` files.

The LaTeX source and runtime figure were updated for setting-specific timings on 10 December 2026. The report PDF was rebuilt using Tectonic 0.17.0, and the updated runtime section was visually inspected.

The report runtime figure groups validation bars by method with separate setting colours; both time axes use logarithmic scales.

The presentation timing slide and its PDF export were updated with setting-specific charts using the report timings. The speech notes distinguish the local model runs from the earlier Naive timing and explain the Timestral selection difference.

The presentation timing slide uses separate setting colours and value labels, with a shared legend below both charts.

The presentation conclusion compares XGBoost B and Timestral B on both mean category WAPE and recorded setting B test time.

The HTML presentation uses a higher-contrast blue and orange palette for settings A and B, with a neutral Naive benchmark. The commercial-input heatmap uses a blue-to-red diverging scale and retains signed values; chart labels and scatterplot marker shapes also distinguish the settings.

## Exploratory association between sales and commercial indicators

The correlation analysis in notebook 01 uses the processed weekly data and eligible stores over all 156 weeks, including the forecast test period. For each category and indicator, it retains complete store-week pairs, subtracts each store's mean from both the sales and indicator values over those pairs, and calculates Pearson's correlation on the pooled deviations. The resulting coefficient describes a linear association within stores, not an effect size or causal relationship. Stores and observations are not independent, and seasonality, holidays, product mix, changing recorded-product coverage and simultaneous promotions are not controlled. No significance or uncertainty estimates were calculated. Indicator definitions and missing-value handling follow the existing processed data, including its values for weeks without discounted products. They describe recorded products, not a complete inventory. The meaning of base price is unverified.

The observed within-store correlations for flyer feature, display and share of products below base price are, respectively: Bag Snacks 0.276, 0.231 and 0.188; Cold Cereal 0.440, 0.383 and 0.349; Frozen Pizza 0.495, 0.491 and 0.510; Oral Hygiene Products 0.285, 0.179 and 0.288. Notebook 01 displays the full results, including temporary price reduction only and mean reduction indicators and pair counts. These are descriptive associations, not proof that changing a price or promotion changes sales. They also do not replace the planned promotional versus non-promotional forecast error analysis.

Notebook 01 includes a final optional section that recalculates these correlations from the processed inputs and displays a heatmap and observation counts. Run notebooks 02 and 03 first for this section. The section describes the full period and does not change model selection or the forecast evaluation.

The HTML presentation includes a final backup slide with a combined promotion and price correlation heatmap, based on the notebook 01 full-period within-store exploratory analysis. The limitations and correlation slides are supplementary backup slides after the main slides and a thank-you slide.

The website Data Exploration section calculates within-store correlations from the existing category history snapshot and displays all five indicators with the range of complete-pair counts and individual counts on hover. The calculation uses the full period and follows notebook 01; the static site does not require an additional correlation data file.

The submission instructions specify a 6-8 page technical report and team 18 filenames `18_technical_report.pdf`, `18_AI_use_error_analysis.pdf`, and `18_presentation_slides.pdf`. The website links to these files in `Deliverables/` on the repository main branch. Their presence and final submission readiness have not been established by this link change. Website builds now use only the derived data snapshot; PDF links point to GitHub.

The LaTeX technical report displays the full GitHub repository and interactive website URLs as clickable links; the local `latex/technical-report.pdf` was regenerated from that source.
