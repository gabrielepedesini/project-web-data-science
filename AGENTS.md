# Web & Data Science 2026/27: retail sales forecasting

Repository-wide instructions for coding assistants. Read `project-specification.md` for the current purpose, experimental design, pipeline, decisions and status. Plans are not evidence of completed or approved experiments.

## Never create or run software tests

**DO NOT CREATE, ADD, OR RUN SOFTWARE TESTS. THIS APPLIES TO ALL FUTURE WORK IN THIS REPOSITORY.**

This does not change the training, validation and test periods required for the forecasting experiment.

## Research and data

Research question: **Which forecasting method most accurately predicts weekly category sales in each of multiple stores, and does knowing future prices and promotions improve forecast accuracy?** This is a predictive study, not a causal estimate of promotional lift, profit optimization or customer-retention study. The completed comparison covers all four categories at the user's request; retain a separate series for each eligible category-store pair.

The planned source is dunnhumby's [Breakfast at the Frat: A Time Series Analysis](https://www.dunnhumby.com/source-files/). Verify local coverage, fields and licensing. The provider describes it as real-world-inspired; do not present it as verified unmodified real-world transactions. Source rows are at `UPC / STORE_NUM / WEEK_END_DATE`; aggregate units to `CATEGORY / STORE_NUM / WEEK_END_DATE`. Investigate missing product rows and changing coverage rather than treating absent rows as zero sales. Price and promotion summaries must not use future-sales weights and must respect input availability.

## Experimental requirements

- Compare the most-recent-sales Naive benchmark, one SARIMAX model per category-store series, one global XGBoost model across eligible stores within each category, and zero-shot Timestral for each series. Verify Timestral inputs and document model-specific limitations.
- Use the same eligible series, forecast origins and test weeks across methods. Where supported, compare sales history and calendar with the same setup plus future prices and promotions. Naive has no covariate-enabled variant.
- Use chronological training, validation and test periods and rolling forecasts. The primary horizon is one week; four weeks is an extension if feasible. Prevent leakage, including actual sales within a multi-week forecast horizon.
- Use future prices and promotions only when known at the forecast origin. If only subsequently observed values are available, describe the experiment as conditional on knowing them in advance.
- Evaluate MAE and WAPE overall and, where sample sizes allow, by store and promotional versus non-promotional weeks. Define aggregation and promotion classification, report subgroup sizes and explain zero-denominator WAPE.

## Documentation and working conventions

- Keep `README.md` concise, with a project overview, links to deliverables, and setup and running instructions. Update it when runnable code, notebooks, commands or requirements change.
- Maintain `project-specification.md` as the authoritative record of purpose, design, pipeline, work performed, plans and decisions. Update it when these change and distinguish plans from completed work and verified results.
- Write all project materials in English, including notebooks, documentation, code comments and plot labels. Use simple, clear English and do not end code comments with a period.
- Before changes, identify the research question or deliverable supported. Implement the smallest reproducible step, state assumptions and flag data or methodological blockers.
- Use Python and focused notebooks for exploration and presentation; place reusable transformations and evaluation code in `scripts/`, following the current repository structure.
- Record provenance, selection decisions, splits, forecast origins, inputs, configurations, versions, seeds and relevant runtime settings. Use configurable or relative paths; do not fabricate results or rely on undocumented notebook state.
- Verify licensing before redistribution. Do not commit restricted raw data, credentials or sensitive information. Keep plots legible and conclusions consistent with evidence.
- Prioritize a complete, reliable analysis over extra models or external data. Deliver a reproducible repository, a technical report, an AI-use and error-analysis document, and a presentation. Submission instructions specify a 6–8 page technical report; check the current report against them. Internal deadline: **10 December 2026**; presentation: **17 December 2026 at 08:30**.
