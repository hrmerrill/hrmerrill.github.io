"""Bayesian model selection: GP vs monotone GP vs exponential, on the January and Feb/March 2025 lactate tests.

usage: python3 fit_model_selection.py > ../data/model_selection.js   (run from bamm/scripts)
Metrics per (test, model):
  in-sample RMSE   posterior of sqrt(mean((y - mu_s)^2)) over draws s
  LOO RMSE         RMSE of the leave-one-out posterior mean of mu_i
  ELPD-LOO         sum_i log p(y_i | y_-i)
LOO uses PSIS (arviz); points with Pareto k > 0.7 are refit exactly with the point held out (reloo).
GP is latent (not marginal) so y_i are conditionally independent given f and pointwise LOO is valid.
Monotone GP = each GP draw of f projected by isotonic regression (Lin & Dunson 2014, as in
fit_december_2026.py), sharing the GP's posterior for sigma.
"""
import json
import re
import sys
import warnings

import arviz as az
import numpy as np
import pymc as pm
from scipy.special import logsumexp
from scipy.stats import norm
from sklearn.isotonic import isotonic_regression

warnings.filterwarnings("ignore")


def exponential(x, y, keep):
    with pm.Model() as m:
        a = pm.TruncatedNormal("a", 1.0, 1.0, lower=0)
        k = pm.HalfNormal("k", 0.2)
        h = pm.Normal("h", 160, 20)
        pm.HalfNormal("sigma", 1.0)
        pm.Deterministic("mu", a + pm.math.exp(k * (x - h)))
        pm.Normal("y", m["mu"][keep], m["sigma"], observed=y[keep])
    return m


def gp(x, y, keep):
    with pm.Model() as m:
        c = pm.Normal("c", 1.0, 1.0)
        eta = pm.HalfNormal("eta", 2.0)
        ell = pm.InverseGamma("ell", 5, 100)  # mean 25 bpm
        pm.HalfNormal("sigma", 1.0)
        # latent f over every x, likelihood only on kept points: held-out f_i is the prediction
        cov = eta**2 * pm.gp.cov.ExpQuad(1, ell)
        pm.Deterministic("mu", pm.gp.Latent(mean_func=pm.gp.mean.Constant(c), cov_func=cov).prior("f", x[:, None]))
        pm.Normal("y", m["mu"][keep], m["sigma"], observed=y[keep])
    return m


def draws(build, x, y, keep):
    """Posterior draws of (mu, mu projected to monotone, sigma); mu is (S, n)."""
    with build(x, y, keep):
        idata = pm.sample(2000, tune=2000, chains=4, target_accept=0.99, random_seed=0, progressbar=False)
    post = idata.posterior
    mu, sigma = post["mu"].values.reshape(-1, len(x)), post["sigma"].values.ravel()
    o = np.argsort(x, kind="stable")
    mono = np.empty_like(mu)
    mono[:, o] = np.array([isotonic_regression(r) for r in mu[:, o]])
    return {"mu": mu, "mono": mono, "sigma": sigma, "rhat": float(az.rhat(post)["sigma"]),
            "div": int(idata.sample_stats.diverging.sum())}


def metrics(fit, x, y, build, key):
    mu, sigma = fit[key], fit["sigma"]
    ll = norm.logpdf(y, mu, sigma[:, None])  # (S, n)
    dt = az.from_dict({"posterior": {"sigma": sigma[None]}, "log_likelihood": {"y": ll[None]}})
    loo = az.loo(dt, pointwise=True)
    lw = np.asarray(loo.log_weights).reshape(len(sigma), len(x))
    lw -= logsumexp(lw, axis=0)
    elpd, pred, k = np.asarray(loo.elpd_i).copy(), (np.exp(lw) * mu).sum(axis=0), np.asarray(loo.pareto_k)
    for i in np.flatnonzero(k > 0.7):  # exact refit for points where PSIS is unreliable
        held = draws(build, x, y, np.arange(len(x)) != i)
        lp = norm.logpdf(y[i], held[key][:, i], held["sigma"])
        elpd[i], pred[i] = logsumexp(lp) - np.log(lp.size), held[key][:, i].mean()
    se2 = (y - pred) ** 2
    rmse = np.sqrt(se2.mean())
    ins = np.sqrt(((y - mu) ** 2).mean(axis=1))
    n = len(x)
    return {
        "in_rmse": {"median": float(np.median(ins)), "lo": float(np.quantile(ins, 0.05)), "hi": float(np.quantile(ins, 0.95))},
        "loo_rmse": {"est": float(rmse), "se": float(se2.std(ddof=1) / np.sqrt(n) / (2 * rmse))},  # delta method
        "elpd_i": elpd, "elpd": {"est": float(elpd.sum()), "se": float(np.sqrt(n * elpd.var()))},
        "refit_hr": x[k > 0.7].tolist(),
    }


def load(name):
    s = open(f"../data/{name}.js").read()
    return json.loads(s[s.index("=") + 1:].strip().rstrip(";"))


if __name__ == "__main__":
    # ponytail: data scraped from the page's own data files since the CSV lives outside the repo
    tests = {
        "January": np.array(re.findall(r'"x":([\d.]+),"y":([\d.]+)', open("../data/samples.js").read()), float).T,
        "Feb/March": np.array([[p["x"], p["y"]] for p in load("simpler_lactate")["points"]], float).T,
    }
    rows = []
    for test, (x, y) in tests.items():
        res = {}
        for builder, keys in [(gp, [("GP", "mu"), ("monotone GP", "mono")]), (exponential, [("exponential", "mu")])]:
            fit = draws(builder, x, y, np.ones(len(x), bool))
            for model, key in keys:
                res[model] = metrics(fit, x, y, builder, key)
                print(f"{test} {model}: sigma r_hat {fit['rhat']:.3f}, {fit['div']} divergences, refit at HR {res[model]['refit_hr']}", file=sys.stderr)
        best = max(res, key=lambda m: res[m]["elpd"]["est"])
        for model, r in res.items():
            d = r["elpd_i"] - res[best]["elpd_i"]
            r["elpd_diff"] = {"est": float(d.sum()), "se": float(np.sqrt(len(x) * d.var()))}
        for model, r in res.items():
            rows.append({"test": test, "model": model, "n": len(x), **{k: v for k, v in r.items() if k != "elpd_i"}})
        for r in rows[-3:]:
            print(test, r["model"], {k: r[k] for k in ("in_rmse", "loo_rmse", "elpd", "elpd_diff")}, file=sys.stderr)
    print("const model_selection = " + json.dumps(rows) + ";")
