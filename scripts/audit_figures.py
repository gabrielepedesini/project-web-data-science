"""Create color-vision previews and contrast measurements for report figures."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from colorspacious.cvd import machado_et_al_2009_matrix

ROOT = Path(__file__).resolve().parents[1]
FIGURES = ROOT / 'latex-draft' / 'technical-report_files'
OUTPUT = ROOT / 'accessibility-audit'
NAMES = ['forecast_bias_overall', 'mae_by_category', 'runtime_by_model',
         'store_mae_distribution', 'commercial_input_mae_difference']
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
    matrix = machado_et_al_2009_matrix(kind.lower(), 100)
    return encoded(light @ matrix.T)


def luminance(color):
    rgb = np.array([int(color[i:i+2], 16) / 255 for i in (1, 3, 5)])
    return float(linear(rgb) @ np.array([.2126, .7152, .0722]))


def contrast(first, second):
    lo, hi = sorted((luminance(first), luminance(second)))
    return (hi + .05) / (lo + .05)


def main():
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


if __name__ == '__main__':
    main()
