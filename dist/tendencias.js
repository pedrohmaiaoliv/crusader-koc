const int = new Intl.NumberFormat("pt-BR");
const signed = new Intl.NumberFormat("pt-BR", {signDisplay:"exceptZero"});
const percent = new Intl.NumberFormat("pt-BR", {style:"percent", maximumFractionDigits:1, signDisplay:"exceptZero"});
const monthShort = new Intl.DateTimeFormat("pt-BR", {timeZone:"UTC", month:"short", year:"numeric"});
const monthLong = new Intl.DateTimeFormat("pt-BR", {timeZone:"UTC", month:"long"});
const dateLong = new Intl.DateTimeFormat("pt-BR", {timeZone:"UTC", day:"numeric", month:"long", year:"numeric"});
const byId = id => document.getElementById(id);
const monthDate = key => new Date(key + "-01T12:00:00Z");
const monthLabel = key => monthShort.format(monthDate(key));
const periodDate = value => new Date(value + "T12:00:00Z");
const monthsUntil = (date, isComplete) => isComplete ? date.slice(0,7) : new Date(Date.UTC(+date.slice(0,4),+date.slice(5,7)-2,1)).toISOString().slice(0,7);
const elem = (tag,className,content) => {
  const node=document.createElement(tag);
  if (className) node.className=className;
  if (content!=null) node.textContent=content;
  return node;
};
let data, mode="year";

function calendarMonthComplete(date) {
  const [year,month,day]=date.split("-").map(Number);
  return day===new Date(Date.UTC(year,month,0)).getUTCDate();
}
function relative(latest,earlier) {
  return earlier ? percent.format((latest-earlier)/earlier) : signed.format(latest-earlier)+" casos";
}
function latestSharedMonth() {
  const generalComplete=monthsUntil(data.generalThrough,calendarMonthComplete(data.generalThrough));
  const aiComplete=monthsUntil(data.aiThrough,calendarMonthComplete(data.aiThrough));
  return generalComplete<aiComplete ? generalComplete : aiComplete;
}
function matchedYears(cutoff,index) {
  const values=new Map();
  for (const row of data.months) {
    const [year,month]=row[0].split("-");
    if (year<"2023" || year>cutoff.slice(0,4) || month>cutoff.slice(5,7) || row[index]==null) continue;
    values.set(year,(values.get(year)||0)+row[index]);
  }
  return [...values];
}
function annualSeries(target,cutoff,index) {
  const years=matchedYears(cutoff,index);
  if (!years.length) return;
  const [baseYear,base] = years[0];
  const [latestYear,latest] = years.at(-1);
  const previous=years.at(-2);
  const summary=elem("div","trend-count");
  const total=elem("div");
  total.append(elem("strong","",int.format(latest)),elem("span","",latestYear+" · jan–"+monthLong.format(monthDate(cutoff)).slice(0,3)));
  summary.append(total);
  if (baseYear!==latestYear) {
    const change=elem("div","trend-delta");
    const fromBase = index===3 && base<5 ? signed.format(latest-base)+" casos" : relative(latest,base);
    change.append(elem("strong","",fromBase),elem("span","","desde "+baseYear));
    summary.append(change);
  }
  target.append(summary);
  if (previous) target.append(elem("p","trend-previous",relative(latest,previous[1])+" ante "+previous[0]+" na mesma janela"));
  const chart=elem("ol","trend-bars");
  const max=Math.max(1,...years.map(([,number])=>number));
  for (const [year,count] of years) {
    const row=elem("li");
    const track=elem("div","trend-track");
    track.setAttribute("aria-hidden","true");
    const bar=elem("span");
    bar.style.width=(100*count/max)+"%";
    track.append(bar);
    row.append(elem("span","trend-year",year),track,elem("strong","",int.format(count)));
    chart.append(row);
  }
  target.append(chart);
}

function monthlySeries(target,index) {
  const series=data.months.filter(row=>row[index]!==null);
  const first=series[0][0], last=series.at(-1)[0];
  const max=Math.max(1,...series.map(row=>row[index]));
  const chart=elem("div","trend-columns");
  chart.style.gridTemplateColumns="repeat("+series.length+",minmax(0,1fr))";
  chart.setAttribute("aria-hidden","true");
  for (const row of series) {
    const cell=elem("div","trend-column");
    const bar=elem("div");
    bar.style.height=(row[index]===0 ? 2 : 100*row[index]/max)+"%";
    cell.title=monthLabel(row[0])+" · "+int.format(row[index]);
    if (row[0]==="2025-01" && index===1) cell.classList.add("changed-method");
    cell.append(bar);
    chart.append(cell);
  }
  const axis=elem("div","trend-axis");
  const firstYear=Number(first.slice(0,4)), lastYear=Number(last.slice(0,4));
  for (let year=firstYear;year<=lastYear;year++) axis.append(elem("span","",String(year)));
  target.append(
    elem("p","trend-month-range",monthLabel(first)+" a "+monthLabel(last)),
    chart,axis,
    elem("p","trend-previous",index===1 ? "A linha em jan. de 2025 marca a ampliação da coleta." : "Passe o mouse em uma barra ou consulte a tabela para ver o mês.")
  );
}

function renderTrends() {
  if (!data) return;
  const cutoff=latestSharedMonth();
  const index=byId("original-method").checked ? 2 : 1;
  const general=document.querySelector('[data-series="general"]');
  const ai=document.querySelector('[data-series="ai"]');
  general.replaceChildren();
  ai.replaceChildren();
  byId("mode-year").setAttribute("aria-pressed",String(mode==="year"));
  byId("mode-month").setAttribute("aria-pressed",String(mode==="month"));
  const comparableMonth=monthLong.format(monthDate(cutoff));
  byId("trend-period").textContent=mode==="year"
    ? "Comparação de janeiro a "+comparableMonth+" em cada ano."
    : "Maryland até "+monthLabel(data.generalThrough.slice(0,7))+" · Catálogo de IA em "+dateLong.format(periodDate(data.aiThrough))+".";
  if (mode==="year") {
    annualSeries(general,cutoff,index);
    annualSeries(ai,cutoff,3);
  } else {
    monthlySeries(general,index);
    monthlySeries(ai,3);
  }
  if (index===2) general.append(elem("p","trend-coverage","Exibe apenas registros coletados pelo método original de Maryland."));
  ai.append(elem("p","trend-coverage","Inclui campanhas e ocorrências com evidência confirmada no catálogo."));
}

function renderTable() {
  const body=byId("trend-table");
  for (const [month,...counts] of data.months) {
    const row=elem("tr");
    const date=elem("th","",monthLabel(month));
    date.scope="row";
    row.append(date,...counts.map(count=>elem("td","",count===null ? "Sem cobertura" : int.format(count))));
    body.append(row);
  }
}
async function initTrends() {
  try {
    const response=await fetch("/tendencias.json");
    if (!response.ok) throw new Error("Série indisponível");
    data=await response.json();
    renderTrends();
    renderTable();
  } catch {
    byId("trend-period").textContent="Série histórica indisponível no momento.";
  }
}
byId("mode-year").addEventListener("click",()=>{mode="year";renderTrends();});
byId("mode-month").addEventListener("click",()=>{mode="month";renderTrends();});
byId("original-method").addEventListener("change",renderTrends);
initTrends();
