Chart.defaults.font.family = "Roboto";
const D = simpler_lactate;
const dateColor = { "2025-02-22": "#E69F00", "2025-03-24": "#0072B2" };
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
  type: "scatter", label: date, backgroundColor: c, radius: 4, order: 1,
  data: D.points.filter(p => p.date === date),
}));

new Chart(document.getElementById("lactateChart"), {
  data: { datasets: [...byDate, ...fit] },
  options: {
    scales: {
      x: xAxis(60, 190),
      y: { title: { display: true, text: "Lactate (mmol/L)" }, min: 0 },
    },
    plugins: { legend: { labels: { filter: (i, d) => d.datasets[i.datasetIndex].label !== "posterior draw" } } },
  },
});

function densityChart(id, series) {
  new Chart(document.getElementById(id), {
    type: "line",
    data: {
      datasets: series.map(([key, label, color]) => {
        const s = D.summary[key];
        return {
          label: `${label}: ${s.median.toFixed(0)} (90% CI ${s.lo.toFixed(0)}–${s.hi.toFixed(0)})`,
          data: D.density[key], backgroundColor: color, borderWidth: 0, fill: true, radius: 0, tension: 0.4,
        };
      }),
    },
    options: {
      scales: { x: xAxis(100, 190), y: { display: false } },
    },
  });
}
densityChart("aetChart", [
  ["LT1 breakpoint", "first breakpoint", "#0000FF66"],
  ["cross 2", "lactate > 2 mmol/L", "#FF000066"],
  ["cross baseline", "lactate > baseline", "#00AA0066"],
]);
densityChart("ltChart", [
  ["LT2 breakpoint", "second breakpoint", "#0000FF66"],
  ["cross 4", "lactate > 4 mmol/L", "#FF000066"],
]);
