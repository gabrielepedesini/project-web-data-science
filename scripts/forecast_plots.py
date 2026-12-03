"""Store-level forecast metric plots shared by model notebooks."""

import matplotlib.pyplot as plt
import numpy as np

CATEGORIES = ["BAG SNACKS", "COLD CEREAL", "FROZEN PIZZA", "ORAL HYGIENE PRODUCTS"]
COLORS = {"Naive": "#397aa0", "A": "#397aa0", "B": "#c87539"}


def plot_store_metric(store_results, metric):
    """Show one store-level metric separately for each category and setting."""
    labels = {"mae": "MAE (units)", "wape": "WAPE (%)", "rmse": "RMSE (units)", "bias": "Bias (units)"}
    settings = [s for s in ("Naive", "A", "B") if s in set(store_results.setting)]
    fig, axes = plt.subplots(2, 2, figsize=(13, 8), constrained_layout=True)
    for ax, category in zip(axes.flat, CATEGORIES):
        rows = store_results.loc[store_results.CATEGORY.eq(category)]
        if metric == "mae":
            arrays = [rows.loc[rows.setting.eq(s), metric].dropna().to_numpy() for s in settings]
            for i, (setting, values) in enumerate(zip(settings, arrays), 1):
                if len(values):
                    ax.boxplot(values, positions=[i], orientation="horizontal", patch_artist=True, boxprops={"facecolor": COLORS[setting]}, medianprops={"color": "black"})
            ax.set_yticks(range(1, len(settings) + 1), settings)
        elif metric == "wape":
            for setting in settings:
                values = rows.loc[rows.setting.eq(setting), metric].dropna()
                if not values.empty:
                    ax.hist(values, bins=15, color=COLORS[setting], alpha=0.55, label=setting)
            if not rows.empty:
                ax.legend()
            ax.set_ylabel("Number of stores")
        elif metric == "rmse":
            rng = np.random.default_rng(42)
            for i, setting in enumerate(settings, 1):
                values = rows.loc[rows.setting.eq(setting), metric].dropna().to_numpy()
                if len(values) > 1 and np.ptp(values) > 0:
                    violin = ax.violinplot(values, positions=[i], showextrema=False)
                    for body in violin["bodies"]:
                        body.set_facecolor(COLORS[setting])
                        body.set_alpha(0.5)
                if len(values):
                    ax.scatter(i + rng.uniform(-0.08, 0.08, len(values)), values, s=12, alpha=0.55, color=COLORS[setting])
            ax.set_xticks(range(1, len(settings) + 1), settings)
            ax.set_ylabel(labels[metric])
        else:
            width = 0.8 / max(len(settings), 1)
            for i, setting in enumerate(settings):
                values = rows.loc[rows.setting.eq(setting), metric].dropna().sort_values().to_numpy()
                if len(values):
                    positions = np.arange(1, len(values) + 1) + (i - (len(settings) - 1) / 2) * width
                    ax.bar(positions, values, width=width, alpha=0.7, color=COLORS[setting], label=setting)
            ax.axhline(0, color="black", linewidth=0.8)
            if not rows.empty:
                ax.legend()
            ax.set_xlabel("Stores ordered by bias")
            ax.set_ylabel(labels[metric])
        ax.set_title(category)
        if metric in ("mae", "wape"):
            ax.set_xlabel(labels[metric])
        ax.grid(alpha=0.2)
    fig.suptitle(f"Test {metric.upper()} across stores", fontsize=14)
    plt.show()
