const feeds = [
  ["Cyber Security Brazil","https://www.cybersecbrazil.com.br/blog-feed.xml"],
  ["The Record","https://therecord.media/feed"],
  ["BleepingComputer","https://www.bleepingcomputer.com/feed/"],
  ["SecurityWeek","https://www.securityweek.com/feed/"],
  ["Infosecurity Magazine","https://www.infosecurity-magazine.com/rss/news/"]
];
const incidentHeadline = /\b(?:cyber[ -]?attack|ransomware|data breach|data leak|breach(?:ed|es)?|hacked|cyber incident|unauthori[sz]ed access|denial.of.service|ddos)\b|ciberataque|ataque (?:hacker|cibern[eé]tico)|vazamento|invadid[oa]s?|invas[ãa]o|roubo de dados/i;
const genericHeadline = /\b(?:how to|what is|webinar|annual report|so far this year|best practices)\b/i;
const xmlEntities = {amp:"&", lt:"<",gt:">",quot:'"',apos:"'",nbsp:" "};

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
export function readFeed(xml, name) {
  const entries = [];
  for (const [item] of xml.matchAll(/<(?:item|entry)(?:\s[^>]*)?>[\s\S]*?<\/(?:item|entry)>/gi)) {
    const title=tag(item,"title");
    if (!incidentHeadline.test(title) || genericHeadline.test(title)) continue;
    const rawLink=tag(item,"link") || plainText(item.match(/<link\b[^>]*\bhref=["']([^"']+)["']/i)?.[1] || "");
    const hourly=new Date(tag(item,"pubDate") || tag(item,"published") || tag(item,"updated") || tag(item,"dc:date"));
    if (!Number.isFinite(+hourly)) continue;
    try {
      const url=new URL(rawLink);
      if (url.protocol!=="https:" || url.username || url.password) continue;
      url.search="";
      url.hash="";
      entries.push({title:title.slice(0,250),url:url.href,when:hourly.toISOString(),source:name});
    } catch { continue; }
  }
  return entries;
}
async function requestFeed(name,url) {
  try {
    const result=await fetch(url,{
      headers:{Accept:"application/rss+xml, application/atom+xml, text/xml, application/xml"},
      signal:AbortSignal.timeout(6500)
    });
    if (!result.ok) throw new Error("HTTP "+result.status);
    const xml=await result.text();
    if (!/<(?:rss|feed|rdf:rdf)\b/i.test(xml)) throw new Error("Formato inesperado");
    return {name,available:true,news:readFeed(xml,name)};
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
  const results=await Promise.all(feeds.map(([name,url])=>requestFeed(name,url)));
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
    if (url.pathname==="/api/news") {
      const response = await readNews(request,ctx);
      return request.method === "HEAD" ? new Response(null, {headers:response.headers}) : response;
    }
    const asset=ASSETS[url.pathname === "/" ? "/index.html" : url.pathname];
    if (!Array.isArray(asset)) return new Response("Página não encontrada",{status:404});
    const [data,type]=asset;
    return new Response(request.method==="HEAD" ? null : data,{
      headers:{
        "Content-Type": type+"; charset=utf-8",
        "Cache-Control":"no-cache",
        "X-Content-Type-Options":"nosniff",
        "Referrer-Policy":"no-referrer",
        "Content-Security-Policy":"default-src 'self'; style-src 'self'; img-src 'self' data:; script-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'"
      }
    });
  }
};
