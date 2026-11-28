const regionFilter = document.getElementById("doc-region");
const typeFilter = document.getElementById("doc-type");
const search = document.getElementById("doc-search");
const out = document.getElementById("documents");
const count = document.getElementById("doc-count");
const dayFormat = new Intl.DateTimeFormat("pt-BR",{dateStyle:"medium",timeZone:"UTC"});
const {regions,types,entries} = window.MERIDIANO_OSINT;
const normalize = value => value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const orderedEntries = [...entries].sort((a,b)=>(b.date || "").localeCompare(a.date || ""));

for (const [key,name] of Object.entries(regions)) regionFilter.add(new Option(name,key));
for (const [key,name] of Object.entries(types)) typeFilter.add(new Option(name,key));

function element(tag,className,content) {
  const node=document.createElement(tag);
  if (className) node.className=className;
  if (content) node.textContent=content;
  return node;
}

function render() {
  const term=normalize(search.value.trim());
  const matches=orderedEntries.filter(item=>{
    if (regionFilter.value && regionFilter.value!==item.region) return false;
    if (typeFilter.value && typeFilter.value!==item.type) return false;
    return normalize([item.title,item.summary,regions[item.region],types[item.type],...item.links.map(([label])=>label)].join(" ")).includes(term);
  });
  const linkedCases=new Set(matches.map(item=>item.incidentId).filter(Boolean)).size;
  const documents=matches.length===1 ? "1 registro no acervo" : matches.length+" registros no acervo";
  count.textContent=documents+" · "+linkedCases+(linkedCases===1 ? " ficha no radar" : " fichas no radar");
  out.replaceChildren();
  if (!matches.length) out.append(element("p","empty","Nenhum registro corresponde aos filtros."));
  for (const item of matches) {
    const card=element("article","panel archive-card");
    const meta=element("div","archive-meta");
    meta.append(element("span","archive-type",types[item.type]),element("span","",regions[item.region]));
    if (item.date) {
      const time=element("time","",dayFormat.format(new Date(item.date+"T12:00:00Z")));
      time.dateTime=item.date;
      meta.append(time);
    }
    const links=element("ul","archive-links");
    for (const [label,url,language] of item.links) {
      const li=element("li");
      const link=element("a","",label+" ↗");
      link.href=url;
      link.target="_blank";
      link.rel="noopener noreferrer";
      li.append(link,element("span","",language));
      links.append(li);
    }
    card.append(meta,element("h2","",item.title),element("p","",item.summary),links);
    if (item.incidentId) {
      const radar=element("a","archive-case","Ver ficha no radar →");
      radar.href="/?incidente="+encodeURIComponent(item.incidentId);
      card.append(radar);
    }
    out.append(card);
  }
}

regionFilter.addEventListener("change",render);
typeFilter.addEventListener("change",render);
search.addEventListener("input",render);
render();
