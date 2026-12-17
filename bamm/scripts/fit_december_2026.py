"""GP thresholds for the Feb/March 2025 and December 2026 lactate tests.

usage: python3 fit_december_2026.py "Lactate - data.csv" > ../data/december_2026.js   (run from bamm/scripts)
AeT: HR where the GP curve stays above the baseline (95th pct of a normal fit to readings < 110 bpm, pooled
across every test so one sparse test cannot set it).
LT: same for 4 mmol/L.
GP draws are made monotone by projection (isotonic regression of each draw; Lin & Dunson 2014,
"Bayesian monotone regression using Gaussian process projection"), within the measured HR range only.
"""
import json
import sys

import numpy as np
import pandas as pd
from scipy.stats import norm
from sklearn.isotonic import isotonic_regression

from fit_compare import gp_curves
from fit_simpler_lactate import GRID, density, summ

# The CSV has no HR for 2026-12-16. Values come from Garmin activity 25416398125
# (garmin-periphery: mean run_hr over the last 30 s of each stage, i.e. at the blood draw;
# stage speeds from scripts/alpha1_curve.py RUNS). Pre-warmup is the ambient monitor
# just before the start. The 7.5 mph stage has no lactate reading.
DEC_HR = [77, 108.5, 137.0, 142.2, 149.3, 156.4, 157.8, 163.4, 168.7, 172.1, 180.1]

df = pd.read_csv(sys.argv[1]).dropna(subset=["lactate_mmolpl"])
dec = df["date"] == "2026-12-16"
assert dec.sum() == len(DEC_HR), "Dec 2026 rows changed; update DEC_HR"
df.loc[dec, "heart_rate_bpm"] = DEC_HR

low = df.loc[df["heart_rate_bpm"] < 110, "lactate_mmolpl"]
base = norm.ppf(0.95, low.mean(), low.std(ddof=1))
print(f"baseline {base:.2f} mmol/L from {len(low)} readings", file=sys.stderr)

out = {"density": {}, "summary": {}, "baseline": base}
for test, q in [("Feb/March", "'2025-02-01' < date < '2025-04-01'"), ("Dec 2026", "date == '2026-12-16'")]:
    d = df.query(q)
    x, y = d["heart_rate_bpm"].to_numpy(float), d["lactate_mmolpl"].to_numpy(float)
    inr = (GRID >= x.min()) & (GRID <= x.max())
    curves = gp_curves(x, y)[:, inr]
    curves = np.array([isotonic_regression(c) for c in curves])
    for th, lv in [("AeT", base), ("LT", 4.0)]:
        # monotone, so the sustained crossing is just the first one; GRID[inr] offsets the index
        above = curves > lv
        v, frac = GRID[inr][above.argmax(axis=1)[above.any(axis=1)]], above.any(axis=1).mean()
        print(f"{test} {th} ({lv:.2f} mmol/L) reached in {frac:.1%} of draws: {summ(v)}", file=sys.stderr)
        out["density"][f"{th} {test}"] = density(v)
        out["summary"][f"{th} {test}"] = summ(v)
    if test == "Dec 2026":
        g = GRID[inr]
        out["points"] = [{"x": a, "y": b} for a, b in zip(x, y)]
        out["median_curve"] = [{"x": a, "y": b} for a, b in zip(g, np.median(curves, axis=0))]
        out["sample_curves"] = [[{"x": a, "y": b} for a, b in zip(g[::4], c[::4])] for c in curves[:30]]

print("const december_2026 = " + json.dumps(out) + ";")
