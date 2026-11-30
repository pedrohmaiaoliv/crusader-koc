import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import {
  extractCountries, inferCountryFromDomain, readAILedger, readCensus,
  readCisaKev, readFeed, readHibp, readRansomLook, readWashington
} from "../worker.mjs";
import {
  affectedPlaces, classifySeverity, estimateImpact, isBrazilIncident,
  mappedPlaces, mergeRecords, parseArchivePayload, parseRecords, summarizeOccurrences,
  verificationStatus
} from "../dist/incidentes.js";

test("inferCountryFromDomain maps reliable ccTLDs and ignores commercial vanity TLDs", () => {
  assert.equal(inferCountryFromDomain("banco.com.br"), "BR");
  assert.equal(inferCountryFromDomain("nhs.co.uk"), "GB");
  assert.equal(inferCountryFromDomain("agency.gov"), "US");
  assert.equal(inferCountryFromDomain("example.de"), "DE");
  assert.equal(inferCountryFromDomain("startup.ai"), null);
  assert.equal(inferCountryFromDomain("tool.io"), null);
  assert.equal(inferCountryFromDomain("company.co"), null);
  assert.equal(inferCountryFromDomain("stream.tv"), null);
});

test("readFeed parses RSS/Atom, resolves relative links, decodes uppercase entities, and extracts countries", () => {
  const xml = `<?xml version="1.0"?>
    <feed xmlns="http://www.w3.org/2005/Atom">
      <entry>
        <title>Ransomware hits hospital in Brazil &amp;amp; Germany</title>
        <link rel="alternate" href="/alerts/2026-11-28?utm_source=rss" />
        <updated>2026-11-28T12:00:00Z</updated>
      </entry>
    </feed>`;
  const items = readFeed(xml, "TestCERT", false, "BR", "https://cert.example.org/feed.xml");
  assert.equal(items.length, 1);
  assert.equal(items[0].url, "https://cert.example.org/alerts/2026-11-28");
  assert.equal(items[0].type, "ransomware");
  assert.ok(items[0].targets.includes("BR"));
  assert.ok(items[0].targets.includes("DE"));
});

test("readHibp infers country from domain or description transparently", () => {
  const rows = readHibp([
    {
      Name: "BrShop", Title: "BrShop", Domain: "brshop.com.br",
      AddedDate: "2026-10-15T10:00:00Z", BreachDate: "2026-10-01",
      PwnCount: 50000, Description: "Retailer breach", IsVerified: true
    },
    {
      Name: "GlobalApp", Title: "GlobalApp", Domain: "global.io",
      AddedDate: "2026-10-16T10:00:00Z", BreachDate: "2026-10-02",
      PwnCount: 1000, Description: "A French fintech experienced a leak", IsVerified: true
    }
  ]);
  assert.equal(rows.length, 2);
  assert.equal(rows[0][2], "BR");
  assert.equal(rows[0][13].geo, "domain");
  assert.equal(rows[1][2], "FR");
  assert.equal(rows[1][13].geo, "inferred");
});

test("readAILedger extracts targets, nexus attribution, and autonomy levels", () => {
  const res = readAILedger({
    updated: "2026-11-25",
    incidents: [{
      id: "ai-test-2026",
      confidence: "CONFIRMED",
      date: "2026-11-10",
      disclosed: "2026-11-20",
      title: "Autonomous agent targets banks in Japan and Mexico",
      targets: "Financial institutions in Japan and Mexico",
      nexus: "RU",
      actor: "TestGroup",
      autonomy: "autonomous",
      ai_role: ["agentic-intrusion"],
      sources: [{ url: "https://example.org/report", publisher: "ExampleLab", primary: true, date: "2026-11-20" }]
    }]
  });
  assert.equal(res.entries.length, 1);
  const row = res.entries[0];
  assert.equal(row[2], "JP");
  assert.deepEqual(row[13].targets, ["JP", "MX"]);
  assert.equal(row[13].ai, "autonomo");
  assert.equal(row[9], "RU");
  assert.equal(row[13].attributed, true);
});

test("readCisaKev maps actively exploited vulnerabilities and flags ransomware", () => {
  const res = readCisaKev({
    dateReleased: "2026-11-27T18:00:00Z",
    vulnerabilities: [{
      cveID: "CVE-2026-99999",
      vendorProject: "Acme",
      product: "Gateway",
      vulnerabilityName: "Acme Gateway RCE",
      dateAdded: "2026-11-27",
      shortDescription: "Remote code execution vulnerability.",
      dueDate: "2026-12-10",
      knownRansomwareCampaignUse: "Known",
      notes: "https://acme.example.com/advisory ; https://nvd.nist.gov/vuln/detail/CVE-2026-99999"
    }]
  });
  assert.equal(res.entries.length, 1);
  assert.equal(res.entries[0][3], "ransomware");
  assert.equal(res.entries[0][2], "US");
  assert.equal(res.entries[0][13].geo, "advisory");
});

test("readRansomLook parses claims and extracts country from domain", () => {
  const res = readRansomLook([{
    post_title: "clinic.com.br",
    group_name: "lockbit-test",
    discovered: "2026-11-28 10:00:00.000",
    description: "Medical records exposed",
    misp_uuid: "uuid-1234"
  }]);
  assert.equal(res.entries.length, 1);
  assert.equal(res.entries[0][2], "BR");
  assert.equal(res.entries[0][3], "ransomware");
  assert.equal(res.entries[0][13].geo, "claim");
});

test("readWashington and readCensus keep jurisdiction metadata while mappedPlaces includes them when extended", () => {
  const wa = readWashington([{
    id: "12345", name: "Acme Corp", datesubmitted: "2026-11-10T00:00:00",
    datestart: "2026-10-01T00:00:00", databreachcause: "Cyberattack",
    cyberattacktype: "Ransomware", washingtoniansaffected: "2500"
  }]);
  const parsed = parseRecords(wa.entries);
  assert.deepEqual(affectedPlaces(parsed[0]), []);
  assert.deepEqual(mappedPlaces(parsed[0], true), ["US"]);
  assert.deepEqual(mappedPlaces(parsed[0], false), []);
});

test("mergeRecords deduplicates cross-database records and preserves confirmed geography over jurisdiction", () => {
  const rows = parseRecords([
    ["census-1", "2026-11-10", "US", "dados", "Notificação · Example Corp", "Desc", "Confirmado", "Breach Census", "https://breachcensus.com/org/example#incident-1", null, null, null, null, { collection: "census", org: "Example Corp", geo: "jurisdiction" }],
    ["obs-1", "2026-11-11", "FR", "dados", "Incidente · Example Corp", "Desc", "Confirmado", "Observatório", "https://example.org/news/1", null, null, null, null, { collection: "observatory", org: "Example Corp" }]
  ]);
  const merged = mergeRecords(rows);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].bases.size, 2);
  assert.equal(merged[0].country, "FR");
  assert.equal(merged[0].geo, undefined);
  const summary = summarizeOccurrences(rows, "2026-11");
  assert.equal(summary.undated, 1);
});

test("Editorial data, cross-checks, OSINT, and geo-ref maintain referential integrity", () => {
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  for (const file of ["dist/geo-ref.js", "dist/data.js", "dist/historical-milestones.js", "dist/cross-checks.js", "dist/osint-data.js"]) {
    vm.runInContext(readFileSync(file, "utf8"), sandbox, { filename: file });
  }
  const { MERIDIANO_GEO, MERIDIANO_DATA, MERIDIANO_HISTORICAL, MERIDIANO_REVIEWS, MERIDIANO_OSINT } = sandbox.window;
  const ids = new Set();
  for (const row of [...MERIDIANO_DATA, ...MERIDIANO_HISTORICAL]) {
    const [id, when, country, , title, , , , url, origin, , , , meta = {}] = row;
    assert.ok(!ids.has(id), `Duplicate editorial/historical ID: ${id}`);
    ids.add(id);
    assert.ok(title && title.length > 5, `Invalid title on ${id}`);
    assert.ok(/^\d{4}-\d{2}-\d{2}/.test(when) && when.slice(0, 10) >= "1983-01-01", `Invalid date on ${id}: ${when}`);
    if (country) assert.ok(MERIDIANO_GEO.places[country], `Unknown country ${country} on ${id}`);
    if (origin) assert.ok(MERIDIANO_GEO.places[origin], `Unknown origin ${origin} on ${id}`);
    for (const t of meta.targets || []) assert.ok(MERIDIANO_GEO.places[t], `Unknown target ${t} on ${id}`);
    assert.doesNotThrow(() => new URL(url), `Invalid URL on ${id}: ${url}`);
  }
  for (const reviewId of Object.keys(MERIDIANO_REVIEWS)) {
    assert.ok(ids.has(reviewId), `Orphan review ID in cross-checks.js: ${reviewId}`);
  }
  for (const doc of MERIDIANO_OSINT.entries) {
    if (doc.incidentId) assert.ok(ids.has(doc.incidentId), `Orphan incidentId in osint-data.js: ${doc.incidentId}`);
  }
  assert.ok(extractCountries("Attack in Brazil and South Korea").length >= 2);
});

test("classifySeverity, isBrazilIncident, and estimateImpact classify incidents accurately", () => {
  const brBank = {
    collection: "editorial",
    country: "BR",
    targets: ["BR"],
    type: "dados",
    title: "Tesouro Nacional comunica acesso indevido a 30 mil cadastros e 4 mil chaves Pix",
    description: "Exposição de dados cadastrais e chaves Pix."
  };
  assert.equal(isBrazilIncident(brBank), true);
  assert.equal(classifySeverity(brBank).level, "critico");
  assert.match(estimateImpact(brBank), /Pix|financeir/i);

  const foreignOnBrNews = {
    collection: "news",
    country: null,
    sourceCountry: "BR",
    targets: [],
    type: "dados",
    title: "1Password confirma ataque hacker no Canadá"
  };
  assert.equal(isBrazilIncident(foreignOnBrNews), false);

  const chileCentralBank = {
    collection: "news",
    country: "CL",
    sourceCountry: "BR",
    targets: ["CL"],
    type: "intrusao",
    title: "Banco Central do Chile investiga ataque cibernético"
  };
  assert.equal(isBrazilIncident(chileCentralBank), false);
  assert.deepEqual(extractCountries("Banco Central do Chile investiga ataque"), ["CL"]);
  assert.equal(verificationStatus(brBank).label, "Confirmado");
  assert.equal(verificationStatus({ collection: "ransomlook" }).label, "Reivindicado");
  assert.equal(verificationStatus(foreignOnBrNews).label, "Em triagem");
});

test("parseArchivePayload inflates compact GoTech and Ransomwatch archive payloads", () => {
  const umd = parseArchivePayload({
    part: "umd",
    rows: [["umd-test1", "2018-05-12", "BR", "ransomware", "Hospital Exemplo", "https://example.org/news", "2018-05-10"]]
  });
  assert.equal(umd.length, 1);
  assert.equal(umd[0].collection, "umd");
  assert.equal(umd[0].country, "BR");
  assert.equal(umd[0].day, "2018-05-12");

  const rw = parseArchivePayload({
    part: "ransomwatch",
    rows: [["rw-1", "2023-03-04", "DE", "lockbit3", "example.de"]]
  });
  assert.equal(rw.length, 1);
  assert.equal(rw[0].collection, "ransomwatch");
  assert.equal(rw[0].geo, "claim");
  assert.deepEqual(rw[0].targets, ["DE"]);
});
