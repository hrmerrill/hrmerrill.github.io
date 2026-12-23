Chart.defaults.font.family = "Roboto";
Chart.defaults.plugins.legend.labels.padding = 20;
const D = simpler_lactate;
const dateColor = { "2025-02-22": "#E69F00", "2025-03-24": "#0072B2" };
const dateLabel = { "2025-02-22": "Feb test", "2025-03-24": "March test" };
const xAxis = (min, max) => ({ type: "linear", min, max, title: { display: true, text: "Heart rate (bpm)" } });

const fit = [
  ...D.sample_curves.map(c => ({
    type: "line", data: c, borderColor: "#87CEEB30", borderWidth: 1, radius: 0, order: 3,
    label: "posterior draw",
  })),
  { type: "line", data: D.median_curve, borderColor: "#87CEEB", borderWidth: 3, radius: 0, label: "posterior median fit", order: 2 },
  { type: "line", data: [{ x: 60, y: D.levels.baseline }, { x: 200, y: D.levels.baseline }], borderColor: "#00000050", borderDash: [4, 4], radius: 0, label: `baseline (${D.levels.baseline.toFixed(2)})` },
  { type: "line", data: [{ x: 60, y: 2 }, { x: 200, y: 2 }], borderColor: "#00000050", borderDash: [10, 5], radius: 0, label: "2 mmol/L" },
  { type: "line", data: [{ x: 60, y: 4 }, { x: 200, y: 4 }], borderColor: "#00000050", borderDash: [10, 5], radius: 0, label: "4 mmol/L" },
];
const byDate = Object.entries(dateColor).map(([date, c]) => ({
  type: "scatter", label: dateLabel[date], backgroundColor: c, radius: 4, order: 1,
  data: D.points.filter(p => p.date === date),
}));

// Label the reference lines on the chart instead of in the legend.
const refLabels = {
  id: "refLabels",
  afterDatasetsDraw({ ctx, chartArea, scales: { y } }) {
    ctx.save();
    ctx.font = "12px Roboto";
    ctx.fillStyle = "#555";
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 4;
    ctx.textAlign = "right";  // right edge is clear of data: the curve is well above 4 mmol/L there
    // baseline sits just under 2 mmol/L, so its label goes below its line
    for (const [v, text, below] of [[D.levels.baseline, `baseline (${D.levels.baseline.toFixed(2)} mmol/L)`, true], [2, "2 mmol/L"], [4, "4 mmol/L"]]) {
      ctx.textBaseline = below ? "top" : "bottom";
      const py = y.getPixelForValue(v) + (below ? 2 : -2);
      ctx.strokeText(text, chartArea.right - 4, py);
      ctx.fillText(text, chartArea.right - 4, py);
    }
    ctx.restore();
  },
};

new Chart(document.getElementById("lactateChart"), {
  plugins: [refLabels],
  data: { datasets: [...byDate, ...fit] },
  options: {
    scales: {
      x: xAxis(60, 190),
      y: { title: { display: true, text: "Lactate (mmol/L)" }, min: 0 },
    },
    plugins: { legend: { labels: { filter: (i, d) => d.datasets[i.datasetIndex].type === "scatter" } } },
  },
});

// Annotate each density at its peak with "median (90% CI lo–hi)" instead of putting numbers in the legend.
const peakLabels = {
  id: "peakLabels",
  afterDatasetsDraw(chart) {
    const { ctx, chartArea, scales: { x, y } } = chart;
    ctx.save();
    ctx.font = "12px Roboto";
    ctx.textBaseline = "bottom";
    ctx.textAlign = "left";
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 4;
    ctx.fillStyle = "#333";
    chart.data.datasets.forEach(ds => {
      const peak = ds.data.reduce((a, b) => (b.y > a.y ? b : a));
      const w = ctx.measureText(ds.note).width, py = y.getPixelForValue(peak.y) - 4;
      const px = Math.min(Math.max(x.getPixelForValue(peak.x) - w * { left: 0, center: .5, right: 1 }[ds.align], chartArea.left), chartArea.right - w);  // keep labels inside the plot on narrow screens
      ctx.strokeText(ds.note, px, py);  // white halo keeps labels legible over other densities
      ctx.fillText(ds.note, px, py);
    });
    ctx.restore();
  },
};

function densityChart(id, series) {
  new Chart(document.getElementById(id), {
    type: "line",
    plugins: [peakLabels],
    data: {
      datasets: series.map(([key, label, color, align = "center"]) => {
        const s = D.summary[key];
        return {
          label, align, note: `${s.median.toFixed(0)} (90% CI ${s.lo.toFixed(0)}–${s.hi.toFixed(0)})`,
          data: D.density[key].filter(p => p.y > 1e-6), // near-zero tails lie on the fill baseline and break GPU fills (Android Chrome)
          backgroundColor: color, borderWidth: 0, fill: true, radius: 0, tension: 0.4,
        };
      }),
    },
    options: {
      scales: { x: xAxis(100, 150), y: { display: false, grace: "10%" } },
    },
  });
}
// Peaks of the two crossing estimates sit ~4 bpm apart, so their labels fan out left/right.
densityChart("aetChart", [
  ["LT1 breakpoint", "first breakpoint", "#0000FF66"],
  ["cross 2", "lactate > 2 mmol/L", "#87CEEB99", "left"],
  ["cross baseline", "lactate > baseline", "#00008B66", "right"],
]);

// Forest plot: one row per (criterion, model), one bar per test; bar = 90% CI, dot = median.
const medianDots = {
  id: "medianDots",
  afterDatasetsDraw(chart) {
    const { ctx, scales: { x } } = chart;
    ctx.save();
    chart.data.datasets.forEach((ds, i) => chart.getDatasetMeta(i).data.forEach((bar, j) => {
      ctx.fillStyle = "#333";
      ctx.beginPath();
      ctx.arc(x.getPixelForValue(ds.data[j].median), bar.y, 4, 0, 2 * Math.PI);
      ctx.fill();
    }));
    ctx.restore();
  },
};
function forestChart(id, threshold, [janColor, febColor], xRange) {
  const data = compare.filter(r => r.threshold === threshold);
  const rows = [...new Set(data.map(r => `${r.criterion} · ${r.model}`))];
  new Chart(document.getElementById(id), {
    type: "bar",
    plugins: [medianDots],
    data: {
      labels: rows,
      datasets: [["January", janColor], ["Feb/March", febColor]].map(([test, color]) => ({
        label: `${test} tests`, backgroundColor: color, barPercentage: 0.5,
        data: data.filter(r => r.test === test).map(r => ({ y: `${r.criterion} · ${r.model}`, x: [r.lo, r.hi], median: r.median })),
      })),
    },
    options: {
      indexAxis: "y",
      scales: { x: xAxis(...xRange), y: {
        ticks: { callback: i => rows[i].split(" · "), autoSkip: false },
        afterFit: s => { s.width += 8; },  // ponytail: axis is measured before Roboto loads; pad instead of waiting on document.fonts
      } },
      plugins: {
        tooltip: { callbacks: { label: c => `${c.dataset.label}: ${c.raw.median.toFixed(0)} (90% CI ${c.raw.x[0].toFixed(0)}–${c.raw.x[1].toFixed(0)})` } },
      },
    },
  });
}
forestChart("compareChart", 1, ["#87CEEB", "#0000FF99"], [90, 170]);
forestChart("ltChart", 2, ["#90EE90", "#00800099"], [150, 190]);
