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
  MX:[-102,23.6,"México"], NZ:[172,-42,"Nova Zelândia"], SG:[103.82,1.35,"Singapura"],
  AT:[14.12,47.6,"Áustria"], MD:[28.6,47.2,"Moldávia"]
};
const types = {
  dados:["Exposição de dados","#84c6ff"], ransomware:["Ransomware","#ffab9a"],
  intrusao:["Intrusão ou interrupção","#6beed8"], terceiros:["Incidente em fornecedor","#c4afff"],
  espionagem:["Espionagem","#f6b983"], ddos:["DDoS","#f8d584"]
};
const newsSources = [
  ["Cyber Security Brazil","https://www.cybersecbrazil.com.br/"],
  ["The Record","https://therecord.media/"],
  ["BleepingComputer","https://www.bleepingcomputer.com/"],
  ["SecurityWeek","https://www.securityweek.com/"],
  ["Infosecurity Magazine","https://www.infosecurity-magazine.com/"]
];
const referenceSources = [
  ["CERT-EU","https://cert.europa.eu/publications/threat-intelligence/"],
  ["RIA · Estônia","https://www.ria.ee/en/situation-cyberspace-august-2026"],
  ["European Cyber Incident Observatory","https://lab.globaltradealert.org/cyber-incidents"],
  ["KonBriefing","https://www.konbriefing.com/en-topics/cyber-attacks.html"],
  ["Cyber Events Database · Universidade de Maryland","https://dgi.umd.edu/research-impact/publications/cyber-events-database-home"],
  ["EuRepoC","https://eurepoc.eu/"],
  ["What Was Hacked","https://whatwashacked.com/data-breaches/2026-11"]
];
const pizzaArchive = "https://pentagonpizzaalert.com/history";
const pizzaObservations = [
  ["2026-11-25","Quatro rastreadores foram consultados em uma leitura pontual com atividade baixa ou normal. A maior parte dos estabelecimentos estava fechada ou sem dados.","Argos Atlas","https://www.argosatlas.com/en/blog/pentagon-pizza-index/"],
  ["2026-07-24","O arquivo registrou movimento acima do padrão para o horário.","Pentagon Pizza Alert",pizzaArchive],
  ["2026-07-23","O arquivo registrou movimento acima do padrão perto do horário de almoço.","Pentagon Pizza Alert",pizzaArchive],
  ["2026-07-16","O arquivo registrou movimento acima do padrão perto do horário de almoço.","Pentagon Pizza Alert",pizzaArchive],
  ["2026-07-08","O arquivo registrou movimento acima do padrão no fim da manhã.","Pentagon Pizza Alert",pizzaArchive],
  ["2026-07-04","A maior alta da série publicada ocorreu no feriado de Independência dos Estados Unidos.","Pentagon Pizza Alert",pizzaArchive],
  ["2026-06-19","O arquivo registrou movimento acima do padrão à noite.","Pentagon Pizza Alert",pizzaArchive]
];
const zone = "America/Sao_Paulo";
const dayMs = 86400000;
const dayFormat = new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"});
const dateFormat = new Intl.DateTimeFormat("pt-BR",{timeZone:zone,day:"2-digit",month:"short"});
const fullFormat = new Intl.DateTimeFormat("pt-BR",{timeZone:zone,day:"2-digit",month:"short",year:"numeric"});
const timeFormat = new Intl.DateTimeFormat("pt-BR",{timeZone:zone,hour:"2-digit",minute:"2-digit"});
const dayKey = date => {
  const parts = Object.fromEntries(dayFormat.formatToParts(date).map(part => [part.type,part.value]));
  return [parts.year,parts.month,parts.day].join("-");
};
const normalize = value => String(value).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const countryName = code => countries[code]?.[2] || "Local não determinado";
const incidentData = window.ATLAS_DATA.map(([id,when,country,type,title,description,status,source,url,origin,attribution,otherSource,otherUrl]) => ({
  id,when,country,type,title,description,status,source,url,origin,attribution,otherSource,otherUrl,
  precise: when.length > 10,
  measured: new Date(when.length > 10 ? when : when + "T12:00:00-03:00")
}));
const state = {period:"1m", category:"", query:"", selected:"", showRoutes:true, visible:[], projection:"map", limit:30, news:[], feedStatuses:[]};
const create = (tag,className,label) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (label != null) el.textContent = label;
  return el;
};
function publicLink(label, url) {
  const anchor = create("a","source-link",label);
  try { const parsed = new URL(url); if (parsed.protocol === "https:") anchor.href = parsed.href; } catch { return anchor; }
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
function inPeriod(item, from, now) {
  if (item.precise) return item.measured >= from && item.measured <= now;
  const firstDay = dayKey(from);
  const short = state.period === "24" || state.period === "72";
  return (short ? item.when > firstDay : item.when >= firstDay) && item.when <= dayKey(now);
}
function itemDate(item, full = false) {
  const date = (full ? fullFormat : dateFormat).format(item.measured);
  return item.precise ? date + " · " + timeFormat.format(item.measured) : date;
}
function findVisible(now) {
  const from = cutoff(now,state.period);
  const q = normalize(state.query.trim());
  const matches = incidentData.filter(item => {
    if (!inPeriod(item,from,now) || (state.category && item.type !== state.category)) return false;
    if (!q) return true;
    return normalize([item.title,item.description,item.source,item.status,types[item.type][0],countryName(item.country),countryName(item.origin)].join(" ")).includes(q);
  });
  return matches.sort((a,b) => b.measured - a.measured);
}
function incidentDetail(item) {
  const box = byId("incident-body");
  box.replaceChildren();
  box.style.setProperty("--type-color",types[item.type][1]);
  box.append(create("p","incident-label",types[item.type][0] + " · " + item.status));
  box.append(create("h3","",item.title));
  box.append(create("p","",countryName(item.country) + " · " + itemDate(item,true) + (item.precise ? "" : " · horário da divulgação indisponível")));
  box.append(create("p","",item.description));
  if (item.origin) {
    const route = create("div","route-detail");
    route.append(create("strong","",countryName(item.origin) + " → " + countryName(item.country)),create("div","",item.attribution));
    box.append(route);
  } else box.append(create("p","","Origem geográfica sem atribuição pública suficiente."));
  box.append(create("h4","","Fontes do incidente"),publicLink(item.source,item.url));
  if (item.otherUrl) box.append(publicLink(item.otherSource,item.otherUrl));
  byId("incident-dialog").showModal();
}
function renderTimeline(resetScroll = true) {
  const timeline = byId("timeline");
  if (resetScroll) timeline.scrollTop = 0;
  timeline.replaceChildren();
  const list = state.selected ? state.visible.filter(item => item.country === state.selected) : state.visible;
  byId("country-filter").hidden = !state.selected;
  byId("selected-country").textContent = state.selected ? countryName(state.selected) : "";
  byId("timeline-count").textContent = list.length;
  if (!list.length) {
    timeline.append(create("p","empty","Nenhum incidente da base corresponde a este recorte. Escolha outro período ou ajuste os filtros."));
    return;
  }
  for (const item of list.slice(0,state.limit)) {
    const button = create("button","event");
    button.type = "button";
    button.style.setProperty("--type-color",types[item.type][1]);
    const meta = create("span","event-meta");
    const date = create("time","",itemDate(item));
    date.dateTime = item.when;
    meta.append(create("span","",types[item.type][0]),date);
    button.append(meta,create("span","event-title",item.title),create("span","event-caption",countryName(item.country) + " · " + item.source + (item.origin ? " · Atribuição" : "")));
    button.addEventListener("click",() => incidentDetail(item));
    timeline.append(button);
  }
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
const routeCanvas = document.createElement("canvas");
routeCanvas.className = "route-canvas";
routeCanvas.setAttribute("aria-hidden","true");
canvas.after(routeCanvas);
let land, borders, projection, mapSize = [0,0], mapScale = 1, drag, points = new Map();
let pan = [0,0], rotate = [8,-17], frame = 0, routeFrame = 0;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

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
    ? d3.geoOrthographic().rotate(rotate).scale(Math.min(width,height)*.445*mapScale).translate([width/2,height/2]).precision(.4)
    : d3.geoNaturalEarth1().fitExtent([[13,17],[width-13,height-17]],sphere).precision(.45);
  if (state.projection === "map") {
    const natural = projection.translate();
    projection.translate([natural[0]+pan[0],natural[1]+pan[1]]).scale(projection.scale()*mapScale);
  }
  mapSize = [width,height];
  const ocean = ctx.createRadialGradient(width*.48,height*.44,10,width*.48,height*.47,Math.max(width,height)*.62);
  ocean.addColorStop(0,"#142b37");
  ocean.addColorStop(1,"#0a161f");
  ctx.fillStyle = "#0a141d";
  ctx.fillRect(0,0,width,height);
  pathShape(ctx,sphere,ocean,"#29414b");
  pathShape(ctx,d3.geoGraticule().step([20,20])(),null,"#24404e",.55);
  if (land) {
    pathShape(ctx,land,"#233e4a","#3b5965",.62);
    if (borders) pathShape(ctx,borders,null,"#395663",.62);
  }
  positionMarkers(ctx,width,height);
  renderRoutes();
}
function queuePaint() {
  if (!frame) frame = requestAnimationFrame(paintMap);
}
function renderRoutes() {
  if (routeFrame) cancelAnimationFrame(routeFrame);
  routeFrame = 0;
  const ctx = routeCanvas.getContext("2d");
  const [w,h] = mapSize;
  const factor = Math.min(devicePixelRatio || 1,2);
  ctx.setTransform(factor,0,0,factor,0,0);
  ctx.clearRect(0,0,w,h);
  if (!state.showRoutes || !projection || document.hidden) return;
  const routes = new Map();
  for (const item of state.visible) {
    if (item.origin && item.origin !== item.country && countries[item.origin] && countries[item.country]) {
      routes.set(item.origin + item.country,item);
    }
  }
  if (!routes.size) return;
  const geometry = [...routes.values()].map(item => {
    const a = countries[item.origin].slice(0,2), b = countries[item.country].slice(0,2);
    const interpolate = d3.geoInterpolate(a,b);
    return {interpolate,a,feature:{type:"LineString",coordinates:Array.from({length:41},(_,k)=>interpolate(k/40))}};
  });
  function render(t) {
    routeFrame = 0;
    ctx.clearRect(0,0,w,h);
    for (const {a,feature,interpolate} of geometry) {
      ctx.setLineDash([5,5]);
      pathShape(ctx,feature,null,"#ffc484bb",1.5);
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
function buildMarkers() {
  const groups = new Map();
  for (const item of state.visible) {
    if (!countries[item.country]) continue;
    if (!groups.has(item.country)) groups.set(item.country,[]);
    groups.get(item.country).push(item);
  }
  hideTooltip();
  markerLayer.replaceChildren();
  points = new Map();
  for (const [code,items] of groups) {
    const label = countryName(code) + ", " + items.length + (items.length === 1 ? " incidente" : " incidentes");
    const marker = create("button","marker");
    marker.type = "button";
    marker.setAttribute("aria-label",label);
    marker.setAttribute("aria-pressed",String(state.selected===code));
    marker.classList.toggle("active",state.selected===code);
    if (items.length > 1) marker.dataset.count = items.length;
    marker.append(create("span","",items.length>1 ? items.length : ""));
    marker.addEventListener("pointerenter",() => showTooltip(marker,label,items));
    marker.addEventListener("pointerleave",() => { if (document.activeElement !== marker) hideTooltip(); });
    marker.addEventListener("focus",() => showTooltip(marker,label,items));
    marker.addEventListener("blur",hideTooltip);
    marker.addEventListener("click",() => {
      state.selected = state.selected === code ? "" : code;
      state.limit = 30;
      for (const [other,{marker:btn}] of points) {
        btn.classList.toggle("active",other===state.selected);
        btn.setAttribute("aria-pressed",String(other===state.selected));
      }
      showTooltip(marker,label,items);
      renderTimeline();
    });
    markerLayer.append(marker);
    points.set(code,{marker});
  }
  queuePaint();
}
function positionMarkers(ctx,w,h) {
  const displayed = [];
  for (const [code,{marker}] of points) {
    const p = displayPoint(countries[code].slice(0,2));
    marker.hidden = !p || p[0]<5 || p[1]<5 || p[0]>w-5 || p[1]>h-5;
    if (!marker.hidden) displayed.push({marker,base:p,x:p[0],y:p[1]});
  }
  for (let round=0;round<11;round++) {
    for (let i=0;i<displayed.length;i++) {
      for (let j=i+1;j<displayed.length;j++) {
        const a=displayed[i],b=displayed[j];
        const dx=b.x-a.x || .1, dy=b.y-a.y;
        const dist=Math.hypot(dx,dy);
        const gap=a.marker.dataset.count && b.marker.dataset.count ? 26 : 21;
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
      ctx.strokeStyle="#7eaaad85";
      ctx.lineWidth=1;
      ctx.stroke();
    }
  }
}
function showTooltip(marker,label,items) {
  tooltip.replaceChildren(create("strong","",label));
  const list = create("ul");
  for (const item of items.slice(0,3)) list.append(create("li","",item.title));
  tooltip.append(list);
  if (items.length>3) tooltip.append(create("small","","+"+(items.length-3)+" na linha do tempo"));
  tooltip.hidden = false;
  const markerBox = marker.getBoundingClientRect(), stageBox = stage.getBoundingClientRect();
  tooltip.style.left=Math.max(8,Math.min(stageBox.width-tooltip.offsetWidth-8,markerBox.left-stageBox.left+24))+"px";
  const y=markerBox.top-stageBox.top;
  tooltip.style.top=Math.max(8,y+tooltip.offsetHeight+10>stageBox.height ? y-tooltip.offsetHeight-7 : y+10)+"px";
}
function hideTooltip() { tooltip.hidden = true; }
function changeProjection(value) {
  state.projection = value;
  byId("view-world").setAttribute("aria-pressed",String(value==="map"));
  byId("view-globe").setAttribute("aria-pressed",String(value==="globe"));
  resetMap();
}
function resetMap() { mapScale=1; pan=[0,0]; rotate=[8,-17]; hideTooltip(); queuePaint(); }
function zoom(amount) { mapScale=Math.max(.85,Math.min(4,mapScale*amount)); hideTooltip(); queuePaint(); }
function sourceDialog() {
  const body=byId("source-body");
  body.replaceChildren();
  body.append(create("p","","A cobertura reúne incidentes de divulgação pública. Ela depende das fontes consultadas e da disponibilidade de informações sobre cada caso."));
  body.append(create("p","","As rotas ligam o vínculo geográfico atribuído ao país afetado. A ficha do caso identifica a fonte e a confiança da atribuição. Cada ponto representa um país ou território, com a sede da organização usada quando a localização do ataque é desconhecida."));
  body.append(create("p","","As janelas de 24 e 72 horas usam a hora da divulgação quando publicada. Casos com data sem hora entram quando o dia inteiro cabe do lado inicial do recorte. A linha do tempo usa o primeiro relato ou a confirmação citada na ficha."));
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
  body.append(create("p","","Cartografia Natural Earth, distribuída por World Atlas."));
  byId("source-dialog").showModal();
}
function renderNews() {
  const box=byId("news-body");
  box.replaceChildren(create("p","","Manchetes de feeds especializados que passaram por um filtro automático. A geografia e a autoria são revisadas antes de entrarem no mapa."));
  const now = new Date(), since = cutoff(now,state.period);
  const entries=state.news.filter(item => new Date(item.when) >= since && new Date(item.when) <= now);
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
  const [date,note,source,url]=pizzaObservations[byId("signal-date").value];
  const country=byId("signal-country").value;
  const box=byId("signal-result");
  const anchor=new Date(date+"T12:00:00-03:00");
  const days=[-1,0,1].map(offset=>dayKey(new Date(+anchor+offset*dayMs)));
  const events=incidentData.filter(item=>(!country || item.country===country) && days.includes(dayKey(item.measured)))
    .sort((a,b)=>a.measured-b.measured);
  box.replaceChildren(create("p","",note),publicLink(source,url),create("h4","","Divulgações na base do Atlas"));
  const counts=create("div","signal-days");
  for (const [index,day] of days.entries()) {
    const cell=create("div",index===1 ? "signal-day current" : "signal-day");
    cell.append(create("span","",["Dia anterior","Mesmo dia","Dia seguinte"][index]),create("strong","",events.filter(item=>dayKey(item.measured)===day).length));
    counts.append(cell);
  }
  box.append(counts);
  if (!events.length) { box.append(create("p","","Nenhuma divulgação catalogada nessa janela.")); return; }
  const list=create("ul","signal-result-list");
  for (const item of events) {
    const li=create("li");
    li.append(document.createTextNode(itemDate(item)+" · "+countryName(item.country)+" · "),publicLink(item.title,item.url));
    list.append(li);
  }
  box.append(list);
}
async function syncNews() {
  try {
    const result=await fetch("./api/news",{cache:"no-cache"});
    if (!result.ok) throw new Error("Feeds indisponíveis");
    const {news,statuses}=await result.json();
    state.news=news;
    state.feedStatuses=statuses;
    const current=statuses.some(feed=>feed.available);
    byId("sync-label").textContent=current ? "Feeds atualizados" : "Feeds indisponíveis";
    byId("sync-label").parentElement.dataset.live=String(current);
    if (byId("news-dialog").open) renderNews();
  } catch {
    byId("sync-label").textContent="Base editorial";
    byId("sync-label").parentElement.dataset.live="false";
  }
}
function render() {
  const now=new Date(), from=cutoff(now,state.period);
  state.visible=findVisible(now);
  if (!state.visible.some(item=>item.country===state.selected)) state.selected="";
  byId("stat-count").textContent=state.visible.length;
  byId("stat-countries").textContent=new Set(state.visible.map(item=>item.country).filter(Boolean)).size;
  byId("stat-routes").textContent=new Set(state.visible.filter(item=>item.origin).map(item=>item.origin+item.country)).size;
  byId("date-range").textContent=fullFormat.format(from)+" a "+fullFormat.format(now);
  renderTimeline();
  buildMarkers();
}
function bind() {
  for (const [code,[name]] of Object.entries(types)) byId("category").append(new Option(name,code));
  for (const button of document.querySelectorAll("[data-window]")) button.addEventListener("click",()=>{
    state.period=button.dataset.window;
    for (const other of document.querySelectorAll("[data-window]")) other.setAttribute("aria-pressed",String(button===other));
    state.limit=30; render();
  });
  byId("category").addEventListener("change",event=>{state.category=event.target.value;state.limit=30;render();});
  byId("search").addEventListener("input",event=>{state.query=event.target.value;state.limit=30;render();});
  byId("clear-country").addEventListener("click",()=>{state.selected="";state.limit=30;render();});
  byId("show-routes").addEventListener("change",event=>{state.showRoutes=event.target.checked;renderRoutes();});
  byId("map-in").addEventListener("click",()=>zoom(1.32));
  byId("map-out").addEventListener("click",()=>zoom(1/1.32));
  byId("map-reset").addEventListener("click",resetMap);
  byId("view-world").addEventListener("click",()=>changeProjection("map"));
  byId("view-globe").addEventListener("click",()=>changeProjection("globe"));
  byId("sources-button").addEventListener("click",sourceDialog);
  byId("news-button").addEventListener("click",()=>{renderNews();byId("news-dialog").showModal();});
  pizzaObservations.forEach(([date],index)=>byId("signal-date").append(new Option(fullFormat.format(new Date(date+"T12:00:00-03:00")),index)));
  byId("signal-date").addEventListener("change",renderSignal);
  byId("signal-country").addEventListener("change",renderSignal);
  byId("signals-button").addEventListener("click",()=>{renderSignal();byId("signals-dialog").showModal();});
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
  canvas.addEventListener("lostpointercapture",()=>{drag=null;});
  canvas.addEventListener("wheel",event=>{
    if (!event.ctrlKey) return;
    event.preventDefault();
    zoom(event.deltaY<0 ? 1.13 : 1/1.13);
  },{passive:false});
  document.addEventListener("keydown",event=>{if (event.key==="Escape") hideTooltip();});
  document.addEventListener("visibilitychange",()=>{
    if (document.hidden) renderRoutes();
    else { render(); syncNews(); }
  });
  reducedMotion.addEventListener("change",renderRoutes);
  new ResizeObserver(queuePaint).observe(stage);
}
bind();
render();
fetch("./world.json").then(response=>{
  if (!response.ok) throw new Error("Cartografia indisponível");
  return response.json();
}).then(world=>{
  land=topojson.feature(world,world.objects.land);
  borders=topojson.mesh(world,world.objects.countries,(a,b)=>a!==b);
  queuePaint();
}).catch(()=>{byId("map-heading").textContent="Mapa de incidentes · cartografia indisponível";});
syncNews();
setInterval(syncNews,5*60*1000);
setInterval(()=>{if (!document.hidden) render();},15*60*1000);
