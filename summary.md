# Retail Promotional Sales Forecasting

**Project proposal — Time-series forecasting using dunnhumby's *Breakfast at the Frat* and Timestral**

## 1. Objective and research question

We aim to predict **weekly sales of a single retail product across multiple physical stores**, accounting for differences in promotional schedules between stores and over time. The system should forecast sales under *already planned* promotional conditions and quantify whether access to promotional information improves predictive accuracy.

> **Research question:** Do promotions improve weekly product sales forecasting, and how does a time-series foundation model compare with statistical and machine-learning baselines?

**Primary hypothesis:** Forecasting models supplied with known future promotional activities achieve lower prediction errors than models using historical sales alone.

**Secondary hypothesis:** Timestral may be competitive with SARIMAX and XGBoost, but its superiority is an empirical question—not an assumption.

## 2. Dataset and unit of analysis

**Source:** dunnhumby, *Breakfast at the Frat: A Time Series Analysis* ([source files](https://www.dunnhumby.com/source-files/)). The provider describes the dataset as a representation of real-world-inspired retail data; we therefore should not characterize every transaction as verified, unmodified real-world data.

- **Time span:** 156 weeks (2009–2011), with weekly granularity.
- **Product categories:** Breakfast cereals, frozen pizza, pretzels, and mouthwash.
- **Scale:** Approximately 525,000 weekly sales records.
- **Stores:** 79 stores are described in the dataset.

### Core tables

| Table | Relevant fields | Role |
|---|---|---|
| `Transaction_Data` | `WEEK_END_DATE`, `STORE_NUM`, `UPC`, `UNITS`, `PRICE`, `BASE_PRICE`, `FEATURE`, `DISPLAY`, `TPR_ONLY`, `VISITS`, `HHS`, `SPEND` | Sales target, pricing, promotional activity |
| `Product_Lookup` | `UPC`, `DESCRIPTION`, `CATEGORY`, `MANUFACTURER`, `PRODUCT_SIZE` | Product selection and metadata |
| `Store_Lookup` | `STORE_NUM`, city, state, MSA code, sales area, average weekly baskets, store segment | Store-level attributes |

**Observation unit:** One `UPC × STORE_NUM × WEEK_END_DATE` combination.

## 3. Product selection and panel preparation

We will select **one UPC (product identifier)** after exploratory data analysis (EDA).

Selection criteria:
1. Strong temporal coverage across as many stores as possible.
2. Consistent sales history, with limited unexplained gaps.
3. Sufficient variation in selling promotional types.
4. Promotions occurring at different times or with different intensities across stores.

**Data preparation:**

1. Join the three tables by `UPC` and `STORE_NUM`.
2. Normalize data types and dates; check for duplicate store–product–week records.
3. Examine missing, zero, negative, or inconsistent values in `UNITS`, `PRICE`, and `BASE_PRICE`.
4. Derive discount percentage when the base price is valid:

   \[
   \text{discount\_pct}=100\times\max\left(0,\frac{\text{BASE\_PRICE}-\text{PRICE}}{\text{BASE\_PRICE}}\right)
   \]

5. Distinguish zero sales from missing observations or possible assortment changes. **A missing row must not automatically be imputed as zero sales.**
6. Measure promotion frequency, duration, and overlap for each store using `FEATURE`, `DISPLAY`, `TPR_ONLY`, and discount depth.
7. Confirm empirically that promotional schedules differ sufficiently across stores to support the proposed analysis.

## 4. Time-series representation

The chosen product will have **one weekly time series per store**. We will retain store-level granularity rather than aggregate sales immediately, because aggregation would discard local promotional timing.

**Prediction target:** `UNITS` sold per store per week. Store-level forecasts may subsequently be summed to produce a network-wide forecast.

| Feature group | Examples | Availability at prediction time |
|---|---|---|
| Historical target | Past weekly `UNITS` | Historical observations only |
| Pricing and promotions | Planned discount, `FEATURE`, `DISPLAY`, `TPR_ONLY` | Historical values; future values only when actually planned/known |
| Calendar | Week of year, holidays, seasonality | Past and future |
| Static store features | Store ID, location, size, segment | Known in advance |
| Additional historical signals | `VISITS`, `HHS`, `SPEND`, observed weather | Past only unless a valid external forecast exists |

**Important distinction:** Comparing forecasts under two hypothetical discount schedules produces a *conditional scenario comparison*, not a reliable estimate of the **causal impact** of a promotion.

## 5. Forecasting models

We will evaluate multiple approaches under the same chronological test protocol.

| Model | Implementation | Purpose |
|---|---|---|
| Seasonal naïve | Repeat a recent or seasonal value for each store | Simple benchmark |
| SARIMAX | Fit a store-specific time-series model with promotional exogenous regressors where data support it | Interpretable statistical benchmark |
| Global XGBoost | Train across store-week rows with store-specific lags and rolling statistics | Machine-learning benchmark sharing patterns across stores |
| **Timestral-28M** | Zero-shot inference using historical sales and supported known-future covariates | Main foundation-model candidate |
| Timestral ablations | Compare predictions with and without promotional covariates | Estimate the predictive value of promotional information |

**Timestral's role.** The Mistral AI Timestral family provides probabilistic forecasting capabilities and supports historical and known-future covariates according to its published documentation. We propose starting with **Timestral-28M** for computational practicality; testing a larger variant (e.g., 123M) is optional. The initial plan uses **zero-shot inference** rather than model fine-tuning. Exact input shapes, covariate support, model availability, and resource requirements must be validated against the version of the official library used in implementation.

Timestral should not automatically be treated as a single global model that learns store identities: we will validate how best to package separate store sequences and covariates, and compare supported configurations fairly.

## 6. Experimental design and evaluation

### Chronological splits

Use the same split boundaries across stores:

- **Weeks 1–104 — Training / historical context:** Fit statistical and ML baselines; supply available context for zero-shot methods.
- **Weeks 105–130 — Validation:** Select hyperparameters, feature sets, and forecasting configurations.
- **Weeks 131–156 — Test:** Final, untouched evaluation period.

For **Timestral zero-shot**, the training interval is historical context rather than a period in which its pretrained weights are updated.

### Backtesting

Run **rolling-origin backtests** with horizons of **1 week** and **4 weeks**. At each forecast origin, only use values that would genuinely have been observable or scheduled by that date.

In particular, a four-week forecast must **not** use actual sales for weeks inside the forecast horizon to compute lagged features or rolling statistics. Use recursive or direct multi-step methods as appropriate and document the strategy.

### Metrics and comparisons

- **Point forecast accuracy:** MAE and WAPE (primary), RMSE (secondary).
- **Probabilistic forecast quality:** Pinball loss and interval coverage for Timestral's forecast quantiles.
- **Slices:** Overall performance, store-level performance, promotional versus non-promotional weeks, and different discount intensities where sample sizes permit.
- **Ablation studies:** (A) sales history and calendar; (B) + planned prices; (C) + promotional indicators; (D) + regional/external attributes if viable.

Results should be reported with the same forecast origins and test weeks for every model. Small subgroups should be identified to avoid overinterpreting noisy comparisons.

## 7. Geography and external data: optional extension

The store lookup identifies **city, US state, and metropolitan area**, but does not provide verified street addresses or GPS coordinates for individual stores. Accordingly, the project can incorporate geography at an **aggregate city or regional level**.

Optional enrichments include:

- US national and state-specific holidays, derived from the calendar and store location.
- Historical weather assigned at the city level; for a genuine forward-looking forecast, only weather predictions available at the forecast origin may be used.
- Regional or static store characteristics to investigate heterogeneity in forecast accuracy.

## 8. Implementation plan and deliverables

| Phase | Main work | Expected deliverable |
|---|---|---|
| **01 — Data audit** | Download files; count rows, products, stores, weeks; quantify promotional variation | EDA report and selected UPC |
| **02 — Data engineering** | Join, clean, validate, derive time-series features | Reproducible panel dataset and notebook |
| **03 — Baselines** | Implement naïve, SARIMAX, and global XGBoost | Initial performance comparison |
| **04 — Timestral** | Run zero-shot forecasts with appropriate covariates and quantiles | Store-level probabilistic forecasts |
| **05 — Evaluation** | Rolling backtesting, promotional ablations, error analysis | Tables, graphs, and model comparison |
| **06 — Reporting** | Discuss limitations, research findings, and illustrative future scenarios | Final report and presentation |

### Suggested technical workflow

- **Python / pandas:** Data loading, joins, quality checks, and panel construction.
- **statsmodels:** SARIMAX benchmark.
- **XGBoost / scikit-learn:** Global regression-based forecasting and metric calculation.
- **Official Timestral implementation:** Foundation-model inference.
- **Matplotlib or Plotly:** Store-level forecasts, uncertainty bands, and error comparisons.

The project should include versioned experiment configurations, fixed random seeds where applicable, and a reproducible record of forecast origins and available inputs.

## 9. Success criteria and limitations

### Minimum success criteria

- A **reproducible, leakage-free** forecasting pipeline for a single UPC across multiple stores.
- A fair chronological comparison of **at least three forecasting approaches**, including Timestral if integration is feasible.
- A quantified assessment of whether known promotional and pricing inputs **improve out-of-sample forecasts**.
- A clear analysis of when the models perform well or poorly, particularly during promotion weeks.

### Limitations to acknowledge

- Up to 156 weekly observations per store, with potentially incomplete product/store coverage.
- Promotional decisions are **observational, not randomized**, so associations should not be interpreted as causal effects.
- Promotional indicators must be known or explicitly framed as hypothetical scenarios.
- Product cost and margin data are unavailable, preventing a credible profit-maximization claim.
- Geographic variables are coarse, not store-level GPS data.
- This dataset concerns **product-level promotional activity**, not fully documented marketing campaigns with budgets, creative assets, or customer targeting.

**Project boundary:** Forecasting weekly product sales under store-specific planned promotional conditions. Causal promotion lift, optimal profit, and individual customer campaign attribution are **out of scope** for the core project.
