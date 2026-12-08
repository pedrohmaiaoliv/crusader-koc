import {
  affectedPlaces, classifySeverity, collections, compact, countryMatches, dayKey, dayMs,
  estimateImpact, geoLabels, isBrazilIncident, isExtendedGeo, linkKey, livePaths, mappedPlaces,
  mergeRecords, neutralizeSpreadsheetFormula, normalize, parseArchivePayload, parseRecords, pickBrazilHighlights,
  severities, usesAI, verificationStatus
} from "./incidentes.js";

const byId = id => document.getElementById(id);
const geoRef = window.MERIDIANO_GEO || { places: {}, numeric: {} };
const countries = { ...geoRef.places };
const numericToIso = geoRef.numeric || {};

const types = {
  ransomware: ["Ransomware", "#f43f5e"],
  ia: ["Atividade com IA", "#a855f7"],
  dados: ["Exposição de dados", "#38bdf8"],
  intrusao: ["Intrusão ou interrupção", "#f59e0b"],
  terceiros: ["Fornecedor / Cadeia", "#14b8a6"],
  espionagem: ["Espionagem", "#ec4899"],
  ddos: ["DDoS", "#6366f1"],
  vulnerabilidade: ["Vulnerabilidade (KEV)", "#fb923c"]
};

const aiRoles = {
  autonomo: "Agente sem direção humana para a intrusão",
  orquestrado: "Agentes dirigidos por humanos",
  assistido: "IA usada como apoio",
  indefinido: "Uso de IA confirmado, autonomia indefinida",
  suspeito: "Participação de IA suspeita"
};

const referenceSources = [
  ["CERT-EU", "https://cert.europa.eu/publications/threat-intelligence/"],
  ["CISA KEV · Vulnerabilidades Exploradas", "https://www.cisa.gov/known-exploited-vulnerabilities-catalog"],
  ["RansomLook · Monitoramento de Ransomware", "https://www.ransomlook.io/recent"],
  ["European Cyber Incident Observatory", "https://lab.globaltradealert.org/cyber-incidents"],
  ["Cyber Events Database · Universidade de Maryland", "https://dgi.umd.edu/research-impact/publications/cyber-events-database-home"],
  ["Breach Census · notificações públicas (CC BY 4.0)", "https://breachcensus.com/developers"],
  ["AI Hacking Incidents · catálogo para pesquisa", "https://hackingincidents.ai/incidents/"],
  ["Have I Been Pwned · API v3", "https://haveibeenpwned.com/API/v3"],
  ["Procuradoria de Washington · Dados Abertos", "https://data.wa.gov/d/sb4j-ca4h"],
  ["EuRepoC", "https://eurepoc.eu/"],
  ["RIA · Estônia", "https://www.ria.ee/en/situation-cyberspace-august-2026"],
  ["KonBriefing", "https://www.konbriefing.com/en-topics/cyber-attacks.html"]
];

const osint = window.MERIDIANO_OSINT || { entries: [] };
const osintIncidentIds = new Set(osint.entries.map(item => item.incidentId).filter(Boolean));
const zone = "America/Sao_Paulo";
const dateFormat = new Intl.DateTimeFormat("pt-BR", { timeZone: zone, day: "2-digit", month: "short" });
const fullFormat = new Intl.DateTimeFormat("pt-BR", { timeZone: zone, day: "2-digit", month: "short", year: "numeric" });
const timeFormat = new Intl.DateTimeFormat("pt-BR", { timeZone: zone, hour: "2-digit", minute: "2-digit" });
const regionFormat = new Intl.DisplayNames("pt-BR", { type: "region" });

function countryName(code) {
  if (!code) return "Local não determinado";
  if (countries[code]?.[2]) return countries[code][2];
  try {
    return regionFormat.of(code) || code;
  } catch {
    return code;
  }
}

const INTERNET_LAUNCH = "1983-01-01";
const editorial = parseRecords(window.MERIDIANO_DATA || [], window.MERIDIANO_REVIEWS || {}, osintIncidentIds);
const historicalMilestones = parseRecords(window.MERIDIANO_HISTORICAL || []);
let university = [], archiveRecords = [], censusSnapshot = [], incidentData = editorial, newsAsRecords = [];
let archiveStatus = "idle"; // idle | loading | loaded | error
let historicalThrough = "";
let sourceCatalog = [];
let pendingIncidentId = new URLSearchParams(location.search).get("incidente") || "";
const liveSnapshots = new Map();

const state = {
  period: "1m",
  customRange: null,
  category: "",
  severity: "",
  focus: "",
  ai: false,
  crossChecked: false,
  collection: "",
  query: "",
  selected: "",
  visible: [],
  projection: "globe",
  showRoutes: false,
  selectedRoute: null,
  showExtendedGeo: true,
  includeNews: true,
  limit: 30,
  news: [],
  feedStatuses: [],
  newsQuery: "",
  newsSource: ""
};

const activePlaces = item => mappedPlaces(item, state.showExtendedGeo);
const targetLabel = item => {
  const list = activePlaces(item);
  if (list.length) return list.map(countryName).join(", ");
  if (item.targets.length) return item.targets.map(countryName).join(", ") + " (" + (geoLabels[item.geo] || "referência") + ")";
  return "Local não determinado";
};
const sourceMatched = item => Boolean(item.review || item.bases?.size > 1);
const counterFormat = new Intl.NumberFormat("pt-BR");
const averageFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });

function typeInfo(code) {
  return types[code] || ["Incidente", "#94a3b8"];
}

function buildSearchText(item) {
  const placeNames = item.targets.map(countryName).join(" ");
  const originName = item.origin ? countryName(item.origin) : "";
  const baseNames = [...(item.bases || [item.collection])].map(key => collections[key] || key).join(" ");
  const sevLabel = item.severity ? (severities[item.severity.level]?.label || "") : "";
  return normalize([
    item.title, item.description, item.source, item.status, item.org || "",
    typeInfo(item.type)[0], sevLabel, placeNames, originName, baseNames, aiRoles[item.ai] || ""
  ].join(" "));
}

function newsItemToRecord(article, index) {
  const country = article.country || null;
  const targets = article.targets?.length ? article.targets : (country ? [country] : []);
  const geo = country ? "news" : undefined;
  return {
    id: "news-" + index + "-" + linkKey(article.url).slice(0, 48),
    when: article.when,
    country,
    sourceCountry: article.sourceCountry || null,
    type: article.type && types[article.type] ? article.type : "intrusao",
    title: article.title,
    description: article.kind === "bulletin"
      ? `Boletim técnico publicado por ${article.source}. Consulte a publicação original para detalhes e recomendações.`
      : `Manchete capturada automaticamente de ${article.source} para monitoramento e triagem.`,
    status: article.kind === "bulletin" ? "Boletim técnico" : "Manchete em triagem",
    source: article.source,
    url: article.url,
    origin: null,
    attribution: null,
    otherSource: null,
    otherUrl: null,
    collection: "news",
    org: "",
    occurred: article.when.slice(0, 10),
    occurredMonth: article.when.slice(0, 7),
    geo,
    attributed: false,
    ai: article.type === "ia" ? "suspeito" : undefined,
    evidence: article.type === "ia" ? "Termos relacionados a IA identificados automaticamente na manchete." : undefined,
    related: [],
    targets,
    review: null,
    osint: false,
    precise: true,
    measured: new Date(article.when),
    support: [],
    bases: new Set(["news"])
  };
}

function rebuildIncidents() {
  const baseRecords = mergeRecords([
    ...editorial,
    ...historicalMilestones,
    ...university,
    ...archiveRecords,
    ...livePaths.flatMap(path => liveSnapshots.get(path)?.records || []),
    ...censusSnapshot
  ]);
  incidentData = state.includeNews ? [...baseRecords, ...newsAsRecords] : baseRecords;
  for (const item of incidentData) {
    if (!item.severity) item.severity = classifySeverity(item);
    if (!item.day && item.measured) item.day = item.precise ? dayKey(item.measured) : String(item.when || "").slice(0, 10);
  }
  renderBrazilAlert();
  if (pendingIncidentId) {
    const match = incidentData.find(item => item.id === pendingIncidentId);
    if (match) {
      pendingIncidentId = "";
      incidentDetail(match);
    }
  }
}

function needsArchive() {
  if (state.period === "all" || state.period === "6m" || state.period === "3m") return true;
  if (state.collection === "umd" || state.collection === "ransomwatch" || state.collection === "eurepoc") return true;
  if (state.customRange?.firstDay) {
    const cutoff30 = dayKey(new Date(Date.now() - 35 * dayMs));
    if (state.customRange.firstDay < cutoff30) return true;
  }
  return false;
}

let pendingRebuildTimer = null;
function scheduleRebuild() {
  clearTimeout(pendingRebuildTimer);
  pendingRebuildTimer = setTimeout(() => {
    rebuildIncidents();
    render();
  }, 160);
}

async function ensureArchiveLoaded() {
  if (archiveStatus === "loaded" || archiveStatus === "loading") return;
  archiveStatus = "loading";
  const banner = byId("archive-banner");
  if (banner) {
    banner.hidden = false;
    banner.textContent = "⏳ Carregando arquivo histórico completo na nuvem (GoTech 2014–2026 + Ransomware 2020–2026 + EuRepoC 2000–2024 · +51 mil registros)…";
  }
  try {
    const results = await Promise.allSettled([
      getJson("./api/archive?part=umd&v=2"),
      getJson("./api/archive?part=ransomwatch&v=2"),
      getJson("./api/archive?part=eurepoc&v=2")
    ]);
    const loaded = [];
    for (const res of results) {
      if (res.status === "fulfilled" && Array.isArray(res.value?.rows)) {
        loaded.push(...parseArchivePayload(res.value));
      }
    }
    archiveRecords = loaded;
    archiveStatus = loaded.length ? "loaded" : "error";
    await new Promise(resolve => setTimeout(resolve, 0));
    if (banner) banner.hidden = true;
    if (loaded.length) {
      rebuildIncidents();
      render();
    }
  } catch {
    archiveStatus = "error";
    if (banner) banner.hidden = true;
  }
}

function routePairs(items) {
  const pairs = new Map();
  for (const item of items) {
    if (!item.attributed || !item.attribution || !countries[item.origin]) continue;
    for (const target of activePlaces(item)) {
      if (target !== item.origin && countries[target]) {
        const key = item.origin + "->" + target;
        const current = pairs.get(key) || { key, origin: item.origin, target, count: 0, ai: false, items: [] };
        current.count++;
        if (usesAI(item)) current.ai = true;
        current.items.push(item);
        pairs.set(key, current);
      }
    }
  }
  return [...pairs.values()];
}

const create = (tag, className, label) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (label != null) el.textContent = label;
  return el;
};

function publicLink(label, url) {
  const anchor = create("a", "source-link", label);
  try {
    const parsed = new URL(url);
    if ((parsed.protocol === "https:" || parsed.protocol === "http:") && !parsed.username && !parsed.password && !parsed.hostname.endsWith(".onion")) {
      anchor.href = parsed.href;
    }
  } catch { return anchor; }
  anchor.target = "_blank";
  anchor.rel = "noopener noreferrer";
  return anchor;
}

function cutoff(now, period) {
  if (period === "24" || period === "72") return new Date(+now - Number(period) * 60 * 60 * 1000);
  const [y, m, d] = dayKey(now).split("-").map(Number);
  const month = m - 1 - Number(period[0]);
  const maxDay = new Date(Date.UTC(y, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, month, Math.min(d, maxDay), 3));
}

function getDateRange(now) {
  if (state.customRange) return state.customRange;
  const lastDay = dayKey(now);
  if (state.period === "all") {
    return { firstDay: INTERNET_LAUNCH, lastDay, to: now, all: true };
  }
  const from = cutoff(now, state.period);
  return { firstDay: dayKey(from), lastDay, from, to: now, short: state.period === "24" || state.period === "72" };
}

function inPeriod(item, range) {
  const { firstDay, lastDay, from, to, short } = range;
  if (range.all) return item.precise ? item.measured <= to : (item.day || item.when) <= lastDay;
  if (item.precise && from) return item.measured >= from && item.measured <= to;
  const day = item.day || (item.precise ? dayKey(item.measured) : item.when);
  return (short ? day > firstDay : day >= firstDay) && day <= lastDay;
}

function itemDate(item, full = false) {
  const date = (full ? fullFormat : dateFormat).format(item.measured);
  return item.precise ? date + " · " + timeFormat.format(item.measured) : date;
}

function matchesFilters(item, range, q, ignoreCollection = false) {
  if (!inPeriod(item, range) || (state.category && item.type !== state.category)) return false;
  if (state.severity && item.severity?.level !== state.severity) return false;
  if (!ignoreCollection) {
    if (state.collection === "osint" ? !item.osint : state.collection && !(item.bases?.has(state.collection) || state.collection === item.collection)) return false;
  }
  if ((state.ai || state.focus === "ai") && !usesAI(item)) return false;
  if ((state.crossChecked || state.focus === "cross") && !sourceMatched(item)) return false;
  if (state.focus === "routes" && !(item.attributed && item.attribution && countries[item.origin] && activePlaces(item).some(t => t !== item.origin && countries[t]))) return false;
  if (state.focus === "osint" && !item.osint) return false;
  if (!q) return true;
  if (!item._search) item._search = buildSearchText(item);
  return item._search.includes(q);
}

function findVisible(range, ignoreCollection = false) {
  const q = normalize(state.query.trim());
  const matches = incidentData.filter(item => matchesFilters(item, range, q, ignoreCollection));
  return matches.sort((a, b) => b.measured - a.measured);
}

function syncUrlState() {
  const params = new URLSearchParams();
  if (state.customRange) {
    params.set("de", state.customRange.firstDay);
    params.set("ate", state.customRange.lastDay);
  } else if (state.period && state.period !== "1m") {
    params.set("periodo", state.period);
  }
  if (state.selected) params.set("pais", state.selected);
  if (state.category) params.set("tipo", state.category);
  if (state.severity) params.set("criticidade", state.severity);
  if (state.collection) params.set("base", state.collection);
  if (state.focus === "ai" || state.ai) params.set("ia", "1");
  if (state.focus === "cross" || state.crossChecked) params.set("cruzadas", "1");
  if (state.focus === "routes" || state.focus === "osint") params.set("foco", state.focus);
  if (!state.includeNews) params.set("noticias", "0");
  if (!state.showExtendedGeo) params.set("estrito", "1");
  if (state.query.trim()) params.set("q", state.query.trim());
  const next = params.toString() ? "?" + params.toString() : location.pathname;
  if (location.search !== (params.toString() ? "?" + params.toString() : "")) {
    history.replaceState(null, "", next);
  }
}

function hydrateStateFromUrl() {
  const params = new URLSearchParams(location.search);
  const de = params.get("de"), ate = params.get("ate");
  if (de && ate && /^\d{4}-\d{2}-\d{2}$/.test(de) && /^\d{4}-\d{2}-\d{2}$/.test(ate) && ate >= de) {
    state.period = "";
    state.customRange = { firstDay: de, lastDay: ate };
    byId("start-date").value = de;
    byId("end-date").value = ate;
    const df = byId("date-filter");
    const td = byId("toggle-dates");
    if (df) df.hidden = false;
    if (td) td.setAttribute("aria-expanded", "true");
  } else {
    const periodo = params.get("periodo");
    if (periodo && ["24", "72", "1m", "3m", "6m", "all"].includes(periodo)) {
      state.period = periodo;
    }
  }
  for (const button of document.querySelectorAll("[data-window]")) {
    button.setAttribute("aria-pressed", String(button.dataset.window === state.period));
  }
  if (params.get("pais")) state.selected = params.get("pais").toUpperCase();
  if (params.get("tipo") && types[params.get("tipo")]) {
    state.category = params.get("tipo");
    byId("category").value = state.category;
  }
  if (params.get("criticidade") && severities[params.get("criticidade")]) {
    state.severity = params.get("criticidade");
    const sevEl = byId("severity");
    if (sevEl) sevEl.value = state.severity;
  }
  if (params.get("base")) {
    state.collection = params.get("base");
    byId("collection").value = state.collection;
  }
  const focusEl = byId("focus-filter");
  if (params.get("ia") === "1") {
    state.ai = true;
    state.focus = "ai";
    if (focusEl) focusEl.value = "ai";
  } else if (params.get("cruzadas") === "1") {
    state.crossChecked = true;
    state.focus = "cross";
    if (focusEl) focusEl.value = "cross";
  } else if (["routes", "osint"].includes(params.get("foco"))) {
    state.focus = params.get("foco");
    if (focusEl) focusEl.value = state.focus;
  }
  if (params.get("noticias") === "0") {
    state.includeNews = false;
    const newsCheck = byId("include-news");
    if (newsCheck) newsCheck.checked = false;
  }
  if (params.get("estrito") === "1") {
    state.showExtendedGeo = false;
    const extCheck = byId("show-extended-geo");
    if (extCheck) extCheck.checked = false;
  }
  if (params.get("q")) {
    state.query = params.get("q");
    byId("search").value = state.query;
  }
}

const impactCache = new Map();

async function fetchAIImpact(item, route = null) {
  // O servidor busca título e descrição pelo ID; aqui só vai a identificação do caso.
  const routeCode = route?.origin && route?.target ? `${route.origin}-${route.target}` : "";
  const cacheKey = routeCode ? `${item.id}|${routeCode}` : item.id;
  if (impactCache.has(cacheKey)) return impactCache.get(cacheKey);
  const params = new URLSearchParams({ id: item.id });
  if (item.collection === "news" && item.url) params.set("url", item.url);
  if (routeCode) params.set("route", routeCode);
  try {
    const res = await fetch("./api/impact?" + params.toString());
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.impact) {
      impactCache.set(cacheKey, data);
      return data;
    }
  } catch {}
  return null;
}

function incidentDetail(item) {
  const box = byId("incident-body");
  box.replaceChildren();
  const [typeName, typeColor] = typeInfo(item.type);
  const sev = item.severity || classifySeverity(item);
  const sevMeta = severities[sev.level] || severities.medio;
  box.style.setProperty("--type-color", typeColor);
  const labelRow = create("div", "incident-label-row");
  const sevBadge = create("span", `sev-pill sev-${sev.level}`, sevMeta.label);
  labelRow.append(sevBadge, create("span", "incident-label", typeName + " · " + item.status));
  box.append(labelRow);
  box.append(create("h3", "", item.title));
  box.append(create("p", "", targetLabel(item) + " · " + itemDate(item, true) + (item.precise ? "" : " · horário da divulgação indisponível")));
  box.append(create("p", "sev-reason", `Classificação de criticidade (${sevMeta.label}): ${sev.reason}.`));

  const impactBox = create("div", "impact-box");
  const impactHead = create("div", "impact-box-head");
  const impactTitle = create("strong", "", "Possível impacto");
  const impactTag = create("span", "impact-tag", "Avaliação inicial");
  impactHead.append(impactTitle, impactTag);
  const impactText = create("p", "", estimateImpact(item));
  impactBox.append(impactHead, impactText);
  box.append(impactBox);

  fetchAIImpact(item).then(aiData => {
    if (aiData?.impact && box.contains(impactText)) {
      impactText.textContent = aiData.impact;
      impactTag.textContent = "✦ IA Cloudflare";
      impactTag.classList.add("impact-tag-ai");
    }
  });

  box.append(create("p", "", item.description));
  if (item.occurred) {
    const occurred = fullFormat.format(new Date(item.occurred + "T12:00:00-03:00"));
    box.append(create("p", "", "Data da ocorrência registrada em " + occurred + "."));
  }
  if (item.geo && geoLabels[item.geo] && item.country) {
    box.append(create("p", "geo-badge-note", geoLabels[item.geo] + " · " + countryName(item.country)));
  }
  if (item.ai) {
    const evidence = create("div", "ai-detail");
    evidence.append(create("strong", "", aiRoles[item.ai] || "Uso de IA"), create("div", "", item.evidence || ""));
    box.append(evidence);
  }
  if (item.origin) {
    const route = create("div", "route-detail");
    const targets = activePlaces(item).filter(code => code !== item.origin).map(countryName);
    const heading = item.attributed && targets.length ? countryName(item.origin) + " → " + targets.join(", ") : "Vínculo geográfico citado · " + countryName(item.origin);
    route.append(create("strong", "", heading), create("div", "", item.attribution || ""));
    box.append(route);
  } else {
    box.append(create("p", "", "Origem geográfica sem atribuição pública suficiente."));
  }
  if (item.review) {
    const review = create("div", "cross-note");
    review.append(create("strong", "", "Cruzamento de fontes"), create("p", "", item.review.note));
    box.append(review);
  } else if (item.bases?.size > 1) {
    box.append(create("p", "cross-note", "Referências vinculadas entre " + [...item.bases].map(name => collections[name] || name).join(" e ") + "."));
  }
  box.append(create("h4", "", "Fontes do incidente"));
  const sources = new Map();
  for (const [label, url] of [...(item.review?.sources || []), [item.source, item.url], [item.otherSource, item.otherUrl], ...(item.support || [])]) {
    const key = linkKey(url);
    if (key && !sources.has(key)) sources.set(key, [label, url]);
  }
  const links = create("ul");
  for (const [label, url] of sources.values()) {
    const li = create("li");
    li.append(publicLink(label, url));
    links.append(li);
  }
  box.append(links);
  const aliases = item.review?.aliases?.map(alias => " " + compact(alias) + " ") || [];
  const headlines = state.news.filter(article => {
    return aliases.length && !sources.has(linkKey(article.url)) &&
      Math.abs(new Date(article.when) - item.measured) <= 7 * dayMs &&
      aliases.some(alias => (" " + compact(article.title) + " ").includes(alias));
  }).slice(0, 4);
  if (headlines.length) {
    box.append(create("h4", "", "Manchetes possivelmente relacionadas"), create("p", "", "A busca automática usa o nome da organização e a data da divulgação."));
    const related = create("ul");
    for (const article of headlines) {
      const li = create("li");
      li.append(publicLink(article.source + " · " + article.title, article.url));
      related.append(li);
    }
    box.append(related);
  }
  const shareWrap = create("div", "dialog-share");
  const copyBtn = create("button", "button", "Copiar link desta ficha");
  copyBtn.type = "button";
  copyBtn.addEventListener("click", async () => {
    const url = new URL(location.href);
    url.searchParams.set("incidente", item.id);
    try {
      await navigator.clipboard.writeText(url.href);
      copyBtn.textContent = "Link copiado ✓";
      setTimeout(() => { copyBtn.textContent = "Copiar link desta ficha"; }, 2000);
    } catch {
      copyBtn.textContent = url.href;
    }
  });
  shareWrap.append(copyBtn);
  box.append(shareWrap);
  byId("incident-dialog").showModal();
}

function incidentButton(item) {
  const button = create("button", "event");
  button.type = "button";
  const [typeName, typeColor] = typeInfo(item.type);
  const sev = item.severity || classifySeverity(item);
  const sevMeta = severities[sev.level] || severities.medio;
  const ver = verificationStatus(item);
  button.style.setProperty("--type-color", typeColor);
  button.dataset.severity = sev.level;
  const meta = create("span", "event-meta");
  const badges = create("span", "event-badges");
  const verBadge = create("span", `ver-pill ver-${ver.code}`, ver.label);
  const sevBadge = create("span", `sev-pill sev-${sev.level}`, sevMeta.label);
  const badge = create("span", "type-pill", typeName);
  badges.append(verBadge, sevBadge, badge);
  const date = create("time", "", itemDate(item));
  date.dateTime = item.when;
  meta.append(badges, date);
  const places = activePlaces(item);
  const location = places.length > 3 ? places.length + " países e territórios" : targetLabel(item);
  const caption = create("span", "event-caption", location + " · " + item.source);
  if (item.origin) caption.append(create("span", "origin-tag", " · Atribuição"));
  if (item.ai) caption.append(create("span", "ai-tag", usesAI(item) ? " · IA" : " · Indício IA"));
  if (sourceMatched(item)) caption.append(create("span", "cross-tag", " · Cruzado"));
  button.append(meta, create("span", "event-title", item.title), caption);
  button.addEventListener("click", () => incidentDetail(item));
  return button;
}

function renderTimeline(resetScroll = true) {
  const timeline = byId("timeline");
  if (resetScroll) timeline.scrollTop = 0;
  timeline.replaceChildren();
  const list = state.selected ? state.visible.filter(item => activePlaces(item).includes(state.selected)) : state.visible;
  byId("country-filter").hidden = !state.selected;
  byId("selected-country").textContent = state.selected ? countryName(state.selected) + " · " + counterFormat.format(list.length) + " no período" : "";
  if (!list.length) {
    timeline.append(create("p", "empty", "Nenhum incidente da base corresponde a este recorte. Escolha outro período ou ajuste os filtros."));
    return;
  }
  const frag = document.createDocumentFragment();
  for (const item of list.slice(0, state.limit)) frag.append(incidentButton(item));
  if (list.length > state.limit) {
    const more = create("button", "more", `Mostrar mais incidentes (${counterFormat.format(list.length - state.limit)} restantes)`);
    more.type = "button";
    more.addEventListener("click", () => { state.limit += 30; renderTimeline(false); });
    frag.append(more);
  }
  timeline.append(frag);
}

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportActive(format) {
  const list = state.selected ? state.visible.filter(item => activePlaces(item).includes(state.selected)) : state.visible;
  const stamp = dayKey(new Date());
  if (format === "json") {
    const payload = list.map(item => ({
      id: item.id,
      divulgacao: item.when,
      ocorrencia: item.occurred || null,
      criticidade: severities[item.severity?.level]?.label || "Médio",
      criterio_criticidade: item.severity?.reason || "",
      tipo: typeInfo(item.type)[0],
      status: item.status,
      titulo: item.title,
      paises: activePlaces(item).map(countryName),
      tipo_localizacao: item.geo ? (geoLabels[item.geo] || item.geo) : "Local afetado confirmado",
      ia: item.ai || null,
      origem_atribuida: item.origin ? countryName(item.origin) : null,
      fonte: item.source,
      bases: [...(item.bases || [item.collection])].map(k => collections[k] || k),
      url: item.url
    }));
    downloadFile(`crusader-kingdom-of-ciber-${stamp}.json`, JSON.stringify(payload, null, 2), "application/json;charset=utf-8");
    return;
  }
  const escapeCsv = val => `"${neutralizeSpreadsheetFormula(val).replace(/"/g, '""')}"`;
  const header = ["ID", "Divulgação", "Ocorrência", "Criticidade", "Critério", "Tipo", "Status", "Título", "Países", "Vínculo Geográfico", "IA", "Origem Atribuída", "Fonte", "Bases", "URL"];
  const lines = [header.map(escapeCsv).join(",")];
  for (const item of list) {
    lines.push([
      item.id,
      item.when,
      item.occurred || "",
      severities[item.severity?.level]?.label || "Médio",
      item.severity?.reason || "",
      typeInfo(item.type)[0],
      item.status,
      item.title,
      activePlaces(item).map(countryName).join("; "),
      item.geo ? (geoLabels[item.geo] || item.geo) : "Local afetado confirmado",
      item.ai || "",
      item.origin ? countryName(item.origin) : "",
      item.source,
      [...(item.bases || [item.collection])].map(k => collections[k] || k).join("; "),
      item.url || ""
    ].map(escapeCsv).join(","));
  }
  downloadFile(`crusader-kingdom-of-ciber-${stamp}.csv`, "\uFEFF" + lines.join("\n"), "text/csv;charset=utf-8");
}

let lastLinkedinSummary = "";

function openExecutiveReport() {
  const now = new Date();
  const range = getDateRange(now);
  const days = Math.max(1, periodDays(range));
  const list = state.selected ? state.visible.filter(item => activePlaces(item).includes(state.selected)) : state.visible;
  const formatDay = day => fullFormat.format(new Date(day + "T12:00:00-03:00"));
  const periodText = range.firstDay === range.lastDay ? formatDay(range.firstDay) : `${formatDay(range.firstDay)} a ${formatDay(range.lastDay)}`;
  const issuedAt = `${fullFormat.format(now)} · ${timeFormat.format(now)} (Brasília)`;

  const sevCounts = { critico: 0, alto: 0, medio: 0, baixo: 0 };
  const typeCounts = new Map();
  const countryCounts = new Map();
  let aiTotal = 0, crossTotal = 0;

  for (const item of list) {
    const lvl = item.severity?.level || "medio";
    sevCounts[lvl] = (sevCounts[lvl] || 0) + 1;
    typeCounts.set(item.type, (typeCounts.get(item.type) || 0) + 1);
    if (usesAI(item)) aiTotal++;
    if (sourceMatched(item)) crossTotal++;
    for (const code of new Set(activePlaces(item))) {
      countryCounts.set(code, (countryCounts.get(code) || 0) + 1);
    }
  }

  const topCountries = [...countryCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const topTypes = [...typeCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  const brRecent = list.filter(isBrazilIncident).slice(0, 4);
  const topCritical = [...list]
    .sort((a, b) => (severities[b.severity?.level]?.rank || 0) - (severities[a.severity?.level]?.rank || 0) || b.measured - a.measured)
    .slice(0, 10);

  const activeFilters = [];
  if (state.selected) activeFilters.push("País: " + countryName(state.selected));
  if (state.category) activeFilters.push("Tipo: " + typeInfo(state.category)[0]);
  if (state.severity) activeFilters.push("Criticidade: " + severities[state.severity].label);
  if (state.collection) activeFilters.push("Base: " + (collections[state.collection] || state.collection));
  if (state.ai) activeFilters.push("Somente IA");
  if (state.crossChecked) activeFilters.push("Somente fontes cruzadas");
  if (state.query.trim()) activeFilters.push(`Busca: "${state.query.trim()}"`);

  const body = byId("report-body");
  body.replaceChildren();

  const sheet = create("article", "exec-report");
  const header = create("header", "exec-header");
  header.append(
    create("p", "exec-kicker", "CRUSADER: KINGDOM OF CYBER · BRIEFING EXECUTIVO DE CIBERSEGURANÇA"),
    create("h3", "", `Panorama de Ameaças · ${periodText}`),
    create("p", "exec-meta", `Emitido em ${issuedAt} · ${activeFilters.length ? activeFilters.join(" · ") : "Cobertura global (todas as bases ativas)"}`)
  );
  sheet.append(header);

  const kpiGrid = create("dl", "exec-kpis");
  const kpis = [
    ["Total de registros", counterFormat.format(list.length)],
    ["Críticos", counterFormat.format(sevCounts.critico), "exec-kpi-crit"],
    ["Altos", counterFormat.format(sevCounts.alto), "exec-kpi-high"],
    ["Média / dia", averageFormat.format(list.length / days)],
    ["Países afetados", counterFormat.format(countryCounts.size)],
    ["IA confirmada", counterFormat.format(aiTotal), "exec-kpi-ai"]
  ];
  for (const [label, val, cls] of kpis) {
    const box = create("div", cls || "");
    box.append(create("dt", "", label), create("dd", "", val));
    kpiGrid.append(box);
  }
  sheet.append(kpiGrid);

  // Brazil Alert section inside Executive Report
  const brSec = create("section", "exec-section exec-br");
  brSec.append(create("h4", "", `Alerta Brasil no recorte (${counterFormat.format(list.filter(isBrazilIncident).length)} registros)`));
  if (!brRecent.length) {
    brSec.append(create("p", "", "Nenhum incidente direcionado ao Brasil identificado nos filtros atuais."));
  } else {
    const ul = create("ul", "exec-list");
    for (const item of brRecent) {
      const li = create("li");
      const sev = item.severity || classifySeverity(item);
      const cachedAi = impactCache.get(item.id)?.impact;
      const impactText = create("div", "exec-impact", (cachedAi ? "✦ Possível impacto (IA): " + cachedAi : "Possível impacto: " + estimateImpact(item)));
      li.append(
        create("span", `sev-pill sev-${sev.level}`, severities[sev.level]?.label || "Médio"),
        create("strong", "", ` ${item.title} `),
        create("span", "exec-sub", `(${item.source} · ${itemDate(item)})`),
        impactText
      );
      ul.append(li);
      if (!cachedAi) {
        fetchAIImpact(item).then(aiData => {
          if (aiData?.impact && body.contains(impactText)) {
            impactText.textContent = "✦ Possível impacto (IA): " + aiData.impact;
          }
        });
      }
    }
    brSec.append(ul);
  }
  sheet.append(brSec);

  // Two-column breakdown: Severity + Categories & Top Countries
  const cols = create("div", "exec-two-col");

  const sevSec = create("section", "exec-section");
  sevSec.append(create("h4", "", "Distribuição por criticidade"));
  const sevBars = create("div", "exec-bars");
  const totalSafe = Math.max(1, list.length);
  for (const [key, meta] of Object.entries(severities)) {
    const qty = sevCounts[key] || 0;
    const pct = Math.round((100 * qty) / totalSafe);
    const row = create("div", "exec-bar-row");
    const track = create("div", "exec-bar-track");
    const fill = create("span");
    fill.style.width = pct + "%";
    fill.style.background = meta.color;
    track.append(fill);
    row.append(create("span", "", meta.label), track, create("strong", "", `${counterFormat.format(qty)} (${pct}%)`));
    sevBars.append(row);
  }
  sevSec.append(sevBars);

  sevSec.append(create("h4", "", "Principais categorias"));
  const catBars = create("div", "exec-bars");
  const maxCat = Math.max(1, topTypes[0]?.[1] || 1);
  for (const [code, qty] of topTypes) {
    const [name, color] = typeInfo(code);
    const row = create("div", "exec-bar-row");
    const track = create("div", "exec-bar-track");
    const fill = create("span");
    fill.style.width = Math.round((100 * qty) / maxCat) + "%";
    fill.style.background = color;
    track.append(fill);
    row.append(create("span", "", name), track, create("strong", "", counterFormat.format(qty)));
    catBars.append(row);
  }
  sevSec.append(catBars);
  cols.append(sevSec);

  const geoSec = create("section", "exec-section");
  geoSec.append(create("h4", "", "Países e territórios mais citados"));
  if (!topCountries.length) {
    geoSec.append(create("p", "", "Sem localizações mapeadas no recorte."));
  } else {
    const geoBars = create("div", "exec-bars");
    const maxGeo = Math.max(1, topCountries[0][1]);
    for (const [code, qty] of topCountries) {
      const row = create("div", "exec-bar-row");
      const track = create("div", "exec-bar-track");
      const fill = create("span");
      fill.style.width = Math.round((100 * qty) / maxGeo) + "%";
      fill.style.background = "#38bdf8";
      track.append(fill);
      row.append(create("span", "", countryName(code)), track, create("strong", "", counterFormat.format(qty)));
      geoBars.append(row);
    }
    geoSec.append(geoBars);
  }
  cols.append(geoSec);
  sheet.append(cols);

  // Top critical incidents table
  const critSec = create("section", "exec-section");
  critSec.append(create("h4", "", "Principais incidentes por criticidade"));
  if (!topCritical.length) {
    critSec.append(create("p", "", "Nenhum registro no recorte."));
  } else {
    const tblWrap = create("div", "trend-table-wrap");
    const tbl = create("table", "trend-table exec-table");
    const thead = create("thead");
    const htr = create("tr");
    for (const h of ["Criticidade", "Data", "Local", "Incidente", "Fonte"]) {
      const th = create("th", "", h);
      th.scope = "col";
      htr.append(th);
    }
    thead.append(htr);
    const tbody = create("tbody");
    for (const item of topCritical) {
      const tr = create("tr");
      const sev = item.severity || classifySeverity(item);
      const tdSev = create("td");
      tdSev.append(create("span", `sev-pill sev-${sev.level}`, severities[sev.level]?.label || "Médio"));
      const tdTitle = create("td", "exec-cell-wrap", item.title);
      tr.append(
        tdSev,
        create("td", "", itemDate(item)),
        create("td", "", activePlaces(item).slice(0, 2).map(countryName).join(", ") || "Global"),
        tdTitle,
        create("td", "", item.source)
      );
      tbody.append(tr);
    }
    tbl.append(thead, tbody);
    tblWrap.append(tbl);
    critSec.append(tblWrap);
  }
  sheet.append(critSec);

  const foot = create("footer", "exec-footer");
  foot.append(
    create("p", "", `Fontes cruzadas no recorte: ${counterFormat.format(crossTotal)} casos · Monitoramento contínuo de 50 fontes públicas (governos, CERTs nacionais, universidades, CISA KEV, RansomLook, HIBP e feeds).`),
    create("p", "", "Crusader: Kingdom of Cyber · By PO Consultant @pedrohmaiaoliv (LinkedIn & GitHub) · Inspirado na ideia de @victorbneves · https://crusader-kingdom-of-ciber.crusader-ciber.workers.dev")
  );
  sheet.append(foot);
  body.append(sheet);

  // Build ready-to-share LinkedIn summary
  const topCountriesText = topCountries.slice(0, 5).map(([c, q]) => `${countryName(c)} (${counterFormat.format(q)})`).join(", ");
  const topCasesText = topCritical.slice(0, 3).map(i => `• [${severities[i.severity?.level]?.label || "Médio"}] ${i.title} (${i.source})`).join("\n");
  lastLinkedinSummary = [
    `🛡️ Radar Cibernético · Crusader: Kingdom of Cyber (${periodText})`,
    ``,
    `📊 Resumo das 50 fontes monitoradas (governos, CERTs nacionais, universidades e bases públicas):`,
    `• ${counterFormat.format(list.length)} registros analisados (${averageFormat.format(list.length / days)}/dia)`,
    `• ${counterFormat.format(sevCounts.critico)} críticos | ${counterFormat.format(sevCounts.alto)} altos | ${counterFormat.format(aiTotal)} com uso confirmado de IA`,
    `• ${counterFormat.format(countryCounts.size)} países/territórios mapeados` + (topCountriesText ? ` · Destaques: ${topCountriesText}` : ""),
    brRecent.length ? `• 🇧🇷 Alerta Brasil: ${counterFormat.format(list.filter(isBrazilIncident).length)} registros no recorte` : "",
    ``,
    `🔎 Principais destaques:`,
    topCasesText,
    ``,
    `Acompanhe o radar ao vivo (atualização automática a cada 15 min):`,
    `https://crusader-kingdom-of-ciber.crusader-ciber.workers.dev`,
    ``,
    `#Cibersegurança #ThreatIntelligence #OSINT #IA #GovernançaDeDados`
  ].filter(Boolean).join("\n");

  byId("report-dialog").showModal();
}

/* ==================== MAP & 3D GLOBE ENGINE ==================== */
const stage = byId("map-stage");
const canvas = byId("map");
const markerLayer = byId("markers");
const tooltip = byId("map-tooltip");
const mapDialog = byId("map-dialog");
const mapDataDialog = byId("map-data-dialog");
const mapPanel = stage.closest(".map-panel");
const mapSlot = document.createComment("map panel");
mapPanel.before(mapSlot);
const routeCanvas = document.createElement("canvas");
routeCanvas.className = "route-canvas";
routeCanvas.setAttribute("aria-hidden", "true");
canvas.after(routeCanvas);

const points = new Map();
const countryStats = new Map();
let maxCountryCount = 1;
let land, borders, countryFeatures = [], projection, mapSize = [0, 0], mapScale = 1, drag;
const initialRotation = [29, -16];
let pan = [0, 0], rotate = [...initialRotation], frame = 0, routeFrame = 0;
let routeRecords, routeGeometry = [];
let tooltipMarker, tooltipTimer;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let spinEnabled = !reducedMotion.matches;
let spinFrame = 0, spinClock = 0, spinSuspendedUntil = 0;
const globeGrid = d3.geoGraticule().step([15, 15])();
const dotTile = document.createElement("canvas");
dotTile.width = dotTile.height = 6;
const dotContext = dotTile.getContext("2d");
dotContext.fillStyle = "rgba(148, 197, 255, 0.14)";
dotContext.fillRect(2, 2, 1.2, 1.2);
let cachedDotPattern = null;

function displayPoint(lonLat) {
  if (state.projection === "globe") {
    const center = [-rotate[0], -rotate[1]];
    if (d3.geoDistance(center, lonLat) > Math.PI / 2 - 0.018) return null;
  }
  return projection(lonLat);
}

function pathShape(context, feature, fill, stroke, width = 1) {
  context.beginPath();
  d3.geoPath(projection, context)(feature);
  if (fill) { context.fillStyle = fill; context.fill(); }
  if (stroke) { context.strokeStyle = stroke; context.lineWidth = width; context.stroke(); }
}

function choroplethFill(code) {
  if (state.showRoutes && state.selectedRoute) {
    if (code === state.selectedRoute.origin) return "rgba(244, 63, 94, 0.72)";
    if (code === state.selectedRoute.target) return "rgba(251, 191, 36, 0.68)";
  }
  const stat = countryStats.get(code);
  if (!stat) return null;
  const ratio = Math.min(1, Math.log1p(stat.total) / Math.log1p(Math.max(4, maxCountryCount)));
  if (code === state.selected) {
    return "rgba(56, 189, 248, 0.58)";
  }
  if (stat.critical > 0) {
    const alpha = (0.22 + ratio * 0.36).toFixed(2);
    return `rgba(244, 63, 94, ${alpha})`;
  }
  if (stat.ai > 0) {
    const alpha = (0.22 + ratio * 0.36).toFixed(2);
    return `rgba(168, 85, 247, ${alpha})`;
  }
  if (stat.confirmed > 0) {
    const alpha = (0.18 + ratio * 0.42).toFixed(2);
    return `rgba(56, 189, 248, ${alpha})`;
  }
  const alpha = (0.14 + ratio * 0.28).toFixed(2);
  return `rgba(245, 158, 11, ${alpha})`;
}

function paintAffectedCountries(context) {
  if (!countryFeatures.length || (!countryStats.size && !state.selectedRoute)) return;
  const pathGen = d3.geoPath(projection, context);
  for (const feature of countryFeatures) {
    const code = numericToIso[String(feature.id)];
    if (!code) continue;
    const fill = choroplethFill(code);
    if (!fill) continue;
    context.beginPath();
    pathGen(feature);
    context.fillStyle = fill;
    context.fill();
    if (state.showRoutes && state.selectedRoute && code === state.selectedRoute.origin) {
      context.strokeStyle = "#fda4af";
      context.lineWidth = 1.8;
      context.stroke();
    } else if (state.showRoutes && state.selectedRoute && code === state.selectedRoute.target) {
      context.strokeStyle = "#fde68a";
      context.lineWidth = 1.8;
      context.stroke();
    } else if (code === state.selected) {
      context.strokeStyle = "#7dd3fc";
      context.lineWidth = 1.4;
      context.stroke();
    }
  }
}

function paintGlobe(context, sphere) {
  const [x, y] = projection.translate();
  const radius = projection.scale();

  // Atmospheric outer glow
  const halo = context.createRadialGradient(x, y, radius * .88, x, y, radius * 1.18);
  halo.addColorStop(0, "rgba(56, 189, 248, 0)");
  halo.addColorStop(.38, "rgba(56, 189, 248, 0.24)");
  halo.addColorStop(.68, "rgba(99, 102, 241, 0.11)");
  halo.addColorStop(1, "rgba(15, 23, 42, 0)");
  context.fillStyle = halo;
  context.fillRect(x - radius * 1.2, y - radius * 1.2, radius * 2.4, radius * 2.4);

  // Deep ocean sphere
  const ocean = context.createRadialGradient(x - radius * .32, y - radius * .44, radius * .05, x, y, radius);
  ocean.addColorStop(0, "#15233b");
  ocean.addColorStop(.55, "#0b1424");
  ocean.addColorStop(1, "#050912");
  pathShape(context, sphere, ocean, null);

  // Graticule
  pathShape(context, globeGrid, null, "rgba(148, 197, 255, 0.11)", .6);

  if (land) {
    const surface = context.createLinearGradient(x - radius * .6, y - radius, x + radius * .65, y + radius);
    surface.addColorStop(0, "#293b56");
    surface.addColorStop(.58, "#1b283d");
    surface.addColorStop(1, "#111a29");
    context.beginPath();
    d3.geoPath(projection, context)(land);
    context.fillStyle = surface;
    context.fill();
    if (!cachedDotPattern) cachedDotPattern = context.createPattern(dotTile, "repeat");
    if (cachedDotPattern) { context.fillStyle = cachedDotPattern; context.fill(); }
    paintAffectedCountries(context);
    context.beginPath();
    d3.geoPath(projection, context)(land);
    context.strokeStyle = "rgba(148, 197, 255, 0.34)";
    context.lineWidth = .75;
    context.stroke();
  }
  if (borders) pathShape(context, borders, null, "rgba(148, 197, 255, 0.18)", .55);
  pathShape(context, sphere, null, "rgba(56, 189, 248, 0.48)", 1.25);
}

function paintMap() {
  frame = 0;
  const { width, height } = stage.getBoundingClientRect();
  if (width < 1 || height < 1 || !window.d3) return;
  const pixelRatio = Math.min(devicePixelRatio || 1, 2);
  const bw = Math.round(width * pixelRatio), bh = Math.round(height * pixelRatio);
  if (canvas.width !== bw || canvas.height !== bh) {
    canvas.width = routeCanvas.width = bw;
    canvas.height = routeCanvas.height = bh;
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const sphere = { type: "Sphere" };
  projection = state.projection === "globe"
    ? d3.geoOrthographic().rotate(rotate).scale(Math.min(width, height) * .455 * mapScale).translate([width / 2, height / 2]).precision(.5)
    : d3.geoNaturalEarth1().fitExtent([[13, 17], [width - 13, height - 17]], sphere).precision(.45);
  if (state.projection === "map") {
    const natural = projection.translate();
    projection.translate([natural[0] + pan[0], natural[1] + pan[1]]).scale(projection.scale() * mapScale);
  }
  mapSize = [width, height];
  if (state.projection === "globe") {
    paintGlobe(ctx, sphere);
  } else {
    const ocean = ctx.createRadialGradient(width * .48, height * .44, 10, width * .48, height * .47, Math.max(width, height) * .65);
    ocean.addColorStop(0, "#101c30");
    ocean.addColorStop(1, "#070d18");
    ctx.fillStyle = "#050912";
    ctx.fillRect(0, 0, width, height);
    pathShape(ctx, sphere, ocean, "rgba(56, 189, 248, 0.28)", 1);
    pathShape(ctx, globeGrid, null, "rgba(148, 197, 255, 0.09)", .5);
    if (land) {
      pathShape(ctx, land, "#1d2b42", null);
      paintAffectedCountries(ctx);
      pathShape(ctx, land, null, "rgba(148, 197, 255, 0.32)", .75);
      if (borders) pathShape(ctx, borders, null, "rgba(148, 197, 255, 0.16)", .55);
    }
  }
  renderRoutes();
  positionMarkers(ctx, width, height);
}

function queuePaint() {
  if (!frame) frame = requestAnimationFrame(paintMap);
}

function focusCountry(code) {
  const coords = countries[code];
  if (!coords) return;
  if (state.projection === "globe") {
    rotate = [-coords[0], -coords[1]];
    spinSuspendedUntil = performance.now() + 7000;
    queuePaint();
  }
}

function tickSpin(time) {
  spinFrame = 0;
  if (mapPanel.hidden || !spinEnabled || state.projection !== "globe" || document.hidden || !land) return;
  if (time - spinClock >= 32) {
    if (spinClock && !drag && tooltip.hidden && time >= spinSuspendedUntil) {
      const advance = Math.min(time - spinClock, 120) * .0055;
      rotate = [(rotate[0] + advance + 180) % 360 - 180, rotate[1]];
      queuePaint();
    }
    spinClock = time;
  }
  spinFrame = requestAnimationFrame(tickSpin);
}

function updateSpin() {
  const control = byId("map-spin");
  const label = spinEnabled ? "Pausar rotação" : "Girar globo";
  control.hidden = state.projection !== "globe";
  control.textContent = spinEnabled ? "Ⅱ" : "▷";
  control.title = label;
  control.setAttribute("aria-label", label);
  control.setAttribute("aria-pressed", String(spinEnabled));
  if (spinFrame) cancelAnimationFrame(spinFrame);
  spinFrame = 0;
  spinClock = 0;
  if (!mapPanel.hidden && !control.hidden && spinEnabled && !document.hidden && land) spinFrame = requestAnimationFrame(tickSpin);
}

function routePoint(origin, target) {
  return d3.geoInterpolate(countries[origin].slice(0, 2), countries[target].slice(0, 2));
}

function centerRoute({ origin, target }, pause) {
  if (state.projection === "globe") {
    const [longitude, latitude] = routePoint(origin, target)(.5);
    rotate = [-longitude, -latitude];
    spinSuspendedUntil = performance.now() + 6000;
    if (pause) spinEnabled = false;
    updateSpin();
  } else {
    pan = [0, 0];
  }
  mapScale = 1;
  hideTooltip();
  queuePaint();
}

function drawRouteArrow(context, interpolate, width, color, scale = 1) {
  for (const step of [.57, .45, .7, .32, .84, .18]) {
    const end = displayPoint(interpolate(step));
    const start = displayPoint(interpolate(step - .018));
    if (!end || !start || Math.abs(end[0] - start[0]) > width / 2) continue;
    context.save();
    context.translate(...end);
    context.rotate(Math.atan2(end[1] - start[1], end[0] - start[0]));
    context.scale(scale, scale);
    context.beginPath();
    context.moveTo(8.5, 0);
    context.lineTo(-6.5, -5.2);
    context.lineTo(-4, 0);
    context.lineTo(-6.5, 5.2);
    context.closePath();
    context.strokeStyle = "#060a14";
    context.lineWidth = 2.4;
    context.stroke();
    context.fillStyle = color;
    context.fill();
    context.restore();
    break;
  }
}

function drawRouteBadge(ctx, point, text, strokeColor, fillBg, w, h) {
  if (!point) return;
  ctx.save();
  ctx.font = '700 11px "Share Tech Mono", Consolas, monospace';
  const padX = 7, boxH = 20;
  const textW = ctx.measureText(text).width;
  const boxW = textW + padX * 2;
  const x = Math.max(8, Math.min(w - boxW - 8, point[0] - boxW / 2));
  const y = Math.max(8, Math.min(h - boxH - 8, point[1] - 32));
  ctx.fillStyle = fillBg;
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(x, y, boxW, boxH, 5) : ctx.rect(x, y, boxW, boxH);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + padX, y + boxH / 2 + .5);
  ctx.restore();
}

function renderRoutes() {
  if (routeFrame) cancelAnimationFrame(routeFrame);
  routeFrame = 0;
  if (mapPanel.hidden) return;
  const ctx = routeCanvas.getContext("2d");
  const [w, h] = mapSize;
  const factor = Math.min(devicePixelRatio || 1, 2);
  ctx.setTransform(factor, 0, 0, factor, 0, 0);
  ctx.clearRect(0, 0, w, h);
  if (!state.showRoutes || !projection || document.hidden) return;
  if (routeRecords !== state.visible) {
    routeRecords = state.visible;
    routeGeometry = routePairs(routeRecords).map(({ key, origin, target, ai }) => {
      const a = countries[origin].slice(0, 2);
      const b = countries[target].slice(0, 2);
      const interpolate = routePoint(origin, target);
      return { key, origin, target, interpolate, a, b, ai, feature: { type: "LineString", coordinates: Array.from({ length: 45 }, (_, k) => interpolate(k / 44)) } };
    });
  }
  if (!routeGeometry.length) return;
  const focusedKey = state.selectedRoute?.key || null;

  function render(t) {
    routeFrame = 0;
    ctx.clearRect(0, 0, w, h);
    const ordered = focusedKey
      ? [...routeGeometry.filter(r => r.key !== focusedKey), ...routeGeometry.filter(r => r.key === focusedKey)]
      : routeGeometry;

    for (const item of ordered) {
      const { key, origin: origCode, target: tgtCode, a, b, feature, interpolate, ai } = item;
      const isFocused = Boolean(focusedKey && key === focusedKey);
      const isDimmed = Boolean(focusedKey && !isFocused);
      ctx.save();
      if (isDimmed) ctx.globalAlpha = 0.2;

      if (isFocused) {
        const highlightColor = ai ? "#e879f9" : "#fbbf24";
        // Outer luminous halo
        pathShape(ctx, feature, null, ai ? "rgba(192, 132, 252, 0.34)" : "rgba(251, 191, 36, 0.32)", 14);
        pathShape(ctx, feature, null, "rgba(5, 9, 18, 0.88)", 7);
        pathShape(ctx, feature, null, highlightColor, 3.6);
        ctx.setLineDash([10, 6]);
        ctx.lineDashOffset = -((t / 35) % 16);
        pathShape(ctx, feature, null, "#ffffff", 1.8);
        ctx.setLineDash([]);

        const originPt = displayPoint(a);
        const targetPt = displayPoint(b);
        const ringPhase = (t / 1300) % 1;

        if (originPt) {
          if (!reducedMotion.matches) {
            ctx.beginPath();
            ctx.arc(...originPt, 8 + ringPhase * 22, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(244, 63, 94, ${(1 - ringPhase) * 0.85})`;
            ctx.lineWidth = 2.2;
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.arc(...originPt, 6.5, 0, Math.PI * 2);
          ctx.fillStyle = "#f43f5e";
          ctx.fill();
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2;
          ctx.stroke();
          drawRouteBadge(ctx, originPt, "ORIGEM · " + countryName(origCode), "#fb7185", "rgba(76, 5, 25, 0.92)", w, h);
        }

        if (targetPt) {
          if (!reducedMotion.matches) {
            ctx.beginPath();
            ctx.arc(...targetPt, 8 + ((ringPhase + 0.45) % 1) * 24, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(251, 191, 36, ${(1 - ((ringPhase + 0.45) % 1)) * 0.9})`;
            ctx.lineWidth = 2.4;
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.arc(...targetPt, 7, 0, Math.PI * 2);
          ctx.fillStyle = "#fbbf24";
          ctx.fill();
          ctx.strokeStyle = "#060a14";
          ctx.lineWidth = 2.2;
          ctx.stroke();
          drawRouteBadge(ctx, targetPt, "ALVO · " + countryName(tgtCode), "#fde68a", "rgba(69, 26, 3, 0.92)", w, h);
        }

        drawRouteArrow(ctx, interpolate, w, "#ffffff", 1.48);

        if (!reducedMotion.matches) {
          for (const offset of [0, 0.5]) {
            const p = displayPoint(interpolate(.06 + .88 * (((t / 1900) + offset) % 1)));
            if (!p) continue;
            ctx.beginPath();
            ctx.arc(...p, 7.5, 0, Math.PI * 2);
            ctx.fillStyle = ai ? "rgba(232, 121, 249, 0.45)" : "rgba(251, 191, 36, 0.48)";
            ctx.fill();
            ctx.beginPath();
            ctx.arc(...p, 4.2, 0, Math.PI * 2);
            ctx.fillStyle = "#ffffff";
            ctx.fill();
          }
        }
      } else {
        const color = ai ? "#c084fc" : "#38bdf8";
        pathShape(ctx, feature, null, "rgba(5, 9, 18, 0.72)", 5.5);
        ctx.setLineDash([7, 4]);
        pathShape(ctx, feature, null, color, 2.2);
        ctx.setLineDash([]);
        const origin = displayPoint(a);
        if (origin) {
          ctx.beginPath();
          ctx.arc(...origin, 4.2, 0, Math.PI * 2);
          ctx.strokeStyle = "#f43f5e";
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }
        drawRouteArrow(ctx, interpolate, w, color, 1);
        const pulse = !isDimmed && !reducedMotion.matches && displayPoint(interpolate(.12 + .83 * ((t / 2500) % 1)));
        if (pulse) {
          ctx.beginPath();
          ctx.arc(...pulse, 3.6, 0, Math.PI * 2);
          ctx.fillStyle = "#ffffff";
          ctx.fill();
        }
      }
      ctx.restore();
    }
    if (!reducedMotion.matches) routeFrame = requestAnimationFrame(render);
  }
  render(performance.now());
}

const unlocatedCases = () => state.visible.filter(item => !activePlaces(item).some(code => countries[code]));

function openMapData(title) {
  byId("map-data-title").textContent = title;
  const body = byId("map-data-body");
  body.replaceChildren();
  if (!mapDataDialog.open) mapDataDialog.showModal();
  return body;
}

function showMapCases(items, code) {
  const body = openMapData(code ? "Casos · " + countryName(code) : "Casos sem ponto no mapa");
  if (!code) body.append(create("p", "", "Casos do período e dos filtros ativos sem localização geográfica identificável nas fontes."));
  if (!items.length) { body.append(create("p", "empty", "Nenhum caso neste recorte.")); return; }
  const list = create("div", "map-case-list");
  const more = create("button", "more", "Mostrar mais casos");
  more.type = "button";
  let next = 0;
  function addPage() {
    const page = items.slice(next, next + 25);
    list.append(...page.map(incidentButton));
    next += page.length;
    more.hidden = next >= items.length;
  }
  more.addEventListener("click", addPage);
  body.append(list, more);
  addPage();
}

function showCountryCases(code, items, marker, label) {
  if (mapDialog.open) { hideTooltip(); showMapCases(items, code); return; }
  state.selected = state.selected === code ? "" : code;
  state.limit = 30;
  for (const { code: other, marker: button } of points.values()) {
    button.classList.toggle("active", other === state.selected);
    button.setAttribute("aria-pressed", String(other === state.selected));
  }
  showTooltip(marker, label, items, true);
  render();
}

function addMapMarker(code, items) {
  const quantity = counterFormat.format(items.length);
  const label = countryName(code) + ", " + quantity + (items.length === 1 ? " registro" : " registros");
  const marker = create("button", "marker");
  marker.type = "button";
  marker.setAttribute("aria-label", label);
  marker.setAttribute("aria-pressed", String(state.selected === code));
  marker.classList.toggle("active", state.selected === code);
  const hasAI = items.some(usesAI);
  const hasCritical = items.some(item => item.severity?.level === "critico");
  const hasConfirmed = items.some(item => !isExtendedGeo(item));
  if (hasAI) marker.dataset.ai = "";
  if (hasCritical) marker.dataset.critical = "";
  if (!hasConfirmed) marker.dataset.extended = "";
  marker.dataset.count = items.length;
  if (items.length >= 100) marker.dataset.countLong = "";
  marker.append(create("span", "", quantity));
  marker.addEventListener("pointermove", event => {
    if (event.pointerType !== "touch" && tooltipMarker !== marker) showTooltip(marker, label, items);
  });
  marker.addEventListener("pointerleave", () => {
    if (tooltipMarker === marker && !marker.matches(":focus-visible")) hideTooltip();
  });
  marker.addEventListener("focus", () => {
    if (marker.matches(":focus-visible")) showTooltip(marker, label, items);
  });
  marker.addEventListener("blur", () => { if (tooltipMarker === marker) hideTooltip(); });
  marker.addEventListener("click", () => showCountryCases(code, items, marker, label));
  markerLayer.append(marker);
  points.set(code, { code, marker });
}

function buildMarkers() {
  hideTooltip();
  markerLayer.replaceChildren();
  points.clear();
  countryStats.clear();
  const caseGroups = new Map();
  for (const item of state.visible) {
    for (const code of activePlaces(item)) {
      if (!countries[code]) continue;
      if (!caseGroups.has(code)) caseGroups.set(code, []);
      caseGroups.get(code).push(item);
    }
  }
  maxCountryCount = 1;
  for (const [code, items] of caseGroups) {
    const confirmed = items.filter(item => !isExtendedGeo(item)).length;
    const ai = items.filter(usesAI).length;
    const critical = items.filter(item => item.severity?.level === "critico").length;
    countryStats.set(code, { total: items.length, confirmed, extended: items.length - confirmed, ai, critical });
    if (items.length > maxCountryCount) maxCountryCount = items.length;
    addMapMarker(code, items);
  }
  const unlocated = unlocatedCases().length;
  const located = state.visible.length - unlocated;
  const selectedCount = state.selected ? (countryStats.get(state.selected)?.total || 0) : 0;
  byId("map-layer-counts").textContent = state.selected
    ? `Contexto global (${counterFormat.format(located)} no mapa) · Filtrado: ${countryName(state.selected)} (${counterFormat.format(selectedCount)})`
    : `${counterFormat.format(located)} no mapa · ${counterFormat.format(caseGroups.size)} países e territórios`;
  byId("map-list-unlocated").textContent = "Sem ponto no mapa (" + counterFormat.format(unlocated) + ")";
  updateRouteCount();
  queuePaint();
}

function renderRouteSpotlight(pair) {
  const panel = byId("route-spotlight");
  if (!panel) return;
  if (!pair || !state.showRoutes) {
    panel.hidden = true;
    panel.replaceChildren();
    return;
  }
  panel.hidden = false;
  panel.replaceChildren();
  const routeTitle = `${countryName(pair.origin)} → ${countryName(pair.target)}`;
  const head = create("div", "route-spotlight-head");
  const titleWrap = create("div");
  titleWrap.append(
    create("span", "route-spotlight-kicker", "ATAQUE DIRECIONADO EM DESTAQUE"),
    create("h3", "", `${routeTitle} (${counterFormat.format(pair.items.length)} ${pair.items.length === 1 ? "caso" : "casos"})`)
  );
  const clearBtn = create("button", "button button-sm", "× Limpar destaque");
  clearBtn.type = "button";
  clearBtn.addEventListener("click", () => {
    state.selectedRoute = null;
    updateRouteCount();
    queuePaint();
  });
  head.append(titleWrap, clearBtn);
  panel.append(head);

  const list = create("div", "route-spotlight-cases");
  for (const item of pair.items.slice(0, 4)) {
    const card = create("article", "route-spotlight-card");
    const sev = item.severity || classifySeverity(item);
    const [typeName] = typeInfo(item.type);
    const meta = create("div", "route-spotlight-meta");
    meta.append(
      create("span", `sev-pill sev-${sev.level}`, severities[sev.level]?.label || "Médio"),
      create("span", "type-pill", typeName),
      create("span", "", `${item.source} · ${itemDate(item, true)}`)
    );
    card.append(meta, create("h4", "", item.title));
    card.append(create("p", "route-how", `Como foi o ataque: ${item.description}`));
    if (item.attribution) {
      card.append(create("p", "route-attr", `Atribuição registrada: ${item.attribution}`));
    }
    if (item.evidence) {
      card.append(create("p", "route-ai-ev", `Evidência de IA: ${item.evidence}`));
    }
    const aiBox = create("p", "route-ai-explain", `Possível impacto: ${estimateImpact(item)}`);
    card.append(aiBox);
    fetchAIImpact(item, { origin: pair.origin, target: pair.target }).then(aiData => {
      if (aiData?.impact && panel.contains(aiBox)) {
        aiBox.textContent = "✦ Análise do ataque direcionado (IA Cloudflare): " + aiData.impact;
        aiBox.classList.add("route-ai-ready");
      }
    });
    const openBtn = create("button", "button button-sm button-report", "Ver ficha completa e fontes →");
    openBtn.type = "button";
    openBtn.addEventListener("click", () => incidentDetail(item));
    card.append(openBtn);
    list.append(card);
  }
  panel.append(list);
}

function selectRoute(pair) {
  if (state.selectedRoute?.key === pair.key) {
    state.selectedRoute = null;
    updateRouteCount();
    queuePaint();
    return;
  }
  state.selectedRoute = pair;
  centerRoute(pair, true);
  updateRouteCount();
  queuePaint();
}

function updateRouteCount() {
  const bar = byId("route-bar");
  const note = byId("route-count");
  const select = byId("route-select");
  if (bar) bar.hidden = !state.showRoutes;
  const routes = state.showRoutes ? routePairs(state.visible) : [];
  routes.sort((a, b) => {
    const aBr = Number(a.target === "BR" || a.origin === "BR");
    const bBr = Number(b.target === "BR" || b.origin === "BR");
    if (aBr !== bBr) return bBr - aBr;
    return b.count - a.count || countryName(a.origin).localeCompare(countryName(b.origin), "pt-BR");
  });
  if (state.selectedRoute) {
    const stillValid = routes.find(r => r.key === state.selectedRoute.key);
    state.selectedRoute = stillValid || null;
  }
  note.textContent = routes.length
    ? counterFormat.format(routes.length) + (routes.length === 1 ? " rota atribuída nas fontes primárias:" : " rotas atribuídas nas fontes primárias:")
    : "Nenhuma atribuição entre países neste recorte.";
  if (select) {
    select.hidden = !routes.length;
    select.replaceChildren();
    select.add(new Option("Selecionar rota direcionada…", ""));
    for (const pair of routes) {
      const prefix = pair.target === "BR" || pair.origin === "BR" ? "🇧🇷 " : "";
      const label = `${prefix}${countryName(pair.origin)} → ${countryName(pair.target)}` + (pair.count > 1 ? ` (${pair.count})` : "");
      select.add(new Option(label, pair.key));
    }
    select.value = state.selectedRoute?.key || "";
  }
  renderRouteSpotlight(state.selectedRoute);
  return routes;
}

function positionMarkers(ctx, w, h) {
  const displayed = [];
  for (const { code, marker } of points.values()) {
    const p = displayPoint(countries[code].slice(0, 2));
    marker.hidden = !p || p[0] < 5 || p[1] < 5 || p[0] > w - 5 || p[1] > h - 5;
    if (!marker.hidden) displayed.push({ marker, base: p, x: p[0], y: p[1] });
  }
  for (let round = 0; round < 7; round++) {
    for (let i = 0; i < displayed.length; i++) {
      for (let j = i + 1; j < displayed.length; j++) {
        const a = displayed[i], b = displayed[j];
        const dx = b.x - a.x || .1, dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const gap = a.marker.hasAttribute("data-count-long") || b.marker.hasAttribute("data-count-long") ? 31 : 25;
        if (dist >= gap) continue;
        const push = (gap - dist) * .22;
        a.x -= dx / dist * push; a.y -= dy / dist * push;
        b.x += dx / dist * push; b.y += dy / dist * push;
      }
    }
  }
  for (const { marker, base, x, y } of displayed) {
    marker.style.left = Math.max(10, Math.min(w - 10, x)) + "px";
    marker.style.top = Math.max(10, Math.min(h - 10, y)) + "px";
    if (Math.hypot(x - base[0], y - base[1]) > 4) {
      ctx.beginPath();
      ctx.moveTo(...base);
      ctx.lineTo(x, y);
      ctx.strokeStyle = "rgba(125, 211, 252, 0.42)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
}

function showTooltip(marker, label, items, dismiss = false) {
  clearTimeout(tooltipTimer);
  tooltipMarker = marker;
  tooltip.replaceChildren(create("strong", "", label));
  const confirmed = items.filter(item => !isExtendedGeo(item)).length;
  const extended = items.length - confirmed;
  const withAI = items.filter(usesAI).length;
  const critical = items.filter(item => item.severity?.level === "critico").length;
  const breakdown = [];
  if (confirmed) breakdown.push(counterFormat.format(confirmed) + " local afetado");
  if (extended) breakdown.push(counterFormat.format(extended) + " jurisdição/domínio/alerta");
  if (breakdown.length) tooltip.append(create("small", "", breakdown.join(" · ")));
  if (critical) tooltip.append(create("small", "tooltip-critical", counterFormat.format(critical) + (critical === 1 ? " crítico" : " críticos")));
  if (withAI) tooltip.append(create("small", "tooltip-ai", counterFormat.format(withAI) + " com IA confirmada"));
  const topSources = [...new Set(items.map(i => collections[i.collection] || i.source))].slice(0, 3);
  if (topSources.length) tooltip.append(create("small", "tooltip-sources", topSources.join(", ")));
  tooltip.hidden = false;
  const markerBox = marker.getBoundingClientRect(), stageBox = stage.getBoundingClientRect();
  tooltip.style.left = Math.max(8, Math.min(stageBox.width - tooltip.offsetWidth - 8, markerBox.left - stageBox.left + 24)) + "px";
  const y = markerBox.top - stageBox.top;
  tooltip.style.top = Math.max(8, y + tooltip.offsetHeight + 10 > stageBox.height ? y - tooltip.offsetHeight - 7 : y + 10) + "px";
  if (dismiss) tooltipTimer = setTimeout(hideTooltip, 2800);
}

function hideTooltip() { clearTimeout(tooltipTimer); tooltipMarker = null; tooltip.hidden = true; }

function changeProjection(value) {
  state.projection = value;
  stage.dataset.projection = value;
  byId("view-world").setAttribute("aria-pressed", String(value === "map"));
  byId("view-globe").setAttribute("aria-pressed", String(value === "globe"));
  resetMap();
  updateSpin();
}

function resetMap() { mapScale = 1; pan = [0, 0]; rotate = [...initialRotation]; spinSuspendedUntil = performance.now() + 700; hideTooltip(); queuePaint(); }
function zoom(amount) { mapScale = Math.max(.85, Math.min(4.5, mapScale * amount)); spinSuspendedUntil = performance.now() + 3500; hideTooltip(); queuePaint(); }

function setMapExpanded(expanded) {
  const button = byId("map-expand");
  const label = expanded ? "Voltar ao painel" : "Ampliar visualização";
  button.title = label;
  button.setAttribute("aria-label", label);
  button.setAttribute("aria-expanded", String(expanded));
  button.textContent = expanded ? "×" : "⛶";
  hideTooltip();
  if (expanded) {
    mapDialog.append(mapPanel);
    mapDialog.showModal();
  } else mapSlot.after(mapPanel);
  button.focus({ preventScroll: true });
  queuePaint();
}

/* ==================== DIALOGS: SOURCES & NEWS ==================== */
function sourceDialog() {
  const body = byId("source-body");
  body.replaceChildren();
  body.append(create("p", "", "O Crusader: Kingdom of Cyber cruza bases públicas oficiais, catálogos universitários e de pesquisa, alertas de vulnerabilidades exploradas, monitoramento de ransomware e 43 feeds de CERTs nacionais, universidades e imprensa especializada."));
  body.append(create("p", "", "No mapa, pontos em ciano indicam países afetados confirmados nas fontes; pontos com anel âmbar representam notificações por jurisdição (Breach Census, Washington), domínio (HIBP), sede, reivindicações (RansomLook) ou alertas oficiais (CISA KEV). Você pode alternar para o modo estrito a qualquer momento nos controles do mapa."));
  body.append(create("p", "", "A série da Universidade de Maryland cobre divulgações até outubro de 2026. Os registros de Breach Census e RansomLook acumulam histórico nas coletas locais."));

  const structured = sourceCatalog.filter(s => s.service !== "news");
  const newsFeeds = sourceCatalog.filter(s => s.service === "news");

  if (structured.length) {
    body.append(create("h4", "", `Bases estruturadas (${structured.length})`));
    const ul = create("ul");
    for (const s of structured) {
      const li = create("li");
      li.append(publicLink(s.name, s.url), document.createTextNode(` · ${s.format} · ${s.use}`));
      ul.append(li);
    }
    body.append(ul);
  }

  body.append(create("h4", "", `Feeds de notícias e CERTs (${newsFeeds.length || state.feedStatuses.length})`));
  const feedsUl = create("ul");
  const listToRender = newsFeeds.length ? newsFeeds : state.feedStatuses.map(f => ({ name: f.name, url: "#" }));
  for (const feed of listToRender) {
    const li = create("li");
    if (feed.url && feed.url !== "#") li.append(publicLink(feed.name, feed.url));
    else li.append(create("span", "", feed.name));
    const current = state.feedStatuses.find(item => item.name === feed.name);
    if (current) {
      li.append(document.createTextNode(current.available ? ` · ativo (${current.count})` : " · indisponível"));
    }
    feedsUl.append(li);
  }
  body.append(feedsUl);

  body.append(create("h4", "", "Observatórios e referências"));
  const references = create("ul");
  for (const [name, url] of referenceSources) {
    const li = create("li");
    li.append(publicLink(name, url));
    references.append(li);
  }
  body.append(references);

  body.append(create("p", "", "Cartografia Natural Earth via World Atlas. Códigos e coordenadas via mledoze/countries."));
  const osintLink = create("a", "source-link", "Consultar documentos OSINT →");
  osintLink.href = "/osint";
  const projectLink = create("a", "source-link", "Ver status detalhado das 50 fontes →");
  projectLink.href = "/projeto";
  body.append(osintLink, projectLink);
  byId("source-dialog").showModal();
}

function renderNews() {
  const box = byId("news-body");
  box.replaceChildren();
  box.append(create("p", "", "Manchetes e boletins de 43 fontes (CERTs nacionais, universidades, laboratórios e imprensa especializada). Ative “Incluir feeds no radar” para projetá-las também no mapa."));

  const controls = create("div", "news-modal-controls");
  const searchInput = create("input", "news-modal-search");
  searchInput.type = "search";
  searchInput.placeholder = "Filtrar manchetes ou temas…";
  searchInput.value = state.newsQuery;
  searchInput.setAttribute("aria-label", "Filtrar manchetes");

  const sourceSelect = create("select", "news-modal-select");
  sourceSelect.setAttribute("aria-label", "Filtrar por fonte de notícia");
  sourceSelect.add(new Option("Todas as fontes (" + new Set(state.news.map(n => n.source)).size + ")", ""));
  for (const name of [...new Set(state.news.map(n => n.source))].sort((a, b) => a.localeCompare(b, "pt-BR"))) {
    sourceSelect.add(new Option(name, name));
  }
  sourceSelect.value = state.newsSource;
  controls.append(searchInput, sourceSelect);

  const countNote = create("p", "news-modal-count");
  const list = create("ul", "news-modal-list");

  function updateNewsList() {
    const range = getDateRange(new Date());
    const q = normalize(state.newsQuery.trim());
    const entries = state.news.filter(item => {
      if (!inPeriod({ precise: true, measured: new Date(item.when) }, range)) return false;
      if (state.newsSource && item.source !== state.newsSource) return false;
      if (q && !normalize(item.title + " " + item.source).includes(q)) return false;
      return true;
    });
    countNote.textContent = `${counterFormat.format(entries.length)} itens no período selecionado`;
    list.replaceChildren();
    if (!entries.length) {
      list.append(create("li", "empty", state.feedStatuses.some(feed => feed.available) ? "Nenhuma manchete corresponde ao filtro." : "Feeds indisponíveis no momento."));
      return;
    }
    for (const item of entries.slice(0, 120)) {
      const li = create("li");
      const metaParts = [item.source, itemDate({ precise: true, measured: new Date(item.when) }, true)];
      if (item.country) metaParts.push(countryName(item.country));
      li.append(publicLink(item.title, item.url), create("div", "news-meta", metaParts.join(" · ")));
      list.append(li);
    }
  }

  searchInput.addEventListener("input", () => { state.newsQuery = searchInput.value; updateNewsList(); });
  sourceSelect.addEventListener("change", () => { state.newsSource = sourceSelect.value; updateNewsList(); });
  box.append(controls, countNote, list);
  updateNewsList();
}

/* ==================== DATA LOADING & SOURCE STRIP ==================== */
let newsRetry = 0;

async function syncNews() {
  try {
    const [newsRes, catalogRes] = await Promise.allSettled([
      fetch("./api/news", { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error("news"); return r.json(); }),
      fetch("./api/sources", { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error("sources"); return r.json(); })
    ]);
    if (catalogRes.status === "fulfilled" && Array.isArray(catalogRes.value)) {
      sourceCatalog = catalogRes.value;
    }
    if (newsRes.status !== "fulfilled") throw new Error("Feeds indisponíveis");
    const { news, statuses, local, checkedAt } = newsRes.value;
    state.news = news || [];
    state.feedStatuses = statuses || [];
    newsAsRecords = state.news.map(newsItemToRecord);
    const activeFeeds = state.feedStatuses.filter(feed => feed.available).length;
    const lastRead = checkedAt ? dateFormat.format(new Date(checkedAt)) : "";
    newsRetry = 0;
    const hasNews = state.news.length > 0;
    byId("sync-label").textContent = local
      ? `Coleta local · ${lastRead} · ${activeFeeds}/${state.feedStatuses.length} feeds`
      : activeFeeds ? `${activeFeeds}/${state.feedStatuses.length} feeds ativos`
      : hasNews ? `Notícias · ${lastRead}` : "Feeds indisponíveis";
    byId("sync-label").parentElement.dataset.live = String(activeFeeds > 0 || hasNews);
    if (state.includeNews) scheduleRebuild();
    else render();
    if (byId("news-dialog").open) renderNews();
  } catch {
    byId("sync-label").textContent = state.news.length ? "Notícias da última leitura" : "Base editorial";
    // Uma falha passageira não deve deixar o site parado até o próximo ciclo de 5 minutos.
    if (newsRetry < 3) {
      newsRetry += 1;
      setTimeout(syncNews, 15000 * newsRetry);
    }
    byId("sync-label").parentElement.dataset.live = "false";
  }
}

function renderSourceStrip(range) {
  const strip = byId("source-strip");
  if (!strip) return;
  const q = normalize(state.query.trim());
  const counts = new Map(Object.keys(collections).map(key => [key, 0]));
  let poolTotal = 0;
  for (const item of incidentData) {
    if (!matchesFilters(item, range, q, true)) continue;
    poolTotal++;
    for (const base of item.bases || [item.collection]) {
      if (counts.has(base)) counts.set(base, counts.get(base) + 1);
    }
  }
  const newsInPeriod = state.news.filter(n => inPeriod({ precise: true, measured: new Date(n.when) }, range)).length;
  counts.set("news", newsInPeriod);

  strip.replaceChildren();
  const allBtn = create("button", "source-chip" + (!state.collection ? " active" : ""));
  allBtn.type = "button";
  allBtn.append(create("span", "chip-name", "Todas as bases"), create("strong", "chip-count", counterFormat.format(poolTotal)));
  allBtn.addEventListener("click", () => {
    state.collection = "";
    byId("collection").value = "";
    state.limit = 30;
    render();
  });
  strip.append(allBtn);

  for (const [key, label] of Object.entries(collections)) {
    const qty = counts.get(key) || 0;
    const isNewsChip = key === "news";
    const active = state.collection === key || (isNewsChip && state.includeNews && state.collection === "news");
    const chip = create("button", "source-chip" + (active ? " active" : "") + (qty === 0 ? " muted" : ""));
    chip.type = "button";
    chip.dataset.collection = key;
    chip.append(create("span", "chip-name", label), create("strong", "chip-count", counterFormat.format(qty)));
    chip.addEventListener("click", () => {
      if (isNewsChip) {
        if (!state.includeNews) {
          state.includeNews = true;
          const toggle = byId("include-news");
          if (toggle) toggle.checked = true;
          rebuildIncidents();
        }
        state.collection = state.collection === "news" ? "" : "news";
      } else {
        state.collection = state.collection === key ? "" : key;
      }
      byId("collection").value = state.collection;
      state.limit = 30;
      render();
    });
    strip.append(chip);
  }
}

function renderCoverage(items = state.visible) {
  const counts = new Map(Object.keys(collections).map(name => [name, [0, 0]]));
  for (const item of items) {
    if (counts.has(item.collection)) counts.get(item.collection)[0]++;
    for (const name of item.bases || [item.collection]) {
      if (counts.has(name)) counts.get(name)[1]++;
    }
  }
  const activeBases = [...counts.values()].filter(([, linked]) => linked > 0).length;
  const fromDocuments = items.filter(item => item.osint).length;
  const overlap = items.filter(item => item.bases?.size > 1).length;
  byId("coverage-status").textContent = historicalThrough ? [
    `${activeBases} bases ativas no recorte`,
    counterFormat.format(overlap) + " vinculados entre bases",
    counterFormat.format(fromDocuments) + " com OSINT"
  ].join(" · ") : "Carregando bases de incidentes…";

  const audit = byId("source-contributions");
  const auditDetails = audit?.closest("details");
  if (!auditDetails || auditDetails.open) {
    audit.replaceChildren();
    for (const [name, [primary, linked]] of counts) {
      const row = create("tr");
      const label = create("th", "", collections[name]);
      label.scope = "row";
      row.append(label, create("td", "", counterFormat.format(primary)), create("td", "", counterFormat.format(linked)));
      audit.append(row);
    }
  }
  const aiCases = items.filter(usesAI);
  const links = new Set(aiCases.map(item => item.origin).filter(Boolean));
  const aiNote = byId("ai-origins");
  aiNote.hidden = !state.ai || !aiCases.length;
  aiNote.textContent = links.size
    ? "Vínculos geográficos citados neste filtro: " + [...links].map(countryName).sort().join(", ") + ". Para os demais casos, consulte a evidência na ficha."
    : "Nenhum vínculo geográfico de autoria foi identificado neste filtro.";
}

async function getJson(path) {
  const response = await fetch(path, { cache: "no-cache" });
  if (!response.ok) throw new Error("Fonte indisponível");
  return response.json();
}

async function loadDatasets() {
  const [history, snapshot] = await Promise.allSettled([getJson("./historico.json"), getJson("./recentes.json")]);
  if (history.status === "fulfilled") {
    for (const [code, position] of Object.entries(history.value.places || {})) {
      if (!countries[code]) countries[code] = position;
    }
    historicalThrough = history.value.through;
    university = parseRecords(history.value.entries);
  }
  if (snapshot.status === "fulfilled") {
    censusSnapshot = parseRecords(snapshot.value.entries);
  }
  rebuildIncidents();
  render();
  syncConfirmed();
}

async function syncConfirmed() {
  let anyChanged = false;
  await Promise.allSettled(livePaths.map(async path => {
    try {
      const value = await getJson(path);
      const entries = value?.entries;
      if (!Array.isArray(entries) || !entries.length) return;
      const signature = `${entries.length}:${entries[0]?.[0] || ""}:${entries.at(-1)?.[0] || ""}:${value?.checkedAt || ""}`;
      if (liveSnapshots.get(path)?.signature === signature) return;
      liveSnapshots.set(path, { signature, records: parseRecords(entries) });
      anyChanged = true;
      scheduleRebuild();
    } catch {}
  }));
  if (!anyChanged) {
    renderCoverage(state.selected ? state.visible.filter(item => activePlaces(item).includes(state.selected)) : state.visible);
  }
}

function periodDays(range) {
  if (range.short) return (+range.to - +range.from) / dayMs;
  return (Date.parse(range.lastDay) - Date.parse(range.firstDay)) / dayMs + 1;
}

let lastLocationsArgs = null;
function renderLocations(items, days, force = false) {
  lastLocationsArgs = [items, days];
  const rows = byId("location-rows");
  const details = rows?.closest("details");
  const locations = new Map();
  for (const item of items) {
    const places = activePlaces(item);
    const targets = places.length ? new Set(places) : [""];
    for (const code of targets) {
      const counts = locations.get(code) || [0, 0, 0];
      counts[0]++;
      if (!isExtendedGeo(item)) counts[1]++;
      if (usesAI(item)) counts[2]++;
      locations.set(code, counts);
    }
  }
  byId("location-count").textContent = "· " + counterFormat.format(locations.size - Number(locations.has(""))) + " países e territórios";
  if (details && !details.open && !force) return;
  rows.replaceChildren();
  const ordered = [...locations].sort((a, b) => b[1][0] - a[1][0] || countryName(a[0]).localeCompare(countryName(b[0]), "pt-BR"));
  for (const [code, [count, confirmed, withAI]] of ordered) {
    const row = create("tr");
    const nameCell = create("th");
    nameCell.scope = "row";
    if (code && countries[code]) {
      const btn = create("button", "location-jump", countryName(code));
      btn.type = "button";
      btn.addEventListener("click", () => {
        state.selected = code;
        state.limit = 30;
        focusCountry(code);
        render();
        stage.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "center" });
      });
      nameCell.append(btn);
    } else {
      nameCell.textContent = code ? countryName(code) : "Local não determinado";
    }
    row.append(
      nameCell,
      create("td", "", counterFormat.format(count)),
      create("td", "", counterFormat.format(confirmed)),
      create("td", "", averageFormat.format(count / days)),
      create("td", "", counterFormat.format(withAI))
    );
    rows.append(row);
  }
  if (!ordered.length) {
    const row = create("tr"), cell = create("td", "", "Nenhum registro neste recorte.");
    cell.colSpan = 5;
    row.append(cell);
    rows.append(row);
  }
}

const brazilSeenKey = "crusader_seen_br_alerts_v1";
let brazilInitialized = false;

function updateNotifyButton() {
  const btn = byId("brazil-notify-btn");
  if (!btn) return;
  if (!("Notification" in window)) {
    btn.hidden = true;
    return;
  }
  if (Notification.permission === "granted") {
    btn.textContent = "🔔 Alertas Brasil ativos";
    btn.classList.add("notify-active");
  } else if (Notification.permission === "denied") {
    btn.textContent = "🔕 Notificações bloqueadas no navegador";
  } else {
    btn.textContent = "🔔 Ativar alertas no navegador";
  }
}

function renderBrazilAlert() {
  const banner = byId("brazil-alert");
  if (!banner) return;
  const now = Date.now();
  const recentWindow = 30 * dayMs;
  const urgentWindow = 72 * 60 * 60 * 1000;
  // Mais recentes primeiro. Antes, os confirmados vinham sempre na frente e ocupavam as duas
  // vagas por até 30 dias, escondendo reivindicações e notícias novas.
  const brItems = incidentData
    .filter(item => item.measured && (now - +item.measured) <= recentWindow && (now - +item.measured) >= -dayMs && isBrazilIncident(item))
    .sort((a, b) => b.measured - a.measured);

  updateNotifyButton();
  if (!brItems.length) {
    banner.hidden = true;
    return;
  }
  banner.hidden = false;
  const urgent = brItems.filter(item => (now - +item.measured) <= urgentWindow);
  const byStatus = code => brItems.filter(item => verificationStatus(item).code === code).length;
  const confirmedCount = byStatus("confirmado");
  const claimedCount = byStatus("reivindicado");
  const triageCount = byStatus("triagem");
  banner.dataset.urgent = String(urgent.length > 0);
  byId("brazil-alert-title").textContent = urgent.length
    ? `ALERTA BRASIL · ${counterFormat.format(urgent.length)} ${urgent.length === 1 ? "caso" : "casos"} nas últimas 72h`
    : `MONITORAMENTO BRASIL · ${counterFormat.format(brItems.length)} nos últimos 30 dias`;
  const parts = [
    confirmedCount && `${counterFormat.format(confirmedCount)} ${confirmedCount === 1 ? "confirmado" : "confirmados"}`,
    claimedCount && `${counterFormat.format(claimedCount)} ${claimedCount === 1 ? "reivindicação" : "reivindicações"}`,
    triageCount && `${counterFormat.format(triageCount)} em triagem`
  ].filter(Boolean);
  byId("brazil-alert-summary").textContent = `30 dias: ${parts.join(" · ")} · clique no caso para ver evidências e impacto`;

  const shown = pickBrazilHighlights(brItems);

  const latestBox = byId("brazil-alert-latest");
  latestBox.replaceChildren();
  for (const item of shown) {
    const sev = item.severity || classifySeverity(item);
    const ver = verificationStatus(item);
    const btn = create("button", "brazil-alert-item brazil-alert-compact");
    btn.type = "button";
    const headRow = create("span", "event-badges");
    headRow.append(
      create("span", `ver-pill ver-${ver.code}`, ver.label),
      create("span", `sev-pill sev-${sev.level}`, severities[sev.level]?.label || "Médio")
    );
    btn.append(
      headRow,
      create("span", "brazil-alert-item-title", item.title),
      create("small", "", `${item.source} · ${itemDate(item)}`)
    );
    btn.addEventListener("click", () => incidentDetail(item));
    latestBox.append(btn);
  }

  // Browser notification when a brand-new confirmed Brazil incident arrives after initial load
  try {
    const stored = new Set(JSON.parse(localStorage.getItem(brazilSeenKey) || "[]"));
    const fresh = brItems.filter(item => !stored.has(item.id));
    if (brazilInitialized && fresh.length && "Notification" in window && Notification.permission === "granted") {
      const top = fresh[0];
      const verLabel = verificationStatus(top).label;
      new Notification(`Crusader · ALERTA BRASIL (${verLabel})`, {
        body: `${top.title} (${top.source})`,
        tag: "crusader-br-" + top.id
      });
    }
    for (const item of brItems) stored.add(item.id);
    localStorage.setItem(brazilSeenKey, JSON.stringify([...stored].slice(-200)));
    if (incidentData.length > editorial.length) brazilInitialized = true;
  } catch {}
}

function renderCountrySelect(items) {
  const select = byId("country-select");
  if (!select) return;
  const counts = new Map();
  for (const item of items) {
    for (const code of new Set(activePlaces(item))) {
      if (!code) continue;
      counts.set(code, (counts.get(code) || 0) + 1);
    }
  }
  select.replaceChildren();
  select.add(new Option(`Todos os países (${counterFormat.format(counts.size)})`, ""));
  const ordered = [...counts.entries()].sort((a, b) => {
    if (a[0] === "BR") return -1;
    if (b[0] === "BR") return 1;
    return b[1] - a[1] || countryName(a[0]).localeCompare(countryName(b[0]), "pt-BR");
  });
  for (const [code, qty] of ordered) {
    const prefix = code === "BR" ? "🇧🇷 " : "";
    select.add(new Option(`${prefix}${countryName(code)} (${counterFormat.format(qty)})`, code));
  }
  select.value = state.selected && counts.has(state.selected) ? state.selected : "";
}

function renderActiveFilters() {
  const bar = byId("active-filters");
  if (!bar) return;
  const pills = [];
  if (state.selected) pills.push([`País: ${countryName(state.selected)}`, () => { state.selected = ""; const cs = byId("country-select"); if (cs) cs.value = ""; }]);
  if (state.category) pills.push([`Tipo: ${typeInfo(state.category)[0]}`, () => { state.category = ""; byId("category").value = ""; }]);
  if (state.severity) pills.push([`Criticidade: ${severities[state.severity]?.label || state.severity}`, () => { state.severity = ""; byId("severity").value = ""; }]);
  if (state.collection) pills.push([`Base: ${collections[state.collection] || state.collection}`, () => { state.collection = ""; byId("collection").value = ""; }]);
  if (state.focus) {
    const focusLabels = { ai: "Somente com IA", cross: "Fontes cruzadas", routes: "Com rota atribuída", osint: "Com OSINT" };
    pills.push([`Recorte: ${focusLabels[state.focus] || state.focus}`, () => { state.focus = ""; state.ai = false; state.crossChecked = false; const ff = byId("focus-filter"); if (ff) ff.value = ""; }]);
  }
  if (state.query.trim()) pills.push([`Busca: “${state.query.trim()}”`, () => { state.query = ""; byId("search").value = ""; }]);
  if (state.customRange) pills.push([`Datas: ${state.customRange.firstDay} → ${state.customRange.lastDay}`, () => { state.customRange = null; state.period = "1m"; byId("date-filter").reset(); for (const b of document.querySelectorAll("[data-window]")) b.setAttribute("aria-pressed", String(b.dataset.window === "1m")); }]);

  bar.hidden = !pills.length;
  bar.replaceChildren();
  if (!pills.length) return;
  for (const [label, clear] of pills) {
    const chip = create("button", "active-filter-pill");
    chip.type = "button";
    chip.append(create("span", "", label), create("span", "pill-x", "×"));
    chip.addEventListener("click", () => { clear(); state.limit = 30; render(); });
    bar.append(chip);
  }
  const reset = create("button", "active-filter-clear", "Limpar filtros");
  reset.type = "button";
  reset.addEventListener("click", () => {
    state.selected = "";
    state.category = "";
    state.severity = "";
    state.collection = "";
    state.focus = "";
    state.ai = false;
    state.crossChecked = false;
    state.query = "";
    byId("search").value = "";
    byId("category").value = "";
    byId("severity").value = "";
    byId("collection").value = "";
    const cs = byId("country-select");
    if (cs) cs.value = "";
    const ff = byId("focus-filter");
    if (ff) ff.value = "";
    if (state.customRange) {
      state.customRange = null;
      state.period = "1m";
      byId("date-filter").reset();
      for (const b of document.querySelectorAll("[data-window]")) b.setAttribute("aria-pressed", String(b.dataset.window === "1m"));
    }
    state.limit = 30;
    render();
  });
  bar.append(reset);
}

function render() {
  if (needsArchive() && archiveStatus === "idle") ensureArchiveLoaded();
  const now = new Date(), range = getDateRange(now);
  state.visible = findVisible(range);
  const days = periodDays(range);
  if (state.selected && !state.visible.some(item => activePlaces(item).includes(state.selected))) state.selected = "";
  const scoped = state.selected ? state.visible.filter(item => activePlaces(item).includes(state.selected)) : state.visible;
  byId("stat-count").textContent = counterFormat.format(scoped.length);
  const critEl = byId("stat-critical");
  if (critEl) critEl.textContent = counterFormat.format(scoped.filter(item => item.severity?.level === "critico").length);
  const avgEl = byId("stat-average");
  if (days > 365) {
    avgEl.textContent = "—";
    avgEl.title = "Média diária omitida em recortes acima de 1 ano porque a cobertura de fontes cresce ao longo das décadas.";
  } else {
    avgEl.textContent = averageFormat.format(scoped.length / days);
    avgEl.removeAttribute("title");
  }
  byId("stat-countries").textContent = state.selected ? "1" : counterFormat.format(new Set(scoped.flatMap(activePlaces)).size);
  byId("stat-ai").textContent = counterFormat.format(scoped.filter(usesAI).length);
  const formatDay = day => fullFormat.format(new Date(day + "T12:00:00-03:00"));
  const dates = range.firstDay === range.lastDay ? formatDay(range.firstDay) : formatDay(range.firstDay) + " a " + formatDay(range.lastDay);
  const countrySuffix = state.selected ? ` · ${countryName(state.selected)}` : "";
  byId("date-range").textContent = (range.all
    ? `Era da Internet (TCP/IP) · ${dates}`
    : "Divulgações de " + dates) + countrySuffix;
  byId("start-date").min = byId("end-date").min = INTERNET_LAUNCH;
  byId("start-date").max = byId("end-date").max = dayKey(now);
  renderCountrySelect(state.visible);
  renderActiveFilters();
  renderSourceStrip(range);
  renderCoverage(scoped);
  renderLocations(state.visible, days);
  renderTimeline();
  if (!mapPanel.hidden) buildMarkers();
  syncUrlState();
}

function selectPeriod(period, customRange = null) {
  state.period = period;
  state.customRange = customRange;
  for (const button of document.querySelectorAll("[data-window]")) {
    button.setAttribute("aria-pressed", String(button.dataset.window === period));
  }
  state.limit = 30;
  render();
}

function bindDateFilter() {
  const form = byId("date-filter"), start = byId("start-date"), end = byId("end-date"), error = byId("date-error");
  function clearError() {
    error.hidden = true;
    start.removeAttribute("aria-invalid");
    end.removeAttribute("aria-invalid");
  }
  function showError(field, message) {
    error.textContent = message;
    error.hidden = false;
    field.setAttribute("aria-invalid", "true");
    field.focus();
  }
  form.addEventListener("input", clearError);
  form.addEventListener("submit", event => {
    event.preventDefault();
    clearError();
    const firstDay = start.value, lastDay = end.value, today = dayKey(new Date());
    if (!firstDay || !lastDay) return showError(firstDay ? end : start, "Preencha as datas de início e fim.");
    if (firstDay > today || lastDay > today) return showError(firstDay > today ? start : end, "Selecione datas até hoje.");
    if (lastDay < firstDay) return showError(end, "A data final deve ser igual ou posterior à inicial.");
    selectPeriod("", { firstDay, lastDay });
  });
  for (const button of document.querySelectorAll("[data-window]")) button.addEventListener("click", () => {
    form.reset();
    clearError();
    selectPeriod(button.dataset.window);
  });
}

function bind() {
  for (const [code, [name]] of Object.entries(types)) byId("category").append(new Option(name, code));
  for (const [code, name] of Object.entries(collections)) byId("collection").append(new Option(name, code));
  bindDateFilter();
  hydrateStateFromUrl();

  byId("country-select")?.addEventListener("change", event => {
    state.selected = event.target.value;
    state.limit = 30;
    if (state.selected) focusCountry(state.selected);
    render();
  });
  byId("category").addEventListener("change", event => { state.category = event.target.value; state.limit = 30; render(); });
  byId("severity")?.addEventListener("change", event => { state.severity = event.target.value; state.limit = 30; render(); });
  byId("focus-filter")?.addEventListener("change", event => {
    state.focus = event.target.value;
    state.ai = state.focus === "ai";
    state.crossChecked = state.focus === "cross";
    if (state.focus === "routes" && !state.showRoutes) {
      state.showRoutes = true;
      const rt = byId("show-routes");
      if (rt) rt.checked = true;
    }
    state.limit = 30;
    render();
  });
  byId("toggle-dates")?.addEventListener("click", event => {
    const form = byId("date-filter");
    if (!form) return;
    form.hidden = !form.hidden;
    event.currentTarget.setAttribute("aria-expanded", String(!form.hidden));
  });
  byId("route-select")?.addEventListener("change", event => {
    const key = event.target.value;
    if (!key) {
      state.selectedRoute = null;
      updateRouteCount();
      queuePaint();
      return;
    }
    const routes = routePairs(state.visible);
    const found = routes.find(r => r.key === key);
    if (found) selectRoute(found);
  });
  byId("about-button")?.addEventListener("click", () => {
    const dlg = byId("about-dialog");
    if (dlg) {
      dlg.showModal();
      byId("about-body").scrollTop = 0;
    }
  });
  byId("refresh-now")?.addEventListener("click", async event => {
    const btn = event.currentTarget;
    btn.disabled = true;
    btn.textContent = "↻ Atualizando…";
    await Promise.allSettled([syncNews(), syncConfirmed()]);
    btn.disabled = false;
    btn.textContent = "↻ Atualizar";
  });
  byId("brazil-focus-btn")?.addEventListener("click", () => {
    state.selected = "BR";
    state.limit = 30;
    focusCountry("BR");
    render();
    stage.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "center" });
  });
  byId("brazil-notify-btn")?.addEventListener("click", async () => {
    if (!("Notification" in window)) return;
    if (Notification.permission === "granted") {
      new Notification("Crusader: Kingdom of Cyber · Alerta Brasil ativo", {
        body: "Você será notificado automaticamente sempre que qualquer uma das 50 fontes noticiar um novo ataque ao Brasil."
      });
      return;
    }
    const perm = await Notification.requestPermission();
    updateNotifyButton();
    if (perm === "granted") {
      new Notification("Crusader: Kingdom of Cyber · Alertas ativados", {
        body: "Monitoramento em tempo real do Brasil ativado nas 50 fontes."
      });
    }
  });
  byId("collection").addEventListener("change", event => {
    state.collection = event.target.value;
    if (state.collection === "news" && !state.includeNews) {
      state.includeNews = true;
      const toggle = byId("include-news");
      if (toggle) toggle.checked = true;
      rebuildIncidents();
    }
    state.limit = 30;
    render();
  });

  let searchTimer;
  byId("search").addEventListener("input", event => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.query = event.target.value;
      state.limit = 30;
      render();
    }, 140);
  });

  byId("clear-country").addEventListener("click", () => { state.selected = ""; state.limit = 30; render(); });

  const extendedToggle = byId("show-extended-geo");
  if (extendedToggle) {
    extendedToggle.checked = state.showExtendedGeo;
    extendedToggle.addEventListener("change", event => {
      state.showExtendedGeo = event.target.checked;
      render();
    });
  }

  const newsToggle = byId("include-news");
  if (newsToggle) {
    newsToggle.checked = state.includeNews;
    newsToggle.addEventListener("change", event => {
      state.includeNews = event.target.checked;
      if (!state.includeNews && state.collection === "news") {
        state.collection = "";
        byId("collection").value = "";
      }
      rebuildIncidents();
      render();
    });
  }

  byId("show-routes").addEventListener("change", event => {
    state.showRoutes = event.target.checked;
    if (!state.showRoutes) state.selectedRoute = null;
    const routes = updateRouteCount();
    if (routes.length && state.projection === "globe") centerRoute(routes[0], false);
    queuePaint();
  });

  byId("export-report")?.addEventListener("click", openExecutiveReport);
  byId("report-print")?.addEventListener("click", () => window.print());
  byId("report-copy-linkedin")?.addEventListener("click", async event => {
    const btn = event.currentTarget;
    try {
      await navigator.clipboard.writeText(lastLinkedinSummary);
      btn.textContent = "✓ Copiado (revise antes de publicar)";
      setTimeout(() => { btn.textContent = "📋 Copiar p/ LinkedIn"; }, 2200);
    } catch {
      btn.textContent = "Erro ao copiar";
    }
  });
  byId("export-csv")?.addEventListener("click", () => exportActive("csv"));
  byId("export-json")?.addEventListener("click", () => exportActive("json"));
  byId("map-list-unlocated").addEventListener("click", () => showMapCases(unlocatedCases()));
  byId("map-in").addEventListener("click", () => zoom(1.32));
  byId("map-out").addEventListener("click", () => zoom(1 / 1.32));
  byId("map-reset").addEventListener("click", resetMap);
  byId("view-world").addEventListener("click", () => changeProjection("map"));
  byId("view-globe").addEventListener("click", () => changeProjection("globe"));
  byId("map-spin").addEventListener("click", () => { spinEnabled = !spinEnabled; updateSpin(); });
  byId("map-expand").addEventListener("click", () => { if (mapDialog.open) mapDialog.close(); else setMapExpanded(true); });
  mapDialog.addEventListener("close", () => setMapExpanded(false));
  byId("sources-button").addEventListener("click", sourceDialog);
  byId("news-button").addEventListener("click", () => { renderNews(); byId("news-dialog").showModal(); });

  byId("location-rows")?.closest("details")?.addEventListener("toggle", event => {
    if (event.currentTarget.open && lastLocationsArgs) renderLocations(lastLocationsArgs[0], lastLocationsArgs[1], true);
  });
  byId("source-contributions")?.closest("details")?.addEventListener("toggle", event => {
    if (event.currentTarget.open) {
      const scoped = state.selected ? state.visible.filter(item => activePlaces(item).includes(state.selected)) : state.visible;
      renderCoverage(scoped);
    }
  });

  canvas.addEventListener("pointerdown", event => {
    hideTooltip();
    canvas.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener("pointermove", event => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    drag.x = event.clientX; drag.y = event.clientY;
    if (state.projection === "globe") {
      const sensitivity = 90 / (Math.min(...mapSize) * .445 * mapScale);
      rotate = [rotate[0] + dx * sensitivity, Math.max(-89, Math.min(89, rotate[1] - dy * sensitivity))];
    } else {
      pan = [Math.max(-mapSize[0] * mapScale, Math.min(mapSize[0] * mapScale, pan[0] + dx)), Math.max(-mapSize[1] * mapScale, Math.min(mapSize[1] * mapScale, pan[1] + dy))];
    }
    queuePaint();
  });
  canvas.addEventListener("lostpointercapture", () => { drag = null; spinSuspendedUntil = performance.now() + 3500; });
  canvas.addEventListener("wheel", event => {
    if (!event.ctrlKey) return;
    event.preventDefault();
    zoom(event.deltaY < 0 ? 1.13 : 1 / 1.13);
  }, { passive: false });
  document.addEventListener("keydown", event => { if (event.key === "Escape") hideTooltip(); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) renderRoutes();
    else { render(); syncNews(); syncConfirmed(); }
    updateSpin();
  });
  reducedMotion.addEventListener("change", () => { spinEnabled = !reducedMotion.matches; updateSpin(); renderRoutes(); });
  updateSpin();
  new ResizeObserver(queuePaint).observe(stage);
}

bind();
rebuildIncidents();
render();

fetch("./world.json").then(response => {
  if (!response.ok) throw new Error("Cartografia indisponível");
  return response.json();
}).then(world => {
  land = topojson.feature(world, world.objects.land);
  countryFeatures = topojson.feature(world, world.objects.countries).features || [];
  borders = topojson.mesh(world, world.objects.countries, (a, b) => a !== b);
  queuePaint();
  updateSpin();
}).catch(() => { byId("map-heading").textContent = "Mapa de incidentes · cartografia indisponível"; });

syncNews();
loadDatasets();
setInterval(syncNews, 5 * 60 * 1000);
setInterval(() => { if (!document.hidden) syncConfirmed(); }, 15 * 60 * 1000);
setInterval(() => { if (!document.hidden) render(); }, 15 * 60 * 1000);
