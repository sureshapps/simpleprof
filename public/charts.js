function profileCharts(data) {
  const items = (key) => data[key].split(",").map((value) => value.trim());
  const scores = (key) => items(key).map(Number);
  const palette = [
    "color-mix(in srgb, var(--Accent) 75%, var(--Ink))",
    "var(--Highlight)",
    "var(--Accent)",
    "color-mix(in srgb, var(--Wave) 70%, var(--Accent))",
    "color-mix(in srgb, var(--Highlight) 55%, var(--Wave))",
  ];
  const skills = scores("Skill scores"),
    shares = scores("Design shares");
  const point = (angle, radius) =>
    [100 + Math.sin(angle) * radius, 100 - Math.cos(angle) * radius].join(" ");
  const step = (Math.PI * 2) / skills.length;
  const polar = skills
    .map((v, i) => {
      const r = v * 0.98;
      return `<path fill="${palette[i]}" d="M100 100 L${point(i * step, r)} A${r} ${r} 0 0 1 ${point((i + 1) * step, r)}Z"/>`;
    })
    .join("");
  let offset = 0;
  const donut = shares
    .map((v, i) => {
      const color = palette[i];
      const slice = `<defs><radialGradient id="slice${i}" gradientUnits="userSpaceOnUse" cx="100" cy="100" r="96">
    <stop offset="65%" stop-color="${color}" stop-opacity=".6"/><stop offset="100%" stop-color="${color}"/></radialGradient></defs>
    <circle cx="100" cy="100" r="80" fill="none" stroke="url(#slice${i})" stroke-width="32" pathLength="100" stroke-dasharray="${Math.max(0, v - 0.4)} 100" stroke-dashoffset="${-offset}" transform="rotate(-90 100 100)"/>`;
      offset += v;
      return slice;
    })
    .join("");
  function card(title, role, plot, values, colors, unit) {
    return `<div class="liquid-glass chart"><h2>${title}</h2><div class="chart-role">${role}</div>
    <svg class="radial-chart" viewBox="0 0 200 200" stroke="white" stroke-width="2" aria-hidden="true">${plot}</svg>
    <ul>${items(title)
      .map(
        (name, i) =>
          `<li><i style="background:${colors[i]}"></i>${esc(name)}<b>${values[i]}${unit}</b></li>`,
      )
      .join("")}</ul></div>`;
  }
  const months = items("Months");
  const series = ["Developer", "Designer"].map((name) => ({
    name,
    values: scores(name),
  }));
  const x = (i) => 36 + i * 51,
    y = (v) => 19 + (100 - v) * 1.58;
  const grid = [0, 25, 50, 75, 100]
    .map(
      (v) =>
        `<path d="M27 ${y(v)} H354" stroke="#cad9f2"/><text x="11" y="${y(v) + 4}">${v}</text>`,
    )
    .join("");
  const lines = series
    .map(({ values }, j) => {
      const path = values
        .map((v, i) =>
          i
            ? `C${x(i) - 25} ${y(values[i - 1])} ${x(i) - 26} ${y(v)} ${x(i)} ${y(v)}`
            : `M36 ${y(v)}`,
        )
        .join(" ");
      return `<path pathLength="1" class="chart-line series-${j}" d="${path}" fill="none" stroke="currentColor" stroke-width="3"/>`;
    })
    .join("");
  const labels = series
    .map(({ values }, j) =>
      values
        .map((v, i) => {
          const other = series[1 - j].values[i];
          const shift =
            Math.abs(other - v) < 14
              ? v > other || (v === other && j === 0)
                ? -10
                : 10
              : 0;
          return `<g class="chart-value series-${j}" transform="translate(${x(i)} ${y(v) + shift})"><rect x="-13" y="-9" width="26" height="18" rx="5" fill="currentColor" stroke="white"/><text y="4" fill="white">${v}</text></g>`;
        })
        .join(""),
    )
    .join("");
  return `<div class="charts">
  ${data["Show sample data label"] ? '<span class="sample-note">Sample data</span>' : ""}
  ${card("Skills", "Developer", polar, skills, palette, "%")}
  ${card("Creativity", "Designer", donut, shares, palette, "%")}
  <div class="liquid-glass chart performance"><h2>Performance</h2>
  <div class="chart-role">Monthly scores out of 100</div>
  <div class="series-key">${series.map(({ name }, j) => `<span class="series-${j}"><i></i>${name}</span>`).join("")}</div>
  <svg viewBox="0 0 360 214" role="img" aria-label="${months.map((m, i) => esc(m) + " Developer " + series[0].values[i] + ", Designer " + series[1].values[i]).join(". ")}" text-anchor="middle" fill="currentColor" font-size="12" font-weight="700">
  ${grid}${lines}${labels}${months.map((m, i) => `<text x="${x(i)}" y="209">${esc(m)}</text>`).join("")}
  </svg></div></div>`;
}

// Start the animation when each card enters the scrolling viewport.
const chartObserver = new IntersectionObserver(
  (entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("chart-visible");
      observer.unobserve(entry.target);
    }
  },
  { threshold: 0.25 },
);

function observeProfileCharts(root) {
  chartObserver.disconnect();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (const chart of root.querySelectorAll(".chart")) {
    chart.classList.add("chart-pending");
    chartObserver.observe(chart);
  }
}
