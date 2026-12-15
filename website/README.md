# Retail Forecasting

The local edition has three navigation links, Data, Forecasts and Results. Experimental design and methods appear below the historical charts. The logo returns to the overview, GitHub opens the repository and the footer links to the documents. The public edition includes the overview, design and resource links. See [the source and visualization inventory](MANIFEST.md) for the export schema, evaluation counts and documentation discrepancies.

## Run locally

Use Node.js 22.17 or a compatible Node 22 release from 22.12 onward. The offline export uses the repository's Python 3.12 environment with NumPy 2.5.5, pandas 3.1.1 and Matplotlib 3.11.2. The versions used for the builds were Node 22.17.0 and npm 10.9.2. The lockfile pins frontend dependencies.

Stop any Vite processes serving this site before reinstalling dependencies on Windows. From the repository root in PowerShell, with the original saved files in place, run

```powershell
Set-Location website
npm.cmd ci
..\.venv\Scripts\python.exe -B scripts/export.py
npm.cmd run dev
```

Open the loopback address printed by Vite. Keep the server local. Repeat the export after changes to the saved CSVs, timing files or shared metric code. It overwrites the five generated JSON files under `local-data/`. No notebooks, model fitting, random sampling or network access are needed for the export.

To run the compiled private edition from `website/`, use

```powershell
npm.cmd run build:private
npm.cmd run preview -- --mode private
```

The private build is in `private-build/`. It works on a local static HTTP server without Python or the original research files. Use HTTP to allow relative JSON requests. The Vite private preview command also expects the export directory.

## Exploring the publication

- Use the sticky section links to navigate. Choose a category in Data Exploration to update the sales, commercial indicators and seasonality sections. Choose “Explore states and stores” below the sales chart to view the total for a state or an individual store. Commercial indicators and seasonality have their own state selections. These views contain only retained stores. Sales and commercial indicators use separate date windows. Seasonality uses the full period.
- In the individual-store view, the comparison adds the weekly mean units per observed store. In the state view, it adds the weekly total across all retained stores. The main sales chart also shows that total.
- Date selectors list observed week endings. The 1M, 6M and 1Y shortcuts select the most recent 4, 26 and 52 weeks where available. “Custom dates” opens the start and end selectors. “All” restores the full calendar. Drag within a chart to pan and use its upper-right controls to zoom or reset the axes.
- Data and Forecast Explorer open on an all-category overview. Data sums recorded units across retained category-store observations; select a category below the overview for commercial indicators and seasonality. Forecast Explorer sums actuals and forecasts over the common evaluable category-store observations each week; their number can vary. Higher-volume categories contribute more and errors can cancel. Select one category to expand the individual store view. Choose A, B or both and check any combination of methods. Naive appears once. Forecasts and Results use the common evaluable sample.
- Select a column heading to sort. Bias sorts numerically in either direction. Wide tables, the timeline and the matrix scroll horizontally on compact screens.
- Private builds bundle the three tracked PDFs from `latex/` and `presentation/`. Public builds link to the corresponding GitHub paths on `main`. Those links require network access and repository access. The publication itself loads scripts, fonts and private data locally.

## Publication blocker

**Do not publish `local-data/` or `private-build/`.** The root README and specification flag unresolved source redistribution rights. No repository grant was found for the category files (weekly history, commercial summaries, coverage, actuals and forecasts) or the summary (store and category scores, pooled and equal-weight results, changes and recorded times). All five generated files are withheld together pending verification. Git ignores both directories. Private mode rejects GitHub Actions, Cloudflare Pages and alternate build output directories. These safeguards cannot prevent manual uploads.

For a data-free deployment use the following commands in `website/`. No Python environment or export is required.

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd run preview
```

For Cloudflare Pages use `website` as the root, `npm run build` as the command and `dist` as the output. Use the standard dependency installation step with the committed lockfile. No environment variables are required. For GitHub Pages publish only the contents of `website/dist/` as the Pages artifact. Both builds use relative URLs and local fonts. Never deploy the repository root. The public edition omits the weekly profile, indicators, Data Explorer, Forecast Explorer and Results, including timings. It keeps the research question, experimental design and links to the original resources.

For an already authorized Cloudflare Pages project, the optional manual upload command from `website/` is `npx wrangler pages deploy dist --project-name YOUR_EXISTING_PROJECT`. This publishes files. No upload was run.

## Proposed root documentation additions

These edits are proposals only. The original files were left untouched.

- Append to `README.md` under a new heading `## Interactive website` the sentence “See [website/README.md](website/README.md) for local export, development and static builds. Publish only the data-free website/dist/ output while redistribution rights remain unresolved.”
- Append to `project-specification.md` under `## Repository and deliverables` the bullet “`website/` provides a static interactive companion using saved forecasts, processed data and recorded timings. Its local export reuses the seven-variant common sample and shared metrics. The public build excludes all derived datasets pending licensing review. See [website/MANIFEST.md](website/MANIFEST.md) for sources and coverage.”
