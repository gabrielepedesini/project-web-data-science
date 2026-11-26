# Project Specification: Weekly Retail Sales Forecasting

This document defines the current research question and experimental plan. It describes proposed work, not completed experiments or established results.

## Research question

**Which forecasting method most accurately predicts weekly category sales in each of multiple stores, and does knowing future prices and promotions improve forecast accuracy?**

The study measures predictive accuracy, not the causal effect of promotions on sales. Model rankings and the value of future price and promotion information are empirical questions.

## Data and scope

The planned data source is dunnhumby's *Breakfast at the Frat: A Time Series Analysis* ([source files](https://www.dunnhumby.com/source-files/)). The provider describes the data as real-world-inspired; it should not be presented as verified, unmodified real-world transactions. Dataset coverage, fields and licensing must be verified locally before use or redistribution.

The selected product category is **COLD CEREAL**. Retain a separate weekly category sales series for each eligible store. The forecasting unit is `CATEGORY / STORE_NUM / WEEK_END_DATE`. The target is the sum of product-level `UNITS` for that category, store and week. Source rows remain at `UPC / STORE_NUM / WEEK_END_DATE`.

Document category and store selection, data provenance and how category totals are constructed. Missing product rows must not automatically be treated as zero sales. Investigate changing product coverage and assortment; observed sums may be incomplete.

## Forecasting methods

| Method | Training approach | Role in the comparison |
| --- | --- | --- |
| Naïve | No training; forecast the most recent observed sales for each category-store series | Simple benchmark |
| SARIMAX | Fit a separate model for each category-store series using its sales history, with or without price and promotion variables | Separate statistical benchmark for each series |
| XGBoost | Fit one global model across eligible stores in the selected category using category-store sales history, store identifiers and calendar features, with or without price and promotion variables | Machine-learning benchmark |
| Timestral | Use the pretrained model zero-shot with each category-store sales history, with or without future price and promotion covariates | Time-series foundation-model comparison |

Use a separate SARIMAX model for each category-store series. Select its settings using training and validation data, and keep the test period for final evaluation.

The [official Timestral implementation](https://github.com/mistralai/timestral/) supports past-only and known-future covariates. Record model versions, configurations and any constraints; do not assume all methods support the same inputs.

When evaluating Timestral, check the available documentation for its training data and whether it can establish that the study dataset was excluded. If this cannot be established, note the possibility of training-data contamination when interpreting its results: the model may have encountered the dataset before, which could affect the fairness of the comparison. Report this uncertainty in the technical report and presentation. Do not claim that contamination occurred without evidence.

## Model notebook structure

Use the prepared method-specific splits from notebook 04. Follow this structure for each model notebook, adapting the steps to the method:

1. **Objective and configuration** - Introduce the method, libraries and main settings
2. **Load data** - Load the prepared training, validation and test splits for the method
3. **Prepare inputs** - Arrange the data in the format required by the model
4. **Define the method** - Set up the model and describe how it uses sales history and the applicable information settings
5. **Validation** - Generate rolling one-week forecasts, calculate the shared metrics and select any model settings
6. **Test** - Freeze the choices made on validation, then generate rolling one-week forecasts. Document when the model is updated or refitted
7. **Results** - Calculate MAE, WAPE, RMSE and bias using `scripts/metrics.py`. Save the forecasts for the final comparison

Naive uses the latest observed sales and has no training step. SARIMAX fits a separate model for each store. XGBoost fits one global model across stores. Timestral is used zero-shot for each store, without training on this dataset. Document any method-specific input limitations and deviations from the comparison protocol.

### Presentation and results conventions

- Write a short explanation before each main step saying what it does and why. Explain how prior observations are used at each forecast origin, including across split boundaries, and state any method-specific assumptions or missing-input handling.
- Explain the different roles of validation and test. Use validation to choose settings where applicable and as a reference during development. Naive has no settings to select, but its validation results provide a benchmark. Freeze model choices before evaluating test forecasts.
- Keep the results section focused on the test period. Organize it into separate subsections for MAE, WAPE, RMSE and bias. Explain what each measure means, including its units or percentage, and use MAE as the primary comparison measure.
- Show each overall measure prominently using its short name, its unit and the number of evaluated store-weeks. Calculate the overall value from individual store-weeks, not by averaging store-level measures. State when a value is undefined, including WAPE when total actual sales are zero.
- Use clear, legible plots to show how errors vary across stores. Choose the plot for the question and metric rather than repeating the same chart for every measure. Label axes, units and any aggregate reference; explain how to read the plot. Avoid printing long store-level tables beneath every plot. Retain subgroup calculations needed for the evaluation and report group sizes.
- Keep results preliminary until the common evaluation observations are defined. Compare methods and information settings only on those same observations. Define promotional-week classification before reporting promotional subgroups.
- End with a separate forecast-saving section. Explain the output location, the information setting and the included periods. Retain the identifiers, forecast origin, actual and predicted values, period and any exclusion information needed to align forecasts later. Follow the file convention below.

## Experimental comparison

Evaluate all methods on the same eligible category-store series, forecast origins and test weeks. For each method that supports future covariates, compare:

1. **Sales history and calendar:** a baseline without future price or promotion information
2. **Sales history, calendar, prices and promotions:** the same forecasting setup with future price and promotion information added

Keep the evaluation protocol and other relevant inputs consistent within each comparison. The naïve benchmark uses the most recent observed sales and does not have a covariate-enabled variant. Clearly document any model-specific limitations or deviations, including calendar support.

For each store and week, the preparation notebook calculates the mean percentage reduction relative to the same-week `BASE_PRICE` among recorded products whose `PRICE` is lower, alongside the percentage of recorded products whose price is below the reference and the count with both prices available. The percentage uses all recorded products as its denominator and is missing when any recorded product lacks either price. Each product has equal weight. If all recorded products have comparable prices and none has a lower price, both percentages are zero. If no product can be compared, both are missing; if only some can be compared, the average describes only those products and the percentage of reduced-price products is missing. These summaries depend on recorded product coverage. The meaning of `BASE_PRICE` and advance availability of both prices remain to be verified; the summaries are not yet established as operational forecast inputs.

Prices and promotions are recorded at product level. Define and justify category-level summaries and their product coverage before modelling. Do not use weights based on future sales.

Future prices and promotions may be used as known inputs only if they are available at the forecast origin. If the dataset contains only subsequently observed values, describe the corresponding experiment as **conditional on knowing those values in advance**, not as an operational forecast with verified advance information. Avoid using future sales or other unavailable information when constructing features or fitting models.

## Forecast output files

Save generated forecasts under `data/forecasts/<method>/`. Naive has one `sales_only.csv` because it uses only the most recent observed sales and has no covariate-enabled variant. For methods that support both information settings, use `setting_a.csv` for sales history and calendar and `setting_b.csv` for that setup with future prices and promotions. Retain validation and test rows with a period label for later comparison. These paths define the output convention; SARIMAX and Timestral notebooks have not yet been implemented.

## Evaluation

Use chronological training, validation and test periods, followed by rolling forecasts. Select models and settings using training and validation data; reserve the test period for evaluation. Record split boundaries, forecast origins, input availability and any refitting or updating procedure.

The primary task is **one-week-ahead forecasting**. A four-week forecast horizon is an extension if feasible; document how multi-step forecasts and future inputs are produced.

Assess forecasts using **MAE**, **WAPE** and **RMSE**, with **MAE as the primary comparison measure**. Also report mean signed error (bias), defined as forecast minus observed sales, to assess overprediction or underprediction. Calculate these measures over individual store-weeks overall and, where sample sizes allow, by store and by promotional versus non-promotional weeks. Report group sizes and define promotional-week classification before test evaluation. WAPE is undefined when total observed sales in a group are zero. Compare methods and, where applicable, the two information settings on the same evaluation observations. MAE and WAPE rank methods identically on the same observations; RMSE gives more weight to large errors.

## Development pipeline

The project will follow these stages, revisiting earlier stages when evidence requires it:

1. **Data exploration** - Explore the structure, contents and characteristics of the dataset
2. **Category and store selection** - Select COLD CEREAL and apply the documented store eligibility rule
3. **Data cleaning and preparation** - Clean the data and construct weekly store-level series
4. **Feature engineering** - Prepare historical, calendar, price and promotion features
5. **Experimental setup** - Define chronological splits, forecast origins and comparisons
6. **Baseline models** - Implement naive, SARIMAX, and XGBoost
7. **Foundation model** - Integrate Timestral and verify supported covariates
8. **Evaluation and error analysis** - Compare forecasts and analyze errors
9. **Reporting and presentation** - Prepare the report, AI-use and error-analysis document, and presentation

## Current status

The XGBoost notebook implements a global one-week rolling forecast for each of the two information settings. It selects among 100 combinations of depths 2, 3, 4 and 5, learning rates 0.015, 0.03, 0.04, 0.05 and 0.08, and 100, 125, 250, 500 or 800 rounds by validation MAE separately for each information setting. Both settings use the same complete-case rows. Each candidate is fitted once on training for validation; the selected configuration is fitted from scratch once on training plus validation, with a fixed number of rounds and no early stopping, and remains fixed during test. Sales history inputs are updated at each one-week forecast origin. One validation run used this fixed-fitting protocol; the test and forecast files have not been regenerated for it. Previous results and forecast files used weekly refitting and must not be treated as results from the new protocol. Evaluation retains all rows with exclusion reasons; results remain preliminary until common observations across methods are defined. Setting B assumes that target-week price and promotion summaries are known in advance. Promotional subgroup classification remains to be defined. An earlier expanded-grid validation run with a shared choice selected depth 3, learning rate 0.05 and 100 rounds, with MAE 73.62 units for setting A and 86.91 for setting B across 1,975 store-weeks. An earlier 12-configuration separately tuned validation run selected the same configuration for both settings: depth 3, learning rate 0.05 and 100 rounds. Their validation MAEs remained 73.62 and 86.91 units respectively, across 1,975 store-weeks. A subsequent exploratory validation analysis added each price or promotion feature individually to setting A, using the selected depth 3, learning rate 0.05 and 100 rounds and the same complete observations. Adding feature_percentage alone produced MAE 88.16 and bias +30.51 units; the other individual additions produced MAEs between 74.12 and 78.30 units, versus 73.62 for setting A. This is an exploratory association, not a causal attribution, and may reflect changes over time or interactions. An exploratory validation run with the same selected configuration and all setting B inputs except feature_percentage gave MAE 80.61 and bias +21.85 units on the same 1,975 store-weeks. For the 306 validation store-weeks with feature_percentage above 20%, setting B had MAE 155.42 and bias +120.75 units, compared with MAE 113.98 for A. These subgroup findings are descriptive and do not prove the reason for the errors. The current 100-combination search has not yet been run. An earlier 150-combination validation run with models fitted only on training selected depth 4, eta 0.05, 100 rounds for A (MAE 72.70) and depth 3, eta 0.03, 100 rounds for B (MAE 90.00), each on 1,975 store-weeks. The search was expanded after earlier test results were observed, so subsequent test results are exploratory. An earlier 48-combination validation run selected depth 4, eta 0.05 and 100 rounds for setting A (MAE 72.33), and depth 3, eta 0.03 and 100 rounds for setting B (MAE 84.64), on 1,975 store-weeks. These development results are exploratory. An earlier 42-configuration validation run, including regularization parameters that are no longer varied, selected depth 3, eta 0.05, 150 rounds, min_child_weight 5, gamma 5 and reg_lambda 5 for setting A (MAE 72.15), and depth 3, eta 0.03, 100 rounds, min_child_weight 1, gamma 0 and reg_lambda 1 for setting B (MAE 84.64). Both metrics use 1,975 validation store-weeks and are exploratory because the validation period was repeatedly used during development. The separately tuned test has not been run; existing forecast files from the earlier grid need regeneration. The earlier test results were already observed before the grid was expanded, so the test period is no longer fully unseen during development. An earlier run with a two-depth grid executed the notebook code with Python 3.12.16, XGBoost 3.4.1, seed 42 and one thread. It selected depth 3, learning rate 0.05 and 150 rounds. On 1,975 paired test store-weeks, setting A had MAE 89.67 and setting B 84.47 units. Those results belong to the earlier grid and should not be treated as results of the expanded search. They are preliminary, not a comparison across methods; one test row per setting lacked required inputs. On macOS the run used an existing OpenMP library from another local environment; install the OpenMP runtime for reproducibility. The code was executed without notebook output capture, so rerun the notebook to display its tables and plots.

The Naive notebook implements one-week rolling forecasts using the most recent sales observed by each origin. It saves validation and test forecast rows, including exclusion reasons and the age of the last observation, for later alignment. Its results section presents overall MAE, WAPE, RMSE and bias, diagnostic plots of store-level results using the test period only. One run on the prepared splits produced 1,976 evaluable rows in each period, with no stale histories. Its overall and store-level metrics are preliminary because common evaluation observations and promotional-week classification have not yet been defined.

The shared `scripts/metrics.py` module provides separate functions for MAE, WAPE, RMSE and bias for aligned observations. Report the observation count alongside these measures. It rejects missing and infinite values instead of dropping observations, and returns an undefined WAPE when total actual sales are zero. It does not select or align the common evaluation observations; that rule remains to be defined.

The project has initial data preparation and feature engineering notebooks. An initial exploration notebook and a workbook-to-CSV conversion script are available. A cereal preparation notebook checks each data issue in a separate step, removes exact duplicate cereal rows if present, and retains product rows with missing prices so that their sales are not lost. It builds observed weekly totals with missing store-weeks left missing and reports product and store coverage. It saves product-level and weekly intermediate datasets and displays coverage summaries and source hashes; these data are not yet model-ready. Weekly data include the percentage of recorded products with each promotion flag active. Product coverage and the availability of future features still need investigation. COLD CEREAL has been selected after the initial exploration: it has 15 recorded products, 77 stores, 156 observed weeks overall and 169,689 product sales rows. Its median observed category-store weekly total is 417 units, the highest of the four categories. These counts do not establish complete product coverage. The preparation notebook selects stores with cereal rows in every week of the observed sales calendar for the initial experiment. The product-level and weekly prepared datasets exclude stores with partial histories; the notebook displays the eligibility decision for every store. This conservative rule does not establish complete product coverage. It flags observed weeks below each store?s maximum recorded product count for retrospective inspection; this flag is not a forecast input. Product completeness and future feature availability remain unverified, and forecasting experiments remain to be performed. Missing sales remain missing; model-specific handling of missing inputs must be determined after chronological splits using training data only. If complete inputs are required, use the same eligible evaluation observations across methods and information settings and report exclusions. Coverage summaries describe the full period and must not be used as forecast-time features or as evidence that absent rows mean zero sales.

The feature engineering notebook creates one-, two- and four-week sales lags, a four-week mean based on prior sales, and month and ISO week-of-year features. It keeps the prepared price and promotion summaries and defines candidate inputs for the two information settings. The notebook checks that each store has a continuous weekly calendar. The preparation notebook retains all eligible store-weeks, including rows with missing price summaries, to preserve continuous sales histories. The feature notebook calculates lags on this weekly series and retains rows with insufficient history or missing prices. When preparing XGBoost, exclude observations without the required inputs. Compare methods on the same forecast weeks after exclusions. The output is an intermediate dataset; model-specific inputs, splits, missing input handling and evaluation remain to be defined.


The experimental setup notebook defines the shared 156-week calendar and the one-week rolling protocol. Training uses weeks 1-104, validation weeks 105-130, and test weeks 131-156. The forecast origin is the end of the preceding week. The notebook displays split boundaries and saves training, validation and test datasets for each method under `data/processed/splits/`. These retain all weeks and missing values, with method-specific candidate columns. The common evaluation observations must be selected before comparing the methods. Earlier splits and earlier observed sales within the current split provide history for rolling forecasts; target-week and later sales are not forecast inputs. Timestral inputs still need conversion to arrays at inference. It keeps all weeks as sales history. A previous complete-input inspection required an observed target and complete candidate history, calendar, price and promotion inputs; excluding observations based on target-week input availability may affect representativeness. The final common evaluation rule remains to be determined. All methods and information settings must use these same observations, subject to any additional common exclusions documented before evaluation.

On the previously examined prepared file, the split was 14 January 2009-5 January 2011 for training, 12 January-6 July 2011 for validation, and 13 July 2011-4 January 2012 for test. There were 76 eligible stores and 1,975 observations per evaluation period with complete candidate inputs; one row per period lacked at least one price or promotion input. The split files retain those rows; final evaluation exclusions remain to be determined. These are preparation results, not forecast results. Validation selects model settings. Before test evaluation, those choices are frozen. Selected XGBoost configurations are fitted on training plus validation before test; other methods may have different documented fitting schedules. The XGBoost notebook specifies a fixed-model schedule within each evaluation period, shared by its two settings; update schedules for the other fitted methods remain to be specified. Promotion classification, future input availability and model-specific limitations remain to be resolved before evaluation.

## Reproducibility and deliverables

Use focused Python notebooks for exploration, feature preparation and presentation; place other reusable transformations and evaluation code in `src/` when appropriate. Record data provenance, selection decisions, splits, forecast origins, inputs, configurations, software versions, seeds and relevant runtime settings. Use configurable or relative paths. Verify licensing before redistribution; do not redistribute restricted raw data or fabricate results.

The planned deliverables are a reproducible repository, a 6-8 page technical report, an AI-use and error-analysis document, and a presentation. The internal deadline is **10 December 2026**; the presentation is scheduled for **17 December 2026 at 08:30**.
