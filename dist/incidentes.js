export const dayMs = 86400000;
const dayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Sao_Paulo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit"
});
export const dayKey = date => {
  const parts = Object.fromEntries(dayFormat.formatToParts(date).map(part => [part.type, part.value]));
  return [parts.year, parts.month, parts.day].join("-");
};
export const normalize = value => String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export const collections = {
  editorial: "Pesquisa editorial",
  arquivo: "Era da Internet (1983–2022)",
  umd: "Universidade de Maryland",
  eurepoc: "EuRepoC (2000–2024)",
  ransomwatch: "Ransomware (2020–2026)",
  observatory: "Observatório Europeu",
  census: "Breach Census",
  hibp: "Have I Been Pwned",
  wa: "Procuradoria de Washington",
  "ai-ledger": "AI Hacking Incidents",
  "cisa-kev": "CISA KEV",
  ransomlook: "RansomLook (ao vivo)",
  news: "Feeds e boletins (triagem)"
};

export const livePaths = [
  "/api/incidents",
  "/api/breaches",
  "/api/washington",
  "/api/observatory",
  "/api/ai-ledger",
  "/api/cisa-kev",
  "/api/ransomlook"
];

export const geoLabels = {
  jurisdiction: "Jurisdição da notificação",
  hq: "Sede da organização",
  domain: "País inferido pelo domínio (ccTLD)",
  inferred: "País mencionado na descrição da fonte",
  advisory: "Órgão emissor do alerta (alcance global)",
  claim: "Localização inferida na reivindicação",
  reported: "Alvo citado na fonte",
  news: "País citado na manchete"
};

const extendedGeoTypes = new Set(["jurisdiction", "hq", "domain", "inferred", "advisory", "claim", "news"]);

const UMD_LABELS = {
  ransomware: "Ransomware",
  ddos: "Interrupção por DDoS",
  dados: "Exposição de dados",
  espionagem: "Espionagem",
  intrusao: "Incidente cibernético"
};

export function parseArchivePayload(payload) {
  if (!payload || !Array.isArray(payload.rows)) return [];
  if (payload.part === "umd") {
    const sourceUrl = "https://dgi.umd.edu/research-impact/publications/cyber-events-database-home";
    return payload.rows.map(([id, when, country, type, org, url, occurred]) => {
      const label = UMD_LABELS[type] || "Incidente cibernético";
      return {
        id,
        when,
        day: when.slice(0, 10),
        country: country || null,
        type: type || "intrusao",
        title: org ? `${label} · ${org}` : label,
        description: "Registro histórico catalogado pelo Cyber Events Database da Universidade de Maryland (2014–2026) com base na fonte pública vinculada.",
        status: "Catalogado (arquivo histórico)",
        source: "GoTech · Universidade de Maryland",
        url,
        origin: null,
        attribution: null,
        otherSource: "Projeto e metodologia",
        otherUrl: sourceUrl,
        collection: "umd",
        org: org || "",
        occurred: occurred || null,
        occurredMonth: (occurred || when).slice(0, 7),
        geo: undefined,
        attributed: false,
        ai: undefined,
        evidence: undefined,
        related: [],
        targets: country ? [country] : [],
        review: null,
        osint: false,
        originalMethod: false,
        precise: false,
        measured: new Date(when + "T12:00:00-03:00")
      };
    });
  }
  if (payload.part === "ransomwatch") {
    const repoUrl = "https://github.com/joshhighet/ransomwatch";
    const rlSource = "https://www.ransomlook.io/recent";
    return payload.rows.map(([id, when, country, group, victim, srcTag]) => {
      const fromRansomLook = srcTag === "rl";
      return {
        id,
        when,
        day: when.slice(0, 10),
        country: country || null,
        type: "ransomware",
        title: `Reivindicação (${group}) · ${victim}`,
        description: fromRansomLook
          ? `Arquivo RansomLook (2025–2026): o grupo ${group} reivindicou ataque contra ${victim} em site de vazamento em ${when}.`
          : `Arquivo histórico Ransomwatch (2020–2025): o grupo ${group} listou ${victim} em site de vazamento de ransomware em ${when}.`,
        status: fromRansomLook ? "Reivindicação (RansomLook)" : "Reivindicação histórica (Ransomwatch)",
        source: fromRansomLook ? "RansomLook · Arquivo 2025–2026" : "Ransomwatch · Arquivo 2020–2025",
        url: fromRansomLook ? `https://www.ransomlook.io/group/${encodeURIComponent(group)}` : repoUrl,
        origin: null,
        attribution: null,
        otherSource: fromRansomLook ? "Monitoramento RansomLook" : "Repositório aberto Ransomwatch",
        otherUrl: fromRansomLook ? rlSource : repoUrl,
        collection: "ransomwatch",
        org: victim || "",
        occurred: when,
        occurredMonth: when.slice(0, 7),
        geo: country ? "claim" : undefined,
        attributed: false,
        ai: undefined,
        evidence: undefined,
        related: [],
        targets: country ? [country] : [],
        review: null,
        osint: false,
        originalMethod: false,
        precise: false,
        measured: new Date(when + "T12:00:00-03:00")
      };
    });
  }
  if (payload.part === "eurepoc") {
    const euSource = "https://eurepoc.eu/";
    return payload.rows.map(([id, when, targets, type, title, desc, org, url, origin, attribution]) => {
      const targetList = Array.isArray(targets) ? targets : [];
      return {
        id,
        when,
        day: when.slice(0, 10),
        country: targetList[0] || null,
        type: type || "intrusao",
        title,
        description: desc || "Incidente cibernético estratégico catalogado pelo European Repository of Cyber Incidents (EuRepoC).",
        status: "Catalogado · EuRepoC",
        source: "EuRepoC · Repositório Europeu",
        url: url || euSource,
        origin: origin || null,
        attribution: attribution || null,
        otherSource: "EuRepoC Global Dataset (Zenodo)",
        otherUrl: euSource,
        collection: "eurepoc",
        org: org || "",
        occurred: when,
        occurredMonth: when.slice(0, 7),
        geo: undefined,
        attributed: Boolean(origin && attribution),
        ai: undefined,
        evidence: undefined,
        related: [],
        targets: targetList,
        review: null,
        osint: false,
        originalMethod: false,
        precise: false,
        measured: new Date(when + "T12:00:00-03:00")
      };
    });
  }
  return [];
}

export const parseRecords = (rows, reviews = {}, osintIds = new Set()) => rows.map(([id, when, country, type, title, description, status, source, url, origin, attribution, otherSource, otherUrl, meta = {}]) => {
  const targets = meta.targets || (country ? [country] : []);
  const precise = (when?.length ?? 0) > 10;
  const measured = when ? new Date(precise ? when : when + "T12:00:00-03:00") : null;
  return {
    id,
    when,
    day: measured ? (precise ? dayKey(measured) : when.slice(0, 10)) : "",
    country,
    type,
    title,
    description,
    status,
    source,
    url,
    origin,
    attribution,
    otherSource,
    otherUrl,
    collection: meta.collection || "editorial",
    org: meta.org,
    occurred: meta.occurred,
    occurredMonth: meta.occurredMonth,
    geo: meta.geo,
    attributed: meta.attributed === true,
    ai: meta.ai,
    evidence: meta.evidence,
    related: meta.related || [],
    targets,
    review: reviews[id],
    osint: osintIds.has(id),
    originalMethod: meta.originalMethod,
    precise,
    measured
  };
});

export const usesAI = item => Boolean(item.ai && item.ai !== "suspeito");
export const countryMatches = (item, code) => item.targets.includes(code);
export const isExtendedGeo = item => Boolean(item.geo && extendedGeoTypes.has(item.geo));
export const affectedPlaces = item => isExtendedGeo(item) ? [] : item.targets;
export const mappedPlaces = (item, includeExtended = true) => includeExtended ? item.targets : affectedPlaces(item);
export const compact = value => normalize(value || "").replace(/[^a-z0-9]+/g, " ").trim();

export const severities = {
  critico: { label: "Crítico", rank: 4, color: "#f43f5e" },
  alto: { label: "Alto", rank: 3, color: "#f59e0b" },
  medio: { label: "Médio", rank: 2, color: "#38bdf8" },
  baixo: { label: "Monitoramento", rank: 1, color: "#94a3b8" }
};

const criticalSectorRegex = /\b(?:government|ministry|minist[ée]rio|federal|military|for[çc]a a[ée]rea|air force|defense|defesa|intelligence|intelig[êe]ncia|cia|fbi|odni|nsa|hospital|health|sa[úu]de|energy|energia|power|el[ée]tric|water|nuclear|airport|aeroporto|port|porto|bank|banco|central bank|treasury|tesouro|pix|payment|pagamento|critical infrastructure|infraestrutura cr[íi]tica|telecom|police|pol[íi]cia|parliament|senado|court|tribunal|commission|comiss[ãa]o|rail|ferrovi|aviation|avia[çc][ãa]o)\b/i;
const massiveScaleRegex = /\b(?:\d+\s*(?:milh[õo]es|million|milh[ãa]o|billion|bilh[õo]es)|(?:[1-9]\d{2,}[.,]\d{3}|[1-9]\d{5,})\s*(?:clientes|pessoas|registros|records|users|endere[çc]os|trabalhadores|residentes|reposit[óo]rios|repositories))\b/i;
const mediumScaleRegex = /\b(?:[1-9]\d[.,]\d{3}|[1-9]\d{4})\s*(?:clientes|pessoas|registros|records|users|endere[çc]os|residentes)\b/i;
// Termos que identificam o Brasil: país, órgãos, empresas, cidades e estados.
// Mantenha em sincronia com BRAZIL_TERMS em worker.mjs (há um teste que confere).
export const BRAZIL_TERMS = [
  "brasil(?:eir[oa]s?)?", "brazil(?:ian)?", "pix", "gov\\.br", "anatel", "anpd", "lgpd",
  "banco central do brasil", "bcb", "bc sa[úu]de", "tesouro nacional", "receita federal", "pol[íi]cia federal",
  "minist[ée]rio p[úu]blico", "governo federal", "prefeitura(?:s)?", "detran", "sefaz", "inss", "datasus",
  "conecte sus", "minist[ée]rio da sa[úu]de", "serpro", "dataprev", "capes", "correios", "petrobras",
  "caixa econ[ôo]mica", "caixa vida", "caixa seguridade", "banco do brasil", "ita[úu] unibanco", "bradesco",
  "nubank", "serasa", "unimed", "hapvida", "prevent senior", "estapar", "hospital (?:israelita )?albert einstein",
  "lojas renner", "magalu", "magazine luiza", "lojas americanas", "mercado bitcoin", "mercado livre",
  "porto de santos", "defesa civil", "cpf", "cnpj", "stf", "stj", "tribunal superior eleitoral",
  "tj(?:ac|al|ap|am|ba|ce|df|es|go|ma|mt|ms|mg|pa|pb|pr|pe|pi|rj|rn|rs|ro|rr|sc|sp|se|to)",
  "s[ãa]o paulo", "rio de janeiro", "bras[íi]lia", "recife", "pernambuco", "curitiba", "belo horizonte",
  "minas gerais", "porto alegre", "rio grande do sul", "santa catarina", "florian[óo]polis", "fortaleza",
  "cear[áa]", "manaus", "bahia", "goi[áa]s", "goi[âa]nia", "campinas", "guarulhos", "niter[óo]i", "macei[óo]",
  "jo[ãa]o pessoa", "teresina", "cuiab[áa]"
];
// Sem a flag "u", que deixava a busca muito mais lenta; acentos latinos ficam em \u00C0-\u024F.
const WORD_CHAR = "[0-9A-Za-z_\\u00C0-\\u024F]";
export const brazilTermsRegex = new RegExp(`(?<!${WORD_CHAR})(?:${BRAZIL_TERMS.join("|")})(?!${WORD_CHAR})`, "i");
const brazilDomainRegex = /\.br\b/i;
const brazilMentionTest = text => brazilTermsRegex.test(text) || brazilDomainRegex.test(text);

// Evita que o Excel ou o Planilhas executem como fórmula um texto que veio de fonte externa
// (títulos de sites de ransomware, manchetes). Ver OWASP "CSV Injection".
export function neutralizeSpreadsheetFormula(value) {
  const text = String(value ?? "");
  return /^[=+\-@\t\r]/.test(text) ? "'" + text : text;
}

export function verificationStatus(item) {
  if (item.collection === "news") {
    return item.status === "Boletim técnico"
      ? { code: "triagem", label: "Boletim" }
      : { code: "triagem", label: "Em triagem" };
  }
  if (item.collection === "ransomlook" || item.collection === "ransomwatch") {
    return { code: "reivindicado", label: "Reivindicado" };
  }
  return { code: "confirmado", label: "Confirmado" };
}

export function isBrazilIncident(item) {
  const targets = Array.isArray(item.targets) ? item.targets : [];
  if (targets.includes("BR") || item.country === "BR") return true;
  if (targets.length && !targets.includes("BR")) return false;
  if (item.collection === "news") {
    return brazilMentionTest(item.title || "");
  }
  return brazilMentionTest((item.title || "") + " " + (item.description || "") + " " + (item.org || ""));
}

// Escolhe os dois casos do banner "Alerta Brasil" a partir de uma lista já ordenada do mais novo
// para o mais antigo: o caso mais recente de qualquer tipo e o confirmado mais recente.
// Se o mais recente já for confirmado, a segunda vaga vai para o próximo caso mais novo.
export function pickBrazilHighlights(itemsNewestFirst) {
  const [newest] = itemsNewestFirst;
  if (!newest) return [];
  const newestConfirmed = itemsNewestFirst.find(item => verificationStatus(item).code === "confirmado");
  const second = newestConfirmed && newestConfirmed !== newest ? newestConfirmed : itemsNewestFirst[1];
  return second ? [newest, second] : [newest];
}

export function classifySeverity(item) {
  const text = `${item.title || ""} ${item.description || ""} ${item.status || ""} ${item.org || ""}`;
  const reasons = [];
  let score = 1;

  if (item.collection === "news") {
    score = 1;
    if (/ransomware|zero[- ]day|breach|vazamento|invadid|invas[ãa]o|hacked|compromet|roubo de dados|espionagem/i.test(item.title || "")) {
      score = 2;
      reasons.push("Incidente reportado em feed de monitoramento");
    } else {
      reasons.push("Boletim ou manchete em triagem");
    }
    if (criticalSectorRegex.test(item.title || "") && score >= 2) {
      score = Math.max(score, 3);
      reasons.push("Alvo de setor crítico citado na manchete");
    }
    if (massiveScaleRegex.test(item.title || "") || (/ransomware/i.test(item.title || "") && criticalSectorRegex.test(item.title || ""))) {
      score = 4;
      reasons.push("Impacto em larga escala ou ransomware em setor crítico");
    }
  } else {
    score = 2;
    if (item.ai === "autonomo" || item.ai === "orquestrado") {
      score = 4;
      reasons.push("Uso confirmado de agentes de IA autônomos ou orquestrados");
    } else if (usesAI(item)) {
      score = Math.max(score, 3);
      reasons.push("Uso confirmado de IA na operação");
    }

    if (item.type === "ransomware") {
      score = Math.max(score, item.collection === "ransomlook" ? 3 : 3);
      reasons.push(item.collection === "cisa-kev" ? "Vulnerabilidade explorada em campanhas de ransomware (CISA KEV)" : "Incidente de ransomware");
      if (item.collection === "cisa-kev" || criticalSectorRegex.test(text)) {
        score = 4;
        reasons.push("Ransomware em setor crítico ou exploração ativa confirmada");
      }
    }

    if (item.type === "espionagem" && (item.attributed || item.origin)) {
      score = 4;
      reasons.push("Espionagem cibernética com atribuição registrada");
    }

    if (item.type === "terceiros" && (item.targets?.length > 1 || massiveScaleRegex.test(text) || /supply[- ]chain|cadeia de fornecedores|reposit[óo]rios/i.test(text))) {
      score = 4;
      reasons.push("Ataque à cadeia de fornecedores com efeito cascata");
    } else if (item.type === "terceiros") {
      score = Math.max(score, 3);
      reasons.push("Comprometimento via fornecedor terceiro");
    }

    if (item.collection === "cisa-kev" && item.type !== "ransomware") {
      score = Math.max(score, 3);
      reasons.push("Vulnerabilidade com exploração ativa confirmada pela CISA");
    }

    if (criticalSectorRegex.test(text)) {
      score = Math.max(score, item.type === "ddos" ? 3 : 4);
      reasons.push("Governo, defesa, finanças, saúde ou infraestrutura crítica");
    }

    if (massiveScaleRegex.test(text)) {
      score = 4;
      reasons.push("Grande volume de registros, usuários ou ativos impactados");
    } else if (mediumScaleRegex.test(text)) {
      score = Math.max(score, 3);
      reasons.push("Volume relevante de registros afetados");
    }

    if ((item.targets?.length || 0) >= 3) {
      score = 4;
      reasons.push(`Campanha multi-país (${item.targets.length} locais)`);
    }

    if (!reasons.length) {
      reasons.push("Incidente confirmado ou notificado em base pública");
    }
  }

  const level = score >= 4 ? "critico" : score === 3 ? "alto" : score === 2 ? "medio" : "baixo";
  return { level, reason: reasons.slice(0, 2).join(" · ") };
}

export function estimateImpact(item) {
  const text = `${item.title || ""} ${item.description || ""} ${item.org || ""}`;
  const impacts = [];
  if (/\b(?:pix|banco|bank|tesouro|treasury|financeir|segur|payment|pagamento|cripto|bitcoin|mercado bitcoin|cart[ãa]o|card)\b/i.test(text)) {
    impacts.push("risco de fraudes financeiras, golpes direcionados com chaves Pix/dados cadastrais e instabilidade em serviços de pagamento");
  } else if (/\b(?:hospital|sa[úu]de|health|m[ée]dic|cl[íi]nic|sus)\b/i.test(text)) {
    impacts.push("risco de interrupção de atendimentos clínicos e exposição de prontuários/dados sensíveis (LGPD)");
  } else if (/\b(?:porto|port|aeroporto|airport|ferrovi|rail|energia|energy|power|el[ée]tric|defesa civil|infraestrutura|telecom|water)\b/i.test(text)) {
    impacts.push("risco operacional em serviços essenciais, logística e continuidade de infraestrutura crítica");
  } else if (/\b(?:governo|government|minist[ée]rio|federal|gov\.br|prefeitura|pol[íi]cia|cia|fbi|for[çc]a a[ée]rea|capes|anatel|receita|senado|comiss[ãa]o)\b/i.test(text)) {
    impacts.push("indisponibilidade de serviços públicos digitais, exposição de dados de cidadãos e pressão regulatória");
  } else if (item.type === "terceiros" || /\b(?:fornecedor|supply[- ]chain|vendor|github|reposit[óo]rio|nuvem|cloud)\b/i.test(text)) {
    impacts.push("efeito cascata em empresas clientes e ambientes integrados ao mesmo fornecedor ou código");
  }

  if (item.type === "ransomware") {
    impacts.push("paralisação temporária de sistemas internos e pressão de extorsão por vazamento de arquivos");
  } else if (item.type === "dados") {
    impacts.push("aumento de phishing direcionado, engenharia social e obrigações de notificação à ANPD/reguladores");
  } else if (item.type === "vulnerabilidade") {
    impacts.push("exploração automatizada em servidores expostos caso o patch oficial não seja aplicado rapidamente");
  } else if (usesAI(item)) {
    impacts.push("maior velocidade de reconhecimento e automação de tentativas de exploração em alvos semelhantes");
  } else if (!impacts.length) {
    impacts.push("degradação temporária de sistemas e possível exposição de credenciais ou dados operacionais");
  }

  const summary = impacts.slice(0, 2).join("; ");
  return summary.charAt(0).toUpperCase() + summary.slice(1) + ".";
}

const trackingParamRegex = /(?:^|[?&])(?:utm_|fbclid=|gclid=|trk=)/i;
const genericPortalRegex = /^(?:dgi\.umd\.edu|breachcensus\.com\/methodology|lab\.globaltradealert\.org\/cyber-incidents$|haveibeenpwned\.com\/API\/v3|data\.wa\.gov\/d\/|cisa\.gov\/known-exploited-vulnerabilities-catalog|ransomlook\.io\/(?:recent|group\/)|github\.com\/joshhighet\/ransomwatch|eurepoc\.eu(?:\/database)?$)/i;

export function linkKey(value) {
  if (!value || typeof value !== "string") return "";
  if (!trackingParamRegex.test(value)) {
    const m = value.match(/^https?:\/\/(?:www\.)?([^/?#]+)(\/[^?#]*)?(\?[^#]*)?(#.*)?$/i);
    if (m) {
      const path = (m[2] || "").replace(/\/$/, "");
      return m[1].toLowerCase() + path + (m[3] || "") + (m[4] || "");
    }
  }
  try {
    const url = new URL(value);
    for (const key of [...url.searchParams.keys()]) if (/^utm_|^(?:fbclid|gclid|trk)$/i.test(key)) url.searchParams.delete(key);
    return url.hostname.replace(/^www\./, "") + url.pathname.replace(/\/$/, "") + url.search + url.hash;
  } catch { return ""; }
}

const shareTarget = (a, b) => a.targets.some(code => countryMatches(b, code));
function organizationKey(name) {
  const label = name?.trim() || "";
  if (label.length < 4) return "";
  const suffix = label.match(/^(.*?)\s+\(([A-Z]{2,8})\)$/);
  const initials = suffix && compact(suffix[1]).split(" ").map(word => word[0]).join("");
  const canonical = initials === suffix?.[2].toLowerCase() ? suffix[1] : label;
  const value = compact(canonical).replace(/(?:\s+(?:ltd|limited|llc|corp|corporation|inc|incorporated|plc))+$/, "");
  return value.length >= 4 && !/^(unknown|undetermined|at least|multiple|various|anonymous|unnamed|unspecified)\b/i.test(value) ? value : "";
}

const occurredMs = item => {
  if (!item.occurred) return NaN;
  if (item._occMs === undefined) item._occMs = Date.parse(item.occurred);
  return item._occMs;
};

function compatibleDates(a, b, sharedReference = false) {
  if (a.occurred && b.occurred) return Math.abs(occurredMs(a) - occurredMs(b)) <= dayMs;
  const aMonth = a.occurredMonth || a.occurred?.slice(0, 7), bMonth = b.occurredMonth || b.occurred?.slice(0, 7);
  if (sharedReference && aMonth && aMonth === bMonth) return true;
  if (!a.measured || !b.measured) return false;
  const lag = Math.abs(a.measured - b.measured);
  if (lag <= 7 * dayMs) return true;
  const catalogue = a.collection === "hibp" ? a : b.collection === "hibp" ? b : null;
  if (!catalogue?.occurred) return false;
  const other = catalogue === a ? b : a;
  const fromBreach = +other.measured - occurredMs(catalogue);
  return fromBreach >= -dayMs && fromBreach <= 14 * dayMs;
}

function attachEvidence(record, item) {
  for (const [label, url] of [[item.source, item.url], [item.otherSource, item.otherUrl], ...item.related]) {
    if (url && url !== record.url && !record.support.some(([, existing]) => existing === url)) record.support.push([label, url]);
  }
  record.bases.add(item.collection);
  const onlyKnownSeat = record.geo === "hq" && item.collection === "observatory" && item.country === record.country;
  if (!onlyKnownSeat && !affectedPlaces(record).length && affectedPlaces(item).length) {
    record.targets = item.targets;
    record.country = item.country;
    record.geo = item.geo;
  } else if (!record.targets.length && item.targets.length) {
    record.targets = item.targets;
    record.country = item.country;
    record.geo = item.geo;
  }
  record.occurred ||= item.occurred;
  record.occurredMonth ||= item.occurredMonth;
  if (!usesAI(record) && usesAI(item)) {
    record.ai = item.ai;
    record.evidence = item.evidence;
  }
  if (!record.origin && item.origin) {
    record.origin = item.origin;
    record.attribution = item.attribution;
    record.attributed = item.attributed;
  }
}

export function mergeRecords(sourceRows) {
  const combined = new Map(), directLinks = new Map(), byOrganization = new Map(), notices = new Map();
  const editorialTitles = [];
  const seenIds = new Set();
  const rows = [];
  for (const item of sourceRows) {
    if (seenIds.has(item.id)) continue;
    seenIds.add(item.id);
    rows.push(item);
    if (item.collection === "editorial") {
      if (!item._titleCompact) item._titleCompact = compact(item.title);
      editorialTitles.push([item.id, " " + item._titleCompact + " "]);
    }
  }
  const references = new Map(), frequencies = new Map(), linkTotals = new Map();
  for (const item of rows) {
    let links = item._links;
    if (!links) {
      const raw = [item.url, item.otherUrl];
      if (item.review?.sources?.length) for (const [, u] of item.review.sources) raw.push(u);
      if (item.related?.length) for (const [, u] of item.related) raw.push(u);
      const unique = [];
      for (const u of raw) {
        const key = linkKey(u);
        if (key && !genericPortalRegex.test(key) && !unique.includes(key)) unique.push(key);
      }
      links = unique;
      item._links = links;
    }
    if (links.length) {
      references.set(item.id, links);
      for (const key of links) {
        const sourceKey = item.collection + "|" + key;
        frequencies.set(sourceKey, (frequencies.get(sourceKey) || 0) + 1);
        linkTotals.set(key, (linkTotals.get(key) || 0) + 1);
      }
    }
  }
  const titleCompact = item => (item._titleCompact ??= compact(item.title));
  const orgKey = item => (item._orgKey ??= organizationKey(item.org));

  for (const item of rows) {
    if (combined.has(item.id)) continue;
    if (!item.severity) item.severity = classifySeverity(item);
    const links = references.get(item.id);
    const org = orgKey(item);
    const itemHasConfirmed = affectedPlaces(item).length > 0;
    const canMatch = (existing, sharedReference = false) => (!affectedPlaces(existing).length || !itemHasConfirmed || shareTarget(existing, item)) && compatibleDates(existing, item, sharedReference);
    let duplicate;
    if (links) {
      for (const key of links) {
        if ((linkTotals.get(key) || 0) > 12) continue;
        const bucket = directLinks.get(key);
        if (!bucket) continue;
        const sameReference = bucket.filter(existing => canMatch(existing, true));
        if (!sameReference.length) continue;
        duplicate = sameReference.find(existing => (org && org === orgKey(existing)) || titleCompact(existing) === titleCompact(item));
        if (!duplicate && sameReference.length === 1 && frequencies.get(item.collection + "|" + key) === 1) {
          const primary = sameReference[0];
          const primaryOrg = orgKey(primary);
          if (primary.collection !== item.collection && frequencies.get(primary.collection + "|" + key) === 1
            && (!org || !primaryOrg || org === primaryOrg || (" " + titleCompact(primary) + " ").includes(" " + org + " "))) duplicate = primary;
        }
        if (duplicate) break;
      }
    }
    const isNotice = item.collection === "census" || item.collection === "wa";
    const dailyKey = isNotice && item.measured ? [item.collection, item.country, item.day || dayKey(item.measured), org].join("|") : "";
    if (!duplicate && org && item.collection !== "editorial" && item.collection !== "cisa-kev") {
      duplicate = dailyKey ? notices.get(dailyKey) : null;
      if (!duplicate) {
        const orgBucket = byOrganization.get(org);
        if (orgBucket) {
          duplicate = orgBucket.find(existing => existing.collection !== item.collection && existing.collection !== "cisa-kev" && canMatch(existing));
        }
      }
      if (!duplicate && (item.day || item.when || "").slice(0, 4) >= "2025") {
        for (const [id, title] of editorialTitles) {
          const existing = combined.get(id);
          if (existing && title.includes(" " + org + " ") && canMatch(existing)) { duplicate = existing; break; }
        }
      }
    }
    const record = duplicate || { ...item, support: item.related?.length ? [...item.related] : [], bases: new Set([item.collection]) };
    if (duplicate) attachEvidence(record, item);
    combined.set(item.id, record);
    if (links) {
      for (const key of links) {
        if ((linkTotals.get(key) || 0) > 12) continue;
        let linked = directLinks.get(key);
        if (!linked) { linked = [record]; directLinks.set(key, linked); }
        else if (!linked.includes(record)) linked.push(record);
      }
    }
    if (org) {
      let records = byOrganization.get(org);
      if (!records) { records = [record]; byOrganization.set(org, records); }
      else if (!records.includes(record)) records.push(record);
      if (dailyKey) notices.set(dailyKey, record);
    }
  }
  return [...new Set(combined.values())];
}

export function summarizeOccurrences(records, lastMonth) {
  const months = new Map();
  const cursor = new Date(Date.UTC(2023, 0, 1));
  while (cursor.toISOString().slice(0, 7) <= lastMonth) {
    months.set(cursor.toISOString().slice(0, 7), { total: 0, ai: 0, linked: 0, sources: new Map() });
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }
  let undated = 0;
  for (const item of mergeRecords(records)) {
    const month = item.occurred?.slice(0, 7) || item.occurredMonth;
    if (!month) { undated++; continue; }
    const summary = months.get(month);
    if (!summary) continue;
    summary.total++;
    if (usesAI(item)) summary.ai++;
    if (item.bases.size > 1) summary.linked++;
    for (const key of item.bases) summary.sources.set(key, (summary.sources.get(key) || 0) + 1);
  }
  return { months, undated };
}
