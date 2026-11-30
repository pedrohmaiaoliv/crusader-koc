import { collections, dayKey, parseArchivePayload, parseRecords, summarizeOccurrences } from "./incidentes.js";

const int = new Intl.NumberFormat("pt-BR");
const decimal = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
const signed = new Intl.NumberFormat("pt-BR", { signDisplay: "exceptZero" });
const percent = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1, signDisplay: "exceptZero" });
const monthShort = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", month: "short", year: "numeric" });
const monthLong = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", month: "long" });
const byId = id => document.getElementById(id);
const monthDate = key => new Date(key + "-01T12:00:00Z");
const monthLabel = key => monthShort.format(monthDate(key));

// [key, path, startYear, isArchive, continuousThrough2026]
const sources = [
  ["umd", "/historico-tendencias.json", 2023, false, true],
  ["ransomwatch", "/api/archive?part=ransomwatch&v=2", 2023, true, true],
  ["wa", "/api/washington", 2023, false, true],
  ["hibp", "/api/breaches", 2023, false, true],
  ["ai-ledger", "/api/ai-ledger", 2023, false, true],
  ["cisa-kev", "/api/cisa-kev", 2023, false, true],
  ["eurepoc", "/api/archive?part=eurepoc&v=2", 2023, true, false],
  ["observatory", "/api/observatory", 2026, false, false],
  ["census", "/api/incidents", 2026, false, false],
  ["ransomlook", "/api/ransomlook", 2026, false, false]
];
const datasets = new Map(), summaries = new Map(), coverage = new Map();
let cutoff, mode = "year";

function elem(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content != null) node.textContent = content;
  return node;
}

function monthRangeUrl(monthKey) {
  const [y, m] = monthKey.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `/?de=${monthKey}-01&ate=${monthKey}-${String(last).padStart(2, "0")}`;
}

function lastFullMonth(date) {
  const [year, month, day] = date.split("-").map(Number);
  return day === new Date(Date.UTC(year, month, 0)).getUTCDate()
    ? date.slice(0, 7) : new Date(Date.UTC(year, month - 2, 1)).toISOString().slice(0, 7);
}

function difference(count, baseline) {
  return baseline ? percent.format((count - baseline) / baseline) : signed.format(count - baseline) + " casos";
}

function delta(count, baseline) {
  if (baseline == null) return "—";
  const change = signed.format(count - baseline);
  return baseline ? change + " · " + difference(count, baseline) : change + " casos";
}

function appendRow(body, heading, values, header = false) {
  const row = elem("tr");
  const title = elem("th", "", heading);
  title.scope = header ? "col" : "row";
  row.append(title);
  for (const value of values) {
    const cell = elem(header ? "th" : "td", "", value);
    if (header) cell.scope = "col";
    row.append(cell);
  }
  body.append(row);
}

function matchedYears(months) {
  const years = new Map();
  for (const [month, row] of months) {
    const key = month.slice(0, 4);
    const year = years.get(key) || { total: 0, ai: 0, linked: 0, sources: new Map() };
    year.total += row.total;
    year.ai += row.ai;
    year.linked += row.linked;
    for (const [source, count] of row.sources) year.sources.set(source, (year.sources.get(source) || 0) + count);
    years.set(key, year);
  }
  return years;
}

function annualChart(target, years, key) {
  const [first, baseline] = years[0];
  const [last, latest] = years.at(-1);
  const previous = years.at(-2);
  const cumulative = years.reduce((sum, [, row]) => sum + row[key], 0);
  const summary = elem("div", "trend-count"), total = elem("div");
  const currentYear = dayKey(new Date()).slice(0, 4);
  const yearNote = last === currentYear ? `em ${last} (01/01–31/12 · em andamento)` : `em ${last} (01/01–31/12)`;
  total.append(elem("strong", "", int.format(latest[key])), elem("span", "", yearNote));
  summary.append(total);
  if (first !== last) {
    const change = elem("div", "trend-delta");
    const usePrev = (key === "ai" && baseline[key] < 5 && previous && previous[1][key] > 0) || Boolean(previous && previous[1][key] > 0);
    const impact = usePrev
      ? difference(latest[key], previous[1][key])
      : key === "ai" && baseline[key] < 5
        ? signed.format(latest[key] - baseline[key]) + " casos"
        : difference(latest[key], baseline[key]);
    const label = usePrev ? `vs. ${previous[0]} (ano cheio)` : `vs. ${first} (ano cheio)`;
    change.append(elem("strong", "", impact), elem("span", "", label));
    summary.append(change);
  }
  target.append(summary);
  const subParts = [`${int.format(cumulative)} casos acumulados (${first}–${last} · 01/01 a 31/12)`];
  if (first !== last && baseline[key] > 0) subParts.push(`${difference(latest[key], baseline[key])} vs. ${first}`);
  target.append(elem("p", "trend-previous", subParts.join(" · ")));
  const chart = elem("ol", "trend-bars");
  const max = Math.max(1, ...years.map(([, year]) => year[key]));
  for (const [year, record] of years) {
    const row = elem("li"), track = elem("div", "trend-track"), bar = elem("span");
    track.setAttribute("aria-hidden", "true");
    bar.style.width = (100 * record[key] / max) + "%";
    track.append(bar);
    row.append(elem("span", "trend-year", year), track, elem("strong", "", int.format(record[key])));
    chart.append(row);
  }
  target.append(chart);
}

function monthlyChart(target, months, key, expanded) {
  const series = [...months];
  const lastMonth = series.at(-1)?.[0] || cutoff;
  const readout = elem("p", "trend-hover-readout", "Passe o mouse ou clique em um mês para abrir no Radar.");
  const chart = elem("div", "trend-columns");
  chart.style.gridTemplateColumns = "repeat(" + series.length + ",minmax(0,1fr))";
  const max = Math.max(1, ...series.map(([, row]) => row[key]));
  for (const [month, row] of series) {
    const cell = elem("a", "trend-column");
    cell.href = monthRangeUrl(month);
    const labelText = `${monthLabel(month)} · ${int.format(row[key])} ${key === "ai" ? "com IA" : "registros"}`;
    cell.setAttribute("aria-label", labelText + " — abrir no Radar");
    cell.title = labelText;
    const bar = elem("span");
    bar.style.height = Math.max(row[key] ? 3 : 0, 100 * row[key] / max) + "%";
    if (expanded && key === "total" && month === "2025-01") cell.classList.add("changed-method");
    if (month === "2026-04") cell.classList.add("milestone-mythos");
    if (month === "2026-06") cell.classList.add("milestone-fable");
    if (month === "2026-07") cell.classList.add("milestone-kimi");
    if (month === "2026-11") cell.classList.add("milestone-kimipro");
    cell.append(bar);
    const milestoneNote = month === "2026-04"
      ? " · Marco Mythos (07/04/2026)"
      : month === "2026-06"
        ? " · Marco Fable 5 (09/06/2026)"
        : month === "2026-07"
          ? " · Marco Kimi K3 Open-Weights 2,8T (27/07/2026)"
          : month === "2026-11"
            ? " · Marcos Kimi K3.1 Pro (04/11) & Mythos/Fable 5.2 (09/11)"
            : "";
    const show = () => { readout.textContent = labelText + milestoneNote + " (clique para filtrar no Radar)"; };
    cell.addEventListener("mouseenter", show);
    cell.addEventListener("focus", show);
    chart.append(cell);
  }
  const axis = elem("div", "trend-axis");
  for (let year = 2023; year <= Number(lastMonth.slice(0, 4)); year++) axis.append(elem("span", "", String(year)));
  target.append(elem("p", "trend-month-range", monthLabel(series[0][0]) + " a " + monthLabel(lastMonth)), readout, chart, axis);
  target.append(elem("p", "trend-method-key", (expanded && key === "total" ? "Âmbar tracejado (jan/2025): coleta ampliada de Maryland · " : "") + "Rosa (abr/2026): Mythos · Violeta (jun/2026): Fable 5 · Esmeralda (jul/2026): Kimi K3 2,8T · Ouro (nov/2026): Kimi K3.1 Pro / Mythos 5.2."));
}

function renderTables(months, years, active) {
  const annual = byId("annual-table"), monthly = byId("trend-table");
  annual.replaceChildren();
  monthly.replaceChildren();
  const reference = years[0][1];
  for (const [index, [year, row]] of years.entries()) {
    const previous = years[index - 1]?.[1];
    const deltas = key => [int.format(row[key]), delta(row[key], previous?.[key]), index === 0 ? "Referência" : delta(row[key], reference[key])];
    appendRow(annual, year, [...deltas("total"), ...deltas("ai")]);
  }
  byId("annual-period").textContent = "Ano calendário completo: 1º de janeiro a 31 de dezembro em cada ano (ano atual em andamento até hoje). A variação mostra a diferença em casos e o percentual quando a referência é maior que zero.";
  for (const [month, row] of months) appendRow(monthly, monthLabel(month), [row.total, row.linked, row.ai].map(value => int.format(value)));

  const head = byId("source-trend-head"), body = byId("source-trend-table");
  head.replaceChildren();
  body.replaceChildren();
  appendRow(head, "Fonte", years.map(([year]) => year), true);
  for (const key of active) {
    const start = sources.find(([source]) => source === key)?.[2] ?? 2026;
    appendRow(body, collections[key] || key, years.map(([year, row]) => Number(year) < start ? "—" : int.format(row.sources.get(key) || 0)));
  }
  appendRow(body, "Casos em mais de uma base", years.map(([, row]) => int.format(row.linked)));
  appendRow(body, "Total de casos únicos", years.map(([, row]) => int.format(row.total)));
}

function selectedSeries(expanded) {
  if (!summaries.has(expanded)) {
    const scope = expanded
      ? ["editorial", ...sources.map(([key]) => key)]
      : sources.filter(([, , start, , continuous]) => start === 2023 && continuous).map(([key]) => key);
    const active = scope.filter(key => datasets.has(key));
    const records = active.flatMap(key => {
      const rows = datasets.get(key);
      return key === "umd" && !expanded ? rows.filter(item => item.originalMethod) : rows;
    });
    const currentMonth = dayKey(new Date()).slice(0, 7);
    let end = cutoff;
    for (const record of records) {
      const month = record.occurred?.slice(0, 7) || record.occurredMonth;
      if (month && month > end && month <= currentMonth) end = month;
    }
    const { months, undated } = summarizeOccurrences(records, end);
    const recent = end > cutoff ? [end, months.get(end)] : null;
    summaries.set(expanded, { months, end, undated, recent, active, missing: scope.filter(key => !datasets.has(key)) });
  }
  return summaries.get(expanded);
}

function renderLatest(recent) {
  byId("trend-latest").hidden = !recent || !recent[1].total;
  if (byId("trend-latest").hidden) return;
  const [month, row] = recent;
  const name = monthLong.format(monthDate(month));
  byId("trend-latest-title").textContent = name[0].toUpperCase() + name.slice(1) + " de " + month.slice(0, 4) + " · cobertura parcial";
  byId("trend-latest-total").textContent = int.format(row.total);
  byId("trend-latest-ai").textContent = int.format(row.ai);
  byId("trend-latest-linked").textContent = int.format(row.linked);
  const names = [...row.sources.keys()].map(key => collections[key] || key);
  const marylandThrough = coverage.get("umd");
  const history = marylandThrough && marylandThrough.slice(0, 7) < month
    ? " Maryland tem dados até " + monthLabel(marylandThrough.slice(0, 7)) + "." : "";
  const novMilestones = month === "2026-11"
    ? " Marcos de nov/2026: Kimi K3.1 Pro (04/11 · open-weights com cyber-throttling) e Mythos/Fable 5.2 (09/11)."
    : "";
  byId("trend-latest-note").textContent = "Registros deste mês em " + names.join(", ") + "." + history + novMilestones + " A comparação histórica usa os meses fechados com cobertura comum.";
}

function renderMilestones(months) {
  const container = byId("milestone-cards");
  if (!container) return;
  container.replaceChildren();
  const entries = [...months];
  const windows = [
    {
      tag: "Linha de base",
      title: "Pré-Mythos",
      range: "jan/2023 – mar/2026",
      cls: "ms-base",
      rows: entries.filter(([m]) => m >= "2023-01" && m <= "2026-03")
    },
    {
      tag: "Marco · 07/04/2026",
      title: "Claude Mythos",
      range: "abr/2026 – mai/2026",
      cls: "ms-mythos",
      rows: entries.filter(([m]) => m >= "2026-04" && m <= "2026-05")
    },
    {
      tag: "Marco · 09/06/2026",
      title: "Claude Fable 5",
      range: "jun/2026",
      cls: "ms-fable",
      rows: entries.filter(([m]) => m === "2026-06")
    },
    {
      tag: "Open-Weights 2,8T · 27/07/2026",
      title: "Era Kimi K3 (local)",
      range: `jul/2026 – ${monthLabel(entries.at(-1)?.[0] || cutoff)}`,
      cls: "ms-kimi",
      rows: entries.filter(([m]) => m >= "2026-07")
    }
  ];
  const calc = rows => {
    const count = Math.max(1, rows.length);
    const total = rows.reduce((s, [, r]) => s + r.total, 0);
    const ai = rows.reduce((s, [, r]) => s + r.ai, 0);
    return { months: rows.length, total, ai, avgTotal: total / count, avgAi: ai / count };
  };
  const baseStats = calc(windows[0].rows);
  for (const w of windows) {
    const stats = calc(w.rows);
    const card = elem("article", `milestone-card ${w.cls}`);
    card.append(
      elem("span", "milestone-tag", w.tag),
      elem("h3", "", w.title),
      elem("p", "milestone-range", `${w.range} (${stats.months} ${stats.months === 1 ? "mês" : "meses"})`)
    );
    const metrics = elem("dl", "milestone-metrics");
    const d1 = elem("div");
    const aiDelta = w.cls !== "ms-base" && baseStats.avgAi > 0 ? ` (${difference(stats.avgAi, baseStats.avgAi)} vs. pré-Mythos)` : "";
    d1.append(elem("dt", "", "IA confirmada / mês"), elem("dd", "ms-ai-val", decimal.format(stats.avgAi) + aiDelta));
    const d2 = elem("div");
    const totDelta = w.cls !== "ms-base" && baseStats.avgTotal > 0 ? ` (${difference(stats.avgTotal, baseStats.avgTotal)} vs. pré-Mythos)` : "";
    d2.append(elem("dt", "", "Incidentes gerais / mês"), elem("dd", "", decimal.format(stats.avgTotal) + totDelta));
    const d3 = elem("div");
    d3.append(elem("dt", "", "Total acumulado na janela"), elem("dd", "", `${int.format(stats.total)} gerais · ${int.format(stats.ai)} IA`));
    metrics.append(d1, d2, d3);
    card.append(metrics);
    container.append(card);
  }
}

let loadingRemaining = sources.length;
let renderTimer = null;

function scheduleTrendRender() {
  clearTimeout(renderTimer);
  renderTimer = setTimeout(() => {
    summaries.clear();
    render();
  }, 140);
}

function render() {
  if (!cutoff) return;
  const expanded = byId("trend-scope").value === "all";
  const { months, end, active, missing, undated, recent } = selectedSeries(expanded);
  const years = [...matchedYears(months)];
  const general = document.querySelector('[data-series="general"]'), ai = document.querySelector('[data-series="ai"]');
  general.replaceChildren();
  ai.replaceChildren();
  byId("mode-year").setAttribute("aria-pressed", String(mode === "year"));
  byId("mode-month").setAttribute("aria-pressed", String(mode === "month"));
  const scope = mode === "year" ? "Ano calendário completo (1º de jan a 31 de dez)" : "De jan/2023 até " + monthLabel(end || cutoff);
  const loadedCount = sources.length - loadingRemaining;
  const progress = loadingRemaining > 0 ? ` · carregando demais bases (${loadedCount}/${sources.length})…` : "";
  byId("trend-period").textContent = scope + " · " + active.length + " bases cruzadas." + progress;
  if (!loadingRemaining && missing.length) byId("trend-period").textContent += " Dados indisponíveis de " + missing.map(key => collections[key] || key).join(", ") + ".";
  for (const [target, key] of [[general, "total"], [ai, "ai"]]) {
    if (mode === "year") annualChart(target, years, key);
    else monthlyChart(target, months, key, expanded);
  }
  general.append(elem("p", "trend-coverage", expanded ? "A cobertura cresce com a coleta ampliada em 2025 e os acervos adicionados em 2026." : "Bases com histórico contínuo desde 2023 e método original de Maryland."));
  if (undated) general.append(elem("p", "trend-coverage", int.format(undated) + " registros da seleção ficaram fora da série por falta de data de ocorrência."));
  ai.append(elem("p", "trend-coverage", "Casos únicos com uso de IA confirmado nas fontes disponíveis."));
  renderMilestones(months);
  renderLatest(recent);
  renderTables(months, years, active);
}

async function initTrends() {
  datasets.set("editorial", parseRecords(window.MERIDIANO_DATA || [], window.MERIDIANO_REVIEWS || {}));
  const boundaries = [];
  const tasks = sources.map(async ([key, path, , isArchive, continuous]) => {
    try {
      const response = await fetch(path, { cache: "no-cache" });
      if (!response.ok) throw new Error("Fonte indisponível");
      const payload = await response.json();
      let records;
      let through = null;
      if (isArchive) {
        records = parseArchivePayload(payload).filter(item => (item.occurred || item.day || "") >= "2023-01-01");
        through = continuous ? payload.through : null;
      } else {
        const entries = key === "ai-ledger" ? payload.trendEntries : payload.entries;
        if (!Array.isArray(entries) || !entries.length) throw new Error("Sem registros");
        records = parseRecords(entries);
        through = payload.through || null;
      }
      if (!records.length) throw new Error("Sem registros");
      datasets.set(key, records);
      if (through) {
        coverage.set(key, through);
        boundaries.push(lastFullMonth(through));
        cutoff = [...boundaries].sort()[0];
      }
    } catch {
      // ignore failed source; tracked via missing list once all complete
    } finally {
      loadingRemaining--;
      if (cutoff && cutoff >= "2023-01") scheduleTrendRender();
    }
  });
  await Promise.allSettled(tasks);
  if (!cutoff || cutoff < "2023-01") {
    cutoff = undefined;
    byId("trend-period").textContent = "Dados históricos indisponíveis no momento.";
    return;
  }
  clearTimeout(renderTimer);
  summaries.clear();
  render();
}

byId("mode-year").addEventListener("click", () => { mode = "year"; render(); });
byId("mode-month").addEventListener("click", () => { mode = "month"; render(); });
byId("trend-scope").addEventListener("change", render);
initTrends();
