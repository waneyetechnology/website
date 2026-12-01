/* Shared chrome, visual primitives, and global search. All editorial copy stays in content.js. */
const W = (() => {
  const params = new URLSearchParams(location.search),
    reports = window.WANEYE_REPORTS;
  const region = reports[params.get("region")] ? params.get("region") : "global",
    r = reports[region];
  const zh = region === "cn",
    page = document.body.dataset.page,
    root = page === "home" ? "" : "../";
  const $ = (s, el = document) => el.querySelector(s),
    $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const t = (en, cn) => (zh ? cn : en);
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const reportTime = (report) =>
    /[A-Z]/.test(report.time) ? report.time : `${report.time} ${report.region === "cn" ? t("CST", "北京时间") : "UTC"}`;
  const colors = ["#38bdf8", "#a855f7", "#f59e0b", "#ec4899", "#10b981", "#6366f1", "#fb923c"];
  const href = (path, extra = "") => `${root}${path}?region=${region}${extra}`;
  const btn = (text, attr = "", active = false) =>
    `<button ${attr} ${active ? 'class="active" aria-pressed="true"' : 'aria-pressed="false"'}>${text}</button>`;
  const delta = (i) =>
    `<span class="delta ${i.direction === "up" ? "up" : "down"}">${i.direction === "up" ? "▲" : "▼"} ${esc(i.change_pct)}</span>`;
  const spark = (i) => {
    const a = i.series["1D"], lo = Math.min(...a), span = Math.max(...a) - lo || 1;
    return `<svg class="spark ${i.direction}" viewBox="0 0 64 22" aria-hidden="true"><polyline points="${a.map((v, n) => `${((n * 64) / 95).toFixed(1)},${(20 - ((v - lo) / span) * 18).toFixed(1)}`).join(" ")}"/></svg>`;
  };
  const dateText = (value) => {
    if (!/^\d{4}-\d{2}-\d{2}T/.test(value || "")) return value || "";
    const d = new Date(value);
    if (Number.isNaN(+d)) return value;
    const clock = d.toISOString().slice(11, 16);
    return zh
      ? `${d.getUTCMonth() + 1}月${d.getUTCDate()}日 ${clock}`
      : `${d.getUTCDate()} ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][d.getUTCMonth()]} · ${clock} UTC`;
  };
  const sentimentLabel = (s) =>
    zh ? { neutral: "中性", positive: "积极", negative: "消极", bullish: "看涨", bearish: "看跌" }[s] || s : s;

  /* Precision SVG Semicircle Sentiment Dial */
  const sentimentDial = (score, size = 132) => {
    const pct = Math.max(0, Math.min(100, score));
    const rad = Math.PI * (1 - pct / 100);
    const cx = 66, cy = 64, radR = 50;
    const nx = cx + radR * Math.cos(rad);
    const ny = cy - radR * Math.sin(rad);
    const gid = `dialGrad-${score}-${Math.random().toString(36).slice(2, 6)}`;
    return `<svg class="dial-svg" style="width:${size}px;height:${Math.round(size * 0.58)}px" viewBox="0 0 132 76" aria-hidden="true">
      <defs><linearGradient id="${gid}" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#f43f5e"/><stop offset="45%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#10b981"/>
      </linearGradient></defs>
      <path d="M 16 64 A 50 50 0 0 1 116 64" fill="none" stroke="var(--border)" stroke-width="8" stroke-linecap="round"/>
      <path d="M 16 64 A 50 50 0 0 1 116 64" fill="none" stroke="url(#${gid})" stroke-width="8" stroke-linecap="round" stroke-dasharray="${(pct * 1.57).toFixed(1)} 160"/>
      <circle cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" r="5" fill="var(--ink)" stroke="var(--surface)" stroke-width="2.5"/>
      <text x="66" y="54" text-anchor="middle" fill="var(--ink)" font-family="JetBrains Mono, monospace" font-size="24" font-weight="700">${score}</text>
      <text x="66" y="69" text-anchor="middle" fill="var(--muted)" font-family="JetBrains Mono, monospace" font-size="9">/ 100</text>
    </svg>`;
  };

  const story = (n, index = 0) =>
    `<article class="story"><a class="story-image" href="${href("newsroom/article.html", `&id=${n.index}`)}" tabindex="-1" aria-hidden="true"><img src="${esc(n.imageUrl)}" loading="${page === "newsroom" && index >= 9 ? "lazy" : "eager"}" alt=""></a><div><small><span class="publisher">${esc(n.source)}</span><time>${esc(dateText(n.publishedAt))}</time></small><h3><a href="${href("newsroom/article.html", `&id=${n.index}`)}">${esc(n.title)}</a></h3></div><a class="source-external" href="${esc(n.url)}" target="_blank" rel="noopener noreferrer" aria-label="${t("Open original source", "打开原始来源")}: ${esc(n.source)}">↗</a></article>`;

  const evidence = (ids) =>
    `<details class="evidence"><summary>${ids.length} ${t("cited sources", "条引用来源")}</summary>${ids
      .map((i) => r.news.find((n) => n.index === i))
      .filter(Boolean)
      .map(story)
      .join("")}</details>`;

  const sectorCards = () => {
    const total = r.sectors.reduce((n, x) => n + x.sourceIndexes.length, 0) || 1;
    const maxCount = Math.max(...r.sectors.map((v) => v.sourceIndexes.length));
    const leadIdx = r.sectors.length % 2 ? r.sectors.findIndex((x) => x.sourceIndexes.length === maxCount) : -1;
    return `<div class="sector-grid">${r.sectors
      .map((s, i) => {
        const share = Math.round((s.sourceIndexes.length / total) * 100);
        const pubs = [...new Set(s.sourceIndexes.map((id) => r.news.find((n) => n.index === id)?.source).filter(Boolean))]
          .slice(0, 2)
          .map((p) => `<span class="publisher">${esc(p)}</span>`)
          .join("");
        return `<a id="sector-${i}" class="sector-card panel ${i === leadIdx ? "featured" : ""}" style="--series:${colors[i % 7]}" href="${href("markets/sector.html", `&sector=${i}`)}">
          <div class="sector-top"><h3><i class="sector-dot"></i>${esc(s.name)}</h3><span class="badge">${share}% · ${s.sourceIndexes.length} ${t("sources", "来源")}</span></div>
          <p>${esc(s.trend)}</p>
          <div class="implication"><small>${t("TRADE IMPLICATION", "投资含义")}</small>${esc(s.implication)}</div>
          <div class="sector-foot"><div class="citation-weight"><i style="width:${(100 * s.sourceIndexes.length) / total}%"></i></div><div class="sector-publishers">${pubs}<span class="deep-dive">${t("Analyze ↗", "深入分析 ↗")}</span></div></div>
        </a>`;
      })
      .join("")}</div>`;
  };

  const chartMarkup = () =>
    `<div class="index-rail">${r.indices
      .map((i, n) =>
        btn(
          `<span class="idx-name">${esc(i.name)}</span><span class="idx-row"><b class="mono">${i.price}</b>${delta(i)}</span>`,
          `data-index="${n}"`,
          n === 0,
        ),
      )
      .join("")}</div>
    <div class="chart-toolbar"><div id="chartQuote"></div><div class="controls">${["1D", "5D", "1M", "3M"]
      .map((f, i) => btn(zh ? { "1D": "1日", "5D": "5日", "1M": "1月", "3M": "3月" }[f] : f, `data-frame="${f}"`, !i))
      .join("")}${btn(t("Compare", "多指对比"), 'id="compare" class="compare-btn"')}</div></div>
    <div id="chartLegend"></div>
    <div id="chartHud" class="mono chart-hud" aria-live="off"></div>
    <div class="canvas-stage"><canvas id="indexCanvas" aria-label="${t("Benchmark price chart", "基准价格走势图")}" tabindex="0"></canvas></div>
    <div id="sessionStats" class="session-stats"></div>
    <p class="chart-note">${t("Illustrative session path anchored to benchmark snapshot", "基于基准快照生成的示意走势")} · ${region === "global" ? t("Global benchmark levels are illustrative.", "全球基准数值为示意数据。") : t("Reported regional snapshot.", "采用报告原始快照。")}</p>`;

  const tapeMarkup = () =>
    r.indices.map((i, n) => `<button data-focus-index="${n}"><b>${esc(i.symbol)}</b><span class="mono">${i.price}</span>${delta(i)}${spark(i)}</button>`).join("");

  document.documentElement.lang = zh ? "zh-CN" : "en";
  const nav = [
    ["Intelligence", "市场情报", "index.html", "home"],
    ["Markets", "市场", "markets/index.html", "markets"],
    ["Newsroom", "新闻中心", "newsroom/index.html", "newsroom"],
    ["Research", "研究", "archive/index.html", "archive"],
  ];
  $("#shell").innerHTML =
    `<a class="skip" href="#main">${t("Skip to content", "跳至正文")}</a>
    <header class="topbar">
      <a class="brand" href="${href("index.html")}"><img src="${root}favicon.svg" alt="">WANEYE</a>
      <nav id="nav">${nav
        .map(
          ([en, cn, url, key]) =>
            `<a class="${page === key || { sector: "markets", article: "newsroom", report: "archive" }[page] === key ? "active" : ""}" href="${href(url)}">${t(en, cn)}</a>`,
        )
        .join("")}</nav>
      <button id="searchButton" class="search-trigger">⌕ <span>${t("Search tickers, sectors, news…", "搜索股票、板块、新闻…")}</span><kbd>⌘K</kbd></button>
      <div class="editions">${["global", "au", "cn"]
        .map((v, i) => {
          const q = new URLSearchParams(location.search);
          q.set("region", v);
          q.delete("id");
          q.delete("sector");
          return `<a class="${v === region ? "active" : ""}" href="?${q}">${(zh ? ["全球", "澳洲", "中文"] : ["Global", "Australia", "中文"])[i]}</a>`;
        })
        .join("")}</div>
      <button id="theme" aria-label="${t("Toggle color theme", "切换明暗主题")}">☀</button>
      <time class="timestamp">${t("30 Aug", "8月30日")} · ${reportTime(r)}</time>
      <button id="menu" aria-label="${t("Toggle navigation", "切换导航")}" aria-expanded="false">☰</button>
    </header>
    ${["home", "markets"].includes(page) ? `<div class="tape" data-block="tape">${tapeMarkup()}</div>` : ""}
    <dialog id="searchDialog" aria-labelledby="searchLabel">
      <form method="dialog"><button aria-label="${t("Close", "关闭")}">×</button></form>
      <h2 id="searchLabel">${t("Search intelligence", "搜索市场情报")}</h2>
      <input id="searchInput" type="search" placeholder="${t("Ticker, sector or headline", "股票代码、板块或标题")}" autocomplete="off">
      <div id="searchResults" aria-live="polite"></div>
    </dialog>`;

  const syncThemeIcon = () => {
    $("#theme").textContent = document.documentElement.dataset.theme === "light" ? "☾" : "☀";
  };
  syncThemeIcon();
  $("#theme").onclick = () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("waneye-theme", next); } catch {}
    syncThemeIcon();
    window.dispatchEvent(new Event("themechange"));
  };
  $("#menu").onclick = () => {
    const open = $("#nav").classList.toggle("open");
    $("#menu").setAttribute("aria-expanded", open);
  };

  const searchItems = Object.values(reports).flatMap((rep) => [
    ...rep.news.map((n) => ({ title: n.title, queryText: n.title, category: t("Headline", "新闻"), label: n.source, url: `${root}newsroom/article.html?region=${rep.region}&id=${n.index}` })),
    ...rep.sectors.map((s, i) => ({ title: s.name, snippet: s.trend, queryText: `${s.name} ${s.trend} ${s.implication}`, category: t("Sector", "板块"), label: rep.edition, url: `${root}markets/sector.html?region=${rep.region}&sector=${i}` })),
    ...rep.highlights.map((text) => ({ title: text, queryText: text, category: t("Brief", "摘要"), label: rep.edition, url: `${root}archive/report.html?region=${rep.region}#executive` })),
    ...[...rep.opportunities, ...rep.defensive].map((x) => ({ title: x.title, snippet: x.rationale, tickers: x.tickers, queryText: `${x.tickers.join(" ")} ${x.title} ${x.rationale}`, category: t("Positioning", "配置"), label: rep.edition, url: `${root}archive/report.html?region=${rep.region}#positioning` })),
  ]);

  function search() {
    const q = $("#searchInput").value.trim().toLowerCase();
    const found = searchItems.filter((x) => q && x.queryText.toLowerCase().includes(q));
    $("#searchResults").innerHTML =
      `<small class="search-count">${found.length} ${t("results", "条结果")} · <kbd>Esc</kbd> ${t("to close", "关闭")}</small>` +
      (found.length
        ? found
            .map(
              (x) =>
                `<a href="${x.url}"><small><span class="badge">${x.category}</span> ${esc(x.label)}</small><h3>${esc(x.title)}</h3>${(x.tickers || []).map((tk) => `<span class="ticker-pill">${esc(tk)}</span>`).join(" ")}${x.snippet ? `<p class="search-snippet">${esc(x.snippet)}</p>` : ""}</a>`,
            )
            .join("")
        : `<p class="muted">${q ? t("No matching results.", "未找到匹配结果。") : t("Search across Global, Australia, and Greater China editions.", "跨全球、澳洲与大中华区版本即时检索。")}</p>`);
  }

  function openSearch(value = "") {
    const d = $("#searchDialog");
    if (!d.open) d.showModal();
    $("#searchInput").value = value;
    search();
    $("#searchInput").focus();
  }
  $("#searchButton").onclick = () => openSearch();
  $("#searchInput").oninput = search;
  document.addEventListener("keydown", (e) => {
    if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") || (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) {
      e.preventDefault();
      openSearch();
    }
  });
  document.addEventListener("click", (e) => {
    const pill = e.target.closest("[data-ticker]");
    if (pill) openSearch(pill.dataset.ticker);
  });

  function wire(host, items = r.news, limit = Infinity) {
    let publisher = "", q = "", view = page === "home" ? "wire" : "cards";
    const pubCounts = new Map();
    items.forEach((n) => pubCounts.set(n.source, (pubCounts.get(n.source) || 0) + 1));
    const publishers = [...pubCounts.keys()];
    host.innerHTML =
      `<div class="wire-tools"><input type="search" aria-label="${t("Filter headlines", "筛选标题")}" placeholder="${t("Filter headlines…", "筛选标题…")}"><div class="controls">${btn(t("Cards", "卡片"), 'data-view="cards"', view === "cards")}${btn(t("Wire", "快讯"), 'data-view="wire"', view === "wire")}</div><span class="wire-count mono"></span></div>
      <div class="chips publishers">${btn(`${t("All", "全部")} ${items.length}`, 'data-publisher=""', true)}${publishers.map((p) => btn(`${esc(p)} ${pubCounts.get(p)}`, `data-publisher="${esc(p)}"`)).join("")}</div>
      <div class="news-grid"></div>`;
    const render = () => {
      const filtered = items.filter((n) => (!publisher || n.source === publisher) && (!q || n.title.toLowerCase().includes(q)));
      const grid = $(".news-grid", host);
      grid.className = `news-grid ${view}${page === "newsroom" && view === "cards" && !publisher && !q ? " editorial-lead" : ""}`;
      grid.innerHTML = filtered.slice(0, limit).map(story).join("") || `<p class="muted">${t("No matching stories.", "未找到匹配报道。")}</p>`;
      $(".wire-count", host).textContent = `${filtered.length} ${t("stories", "条报道")}`;
    };
    $("input", host).oninput = (e) => { q = e.target.value.toLowerCase(); render(); };
    host.onclick = (e) => {
      const p = e.target.closest("[data-publisher]"), v = e.target.closest("[data-view]");
      if (p) {
        publisher = p.dataset.publisher;
        $$("[data-publisher]", host).forEach((b) => (b.classList.toggle("active", b === p), b.setAttribute("aria-pressed", b === p)));
      }
      if (v) {
        view = v.dataset.view;
        $$("[data-view]", host).forEach((b) => (b.classList.toggle("active", b === v), b.setAttribute("aria-pressed", b === v)));
      }
      if (p || v) render();
    };
    render();
  }

  return {
    params, reports, region, r, zh, page, root, $, $$, t, esc, colors, href, btn, delta, spark,
    dateText, reportTime, sentimentLabel, sentimentDial, story, evidence, sectorCards, chartMarkup, tapeMarkup, wire,
  };
})();
