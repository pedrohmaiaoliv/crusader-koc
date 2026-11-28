const byId = id => document.getElementById(id);
const countries = {
  AD:[1.58,42.54,"Andorra"], AR:[-64,-34,"Argentina"], AU:[134,-25,"Austrália"],
  BE:[4.47,50.73,"Bélgica"], BR:[-52,-10,"Brasil"], CH:[8.22,46.82,"Suíça"],
  CN:[104,35,"China"], DK:[9.5,56.1,"Dinamarca"], FR:[2.35,46.55,"França"],
  GB:[-2.8,54,"Reino Unido"], GP:[-61.55,16.24,"Guadalupe"], HK:[114.17,22.32,"Hong Kong"],
  IR:[53,32,"Irã"], JP:[137.7,37.8,"Japão"], KE:[37,0.4,"Quênia"],
  KR:[127.8,36.3,"Coreia do Sul"], LV:[24.8,56.9,"Letônia"], NO:[10.5,62,"Noruega"],
  RO:[25,45.9,"Romênia"], RU:[49,55,"Rússia"], US:[-98,39,"Estados Unidos"],
  DE:[10.45,51.17,"Alemanha"], ZA:[25,-29,"África do Sul"], CA:[-107,56,"Canadá"],
  IN:[79,22,"Índia"], MX:[-102,23.6,"México"], NZ:[172,-42,"Nova Zelândia"], SG:[103.82,1.35,"Singapura"],
  AT:[14.12,47.6,"Áustria"], MD:[28.6,47.2,"Moldávia"], IL:[34.85,31.05,"Israel"], PK:[69.35,29.9,"Paquistão"]
};
const types = {
  dados:["Exposição de dados","#b8d3bd"], ransomware:["Ransomware","#ffc0a6"],
  intrusao:["Intrusão ou interrupção","#c8f47b"], terceiros:["Incidente em fornecedor","#a4d0ce"],
  espionagem:["Espionagem","#f2c985"], ddos:["DDoS","#e7dbae"]
};
const aiRoles = {
  autonomo:"Agente sem direção humana para a intrusão",
  orquestrado:"Agentes dirigidos por humanos",
  assistido:"IA usada como apoio",
  indefinido:"Uso de IA confirmado, autonomia indefinida",
  suspeito:"Participação de IA suspeita"
};
const collections = {editorial:"Pesquisa editorial",umd:"Universidade de Maryland",census:"Breach Census"};
const newsSources = [
  ["Cyber Security Brazil","https://www.cybersecbrazil.com.br/"],
  ["The Record","https://therecord.media/"],
  ["BleepingComputer","https://www.bleepingcomputer.com/"],
  ["SecurityWeek","https://www.securityweek.com/"],
  ["Infosecurity Magazine","https://www.infosecurity-magazine.com/"],
  ["g1","https://g1.globo.com/tecnologia/"],
  ["Agência Brasil","https://agenciabrasil.ebc.com.br/"],
  ["The Guardian","https://www.theguardian.com/technology/data-computer-security"],
  ["Hong Kong Free Press","https://hongkongfp.com/"],
  ["France 24","https://www.france24.com/en/"]
];
const referenceSources = [
  ["CERT-EU","https://cert.europa.eu/publications/threat-intelligence/"],
  ["RIA · Estônia","https://www.ria.ee/en/situation-cyberspace-august-2026"],
  ["European Cyber Incident Observatory","https://lab.globaltradealert.org/cyber-incidents"],
  ["KonBriefing","https://www.konbriefing.com/en-topics/cyber-attacks.html"],
  ["Cyber Events Database · Universidade de Maryland","https://dgi.umd.edu/research-impact/publications/cyber-events-database-home"],
  ["Breach Census · notificações públicas (CC BY 4.0)","https://breachcensus.com/developers"],
  ["AI Hacking Incidents · catálogo para pesquisa","https://hackingincidents.ai/incidents/"],
  ["EuRepoC","https://eurepoc.eu/"],
  ["What Was Hacked","https://whatwashacked.com/data-breaches/2026-11"]
];
const pizzaObservations = window.MERIDIANO_PIZZA;
const osint = window.MERIDIANO_OSINT;
const osintIncidentIds = new Set(osint.entries.map(item=>item.incidentId).filter(Boolean));
const zone = "America/Sao_Paulo";
const dayMs = 86400000;
const dayFormat = new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"});
const dateFormat = new Intl.DateTimeFormat("pt-BR",{timeZone:zone,day:"2-digit",month:"short"});
const fullFormat = new Intl.DateTimeFormat("pt-BR",{timeZone:zone,day:"2-digit",month:"short",year:"numeric"});
const timeFormat = new Intl.DateTimeFormat("pt-BR",{timeZone:zone,hour:"2-digit",minute:"2-digit"});
const regionFormat = new Intl.DisplayNames("pt-BR",{type:"region"});
const dayKey = date => {
  const parts = Object.fromEntries(dayFormat.formatToParts(date).map(part => [part.type,part.value]));
  return [parts.year,parts.month,parts.day].join("-");
};
const normalize = value => String(value).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const countryName = code => code ? countries[code]?.[2] || regionFormat.of(code) : "Local não determinado";
const parseRecords = rows => rows.map(([id,when,country,type,title,description,status,source,url,origin,attribution,otherSource,otherUrl,meta={}]) => ({
  id,when,country,type,title,description,status,source,url,origin,attribution,otherSource,otherUrl,
  collection:meta.collection || "editorial",org:meta.org,occurred:meta.occurred,geo:meta.geo,
  ai:meta.ai,evidence:meta.evidence,targets:meta.targets || (country ? [country] : []),
  review:window.MERIDIANO_REVIEWS[id],osint:osintIncidentIds.has(id),
  precise: when.length > 10,
  measured: new Date(when.length > 10 ? when : when + "T12:00:00-03:00")
}));
const editorial = parseRecords(window.MERIDIANO_DATA);
let university = [], censusSnapshot = [], censusLive = [], incidentData = editorial;
let historicalThrough = "", censusStatus = null;
const state = {period:"1m", customRange:null, category:"", ai:false, crossChecked:false, collection:"", query:"", selected:"", showRoutes:true, visible:[], projection:"map", limit:30, news:[], feedStatuses:[]};
const usesAI = item => Boolean(item.ai && item.ai !== "suspeito");
const countryMatches = (item,code) => item.targets.includes(code);
const targetLabel = item => item.targets.map(countryName).join(", ") || "Local não determinado";
const compact = value => normalize(value || "").replace(/[^a-z0-9]+/g," ").trim();
const counterFormat = new Intl.NumberFormat("pt-BR");

function linkKey(value) {
  try {
    const url=new URL(value);
    for (const key of [...url.searchParams.keys()]) if (/^utm_|^(?:fbclid|gclid|trk)$/i.test(key)) url.searchParams.delete(key);
    return url.hostname.replace(/^www\./,"")+url.pathname.replace(/\/$/,"")+url.search+url.hash;
  } catch { return ""; }
}

const shareTarget = (a,b) => a.targets.some(code=>countryMatches(b,code));
const nameMatches = (a,b) => {
  if (!a || !b) return false;
  const left=compact(a), right=compact(b);
  return left.length>=4 && left===right;
};
function rebuildIncidents() {
  const combined=new Map();
  const directLinks=new Map(), notices=new Set();
  for (const item of [...editorial,...university,...censusLive,...censusSnapshot]) {
    if (combined.has(item.id)) continue;
    const url=linkKey(item.url);
    const matching=(url ? directLinks.get(url) : null) || [];
    const knownDuplicate=matching.some(existing=>{
      const sameOrg=nameMatches(existing.org,item.org);
      if (existing.collection===item.collection && !sameOrg) return false;
      return shareTarget(existing,item) && (sameOrg || Math.abs(existing.measured-item.measured)<7*dayMs);
    });
    if (knownDuplicate) continue;
    if (item.collection!=="editorial" && item.org && !/^(unknown|undetermined|at least|multiple|various|anonymous|unnamed|unspecified)\b/i.test(item.org)) {
      const words=compact(item.org).replace(/\b(ltd|limited|llc|corp|inc)\b\s*$/,"").trim();
      if (words.length>=4) {
        const sameCase=editorial.some(existing=>shareTarget(existing,item) && (
          item.occurred && item.occurred===existing.occurred || Math.abs(existing.measured-item.measured)<=7*dayMs
        ) && (nameMatches(existing.org,item.org) || (" "+compact(existing.title)+" ").includes(" "+words+" ")));
        if (sameCase) continue;
        const dailyKey=[item.collection,item.country,dayKey(item.measured),words].join("|");
        if (notices.has(dailyKey)) continue;
        notices.add(dailyKey);
      }
    }
    combined.set(item.id,item);
    if (url) directLinks.set(url,[...matching,item]);
  }
  incidentData=[...combined.values()];
}

function routePairs(items) {
  const results=new Map();
  for (const item of items) {
    if (!item.origin || !countries[item.origin]) continue;
    for (const target of item.targets) {
      if (target!==item.origin && countries[target]) results.set(item.origin+target,{origin:item.origin,target});
    }
  }
  return [...results.values()];
}
const create = (tag,className,label) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (label != null) el.textContent = label;
  return el;
};
function publicLink(label, url) {
  const anchor = create("a","source-link",label);
  try {
    const parsed = new URL(url);
    if ((parsed.protocol==="https:" || parsed.protocol==="http:") && !parsed.username && !parsed.password && !parsed.hostname.endsWith(".onion")) anchor.href=parsed.href;
  } catch { return anchor; }
  anchor.target = "_blank";
  anchor.rel = "noopener noreferrer";
  return anchor;
}
function cutoff(now, period) {
  if (period === "24" || period === "72") return new Date(+now - Number(period)*60*60*1000);
  const [y,m,d] = dayKey(now).split("-").map(Number);
  const month = m - 1 - Number(period[0]);
  const maxDay = new Date(Date.UTC(y,month+1,0)).getUTCDate();
  return new Date(Date.UTC(y,month,Math.min(d,maxDay),3));
}
function getDateRange(now) {
  if (state.customRange) return state.customRange;
  const lastDay=dayKey(now);
  if (state.period==="all") {
    const firstDay=incidentData.reduce((earliest,item)=>{
      const day=item.when.slice(0,10);
      return day<earliest ? day : earliest;
    },lastDay);
    return {firstDay,lastDay,to:now,all:true};
  }
  const from = cutoff(now,state.period);
  return {firstDay:dayKey(from),lastDay,from,to:now,short:state.period==="24" || state.period==="72"};
}
function inPeriod(item, range) {
  const {firstDay,lastDay,from,to,short} = range;
  if (range.all) return item.precise ? item.measured<=to : item.when<=lastDay;
  if (item.precise && from) return item.measured >= from && item.measured <= to;
  const day = item.precise ? dayKey(item.measured) : item.when;
  return (short ? day > firstDay : day >= firstDay) && day <= lastDay;
}
function itemDate(item, full = false) {
  const date = (full ? fullFormat : dateFormat).format(item.measured);
  return item.precise ? date + " · " + timeFormat.format(item.measured) : date;
}
function findVisible(range) {
  const q = normalize(state.query.trim());
  const matches = incidentData.filter(item => {
    if (!inPeriod(item,range) || (state.category && item.type !== state.category)) return false;
    if (state.collection==="osint" ? !item.osint : state.collection && state.collection!==item.collection) return false;
    if (state.ai && !usesAI(item)) return false;
    if (state.crossChecked && !item.review) return false;
    if (!q) return true;
    return normalize([item.title,item.description,item.source,item.status,types[item.type][0],targetLabel(item),countryName(item.origin),aiRoles[item.ai]].join(" ")).includes(q);
  });
  return matches.sort((a,b) => b.measured - a.measured);
}
function incidentDetail(item) {
  const box = byId("incident-body");
  box.replaceChildren();
  box.style.setProperty("--type-color",types[item.type][1]);
  box.append(create("p","incident-label",types[item.type][0] + " · " + item.status));
  box.append(create("h3","",item.title));
  box.append(create("p","",targetLabel(item) + " · " + itemDate(item,true) + (item.precise ? "" : " · horário da divulgação indisponível")));
  box.append(create("p","",item.description));
  if (item.occurred) {
    const occurred=fullFormat.format(new Date(item.occurred+"T12:00:00-03:00"));
    box.append(create("p","","Data da ocorrência registrada em "+occurred+"."));
  }
  if (item.geo==="jurisdiction") box.append(create("p","","A localização indica a jurisdição da notificação."));
  if (item.ai) {
    const evidence=create("div","ai-detail");
    evidence.append(create("strong","",aiRoles[item.ai]),create("div","",item.evidence));
    box.append(evidence);
  }
  if (item.origin) {
    const route = create("div","route-detail");
    const targets=item.targets.filter(code=>code!==item.origin).map(countryName);
    const heading=targets.length ? countryName(item.origin)+" → "+targets.join(", ") : "Vínculo do operador com "+countryName(item.origin);
    route.append(create("strong","",heading),create("div","",item.attribution));
    box.append(route);
  } else box.append(create("p","","Origem geográfica sem atribuição pública suficiente."));
  if (item.review) {
    const review=create("div","cross-note");
    review.append(create("strong","","Cruzamento de fontes"),create("p","",item.review.note));
    box.append(review);
  }
  box.append(create("h4","","Fontes do incidente"));
  const sources=new Map();
  for (const [label,url] of [...item.review?.sources || [],[item.source,item.url],[item.otherSource,item.otherUrl]]) {
    const key=linkKey(url);
    if (key && !sources.has(key)) sources.set(key,[label,url]);
  }
  const links=create("ul");
  for (const [label,url] of sources.values()) {
    const li=create("li");
    li.append(publicLink(label,url));
    links.append(li);
  }
  box.append(links);
  const aliases=item.review?.aliases?.map(alias=>" "+compact(alias)+" ") || [];
  const headlines=state.news.filter(article => {
    return aliases.length && !sources.has(linkKey(article.url)) &&
      Math.abs(new Date(article.when)-item.measured)<=7*dayMs &&
      aliases.some(alias=>(" "+compact(article.title)+" ").includes(alias));
  }).slice(0,4);
  if (headlines.length) {
    box.append(create("h4","","Manchetes possivelmente relacionadas"),create("p","","A busca automática usa o nome da organização e a data da divulgação."));
    const related=create("ul");
    for (const article of headlines) {
      const li=create("li");
      li.append(publicLink(article.source+" · "+article.title,article.url));
      related.append(li);
    }
    box.append(related);
  }
  byId("incident-dialog").showModal();
}
function incidentButton(item) {
  const button = create("button","event");
  button.type = "button";
  button.style.setProperty("--type-color",types[item.type][1]);
  const meta = create("span","event-meta");
  const date = create("time","",itemDate(item));
  date.dateTime = item.when;
  meta.append(create("span","",types[item.type][0]),date);
  const location=item.targets.length>3 ? item.targets.length+" países e territórios" : targetLabel(item);
  const caption=create("span","event-caption",location+" · "+item.source+(item.origin ? " · Atribuição" : ""));
  if (item.ai) caption.append(create("span","ai-tag",usesAI(item) ? " · Uso de IA" : " · Indício de IA"));
  if (item.review) caption.append(create("span","cross-tag"," · Fontes cruzadas"));
  button.append(meta,create("span","event-title",item.title),caption);
  button.addEventListener("click",() => incidentDetail(item));
  return button;
}
function renderTimeline(resetScroll = true) {
  const timeline = byId("timeline");
  if (resetScroll) timeline.scrollTop = 0;
  timeline.replaceChildren();
  const list = state.selected ? state.visible.filter(item => countryMatches(item,state.selected)) : state.visible;
  byId("country-filter").hidden = !state.selected;
  byId("selected-country").textContent = state.selected ? countryName(state.selected)+" · "+counterFormat.format(list.length)+" no período" : "";
  if (!list.length) {
    timeline.append(create("p","empty","Nenhum incidente da base corresponde a este recorte. Escolha outro período ou ajuste os filtros."));
    return;
  }
  for (const item of list.slice(0,state.limit)) timeline.append(incidentButton(item));
  if (list.length > state.limit) {
    const more = create("button","more","Mostrar mais incidentes");
    more.type = "button";
    more.addEventListener("click",() => { state.limit += 30; renderTimeline(false); });
    timeline.append(more);
  }
}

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
routeCanvas.setAttribute("aria-hidden","true");
canvas.after(routeCanvas);
const points = new Map();
let land, borders, projection, mapSize = [0,0], mapScale = 1, drag;
const initialRotation = [29,-16];
let pan = [0,0], rotate = [...initialRotation], frame = 0, routeFrame = 0;
let tooltipMarker, tooltipTimer;
let routeRecords, routeGeometry = [];
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let spinEnabled = !reducedMotion.matches;
let spinFrame=0, spinClock=0, spinSuspendedUntil=0;
const globeGrid = d3.geoGraticule().step([15,15])();
const dotTile = document.createElement("canvas");
dotTile.width = dotTile.height = 5;
const dotContext = dotTile.getContext("2d");
dotContext.fillStyle = "#d7f6933b";
dotContext.fillRect(2,2,1,1);

function displayPoint(lonLat) {
  if (state.projection === "globe") {
    const center = [-rotate[0],-rotate[1]];
    if (d3.geoDistance(center,lonLat) > Math.PI/2 - 0.018) return null;
  }
  return projection(lonLat);
}
function pathShape(context, feature, fill, stroke, width = 1) {
  context.beginPath();
  d3.geoPath(projection,context)(feature);
  if (fill) { context.fillStyle = fill; context.fill(); }
  if (stroke) { context.strokeStyle = stroke; context.lineWidth = width; context.stroke(); }
}
function paintGlobe(context,sphere) {
  const [x,y] = projection.translate();
  const radius = projection.scale();
  const halo = context.createRadialGradient(x,y,radius*.91,x,y,radius*1.135);
  halo.addColorStop(0,"#9bea4700");
  halo.addColorStop(.4,"#b6ef5459");
  halo.addColorStop(.65,"#638c252b");
  halo.addColorStop(1,"#638c2500");
  context.fillStyle=halo;
  context.fillRect(x-radius*1.15,y-radius*1.15,radius*2.3,radius*2.3);

  const ocean=context.createRadialGradient(x-radius*.33,y-radius*.48,0,x,y,radius);
  ocean.addColorStop(0,"#293527");
  ocean.addColorStop(.58,"#171f16");
  ocean.addColorStop(1,"#0b110b");
  pathShape(context,sphere,ocean,null);
  if (land) {
    const surface=context.createLinearGradient(x-radius*.6,y-radius,x+radius*.65,y+radius);
    surface.addColorStop(0,"#587046");
    surface.addColorStop(.58,"#35482c");
    surface.addColorStop(1,"#202d1a");
    context.beginPath();
    d3.geoPath(projection,context)(land);
    context.fillStyle=surface;
    context.fill();
    const pattern=context.createPattern(dotTile,"repeat");
    if (pattern) { context.fillStyle=pattern; context.fill(); }
    context.strokeStyle="#c4ec8fa2";
    context.lineWidth=.75;
    context.stroke();
  }
  pathShape(context,globeGrid,null,"#abc58653",.65);
  if (borders) pathShape(context,borders,null,"#bedf8c66",.65);
  pathShape(context,sphere,null,"#ccf687aa",1.15);
}
function paintMap() {
  frame = 0;
  const {width,height} = stage.getBoundingClientRect();
  if (width < 1 || height < 1 || !window.d3) return;
  const pixelRatio = Math.min(devicePixelRatio || 1,2);
  const bw = Math.round(width * pixelRatio), bh = Math.round(height * pixelRatio);
  if (canvas.width !== bw || canvas.height !== bh) {
    canvas.width = routeCanvas.width = bw;
    canvas.height = routeCanvas.height = bh;
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0);
  ctx.clearRect(0,0,width,height);
  const sphere = {type:"Sphere"};
  projection = state.projection === "globe"
    ? d3.geoOrthographic().rotate(rotate).scale(Math.min(width,height)*.455*mapScale).translate([width/2,height/2]).precision(.5)
    : d3.geoNaturalEarth1().fitExtent([[13,17],[width-13,height-17]],sphere).precision(.45);
  if (state.projection === "map") {
    const natural = projection.translate();
    projection.translate([natural[0]+pan[0],natural[1]+pan[1]]).scale(projection.scale()*mapScale);
  }
  mapSize = [width,height];
  if (state.projection==="globe") {
    paintGlobe(ctx,sphere);
  } else {
    const ocean = ctx.createRadialGradient(width*.48,height*.44,10,width*.48,height*.47,Math.max(width,height)*.62);
    ocean.addColorStop(0,"#212b20");
    ocean.addColorStop(1,"#131a14");
    ctx.fillStyle = "#0d110e";
    ctx.fillRect(0,0,width,height);
    pathShape(ctx,sphere,ocean,"#36472d");
    pathShape(ctx,globeGrid,null,"#445539",.55);
    if (land) {
      pathShape(ctx,land,"#32422e","#71865d",.75);
      if (borders) pathShape(ctx,borders,null,"#546c47",.65);
    }
  }
  positionMarkers(ctx,width,height);
  renderRoutes();
}
function queuePaint() {
  if (!frame) frame = requestAnimationFrame(paintMap);
}
function tickSpin(time) {
  spinFrame=0;
  if (mapPanel.hidden || !spinEnabled || state.projection!=="globe" || document.hidden || !land) return;
  if (time-spinClock>=32) {
    if (spinClock && !drag && tooltip.hidden && time>=spinSuspendedUntil) {
      const advance=Math.min(time-spinClock,120)*.006;
      rotate=[(rotate[0]+advance+180)%360-180,rotate[1]];
      queuePaint();
    }
    spinClock=time;
  }
  spinFrame=requestAnimationFrame(tickSpin);
}
function updateSpin() {
  const control=byId("map-spin");
  const label=spinEnabled ? "Pausar rotação" : "Girar globo";
  control.hidden=state.projection!=="globe";
  control.textContent=spinEnabled ? "Ⅱ" : "▷";
  control.title=label;
  control.setAttribute("aria-label",label);
  control.setAttribute("aria-pressed",String(spinEnabled));
  if (spinFrame) cancelAnimationFrame(spinFrame);
  spinFrame=0;
  spinClock=0;
  if (!mapPanel.hidden && !control.hidden && spinEnabled && !document.hidden && land) spinFrame=requestAnimationFrame(tickSpin);
}
function renderRoutes() {
  if (routeFrame) cancelAnimationFrame(routeFrame);
  routeFrame = 0;
  if (mapPanel.hidden) return;
  const ctx = routeCanvas.getContext("2d");
  const [w,h] = mapSize;
  const factor = Math.min(devicePixelRatio || 1,2);
  ctx.setTransform(factor,0,0,factor,0,0);
  ctx.clearRect(0,0,w,h);
  if (!state.showRoutes || !projection || document.hidden) return;
  if (routeRecords!==state.visible) {
    routeRecords=state.visible;
    routeGeometry=routePairs(routeRecords).map(({origin,target}) => {
      const a=countries[origin].slice(0,2), b=countries[target].slice(0,2);
      const interpolate=d3.geoInterpolate(a,b);
      return {interpolate,a,feature:{type:"LineString",coordinates:Array.from({length:41},(_,k)=>interpolate(k/40))}};
    });
  }
  if (!routeGeometry.length) return;
  function render(t) {
    routeFrame = 0;
    ctx.clearRect(0,0,w,h);
    for (const {a,feature,interpolate} of routeGeometry) {
      pathShape(ctx,feature,null,"#e9873742",3.8);
      ctx.setLineDash([4,5]);
      pathShape(ctx,feature,null,"#ffcb8de0",1.4);
      ctx.setLineDash([]);
      const origin = displayPoint(a);
      if (origin) {
        ctx.beginPath();
        ctx.arc(...origin,4,0,Math.PI*2);
        ctx.strokeStyle="#ffc484";
        ctx.lineWidth=1.5;
        ctx.stroke();
      }
      const progress = reducedMotion.matches ? .65 : .15 + .74 * ((t / 2700) % 1);
      const arrow = displayPoint(interpolate(progress)), before = displayPoint(interpolate(progress-.015));
      if (!arrow || !before || Math.abs(arrow[0]-before[0])>w/2) continue;
      const angle = Math.atan2(arrow[1]-before[1],arrow[0]-before[0]);
      ctx.save();
      ctx.translate(...arrow);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(5,0);
      ctx.lineTo(-4,-3.5);
      ctx.lineTo(-2,0);
      ctx.lineTo(-4,3.5);
      ctx.closePath();
      ctx.fillStyle="#ffd19f";
      ctx.fill();
      ctx.restore();
    }
    if (!reducedMotion.matches) routeFrame = requestAnimationFrame(render);
  }
  render(performance.now());
}
function mapDocuments(range) {
  if (!byId("map-documents-period").checked || range.all) return osint.entries;
  return osint.entries.filter(item=>item.date && inPeriod({when:item.date},range));
}
const unlocatedCases = () => state.visible.filter(item=>!item.targets.some(code=>countries[code]));

function openMapData(title) {
  byId("map-data-title").textContent=title;
  const body=byId("map-data-body");
  body.replaceChildren();
  if (!mapDataDialog.open) mapDataDialog.showModal();
  return body;
}
function showMapDocuments(documents, code) {
  const body=openMapData(code ? "Fontes OSINT · "+osint.regions[code] : "Documentos no mapa");
  body.append(create("p","","Os documentos aparecem pelo local da fonte, com comunicados, investigações, estatísticas e boletins. Os casos documentados têm ficha própria."));
  if (!documents.length) body.append(create("p","empty","Nenhum documento neste recorte."));
  for (const item of [...documents].sort((a,b)=>(b.date || "").localeCompare(a.date || ""))) {
    const card=create("article","map-document");
    const date=item.date ? fullFormat.format(new Date(item.date+"T12:00:00-03:00")) : "Sem data informada";
    card.append(create("p","map-document-meta",[osint.regions[item.region],osint.types[item.type],date].join(" · ")));
    card.append(create("h3","",item.title),create("p","",item.summary));
    for (const [label,url,language] of item.links) card.append(publicLink(label+" ("+language+")",url));
    const incident=editorial.find(record=>record.id===item.incidentId);
    if (incident) {
      const button=create("button","button map-case-link","Abrir caso relacionado");
      button.type="button";
      button.addEventListener("click",()=>incidentDetail(incident));
      card.append(button);
    }
    body.append(card);
  }
}
function showMapCases(items, code) {
  const body=openMapData(code ? "Casos · "+countryName(code) : "Casos sem ponto no mapa");
  if (!code) body.append(create("p","","Casos do período e dos filtros ativos cuja localização não pode ser exibida na cartografia."));
  if (!items.length) { body.append(create("p","empty","Nenhum caso neste recorte.")); return; }
  const list=create("div","map-case-list");
  const more=create("button","more","Mostrar mais casos");
  more.type="button";
  let next=0;
  function addPage() {
    const page=items.slice(next,next+25);
    list.append(...page.map(incidentButton));
    next+=page.length;
    more.hidden=next>=items.length;
  }
  more.addEventListener("click",addPage);
  body.append(list,more);
  addPage();
}
function showCountryCases(code,items,marker,label) {
  if (mapDialog.open) { hideTooltip(); showMapCases(items,code); return; }
  state.selected=state.selected===code ? "" : code;
  state.limit=30;
  for (const {code:other,kind,marker:button} of points.values()) {
    if (kind!=="case") continue;
    button.classList.toggle("active",other===state.selected);
    button.setAttribute("aria-pressed",String(other===state.selected));
  }
  showTooltip(marker,label,items,"case",true);
  renderTimeline();
}
function addMapMarker(code,items,kind) {
  const documents=kind==="document";
  const quantity=counterFormat.format(items.length);
  const label=documents
    ? osint.regions[code]+", "+quantity+(items.length===1 ? " documento OSINT" : " documentos OSINT")
    : countryName(code)+", "+quantity+(items.length===1 ? " caso" : " casos");
  const marker=create("button","marker");
  marker.type="button";
  marker.dataset.kind=kind;
  marker.setAttribute("aria-label",label);
  if (!documents) {
    marker.setAttribute("aria-pressed",String(state.selected===code));
    marker.classList.toggle("active",state.selected===code);
    if (items.some(usesAI)) marker.dataset.ai="";
  }
  if (items.length>1 || documents) marker.dataset.count=items.length;
  if (items.length>=100) marker.dataset.countLong="";
  marker.append(create("span","",marker.dataset.count ? quantity : ""));
  marker.addEventListener("pointermove",event=>{
    if (event.pointerType!=="touch" && tooltipMarker!==marker) showTooltip(marker,label,items,kind);
  });
  marker.addEventListener("pointerleave",()=>{
    if (tooltipMarker===marker && !marker.matches(":focus-visible")) hideTooltip();
  });
  marker.addEventListener("focus",()=>{
    if (marker.matches(":focus-visible")) showTooltip(marker,label,items,kind);
  });
  marker.addEventListener("blur",()=>{if (tooltipMarker===marker) hideTooltip();});
  marker.addEventListener("click",()=>{
    if (documents) { hideTooltip(); showMapDocuments(items,code); return; }
    showCountryCases(code,items,marker,label);
  });
  markerLayer.append(marker);
  points.set(kind+code,{code,kind,marker});
}
function buildMarkers(range = getDateRange(new Date())) {
  hideTooltip();
  markerLayer.replaceChildren();
  points.clear();
  const caseGroups=new Map(), documentGroups=new Map();
  for (const item of state.visible) {
    for (const code of item.targets) {
      if (!countries[code]) continue;
      if (!caseGroups.has(code)) caseGroups.set(code,[]);
      caseGroups.get(code).push(item);
    }
  }
  const documents=mapDocuments(range);
  for (const item of documents) {
    if (!documentGroups.has(item.region)) documentGroups.set(item.region,[]);
    documentGroups.get(item.region).push(item);
  }
  for (const [code,items] of caseGroups) addMapMarker(code,items,"case");
  for (const [code,items] of documentGroups) {
    if (countries[code]) addMapMarker(code,items,"document");
  }
  const unlocated=unlocatedCases().length;
  const located=state.visible.length-unlocated;
  const documentScope=byId("map-documents-period").checked && !range.all ? " do período" : " do acervo";
  byId("map-layer-counts").textContent=counterFormat.format(located)+" com localização · "+counterFormat.format(documents.length)+" documentos"+documentScope;
  byId("map-list-documents").textContent="Documentos OSINT ("+counterFormat.format(documents.length)+")";
  byId("map-list-unlocated").textContent="Casos sem ponto no mapa ("+counterFormat.format(unlocated)+")";
  queuePaint();
}
function positionMarkers(ctx,w,h) {
  const displayed = [];
  for (const {code,marker} of points.values()) {
    const p = displayPoint(countries[code].slice(0,2));
    marker.hidden = !p || p[0]<5 || p[1]<5 || p[0]>w-5 || p[1]>h-5;
    if (!marker.hidden) displayed.push({marker,base:p,x:p[0],y:p[1]});
  }
  for (let round=0;round<7;round++) {
    for (let i=0;i<displayed.length;i++) {
      for (let j=i+1;j<displayed.length;j++) {
        const a=displayed[i],b=displayed[j];
        const dx=b.x-a.x || .1, dy=b.y-a.y;
        const dist=Math.hypot(dx,dy);
        const gap=a.marker.hasAttribute("data-count-long") || b.marker.hasAttribute("data-count-long") ? 30 : a.marker.dataset.count && b.marker.dataset.count ? 25 : 20;
        if (dist>=gap) continue;
        const push=(gap-dist)*.22;
        a.x-=dx/dist*push; a.y-=dy/dist*push;
        b.x+=dx/dist*push; b.y+=dy/dist*push;
      }
    }
  }
  for (const {marker,base,x,y} of displayed) {
    marker.style.left=Math.max(10,Math.min(w-10,x))+"px";
    marker.style.top=Math.max(10,Math.min(h-10,y))+"px";
    if (Math.hypot(x-base[0],y-base[1])>4) {
      ctx.beginPath();
      ctx.moveTo(...base);
      ctx.lineTo(x,y);
      ctx.strokeStyle="#a9bd8d8c";
      ctx.lineWidth=1;
      ctx.stroke();
    }
  }
}
function showTooltip(marker,label,items,kind,dismiss=false) {
  clearTimeout(tooltipTimer);
  tooltipMarker=marker;
  tooltip.replaceChildren(create("strong","",label));
  const list = create("ul");
  const ranked=kind==="document" ? items : [...items].sort((a,b)=>Number(usesAI(b))-Number(usesAI(a)) || Number(b.collection==="editorial")-Number(a.collection==="editorial"));
  for (const item of ranked.slice(0,3)) list.append(create("li","",item.title));
  tooltip.append(list);
  if (items.length>3) tooltip.append(create("small","","+"+(items.length-3)+(kind==="document" ? " documentos" : " casos")));
  tooltip.hidden = false;
  const markerBox = marker.getBoundingClientRect(), stageBox = stage.getBoundingClientRect();
  tooltip.style.left=Math.max(8,Math.min(stageBox.width-tooltip.offsetWidth-8,markerBox.left-stageBox.left+24))+"px";
  const y=markerBox.top-stageBox.top;
  tooltip.style.top=Math.max(8,y+tooltip.offsetHeight+10>stageBox.height ? y-tooltip.offsetHeight-7 : y+10)+"px";
  if (dismiss) tooltipTimer=setTimeout(hideTooltip,2600);
}
function hideTooltip() { clearTimeout(tooltipTimer); tooltipMarker=null; tooltip.hidden=true; }
function changeProjection(value) {
  state.projection = value;
  stage.dataset.projection=value;
  byId("view-world").setAttribute("aria-pressed",String(value==="map"));
  byId("view-globe").setAttribute("aria-pressed",String(value==="globe"));
  resetMap();
  updateSpin();
}
function showIncidentMap(show) {
  mapPanel.hidden=!show;
  byId("telemetry-view").hidden=show;
  byId("map-telemetry").setAttribute("aria-pressed",String(!show));
  byId("map-incidents").setAttribute("aria-pressed",String(show));
  byId("radar-map-heading").textContent=show ? "Mapa de incidentes" : "Detecções ao vivo";
  byId("radar-map-description").textContent=show ? "Casos do período e fontes OSINT" : "Telemetria dos produtos da Kaspersky";
  if (show) buildMarkers();
  else { hideTooltip(); renderRoutes(); }
  updateSpin();
}
function resetMap() { mapScale=1; pan=[0,0]; rotate=[...initialRotation]; spinSuspendedUntil=performance.now()+700; hideTooltip(); queuePaint(); }
function zoom(amount) { mapScale=Math.max(.85,Math.min(4,mapScale*amount)); spinSuspendedUntil=performance.now()+3500; hideTooltip(); queuePaint(); }
function setMapExpanded(expanded) {
  const button=byId("map-expand");
  const label=expanded ? "Voltar ao painel" : "Ampliar visualização";
  button.title=label;
  button.setAttribute("aria-label",label);
  button.setAttribute("aria-expanded",String(expanded));
  button.textContent=expanded ? "×" : "⛶";
  hideTooltip();
  if (expanded) {
    mapDialog.append(mapPanel);
    mapDialog.showModal();
  } else mapSlot.after(mapPanel);
  button.focus({preventScroll:true});
  queuePaint();
}
function sourceDialog() {
  const body=byId("source-body");
  body.replaceChildren();
  body.append(create("p","","A cobertura reúne incidentes de divulgação pública. Ela depende das fontes consultadas e da disponibilidade de informações sobre cada caso."));
  body.append(create("p","","As rotas ligam o vínculo geográfico atribuído ao país afetado. As fichas identificam a fonte da atribuição e distinguem o alvo, a sede informada e a jurisdição da notificação. Uma campanha pode ter mais de um país afetado."));
  body.append(create("p","","O histórico usa a data de divulgação registrada pela Universidade de Maryland. O Breach Census traz as notificações mais recentes de seus registros públicos, com forte cobertura dos Estados Unidos. O CiberMeridiano consulta esse feed ao abrir e enquanto o painel está ativo. A edição de novembro da base acadêmica cobre divulgações até outubro."));
  body.append(create("p","","O intervalo personalizado inclui os dois dias selecionados no horário de Brasília. Casos com data sem hora entram em 24h ou 72h quando a data é posterior ao início da janela. As fichas mostram a data da ocorrência quando conhecida."));
  body.append(create("p","","O filtro de IA inclui uso de IA relatado pela fonte em qualquer etapa. Casos com participação apenas suspeita aparecem na lista geral e indicam a incerteza na ficha."));
  body.append(create("p","","Casos apurados em documentos OSINT fazem parte dos totais. Relatórios que descrevem uma campanha ou vários episódios conjuntamente entram como um registro. Estatísticas e alegações em apuração ficam disponíveis no acervo."));
  body.append(create("p","","No mapa de incidentes, círculos indicam o local do caso ou da notificação quando informado. Marcadores quadrados agrupam documentos pelo local da fonte. A lista de casos sem ponto reúne os registros sem localização mapeável."));
  body.append(create("h4","","Cruzamento de fontes"),create("p","","As fichas marcadas com Fontes cruzadas comparam ao menos duas publicações sobre o mesmo caso e registram o que convergiram em relatar e o que segue em aberto. Uma reportagem pode se apoiar no mesmo comunicado, o que não constitui uma segunda confirmação independente."));
  body.append(create("h4","","Feeds consultados automaticamente"));
  const feeds=create("ul");
  for (const [name,url] of newsSources) {
    const li=create("li");
    li.append(publicLink(name,url));
    const current=state.feedStatuses.find(feed=>feed.name===name);
    if (current) li.append(document.createTextNode(current.available ? " · disponível" : " · indisponível na última consulta"));
    feeds.append(li);
  }
  body.append(feeds,create("h4","","Observatórios e referências"));
  const references=create("ul");
  for (const [name,url] of referenceSources) {
    const li=create("li");
    li.append(publicLink(name,url));
    references.append(li);
  }
  body.append(references,create("h4","","Mapa de detecções da Kaspersky"));
  body.append(create("p","","O mapa da Kaspersky mostra detecções registradas por seus produtos, incluindo malware, tráfego suspeito e ransomware."));
  body.append(publicLink("Abrir mapa mundial da Kaspersky","https://cybermap.kaspersky.com/br"),publicLink("Ver fontes das detecções","https://cybermap.kaspersky.com/en/subsystems"));
  body.append(create("p","","Cartografia Natural Earth, distribuída por World Atlas. Códigos e pontos de referência dos países via mledoze/countries."),publicLink("Dados geográficos e licença","https://github.com/mledoze/countries"));
  const osintLink=create("a","source-link","Consultar os documentos OSINT");
  osintLink.href="/osint";
  body.append(osintLink);
  byId("source-dialog").showModal();
}
function renderNews() {
  const box=byId("news-body");
  box.replaceChildren(create("p","","Manchetes de veículos generalistas e especializados, selecionadas automaticamente por termos de cibersegurança. As fichas no mapa passam por revisão editorial ou vêm de bases de incidentes."));
  const range=getDateRange(new Date());
  const entries=state.news.filter(item=>inPeriod({precise:true,measured:new Date(item.when)},range));
  if (!entries.length) box.append(create("p","",state.feedStatuses.some(feed=>feed.available) ? "Nenhuma manchete disponível dos feeds no período selecionado." : "Feeds indisponíveis no momento."));
  const list=create("ul");
  for (const item of entries) {
    const li=create("li");
    li.append(publicLink(item.title,item.url),create("div","",item.source+" · "+itemDate({precise:true,measured:new Date(item.when)},true)));
    list.append(li);
  }
  box.append(list);
}
function renderSignal() {
  const record=pizzaObservations[Number(byId("signal-date").value)];
  const {date,note,status,time,peak,usual,z,source,url}=record;
  const reading=byId("signal-reading");
  const meta=create("p","signal-status",status+(time ? " · "+time+" em Arlington" : ""));
  reading.replaceChildren(meta,create("p","signal-note",note));
  if (peak !== undefined) {
    const chart=create("div","signal-activity");
    for (const [label,value] of [["Pico observado",peak],["Movimento habitual",usual]]) {
      const row=create("div","signal-bar");
      const meter=create("meter");
      meter.min=0;
      meter.max=100;
      meter.value=value;
      meter.setAttribute("aria-label",label);
      row.append(create("span","",label),meter,create("strong","",counterFormat.format(value)));
      chart.append(row);
    }
    reading.append(chart,create("p","signal-scale","Escala do rastreador de 0 a 100 · "+counterFormat.format(z)+" desvios-padrão acima do habitual."));
  }
  reading.append(publicLink(source+" ↗",url));

  const country=byId("signal-country").value;
  const span=Number(byId("signal-window").value);
  const box=byId("signal-result");
  const anchor=new Date(date+"T12:00:00-03:00");
  const days=Array.from({length:span*2+1},(_,index)=>dayKey(new Date(+anchor+(index-span)*dayMs)));
  const today=dayKey(new Date());
  const grouped=new Map(days.map(day=>[day,[]]));
  for (const item of incidentData) {
    if (country && !countryMatches(item,country)) continue;
    const day=item.precise ? dayKey(item.measured) : item.when;
    if (day<=today) grouped.get(day)?.push(item);
  }
  const events=[...grouped.values()].flat().sort((a,b)=>b.measured-a.measured);
  const counts=create("div","signal-days");
  for (const day of days) {
    const cell=create("div",day===date ? "signal-day current" : "signal-day");
    const label=dateFormat.format(new Date(day+"T12:00:00-03:00"));
    const count=day>today ? "—" : counterFormat.format(grouped.get(day).length);
    cell.append(create("span","",label),create("strong","",count));
    counts.append(cell);
  }
  box.replaceChildren(counts);
  if (days.at(-1)>today) box.append(create("p","signal-scale","O traço indica um dia futuro."));
  if (!events.length) { box.append(create("p","signal-scale","Nenhuma divulgação catalogada nessa janela.")); return; }
  const list=create("ul","signal-result-list");
  for (const item of events.slice(0,8)) {
    const li=create("li");
    const button=create("button","signal-case",item.title);
    button.type="button";
    button.addEventListener("click",()=>incidentDetail(item));
    li.append(create("span","",itemDate(item)+" · "+targetLabel(item)),button);
    list.append(li);
  }
  box.append(list);
  if (events.length>8) box.append(create("p","signal-scale","Exibindo os 8 mais recentes de "+counterFormat.format(events.length)+" registros."));
}
async function syncNews() {
  try {
    const result=await fetch("./api/news",{cache:"no-cache"});
    if (!result.ok) throw new Error("Feeds indisponíveis");
    const {news,statuses}=await result.json();
    state.news=news;
    state.feedStatuses=statuses;
    const current=statuses.some(feed=>feed.available);
    byId("sync-label").textContent=current ? "Manchetes atualizadas" : "Feeds indisponíveis";
    byId("sync-label").parentElement.dataset.live=String(current);
    if (byId("news-dialog").open) renderNews();
  } catch {
    byId("sync-label").textContent="Base editorial";
    byId("sync-label").parentElement.dataset.live="false";
  }
}
function renderCoverage() {
  const counts = new Map();
  for (const item of state.visible) counts.set(item.collection,(counts.get(item.collection)||0)+1);
  const sources=[...counts].map(([name,total])=>counterFormat.format(total)+" "+collections[name]);
  const fromDocuments=state.visible.filter(item=>item.osint).length;
  const latest = censusStatus?.newest ? fullFormat.format(new Date(censusStatus.newest+"T12:00:00-03:00")) : "";
  const censusNote=latest
    ? "Breach Census "+(censusStatus.mode==="live" ? "consultado" : "em cache")+", último registro "+latest+"."
    : historicalThrough ? "Atualizando notificações recentes…" : "Carregando bases de incidentes…";
  const documentsNote=fromDocuments ? counterFormat.format(fromDocuments)+" com documentos OSINT vinculados" : "";
  byId("coverage-status").textContent = [sources.join(" · "),documentsNote,censusNote].filter(Boolean).join(". ");
  const aiCases=state.visible.filter(usesAI);
  const links = new Set(aiCases.map(item=>item.origin).filter(Boolean));
  const aiNote=byId("ai-origins");
  aiNote.hidden=!state.ai || !aiCases.length;
  aiNote.textContent=links.size
    ? "Vínculos geográficos citados neste filtro: "+[...links].map(countryName).sort().join(", ")+". Para os demais casos, consulte a evidência na ficha."
    : "Nenhum vínculo geográfico de autoria foi identificado neste filtro.";
}
async function getJson(path) {
  const response=await fetch(path);
  if (!response.ok) throw new Error("Fonte indisponível");
  return response.json();
}
async function loadDatasets() {
  const [history,snapshot]=await Promise.allSettled([getJson("./historico.json"),getJson("./recentes.json")]);
  if (history.status==="fulfilled") {
    for (const [code,position] of Object.entries(history.value.places)) {
      if (!countries[code]) countries[code]=position;
    }
    historicalThrough=history.value.through;
    university=parseRecords(history.value.entries);
  }
  if (snapshot.status==="fulfilled") {
    censusSnapshot=parseRecords(snapshot.value.entries);
    if (!censusStatus) censusStatus=snapshot.value;
  }
  rebuildIncidents();
  render();
  renderSignal();
  syncConfirmed();
}
async function syncConfirmed() {
  try {
    const payload=await getJson("./api/incidents");
    const before=censusLive.map(item=>item.id).join(",");
    const next=payload.mode==="live" ? parseRecords(payload.entries) : [];
    if (payload.mode==="live") censusLive=next;
    censusStatus=payload;
    if (payload.mode==="live" && before!==next.map(item=>item.id).join(",")) {
      rebuildIncidents();
      render();
      renderSignal();
    } else renderCoverage();
  } catch {
    if (censusStatus) censusStatus={...censusStatus,mode:"snapshot"};
    renderCoverage();
  }
}
function render() {
  const now=new Date(), range=getDateRange(now);
  state.visible=findVisible(range);
  if (state.selected && !state.visible.some(item=>countryMatches(item,state.selected))) state.selected="";
  byId("stat-count").textContent=counterFormat.format(state.visible.length);
  byId("stat-countries").textContent=counterFormat.format(new Set(state.visible.flatMap(item=>item.targets)).size);
  byId("stat-routes").textContent=counterFormat.format(routePairs(state.visible).length);
  byId("stat-ai").textContent=counterFormat.format(state.visible.filter(usesAI).length);
  const formatDay = day => fullFormat.format(new Date(day+"T12:00:00-03:00"));
  const dates = range.firstDay===range.lastDay ? formatDay(range.firstDay) : formatDay(range.firstDay)+" a "+formatDay(range.lastDay);
  byId("date-range").textContent="Divulgações de "+dates;
  byId("start-date").max=byId("end-date").max=dayKey(now);
  renderCoverage();
  renderTimeline();
  if (!mapPanel.hidden) buildMarkers(range);
}
function selectPeriod(period, customRange = null) {
  state.period=period;
  state.customRange=customRange;
  for (const button of document.querySelectorAll("[data-window]")) {
    button.setAttribute("aria-pressed",String(button.dataset.window===period));
  }
  state.limit=30;
  render();
}
function bindDateFilter() {
  const form=byId("date-filter"), start=byId("start-date"), end=byId("end-date"), error=byId("date-error");
  function clearError() {
    error.hidden=true;
    start.removeAttribute("aria-invalid");
    end.removeAttribute("aria-invalid");
  }
  function showError(field, message) {
    error.textContent=message;
    error.hidden=false;
    field.setAttribute("aria-invalid","true");
    field.focus();
  }
  form.addEventListener("input",clearError);
  form.addEventListener("submit",event=>{
    event.preventDefault();
    clearError();
    const firstDay=start.value, lastDay=end.value, today=dayKey(new Date());
    if (!firstDay || !lastDay) return showError(firstDay ? end : start,"Preencha as datas de início e fim.");
    if (firstDay>today || lastDay>today) return showError(firstDay>today ? start : end,"Selecione datas até hoje.");
    if (lastDay<firstDay) return showError(end,"A data final deve ser igual ou posterior à inicial.");
    selectPeriod("",{firstDay,lastDay});
  });
  for (const button of document.querySelectorAll("[data-window]")) button.addEventListener("click",()=>{
    form.reset();
    clearError();
    selectPeriod(button.dataset.window);
  });
}
function bind() {
  for (const [code,[name]] of Object.entries(types)) byId("category").append(new Option(name,code));
  bindDateFilter();
  byId("category").addEventListener("change",event=>{state.category=event.target.value;state.limit=30;render();});
  byId("ai-filter").addEventListener("change",event=>{state.ai=event.target.checked;state.limit=30;render();});
  byId("cross-filter").addEventListener("change",event=>{state.crossChecked=event.target.checked;state.limit=30;render();});
  byId("collection").addEventListener("change",event=>{state.collection=event.target.value;state.limit=30;render();});
  byId("search").addEventListener("input",event=>{state.query=event.target.value;state.limit=30;render();});
  byId("clear-country").addEventListener("click",()=>{state.selected="";state.limit=30;render();});
  byId("show-routes").addEventListener("change",event=>{state.showRoutes=event.target.checked;renderRoutes();});
  byId("map-documents-period").addEventListener("change",()=>buildMarkers());
  byId("map-list-documents").addEventListener("click",()=>showMapDocuments(mapDocuments(getDateRange(new Date()))));
  byId("map-list-unlocated").addEventListener("click",()=>showMapCases(unlocatedCases()));
  byId("map-telemetry").addEventListener("click",()=>showIncidentMap(false));
  byId("map-incidents").addEventListener("click",()=>showIncidentMap(true));
  byId("map-in").addEventListener("click",()=>zoom(1.32));
  byId("map-out").addEventListener("click",()=>zoom(1/1.32));
  byId("map-reset").addEventListener("click",resetMap);
  byId("view-world").addEventListener("click",()=>changeProjection("map"));
  byId("view-globe").addEventListener("click",()=>changeProjection("globe"));
  byId("map-spin").addEventListener("click",()=>{spinEnabled=!spinEnabled;updateSpin();});
  byId("map-expand").addEventListener("click",()=>{if (mapDialog.open) mapDialog.close(); else setMapExpanded(true);});
  mapDialog.addEventListener("close",()=>setMapExpanded(false));
  byId("sources-button").addEventListener("click",sourceDialog);
  byId("news-button").addEventListener("click",()=>{renderNews();byId("news-dialog").showModal();});
  pizzaObservations.forEach(({date,status},index)=>{
    const label=fullFormat.format(new Date(date+"T12:00:00-03:00"))+" · "+status;
    byId("signal-date").append(new Option(label,index));
  });
  for (const id of ["signal-date","signal-country","signal-window"]) byId(id).addEventListener("change",renderSignal);
  renderSignal();
  canvas.addEventListener("pointerdown",event=>{
    hideTooltip();
    canvas.setPointerCapture(event.pointerId);
    drag={id:event.pointerId,x:event.clientX,y:event.clientY};
  });
  canvas.addEventListener("pointermove",event=>{
    if (drag?.id!==event.pointerId) return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    drag.x=event.clientX; drag.y=event.clientY;
    if (state.projection==="globe") {
      const sensitivity=90/(Math.min(...mapSize)*.445*mapScale);
      rotate=[rotate[0]+dx*sensitivity,Math.max(-89,Math.min(89,rotate[1]-dy*sensitivity))];
    } else {
      pan=[Math.max(-mapSize[0]*mapScale,Math.min(mapSize[0]*mapScale,pan[0]+dx)),Math.max(-mapSize[1]*mapScale,Math.min(mapSize[1]*mapScale,pan[1]+dy))];
    }
    queuePaint();
  });
  canvas.addEventListener("lostpointercapture",()=>{drag=null;spinSuspendedUntil=performance.now()+3500;});
  canvas.addEventListener("wheel",event=>{
    if (!event.ctrlKey) return;
    event.preventDefault();
    zoom(event.deltaY<0 ? 1.13 : 1/1.13);
  },{passive:false});
  document.addEventListener("keydown",event=>{if (event.key==="Escape") hideTooltip();});
  document.addEventListener("visibilitychange",()=>{
    if (document.hidden) renderRoutes();
    else { render(); syncNews(); syncConfirmed(); }
    updateSpin();
  });
  reducedMotion.addEventListener("change",()=>{spinEnabled=!reducedMotion.matches;updateSpin();renderRoutes();});
  updateSpin();
  new ResizeObserver(queuePaint).observe(stage);
}
bind();
render();
const linkedIncident=new URLSearchParams(location.search).get("incidente");
const linkedCase=editorial.find(item=>item.osint && item.id===linkedIncident);
if (linkedCase) incidentDetail(linkedCase);
fetch("./world.json").then(response=>{
  if (!response.ok) throw new Error("Cartografia indisponível");
  return response.json();
}).then(world=>{
  land=topojson.feature(world,world.objects.land);
  borders=topojson.mesh(world,world.objects.countries,(a,b)=>a!==b);
  queuePaint();
  updateSpin();
}).catch(()=>{byId("map-heading").textContent="Mapa de incidentes · cartografia indisponível";});
syncNews();
loadDatasets();
setInterval(syncNews,5*60*1000);
setInterval(()=>{if (!document.hidden) syncConfirmed();},15*60*1000);
setInterval(()=>{if (!document.hidden) render();},15*60*1000);
