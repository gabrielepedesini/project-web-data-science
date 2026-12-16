# Retail Forecasting

The complete static website includes Data, Study design, Forecasts and Results. It uses pre-generated JSON and links to the team 18 deliverables in the GitHub repository. The logo returns to the overview, GitHub opens the repository and the footer links to the documents. See [the source and visualization inventory](MANIFEST.md) for the export schema, evaluation counts and documentation discrepancies.

## Run locally

Use Node.js 22.12 or newer. From `website/`, install dependencies and start the site:

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. The site uses the pre-generated data in `deploy-assets/`. Document links point to `deliverables/` on GitHub and require internet access. No Python environment or model run is needed to open it.

To regenerate the data after changing the saved research inputs or forecasts, run `scripts/export.py` with the repository's Python environment, then `npm run snapshot` from `website/`.

## Exploring the publication

- The first charts in Data count distinct products by category and distinct stores by state in the original lookup tables. These are not counts of stores retained for forecasting. Promotion charts summarize original sales-row indicators and compare price with base price by indicator combination, including missing values.
- The correlation table in Data uses the existing category histories to calculate full-period, within-store Pearson correlations between weekly sales and commercial indicators. Hovering over a cell shows its sample size. These are descriptive associations, not causal effects.
- Use the sticky section links to navigate. Choose a category in Data Exploration to update the sales, commercial indicators and seasonality sections. Choose “Explore states and stores” below the sales chart to view the total for a state or an individual store. Sales distributions, commercial indicators and seasonality have their own state selections. These views contain only retained stores. Sales and commercial indicators use separate date windows. Seasonality uses the full period.
- In the individual-store view, the comparison adds the weekly mean units per observed store. In the state view, it adds the weekly total across all retained stores. The main sales chart also shows that total.
- Date selectors list observed week endings. The 1M, 6M and 1Y shortcuts select the most recent 4, 26 and 52 weeks where available. “Custom dates” opens the start and end selectors. “All” restores the full calendar. Drag within a chart to pan and use its upper-right controls to zoom or reset the axes.
- Data and Forecast Explorer open on an all-category overview. Data sums recorded units across retained category-store observations; use the category selector above the overview to explore commercial indicators and seasonality. Forecast Explorer sums actuals and forecasts over the common evaluable category-store observations each week; their number can vary. Higher-volume categories contribute more and errors can cancel. Select one category to expand the individual store view. Choose A, B or both and check any combination of methods. Naive appears once. Forecasts and Results use the common evaluable sample.
- In Results, choose a method to compare its available settings for store-level MAE, WAPE, RMSE and bias across the common evaluable test sample; select a category or show all four.
- Select a column heading to sort. Bias sorts numerically in either direction. Wide tables and the timeline scroll horizontally on compact screens.
- The build includes its JSON and fonts. The document links open the team 18 files in the repository on GitHub.

## Deploy the complete website

The complete build uses the pre-generated snapshot in `deploy-assets/`: five derived JSON files. It does not read the original data, run Python or train models during deployment. The snapshot is part of the website source and must be included when copying the folder or committing the deploy source.

From `website/`, install dependencies and create or preview the complete static build:

```sh
npm ci
npm run build
npm run preview
```

The output is `dist/`. It can be copied to any static HTTP host and works without the repository, Python, the original data or a server-side application. Use HTTP rather than opening `index.html` directly, so the browser can load the JSON files. The three document links open `deliverables/` on the repository main branch and work once the named PDFs are published there. The snapshot does not update automatically when the notebooks, source files or PDFs change.

To refresh the snapshot, run the local export if the research data or forecasts changed, then `npm run snapshot`. Review and include those changes in the deployment source. Running a build alone never regenerates the data.

### Vercel and Cloudflare Pages

In the project settings, choose:

| Setting | Value |
| --- | --- |
| Root directory | `website` |
| Framework | Vite |
| Install command | `npm ci` |
| Build command | `npm run build` |
| Output directory | `dist` |
| Node.js | 22 (22.12 or newer) |

Cloudflare Pages can use the committed `.node-version`; on Vercel select Node.js 22 in project settings. No Python, environment variables, functions or database are needed. For direct static upload, upload only the contents of `website/dist/`. For a Git-connected deployment, commit the website source and `deploy-assets/` before connecting the branch: ignored `local-data/` is not needed. The hosting provider receives the repository content during a Git build, and a public repository exposes its tracked files and history independently of the website output.
