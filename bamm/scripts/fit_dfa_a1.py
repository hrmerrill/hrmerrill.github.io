"""DFA-alpha1 at the December 2026 lactate AeT, the test's alpha1 trace, and a drift trace.

usage (from the garmin-periphery root, whose env, .env login and dumps/rr CSVs this needs):
    uv run python ../hrmerrill.github.io/bamm/scripts/fit_dfa_a1.py > ../hrmerrill.github.io/bamm/data/dfa_a1.js
Windows come from garmin-periphery scripts/alpha1_curve.py `extract` (Bluetooth RR, missed-beat
correction, 2-min windows pooled over the last 60 s, <= 2% restored beats).

Lactate model, errors in variables: log L_i ~ N(a + b (x_i - 0.75), sigma), with the true alpha1
x_i observed as the pooled alpha1 with sd tau_i from the spread of single windows in the last minute.
AeT alpha1 is where the line crosses the bamm baseline.
"""
import functools
import json
import sys
from pathlib import Path

import numpy as np
import pymc as pm
from numpy.lib.stride_tricks import sliding_window_view

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "garmin-periphery" / "scripts"))
import alpha1_curve  # noqa: E402
from alpha1_curve import RUNS, extract, flags  # noqa: E402

alpha1_curve.load_rr = functools.cache(alpha1_curve.load_rr)  # one FIT download per run
AID = "25416398125"  # 12-16 lactate step test
DRIFT = {"25354534905": "Dec 10, constant pace"}
DEC = Path(__file__).resolve().parents[1] / "data" / "december_2026.js"


def bamm():
    js = DEC.read_text()
    return json.loads(js[js.index("{") : js.rindex("}") + 1])


def nan_list(a, nd=3):
    return [None if np.isnan(v) else round(float(v), nd) for v in a]


def stage_rows():
    """Per blood draw: mph, lactate, pooled alpha1, single-window min/max, dirty (> 2% restored)."""
    pts = bamm()["points"][1:]  # drop the resting draw
    sched = RUNS[AID]
    stages = [(e, v) for (_, v), (e, _) in zip(sched, sched[1:]) if v > 0][-len(pts) :]
    stop = np.array([e for e, _ in stages])
    pooled = extract(AID, stop, pool_s=60, max_art=0.02)[:, 1]
    dirty = np.isnan(pooled)
    if dirty.any():
        pooled[dirty] = extract(AID, stop[dirty], pool_s=60)[:, 1]
    ends = stop[:, None] + np.arange(0, -1.01, -0.25)
    w = extract(AID, ends.ravel())[:, 1:].reshape(*ends.shape, 2)
    a = np.where((w[..., 1] <= 0.02) | dirty[:, None], w[..., 0], np.nan)
    return dict(mph=np.array([v for _, v in stages]),
                lac=np.array([q["y"] for q in pts]), a1=pooled, lo=np.nanmin(a, 1), hi=np.nanmax(a, 1),
                dirty=dirty, end=stop)


def fit(r):
    # ponytail: range of 5 single windows / 2.33 ~ their sd (d2 for n = 5); dirty points doubled
    tau = np.maximum((r["hi"] - r["lo"]) / 2.33, 0.02) * np.where(r["dirty"], 2, 1)
    with pm.Model():
        x = pm.Normal("x", 0.9, 0.4, shape=len(tau))
        pm.Normal("a1_obs", x, tau, observed=r["a1"])
        a, b = pm.Normal("a", 0, 3), pm.Normal("b", 0, 5)
        pm.Normal("y", a + b * (x - 0.75), pm.HalfNormal("sigma", 0.5), observed=np.log(r["lac"]))
        idata = pm.sample(2000, tune=2000, chains=4, target_accept=0.95, random_seed=1, progressbar=False)
    print(f"divergences {int(idata.sample_stats['diverging'].sum())}", file=sys.stderr)
    return {k: idata.posterior[k].values.reshape(-1, *idata.posterior[k].shape[2:]) for k in ("a", "b", "x")}, tau


def trace(aid, keep_walk=False):
    """Running min, pooled alpha1 (break windows blanked, walk too unless keep_walk), its 5-min centered median, and HR."""
    rr, t_hr, hr, cad = alpha1_curve.load_rr(aid)
    start = t_hr[cad >= alpha1_curve.RUN_CAD][0]
    end = (t_hr[cad >= alpha1_curve.RUN_CAD][-1] - start) / 60
    w = extract(aid, np.arange(2, end, 0.25), pool_s=60, max_art=0.02)
    brk, walk = flags(RUNS[aid], w[:, 0] / 60)
    a1 = np.where(brk | (walk & ~keep_walk), np.nan, w[:, 1])
    med = np.nanmedian(sliding_window_view(np.pad(a1, 10, constant_values=np.nan), 21), 1)
    keep = (t_hr >= start) & (t_hr <= start + end * 60)
    th, h = (t_hr[keep] - start) / 60, hr[keep].astype(float)
    return dict(t=nan_list(w[:, 0], 2), a1=nan_list(a1), med=nan_list(med), hr_t=nan_list(th[::5], 2),
                hr=nan_list(h[::5], 0), sched=RUNS[aid], end=round(end, 2))


if __name__ == "__main__":
    r = stage_rows()
    post, tau = fit(r)
    base = bamm()["baseline"]
    a1_aet = 0.75 + (np.log(base) - post["a"]) / post["b"]
    g = np.linspace(0.3, 1.3, 51)
    curves = np.exp(post["a"][:, None] + post["b"][:, None] * (g - 0.75))
    band = np.percentile(curves, [2.5, 50, 97.5], axis=0)
    q = lambda v: [round(float(x), 3) for x in np.percentile(v, [2.5, 50, 97.5])]  # noqa: E731
    out = dict(
        stages={k: (v.tolist() if k == "dirty" else nan_list(v)) for k, v in r.items()} | {"tau": nan_list(tau)},
        baseline=base,
        band=[[round(float(x), 3), *(round(float(y), 3) for y in col)] for x, col in zip(g, band.T)],
        aet={"a1": q(a1_aet), "p_above_075": round(float(np.mean(a1_aet > 0.75)), 3)},
        slope=q(post["b"]),
        drift={aid: trace(aid) | {"label": lab} for aid, lab in DRIFT.items()},
        test=trace(AID, keep_walk=True),
    )
    print(f"AeT alpha1 {out['aet']['a1']}, P(>0.75) {out['aet']['p_above_075']}, "
          f"slope {out['slope']}", file=sys.stderr)
    print("const dfa_a1 = " + json.dumps(out) + ";")
