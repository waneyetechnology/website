/* Dependency-free, DPR-aware canvas benchmark studio with crosshair & floating tooltip. */
window.mountChart = function (W, state = {}) {
  window.waneyeChart?.destroy();
  const { $, $$, r, t, esc, colors, delta } = W;
  const canvas = $("#indexCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  let selected = Math.min(state.selected ?? 0, r.indices.length - 1),
    frame = state.frame ?? "1D",
    compare = state.compare ?? false,
    hover = null,
    hidden = new Set(state.hidden || []),
    width = 0,
    height = 305;

  const fmt = (n) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function calendarStamp(n) {
    const start = Date.UTC(2026, frame === "3M" ? 5 : frame === "1M" ? 6 : 7, frame === "3M" ? 1 : frame === "1M" ? 31 : 24);
    const d = new Date(start + Math.round((n / 95) * (Date.UTC(2026, 7, 28) - start) / 86400000) * 86400000);
    return W.zh ? `${d.getUTCMonth() + 1}月${d.getUTCDate()}日` : `${d.getUTCDate()} ${months[d.getUTCMonth()]}`;
  }

  function selectedItems() {
    return compare ? r.compare.filter((i) => !hidden.has(i.symbol)) : [r.indices[selected]];
  }

  function update() {
    $$(".tape [data-focus-index]").forEach((b) => {
      const on = +b.dataset.focusIndex === selected;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on);
    });
    const item = r.indices[selected];
    const a = item.series[frame];
    $("#chartQuote").innerHTML =
      `<div class="chart-quote-wrap"><span class="idx-label">${esc(item.name)} <span class="idx-sym">${esc(item.symbol)}</span></span><div class="quote-line"><b class="mono quote">${item.price}</b>${delta(item)}</div></div>`;
    $$("[data-index]").forEach((b) => {
      const on = +b.dataset.index === selected;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on);
    });
    $$("[data-frame]").forEach((b) => {
      const on = b.dataset.frame === frame;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on);
    });
    $("#compare").classList.toggle("active", compare);
    $("#compare").setAttribute("aria-pressed", compare);
    $("#chartLegend").innerHTML = compare
      ? r.compare
          .map(
            (i, n) =>
              `<button data-legend="${i.symbol}" aria-pressed="${!hidden.has(i.symbol)}" style="--series:${colors[n]}" class="legend ${hidden.has(i.symbol) ? "disabled" : ""}"><i></i>${esc(i.name)}</button>`,
          )
          .join("")
      : "";
    const lo = Math.min(...a), hi = Math.max(...a);
    const pctPos = Math.max(0, Math.min(100, (100 * (a[95] - lo)) / (hi - lo || 1)));
    $("#sessionStats").innerHTML =
      [
        [t("Open", "开盘"), a[0]],
        [t("High", "最高"), hi],
        [t("Low", "最低"), lo],
        [t("Prev close", "昨收"), item.previous],
        [t("Range", "振幅"), hi - lo],
      ]
        .map(([label, value]) => `<div><small>${label}</small><span class="mono">${fmt(value)}</span></div>`)
        .join("") +
      `<div class="day-range"><small>${frame === "1D" ? t("Day range", "日内区间") : t("Period range", "区间位置")}</small><div class="range-track"><i style="left:${pctPos}%"></i></div></div>`;
    draw();
  }

  function draw() {
    if (!width) return;
    const style = getComputedStyle(document.documentElement);
    const light = document.documentElement.dataset.theme === "light";
    const ink = style.getPropertyValue("--muted").trim();
    const border = style.getPropertyValue("--border").trim();
    const surface = style.getPropertyValue("--surface").trim();
    const textInk = style.getPropertyValue("--ink").trim();

    ctx.clearRect(0, 0, width, height);
    ctx.font = '11px "JetBrains Mono", monospace';
    const left = 10, right = width - 80, top = 20, bottom = height - 28;
    const items = selectedItems();
    const paths = items.map((item) => {
      const a = item.series[frame];
      return compare ? a.map((v) => (v / a[0] - 1) * 100) : a;
    });
    const values = paths.flat();
    values.push(compare ? 0 : r.indices[selected].previous);
    let low = Math.min(...values), high = Math.max(...values);
    const pad = (high - low || 1) * 0.16;
    low -= pad;
    high += pad;

    const x = (n) => left + (n / 95) * (right - left);
    const y = (v) => bottom - ((v - low) / (high - low)) * (bottom - top);

    const pills = compare
      ? paths.map((a, j) => ({ value: a[95], color: colors[r.compare.indexOf(items[j])], py: y(a[95]) })).sort((a, b) => a.py - b.py)
      : [];
    pills.forEach((pill, i) => { pill.py = Math.max(top + 9, pill.py, i ? pills[i - 1].py + 20 : top + 9); });
    for (let i = pills.length - 1; i >= 0; i--) {
      pills[i].py = Math.min(pills[i].py, i === pills.length - 1 ? bottom - 9 : pills[i + 1].py - 20);
    }
    const clearLabel = (py) => pills.every((p) => Math.abs(py - p.py) > 13);
    const pillText = (color) => ["#f43f5e", "#e11d48", "#ec4899", "#059669", "#a855f7", "#6366f1"].includes(color) ? "#ffffff" : "#07090f";
    const fillPill = (py, h, color, label) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(right + 4, py - h / 2, 74, h, 4);
      ctx.fill();
      ctx.fillStyle = pillText(color);
      ctx.fillText(label, right + 9, py + 4);
    };

    // Grid lines & right-axis labels
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 6]);
    for (let j = 0; j < 5; j++) {
      const v = low + ((high - low) * j) / 4;
      const py = y(v);
      ctx.strokeStyle = border;
      ctx.beginPath();
      ctx.moveTo(left, py);
      ctx.lineTo(right, py);
      ctx.stroke();
      ctx.fillStyle = ink;
      const singleClear = !compare && Math.abs(py - y(paths[0][95])) > 14;
      const compareClear = compare && Math.abs(py - y(0)) > 14 && clearLabel(py);
      if (singleClear || compareClear) ctx.fillText(`${fmt(v)}${compare ? "%" : ""}`, right + 8, py + 4);
    }
    ctx.setLineDash([]);

    // X-axis labels
    const labels = frame === "1D" ? ["09:30", "11:08", "12:45", "14:23", "16:00"] : [0, 1, 2, 3, 4].map((j) => calendarStamp((j * 95) / 4));
    labels.forEach((label, j) => {
      if (width < 450 && j % 2) return;
      ctx.textAlign = j === 0 ? "left" : j === 4 ? "right" : "center";
      ctx.fillStyle = ink;
      ctx.fillText(label, x((j * 95) / 4), height - 7);
    });
    ctx.textAlign = "left";

    // Baseline reference (prev close or 0.00%)
    const baseY = y(compare ? 0 : r.indices[selected].previous);
    ctx.strokeStyle = light ? "rgba(15,23,42,0.28)" : "rgba(148,163,184,0.34)";
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(left, baseY);
    ctx.lineTo(right, baseY);
    ctx.stroke();
    ctx.setLineDash([]);
    if (compare && clearLabel(baseY)) {
      ctx.fillStyle = ink;
      ctx.fillText("0.00%", right + 8, baseY + 4);
    }

    // Subtle volume / activity bars (single index)
    if (!compare) {
      const a = paths[0];
      const moves = a.map((v, n) => Math.abs(v - a[Math.max(0, n - 1)]));
      const max = Math.max(...moves) || 1;
      a.forEach((v, n) => {
        const h = (0.14 + (moves[n] / max) * 0.86) * (bottom - top) * 0.17;
        const up = v >= a[Math.max(0, n - 1)];
        ctx.fillStyle = up ? (light ? "rgba(5,150,105,0.16)" : "rgba(16,185,129,0.18)") : (light ? "rgba(225,29,72,0.14)" : "rgba(244,63,94,0.18)");
        ctx.fillRect(x(n), bottom - h, Math.max(1.5, (right - left) / 96 - 1.5), h);
      });
    }

    // Curves & glowing area fill
    paths.forEach((a, j) => {
      const color = compare
        ? colors[r.compare.indexOf(items[j])]
        : style.getPropertyValue(items[j].direction === "up" ? "--up" : "--down").trim();
      ctx.beginPath();
      a.forEach((v, n) => (n ? ctx.lineTo(x(n), y(v)) : ctx.moveTo(x(n), y(v))));
      if (!compare) {
        ctx.lineTo(right, bottom);
        ctx.lineTo(left, bottom);
        ctx.closePath();
        const fill = ctx.createLinearGradient(0, top, 0, bottom);
        fill.addColorStop(0, color + (light ? "28" : "3a"));
        fill.addColorStop(1, color + "00");
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.beginPath();
      a.forEach((v, n) => (n ? ctx.lineTo(x(n), y(v)) : ctx.moveTo(x(n), y(v))));
      ctx.strokeStyle = color;
      ctx.lineWidth = compare ? 2 : 2.1;
      ctx.lineJoin = "round";
      ctx.stroke();

      if (!compare) {
        const py = y(a[95]);
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(right, py, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        fillPill(py, 20, color, fmt(a[95]));
      }
    });

    // Compare right-axis pills
    pills.forEach((pill) => {
      const c = pill.color === "#10b981" && light ? "#059669" : pill.color;
      fillPill(pill.py, 18, c, `${pill.value >= 0 ? "+" : ""}${pill.value.toFixed(2)}%`);
    });

    const n = hover ?? 95;
    const minutes = 570 + Math.round((n / 95) * 390);
    const stamp =
      frame === "1D"
        ? `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`
        : calendarStamp(n);

    // Interactive Crosshair & Floating Glass Tooltip
    if (hover !== null) {
      const px = x(hover);
      ctx.strokeStyle = light ? "rgba(15,23,42,0.28)" : "rgba(226,232,240,0.28)";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(px, top);
      ctx.lineTo(px, bottom);
      if (!compare) {
        const py = y(paths[0][hover]);
        ctx.moveTo(left, py);
        ctx.lineTo(right, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      paths.forEach((a, j) => {
        const color = compare
          ? colors[r.compare.indexOf(items[j])]
          : style.getPropertyValue(items[j].direction === "up" ? "--up" : "--down").trim();
        const py = y(a[hover]);
        ctx.shadowBlur = 10;
        ctx.shadowColor = color;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(px, py, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = surface;
        ctx.beginPath();
        ctx.arc(px, py, 1.8, 0, Math.PI * 2);
        ctx.fill();
      });

      // Floating glass tooltip box
      const ranked = [...items].sort((a, b) => b.series[frame][hover] / b.series[frame][0] - a.series[frame][hover] / a.series[frame][0]);
      const tipW = compare ? 182 : 158;
      const tipH = 26 + ranked.length * 18;
      const tipX = px + 14 + tipW > right ? Math.max(left + 6, px - tipW - 14) : px + 14;
      const tipY = top + 6;
      ctx.fillStyle = light ? "rgba(255,255,255,0.94)" : "rgba(11,16,28,0.92)";
      ctx.strokeStyle = light ? "rgba(15,23,42,0.14)" : "rgba(148,163,184,0.24)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(tipX, tipY, tipW, tipH, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.fillText(stamp, tipX + 10, tipY + 16);
      ranked.forEach((item, idx) => {
        const arr = item.series[frame];
        const chg = (arr[hover] / arr[0] - 1) * 100;
        const c = compare ? colors[r.compare.indexOf(item)] : style.getPropertyValue(chg >= 0 ? "--up" : "--down").trim();
        const ry = tipY + 34 + idx * 18;
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(tipX + 13, ry - 4, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = textInk;
        ctx.fillText(item.symbol, tipX + 22, ry);
        ctx.textAlign = "right";
        ctx.fillStyle = chg >= 0 ? style.getPropertyValue("--up").trim() : style.getPropertyValue("--down").trim();
        ctx.fillText(`${compare ? `${chg >= 0 ? "+" : ""}${chg.toFixed(2)}%` : fmt(arr[hover])}`, tipX + tipW - 10, ry);
        ctx.textAlign = "left";
      });
    }

    const ranked = [...items].sort((a, b) => b.series[frame][n] / b.series[frame][0] - a.series[frame][n] / a.series[frame][0]);
    $("#chartHud").innerHTML =
      (compare ? `<span>${stamp}</span>` : "") +
      ranked
        .map((item) => {
          const a = item.series[frame];
          const chg = (a[n] / a[0] - 1) * 100;
          return `<span style="color:${compare ? colors[r.compare.indexOf(item)] : "var(--ink)"}">${esc(item.symbol)} ${compare ? "" : `· ${stamp} · `}${fmt(a[n])} <span class="${chg >= 0 ? "up" : "down"}">${chg >= 0 ? "+" : ""}${chg.toFixed(2)}%</span>${compare ? "" : ` ${t("vs open", "较开盘")}`}</span>`;
        })
        .join("");
  }

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    width = rect.width;
    height = Math.max(305, rect.height || 305);
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  };

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  window.addEventListener("themechange", draw);
  canvas.addEventListener("pointermove", (e) => {
    const rect = canvas.getBoundingClientRect();
    hover = Math.max(0, Math.min(95, Math.round(((e.clientX - rect.left - 10) / (width - 90)) * 95)));
    draw();
  });
  canvas.addEventListener("pointerleave", () => { hover = null; draw(); });
  canvas.addEventListener("keydown", (e) => {
    if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      hover = Math.max(0, Math.min(95, (hover ?? 95) + (e.key === "ArrowLeft" ? -1 : 1)));
      draw();
    }
  });
  const click = (e) => {
    const index = e.target.closest("[data-index],[data-focus-index]");
    const f = e.target.closest("[data-frame]");
    const legend = e.target.closest("[data-legend]");
    if (index) {
      selected = Number(index.dataset.index ?? index.dataset.focusIndex);
      compare = false;
      hover = null;
      update();
      if (index.hasAttribute("data-focus-index")) {
        $('[data-block="benchmarks"]')?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }
    if (f) { frame = f.dataset.frame; hover = null; update(); }
    if (e.target.closest("#compare")) { compare = !compare; update(); }
    if (legend) {
      const s = legend.dataset.legend;
      if (hidden.has(s)) hidden.delete(s);
      else if (hidden.size < r.compare.length - 1) hidden.add(s);
      update();
    }
  };
  document.addEventListener("click", click);
  window.waneyeChart = {
    state: () => ({ selected, frame, compare, hidden: [...hidden] }),
    destroy: () => {
      observer.disconnect();
      window.removeEventListener("themechange", draw);
      document.removeEventListener("click", click);
    },
  };
  update();
  resize();
};
