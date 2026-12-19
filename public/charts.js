function profileCharts(data) {
  const items = (key) => data[key].split(",").map((value) => value.trim());
  const scores = (key) => items(key).map(Number);
  const primary = ["#6956f9", "#9079f6"];
  const secondary = ["#06c2e6", "#20b6f3"];
  const info = ["#126de7", "#00ddec"];
  const success = ["#09a99c", "#50efd9"];
  const skillsPalette = [
    info,
    secondary,
    success,
    ["#f2f4f9", "#cfd4de"],
    ["#363b43", "#4d4c5a"],
  ];
  const creativityPalette = [
    primary,
    ["#f7ae2b", "#ffc42c"],
    ["#ec1e46", "#ff4767"],
    success,
    secondary,
  ];
  const gradients = (prefix, palette) =>
    `<defs>${palette
      .map(([start, end], i) => {
        const id = `${prefix}-${i}`;
        if (prefix === "creativity") {
          return `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="100" cy="100" r="96">
          <stop offset="67%" stop-color="${start}"/>
          <stop offset="76%" stop-color="${end}"/>
          <stop offset="82%" stop-color="color-mix(in srgb, ${end} 75%, white)"/>
          <stop offset="91%" stop-color="${end}"/>
          <stop offset="100%" stop-color="color-mix(in srgb, ${start} 78%, #172b57)"/>
        </radialGradient>`;
        }
        return `<linearGradient id="${id}" x2="85%" y2="100%">
        <stop stop-color="color-mix(in srgb, ${end} 55%, white)"/>
        <stop offset="32%" stop-color="${end}"/>
        <stop offset="47%" stop-color="color-mix(in srgb, ${end} 85%, white)"/>
        <stop offset="54%" stop-color="${start}"/>
        <stop offset="100%" stop-color="color-mix(in srgb, ${start} 77%, #172b57)"/>
      </linearGradient>`;
      })
      .join("")}
    <filter id="${prefix}-bevel" x="-20%" y="-20%" width="140%" height="145%" color-interpolation-filters="sRGB">
      <feDropShadow dx="0.5" dy="3.8" stdDeviation="2.2" flood-color="#172b57" flood-opacity=".38" result="raised"/>
      <feOffset in="SourceAlpha" dx="2.2" dy="3" result="offset"/>
      <feComposite in="SourceAlpha" in2="offset" operator="out" result="edge"/>
      <feFlood flood-color="#fff" flood-opacity=".84" result="shine"/>
      <feComposite in="shine" in2="edge" operator="in" result="highlight"/>
      <feOffset in="SourceAlpha" dx="-2" dy="-3" result="reverseOffset"/>
      <feComposite in="SourceAlpha" in2="reverseOffset" operator="out" result="lowerEdge"/>
      <feFlood flood-color="#14284e" flood-opacity=".34" result="edgeShade"/>
      <feComposite in="edgeShade" in2="lowerEdge" operator="in" result="bevelShade"/>
      <feMerge><feMergeNode in="raised"/><feMergeNode in="bevelShade"/><feMergeNode in="highlight"/></feMerge>
    </filter></defs>`;
  const skills = scores("Skill scores"),
    shares = scores("Design shares");
  const datum = (label, value) => {
    const description = esc(label + " · " + value);
    return `tabindex="0" role="img" aria-label="${description}" data-chart-value="${description}"`;
  };
  const skillNames = items("Skills");
  const creativityNames = items("Creativity");
  const point = (angle, radius) =>
    [100 + Math.sin(angle) * radius, 100 - Math.cos(angle) * radius].join(" ");
  const step = (Math.PI * 2) / skills.length;
  const polar = skills
    .map((v, i) => {
      const r = v * 0.98;
      return `<path filter="url(#skills-bevel)" ${datum(skillNames[i], v + "%")} fill="url(#skills-${i})" d="M100 100 L${point(i * step, r)} A${r} ${r} 0 0 1 ${point((i + 1) * step, r)}Z"/>`;
    })
    .join("");
  let offset = 0;
  const donut = shares
    .map((v, i) => {
      const slice = `    <circle filter="url(#creativity-bevel)" ${datum(creativityNames[i], v + "%")} cx="100" cy="100" r="80" fill="none" stroke="url(#creativity-${i})" stroke-width="32" pathLength="100" stroke-dasharray="${Math.max(0, v - 0.4)} 100" stroke-dashoffset="${-offset}" transform="rotate(-90 100 100)"/>`;
      offset += v;
      return slice;
    })
    .join("");
  function card(title, role, plot, values, palette, unit) {
    return `<div class="liquid-glass chart"><h2>${title}</h2><div class="chart-role">${role}</div>
    <svg class="radial-chart" viewBox="0 0 200 200" stroke="white" stroke-width="2" role="group" aria-label="${title}">${gradients(title.toLowerCase(), palette)}${plot}</svg>
    <ul>${items(title)
      .map(
        (name, i) =>
          `<li><i style="background:linear-gradient(90deg,${palette[i].join(",")})"></i>${esc(name)}<b>${values[i]}${unit}</b></li>`,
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
      return `<g class="chart-line series-${j}" fill="none" stroke-linecap="round">
        <path pathLength="1" class="chart-line-shadow" d="${path}" stroke="currentColor" stroke-width="6"/>
        <path pathLength="1" class="chart-line-body" d="${path}" stroke="currentColor" stroke-width="4.5"/>
        <path pathLength="1" class="chart-line-glint" d="${path}" stroke="white" stroke-opacity=".64" stroke-width="1.3" transform="translate(0 -1)"/>
      </g>`;
    })
    .join("");
  const labels = series
    .map(({ name, values }, j) =>
      values
        .map((v, i) => {
          const other = series[1 - j].values[i];
          const shift =
            Math.abs(other - v) < 14
              ? v > other || (v === other && j === 0)
                ? -15
                : 15
              : v >= 98
                ? 15
                : -15;
          return `<g ${datum(name + " (" + months[i] + ")", v + "/100")} class="chart-value series-${j}" transform="translate(${x(i)} ${y(v)})">
            <circle class="chart-dot" r="5" fill="currentColor" stroke="#fff" stroke-width="1.2"/>
            <ellipse cx="-1.2" cy="-1.5" rx="2" ry="1" fill="white" opacity=".9"/>
            <g transform="translate(0 ${shift})"><rect x="-13" y="-9" width="26" height="18" rx="5" fill="currentColor" stroke="white"/><text y="4" fill="white">${v}</text></g></g>`;
        })
        .join(""),
    )
    .join("");
  return `<div class="charts">
  ${card("Skills", "Developer", polar, skills, skillsPalette, "%")}
  ${card("Creativity", "Designer", donut, shares, creativityPalette, "%")}
  <div class="liquid-glass chart performance"><h2>Performance</h2>
  <div class="chart-role">Monthly scores out of 100</div>
  <div class="series-key">${series.map(({ name }, j) => `<span class="series-${j}"><i></i>${name}</span>`).join("")}</div>
  <svg viewBox="0 0 360 214" role="group" aria-label="Monthly performance scores" text-anchor="middle" fill="currentColor" font-size="12" font-weight="700">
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
  closeChartTooltip();
  for (const target of root.querySelectorAll("[data-chart-value]")) {
    for (const event of ["pointerenter", "focus", "click"]) {
      target.addEventListener(event, () => showChartTooltip(target));
    }
    for (const event of ["pointerleave", "blur"]) {
      target.addEventListener(event, (event) => {
        if (event.pointerType !== "touch") closeChartTooltip();
      });
    }
  }
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (const chart of root.querySelectorAll(".chart")) {
    chart.classList.add("chart-pending");
    chartObserver.observe(chart);
  }
}

const chartTooltip = document.createElement("div");
chartTooltip.className = "liquid-glass chart-tooltip";
chartTooltip.setAttribute("role", "tooltip");
chartTooltip.hidden = true;
document.body.append(chartTooltip);

let tooltipTarget;
function showChartTooltip(target) {
  tooltipTarget = target;
  chartTooltip.textContent = target.dataset.chartValue;
  chartTooltip.hidden = false;
  const bounds = target.getBoundingClientRect();
  const { width, height } = chartTooltip.getBoundingClientRect();
  const left = Math.min(
    window.innerWidth - width - 8,
    Math.max(8, bounds.left + (bounds.width - width) / 2),
  );
  const top = bounds.top - height - 8;
  chartTooltip.style.left = left + "px";
  chartTooltip.style.top = (top >= 8 ? top : bounds.bottom + 8) + "px";
}

function closeChartTooltip() {
  chartTooltip.hidden = true;
}

document.addEventListener("pointerdown", (event) => {
  if (!event.target.closest("[data-chart-value]")) closeChartTooltip();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeChartTooltip();
});
window.addEventListener(
  "scroll",
  () => {
    if (chartTooltip.hidden) return;
    const target = tooltipTarget;
    const bounds = target.getBoundingClientRect();
    if (bounds.top < 0 || bounds.bottom > window.innerHeight)
      closeChartTooltip();
    else showChartTooltip(target);
  },
  true,
);
window.addEventListener("resize", closeChartTooltip);
