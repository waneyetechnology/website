/* Composable Block Architecture — each page is assembled from independent, patchable blocks. */
(() => {
  const {
    $, $$, r, reports, region, zh, page, t, esc, colors, href, btn, delta, spark,
    reportTime, sentimentLabel, sentimentDial, story, evidence, sectorCards, chartMarkup, tapeMarkup, wire,
  } = W;

  const main = $("#main");
  const level = (s) => (/high|高/i.test(s) ? 2 : /low|低/i.test(s) ? 0 : 1);
  const levelName = (n) => (zh ? ["低", "中", "高"] : ["Low", "Med", "High"])[n];

  function themeLabel(text) {
    const label = text.split(/[:：—]/)[0].trim();
    if (label.length <= 28) return label;
    const words = [...label.matchAll(/\S+/gu)].filter((m) => m.index + m[0].length <= 28);
    return (words.length ? label.slice(0, words.at(-1).index + words.at(-1)[0].length) : label) + (words.length ? "…" : "");
  }

  function topicTag(text) {
    const rules = [
      [/geopolit|russia|iran|ukraine|地缘|俄|伊朗/i, "GEOPOLITICS", "地缘政治", 1],
      [/semicon|memory|sandisk|半导体|存储/i, "SEMIS", "半导体", 3],
      [/fiscal|debt cris|财政|债务/i, "FISCAL", "财政", 5],
      [/crypto|bitcoin|加密|比特币/i, "CRYPTO", "加密资产", 6],
      [/credit|yield.*stress|信贷|信用/i, "CREDIT", "信用", 4],
      [/bank|银行/i, "BANKING", "银行", 4],
      [/property|housing|房地产|楼市/i, "PROPERTY", "房地产", 1],
      [/solar|energy|oil|能源|石油|光伏/i, "ENERGY", "能源", 2],
      [/\bAI\b|tech|科技|人工智能/i, "AI / TECH", "科技 / AI", 0],
      [/consumer|costco|消费/i, "CONSUMER", "消费", 2],
      [/rate|mortgage|利率|房贷/i, "RATES", "利率", 5],
    ];
    const hit = rules.find(([re]) => re.test(text)) || [null, "MACRO", "宏观", 0];
    return `<span class="topic" style="--series:${colors[hit[3]]}">${t(hit[1], hit[2])}</span>`;
  }

  const blockHead = (title, right = "", subtitle = "") =>
    `<div class="block-head"><div class="title-group"><h2>${title}</h2>${subtitle ? `<small>${subtitle}</small>` : ""}</div>${right}</div>`;

  const pageTitle = (text, extra = "") =>
    `<div class="page-title"><h1>${text}</h1><span>${extra || `${zh ? "2026年8月30日" : r.date} · ${reportTime(r)}`}</span></div>`;

  function macroTiles() {
    const d = r.marketData, e = d.economic_data;
    const items =
      region === "global"
        ? [
            [t("Fed Funds", "联邦利率"), d.economy[0].value, colors[0]],
            [t("PCE Inflation", "PCE通胀"), d.economy[1].value, colors[2]],
            ["USD/JPY", d.forex.find((x) => x.pair === "USD/JPY").bid.toFixed(2), colors[4]],
            ["EUR/USD", d.forex.find((x) => x.pair === "EUR/USD").bid.toFixed(4), colors[1]],
          ]
        : region === "au"
          ? [
              ["RBA Cash", d.rates[0].value, colors[0]],
              ["AU CPI", e[1].value, colors[3]],
              ["AU GDP", e[0].value, colors[4]],
              ["Unemp.", e[3].value, colors[2]],
            ]
          : [
              ["GDP同比", e[0].value, colors[4]],
              ["CPI同比", e[1].value, colors[0]],
              ["制造业PMI", e[3].value, colors[2]],
              ["1年期LPR", d.rates[0].value, colors[1]],
            ];
    return `<div class="macro-strip">${items.map(([k, v, c]) => `<div class="macro-tile" style="--tile-accent:${c}"><small>${k}</small><b class="mono">${esc(v)}</b></div>`).join("")}</div>`;
  }

  /* Independent Composable Block Definitions */
  const BLOCKS = {
    benchmarks: {
      tag: "section",
      cls: "panel chart-studio",
      keys: ["indices"],
      render: () => chartMarkup(),
      bind: () => window.mountChart(W, window.waneyeChart?.state?.() || {}),
    },

    thesis: {
      tag: "section",
      cls: "panel thesis-card",
      keys: ["highlights", "sourceIndexes", "news", "marketData"],
      render: () => {
        const cited = r.sourceIndexes.slice(0, 3).map((id) => r.news.find((n) => n.index === id)).filter(Boolean);
        return `<div class="dispatch-eyebrow"><span>${t(`${r.edition.toUpperCase()} · LEAD DISPATCH`, "核心市场研判")}</span><time>${zh ? "2026年8月30日" : r.date}</time></div>
          <h1 class="thesis-headline">${esc(r.highlights[0])}</h1>
          <div class="lead-sources">${cited.map((n, i) => story(n, i)).join("")}</div>
          ${macroTiles()}`;
      },
    },

    pulseRibbon: {
      tag: "section",
      cls: "panel pulse-ribbon",
      keys: ["score", "sentiment", "sectors", "sources", "risks"],
      render: () => {
        const total = r.sectors.reduce((sum, s) => sum + s.sourceIndexes.length, 0) || 1;
        const regLabels = zh ? { global: "全球", au: "澳洲", cn: "中国" } : { global: "GLB", au: "AU", cn: "CN" };
        return `<div class="dial-block">
            <div class="dial-row">
              ${sentimentDial(r.score)}
              <div class="dial-meta">
                <span class="kicker">${t("MARKET PULSE", "市场温度")}</span>
                <strong>${esc(sentimentLabel(r.sentiment))}</strong>
                <div class="coverage-inline">
                  <span><b>${r.sources}</b> ${t("sources", "来源")}</span>
                  <span><b>${r.sectors.length}</b> ${t("sectors", "板块")}</span>
                  <span><b>${r.risks.length}</b> ${t("risks", "风险")}</span>
                </div>
              </div>
            </div>
            <div class="region-mood">${Object.values(reports)
              .map((x) => `<a class="${region === x.region ? "active" : ""}" href="?region=${x.region}">${regLabels[x.region]}<b>${x.score}</b></a>`)
              .join("")}</div>
          </div>
          <div class="attr-block">
            <div class="attr-head"><h2>${t("Signal attribution", "板块信号归因")}</h2><small>${t("Citation share across sectors", "板块引用分布")} · ${total}</small></div>
            <div class="attr-treemap">${r.sectors
              .map((s, i) => {
                const pct = Math.round((s.sourceIndexes.length / total) * 100);
                return `<a class="attr-seg" href="#sector-${i}" style="flex:${s.sourceIndexes.length};--series:${colors[i % 7]}" title="${esc(s.name)}: ${pct}% (${s.sourceIndexes.length})">${pct >= 10 ? `<strong>${esc(s.name)}</strong>` : ""}<span>${pct >= 5 ? `${pct}%` : ""}</span></a>`;
              })
              .join("")}</div>
            <div class="attr-legend">${r.sectors
              .map((s, i) => {
                const pct = Math.round((s.sourceIndexes.length / total) * 100);
                return `<a href="#sector-${i}" style="--series:${colors[i % 7]}"><i></i>${esc(s.name)} <b>${s.sourceIndexes.length}</b> <small>${pct}%</small></a>`;
              })
              .join("")}</div>
          </div>`;
      },
      bind: (el) => {
        $$(".attr-seg, .attr-legend a", el).forEach((a) => {
          const ping = () => {
            const card = $(a.getAttribute("href"));
            if (!card) return;
            card.classList.add("highlight");
            clearTimeout(card._hi);
            card._hi = setTimeout(() => card.classList.remove("highlight"), 1500);
          };
          a.onpointerenter = ping;
          a.onclick = (e) => { e.preventDefault(); ping(); $(a.getAttribute("href"))?.scrollIntoView({ behavior: "smooth", block: "center" }); };
        });
      },
    },

    brief: {
      tag: "section",
      id: "executive",
      keys: ["highlights", "themes"],
      render: () =>
        `${blockHead(t("Executive brief", "核心摘要"), `<small id="briefCount" role="status"></small>`)}
        ${page === "report" ? `<h3 class="report-lead">${esc(r.highlights[0])}</h3>` : ""}
        <div class="chips themes">${btn(t("All themes", "全部主题"), 'data-theme-filter="-1"', true)}${r.themes.map((s, i) => btn(esc(themeLabel(s)), `title="${esc(s)}" data-theme-filter="${i}"`)).join("")}</div>
        <div class="brief-ledger" id="briefGrid"></div>`,
      bind: (el) => {
        const grid = $("#briefGrid", el);
        const renderList = (idx) => {
          const theme = r.themes[idx] || "";
          const words = theme.toLowerCase().match(zh ? /[\u4e00-\u9fff]{2}|[a-z]{2,}/g : /[a-z]{3,}/g) || [];
          const stop = new Set(["the", "and", "from", "with", "risk", "market", "amid"]);
          const list = r.highlights
            .slice(1)
            .map((text, i) => ({ text, i }))
            .filter((x) => idx < 0 || words.some((w) => !stop.has(w) && x.text.toLowerCase().includes(w)));
          $("#briefCount", el).textContent = idx < 0 ? `${list.length} ${t("signals", "条信号")}` : `${list.length} ${t("matching", "条匹配")}`;
          const odd = list.length > 1 && list.length % 2 === 1;
          grid.innerHTML =
            list
              .map(
                ({ text, i }, pos) =>
                  `<article class="brief-item${odd && pos === 0 ? " span-all" : ""}"><span class="brief-num">${String(i + 2).padStart(2, "0")}</span><div>${topicTag(text)}<p>${esc(text)}</p></div></article>`,
              )
              .join("") || `<p class="muted empty">${t("No briefs match this theme.", "暂无匹配摘要。")}</p>`;
        };
        $$("[data-theme-filter]", el).forEach((b) => {
          b.onclick = () => {
            $$("[data-theme-filter]", el).forEach((x) => { x.classList.toggle("active", x === b); x.setAttribute("aria-pressed", x === b); });
            renderList(+b.dataset.themeFilter);
          };
        });
        renderList(-1);
      },
    },

    sectors: {
      tag: "section",
      id: "sectors",
      keys: ["sectors"],
      render: () => {
        const cta =
          page === "markets"
            ? `<a class="text-link" href="${href("archive/report.html")}">${t("Full research report ↗", "完整研究报告 ↗")}</a>`
            : `<a class="text-link" href="${href("markets/index.html")}">${t("Markets overview ↗", "市场全景 ↗")}</a>`;
        return `${blockHead(t("Cross-sector intelligence", "跨板块情报"), cta, `${r.sectors.length} ${t("sectors tracked", "个重点板块")}`)}${sectorCards()}`;
      },
    },

    risks: {
      tag: "section",
      id: "risks",
      keys: ["risks"],
      render: () => {
        const hiCount = r.risks.filter((x) => level(x.impact) === 2).length;
        return `${blockHead(t("Risk matrix & register", "风险矩阵与清单"), `<span class="severity l2">${hiCount} ${t("high-impact", "高影响")}</span>`)}
        <div class="risk-layout">
          <div class="panel heat-panel">
            <h3>${t("Impact × Likelihood", "影响 × 可能性")}</h3>
            <small>${t("Click any cell to filter", "点击单元格筛选")}</small>
            <div class="heat-grid"><span></span>${[0, 1, 2].map((n) => `<small>${levelName(n)}</small>`).join("")}${[2, 1, 0]
              .map(
                (imp) =>
                  `<small>${levelName(imp)}</small>${[0, 1, 2]
                    .map((lik) => {
                      const count = r.risks.filter((x) => level(x.impact) === imp && level(x.likelihood) === lik).length;
                      return `<button ${count ? "" : "disabled"} data-heat="${imp + lik}" data-risk="${imp},${lik}" style="--heat:${0.16 + (imp + lik) * 0.1}" aria-label="${t("Impact", "影响")} ${levelName(imp)}, ${t("Likelihood", "可能性")} ${levelName(lik)}: ${count}">${count}</button>`;
                    })
                    .join("")}`,
              )
              .join("")}</div>
            ${btn(t("Show all risks", "显示全部风险"), 'data-risk="all"', true)}
          </div>
          <div class="risk-list" id="riskRows"></div>
        </div>`;
      },
      bind: (el) => {
        const renderRisks = (f) => {
          $("#riskRows", el).innerHTML =
            r.risks
              .filter((x) => f === "all" || `${level(x.impact)},${level(x.likelihood)}` === f)
              .map(
                (x) =>
                  `<article class="risk-row panel"><div class="risk-top"><h3>${esc(x.name)}</h3><div class="pills"><span class="severity l${level(x.impact)}">${t("Impact", "影响")}: ${zh ? levelName(level(x.impact)) : esc(x.impact)}</span><span class="severity l${level(x.likelihood)}">${t("Likelihood", "可能性")}: ${zh ? levelName(level(x.likelihood)) : esc(x.likelihood)}</span></div></div><p>${esc(x.mitigation)}</p>${evidence(x.sourceIndexes)}</article>`,
              )
              .join("") || `<p class="empty">${t("No risks in this cell.", "该单元格暂无风险。")}</p>`;
        };
        $$("[data-risk]", el).forEach((b) => {
          b.onclick = () => {
            $$("[data-risk]", el).forEach((x) => { x.classList.toggle("active", x === b); x.setAttribute("aria-pressed", x === b); });
            renderRisks(b.dataset.risk);
          };
        });
        renderRisks("all");
      },
    },

    positioning: {
      tag: "section",
      id: "positioning",
      cls: "panel",
      keys: ["opportunities", "defensive"],
      render: () =>
        `${blockHead(t("Positioning desk", "策略配置"), `<div class="controls">${btn(t("Opportunities", "机会"), 'data-position="opportunities"', true)}${btn(t("Defensive", "防御"), 'data-position="defensive"')}${btn(t("All", "全部"), 'data-position="all"')}</div>`)}
        <div id="positionRows"></div>`,
      bind: (el) => {
        const renderPos = (key) => {
          const list = key === "all" ? [...r.opportunities, ...r.defensive] : r[key];
          $("#positionRows", el).innerHTML = list
            .map((x) => {
              const def = r.defensive.includes(x);
              const hor = /long|长期/i.test(x.horizon) ? t("●●● 6–12M", "●●● 6–12月") : /medium|中期/i.test(x.horizon) ? t("●●○ 3–6M", "●●○ 3–6月") : t("●○○ 1–3M", "●○○ 1–3月");
              return `<article class="position-row">
                <div class="position-meta"><span class="intent ${def ? "defensive" : "opportunity"}">${def ? t("◆ DEFENSIVE", "◆ 防御") : t("▲ OPPORTUNITY", "▲ 机会")}</span><span class="horizon">${hor}</span></div>
                <h3>${esc(x.title)}</h3>
                <p>${esc(x.rationale)}</p>
                <div class="chips">${x.tickers.map((s) => `<button class="ticker-pill" data-ticker="${esc(s)}">${esc(s)}</button>`).join("")}</div>
                ${evidence(x.sourceIndexes)}
              </article>`;
            })
            .join("");
        };
        $$("[data-position]", el).forEach((b) => {
          b.onclick = () => {
            $$("[data-position]", el).forEach((x) => { x.classList.toggle("active", x === b); x.setAttribute("aria-pressed", x === b); });
            renderPos(b.dataset.position);
          };
        });
        renderPos("opportunities");
      },
    },

    outlook: {
      tag: "section",
      id: "outlook",
      cls: "panel outlook-card",
      keys: ["short", "long", "catalysts", "watchList"],
      render: () =>
        `${blockHead(t("Forward outlook", "前瞻展望"))}
        <div class="outlook-timeline">
          <div class="outlook-period"><h3>${t("1–3 Months · Near Term", "1–3个月 · 短期")}</h3><p>${esc(r.short)}</p></div>
          <div class="outlook-period"><h3>${t("6–12 Months · Structural", "6–12个月 · 中长期")}</h3><p>${esc(r.long)}</p></div>
        </div>
        <div class="controls">${btn(t("Key catalysts", "关键催化剂"), 'data-outlook="catalysts"', true)}${btn(t("Watch list", "观察清单"), 'data-outlook="watchList"')}</div>
        <div id="outlookRows"></div>`,
      bind: (el) => {
        const renderOut = (k) => {
          $("#outlookRows", el).innerHTML = `<ol class="outlook-list">${r[k].map((s, i) => `<li><span>${String(i + 1).padStart(2, "0")}</span><div>${esc(s)}</div></li>`).join("")}</ol>`;
        };
        $$("[data-outlook]", el).forEach((b) => {
          b.onclick = () => {
            $$("[data-outlook]", el).forEach((x) => { x.classList.toggle("active", x === b); x.setAttribute("aria-pressed", x === b); });
            renderOut(b.dataset.outlook);
          };
        });
        renderOut("catalysts");
      },
    },

    wire: {
      tag: "section",
      id: "evidence",
      keys: ["news"],
      render: () =>
        page === "newsroom"
          ? `${pageTitle(t("Newsroom", "新闻中心"), `${r.sources} ${t("source stories · Complete edition", "条来源报道 · 完整版本")}`)}<div id="wireHost"></div>`
          : `${blockHead(t("Source ledger", "信息源台账"), `<a class="text-link" href="${href("newsroom/index.html")}">${t("Full newsroom", "完整新闻中心")} · ${r.sources} ↗</a>`)}<div id="wireHost"></div>`,
      bind: (el) => wire($("#wireHost", el), r.news, page === "home" ? 9 : Infinity),
    },

    leaderboard: {
      tag: "section",
      id: "leaderboard",
      keys: ["indices"],
      render: () =>
        `${blockHead(t("Index leaderboard", "基准指数排行"))}
        <div class="panel table-wrap"><table><thead><tr>${[t("Benchmark", "基准"), t("Last", "最新"), t("Change", "变动"), t("Return", "涨跌幅"), t("Session path", "示意走势")].map((s) => `<th>${s}</th>`).join("")}</tr></thead><tbody>${r.indices
          .map(
            (i, n) =>
              `<tr><td><button class="table-index" data-focus-index="${n}">${esc(i.name)}<small>${esc(i.symbol)}</small></button></td><td>${i.price}</td><td class="${i.direction}">${i.change}</td><td>${delta(i)}</td><td>${spark(i)}</td></tr>`,
          )
          .join("")}</tbody></table></div>`,
    },

    macro: {
      tag: "section",
      id: "macro",
      keys: ["rates", "economic_data", "economy"],
      render: () => {
        const d = r.marketData;
        const sortedRates = [...d.rates].sort((a, b) => Math.max(...(b.rate || b.value).match(/[\d.]+/g).map(Number)) - Math.max(...(a.rate || a.value).match(/[\d.]+/g).map(Number)));
        const maxRate = Math.max(...sortedRates.map((v) => Math.max(...(v.rate || v.value).match(/[\d.]+/g).map(Number)))) || 1;
        return `<div class="desk-grid">
          <div class="panel">${blockHead(t("Central bank policy rates", "央行政策利率"))}${sortedRates
            .map((x, i) => {
              const val = x.rate || x.value;
              const num = Math.max(...val.match(/[\d.]+/g).map(Number));
              return `<div class="macro-row"><div><span>${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.bank || x.indicator)} ↗</a>` : esc(x.bank || x.indicator)}</span><b class="mono">${esc(val)}</b></div><div class="bar"><i style="width:${(num / maxRate) * 100}%;min-width:${num > 0 ? 3 : 0}px;background:${colors[i % 7]}"></i></div></div>`;
            })
            .join("")}</div>
          <div class="panel">${blockHead(t("Economic indicators", "经济指标"))}${d.economic_data
            .map(
              (x) =>
                `<div class="macro-row sentiment-${esc(x.sentiment)}"><div><span>${esc(x.event)}</span><b class="mono">${esc(x.value)}</b></div><div class="bar"><i style="width:${Math.min(100, Math.abs(x.numeric_value / x.max_value) * 100)}%;background:var(--sentiment)"></i></div><small><span class="sentiment-pill">${zh ? { positive: "积极", negative: "消极", neutral: "中性" }[x.sentiment] : esc(x.sentiment)}</span>${esc(x.date)} · ${t("Scale", "量程")} ${x.max_value}${esc(x.unit)}</small></div>`,
            )
            .join("")}</div>
        </div>
        <div style="margin-top:16px" class="economy-grid">${d.economy.map((x) => `<div class="panel"><small>${esc(x.indicator)}</small><strong class="mono">${esc(x.value)}</strong></div>`).join("")}</div>`;
      },
    },

    fx: {
      tag: "section",
      id: "fx",
      keys: ["forex"],
      render: () =>
        r.marketData.forex
          ? `${blockHead(t("Foreign exchange", "主要汇率"))}<div class="panel table-wrap"><table><thead><tr>${["pair", "bid", "ask", "spread", "change"].map((k, i) => `<th><button data-sort="${k}">${[t("Pair", "货币对"), t("Bid", "买入"), t("Ask", "卖出"), t("Spread (pips)", "点差"), t("Change", "变动")][i]} ↕</button></th>`).join("")}</tr></thead><tbody id="fxRows"></tbody></table></div>`
          : "",
      bind: (el) => {
        if (!$("#fxRows", el)) return;
        let key = "pair", asc = true;
        const rows = r.marketData.forex.map((x) => ({
          ...x,
          jpy: x.pair.endsWith("JPY"),
          spread: (x.ask - x.bid) * (x.pair.endsWith("JPY") ? 100 : 10000),
          rel: (x.change / (x.bid - x.change)) * 100,
        }));
        const maxRel = Math.max(...rows.map((x) => Math.abs(x.rel))) || 1;
        const drawRows = () => {
          $("#fxRows", el).innerHTML = [...rows]
            .sort((a, b) => (typeof a[key] === "number" ? a[key] - b[key] : a[key].localeCompare(b[key])) * (asc ? 1 : -1))
            .map((x) => {
              const dp = x.jpy ? 2 : 4;
              const pct = Math.min(100, (Math.abs(x.rel) / maxRel) * 100);
              return `<tr><td><b>${x.pair}</b></td><td>${x.bid.toFixed(dp)}</td><td>${x.ask.toFixed(dp)}</td><td>${x.spread.toFixed(1)}</td><td class="${x.change >= 0 ? "up" : "down"}">${x.change > 0 ? "+" : ""}${x.change.toFixed(dp)}<span class="fx-bar" title="${x.rel >= 0 ? "+" : ""}${x.rel.toFixed(2)}%"><span class="neg">${x.change < 0 ? `<i style="width:${pct}%;background:var(--down)"></i>` : ""}</span><span class="mid"></span><span class="pos">${x.change >= 0 ? `<i style="width:${pct}%;background:var(--up)"></i>` : ""}</span></span></td></tr>`;
            })
            .join("");
        };
        $$("[data-sort]", el).forEach((b) => {
          b.onclick = () => {
            asc = key === b.dataset.sort ? !asc : true;
            key = b.dataset.sort;
            $$("[data-sort]", el).forEach((x) => x.closest("th").setAttribute("aria-sort", x === b ? (asc ? "ascending" : "descending") : "none"));
            drawRows();
          };
        });
        drawRows();
      },
    },
  };

  /* Composable Block Engine: independently mount & update any block by ID */
  const mounted = new Map();
  function renderBlockSlot(defId) {
    const def = BLOCKS[defId];
    if (!def) return "";
    const html = def.render();
    if (!html) return "";
    return `<${def.tag || "section"} data-block="${defId}"${def.id ? ` id="${def.id}"` : ""}${def.cls ? ` class="${def.cls}"` : ""}>${html}</${def.tag || "section"}>`;
  }

  function composePage(layout) {
    return `<div class="block-stack">${layout
      .map((entry) => {
        if (typeof entry === "string") return renderBlockSlot(entry);
        if (entry.html) return entry.html;
        return `<div class="${entry.wrap}">${entry.blocks.map(renderBlockSlot).join("")}</div>`;
      })
      .join("")}</div>`;
  }

  function hydrateBlocks() {
    mounted.clear();
    $$("[data-block]", main).forEach((el) => {
      const id = el.dataset.block;
      const def = BLOCKS[id];
      if (!def) return;
      mounted.set(id, { el, def });
      def.bind?.(el);
    });
  }

  window.WaneyeBlocks = {
    list: () => [...mounted.keys()],
    update(id, patch) {
      const entry = mounted.get(id);
      if (!entry) throw new Error(`Unknown block: ${id}`);
      if (patch && typeof patch === "object") {
        const target = ["macro", "fx"].includes(id) ? r.marketData : r;
        Object.assign(target, patch);
        if (patch.indices) {
          r.compare = r.compare.map((x) => r.indices.find((i) => i.symbol === x.symbol)).filter(Boolean);
          const tape = $(".tape");
          if (tape) tape.innerHTML = tapeMarkup();
        }
      }
      entry.el.innerHTML = entry.def.render();
      entry.def.bind?.(entry.el);
      return id;
    },
  };

  /* Route Layouts */
  function renderRoute() {
    if (page === "home") {
      return composePage([
        { wrap: "hero-grid", blocks: ["benchmarks", "thesis"] },
        "pulseRibbon",
        "brief",
        "sectors",
        "risks",
        { wrap: "desk-grid", blocks: ["positioning", "outlook"] },
        "wire",
      ]);
    }
    if (page === "markets") {
      return composePage([
        { html: pageTitle(t("Markets", "市场行情"), t("Benchmarks · Policy Rates · Macro · FX", "基准指数 · 政策利率 · 宏观指标 · 外汇")) },
        "benchmarks",
        "leaderboard",
        "macro",
        "fx",
        "sectors",
      ]);
    }
    if (page === "newsroom") return composePage(["wire"]);
    if (page === "sector") {
      const i = Number(W.params.get("sector")) || 0;
      const s = r.sectors[i] || r.sectors[0];
      return `<div class="block-stack">
        ${pageTitle(esc(s.name), `<a href="${href("markets/index.html")}">${t("Markets", "市场")}</a> / ${t("Sector analysis", "板块分析")}`)}
        <div class="desk-grid">
          <section class="panel" data-block="sectorTrend">${blockHead(t("Sector trend", "板块趋势"))}<p>${esc(s.trend)}</p></section>
          <section class="panel" data-block="sectorImplication">${blockHead(t("Trade implication", "投资含义"))}<p>${esc(s.implication)}</p></section>
        </div>
        <section data-block="sectorBenchmarks">${blockHead(t("Regional benchmark context", "区域基准背景"))}<div class="snapshot-grid">${r.indices.map((x) => `<a class="panel" href="${href("markets/index.html")}"><small>${esc(x.name)}</small><b class="mono">${x.price}</b><div class="snap-foot">${delta(x)}${spark(x)}</div></a>`).join("")}</div></section>
        <section data-block="sectorEvidence">${blockHead(t("Cited reporting", "引用报道"))}<div class="news-grid cards">${s.sourceIndexes.map((id) => r.news.find((x) => x.index === id)).filter(Boolean).map(story).join("")}</div></section>
      </div>`;
    }
    if (page === "article") {
      const n = r.news.find((x) => x.index === +W.params.get("id")) || r.news[0];
      const connected = r.sectors.map((s, i) => ({ ...s, i })).filter((s) => s.sourceIndexes.includes(n.index));
      return `<div class="block-stack">
        ${pageTitle(t("Source briefing", "来源简报"), `<a href="${href("newsroom/index.html")}">${t("Newsroom", "新闻中心")}</a> / #${n.index}`)}
        <article class="article panel" data-block="articleHero"><div><small><span class="publisher">${esc(n.source)}</span><time>${esc(W.dateText(n.publishedAt))}</time></small><h1>${esc(n.title)}</h1><a class="text-link" href="${esc(n.url)}" target="_blank" rel="noopener noreferrer">${t("Read original reporting ↗", "阅读原始报道 ↗")}</a></div><img src="${esc(n.imageUrl)}" alt="${esc(n.title)}"></article>
        <section data-block="articleSectors">${blockHead(t("Connected sector analysis", "相关板块分析"))}${connected.length ? `<div class="sector-grid">${connected.map((s) => `<a class="sector-card panel" style="--series:${colors[s.i % 7]}" href="${href("markets/sector.html", `&sector=${s.i}`)}"><div class="sector-top"><h3><i class="sector-dot"></i>${esc(s.name)}</h3></div><p>${esc(s.trend)}</p><div class="implication"><small>${t("TRADE IMPLICATION", "投资含义")}</small>${esc(s.implication)}</div></a>`).join("")}</div>` : `<a class="text-link" href="${href("archive/report.html")}">${t("Read the full regional report ↗", "阅读完整区域报告 ↗")}</a>`}</section>
        <section data-block="articleNearby">${blockHead(t("Nearby reporting", "相关报道"))}<div class="news-grid cards">${r.news.filter((x) => x.index !== n.index).sort((a, b) => Math.abs(a.index - n.index) - Math.abs(b.index - n.index)).slice(0, 6).map(story).join("")}</div></section>
      </div>`;
    }
    if (page === "archive") {
      return `<div class="block-stack">
        ${pageTitle(t("Research desk", "研究台"), t("30 August 2026 · Three regional editions", "2026年8月30日 · 三个区域版本"))}
        <div class="report-cards" data-block="editionCards">${Object.values(reports)
          .map(
            (x) =>
              `<a class="panel report-card" href="${W.root}archive/report.html?region=${x.region}"><div class="dial-row">${sentimentDial(x.score, 96)}<div class="dial-meta"><span class="kicker">${t("CURRENT EDITION", "本期报告")}</span><h2>${zh ? { global: "全球", au: "澳洲", cn: "大中华区" }[x.region] : x.edition}</h2><small>${esc(sentimentLabel(x.sentiment))}</small></div></div><p>${esc(x.highlights[0])}</p><div class="dial-meta"><div class="coverage-inline"><span><b>${x.sources}</b> ${t("sources", "来源")}</span><span><b>${x.sectors.length}</b> ${t("sectors", "板块")}</span></div><time>${zh ? "2026年8月30日" : x.date} · ${reportTime(x)}</time></div></a>`,
          )
          .join("")}</div>
        <section data-block="regionalMatrix">${blockHead(t("Cross-regional matrix", "跨区域比较"))}<div class="panel table-wrap"><table class="regional-table"><thead><tr><th>${t("Metric", "指标")}</th>${[t("Global", "全球"), t("Australia", "澳洲"), t("Greater China", "大中华区")].map((x) => `<th>${x}</th>`).join("")}</tr></thead><tbody>${[
          [t("Sentiment score", "情绪评分"), (x) => `<div class="sentiment-stack">${x.score}/100<div class="bar"><i style="width:${x.score}%;background:var(--accent)"></i></div></div>`],
          [t("Lead index", "主要指数"), (x) => `${esc(x.indices[0].name)}<br>${x.indices[0].price} ${delta(x.indices[0])}`],
          [t("Policy rate", "政策利率"), (x) => esc(x.marketData.rates[0].rate || x.marketData.rates[0].value)],
          [t("Sector signals", "板块信号"), (x) => x.sectors.length],
          [t("High-impact risks", "高影响风险"), (x) => x.risks.filter((v) => level(v.impact) === 2).length],
          [t("Sources", "来源数量"), (x) => x.sources],
          [t("Full report", "完整报告"), (x) => `<a class="text-link" href="${W.root}archive/report.html?region=${x.region}">${t("Open report ↗", "打开报告 ↗")}</a>`],
        ].map(([lbl, fn]) => `<tr><th>${lbl}</th>${Object.values(reports).map((x) => `<td>${fn(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div></section>
      </div>`;
    }
    if (page === "report") {
      return `${pageTitle(t("Connected market report", "完整市场研究报告"))}<div class="report-layout"><aside class="toc"><b>${t("CONTENTS", "报告目录")}</b>${[
        ["executive", t("Executive brief", "核心摘要")],
        ["sectors", t("Sectors", "板块")],
        ["risks", t("Risks", "风险")],
        ["positioning", t("Positioning", "策略")],
        ["outlook", t("Outlook", "展望")],
        ["evidence", t("Evidence", "来源")],
      ].map(([id, lbl]) => `<a href="#${id}">${lbl}</a>`).join("")}</aside>${composePage(["pulseRibbon", "brief", "sectors", "risks", "positioning", "outlook", "wire"])}</div>`;
    }
    return "";
  }

  main.innerHTML = renderRoute();
  document.title = `${t(
    { home: "Intelligence", markets: "Markets", sector: "Sector analysis", article: "Source briefing", archive: "Research", report: "Market report", newsroom: "Newsroom" }[page],
    { home: "市场情报", markets: "市场", sector: "板块分析", article: "来源简报", archive: "研究", report: "市场报告", newsroom: "新闻中心" }[page],
  )} — WANEYE`;
  main.insertAdjacentHTML(
    "afterend",
    `<footer><span>WANEYE © 2026</span><span>${t("Market intelligence workspace", "市场情报工作台")}</span><span>${t("Analysis is informational and does not constitute investment advice.", "分析仅供参考，不构成投资建议。")}</span></footer>`,
  );

  hydrateBlocks();

  const syncFades = () => $$(".tape,.index-rail").forEach((el) => el.classList.toggle("scroll-fade", el.scrollWidth > el.clientWidth + el.scrollLeft + 2));
  $$(".tape,.index-rail").forEach((el) => el.addEventListener("scroll", syncFades));
  window.addEventListener("resize", syncFades);
  syncFades();
})();
