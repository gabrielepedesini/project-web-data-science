"""Load prepared category data and assign chronological periods."""

from pathlib import Path

import pandas as pd


def load_category_data(root, category, slug, columns=None):
    path = Path(root) / "data" / "processed" / f"{slug}.csv"
    frame = pd.read_csv(path, dtype={"STORE_NUM": "string"}, parse_dates=["WEEK_END_DATE"])
    if frame.empty or not frame.CATEGORY.eq(category).all():
        raise ValueError(f"Missing or incorrect category data: {path}")
    dates = pd.DatetimeIndex(sorted(frame.WEEK_END_DATE.dropna().unique()))
    if len(dates) != 156 or not dates.to_series().diff().dropna().eq(pd.Timedelta(weeks=1)).all():
        raise ValueError(f"Expected 156 consecutive weekly dates: {path}")
    split = pd.DataFrame({"WEEK_END_DATE": dates, "period": ["train"] * 104 + ["validation"] * 26 + ["test"] * 26})
    if columns is not None:
        missing = sorted(set(columns) - set(frame.columns))
        if missing:
            raise ValueError(f"Missing required columns in {path}: {missing}")
        frame = frame[columns].copy()
    return frame.merge(split, on="WEEK_END_DATE", how="left", validate="many_to_one")
