"""Build local explorer data from saved files."""

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

SITE = Path(__file__).resolve().parents[1]
ROOT = SITE.parent
sys.path.insert(0, str(ROOT))
sys.dont_write_bytecode = True

from scripts import metrics
from scripts.data_setup import load_category_data
from scripts.figures import CATEGORIES, common_category_forecasts

OUT = SITE / "local-data"
KEY = ["CATEGORY", "STORE_NUM", "WEEK_END_DATE", "forecast_origin", "period"]
FIELDS = ["observed_units", "recorded_products", "comparable_price_products",
          "feature_percentage", "display_percentage", "tpr_only_percentage",
          "mean_price_reduction_percentage", "reduced_price_products_percentage",
          "below_store_max_products", "has_rows"]


def write(name, data):
    OUT.mkdir(exist_ok=True)
    (OUT / name).write_text(json.dumps(data, separators=(",", ":"), allow_nan=False),
                            encoding="utf8")


def scores(frame):
    result = []
    for i in range(len(variants)):
        pred = frame[f"prediction_{i}"]
        values = [fn(frame.actual_0, pred) for fn in
                  (metrics.mae, metrics.wape, metrics.rmse, metrics.bias)]
        result.append([v if np.isfinite(v) else None for v in values])
    return {"n": len(frame), "values": result}


def candidates(slug, common, history):
    # Keep every saved prediction, including finite values outside the common sample
    parts = []
    for i, (method, setting) in enumerate(variants):
        base = ROOT / "data/forecasts" / method.lower()
        path = base / (f"{slug}_forecast.csv" if i == 0 else f"{slug}/{setting}.csv")
        frame = pd.read_csv(path, dtype={"STORE_NUM": str}).set_index(KEY)
        parts.append(frame[["actual", "prediction", "evaluable", "exclusion_reason"]]
                     .add_suffix(f"_{i}"))
    union = pd.concat(parts, axis=1).sort_index()
    union["common"] = union.index.isin(common.set_index(KEY).index)
    columns = ["WEEK_END_DATE", "forecast_origin", "common", "actual_0"]
    for i in range(len(parts)):
        col = union[f"actual_{i}"]
        if (col.notna() & union.actual_0.notna() & (col != union.actual_0)).any():
            raise ValueError(f"Different actuals in {slug}")
        union["actual_0"] = union.actual_0.fillna(col)
        columns.extend([f"prediction_{i}", f"evaluable_{i}", f"exclusion_reason_{i}"])
    rows = union.reset_index()
    # Restrict interactive views to saved one-week forecasts in the shared test period
    targets = history.loc[history.period.eq("test"),
                          ["CATEGORY", "STORE_NUM", "WEEK_END_DATE", "observed_units"]]
    rows = rows.merge(targets, on=["CATEGORY", "STORE_NUM", "WEEK_END_DATE"],
                      how="left", validate="one_to_one", indicator=True)
    age = pd.to_datetime(rows.WEEK_END_DATE) - pd.to_datetime(rows.forecast_origin)
    if rows._merge.ne("both").any() or age.ne(pd.Timedelta(weeks=1)).any():
        raise ValueError(f"Unmatched test week or origin in {slug}")
    if not np.allclose(rows.actual_0, rows.observed_units, rtol=0, atol=1e-8, equal_nan=True):
        raise ValueError(f"Processed and saved sales differ in {slug}")
    print(slug, "saved target weeks", rows.WEEK_END_DATE.min(), rows.WEEK_END_DATE.max(),
          "missing price shares", history.reduced_price_products_percentage.isna().sum())
    return len(rows), {k: records(g[columns]) for k, g in rows.groupby("STORE_NUM")}


def records(frame):
    return frame.astype(object).where(frame.notna(), None).values.tolist()


def timing(method, setting):
    path = ROOT / "colab/results" / f"{method.lower()}_timing.json"
    raw = json.loads(path.read_text())
    row = {"device": raw["device"]}
    for phase in ["validation", "test"]:
        row[phase] = raw[phase] if method == "Naive" else raw[phase][setting[-1].upper()]
    return row


flags = ["FEATURE", "DISPLAY", "TPR_ONLY"]
flag_counts = {flag: [0, 0, 0] for flag in flags}
combination_names = ["No indicators active", "Display only", "Flyer only", "Flyer and display", "Price reduction only", "Other or unknown"]
price_counts = {name: [0, 0, 0, 0] for name in combination_names}
for chunk in pd.read_csv(ROOT / "data/raw/transactions.csv", usecols=flags + ["PRICE", "BASE_PRICE"], chunksize=250000):
    for flag in flags:
        flag_counts[flag][0] += int(chunk[flag].eq(1).sum())
        flag_counts[flag][1] += int(chunk[flag].eq(0).sum())
        flag_counts[flag][2] += int((~chunk[flag].isin([0, 1])).sum())
    feature, display, tpr = (chunk[flag] for flag in flags)
    groups = np.select([
        feature.eq(0) & display.eq(0) & tpr.eq(0),
        feature.eq(0) & display.eq(1) & tpr.eq(0),
        feature.eq(1) & display.eq(0) & tpr.eq(0),
        feature.eq(1) & display.eq(1) & tpr.eq(0),
        feature.eq(0) & display.eq(0) & tpr.eq(1),
    ], combination_names[:5], default=combination_names[5])
    price, base = chunk.PRICE, chunk.BASE_PRICE
    price_group = np.select([price.isna() | base.isna(), price.lt(base), price.eq(base), price.gt(base)], [3, 0, 1, 2], default=3)
    counts = pd.crosstab(groups, price_group).reindex(index=combination_names, columns=range(4), fill_value=0)
    for name in combination_names:
        price_counts[name] = [a + int(b) for a, b in zip(price_counts[name], counts.loc[name])]
products = pd.read_csv(ROOT / "data/raw/products.csv", dtype={"UPC": str})
product_counts = products.groupby("CATEGORY")["UPC"].nunique().to_dict()
coverage = pd.read_csv(ROOT / "data/processed/store_coverage.csv", dtype={"STORE_NUM": str})
lookup = pd.read_csv(ROOT / "data/raw/stores.csv", dtype={"STORE_ID": str})
columns = ["STORE_ID", "STORE_NAME", "ADDRESS_CITY_NAME", "ADDRESS_STATE_PROV_CODE"]
locations = lookup[columns].drop_duplicates()
if locations.STORE_ID.duplicated().any() or locations.isna().any().any():
    raise ValueError("Ambiguous or missing store location")
metadata = {row.STORE_ID: {"name": row.STORE_NAME, "city": row.ADDRESS_CITY_NAME,
                            "state": row.ADDRESS_STATE_PROV_CODE}
            for row in locations.itertuples(index=False)}
categories, frames = [], []
for category in CATEGORIES:
    slug = category.lower().replace(" ", "_")
    history = load_category_data(ROOT, category, slug).sort_values(["STORE_NUM", "WEEK_END_DATE"])
    if not set(history.STORE_NUM).issubset(metadata):
        raise ValueError(f"Store location missing in {slug}")
    history["WEEK_END_DATE"] = history.WEEK_END_DATE.dt.strftime("%Y-%m-%d")
    calendar = history[["WEEK_END_DATE", "month", "week_of_year", "period"]].drop_duplicates()
    common, variants = common_category_forecasts(category, slug)
    frames.append(common)
    count, predictions = candidates(slug, common, history)
    totals = scores(common)
    stores = {k: scores(g) for k, g in common.groupby("STORE_NUM")}
    values = totals["values"]
    changes = [100 * (values[i][0] - values[i+1][0]) / values[i][0]
               if values[i][0] else None for i in (1, 3, 5)]
    categories.append(dict(name=category.title(), slug=slug, candidates=count,
                           scores=totals, stores=stores, changes=changes))
    write(f"{slug}.json", dict(
        calendar=records(calendar), fields=FIELDS,
        coverage=coverage[coverage.CATEGORY == category].drop(columns="CATEGORY").to_dict("records"),
        history={k: records(g.set_index("WEEK_END_DATE").reindex(calendar.WEEK_END_DATE)[FIELDS])
                 for k, g in history.groupby("STORE_NUM")},
        forecasts=predictions))
    print(category, count, len(common), count-len(common), len(stores),
          "WAPE", [round(v[1], 2) for v in values], "MAE reductions", np.round(changes, 1))

pooled = scores(pd.concat(frames))
equal = np.mean([[v[1] for v in c["scores"]["values"]] for c in categories], axis=0).tolist()
labels = [m if m == "Naive" else f"{m} {s[-1].upper()}" for m, s in variants]
write("summary.json", dict(categories=categories, pooled=pooled, equal=equal, locations=metadata,
                           product_counts=product_counts, promotion_counts=flag_counts, price_comparison=price_counts,
                           variants=labels, times=[timing(*v) for v in variants]))
total = sum(c["candidates"] for c in categories)
print("Candidates, common, excluded", total, pooled["n"], total-pooled["n"])
for label, row, mean in zip(labels, pooled["values"], equal):
    print(label, np.round(row, 2), round(mean, 2))
