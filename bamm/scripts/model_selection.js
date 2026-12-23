Chart.defaults.font.family = "Roboto";
Chart.defaults.plugins.legend.labels.padding = 20;
const tests = [["January", "#87CEEB"], ["Feb/March", "#0072B2"]];
const models = ["GP", "monotone GP", "exponential"];

// Forest plot: one row per model, one bar per test; bar = interval, dot = point estimate.
const pointDots = {
  id: "pointDots",
  afterDatasetsDraw(chart) {
    const { ctx, scales: { x } } = chart;
    ctx.save();
    ctx.fillStyle = "#333";
    chart.data.datasets.forEach((ds, i) => chart.getDatasetMeta(i).data.forEach((bar, j) => {
      ctx.beginPath();
      ctx.arc(x.getPixelForValue(ds.data[j].mid), bar.y, 4, 0, 2 * Math.PI);
      ctx.fill();
    }));
    ctx.restore();
  },
};
// get(row) -> [lo, hi, mid]
function forestChart(id, title, get) {
  new Chart(document.getElementById(id), {
    type: "bar",
    plugins: [pointDots],
    data: {
      labels: models,
      datasets: tests.map(([test, color]) => ({
        label: test, backgroundColor: color, barPercentage: 0.6,
        data: models.map(m => {
          const [lo, hi, mid] = get(model_selection.find(r => r.test === test && r.model === m));
          return { y: m, x: [lo, hi], mid };
        }),
      })),
    },
    options: {
      indexAxis: "y",
      scales: {
        x: { title: { display: true, text: title } },
        y: { afterFit: s => { s.width += 8; } },  // ponytail: axis is measured before Roboto loads; pad instead of waiting on document.fonts
      },
      plugins: {
        tooltip: { callbacks: { label: c => `${c.dataset.label}: ${c.raw.mid.toFixed(2)} (${c.raw.x[0].toFixed(2)} to ${c.raw.x[1].toFixed(2)})` } },
      },
    },
  });
}
const pmSE = ({ est, se }) => [est - se, est + se, est];
forestChart("inRmseChart", "In-sample RMSE (mmol/L), 90% CI", ({ in_rmse: r }) => [r.lo, r.hi, r.median]);
forestChart("looRmseChart", "LOO RMSE (mmol/L), ± 1 SE", r => pmSE(r.loo_rmse));
forestChart("elpdChart", "ELPD-LOO difference from best model, ± 1 SE", r => pmSE(r.elpd_diff));
