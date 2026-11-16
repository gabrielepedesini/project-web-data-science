# Web & Data Science 2026/27 Project

> Repository-wide context and working instructions for Codex and other coding assistants. Read this document before making changes. Keep implementation, experiments, and claims consistent with the actual data and documented evidence.

## 1. Project at a glance

- **Working title:** Data-Driven Customer Retention: Campaign Effectiveness and Time-Series Forecasting.
- **Course:** Web & Data Science, Politecnico di Milano, academic year 2026/27.
- **Team:** Two students. Coordinate parallel work through Git branches and small pull requests.
- **Academic goal:** Produce a reproducible empirical study that combines descriptive analysis, appropriate data visualizations, rigorous evaluation, and a substantive technical component.
- **Real-world motivation:** Fidevos is a B2B SaaS for digital loyalty cards in Apple Wallet / Google Wallet, with stamp/points rewards, customer analytics, segmentation, and re-engagement notifications. The study should generate *transferable insights* for retention strategies and future product experiments, not predetermined marketing claims.
- **Internal target:** Finish the complete project by **Thursday, December 10, 2026**.
- **Official presentation:** **Thursday, December 17, 2026, 08:30**, Sala Emilio Gatti, ED 20A.

## 2. Research scope

The project has two connected research tracks. Prioritize a rigorous, finished evaluation over adding many models or features.

### Track A — Loyalty/promotional campaign analysis

Research questions:

1. Are targeted promotional campaigns associated with changes in repeat-purchase frequency, retention, and spending?
2. Do these changes differ across customer segments (e.g., frequent, occasional, high-spending, potentially inactive)?
3. How persistent are any observed differences after a campaign ends?

Possible methods:

- Descriptive statistics, customer cohorts, RFM segmentation.
- Customer-level / household-level before–after comparisons.
- Exposed versus non-exposed customer comparisons where exposure and a sensible comparison population can be defined.
- Matching or propensity-score weighting and Difference-in-Differences **only when assumptions, sample sizes, and data construction justify them**.
- Sensitivity checks, balance diagnostics, pre-trend checks, and uncertainty estimates where feasible.

**Interpretation rule:** Campaign assignment is observational and may be selective. Association is not proof of causal impact. Do **not** assert that the data measures introduction of a loyalty program, that non-campaign customers lack loyalty cards, or that promotional effects establish Fidevos's effectiveness.

### Track B — Customer return and spending forecasting

Research questions:

1. Can time-series foundation models forecast future customer/household purchase frequency and spending better than simple baselines?
2. Does accuracy vary by behavioral segment, activity level, or sparsity of the purchase series?
3. Can forecast-derived risk signals identify impending inactivity more accurately or earlier than fixed inactivity thresholds?

Proposed methods:

- Build weekly (initially) time series of **unique shopping trips** and **total spending** for each household.
- Start with simple baselines (historical mean, naive, seasonal naive when appropriate); optionally use a traditional statistical model or XGBoost if justified.
- Evaluate a **time-series foundation model**, initially Timestral (verify the exact current package/API/checkpoint using authoritative documentation; do not invent package names or API calls).
- Prefer **zero-shot inference first**; do not assume fine-tuning is required.
- Use rolling-origin / walk-forward evaluation with a strictly chronological split.
- Compare forecast error (e.g., MAE, RMSE, WAPE with correct zero-handling) and, when available, calibration / coverage of probabilistic forecasts.
- For inactivity decisions, compare (i) fixed thresholds, (ii) thresholds based on historic individual intervals, and (iii) forecast-derived flags. Define the prediction target and horizon explicitly before evaluation.

**Interpretation rule:** Forecasting inactivity is **not the same thing** as learning whether/when sending a push notification *causes* a return. The data does not contain individualized push delivery timestamps and randomized notification timings. An optimal causal notification schedule would require an additional experiment, preferably randomized.

## 3. Data sources and constraints

### Primary dataset: dunnhumby — The Complete Journey

- Main download reference: https://www.kaggle.com/datasets/frtgnn/dunnhumby-the-complete-journey
- Official source: https://www.dunnhumby.com/source-files/
- Roughly 2,500 households over approximately two years, with transactions, campaign records, coupons, and product information. Verify exact counts and ranges in the downloaded version; never treat approximate numbers as verified facts.
- Observations use **household IDs** (`household_key`), not necessarily unique people.
- `transaction_data.csv` contains **line items**, not one record per shopping trip; use distinct `BASKET_ID` (with appropriate household/time checks) to count visits, and aggregate line-item `SALES_VALUE` to compute basket spending.
- The `DAY` field represents the relative day in the observed period, not necessarily a calendar date.
- Create complete weekly panels, inserting **true zero-purchase weeks** within the valid observation window rather than silently dropping them. Distinguish zero activity from missing/unobserved data.

Relevant CSV files (confirm schemas after download):

| File | Purpose |
|---|---|
| `transaction_data.csv` | Trips, purchase timing, sales, discounts |
| `campaign_table.csv` | Household-to-campaign assignments/exposure records |
| `campaign_desc.csv` | Campaign types and active periods |
| `coupon_redempt.csv` | Observed coupon redemptions |
| `coupon.csv` | Coupon-to-product/campaign mapping, optional |
| `hh_demographic.csv` | Household attributes, incomplete coverage; optional |
| `product.csv` | Product descriptions/categories, optional |
| `causal_data.csv` | Retail shelf promotion information, optional and not a causal-effect estimate |

**Important distinctions:**

- Campaign assignment, coupon redemption, and discount use are **not interchangeable**. Redemption occurs after exposure and may be related to customer propensity to buy; do not use it as a baseline treatment indicator without careful justification.
- Customers without an assigned campaign are **not equivalent to customers without a loyalty card**.
- Avoid leaks caused by overlapping campaigns, using future transactions to create past features, or counting the same basket repeatedly after joining campaign tables.
- Campaign start/end dates and the length of each customer's observable history constrain before–after analysis.
- Verify licensing and redistribution terms. Do not commit raw third-party data to a public repository unless the license clearly allows it.

## 4. Definitions and methodological guardrails

Before implementing any experiment, explicitly document:

- **Unit of analysis:** household, basket, household-week, household-campaign, etc.
- **Observation window:** what information is known at prediction/campaign time.
- **Outcome window:** e.g., next 4 weeks for visits, repeat purchase, and spend.
- **Exposure:** what qualifies as assigned to a campaign; never confuse assignment with redemption.
- **Return rate:** fraction of eligible households making >=1 new purchase in a specified horizon.
- **Visit frequency:** number of unique baskets/trips per household per defined time window.
- **Basket value:** total basket spend divided by number of baskets; treat cancellations/returns/discounts consistently.
- **Spending:** total observed spend per household in a specified window, including zero for inactive households where applicable.
- **Inactivity/churn:** an operationally defined outcome (e.g., no new purchase within a future fixed horizon); no native ground-truth permanent churn label is assumed.
- **RFM:** Recency / Frequency / Monetary features computed **only from past transactions** relative to a specified cutoff.
- **Censoring:** households near the end of the dataset may not have a full future observation window. Exclude or properly handle them, especially for survival analysis.

Always:

1. Start from clean, reproducible household/basket aggregates.
2. Split chronologically, never at random across overlapping events from the same time series.
3. Fit preprocessing/scaling and select hyperparameters only using training/validation information.
4. Report both aggregate results and performance by customer activity segment.
5. Include an honest error analysis (sparse series, zeros, anomalies, short histories, cold-start households, uncertain campaign assignment).
6. Use uncertainty intervals and/or statistical tests only when their assumptions are defensible.
7. Distinguish **predictive** from **causal** conclusions, and actual results from examples or hypotheses.
8. Check whether a simpler model performs comparably to a foundation model.

## 5. Suggested technical stack and repository organization

Work primarily in **VS Code + Jupyter notebooks**, with shared reusable Python code in `src/`.

```text
.
├── AGENTS.md
├── README.md
├── requirements.txt              # or pyproject.toml + locked dependencies
├── .gitignore
├── data/                         # local raw/processed data; avoid committing restricted data
├── notebooks/
│   ├── 01_data_exploration.ipynb
│   ├── 02_customer_retention.ipynb
│   ├── 03_campaign_effectiveness.ipynb
│   ├── 04_timeseries_forecasting.ipynb
│   └── 05_evaluation.ipynb
├── src/
│   ├── data_loading.py
│   ├── preprocessing.py
│   ├── features.py
│   ├── campaigns.py
│   ├── forecasting.py
│   └── evaluation.py
├── tests/
├── results/                      # figures, tables, metrics, configs
├── report/
└── slides/
```

These are **suggested** names, not a requirement to create empty files. Adapt the structure to actual work.

Engineering conventions:

- Python, pandas/numpy, matplotlib, scikit-learn, and only additional libraries actually needed.
- Keep notebooks focused on exploration, explanation, experiment orchestration, and visualizations; move reusable transformations and metrics to `src/`.
- Write small tests for tricky aggregation and data-leakage cases.
- Use deterministic seeds where supported; record package versions, parameters, dataset provenance, hardware, model versions/checkpoints, and runtime settings.
- No fabricated experimental metrics, synthetic “real findings,” undocumented manual notebook state, or hardcoded local absolute paths.
- Use clear relative paths / configurable data paths. Prefer scripts and notebooks that can run from a fresh clone after separately obtaining data.
- Produce publication-ready plots with legible legends, axis units, definitions, and captions.
- Do not commit sensitive credentials, proprietary Fidevos/customer data, or third-party data without permission.
- Coordinate Git work to avoid simultaneous edits to the same `.ipynb` file.

## 6. Schedule and checkpoints

**Monday, November 16 – Tuesday, November 17**

- Initialize repository, download/inspect data, decide research questions and metrics.
- Build initial household trip/week aggregates and demonstrate at least one actual time series.
- Test technical feasibility of the selected foundation model on a small example if possible.

**Wednesday, November 18, 10:30 — first professor check** (room 25.1.5)

- Explain proposed questions, data, group comparison strategy, forecasting plan, initial findings and methodological doubts.

**Thursday, November 19, 12:30 — project session** (room T.0.2)

- Refine scope based on feedback; document decisions and blockers.

**Week of November 23–27**

- Finish exploratory analysis and clean longitudinal tables.
- Link campaign assignments and dates; analyze coverage/overlap.
- Implement forecasting baselines and initial Timestral zero-shot results.
- Design temporal validation protocol and preliminary campaign comparison.
- Sessions: **Wednesday November 25, 10:30** (25.1.5); **Thursday November 26, 12:30** (T.0.2).

**Week of November 30 – December 4**

- Finish rolling backtests, model comparisons, segment-wise evaluation, and campaign analyses.
- Evaluate inactivity flags versus fixed/personalized thresholds.
- Prepare final figures, uncertainty/robustness checks, and limitations.
- Sessions: **Wednesday December 2, 10:30** (25.1.5); **Thursday December 3, 12:30** (T.0.2).
- **Internal milestone Friday December 4:** experimental results ready.

**Week of December 7–10**

- Finish 6–8-page technical report, AI-use/error document, reproducible repository, and slides.
- Verify clean execution from the documented setup; proofread and rehearse.
- **Wednesday December 9:** no class.
- **Thursday December 10, 12:30:** final project support/update (T.0.2).
- **Internal deadline Thursday December 10:** all deliverables complete.

**December 11–17**

- Buffer for feedback, minor corrections, reproducibility check, and presentation rehearsal; avoid expanding project scope.
- **Wednesday December 16:** graduation day, no class.
- **Thursday December 17, 08:30:** final presentation and peer review (Sala Emilio Gatti, ED 20A).

**Attendance:** Both scheduled project sessions each week are dedicated to project work (four hours total per week). Attendance is mandatory except approved exceptional circumstances; normally at most one absence per team. Every team gives a brief **weekly** update: (a) completed work, (b) current results and obstacles/questions, (c) next steps.

## 7. Required academic deliverables

1. **Technical report (6–8 pages):** research question, related context where relevant, data, methodology, experiments, results, evaluation, and limitations.
2. **AI-use and error-analysis document:** clearly disclose AI tools and uses, explain how outputs were checked, and discuss observed failures, hallucinations, bugs, or limitations. The team remains responsible for verifying AI-generated code and claims.
3. **Public GitHub repository:** code, README, data access instructions, environment/dependencies, reproduction steps, and figures/results; do not redistribute restricted datasets.
4. **Final presentation on December 17:** clear motivation, questions, method, most important results, caveats, and peer review.
5. **Optional interactive website:** only if it adds value **after** core research and required deliverables are complete.

## 8. Priority and scope control

**Must-have:** trustworthy data preparation; exploratory plots; clearly defined campaign comparisons; time-series foundation model versus simple forecasting baselines; chronological evaluation; segmented/error analysis; clear results and limitations; full academic deliverables.

**If feasible:** propensity score methods / Difference-in-Differences with checked assumptions; probabilistic forecasting; survival analysis; an additional foundation model; a rigorous promotion-response extension.

**Do not prioritize:** training a large foundation model from scratch, numerous redundant models, a production notification service, a polished interactive dashboard, or integration with live Fidevos customer data.

When pressed for time, protect the experimental protocol and final written deliverables. A well-validated negative result is more valuable than a complicated, weakly evaluated model.

## 9. How Codex should behave in this repository

- Before changes, identify which research question and scheduled deliverable the work supports.
- Inspect the actual files/schema rather than assuming columns, counts, or library APIs.
- Implement the smallest reproducible step; explain inputs, outputs, assumptions, and how to verify it.
- Favor readable, concise code and self-explanatory charts over unnecessarily complex abstractions.
- Do not silently replace the agreed research scope; flag a methodological or data blocker and suggest a manageable fallback.
- When proposing model comparisons, define baselines and metrics before running experiments.
- Keep a short record of experimental configurations, decisions, and limitations.
- If a model/API is unavailable, document that fact and use a justified supported alternative; never invent successful runs.
- Do not claim that observational promotional data proves a causal effect or that a forecast determines an optimal notification send time.
- Protect the **December 10 internal deadline** and **December 17 official presentation**.

## 10. Immediate next tasks

1. Inspect the downloaded CSVs and publish a schema/data-quality summary.
2. Define basket-level and household-week tables; verify visit counts and spend on a manually checked sample.
3. Write a short experimental protocol with explicit cutoffs, outcomes, baselines, and leakage controls.
4. Run one small forecasting baseline and one foundation-model inference end to end.
5. Prepare concise findings and questions for the first professor meeting on November 18.

---

**Status:** This is the agreed *working plan*, not a claim that analyses have already been completed or that the professor has approved every methodological choice. Update this file as the project scope is confirmed and as experiments establish what is feasible.
