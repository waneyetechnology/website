# Waneye website mock

A standalone, responsive, multi-page front-end concept for Waneye's market-intelligence website. Open `index.html` directly or serve this directory with any static server:

```sh
cd mock
python3 -m http.server 4173
```

## Architecture

- **Composable blocks (`window.WaneyeBlocks`)**: Every route in `pages.js` is assembled from independent, self-contained blocks (`[data-block="benchmarks"]`, `thesis`, `pulseRibbon`, `brief`, `sectors`, `risks`, `positioning`, `outlook`, `wire`, `leaderboard`, `macro`, `fx`). Calling `WaneyeBlocks.update(blockId, partialData)` re-renders only that block in place without touching sibling blocks—enabling independent update cadences (live, hourly, daily) during production implementation with zero visual pipeline clutter.
- **Single stylesheet (`style.css`)**: Editorial-quant design tokens with Obsidian Dark default and crisp Light mode (`localStorage`-persisted), `Newsreader` editorial serif paired with `Plus Jakarta Sans` and tabular `JetBrains Mono`.
- **Canvas benchmark studio (`charts.js`)**: Dependency-free, DPR-aware `<canvas>` renderer with Brownian-bridge illustrative paths, volume histogram bars, day-range indicator, multi-index normalized Compare overlay, floating in-canvas glass tooltip, and collision-free rounded axis pills.
- **Data fidelity (`content.js` + `data.js`)**: Preserves all 311 existing headlines (Global 85, Australia 74, 中文 152), packaged `images/`, and exact AU/CN index snapshots. Global benchmark levels and session curves are explicitly labeled as illustrative presentation data.

## Page map

- `index.html` — Intelligence command center
- `markets/index.html` — Benchmark studio, index leaderboard, central bank rates, macro indicators, FX desk, and sectors
- `markets/sector.html` — Sector trend, trade implication, benchmark context, and cited reporting
- `newsroom/index.html` — Editorial lead + filterable source wire / visual ledger
- `newsroom/article.html` — Source briefing, original publisher link, and connected sector context
- `archive/index.html` — Regional research desk and cross-regional comparison matrix
- `archive/report.html` — Complete connected regional intelligence report

No build step or third-party JavaScript dependency is required.
