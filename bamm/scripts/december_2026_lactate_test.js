Chart.defaults.font.family = "Roboto";
Chart.defaults.plugins.legend.labels.padding = 20;
const D = december_2026;
const xAxis = (min, max) => ({ type: "linear", min, max, title: { display: true, text: "Heart rate (bpm)" } });
const base = D.baseline;

const hline = (y, dash) => ({ type: "line", data: [{ x: 60, y }, { x: 190, y }], borderColor: "#00000050", borderDash: dash, radius: 0 });
const refs = [[base, [4, 4], `baseline (${base.toFixed(2)} mmol/L)`], [4, [10, 5], "4 mmol/L"]];
// Label the reference lines on the chart; no legend needed.
const refLabels = {
  id: "refLabels",
  afterDatasetsDraw({ ctx, chartArea, scales: { y } }) {
    ctx.save();
    ctx.font = "12px Roboto";
    ctx.fillStyle = "#555";
    ctx.textBaseline = "bottom";
    for (const [v, , text] of refs) ctx.fillText(text, chartArea.left + 4, y.getPixelForValue(v) - 2);
    ctx.restore();
  },
};
new Chart(document.getElementById("lactateChart"), {
  plugins: [refLabels],
  data: {
    datasets: [
      { type: "scatter", backgroundColor: "#0072B2", radius: 4, order: 1, data: D.points },
      ...D.sample_curves.map(c => ({ type: "line", data: c, borderColor: "#87CEEB30", borderWidth: 1, radius: 0, order: 3 })),
      { type: "line", data: D.median_curve, borderColor: "#87CEEB", borderWidth: 3, radius: 0, order: 2 },
      ...refs.map(([v, dash]) => hline(v, dash)),
    ],
  },
  options: {
    scales: { x: xAxis(60, 190), y: { title: { display: true, text: "Lactate (mmol/L)" }, min: 0 } },
    plugins: { legend: { display: false } },
  },
});

// Dashed line at each median; each threshold's labels share a row (old left of its line, new right of it)
// with an arrow old -> new between the lines.
const medianArrows = {
  id: "medianArrows",
  afterDatasetsDraw(chart) {
    const { ctx, chartArea, scales: { x } } = chart;
    ctx.save();
    ctx.font = "12px Roboto";
    ctx.textBaseline = "middle";
    const pos = chart.data.datasets.map((ds, i) => {
      const px = x.getPixelForValue(ds.median), py = chartArea.top + 30 + 20 * (1 - Math.floor(i / 2));
      ctx.strokeStyle = ctx.fillStyle = series[i][1].slice(0, 7);
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(px, chartArea.top);
      ctx.lineTo(px, chartArea.bottom);
      ctx.stroke();
      ctx.fillStyle = "#333";
      ctx.textAlign = i % 2 ? "left" : "right";
      ctx.fillText(ds.median.toFixed(0), px + (i % 2 ? 4 : -4), py);
      return { x: px, y: py };
    });
    ctx.setLineDash([]);
    ctx.strokeStyle = "#333";
    for (let i = 0; i < pos.length; i += 2) {
      const [a, b] = [pos[i], pos[i + 1]];
      ctx.beginPath();
      ctx.moveTo(a.x + 2, a.y);
      ctx.lineTo(b.x - 2, b.y);
      ctx.lineTo(b.x - 8, b.y - 4);
      ctx.moveTo(b.x - 2, b.y);
      ctx.lineTo(b.x - 8, b.y + 4);
      ctx.stroke();
    }
    ctx.restore();
  },
};
// Cap the y-axis just above the AeT peaks; the sharp LT posteriors are truncated and fade out at the top (as on the home page).
const yMax = 1.3 * Math.max(...["AeT Feb/March", "AeT Dec 2026"].flatMap(k => D.density[k].map(p => p.y)));
const fadeTop = color => ({ chart: { ctx, chartArea } }) => {
  if (!chartArea) return color;
  const g = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.top + 0.3 * chartArea.height);
  g.addColorStop(0, color.slice(0, 7) + "00");
  g.addColorStop(1, color);
  return g;
};
// Order matters: (old, new) pairs per threshold, for the arrows.
const series = [
  ["AeT Feb/March", "#87CEEB99", "AeT, Spring '25"], ["AeT Dec 2026", "#0000FF66", "AeT, Winter '26"],
  ["LT Feb/March", "#90EE9999", "LT, Spring '25"], ["LT Dec 2026", "#00800066", "LT, Winter '26"],
];
new Chart(document.getElementById("thresholdChart"), {
  type: "line",
  plugins: [medianArrows],
  data: {
    datasets: series.map(([key, color, label]) => {
      return {
        label, median: D.summary[key].median,
        data: D.density[key], backgroundColor: key.startsWith("LT") ? fadeTop(color) : color,
        borderWidth: 0, fill: true, radius: 0, tension: 0.4,
      };
    }),
  },
  options: {
    scales: { x: xAxis(100, 190), y: { display: false, min: 0, max: yMax } },
    plugins: {
      legend: {
        labels: { // solid swatches; the faded gradients are transparent where the legend samples them
          generateLabels: c => Chart.defaults.plugins.legend.labels.generateLabels(c).map((l, i) => ({ ...l, fillStyle: series[i][1] })),
        },
      },
    },
  },
});
