// Charts are 2:1 at the full 768px column and get taller as the screen narrows, up to square on phones.
// <canvas data-min-ratio="1.5"> caps how tall a chart gets.
Chart.defaults.onResize = (chart, { width }) => {
  const r = Math.min(2, Math.max(+chart.canvas.dataset.minRatio || 1, width / 384));
  if (chart.options.aspectRatio !== r) { chart.options.aspectRatio = r; chart.resize(); }
};
