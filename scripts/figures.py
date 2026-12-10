"""Shared forecast plots, report figure generation, and accessibility previews."""

import argparse
from pathlib import Path

import matplotlib
if __name__ == "__main__":
    matplotlib.use("Agg")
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


ROOT = Path(__file__).resolve().parents[1]
FIGURES = ROOT / 'latex' / 'technical-report_files'
OUTPUT = ROOT / 'accessibility-audit'
NAMES = ['forecast_bias_overall', 'wape_by_category', 'accuracy_runtime',
         'store_mae_distribution', 'commercial_input_mae_matrix']
PALETTE = {'Setting A': '#205C91', 'Setting B': '#C65D26', 'Naive': '#87919C',
           'Validation': '#4F46E5', 'Test': '#0F766E',
           'Worsening': '#A6324B', 'Improvement': '#216B91',
           'Text': '#172033', 'White': '#FFFFFF', 'Connector': '#9CA3AF'}


def linear(rgb):
    return np.where(rgb <= .04045, rgb / 12.92, ((rgb + .055) / 1.055) ** 2.4)


def encoded(rgb):
    rgb = np.clip(rgb, 0, 1)
    return np.where(rgb <= .0031308, 12.92 * rgb, 1.055 * rgb ** (1 / 2.4) - .055)


def simulate(rgb, kind):
    light = linear(rgb)
    if kind == 'Grayscale':
        gray = light @ np.array([.2126, .7152, .0722])
        return encoded(np.repeat(gray[..., None], 3, axis=-1))
    from colorspacious.cvd import machado_et_al_2009_matrix
    matrix = machado_et_al_2009_matrix(kind.lower(), 100)
    return encoded(light @ matrix.T)


def luminance(color):
    rgb = np.array([int(color[i:i+2], 16) / 255 for i in (1, 3, 5)])
    return float(linear(rgb) @ np.array([.2126, .7152, .0722]))


def contrast(first, second):
    lo, hi = sorted((luminance(first), luminance(second)))
    return (hi + .05) / (lo + .05)


def audit_figures():
    from PIL import Image, ImageDraw, ImageFont
    OUTPUT.mkdir(exist_ok=True)
    try:
        font = ImageFont.truetype('arial.ttf', 20)
    except OSError:
        font = ImageFont.load_default()
    for name in NAMES:
        original = Image.open(FIGURES / (name + '.png')).convert('RGB')
        original.thumbnail((1200, 1000), Image.Resampling.LANCZOS)
        array = np.asarray(original, dtype=np.float32) / 255
        versions = [('Normal', original)]
        for label, kind in [('Protanopia', 'protanomaly'), ('Deuteranopia', 'deuteranomaly'),
                            ('Tritanopia', 'tritanomaly'), ('Grayscale', 'Grayscale')]:
            transformed = (simulate(array, kind) * 255 + .5).astype(np.uint8)
            versions.append((label, Image.fromarray(transformed)))
        w, h = original.size
        sheet = Image.new('RGB', (w * 2 + 60, (h + 55) * 3 + 20), 'white')
        draw = ImageDraw.Draw(sheet)
        for index, (label, image) in enumerate(versions):
            x, y = 20 + (index % 2) * (w + 20), 15 + (index // 2) * (h + 55)
            draw.text((x, y), label, fill='#172033', font=font)
            sheet.paste(image, (x, y + 30))
        sheet.save(OUTPUT / (name + '_contact.png'))
    rows = ['# Color contrast measurements', '', 'Ratios are computed from the specified sRGB colors using relative luminance.', '', '| Element | Against | Ratio |', '| --- | --- | ---: |']
    pairs = [(key, 'White') for key in PALETTE if key not in ('White', 'Connector')]
    pairs += [('Setting A', 'Setting B'), ('Validation', 'Test'), ('Worsening', 'Improvement'),
              ('White', 'Setting A'), ('White', 'Setting B'), ('Text', 'Naive'),
              ('Worsening', 'White'), ('Improvement', 'White')]
    for first, second in pairs:
        rows.append(f'| {first} | {second} | {contrast(PALETTE[first], PALETTE[second]):.2f}:1 |')
    (OUTPUT / 'contrast.md').write_text('\n'.join(rows) + '\n', encoding='utf-8')




def common_category_forecasts(category, slug):
    """Align evaluable forecasts from all seven variants on common test weeks."""
    import pandas as pd

    root = ROOT
    variants = [('Naive', 'sales_only')] + [(method, setting) for method in ('SARIMAX', 'XGBoost', 'Timestral') for setting in ('setting_a', 'setting_b')]
    keys = ['CATEGORY', 'STORE_NUM', 'WEEK_END_DATE', 'forecast_origin', 'period']
    merged = None
    for i, (method, setting) in enumerate(variants):
        base = root / 'data' / 'forecasts' / method.lower()
        path = base / f'{slug}_forecast.csv' if method == 'Naive' else base / slug / f'{setting}.csv'
        frame = pd.read_csv(path, dtype={'STORE_NUM': str})
        if not frame.CATEGORY.eq(category).all() or not frame.period.eq('test').all() or frame.duplicated(keys).any():
            raise ValueError(f'Unexpected forecast rows in {path}')
        frame = frame.loc[frame.evaluable.astype(str).str.lower().eq('true') & np.isfinite(frame.actual) & np.isfinite(frame.prediction), keys + ['actual', 'prediction']]
        frame = frame.rename(columns={'actual': f'actual_{i}', 'prediction': f'prediction_{i}'})
        merged = frame if merged is None else merged.merge(frame, on=keys, validate='one_to_one')
    actual = merged.actual_0
    if actual.sum() <= 0 or any(not np.allclose(actual, merged[f'actual_{i}'], rtol=0, atol=1e-8) for i in range(1, len(variants))):
        raise ValueError(f'Invalid or inconsistent actual sales for {category}')
    return merged, variants


def generate_category_wape():
    from matplotlib.patches import Patch

    root = ROOT
    categories = {'BAG SNACKS': 'bag_snacks', 'COLD CEREAL': 'cold_cereal',
                  'FROZEN PIZZA': 'frozen_pizza', 'ORAL HYGIENE PRODUCTS': 'oral_hygiene_products'}
    colors = {'sales_only': '#8793a1', 'setting_a': '#1f5a91', 'setting_b': '#c65b20'}
    fig, axes = plt.subplots(2, 2, figsize=(12, 8), sharex=True)
    for ax, (category, slug) in zip(axes.flat, categories.items()):
        merged, variants = common_category_forecasts(category, slug)
        actual = merged.actual_0
        scores = [100 * (merged[f'prediction_{i}'] - actual).abs().sum() / actual.sum() for i in range(len(variants))]
        print(category, len(merged), ', '.join(f'{m} {s}: {v:.2f}%' for (m, s), v in zip(variants, scores)))
        for i, ((method, setting), value) in enumerate(zip(variants, scores)):
            y = 0 if i == 0 else (i + 1) // 2 + (-0.15 if setting == 'setting_a' else 0.15)
            ax.barh(y, value, height=0.27, color=colors[setting])
            ax.text(value + 0.25, y, f'{value:.2f}', va='center', fontsize=8, fontweight='bold' if value == min(scores) else 'normal', color='#172033')
        ax.set_yticks(range(4), ['Naive', 'SARIMAX', 'XGBoost', 'Timestral'])
        ax.invert_yaxis()
        ax.set_title(category.title(), loc='left', fontweight='bold', fontsize=10, color='#172033')
        ax.grid(axis='x', color='#e8edf2')
        ax.set_axisbelow(True)
        ax.spines[['top', 'right', 'left']].set_visible(False)
        ax.spines['bottom'].set_color('#cbd5e1')
        ax.tick_params(axis='both', length=0, labelsize=8, colors='#475569')
    maximum = max(ax.get_xlim()[1] for ax in axes.flat)
    for ax in axes.flat:
        ax.set_xlim(0, maximum * 1.08)
        ax.tick_params(labelbottom=True)
    fig.suptitle('Forecast accuracy by product category', fontsize=15, fontweight='bold', color='#172033')
    fig.supxlabel('WAPE (%)', y=0.08, fontsize=10, color='#334155')
    fig.legend(handles=[Patch(color=colors[k], label=l) for k, l in [('sales_only', 'Naive'), ('setting_a', 'Setting A'), ('setting_b', 'Setting B')]], loc='lower center', ncol=3, frameon=False, bbox_to_anchor=(0.5, 0.02), fontsize=9)
    fig.subplots_adjust(left=0.12, right=0.96, top=0.88, bottom=0.16, hspace=0.48, wspace=0.35)
    fig.savefig(root / 'latex' / 'technical-report_files' / 'wape_by_category.png', dpi=300, facecolor='white')


def generate_commercial_matrix():
    """Show percentage MAE reduction from setting A to setting B."""
    from matplotlib.colors import LinearSegmentedColormap, TwoSlopeNorm

    categories = [('Bag snacks', 'BAG SNACKS', 'bag_snacks'),
                  ('Cold cereal', 'COLD CEREAL', 'cold_cereal'),
                  ('Frozen pizza', 'FROZEN PIZZA', 'frozen_pizza'),
                  ('Oral hygiene products', 'ORAL HYGIENE PRODUCTS', 'oral_hygiene_products')]
    values = []
    for label, category, slug in categories:
        frame, variants = common_category_forecasts(category, slug)
        mae = {variant: (frame[f'prediction_{i}'] - frame.actual_0).abs().mean()
               for i, variant in enumerate(variants)}
        row = []
        for method in ('SARIMAX', 'XGBoost', 'Timestral'):
            a, b = mae[method, 'setting_a'], mae[method, 'setting_b']
            row.append(100 * (a - b) / a if a else np.nan)
        values.append(row)
        print(label, ', '.join(f'{v:+.1f}%' for v in row))
    values = np.asarray(values)
    limit = max(np.nanmax(np.abs(values)), 1)
    cmap = LinearSegmentedColormap.from_list('red_white_blue', ['#a6324b', '#f7f8fa', '#216b91'])
    fig, ax = plt.subplots(figsize=(10.5, 5.2))
    image = ax.imshow(values, cmap=cmap, norm=TwoSlopeNorm(vmin=-limit, vcenter=0, vmax=limit), aspect='auto')
    for (row, col), value in np.ndenumerate(values):
        ax.text(col, row, f'{value:+.1f}%' if np.isfinite(value) else 'N/A', ha='center', va='center',
                fontsize=14, fontweight='bold', color='white' if abs(value) / limit > 0.55 else '#172033')
    ax.set_xticks(range(3), ['SARIMAX', 'XGBoost', 'Timestral'], fontsize=11, fontweight='bold')
    ax.set_yticks(range(4), [item[0] for item in categories], fontsize=11, fontweight='bold')
    ax.xaxis.tick_top()
    ax.tick_params(length=0, pad=10)
    ax.set_xticks(np.arange(-.5, 3, 1), minor=True)
    ax.set_yticks(np.arange(-.5, 4, 1), minor=True)
    ax.grid(which='minor', color='white', linewidth=4)
    ax.tick_params(which='minor', length=0)
    for spine in ax.spines.values():
        spine.set_visible(False)
    fig.suptitle('Impact of price and promotion information', fontsize=15, fontweight='bold', color='#172033')
    colorbar = fig.colorbar(image, ax=ax, orientation='vertical', fraction=0.045, pad=0.07, aspect=20)
    colorbar.set_label('MAE reduction from setting A to B (%)', fontsize=10)
    fig.subplots_adjust(left=0.24, right=0.88, top=0.80, bottom=0.12)
    fig.savefig(FIGURES / 'commercial_input_mae_matrix.png', dpi=300, facecolor='white')


def generate_accuracy_runtime():
    """Plot mean category WAPE against recorded test procedure duration."""
    import json
    from matplotlib.ticker import FuncFormatter
    categories = [('BAG SNACKS', 'bag_snacks'), ('COLD CEREAL', 'cold_cereal'),
                  ('FROZEN PIZZA', 'frozen_pizza'), ('ORAL HYGIENE PRODUCTS', 'oral_hygiene_products')]
    chosen = [('Naive', 'sales_only')] + [(method, setting)
              for method in ('SARIMAX', 'XGBoost', 'Timestral')
              for setting in ('setting_a', 'setting_b')]
    values = {variant: [] for variant in chosen}
    for category, slug in categories:
        frame, variants = common_category_forecasts(category, slug)
        denominator = frame.actual_0.sum()
        for variant in chosen:
            prediction = frame[f'prediction_{variants.index(variant)}']
            values[variant].append(100 * (prediction - frame.actual_0).abs().sum() / denominator)
    colors = {'Naive': '#8793a1', 'SARIMAX': '#c87539', 'XGBoost': '#197d75', 'Timestral': '#1f5a91'}
    offsets = {('Naive', 'sales_only'): (10, 8), ('SARIMAX', 'setting_a'): (-12, 7),
               ('SARIMAX', 'setting_b'): (-12, -14), ('XGBoost', 'setting_a'): (-12, 7),
               ('XGBoost', 'setting_b'): (-12, -14), ('Timestral', 'setting_a'): (10, 7),
               ('Timestral', 'setting_b'): (10, -14)}
    fig, (validation_ax, ax) = plt.subplots(1, 2, figsize=(15, 5.5), gridspec_kw={'width_ratios': [1, 1.65]})
    setting_colors = {'A': '#397aa0', 'B': '#c87539'}
    methods = ('Naive', 'SARIMAX', 'XGBoost', 'Timestral')
    for i, method in enumerate(methods):
        with (ROOT / 'colab' / 'results' / f'{method.lower()}_timing.json').open() as source:
            timing = json.load(source)
        variants = [('Naive', timing['validation']['elapsed_seconds'], 0)] if method == 'Naive' else [
            (setting, timing['validation'][setting]['elapsed_seconds'], offset)
            for setting, offset in (('A', -0.18), ('B', 0.18))]
        for setting, duration, offset in variants:
            color = '#8793a1' if setting == 'Naive' else setting_colors[setting]
            validation_ax.barh(i + offset, duration - 0.1, left=0.1, height=0.28, color=color, zorder=3)
            validation_ax.annotate(f'{duration:.2f} s', (duration, i + offset), xytext=(5, 0),
                                   textcoords='offset points', va='center', fontsize=8, color=color)
    from matplotlib.patches import Patch
    validation_ax.legend(handles=[Patch(color=setting_colors['A'], label='Setting A'),
                                  Patch(color=setting_colors['B'], label='Setting B')],
                         loc='upper right', frameon=False, fontsize=8)
    validation_ax.set_xscale('log')
    validation_ax.xaxis.set_major_formatter(FuncFormatter(lambda value, _: f'{value:g}'))
    validation_ax.set_xlim(0.1, 20000)
    validation_ax.set_yticks(range(len(methods)), methods)
    validation_ax.invert_yaxis()
    validation_ax.set_xlabel('Time (s)')
    validation_ax.set_title('Training and validation time', fontweight='bold', color='#172033', pad=16)
    validation_ax.grid(axis='x', which='major', color='#e2e8f0')
    validation_ax.spines[['top', 'right']].set_visible(False)
    validation_ax.tick_params(colors='#475569', axis='y', length=0)
    for method, setting in chosen:
        with (ROOT / 'colab' / 'results' / f'{method.lower()}_timing.json').open() as source:
            timing = json.load(source)
        duration = timing['test']['elapsed_seconds'] if method == 'Naive' else timing['test'][setting[-1].upper()]['elapsed_seconds']
        wape = np.mean(values[method, setting])
        label = method if method == 'Naive' else method + (' A' if setting == 'setting_a' else ' B')
        device = timing['device'].upper()
        ax.scatter(duration, wape, s=90, marker='o' if setting != 'setting_a' else 'D', color=colors[method], zorder=3)
        dx, dy = offsets[method, setting]
        ax.annotate(label, (duration, wape), xytext=(dx, dy), textcoords='offset points',
                    ha='left' if dx > 0 else 'right', fontsize=10, color=colors[method], fontweight='bold')
        print(f'{label}: {duration:.2f} s, mean category WAPE {wape:.2f}% ({device})')
    ax.set_xscale('log')
    ax.xaxis.set_major_formatter(FuncFormatter(lambda value, _: f'{value:g}'))
    ax.set_xlim(0.15, 1100)
    ax.set_ylim(15.5, 25)
    ax.set_xlabel('Time (s)')
    ax.set_ylabel('Mean category WAPE (%)')
    ax.set_title('Test accuracy and time', fontweight='bold', color='#172033', pad=16)
    ax.grid(which='major', color='#e2e8f0')
    ax.spines[['top', 'right']].set_visible(False)
    ax.tick_params(colors='#475569')
    fig.tight_layout(w_pad=4.5)
    fig.savefig(FIGURES / 'accuracy_runtime.png', dpi=300, facecolor='white')


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("wape", "commercial-matrix", "accuracy-runtime", "audit"), help="Generate the category WAPE figure or accessibility previews")
    args = parser.parse_args()
    if args.action == "wape":
        generate_category_wape()
    elif args.action == "commercial-matrix":
        generate_commercial_matrix()
    elif args.action == "accuracy-runtime":
        generate_accuracy_runtime()
    else:
        audit_figures()
