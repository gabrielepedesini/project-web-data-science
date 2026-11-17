# Web & Data Science 2026/27: retail sales forecasting

Repository-wide instructions for coding assistants. Read `summary.md` for the full proposal; it is a working plan, not evidence that experiments have been completed or approved.

## Project context

The project studies whether known future promotions and prices improve forecasts of **weekly units sold for one product across multiple stores**, and how a time-series foundation model compares with statistical and machine-learning baselines. Select one UPC after exploratory analysis; keep separate store-level series. This is a predictive study, not a causal estimate of promotional lift, a profit optimization exercise, or a customer-retention study.

The proposed dataset is dunnhumby's **Breakfast at the Frat: A Time Series Analysis** ([source](https://www.dunnhumby.com/source-files/)). Its described scale and fields are provisional until verified locally. The intended observation unit is `UPC × STORE_NUM × WEEK_END_DATE`, with `UNITS` as the target; transaction, product and store lookup tables provide sales, promotions and metadata. The provider describes the data as real-world-inspired: do not present it as verified unmodified real-world transactions.

## Working conventions

- Write all project materials in English, including notebooks, documentation, code comments, and plot labels.
- Do not end code comments with a period.

- Before changes, identify the research question or deliverable supported. Implement the smallest reproducible step, state assumptions and flag data or methodological blockers.
- Use Python and focused notebooks for exploration and presentation; place reusable transformations and evaluation code in `src/`. Add targeted tests for difficult data handling and leakage cases.
- Record data provenance, splits, forecast origins, inputs, configurations, versions, seeds and relevant runtime settings. Use configurable or relative paths; do not fabricate results or rely on undocumented notebook state.
- Verify data licensing before redistribution; do not commit restricted raw data, credentials or sensitive information. Keep plots legible and conclusions consistent with the evidence.
- Prioritize a complete, reliable analysis over extra models, external data or a website. Deliver a reproducible repository, a 6–8 page technical report, an AI-use and error-analysis document, and a presentation. Internal deadline: **10 December 2026**; presentation: **17 December 2026, 08:30**.
