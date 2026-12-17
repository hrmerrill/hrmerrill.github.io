const ctx = document.getElementById('myChart').getContext('2d');

// AeT/LT posteriors from the December 2026 test (documentation/december_2026_lactate_test.html).
// ponytail: drop the small minor mode near 110 bpm; median lines use the full posterior summaries
const AeT = december_2026.density['AeT Dec 2026'].filter(p => p.x >= 130);
const LT = december_2026.density['LT Dec 2026'];
// Cap the y-axis just above the AeT peak; the sharp LT and Max posteriors are truncated and fade out at the top.
// Median of a density given as {x, y} points (trapezoid CDF, linear interpolation).
function median(pts) {
  const c = [0];
  for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + (pts[i].x - pts[i - 1].x) * (pts[i].y + pts[i - 1].y) / 2);
  const half = c.at(-1) / 2, i = c.findIndex(v => v >= half);
  return pts[i - 1].x + (pts[i].x - pts[i - 1].x) * (half - c[i - 1]) / (c[i] - c[i - 1]);
}
const medians = [
  [december_2026.summary['AeT Dec 2026'].median, '#0000FF'],
  [december_2026.summary['LT Dec 2026'].median, '#00AA00'],
  [median(JSON.parse(max_kde)), '#E6C200'],
];
// ponytail: inline plugin instead of chartjs-plugin-annotation for three lines
const medianLines = {
  id: 'medianLines',
  afterDatasetsDraw({ ctx, chartArea, scales }) {
    ctx.save();
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 1.5;
    ctx.font = '12px Roboto';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    for (const [m, color] of medians) {
      const x = scales.x.getPixelForValue(m);
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, chartArea.top);
      ctx.lineTo(x, chartArea.bottom);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.fillText(Math.round(m), x - 4, chartArea.top + 2);
    }
    ctx.restore();
  }
};
const yMax = 2.0 * Math.max(...AeT.map(p => p.y));
function fadeLT({ chart: { ctx, chartArea } }) {
  if (!chartArea) return '#00FF0099';
  const g = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.top + 0.3 * chartArea.height);
  g.addColorStop(0, '#00FF0000');
  g.addColorStop(1, '#00FF0099');
  return g;
}
// Canvas gradients run in one direction, so build the top and right-tail fades on an offscreen
// canvas (CSS pixels; the chart's devicePixelRatio transform scales the pattern) and use it as a pattern.
function fadeMax(context) {
  const { chart } = context;
  const { chartArea, scales } = chart;
  if (!chartArea) return '#FFFF0099';
  const c = document.createElement('canvas');
  c.width = chart.width;
  c.height = chart.height;
  const g = c.getContext('2d');
  const xs = JSON.parse(max_kde).map(p => p.x);
  const h = g.createLinearGradient(scales.x.getPixelForValue(xs.at(-1) - 8), 0, scales.x.getPixelForValue(xs.at(-1)), 0);
  h.addColorStop(0, '#FFFF0099');
  h.addColorStop(1, '#FFFF0000');
  g.fillStyle = h;
  g.fillRect(0, 0, c.width, c.height);
  const v = g.createLinearGradient(0, chartArea.top, 0, chartArea.top + 0.3 * chartArea.height);
  v.addColorStop(0, '#000000');
  v.addColorStop(1, '#00000000');
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = v;
  g.fillRect(0, 0, c.width, c.height);
  return chart.ctx.createPattern(c, 'no-repeat');
}

Chart.defaults.font.family = "Roboto";
const myChart = new Chart(ctx, {
  plugins: [medianLines],
  type: 'line', // Use a line chart for smooth curve
  data: {
    datasets: [
      {
        label: 'AeT',
        data: AeT, // Y-axis values (probabilities)
        borderColor: '#00000000',
        backgroundColor: '#0000FF99',
        borderWidth: 1,
        fill: true, // fill the area under the curve
        tension: 0.4 // Adjust curve smoothness (0 for straight lines)
      },
      {
        label: 'LT',
        data: LT,
        borderColor: '#00000000',
        backgroundColor: fadeLT,
        borderWidth: 1,
        fill: true, // fill the area under the curve
        tension: 0.4 // Adjust curve smoothness (0 for straight lines)
      },
      {
        label: 'Max',
        data: JSON.parse(max_kde), // posterior from garmin-periphery scripts/hrmax.py
        borderColor: '#00000000',
        backgroundColor: fadeMax,
        borderWidth: 1,
        fill: true, // fill the area under the curve
        tension: 0 // hard lower edge at the observed max; smoothing would overshoot it
      }
    ]
  },
  options: {
    responsive: true,
    maintainAspectRatio: true,
    plugins: {
      legend: {
        labels: { // solid swatches for LT and Max; their gradients are transparent where the legend samples it
          generateLabels: c => Chart.defaults.plugins.legend.labels.generateLabels(c)
            .map(l => ({ ...l, fillStyle: { LT: '#00FF0099', Max: '#FFFF0099' }[l.text] ?? l.fillStyle }))
        }
      }
    },
    elements: {
      point: {
        radius: 0
      }
    },
    scales: {
      x: {
        min: 150,
        max: 200,
        title: {
          display: true,
          text: 'Heart rate (bpm)'
        },
        type: "linear",
        grid: {
          display: true
        },
        ticks: {
          stepSize: 10,
          maxRotation: 0,
          minRotation: 0,
          precision: 0
        }
      },
      y: {
        display: false,
        min: 0,
        max: yMax,
        title: {
          display: false,
          text: 'Probability Density'
        },
        grid: {
          display: false
        },
        ticks: {
          callback: function (val, index) {
            return ""; // No y-axis ticks
          }
        },
        beginAtZero: false
      }
    }
  }
});