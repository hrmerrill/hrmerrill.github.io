"""Exponential-curve thresholds for the Feb/March 2025 and December 2026 lactate tests.

usage: python3 fit_december_2026.py "Lactate - data.csv" > ../data/december_2026.js   (run from bamm/scripts)
AeT: HR where the GP curve stays above the baseline (95th pct of a normal fit to readings < 110 bpm, pooled
across every test so one sparse test cannot set it).
LT: same for 4 mmol/L.
Curve: the Bayesian exponential from fit_model_selection.py (same priors for both tests), so the only
difference between tests is the data. Thresholds are exact crossings, kept within each test's measured HR range.
"""
import json
import sys

import numpy as np
import pandas as pd
import pymc as pm
from scipy.stats import norm

from fit_model_selection import exponential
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
    with exponential(x, y, np.ones(len(x), bool)):
        post = pm.sample(2000, tune=2000, chains=4, cores=1, target_accept=0.99, random_seed=0, progressbar=False).posterior
    a, k, h = (post[v].values.ravel()[:, None] for v in "akh")
    curves = a + np.exp(k * (GRID[inr] - h))
    for th, lv in [("AeT", base), ("LT", 4.0)]:
        # exact crossing of a + exp(k (HR - h)) = lv, kept only within the measured HR range
        hr = (h + np.log(np.clip(lv - a, 1e-12, None)) / k).ravel()
        ok = (lv > a.ravel()) & (hr >= x.min()) & (hr <= x.max())
        v, frac = hr[ok], ok.mean()
        print(f"{test} {th} ({lv:.2f} mmol/L) reached in {frac:.1%} of draws: {summ(v)}", file=sys.stderr)
        out["density"][f"{th} {test}"] = density(v, step=0.1)  # LT posteriors are ~2 bpm wide
        out["summary"][f"{th} {test}"] = summ(v)
    if test == "Dec 2026":
        g = GRID[inr]
        out["points"] = [{"x": a, "y": b} for a, b in zip(x, y)]
        out["median_curve"] = [{"x": a, "y": b} for a, b in zip(g, np.median(curves, axis=0))]
        out["sample_curves"] = [[{"x": a, "y": b} for a, b in zip(g[::4], c[::4])] for c in curves[:30]]

print("const december_2026 = " + json.dumps(out) + ";")
