"""Bayesian two-changepoint piecewise-linear fit of lactate vs heart rate.

usage: python3 fit_simpler_lactate.py "Lactate - data.csv" > ../data/simpler_lactate.js
Sampler: affine-invariant ensemble (stretch move), flat priors (except N(122.4, 5.9) on the first breakpoint), Gaussian noise.
"""
import json
import sys

import numpy as np
import pandas as pd
from scipy.stats import gaussian_kde, norm

# moments of the AeT posterior (aet_kde) from blood_lactate_test.html
AET_MEAN, AET_SD = 122.4, 5.9
GRID = np.arange(60.0, 200.5, 0.5)


def curve(t, xs):
    a, s1, s2, s3, b1, b2 = t[:6]
    # continuous piecewise linear, value a at b1, slopes s1/s2/s3
    return (
        a
        + s1 * (np.minimum(xs, b1) - b1)
        + s2 * (np.clip(xs, b1, b2) - b1)
        + s3 * (np.maximum(xs, b2) - b2)
    )


def log_post(t, x, y, prior):
    a, s1, s2, s3, b1, b2, ls = t
    if not (0 < a < 3 and -0.1 < s1 <= s2 <= s3 < 1 and 90 < b1 < b2 - 5 < 185
            and -3 < ls < 1):  # fmt: skip
        return -np.inf
    prior_b1 = norm.logpdf(b1, *prior) if prior else 0.0  # None = flat
    return prior_b1 + norm.logpdf(y, curve(t, x), np.exp(ls)).sum()


def sample(x, y, prior=(AET_MEAN, AET_SD), rng=None):
    rng = rng or np.random.default_rng(0)
    # ponytail: ensemble sampler in numpy rather than adding emcee/pymc as dependencies
    n_w, n_steps, burn = 64, 8000, 3000
    start = np.array([1.1, 0.0, 0.03, 0.2, 130, 165, np.log(0.3)])
    w = start + rng.normal(size=(n_w, 7)) * [0.1, 0.002, 0.002, 0.01, 3, 3, 0.1]
    lp = np.array([log_post(t, x, y, prior) for t in w])
    chain = []
    for step in range(n_steps):
        for half in (0, 1):
            idx = np.arange(half, n_w, 2)
            oth = w[np.arange(1 - half, n_w, 2)]
            z = ((rng.random(len(idx)) + 1) ** 2) / 2  # stretch scale, a=2
            partner = oth[rng.integers(len(oth), size=len(idx))]
            prop = partner + z[:, None] * (w[idx] - partner)
            new = np.array([log_post(t, x, y, prior) for t in prop])
            acc = np.log(rng.random(len(idx))) < new - lp[idx] + 6 * np.log(z)  # d-1 = 6
            w[idx[acc]], lp[idx[acc]] = prop[acc], new[acc]
        if step >= burn and step % 10 == 0:
            chain.append(w.copy())
    return np.concatenate(chain)


def first_crossing(curves, level):
    above = curves > level
    ok = above.any(axis=1)
    return GRID[above.argmax(axis=1)][ok], ok.mean()


def density(v, step=1.0):
    g = np.arange(100.0, 200.0 + step / 2, step)
    d = gaussian_kde(v)(g)
    keep = d > 1e-6 * d.max() if step < 1 else np.ones(len(g), bool)  # fine grids: drop flat tails to keep files small
    return [{"x": round(float(a), 2), "y": float(b)} for a, b in zip(g[keep], d[keep])]


def summ(v):
    return {"median": float(np.median(v)), "lo": float(np.quantile(v, 0.05)), "hi": float(np.quantile(v, 0.95))}


if __name__ == "__main__":
    rng = np.random.default_rng(0)
    df = pd.read_csv(sys.argv[1]).query("date > '2025-02-01'")
    x, y = df["heart_rate_bpm"].to_numpy(float), df["lactate_mmolpl"].to_numpy(float)
    S = sample(x, y, rng=rng)
    print(f"// {len(S)} draws", file=sys.stderr)

    levels = {"2": 2.0, "4": 4.0}
    low = y[x < 110]
    levels["baseline"] = norm.ppf(0.95, low.mean(), low.std(ddof=1))
    curves = np.array([curve(t, GRID) for t in S])

    post = {"LT1 breakpoint": S[:, 4], "LT2 breakpoint": S[:, 5]}
    for k, lv in levels.items():
        post[f"cross {k}"], frac = first_crossing(curves, lv)
        print(f"cross {k} ({lv:.2f}) reached in {frac:.1%} of draws", file=sys.stderr)

    for k, v in post.items():
        print(k, summ(v), file=sys.stderr)

    sub = S[rng.choice(len(S), 30, replace=False)]
    out = {
        "points": [{"x": a, "y": b, "date": d} for a, b, d in zip(x, y, df["date"])],
        "median_curve": [{"x": float(g), "y": float(v)} for g, v in zip(GRID, np.median(curves, axis=0))],
        "sample_curves": [[{"x": float(g), "y": float(v)} for g, v in zip(GRID[::4], curve(t, GRID[::4]))] for t in sub],
        "levels": levels,
        "density": {k: density(v) for k, v in post.items()},
        "summary": {k: summ(v) for k, v in post.items()},
    }
    print("const simpler_lactate = " + json.dumps(out) + ";")
