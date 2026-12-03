# Weekly Retail Sales Forecasting Across Stores

**Technical report — working draft**

This draft reflects the project specification and saved exploratory outputs. It is not a final report: the SARIMAX notebook has been rerun and the saved forecasts aligned, while promotional subgroups and the final evaluation remain to be completed, and source licensing and several data definitions still need verification. Page lengths below are targets for the final formatted report, including tables and figures.

## Proposed structure

| Section | Target length |
| --- | ---: |
| Abstract and introduction | 0.75–1 page |
| Data and preparation | 1–1.25 pages |
| Methods and experimental design | 2–2.25 pages |
| Results and evaluation | 1.5–2 pages |
| Discussion and limitations | 1–1.25 pages |
| Conclusion and references | 0.5 page |

## Abstract

Accurate store-level forecasts can support retail planning, but performance may vary across stores and depend on the information available at the time of prediction. This study compares weekly sales forecasts for the COLD CEREAL category across 76 stores using a Naive benchmark, per-store SARIMAX models, a global XGBoost model, and the zero-shot Timestral model. We assess one-week-ahead forecasts using rolling origins and chronological validation and test periods. For methods that support external inputs, we compare sales history and calendar information with an additional setting that includes forecast-week price and promotion summaries. On 1,975 common store-weeks in the currently saved exploratory outputs, Timestral with these additional inputs has the lowest mean absolute error, at 79.49 units. The test period was inspected during development and some model choices were subsequently revised, so the results are exploratory rather than independent estimates. The additional-input setting also assumes that prices and promotions are known in advance. **[Update the abstract after the final aligned evaluation.]**

## 1. Introduction

Retailers need forecasts at a level that is useful for individual stores, while sales patterns and commercial conditions can differ between locations. This project asks: **Which forecasting method most accurately predicts weekly category sales in each of multiple stores, and does knowing future prices and promotions improve forecast accuracy?**

We compare a simple recent-sales benchmark with statistical, machine-learning and pretrained time-series methods. We evaluate forecasts one week ahead for the same category-store series and compare two information settings where supported: sales history and calendar information alone, and the same setting augmented with forecast-week price and promotion summaries. Our goal is predictive accuracy, not a causal estimate of promotion effects. In particular, an improvement under the second setting would describe predictive performance conditional on knowing the commercial inputs, not the effect of changing a promotion.

## 2. Data and preparation

The planned source is dunnhumby's *Breakfast at the Frat: A Time Series Analysis* dataset [1]. The provider describes the data as inspired by real-world data; we do not claim that they are unmodified real-world transactions. The initial exploration selected COLD CEREAL from the available categories. The observed cereal data contain 15 recorded products, 77 stores, 156 weeks and 169,689 product sales rows; the median observed category-store weekly sales were 417 units. These figures do not establish that every product was available or recorded in every week.

Source rows have a product, store and week grain (`UPC`, `STORE_NUM`, `WEEK_END_DATE`). We sum recorded product units to obtain one weekly category-sales series per store. The preparation retains the 76 stores with cereal rows in every week of the observed sales calendar. This is a retrospective eligibility rule: it establishes the presence of category rows, not complete product coverage. Missing product rows are not automatically interpreted as zero sales, and changes in recorded products may reflect changes in coverage or assortment.

Predictors include previous sales, calendar information, and, in the additional-input setting, summaries of recorded product prices and promotions. Commercial summaries use equal weights across recorded products rather than weights based on future sales. They include promotion-flag percentages, the proportion of recorded products priced below the same-week base price, and the mean percentage reduction among reduced-price products. Missing comparable prices affect these summaries, and their meaning depends on product coverage. The definition of `BASE_PRICE` still requires verification.

**[Complete before submission: verify source licensing and field definitions, report the calendar date range and category selection rationale, and summarize the product-coverage investigation.]**

## 3. Methods and experimental design

### 3.1 Forecasting methods

The **Naive** benchmark predicts the most recently observed weekly sales for each store. It has no price-and-promotion variant.

**SARIMAX** fits a separate model for each store. The candidate grid contains eight non-seasonal orders with each of p, d and q in {0, 1}, together with annual Fourier calendar terms. A shared order is selected separately for each information setting by pooled validation MAE, subject to convergence and complete candidate evaluation coverage. Parameters are fitted before each evaluation block and remain fixed within it; the state is updated as weekly sales become available. Missing regressors are imputed using fitting-window store medians, or zero when entirely missing, and scaled using the fitting window.

**XGBoost** uses one global model across eligible stores, with store identifiers and sales-history features. The latter include one-, two- and four-week lags and a four-week mean based on earlier sales. Depth, learning rate and boosting rounds are selected separately for each setting using pooled validation MAE and an absolute-error objective. The fitted model remains fixed within each evaluation block while its history inputs are updated.

**Timestral** is a pretrained time-series model applied zero-shot to each store, without retraining on this dataset. We use `mistralai/Timestral-209M` at revision `9874d252ab0aae16f7f7c999f98f98d6ad7d8365` and its predictive median as the point forecast [2]. A shared history length is selected from 26 weeks, 52 weeks and all available history, using the mean validation MAE across the two settings. The methods do not necessarily use identical inputs or handle missing values in the same way.

### 3.2 Evaluation protocol

The 156 observed weeks are ordered chronologically. Weeks 1–130 support model selection and final fitting; weeks 131–156 form the test period. SARIMAX, XGBoost and Timestral use three expanding validation folds: training histories of weeks 1–52, 1–78 and 1–104, followed respectively by validation weeks 53–78, 79–104 and 105–130. Naive requires no parameter selection.

Forecasts roll forward one week at a time. At each origin, sales are available only through the preceding week; once observed, earlier validation or test sales may be used for later forecasts. The primary horizon is one week. Calendar information for the forecast week is known, but advance availability of the price and promotion summaries has not been established. Consequently, setting B is conditional on knowing those values at the forecast origin. Setting A uses sales history and calendar information; setting B adds the commercial summaries. Naive uses only recent sales.

The primary metric is mean absolute error (MAE), calculated across individual store-weeks. We also report weighted absolute percentage error (WAPE), root mean squared error (RMSE), and bias, defined as forecast minus actual. WAPE is the sum of absolute errors divided by the sum of actual sales and is undefined when that denominator is zero. Lower MAE, WAPE and RMSE indicate more accurate forecasts; positive bias indicates average overprediction. Comparisons require the same store-weeks across all methods and settings.

**[Complete before submission: document the final common-observation rule and exclusions, define promotional weeks, and report subgroup sizes and results where appropriate.]**

## 4. Exploratory results

The saved forecasts yield the following results on 1,975 test store-weeks common to all implemented methods. These are exploratory: the test period was inspected during development and model choices were subsequently revised. The SARIMAX notebook was rerun after its revisions; its selected orders and rounded metrics match the figures previously reported. All seven saved forecast files were aligned on store, forecast week, forecast origin and period. Naive has 1,976 evaluable store-weeks and each other forecast file has 1,975; their intersection contains 1,975.

| Method and setting | MAE (units) | WAPE (%) | RMSE (units) | Bias (units) |
| --- | ---: | ---: | ---: | ---: |
| Naive | 94.75 | 22.49 | 136.09 | +3.46 |
| SARIMAX A | 110.83 | 26.30 | 141.27 | +55.95 |
| SARIMAX B | 95.95 | 22.77 | 127.73 | +37.04 |
| XGBoost A | 82.86 | 19.67 | 121.65 | +0.87 |
| XGBoost B | 81.76 | 19.40 | 117.08 | +6.23 |
| Timestral A | 90.84 | 21.56 | 124.31 | +20.58 |
| Timestral B | 79.49 | 18.87 | 111.00 | +12.06 |

In these saved outputs, Timestral B has the lowest overall MAE, followed by XGBoost B. Adding the commercial summaries is associated with lower pooled MAE for each of the three methods that supports them: SARIMAX decreases by 14.88 units, XGBoost by 1.10 units and Timestral by 11.35 units. These are observed differences on the exploratory test period, not causal effects or independently confirmed estimates. SARIMAX has a substantial positive bias in both settings, especially setting A, which warrants further investigation.

The pooled figures do not show whether the ranking is consistent across stores or promotional conditions. **[Add aligned store-level and promotional/non-promotional results, observation counts, and a concise figure or table after the outstanding evaluation is completed.]**

## 5. Discussion and limitations

The preliminary comparison suggests that the relative value of additional commercial information depends on the forecasting method. Its practical value also depends on whether those inputs are genuinely available before each forecast. If they are only observed afterwards, setting B is a conditional scenario rather than an operational forecast.

The full-period descriptive exploration includes weeks later designated as test, and the test period was subsequently inspected during development. Model decisions made after that inspection limit the independence of the test results. An untouched future period or an external dataset would be needed for a stronger assessment of generalization.

The store eligibility rule uses coverage over the full observed period and may favor more consistently recorded stores. Category-week totals and price summaries depend on the products recorded in each week; absent product rows do not establish zero demand or product availability. Requiring complete candidate inputs also excludes some store-weeks and may affect representativeness. The final report should quantify these exclusions.

Timestral's training documentation does not establish that this dataset was excluded, so training-data contamination is a possibility, not a verified occurrence. Exact GPU reproducibility is not guaranteed because the implementation temporarily disables a PyTorch deterministic check. SARIMAX convergence and warnings should be reported alongside accuracy, and the causes of its positive bias remain unverified. These limitations constrain both the method ranking and its application to other datasets or longer horizons.

## 6. Conclusion

On the currently saved exploratory forecasts, Timestral with forecast-week price and promotion summaries achieves the lowest pooled one-week MAE. All three methods with commercial-input variants show lower MAE in that setting, but the improvement is conditional on information whose advance availability remains unverified. The final conclusion must be revisited after completing the subgroup evaluation and resolving the remaining data and methodological limitations.
