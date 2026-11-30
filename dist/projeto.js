const dateFormat = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  dateStyle: "short",
  timeStyle: "short"
});
const numberFormat = new Intl.NumberFormat("pt-BR");

async function getProjectData(path) {
  const response = await fetch(path, { cache: "no-cache" });
  if (!response.ok) throw new Error("Fonte indisponível");
  return response.json();
}

async function renderProjectSources() {
  const update = document.getElementById("project-update");
  const [catalogue, status, newsRes] = await Promise.allSettled([
    getProjectData("/api/sources"),
    getProjectData("/api/update-status"),
    getProjectData("/api/news")
  ]);
  if (catalogue.status !== "fulfilled") {
    update.textContent = "O catálogo de fontes está indisponível.";
    return;
  }

  const snapshot = status.status === "fulfilled" ? status.value : null;
  const newsData = newsRes.status === "fulfilled" ? newsRes.value : null;
  const readings = new Map();

  for (const item of snapshot?.sources ?? []) readings.set(item.name, item);
  for (const feed of newsData?.statuses ?? []) {
    if (!readings.has(feed.name)) {
      readings.set(feed.name, {
        name: feed.name,
        available: feed.available,
        count: feed.count,
        updatedAt: newsData.checkedAt,
        error: feed.error || null
      });
    }
  }

  const checkedAt = snapshot?.checkedAt || newsData?.checkedAt;
  const available = [...readings.values()].filter(item => item.available).length;
  const totalRecords = [...readings.values()].reduce((sum, item) => sum + (item.count || 0), 0);
  const modeLabel = snapshot?.mode === "cloud"
    ? (snapshot.persisted ? "Nuvem Cloudflare · Memória KV persistente + auto-refresh 15 min" : "Nuvem Cloudflare · auto-refresh 15 min")
    : "Coleta local";
  update.textContent = checkedAt
    ? `${modeLabel} · Última consulta em ${dateFormat.format(new Date(checkedAt))} (Brasília) · ${available} de ${catalogue.value.length} fontes ativas · ${numberFormat.format(totalRecords)} registros/itens.`
    : "Consultando fontes automáticas…";

  const body = document.getElementById("project-sources");
  body.replaceChildren();
  for (const source of catalogue.value) {
    const health = readings.get(source.name);
    const row = body.insertRow();
    const name = document.createElement("th");
    name.scope = "row";
    const link = document.createElement("a");
    link.href = source.url;
    link.textContent = source.name;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    name.append(link);
    row.append(name);
    row.insertCell().textContent = source.format;
    row.insertCell().textContent = source.use;
    const date = health?.updatedAt ? dateFormat.format(new Date(health.updatedAt)) : "—";
    const recent = row.insertCell();
    recent.textContent = date;
    if (health) {
      const badge = document.createElement("small");
      badge.className = health.available ? "source-ok" : "source-err";
      badge.textContent = health.available ? "Ativa" : `Indisponível (${health.error || "falha"})`;
      recent.append(badge);
    }
    row.insertCell().textContent = health ? numberFormat.format(health.count) : "—";
  }
}

renderProjectSources();
