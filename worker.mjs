const feeds = [
  ["Cyber Security Brazil","https://www.cybersecbrazil.com.br/blog-feed.xml"],
  ["The Record","https://therecord.media/feed"],
  ["BleepingComputer","https://www.bleepingcomputer.com/feed/"],
  ["SecurityWeek","https://www.securityweek.com/feed/"],
  ["Infosecurity Magazine","https://www.infosecurity-magazine.com/rss/news/"],
  ["g1","https://g1.globo.com/rss/g1/tecnologia/",true],
  ["Agência Brasil","https://agenciabrasil.ebc.com.br/rss/ultimasnoticias/feed.xml",true],
  ["The Guardian","https://www.theguardian.com/technology/data-computer-security/rss",true],
  ["Hong Kong Free Press","https://hongkongfp.com/feed/",true],
  ["France 24","https://www.france24.com/en/rss",true]
];
const incidentHeadline = /\b(?:cyber[ -]?attack|ransomware|data breach|data leak|breach(?:ed|es)?|hacked|cyber incident|unauthori[sz]ed access|denial.of.service|ddos)\b|ciberataque|ataque (?:hacker|cibern[eé]tico)|vazamento|invadid[oa]s?|invas[ãa]o|roubo de dados/i;
const generalIncidentHeadline = /\b(?:cyber[ -]?(?:attack|incident)|ransomware|data breach|data leak|hacked|ddos)\b|ciberataque|ataque (?:hacker|cibern[eé]tico)|vazamento de dados|roubo de dados|invasão (?:hacker|cibernética)|cyberattaque|attaque informatique|fuite de données/i;
const genericHeadline = /\b(?:how to|what is|webinar|annual report|so far this year|best practices)\b/i;
const xmlEntities = {amp:"&", lt:"<",gt:">",quot:'"',apos:"'",nbsp:" "};
const censusFeed = "https://breachcensus.com/feed.xml";
const censusMethod = "https://breachcensus.com/methodology";

function plainText(value) {
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1").replace(/<[^>]+>/g,"")
    .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi,(entity,body)=>{
      if (body[0]!=="#") return xmlEntities[body] ?? entity;
      const point = body[1].toLowerCase()==="x" ? parseInt(body.slice(2),16) : Number(body.slice(1));
      return point<=0x10ffff ? String.fromCodePoint(point) : entity;
    }).replace(/\s+/g," ").trim();
}
function tag(entry,name) {
  return plainText(entry.match(new RegExp("<"+name+"(?:\\s[^>]*)?>([\\s\\S]*?)<\\/"+name+">","i"))?.[1] || "");
}
export function readFeed(xml, name, general = false) {
  const entries = [];
  for (const [item] of xml.matchAll(/<(?:item|entry)(?:\s[^>]*)?>[\s\S]*?<\/(?:item|entry)>/gi)) {
    const title=tag(item,"title");
    if (!(general ? generalIncidentHeadline : incidentHeadline).test(title) || genericHeadline.test(title)) continue;
    const rawLink=tag(item,"link") || plainText(item.match(/<link\b[^>]*\bhref=["']([^"']+)["']/i)?.[1] || "");
    const hourly=new Date(tag(item,"pubDate") || tag(item,"published") || tag(item,"updated") || tag(item,"dc:date"));
    if (!Number.isFinite(+hourly)) continue;
    try {
      const url=new URL(rawLink);
      if (url.protocol!=="https:" || url.username || url.password) continue;
      for (const key of [...url.searchParams.keys()]) {
        if (/^utm_|^(?:fbclid|gclid|trk)$/i.test(key)) url.searchParams.delete(key);
      }
      url.hash="";
      entries.push({title:title.slice(0,250),url:url.href,when:hourly.toISOString(),source:name});
    } catch { continue; }
  }
  return entries;
}
export function readCensus(xml) {
  const entries=new Map();
  for (const [item] of xml.matchAll(/<entry\b[^>]*>[\s\S]*?<\/entry>/gi)) {
    const id=tag(item,"id");
    const details=id.match(/^https:\/\/breachcensus\.com\/org\/[a-z0-9-]+#incident-(\d+)$/);
    const title = tag(item,"title");
    const jurisdiction = title.match(/^(.+):\s*([A-Z]{2})(?:-[A-Z0-9]{1,4})?\s+notice$/i);
    const when=tag(item,"updated").slice(0,10);
    if (!details || !/^\d{4}-\d\d-\d\d$/.test(when) || !Number.isFinite(Date.parse(when))) continue;
    const org = (jurisdiction?.[1] || title).slice(0,180);
    const country=jurisdiction?.[2]?.toUpperCase() || null;
    if (!org) continue;
    const count=tag(item,"summary").match(/\b([0-9][0-9,]*) records affected\b/i)?.[1];
    const reported=count ? " O aviso indica "+count.replace(/,/g,".")+" registros afetados." : "";
    entries.set(details[1],[
      "census-"+details[1],when,country,"dados","Notificação de incidente · "+org,
      "O Breach Census catalogou esta notificação com base em comunicação da organização, de um regulador ou registro judicial."+reported,
      "Confirmado na fonte","Breach Census",id,null,null,"Metodologia do registro",censusMethod,
      {collection:"census",org,geo:"jurisdiction"}
    ]);
  }
  return [...entries.values()];
}
async function getCensus(request,ctx) {
  const cache=globalThis.caches?.default;
  const key=new Request(new URL("/api/incidents",request.url));
  try {
    const cached=await cache?.match(key);
    if (cached) return cached;
  } catch {}
  try {
    const upstream=await fetch(censusFeed,{headers:{Accept:"application/atom+xml, application/xml"},signal:AbortSignal.timeout(6000)});
    if (!upstream.ok) throw new Error("Feed indisponível");
    const xml=await upstream.text();
    const entries=readCensus(xml);
    if (!entries.length) throw new Error("Nenhum registro reconhecido");
    const newest=entries.reduce((latest,row)=>row[1]>latest ? row[1] : latest,"");
    const response=Response.json({entries,newest,mode:"live",checkedAt:new Date().toISOString()},{headers:{"Cache-Control":"public, max-age=3600"}});
    if (cache && ctx) ctx.waitUntil(cache.put(key,response.clone()).catch(()=>{}));
    return response;
  } catch {
    return new Response(ASSETS["/recentes.json"][0],{headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"public, max-age=120"}});
  }
}
async function requestFeed(name,url,general) {
  try {
    const result=await fetch(url,{
      headers:{Accept:"application/rss+xml, application/atom+xml, text/xml, application/xml"},
      signal:AbortSignal.timeout(6500)
    });
    if (!result.ok) throw new Error("HTTP "+result.status);
    const xml=await result.text();
    if (!/<(?:rss|feed|rdf:rdf)\b/i.test(xml)) throw new Error("Formato inesperado");
    return {name,available:true,news:readFeed(xml,name,general)};
  } catch {
    return {name,available:false,news:[]};
  }
}
async function readNews(request,ctx) {
  const cache=globalThis.caches?.default;
  const key=new Request(new URL("/api/news",request.url));
  let cached;
  try { cached=await cache?.match(key); } catch {}
  if (cached) return cached;
  const results=[];
  for (let offset=0;offset<feeds.length;offset+=5) {
    results.push(...await Promise.all(feeds.slice(offset,offset+5).map(feed=>requestFeed(...feed))));
  }
  const unique=new Map();
  for (const article of results.flatMap(feed=>feed.news)) unique.set(article.url,article);
  const news=[...unique.values()].sort((a,b)=>b.when.localeCompare(a.when)).slice(0,100);
  const statuses=results.map(({name,available})=>({name,available}));
  const response=Response.json({news,statuses,checkedAt:new Date().toISOString()},{
    headers:{"Cache-Control":"public, max-age="+(statuses.some(feed=>feed.available) ? 300 : 45)}
  });
  if (cache && ctx) ctx.waitUntil(cache.put(key,response.clone()).catch(()=>{}));
  return response;
}

export default {
  async fetch(request,env,ctx) {
    const url = new URL(request.url);
    if (request.method!=="GET" && request.method!=="HEAD") return new Response("Método indisponível",{status:405,headers:{Allow:"GET, HEAD"}});
    if (url.pathname==="/api/news" || url.pathname==="/api/incidents") {
      const response = url.pathname==="/api/news" ? await readNews(request,ctx) : await getCensus(request,ctx);
      return request.method === "HEAD" ? new Response(null, {headers:response.headers}) : response;
    }
    const pathname=url.pathname.replace(/\/$/,"");
    const routePages={"":"/index.html","/tendencias":"/tendencias.html","/telemetria":"/telemetria.html","/osint":"/osint.html"};
    const page=routePages[pathname] || pathname;
    const asset=ASSETS[page];
    if (!Array.isArray(asset)) return new Response("Página não encontrada",{status:404});
    const [data,type]=asset;
    const body=request.method==="HEAD" ? null : data;
    const framePolicy=page==="/index.html" || page==="/telemetria.html" ? "; frame-src https://cybermap.kaspersky.com" : "";
    return new Response(body,{
      headers:{
        "Content-Type":type+"; charset=utf-8",
        "Cache-Control":"no-cache",
        "X-Content-Type-Options":"nosniff",
        "Referrer-Policy":"no-referrer",
        "Content-Security-Policy":"default-src 'self'; style-src 'self'; img-src 'self' data:; script-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'"+framePolicy
      }
    });
  }
};
