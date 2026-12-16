"""Regenerate the inline backup charts from the aligned report forecasts."""
from pathlib import Path
import re
import sys
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from scripts.figures import common_category_forecasts

BLUE, ORANGE, GRAY = '#0057b8', '#b34400', '#30343b'
INK, GRID = '#17263b', '#d5e4e9'
variants = [('Naive', 'sales_only')] + [(m, s) for m in ('SARIMAX', 'XGBoost', 'Timestral') for s in ('setting_a', 'setting_b')]
categories = [('BAG SNACKS', 'bag_snacks', 'Bag Snacks'), ('COLD CEREAL', 'cold_cereal', 'Cold Cereal'), ('FROZEN PIZZA', 'frozen_pizza', 'Frozen Pizza'), ('ORAL HYGIENE PRODUCTS', 'oral_hygiene_products', 'Oral Hygiene')]
frames = [common_category_forecasts(name, slug)[0] for name, slug, _ in categories]

def text(x, y, value, size=17, anchor='start', color=INK, bold=False):
    return f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{anchor}" font-family="Arial, sans-serif" font-size="{size}" fill="{color}"' + (' font-weight="700"' if bold else '') + f'>{value}</text>'

svg = ['<svg class="backup-svg" data-chart="bias" viewBox="0 0 1120 400" role="img" aria-label="Mean forecast bias by method and setting across all four categories">']
left,right,zero=210,1030,620
for value in [-20,-15,-10,-5,0,5,10,15,20]:
    x=zero+value*(right-left)/40
    svg.append(f'<line x1="{x:.1f}" y1="55" x2="{x:.1f}" y2="305" stroke="{INK if value==0 else GRID}" stroke-width="{2 if value==0 else 1}"/>')
    svg.append(text(x,329,str(value),15,'middle'))
svg.append(text(410,33,'Underforecasting',17,'middle'))
svg.append(text(830,33,'Overforecasting',17,'middle'))
ys=[78,130,153,205,228,280,303]
for i, ((method, setting), y) in enumerate(zip(variants, ys)):
    bias=sum((f[f'prediction_{i}']-f.actual_0).sum() for f in frames)/sum(len(f) for f in frames)
    x=zero+bias*(right-left)/40
    color=GRAY if i==0 else BLUE if setting=='setting_a' else ORANGE
    svg.append(f'<rect x="{min(zero,x):.1f}" y="{y-9}" width="{abs(x-zero):.1f}" height="18" rx="3" fill="{color}"/>')
    svg.append(text(x+(8 if bias>=0 else -8),y+5,f'{bias:+.2f}',16,'start' if bias>=0 else 'end',color,True))
for label,y in [('Naive',83),('SARIMAX',147),('XGBoost',222),('Timestral',297)]: svg.append(text(190,y,label,18,'end',bold=True))
svg.append(text(620,366,'Mean forecast bias (units sold)',16,'middle'))
svg.append('</svg>')
bias_svg=''.join(svg)

svg=['<svg class="backup-svg" data-chart="store-mae" viewBox="0 0 1120 520" role="img" aria-label="Store-level MAE distributions by category, forecasting method and setting">']
labels=['Naive', 'SARIMAX', 'XGBoost', 'Timestral']
maxima=[70,300,100,35]
for panel,(frame,(_,_,title),limit) in enumerate(zip(frames,categories,maxima)):
    ox=(panel%2)*560; oy=(panel//2)*235; chart_left=ox+140; chart_width=390
    svg.append(text(chart_left+chart_width/2,oy+21,title,20,'middle',bold=True))
    ticks=[0,20,40,60] if limit==70 else [0,100,200,300] if limit==300 else [0,25,50,75,100] if limit==100 else [0,10,20,30]
    for tick in ticks:
        x=chart_left+tick/limit*chart_width
        svg.append(f'<line x1="{x:.1f}" y1="{oy+38}" x2="{x:.1f}" y2="{oy+181}" stroke="{GRID}"/>')
        svg.append(text(x,oy+199,str(tick),14,'middle'))
    for group, label in enumerate(labels):
        svg.append(text(chart_left-10,oy+54+group*38,label,16,'end'))
    for i in range(len(variants)):
        values=(frame[f'prediction_{i}']-frame.actual_0).abs().groupby(frame.STORE_NUM).mean().to_numpy()
        q1,med,q3=np.percentile(values,[25,50,75]); iqr=q3-q1
        low=values[values>=q1-1.5*iqr].min(); high=values[values<=q3+1.5*iqr].max()
        outliers=values[(values<low)|(values>high)]
        group=0 if i==0 else (i+1)//2
        y=oy+49+group*38+(0 if i==0 else -7 if i%2 else 7)
        pos=lambda v: chart_left+float(v)/limit*chart_width
        color=GRAY if i==0 else BLUE if i%2 else ORANGE
        svg.append(f'<line x1="{pos(low):.1f}" y1="{y}" x2="{pos(high):.1f}" y2="{y}" stroke="#627385" stroke-width="2"/>')
        svg.append(f'<line x1="{pos(low):.1f}" y1="{y-5}" x2="{pos(low):.1f}" y2="{y+5}" stroke="#627385"/><line x1="{pos(high):.1f}" y1="{y-5}" x2="{pos(high):.1f}" y2="{y+5}" stroke="#627385"/>')
        svg.append(f'<rect x="{pos(q1):.1f}" y="{y-6}" width="{pos(q3)-pos(q1):.1f}" height="12" rx="2" fill="{color}"/><line x1="{pos(med):.1f}" y1="{y-6}" x2="{pos(med):.1f}" y2="{y+6}" stroke="white" stroke-width="2"/>')
        for value in outliers: svg.append(f'<circle cx="{pos(value):.1f}" cy="{y}" r="2.5" fill="white" stroke="#627385"/>')
svg.append(text(560,478,'Store-level MAE (units sold)',16,'middle'));svg.append('</svg>')
store_svg=''.join(svg)
path=ROOT/'presentation'/'presentation.html'; html=path.read_text(encoding='utf-8')
for name, replacement, png in [('bias',bias_svg,'backup_bias.png'),('store-mae',store_svg,'backup_store_mae.png')]:
    pattern=rf'<svg class="backup-svg" data-chart="{name}".*?</svg>|<img src="{re.escape(png)}"[^>]*>'
    html,n=re.subn(pattern,lambda _: replacement,html,flags=re.DOTALL)
    if n!=1: raise RuntimeError(f'Expected one {name} chart, found {n}')
path.write_text(html,encoding='utf-8')
