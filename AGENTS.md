# Web & Data Science 2026/27: retail sales forecasting

Repository-wide instructions for coding assistants. Read `project-specification.md` for the current project specification, development pipeline, plans and status. It is not evidence that experiments have been completed or approved.

## NEVER CREATE OR RUN SOFTWARE TESTS

**DO NOT CREATE, ADD, OR RUN SOFTWARE TESTS. THIS APPLIES TO ALL FUTURE WORK IN THIS REPOSITORY.**

This does not change the training, validation, and test periods required for the forecasting experiment.

## Project context

Research question: **Which forecasting method most accurately predicts weekly category sales in each of multiple stores, and does knowing future prices and promotions improve forecast accuracy?** Select one of the four categories after exploratory analysis and retain a separate series for each eligible category-store pair. This is a predictive study, not a causal estimate of promotional lift, a profit optimization exercise, or a customer-retention study.

The planned dataset is dunnhumby's **Breakfast at the Frat: A Time Series Analysis** ([source](https://www.dunnhumby.com/source-files/)). Verify its local coverage, fields and license. Source rows are at `UPC / STORE_NUM / WEEK_END_DATE`; the forecasting unit is `CATEGORY / STORE_NUM / WEEK_END_DATE`, with summed units as the target. The provider describes the data as real-world-inspired: do not present it as verified unmodified real-world transactions. Aggregate product-level units by category, store and week; investigate missing product rows and changing product coverage rather than automatically treating missing rows as zero sales. Category-level price and promotion summaries must avoid future-sales weights and respect input availability.

## Experimental requirements

- Compare the most-recent-sales naïve benchmark, a separate SARIMAX model for each category-store series, one global XGBoost model across eligible stores in the selected category, and zero-shot Timestral using each category-store history. Verify Timestral's supported inputs and document model-specific limitations.
- Use the same eligible category-store series, forecast origins and test weeks across methods. For methods supporting future covariates, compare sales history and calendar against the same setup with future prices and promotions added. The naïve benchmark has no covariate-enabled variant.
- Use chronological training, validation and test periods and rolling forecasts. The primary horizon is one week; four weeks is an extension if feasible. Prevent leakage, including actual sales within a multi-week forecast horizon.
- Use future prices and promotions only when known at the forecast origin. If only subsequently observed values are available, describe the experiment as conditional on knowing them in advance.
- Evaluate MAE and WAPE overall and, where sample sizes allow, by store and promotional versus non-promotional weeks. Define aggregation and promotion classification, report subgroup sizes, and document the treatment of a zero WAPE denominator.

## Documentation conventions

- Keep `README.md` limited to instructions needed to set up the repository and run its current contents, including prerequisites, required data, commands and relevant configuration.
- Whenever runnable code, notebooks, commands or their requirements are added or changed, update `README.md` with accurate instructions for running them.
- Maintain `project-specification.md` as the authoritative location for the project's purpose, design, development pipeline, work performed, planned work and relevant decisions. Update it when these change, and distinguish plans from completed work and verified results.

## Working conventions

- Write all project materials in English, including notebooks, documentation, code comments, and plot labels.
- Use simple, clear, natural English. Prefer short, direct sentences and familiar words over complex language and elaborate phrasing.
- Do not end code comments with a period.
- Before changes, identify the research question or deliverable supported. Implement the smallest reproducible step, state assumptions and flag data or methodological blockers.
- Use Python and focused notebooks for exploration and presentation; place reusable transformations and evaluation code in `src/`.
- Record data provenance, selection decisions, splits, forecast origins, inputs, configurations, versions, seeds and relevant runtime settings. Use configurable or relative paths; do not fabricate results or rely on undocumented notebook state.
- Verify data licensing before redistribution; do not commit restricted raw data, credentials or sensitive information. Keep plots legible and conclusions consistent with the evidence.
- Prioritize a complete, reliable analysis over extra models, external data or a website. Deliver a reproducible repository, a 6–8 page technical report, an AI-use and error-analysis document, and a presentation. Internal deadline: **10 December 2026**; presentation: **17 December 2026, 08:30**.
