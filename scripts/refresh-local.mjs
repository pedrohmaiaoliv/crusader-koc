import worker, { publicDatasets } from "../dist/server/index.js";
import { readSnapshot, saveSnapshot } from "./local-data.mjs";

const previous = await readSnapshot();
const incidentSources = [
  {name:"Breach Census",path:"/api/incidents",keepHistory:true},
  {name:"Have I Been Pwned",path:"/api/breaches"},
  ...publicDatasets.map(source => ({...source, keepHistory: source.service === "ransomlook"}))
];
const [headlines, ...datasets] = await Promise.all(
  ["/api/news", ...incidentSources.map(source=>source.path)].map(async path => {
    const response = await worker.fetch(new Request(new URL(path, "http://127.0.0.1")));
    return response.json();
  })
);
const checkedAt = new Date().toISOString();
const responses = {};
const sources = [];

for (const [index,{name,path,keepHistory}] of incidentSources.entries()) {
  const result=datasets[index];
  const last = previous?.responses[path];
  const available = result.mode === "live";
  const entries = available
    ? [...new Map([...(keepHistory ? last?.entries ?? [] : []), ...result.entries].map(row => [row[0], row])).values()]
    : last?.entries ?? result.entries;
  const updatedAt = available ? result.checkedAt : previous?.sources.find(source => source.name === name)?.updatedAt;
  const newest = entries.reduce((latest, row) => row[1] > latest ? row[1] : latest, "");
  responses[path] = {...(available ? result : last ?? result),entries,newest,mode:available ? "snapshot" : entries.length ? "fallback" : "unavailable",local:true,checkedAt:updatedAt};
  sources.push({name, available, count: entries.length, updatedAt, error: available ? null : (result.error || "Indisponível")});
}

const newsPath = "/api/news";
const failedFeeds = new Set(headlines.statuses.filter(feed => !feed.available).map(feed => feed.name));
const archived = (previous?.responses[newsPath]?.news ?? []).filter(article => failedFeeds.has(article.source));
const news = [...new Map([...archived, ...headlines.news].map(article => [article.url, article])).values()]
  .sort((a, b) => b.when.localeCompare(a.when));

for (const {name, available, count, error} of headlines.statuses) {
  const updatedAt = available ? headlines.checkedAt : previous?.sources.find(source => source.name === name)?.updatedAt;
  const lastCount=previous?.sources.find(source => source.name===name)?.count ?? 0;
  sources.push({name, available, count:available ? count : lastCount, updatedAt, error: available ? null : (error || "Indisponível")});
}
responses[newsPath] = {...headlines, news, local:true};

await saveSnapshot({checkedAt, sources, responses});
const active = sources.filter(source => source.available).length;
console.log(`[${checkedAt}] ${active}/${sources.length} fontes consultadas. ${news.length} itens para triagem.`);
for (const {name,path} of incidentSources) {
  console.log(`${name}: ${responses[path].entries.length} registros locais.`);
}
for (const source of sources.filter(source => !source.available)) {
  console.warn(`${source.name} indisponível (${source.error || "erro"}). Registros locais: ${source.count}.`);
}
if (active === 0) process.exitCode = 1;
