// Step-by-step DFA animation, ported from garmin-periphery docs/explainer.html
(() => {
// 2-min window (min 25–27) of rr_2026-12-10T170634.csv after clean(); dfa_a1() gives 1.342
const RR = [401.4, 400.4, 402.3, 400.4, 399.4, 399.4, 398.4, 398.4, 403.3, 395.5, 397.5, 395.5, 395.5, 397.5, 398.4, 397.5, 401.4, 396.5, 399.4, 402.3, 400.4, 398.4, 398.4, 400.4, 401.4, 402.3, 401.4, 400.4, 397.5, 398.4, 396.5, 396.5, 397.5, 391.6, 400.4, 401.4, 398.4, 402.3, 404.3, 402.3, 405.3, 405.3, 404.3, 406.2, 407.2, 407.2, 405.3, 401.4, 402.3, 400.4, 397.5, 400.4, 400.4, 398.4, 399.4, 400.4, 401.4, 404.3, 404.3, 403.3, 400.4, 400.4, 399.4, 400.4, 399.4, 395.5, 399.4, 399.4, 402.3, 396.5, 396.5, 398.4, 400.4, 396.5, 399.4, 395.5, 391.6, 394.5, 394.5, 389.6, 391.6, 393.6, 392.6, 392.6, 390.6, 392.6, 393.6, 393.6, 392.6, 396.5, 397.5, 393.6, 397.5, 396.5, 398.4, 397.5, 396.5, 393.6, 397.5, 395.5, 392.6, 394.5, 395.5, 395.5, 396.5, 396.5, 396.5, 397.5, 397.5, 399.4, 403.3, 405.3, 409.2, 415.0, 412.1, 413.1, 415.0, 415.0, 411.1, 409.2, 410.2, 404.3, 406.2, 402.3, 403.3, 401.4, 402.3, 402.3, 401.4, 400.4, 403.3, 400.4, 398.4, 400.4, 399.4, 398.4, 395.5, 393.6, 391.6, 392.6, 397.5, 395.5, 398.4, 399.4, 404.3, 407.2, 409.2, 409.2, 408.2, 406.2, 403.3, 401.4, 403.3, 404.3, 402.3, 403.3, 404.3, 407.2, 412.1, 403.3, 407.2, 407.2, 406.2, 405.3, 403.3, 401.4, 406.2, 404.3, 405.3, 408.2, 405.3, 404.3, 406.2, 404.3, 406.2, 402.3, 399.4, 401.4, 402.3, 401.4, 402.3, 402.3, 402.3, 403.3, 404.3, 405.3, 403.3, 400.4, 397.5, 399.4, 398.4, 406.2, 407.2, 404.3, 405.3, 400.4, 401.4, 405.3, 403.3, 402.3, 404.3, 407.2, 408.2, 404.3, 402.3, 401.4, 402.3, 403.3, 400.4, 399.4, 404.3, 404.3, 403.3, 402.3, 403.3, 405.3, 402.3, 403.3, 401.4, 399.4, 397.5, 396.5, 399.4, 391.6, 399.4, 397.5, 399.4, 400.4, 401.4, 399.4, 402.3, 402.3, 403.3, 404.3, 401.4, 397.5, 397.5, 400.4, 396.5, 401.4, 402.3, 401.4, 403.3, 405.3, 406.2, 405.3, 407.2, 405.3, 406.2, 403.3, 403.3, 400.4, 408.2, 407.2, 406.2, 407.2, 408.2, 412.1, 409.2, 409.2, 407.2, 408.2, 408.2, 408.2, 407.2, 409.2, 412.1, 413.1, 416.0, 414.1, 413.1, 408.2, 406.2, 405.3, 405.3, 405.3, 403.3, 404.3, 406.2, 405.3, 402.3, 403.3, 405.3, 404.3, 403.3, 399.4, 405.3, 399.4, 405.3, 403.3];


const HARD = [343.8,348.6,344.7,345.7,341.8,346.7,341.8,343.8,343.8,345.7,342.8,344.7,345.7,345.7,342.8,338.9,346.7,342.8,342.8,345.7,341.8,343.8,344.7,340.8,344.7,342.8,344.7,340.8,341.8,342.8,343.8,346.7,335.9,351.6,340.8,344.7,343.8,345.7,341.8,343.8,343.8,343.8,338.9,345.7,341.8,342.8,339.8,347.7,340.8,344.7,343.8,343.8,341.8,342.8,341.8,344.7,341.8,343.8,339.8,343.8,342.8,345.7,342.8,344.7,339.8,345.7,338.9,343.8,339.8,344.7,340.8,342.8,341.8,339.8,339.8,339.8,340.8,342.8,335.9,344.7,338.9,342.8,342.8,341.8,335.9,342.8,338.9,341.8,339.8,339.8,340.8,340.8,340.8,339.8,337.9,343.8,338.9,338.9,340.8,337.9,341.8,341.8,336.9,341.8,337.9,340.8,337.9,341.8,339.8,338.9,340.8,337.9,338.9,340.8,340.8,341.8,340.8,338.9,333,341.8,342.8,340.8,339.8,339.8,336.9,340.8,342.8,340.8,336.9,339.8,340.8,342.8,338.9,340.8,341.8,343.8,335.9,340.8,339.8,339.8,341.8,340.8,338.9,340.8,336.9,342.8,336.9,338.9,339.8,337.9,338.9,338.9,338.9,339.8,335.9,343.8,338.9,338.9,341.8,335.9,340.8,336.9,339.8,335.9,339.8,340.8,336.9,337.9,338.9,338.9,337.9,337.9,338.9,339.8,336.9,338.9,337.9,336.9,338.9,340.8,336.9,339.8,337.9,337.9,339.8,338.9,337.9,338.9,339.8,334,339.8,339.8,337.9,335.9,337.9,338.9,336.9,338.9,337.9,337.9,337.9,338.9,339.8,334,337.9,337.9,342.8,336.9,335.9,337.9,336.9,339.8,339.8,335,338.9,339.8,339.8,335.9,339.8,337.9,336.9,338.9,335.9,338.9,340.8,338.9,335.9,337.9,337.9,340.8,339.8,335,337.9,337.9,337.9,337.9,338.9,337.9,339.8,334,339.8,336.9,339.8,335,339.8,339.8,336.9,336.9,339.8,341.8,336.9,338.9,333,343.8,338.9,337.9,338.9,335.9,339.8,338.9,336.9,339.8,335.9,339.8,337.9,336.9,336.9,335.9,336.9,338.9,335.9,338.9,331.1,344.7,334,336.9,331.1,341.8,335,335.9,336.9,339.8,333,335,336.9,337.9,331.1,342.8,335,335,336.9,334,335.9,335,335.9,335.9,331.1,335.9,335.9,334,335,334,335.9,335,334,335,332,336.9,334,335.9,335,335,336.9,337.9,332,338.9,332,339.8,336.9,335.9,332,339.8,332,335,334,341.8,331.1,334,335.9,335,336.9,332,330.1,335.9,335,337.9,331.1,330.1,333,337.9,334,338.9,332,332,334,337.9,335.9,340.8,332,333,334,336.9,337.9,338.9,336.9];

const N = RR.length, MEAN = RR.reduce((a, b) => a + b) / N;
const integ = rr => { const m = rr.reduce((a, b) => a + b) / rr.length; let s = 0; return rr.map(r => s += r - m); };
const Y0 = integ(RR), Y = Y0;
const SCALES = Array.from({length: 13}, (_, i) => i + 4);

function dfa(n, Y = Y0) {  // least-squares line per box of n beats; F = RMSE of all residuals
  const xm = (n - 1) / 2, sxx = n * (n * n - 1) / 12, boxes = [];
  let sq = 0, cnt = 0; const resid = [];
  for (let k0 = 0; k0 + n <= Y.length; k0 += n) {
    let ym = 0, sxy = 0;
    for (let j = 0; j < n; j++) ym += Y[k0 + j] / n;
    for (let j = 0; j < n; j++) sxy += (j - xm) * (Y[k0 + j] - ym);
    const b = sxy / sxx, a = ym - b * xm;
    for (let j = 0; j < n; j++) { const r = Y[k0 + j] - a - b * j; resid.push(r); sq += r * r; cnt++; }
    boxes.push({k0, a, b});
  }
  return {n, boxes, resid, F: Math.sqrt(sq / cnt)};
}
const FIT = SCALES.map(n => dfa(n));
const LX = SCALES.map(Math.log), LY = FIT.map(f => Math.log(f.F));
const mx = LX.reduce((a, b) => a + b) / LX.length, my = LY.reduce((a, b) => a + b) / LY.length;
const ALPHA = LX.reduce((s, x, i) => s + (x - mx) * (LY[i] - my), 0) / LX.reduce((s, x) => s + (x - mx) ** 2, 0);

// ---- hard window: 2 min near the end of the 12-16 lactate test (rr_2026-12-16T165726.csv, ending 89.75 min after connect); dfa_a1() gives 0.277
const HY = integ(HARD), HLY = SCALES.map(n => Math.log(dfa(n, HY).F)), hmy = HLY.reduce((a, b) => a + b) / HLY.length;
const HALPHA = LX.reduce((s, x, k) => s + (x - mx) * (HLY[k] - hmy), 0) / LX.reduce((s, x) => s + (x - mx) ** 2, 0);
// ---- drawing helpers
// ponytail: layout picked once at load; resizing across 600px needs a reload
const NARROW = matchMedia('(max-width: 600px)').matches;
const T = {x0: 80, x1: 600, y0: 60, y1: 340}, B = NARROW ? {x0: 80, x1: 600, y0: 420, y1: 700} : {x0: 700, x1: 960, y0: 60, y1: 340};
if (NARROW) for (const id of ['fig', 'fig2']) document.getElementById(id).setAttribute('viewBox', '0 0 640 760');
const lin = (d0, d1, r0, r1) => v => r0 + (v - d0) * (r1 - r0) / (d1 - d0);
const clamp = v => Math.max(0, Math.min(1, v));
const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
const pad = ([a, b], f = .08) => [a - (b - a) * f, b + (b - a) * f];
const ext = a => [Math.min(...a), Math.max(...a)];
const mix = (a, b, u) => a + (b - a) * u;
function ticks(a, b, k = 5) {
  const raw = (b - a) / k, p = 10 ** Math.floor(Math.log10(raw)), e = raw / p;
  const s = p * (e >= 7.5 ? 10 : e >= 3.5 ? 5 : e >= 1.5 ? 2 : 1), out = [];
  for (let v = Math.ceil(a / s) * s; v <= b + 1e-9; v += s) out.push(+v.toFixed(10));
  return out;
}
const L = (x1, y1, x2, y2, st) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${st}/>`;
const Tx = (x, y, s, st = '') => `<text x="${x}" y="${y}" ${st}>${s}</text>`;
function axes(P, sx, sy, xt, yt, xlab, ylab, fx = String, fy = String) {
  let s = `<g class="ax"><rect x="${P.x0}" y="${P.y0}" width="${P.x1 - P.x0}" height="${P.y1 - P.y0}" fill="none" stroke="#999"/>`;
  for (const v of xt) s += L(sx(v), P.y1, sx(v), P.y1 + 5, '') + Tx(sx(v), P.y1 + 19, fx(v), 'text-anchor="middle"');
  for (const v of yt) s += L(P.x0 - 5, sy(v), P.x0, sy(v), '') + Tx(P.x0 - 8, sy(v) + 4, fy(v), 'text-anchor="end"');
  s += Tx((P.x0 + P.x1) / 2, P.y1 + 40, xlab, 'text-anchor="middle"');
  s += Tx(P.x0 - 55, (P.y0 + P.y1) / 2, ylab, `text-anchor="middle" transform="rotate(-90 ${P.x0 - 55} ${(P.y0 + P.y1) / 2})"`);
  return s + '</g>';
}

// ---- top panel: RR -> RR - mean -> y(k); m in [0, 2]
const RRD = pad(ext(RR)), YD = pad(ext(Y)), MAG = 4;  // residuals are ~1-5 ms on a 400 ms axis
const tx = lin(0, N + 1, T.x0, T.x1);
function series(m) {
  const u = clamp(m - 1), c = MEAN * Math.min(m, 1);
  const v = RR.map((r, k) => mix(r - c, Y[k], u));
  const d = [mix(RRD[0] - c, YD[0], u), mix(RRD[1] - c, YD[1], u)];
  return {v, d};
}

// ---- bottom panel: log RMSE vs log n
const BX = [Math.log(3.6), Math.log(18)], BY = pad(ext([...LY, ...HLY]), .25);
const bx = lin(...BX, B.x0, B.x1), by = lin(...BY, B.y1, B.y0);
const logTicks = BY => {
  const out = [];
  for (let e = Math.floor(BY[0] / Math.LN10); e <= Math.ceil(BY[1] / Math.LN10); e++)
    for (const m of [1, 2, 5]) { const v = m * 10 ** e; if (Math.log(v) >= BY[0] && Math.log(v) <= BY[1]) out.push(v); }
  return out;
};

const bpm = Math.round(60000 / MEAN);
const STEPS = [
  {dur: 6000, cap: `Each dot is one heartbeat: the time until the next beat for ${N} consecutive beats (mean ${MEAN.toFixed(0)} ms ≈ ${bpm} bpm). Beat-to-beat variability looks like noise; DFA answers how that noise is correlated across time scales.`},
  {dur: 8000, cap: `To compute the short-term fractal correlation, DFA-α1, first subtract the mean interval, then take the running sum: y(k) = Σ<sub>i≤k</sub> (RR<sub>i</sub> − mean). This “integrated” profile is a random walk built from the beats. DFA measures how rough it is at different scales.`},
  ...FIT.map((f, j) => ({dur: j < FIT.length - 1 ? 2000 : 12000, j, cap: j < FIT.length - 1
    ? `n = ${f.n} beats: smaller boxes, so the trend lines follow faster wiggles too and the leftover fluctuation shrinks: RMSE = ${f.F.toFixed(1)} ms.`
    : `Next, cut y(k) into boxes of n = 16 beats (gray lines). In each box, fit a straight line (red), then measure what&rsquo;s left over (orange). The root-mean-square error of those leftovers across all boxes, Peng et al.'s F(n), is one number per box size, and it becomes one point on the log–log plot. Then repeat for n = 15 … 4.`})).reverse(),
  {dur: 8000, cap: `Fit a line to log RMSE vs log n for n = 4–16. Its slope is <b>α1 = ${ALPHA.toFixed(2)}</b>. Dashed reference slopes: 0.5 = uncorrelated (white noise), 1.0 = fractal (1/f), 1.5 = smooth (Brownian). This easy-pace window sits near 1.3, well above the ~0.75 often used for VT1.`},
];
const REG = STEPS.length - 1;

function render(i, t) {
  let s = '';
  const m = i === 0 ? 0 : i === 1 ? (t < .4 ? ease(t / .4) : 1 + ease(clamp((t - .5) / .5))) : 2;
  const {v, d} = series(m), ty = lin(d[0], d[1], T.y1, T.y0);
  s += axes(T, tx, ty, ticks(0, N), ticks(...d), 'beat number', m < 1.5 ? 'RR interval (ms)' : 'y(k), integrated (ms)');
  s += `<clipPath id="ct"><rect x="${T.x0}" y="${T.y0}" width="${T.x1 - T.x0}" height="${T.y1 - T.y0}"/></clipPath><g clip-path="url(#ct)">`;
  if (m <= 1) { const yv = ty(MEAN * (1 - m)); s += L(T.x0, yv, T.x1, yv, 'stroke="#2a7" stroke-dasharray="6 4"') + Tx(T.x1 - 40, yv - 6, m < 1 ? 'mean' : '0', 'fill="#2a7"'); }
  else s += L(T.x0, ty(0), T.x1, ty(0), 'stroke="#ccc"');

  const st = STEPS[i], f = st.j !== undefined ? FIT[st.j] : null;
  if (f) {  // boxes, per-box fits sweeping left to right, residual sticks
    const n = f.n, nb = f.boxes.length;
    const pb = clamp(t / .12), nf = Math.round(clamp((t - .08) / .35) * nb), pr = clamp((t - .45) / .15);
    for (const {k0} of f.boxes) s += L(tx(k0 + .5), T.y0, tx(k0 + .5), T.y1, `stroke="#bbb" opacity="${pb}"`);
    for (const {k0, a, b} of f.boxes.slice(0, nf))
      s += L(tx(k0 + 1), ty(a), tx(k0 + n), ty(a + b * (n - 1)), 'stroke="#d22" stroke-width="2"');
  }
  s += `<polyline fill="none" stroke="#246" stroke-width="1.2" points="${v.map((y, k) => `${tx(k + 1).toFixed(1)},${ty(y).toFixed(1)}`).join(' ')}"/>`;
  if (m < 2) s += v.map((y, k) => `<circle cx="${tx(k + 1).toFixed(1)}" cy="${ty(y).toFixed(1)}" r="1.8" fill="#246"/>`).join('');
  s += '</g>';
  // stage labels; the box-step labels build up during n = 16, then stay put
  const first = f && st.j === FIT.length - 1, lab = i === 1
    ? [['Center the beat-to-beat intervals', 1, '#2a7'], ['Integrate', clamp((t - .45) / .1), '#246']]
    : f ? [['Divide range into boxes of equal size', first ? clamp(t / .08) : 1, '#666'],
           ['Fit linear trends in each box', first ? clamp((t - .08) / .08) : 1, '#d22'],
           [`Residuals from the trend (orange)`, first ? clamp((t - .45) / .1) : 1, '#e60']]
    : [];
  lab.forEach(([txt, o, c], r) => { s += Tx((T.x0 + T.x1) / 2, T.y0 + 22 + 19 * r, txt, `text-anchor="middle" font-weight="bold" fill="${c}" opacity="${o}" stroke="#fff" stroke-width="4" paint-order="stroke"`); });
  if (f) {  // residual sticks (y minus box trend); they fly into the RMSE point
    const pr = clamp((t - .45) / .15), pd = ease(clamp((t - .65) / .3)), X = bx(LX[st.j]), Yp = by(LY[st.j]);
    if (pr > 0 && pd < 1) f.resid.forEach((r, k) => {
      const fv = Y[k] - r, x = mix(tx(k + 1), X, pd), y1 = mix(ty(fv), Yp, pd), y2 = mix(ty(fv + MAG * r), Yp, pd);
      s += L(x, y1, x, y2, `stroke="#e60" stroke-width="2.5" opacity="${pr * (1 - pd * .7)}"`);
    });
    if (pd > 0) s += `<circle cx="${X}" cy="${Yp}" r="${5 * pd}" fill="#d22"/>`;
    const pad2 = v => String(v).padStart(2, '\u2007');  // figure space keeps the text from shifting
    s += Tx(T.x0, 38, `n = ${pad2(f.n)} beats → ${pad2(f.boxes.length)} boxes · RMSE = ${f.F.toFixed(1)} ms`, 'font-weight="bold" style="font-variant-numeric: tabular-nums; white-space: pre"');
  }

  // right panel
  s += axes(B, bx, by, SCALES.filter(n => [4, 6, 8, 12, 16].includes(n)).map(Math.log), logTicks(BY).map(Math.log),
    'box size n (beats, log scale)', 'RMSE (ms, log scale)', x => Math.round(Math.exp(x)), y => +Math.exp(y).toPrecision(2));
  const from = i === REG ? 0 : f ? st.j + 1 : FIT.length;  // points already plotted (larger n first)
  for (let j = from; j < FIT.length; j++) s += `<circle cx="${bx(LX[j])}" cy="${by(LY[j])}" r="5" fill="#d22"/>`;
  if (i === REG) {
    const p = ease(t), x0 = LX[0], x1 = mix(LX[0], LX.at(-1), p), yAt = (x, a) => my + a * (x - mx);
    for (const a of [.5, 1, 1.5]) {
      s += L(bx(LX[0]), by(yAt(LX[0], a)), bx(LX.at(-1)), by(yAt(LX.at(-1), a)), `stroke="#888" stroke-dasharray="4 4" opacity="${p * .8}"`);
      s += Tx(bx(LX.at(-1)) + 6, by(yAt(LX.at(-1), a)) + 4, `α = ${a}`, `fill="#888" opacity="${p}"`);
    }
    s += L(bx(x0), by(yAt(x0, ALPHA)), bx(x1), by(yAt(x1, ALPHA)), 'stroke="#d22" stroke-width="2.5"');
    s += Tx(B.x0 + 12, B.y0 + 24, `slope = α1 = ${ALPHA.toFixed(2)}`, `font-size="18" font-weight="bold" fill="#d22" opacity="${p}"`);
  }
  return s;
}

// ---- hard window: beats -> integrated profile -> slope, against the easy window
const HN = HARD.length, HMEAN = HARD.reduce((a, b) => a + b) / HN, HRD = pad(ext(HARD)), HYD = pad(ext([...HY, ...Y]));
const htx = lin(0, Math.max(N, HN) + 1, T.x0, T.x1);
const HSTEPS = [
  {dur: 4000, cap: `Two minutes near the end of my lactate test, 90 minutes in: ${HN} beats, mean ${HMEAN.toFixed(0)} ms ≈ ${Math.round(60000 / HMEAN)} bpm. Heart rate is still climbing, so the intervals shorten across the window, and from beat to beat they zig-zag: a long beat is often followed by a short one.`},
  {dur: 6000, cap: `Center and integrate (the easy run is in gray). The climbing heart rate bends the profile into a smooth arc, but that slow trend is exactly what the line fit in each box removes. What's left inside the boxes is already large at 4 beats and grows little with box size.`},
  {dur: 6000, cap: `Fitting the RMSE across box sizes gives a slope of <b>α1 = ${HALPHA.toFixed(2)}</b>, compared with ${ALPHA.toFixed(2)} for the easy run. It is below 0.5, so the beats are anticorrelated: a long beat tends to be followed by a short one.`},
];
function renderHard(i, t) {
  const m = i === 0 ? 0 : i === 1 ? (t < .4 ? ease(t / .4) : 1 + ease(clamp((t - .5) / .5))) : 2;
  const u = clamp(m - 1), c = HMEAN * Math.min(m, 1), v = HARD.map((r, k) => mix(r - c, HY[k], u));
  const d = [mix(HRD[0] - c, HYD[0], u), mix(HRD[1] - c, HYD[1], u)], ty = lin(...d, T.y1, T.y0);
  let s = axes(T, htx, ty, ticks(0, Math.max(N, HN)), ticks(...d), 'beat number', m < 1.5 ? 'RR interval (ms)' : 'y(k), integrated (ms)');
  s += `<clipPath id="ct2"><rect x="${T.x0}" y="${T.y0}" width="${T.x1 - T.x0}" height="${T.y1 - T.y0}"/></clipPath><g clip-path="url(#ct2)">`;
  if (m <= 1) { const yv = ty(HMEAN * (1 - m)); s += L(T.x0, yv, T.x1, yv, 'stroke="#2a7" stroke-dasharray="6 4"') + Tx(T.x1 - 40, yv - 6, m < 1 ? 'mean' : '0', 'fill="#2a7"'); }
  else s += L(T.x0, ty(0), T.x1, ty(0), 'stroke="#ccc"');
  if (u > 0) s += `<polyline fill="none" stroke="#999" stroke-width="1.2" opacity="${u}" points="${Y.map((y, k) => `${htx(k + 1).toFixed(1)},${ty(y).toFixed(1)}`).join(' ')}"/>`;
  s += `<polyline fill="none" stroke="#d22" stroke-width="1.2" points="${v.map((y, k) => `${htx(k + 1).toFixed(1)},${ty(y).toFixed(1)}`).join(' ')}"/>`;
  if (m < 2) s += v.map((y, k) => `<circle cx="${htx(k + 1).toFixed(1)}" cy="${ty(y).toFixed(1)}" r="1.8" fill="#d22"/>`).join('');
  s += '</g>';
  if (u > 0) s += Tx(T.x0 + 12, T.y0 + 22, 'easy run', `fill="#999" opacity="${u}"`) + Tx(T.x0 + 12, T.y0 + 40, 'hard', `fill="#d22" opacity="${u}"`);
  s += axes(B, bx, by, [4, 6, 8, 12, 16].map(Math.log), logTicks(BY).map(Math.log),
    'box size n (beats, log scale)', 'RMSE (ms, log scale)', x => Math.round(Math.exp(x)), y => +Math.exp(y).toPrecision(2));
  if (i < 2) return s;
  const seg = (m0, a, st, x1 = LX.at(-1)) => L(bx(LX[0]), by(m0 + a * (LX[0] - mx)), bx(x1), by(m0 + a * (x1 - mx)), st);
  const pp = ease(clamp(t / .4)), pl = ease(clamp((t - .4) / .5));
  s += seg(hmy, .5, `stroke="#888" stroke-dasharray="4 4" opacity="${pl * .8}"`) + Tx(bx(LX.at(-1)) + 6, by(hmy + .5 * (LX.at(-1) - mx)) + 4, 'α = 0.5', `fill="#888" opacity="${pl}"`);
  s += seg(my, ALPHA, 'stroke="#999" stroke-width="2"') + LX.map((x, k) => `<circle cx="${bx(x)}" cy="${by(LY[k])}" r="4" fill="#999"/>`).join('');
  s += LX.map((x, k) => `<circle cx="${bx(x)}" cy="${by(HLY[k])}" r="5" fill="#d22" opacity="${clamp(pp * LX.length - (LX.length - 1 - k))}"/>`).join('');
  if (pl > 0) s += seg(hmy, HALPHA, 'stroke="#d22" stroke-width="2.5"', mix(LX[0], LX.at(-1), pl));
  s += Tx(B.x0 + 12, B.y0 + 24, `hard: α1 = ${HALPHA.toFixed(2)}`, `font-size="18" font-weight="bold" fill="#d22" opacity="${pl}"`);
  return s + Tx(B.x0 + 12, B.y0 + 44, `easy: α1 = ${ALPHA.toFixed(2)}`, 'fill="#999"');
}

// ---- player: ids suffixed by sfx; keyboard arrows/space drive the last player clicked
let active = null;
document.addEventListener('keydown', e => {
  if (!active) return;
  if (e.key === 'ArrowLeft') active.go(-1); else if (e.key === 'ArrowRight') active.go(1);
  else if (e.key === ' ') { e.preventDefault(); active.btn.click(); }
});
function player(sfx, steps, draw) {
  const $ = id => document.getElementById(id + sfx), LAST = steps.length - 1, cap = $('cap');
  let i = 0, t = 0, playing = false, last = null, dirty = true;
  const btn = $('play'), speed = $('speed');
  const setPlay = p => { playing = p; last = null; btn.textContent = p ? '❚❚ Pause' : '▶ Play'; };
  const go = k => { i = Math.max(0, Math.min(LAST, k)); t = 1; setPlay(false); dirty = true; };
  const me = {btn, go: d => go(i + d)};
  $('controls').addEventListener('click', () => { active = me; }, true);
  $('fig').addEventListener('click', () => { active = me; });
  btn.onclick = () => { if (i === LAST && t >= 1) { i = 0; t = 0; } else if (t >= 1) { i++; t = 0; } setPlay(!playing); };
  $('prev').onclick = () => go(i - 1);
  $('next').onclick = () => go(i + 1);
  $('restart').onclick = () => { i = 0; t = 0; setPlay(true); };
  // Pin the caption box to its tallest caption so the figure doesn't jump between steps.
  const fitCap = () => {
    const html = cap.innerHTML;
    cap.style.minHeight = '';
    cap.style.minHeight = Math.max(...steps.map(s => (cap.innerHTML = s.cap, cap.offsetHeight))) + 'px';
    cap.innerHTML = html;
  };
  fitCap();
  addEventListener('resize', fitCap);
  document.fonts.ready.then(fitCap);
  (function frame(now) {
    if (playing) {
      if (last !== null) t += (now - last) / steps[i].dur * +speed.value;
      last = now;
      if (t >= 1) { if (i < LAST) { i++; t = 0; } else { t = 1; setPlay(false); } }
      dirty = true;
    }
    if (dirty) {
      $('fig').innerHTML = draw(i, Math.min(t, 1));
      cap.innerHTML = steps[i].cap;
      $('step').textContent = `step ${i + 1} / ${steps.length}`;
      dirty = false;
    }
    requestAnimationFrame(frame);
  })();
}
player('', STEPS, render);
player('2', HSTEPS, renderHard);
})();

Chart.defaults.font.family = "Roboto";
Chart.defaults.plugins.legend.labels.padding = 20;
// Light gray band over a run's warm-up: from the start to its first break (runs without breaks have none)
const warmup = sched => ({
  id: "warmup",
  beforeDatasetsDraw({ ctx, chartArea, scales: { x } }) {
    const brk = sched.find(([, v]) => v === 0);
    if (!brk) return;
    const x1 = x.getPixelForValue(brk[0]);
    ctx.save();
    ctx.fillStyle = "#00000010";
    ctx.fillRect(chartArea.left, chartArea.top, x1 - chartArea.left, chartArea.bottom - chartArea.top);
    ctx.font = "12px Roboto";
    ctx.fillStyle = "#777";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText("warm-up", (chartArea.left + x1) / 2, chartArea.bottom - 4);
    ctx.restore();
  },
});
const A = dfa_a1, S = A.stages;
const pt = (x, y) => ({ x, y });
const seg = (p, q, color, dash = []) => ({ type: "line", data: [p, q], borderColor: color, borderDash: dash, borderWidth: 1.5, radius: 0 });
const a1Axis = { type: "linear", reverse: true, min: 0.3, max: 1.3, title: { display: true, text: "DFA-α1 (reversed: harder →)" } };
// Text at data coordinates: [x, y, text, align]
const labels = items => ({
  id: "labels",
  afterDatasetsDraw({ ctx, scales: { x, y } }) {
    ctx.save();
    ctx.font = "12px Roboto";
    ctx.fillStyle = "#555";
    ctx.textBaseline = "bottom";
    for (const [vx, vy, text, align = "left"] of items) {
      ctx.textAlign = align;
      ctx.fillText(text, x.getPixelForValue(vx) + (align === "left" ? 4 : -4), y.getPixelForValue(vy) - 3);
    }
    ctx.restore();
  },
});
const stagePts = S.mph.map((_, i) => pt(S.a1[i], S.lac[i]));
const stageStyle = { type: "scatter", radius: 5, borderWidth: 2, borderColor: "#0072B2",
  backgroundColor: S.dirty.map(d => (d ? "#fff" : "#0072B2")), order: 0 };
const errBars = S.mph.map((_, i) => seg(pt(S.lo[i], S.lac[i]), pt(S.hi[i], S.lac[i]), "#0072B2"));
const mphLabels = S.mph.map((v, i) => [S.a1[i], S.lac[i], `${v}`, "right"]);

new Chart(document.getElementById("lactateA1Chart"), {
  plugins: [labels([...mphLabels, [1.3, A.baseline, `baseline (${A.baseline.toFixed(2)} mmol/L)`]])],
  data: {
    datasets: [
      { ...stageStyle, data: stagePts },
      ...errBars,
      { type: "line", data: A.band.map(r => pt(r[0], r[1])), borderWidth: 0, radius: 0, fill: "+1", backgroundColor: "#87CEEB40" },
      { type: "line", data: A.band.map(r => pt(r[0], r[3])), borderWidth: 0, radius: 0 },
      { type: "line", data: A.band.map(r => pt(r[0], r[2])), borderColor: "#87CEEB", borderWidth: 3, radius: 0 },
      seg(pt(0.3, A.baseline), pt(1.3, A.baseline), "#00000050", [4, 4]),
      seg(pt(0.75, 0.5), pt(0.75, 20), "#00000050", [10, 5]),
      seg(pt(0.5, 0.5), pt(0.5, 20), "#00000050", [10, 5]),
    ],
  },
  options: {
    scales: { x: a1Axis, y: { type: "logarithmic", min: 0.8, max: 12, title: { display: true, text: "Lactate (mmol/L, log scale)" } } },
    plugins: { legend: { display: false }, tooltip: { enabled: false } },
  },
});

for (const [aid, r] of Object.entries(A.drift)) {
  const canvas = document.getElementById(`drift${aid}`);
  const xy = (xs, ys) => xs.map((x, i) => pt(x, ys[i]));
  new Chart(canvas, {
    plugins: [warmup(r.sched), labels([[0, 0.75, "0.75"], [0, 0.5, "0.5"]])],
    data: {
      datasets: [
        { type: "scatter", data: xy(r.t, r.a1), backgroundColor: "#0072B240", radius: 2, label: "α1 (2-min windows)" },
        { type: "line", data: xy(r.t, r.med), borderColor: "#0072B2", borderWidth: 3, radius: 0, spanGaps: false, label: "α1, 5-min median" },
        { type: "line", data: xy(r.hr_t, r.hr), borderColor: "#D55E00", borderWidth: 1.5, radius: 0, yAxisID: "hr", label: "Heart rate" },
        seg(pt(0, 0.75), pt(r.end, 0.75), "#00000050", [10, 5]),
        seg(pt(0, 0.5), pt(r.end, 0.5), "#00000050", [10, 5]),
      ],
    },
    options: {
      scales: {
        x: { type: "linear", min: 0, max: Math.ceil(r.end), title: { display: true, text: "Running time (min)" } },
        y: { min: 0.3, max: 1.6, title: { display: true, text: "DFA-α1" } },
        hr: { position: "right", min: 100, max: 190, grid: { drawOnChartArea: false }, title: { display: true, text: "Heart rate (bpm)" } },
      },
      plugins: {
        title: { display: true, text: r.label },
        legend: { labels: { filter: item => item.text } },
        tooltip: { enabled: false },
      },
    },
  });
}

{
  const r = A.test, xy = (xs, ys) => xs.map((x, i) => pt(x, ys[i]));
  const draws = S.end.map((e, i) => pt(e - 1, S.a1[i]));  // window centres, 1 min before each blood draw
  new Chart(document.getElementById("lactateTestChart"), {
    plugins: [warmup(r.sched), labels([[0, 0.75, "0.75"], [0, 0.5, "0.5"]])],
    data: {
      datasets: [
        { type: "scatter", data: xy(r.t, r.a1), backgroundColor: "#0072B240", radius: 2, label: "α1 (2-min windows)" },
        { type: "scatter", data: draws, radius: 5, borderWidth: 2, borderColor: "#0072B2",
          backgroundColor: S.dirty.map(d => (d ? "#fff" : "#0072B2")), label: "α1 at each blood draw" },
        { type: "line", data: xy(r.hr_t, r.hr), borderColor: "#D55E00", borderWidth: 1.5, radius: 0, yAxisID: "hr", label: "Heart rate" },
        seg(pt(0, 0.75), pt(r.end, 0.75), "#00000050", [10, 5]),
        seg(pt(0, 0.5), pt(r.end, 0.5), "#00000050", [10, 5]),
      ],
    },
    options: {
      scales: {
        x: { type: "linear", min: 0, max: Math.ceil(r.end), title: { display: true, text: "Time since running started (min)" } },
        y: { min: 0.3, max: 1.6, title: { display: true, text: "DFA-α1" } },
        hr: { position: "right", min: 60, max: 190, grid: { drawOnChartArea: false }, title: { display: true, text: "Heart rate (bpm)" } },
      },
      plugins: {
        title: { display: true, text: "Dec 16 lactate test" },
        legend: { labels: { filter: item => item.text } },
        tooltip: { enabled: false },
      },
    },
  });
}
