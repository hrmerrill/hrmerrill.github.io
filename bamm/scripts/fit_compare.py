"""Threshold estimates for every (model, criterion, test) combination.

usage: python3 fit_compare.py > ../data/compare.js   (run from bamm/scripts)
Models: GP (scikit-learn, RBF + white noise) and the piecewise fit from fit_simpler_lactate.py.
"""
import json
import re

import numpy as np
from scipy.stats import norm
from sklearn.gaussian_process import GaussianProcessRegressor
from sklearn.gaussian_process.kernels import RBF, ConstantKernel, WhiteKernel

from fit_simpler_lactate import GRID, curve, sample, summ


def gp_curves(x, y, n=2000):
    k = ConstantKernel() * RBF(20.0, (5.0, 200.0)) + WhiteKernel(0.1)
    gp = GaussianProcessRegressor(k, normalize_y=True, random_state=0).fit(x[:, None], y)
    gp.kernel_ = gp.kernel_.k1  # drop the noise term: sample the latent curve, not noisy readings
    return gp.sample_y(GRID[:, None], n, random_state=0).T


def sustained_crossing(curves, level, xmax):
    # HR after which the curve stays above level (up to the highest measured HR);
    # a plain first crossing picks up GP wiggles around low-HR readings near the level
    above = curves[:, GRID <= xmax] > level
    ok = above[:, -1]
    idx = above.shape[1] - np.argmax(~above[:, ::-1], axis=1)
    idx[above.all(axis=1)] = 0
    return GRID[idx[ok]], ok.mean()


if __name__ == "__main__":
    # ponytail: data scraped from the page's own data files since the CSV lives outside the repo
    jan = np.array(re.findall(r'"x":([\d.]+),"y":([\d.]+)', open("../data/samples.js").read()), float).T
    febmar = np.array(re.findall(r'"x": ([\d.]+), "y": ([\d.]+), "date"', open("../data/simpler_lactate.js").read()), float).T

    rows = []
    for test, (x, y), flat in [("January", jan, True), ("Feb/March", febmar, False)]:
        low = y[x < 110]
        base = norm.ppf(0.95, low.mean(), low.std(ddof=1))  # same definition per test, so values differ
        S = sample(x, y, prior=None) if flat else sample(x, y)  # Jan: flat, Feb/Mar: Jan-derived prior
        pw = np.array([curve(t, GRID) for t in S])
        for model, curves in [("GP", gp_curves(x, y)), ("piecewise", pw)]:
            for th, crit, lv in [(1, "baseline", base), (1, "2 mmol/L", 2.0), (2, "4 mmol/L", 4.0)]:
                v, frac = sustained_crossing(curves, lv, x.max())
                rows.append({"threshold": th, "model": model, "criterion": crit, "test": test, "level": lv, "reached": frac, **summ(v)})
        for th in (1, 2):
            rows.append({"threshold": th, "model": "piecewise", "criterion": "changepoint", "test": test, "reached": 1.0, **summ(S[:, 3 + th])})

    print("const compare = " + json.dumps(rows) + ";")
