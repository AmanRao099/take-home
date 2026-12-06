const $ = id => document.getElementById(id);
const fmt = new Intl.NumberFormat('en-US');
const money = n => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
const pct = n => `${n.toFixed(2)}%`;
let allServices = [];

function aggregate(rows) {
  const requests = rows.reduce((s,r)=>s+r.requests,0), errors = rows.reduce((s,r)=>s+r.errors,0), cost = rows.reduce((s,r)=>s+r.cost_usd,0);
  const latencyRows = rows.filter(r=>Number.isFinite(r.p95_ms));
  const latency = latencyRows.length ? latencyRows.reduce((s,r)=>s+r.p95_ms,0)/latencyRows.length : null;
  return { requests, errors, cost, latency, errorRate: requests ? errors/requests*100 : 0 };
}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function metric(icon,label,value,foot,warning=false){return `<article class="metric"><div class="metric-top">${label}<span class="metric-icon">${icon}</span></div><div class="metric-value">${value}</div><div class="metric-foot ${warning?'warn':''}">${foot}</div></article>`;}
function drawChart(rows){
  const byDate = new Map(); rows.forEach(r=>{const x=byDate.get(r.date)||{requests:0,errors:0};x.requests+=r.requests;x.errors+=r.errors;byDate.set(r.date,x)});
  const points=[...byDate.entries()].sort((a,b)=>a[0].localeCompare(b[0]));
  if(!points.length){$('chart').innerHTML='';$('chart-range').textContent='No data';return}
  const W=700,H=170,L=34,R=8,T=12,B=23, max=Math.max(...points.map(p=>p[1].requests))*1.12||1;
  const coords=points.map(([date,v],i)=>({date,...v,x:L+(points.length===1?(W-L-R)/2:i*(W-L-R)/(points.length-1)),y:T+(H-T-B)*(1-v.requests/max),rate:v.requests?v.errors/v.requests*100:0}));
  const maxRate=Math.max(...coords.map(p=>p.rate),.01), rateY=p=>T+(H-T-B)*(1-p.rate/maxRate);
  const line=coords.map(p=>`${p.x},${p.y}`).join(' '), area=`${L},${H-B} ${line} ${coords.at(-1).x},${H-B}`;
  const rateLine=coords.map(p=>`${p.x},${rateY(p)}`).join(' ');
  const grid=[0,.5,1].map(t=>{const y=T+(H-T-B)*t;return `<line x1="${L}" x2="${W-R}" y1="${y}" y2="${y}" stroke="#edf0f4"/><text x="0" y="${y+3}" fill="#7e8998" font-size="9" font-family="DM Mono">${(max*(1-t)/1000).toFixed(0)}k</text><text x="${W-R+2}" y="${y+3}" fill="#7e8998" font-size="9" font-family="DM Mono">${(maxRate*(1-t)).toFixed(2)}%</text>`}).join('');
  const areaFill=`<polygon points="${area}" fill="#7188f1" opacity=".10"/>`;
  const marks=[0,Math.floor((points.length-1)/2),points.length-1].filter((v,i,a)=>a.indexOf(v)===i).map(i=>`<text x="${coords[i].x}" y="${H-4}" text-anchor="${i===0?'start':i===points.length-1?'end':'middle'}" fill="#9ba4b0" font-size="9" font-family="DM Mono">${coords[i].date.slice(5)}</text>`).join('');
  $('chart').innerHTML=`<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Daily requests shown in blue using the left scale, and error rate shown in orange using the right scale">${grid}${areaFill}<polyline points="${line}" fill="none" stroke="#526de3" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/><polyline points="${rateLine}" fill="none" stroke="#d7795f" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="5 4"/>${coords.map(p=>`<circle cx="${p.x}" cy="${p.y}" r="2.5" fill="#526de3"><title>${p.date}: ${fmt.format(p.requests)} requests</title></circle>`).join('')}${marks}</svg>`;
  $('chart-range').textContent=`${points[0][0]} — ${points.at(-1)[0]}`;
}
function render(rows){
  const a=aggregate(rows);
  const dates=[...new Set(rows.map(r=>r.date))].sort();
  const recentDates=new Set(dates.slice(-7)), priorDates=new Set(dates.slice(-14,-7));
  const prior=rows.filter(r=>priorDates.has(r.date)), recent=rows.filter(r=>recentDates.has(r.date));
  const pa=aggregate(prior),ra=aggregate(recent), trend=ra.errorRate-pa.errorRate;
  const serviceRows=allServices.map(service=>{
    const serviceData=rows.filter(r=>r.service===service), before=aggregate(serviceData.filter(r=>priorDates.has(r.date))), after=aggregate(serviceData.filter(r=>recentDates.has(r.date)));
    return {service,rows:serviceData,...aggregate(serviceData),trendDelta:before.requests&&after.requests?after.errorRate-before.errorRate:null};
  }).filter(s=>s.rows.length).sort((x,y)=>y.errorRate-x.errorRate);
  const dayCount=new Set(rows.map(r=>r.date)).size;
  $('cards').innerHTML=[metric('↗','REQUESTS',fmt.format(a.requests),`Across ${dayCount} ${dayCount===1?'day':'days'}`),metric('!','ERROR RATE',pct(a.errorRate),`${fmt.format(a.errors)} requests failed`,a.errorRate>.5),metric('◷','AVERAGE P95 LATENCY',a.latency===null?'—':`${Math.round(a.latency)} ms`,`${rows.filter(r=>Number.isFinite(r.p95_ms)).length} readings · blank readings skipped`),metric('$','TOTAL COST',money(a.cost),`Across ${dayCount} ${dayCount===1?'day':'days'}`) ].join('');
  const worsening=serviceRows.filter(s=>s.trendDelta!==null&&s.trendDelta>.05).sort((x,y)=>y.trendDelta-x.trendDelta)[0];
  if(prior.length && recent.length){$('insight').classList.toggle('positive',trend<=0&&!worsening);$('insight').innerHTML=`<span class="spark">${worsening?'!':trend>0?'↑':'↓'}</span><span><strong>${worsening?`${esc(worsening.service)} is getting worse`:`${trend>0?'Errors are up':'Errors are down'} overall`}</strong><span class="insight-detail">${worsening?`Its error rate rose ${worsening.trendDelta.toFixed(2)} percentage points over the previous 7 days. `:''}Overall error rate: ${pct(pa.errorRate)} → ${pct(ra.errorRate)} (${trend>0?'+':''}${trend.toFixed(2)} points).</span></span><a href="#service-list">See service health ↓</a>`}else{$('insight').classList.remove('positive');$('insight').innerHTML='<span class="spark">i</span><span><strong>Not enough data for a week-over-week comparison</strong><span class="insight-detail">Choose a wider date range to see a trend.</span></span>'}
  drawChart(rows); $('service-count').textContent=`${serviceRows.length} ACTIVE`;
  const maxRate=Math.max(...serviceRows.map(s=>s.errorRate),.01);
  $('service-list').innerHTML=serviceRows.length?serviceRows.map(s=>`<div class="service-row"><div class="service-label"><div class="service-name" title="${esc(s.service)}">${esc(s.service)}</div>${s.trendDelta===null?'':`<div class="service-trend ${s.trendDelta>.05?'worse':s.trendDelta<-.05?'better':''}">${s.trendDelta>.05?'↑ Worsening':s.trendDelta<-.05?'↓ Improving':'→ Steady'} <span>${s.trendDelta>0?'+':''}${s.trendDelta.toFixed(2)} pp</span></div>`}</div><div class="bar"><i style="width:${Math.min(100,s.errorRate/maxRate*100)}%;background:${s.errorRate>.5?'#de927c':''}"></i></div><div class="rate ${s.errorRate>.5?'bad':''}">${pct(s.errorRate)}</div></div>`).join(''):'<div class="empty">No services in range.</div>';
  const sorted=[...rows].sort((x,y)=>y.date.localeCompare(x.date)||x.service.localeCompare(y.service));
  $('tbody').innerHTML=sorted.slice(0,100).map(r=>`<tr><td>${r.date}</td><td>${esc(r.service)}</td><td>${esc(r.region)}</td><td class="num">${fmt.format(r.requests)}</td><td class="num"><span class="error-pill ${r.requests&&r.errors/r.requests*100>.5?'high':''}">${pct(r.requests?r.errors/r.requests*100:0)}</span></td><td class="num">${Number.isFinite(r.p95_ms)?`${r.p95_ms} ms`:'—'}</td><td class="num">$${r.cost_usd.toFixed(2)}</td></tr>`).join('');
  $('row-count').textContent=`${sorted.length>100?'Showing 100 of ':''}${sorted.length} rows`;$('empty').hidden=!!rows.length;$('tbody').parentElement.hidden=!rows.length;
}
async function load(){const p=new URLSearchParams();if($('service').value!=='all')p.set('service',$('service').value);if($('from').value)p.set('from',$('from').value);if($('to').value)p.set('to',$('to').value);if($('search').value.trim())p.set('q',$('search').value.trim());const r=await fetch('/api/usage?'+p);if(!r.ok)throw new Error('Unable to load usage data');const data=await r.json();if(!allServices.length){allServices=data.services;$('service').innerHTML='<option value="all">All services</option>'+allServices.map(s=>`<option value="${esc(s)}">${esc(s)}</option>`).join('')}const start=$('from').value||data.minDate,end=$('to').value||data.maxDate;const short=d=>new Date(`${d}T00:00:00`).toLocaleDateString('en-US',{month:'short',day:'2-digit'}).toUpperCase();$('period-label').textContent=`${short(start)} — ${short(end)}, ${end.slice(0,4)}`;$('freshness').textContent=`${data.totalRows} observations · ${data.services.length} services`;render(data.rows)}
let timer;['service','from','to'].forEach(id=>$(id).addEventListener('change',load));$('search').addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(load,180)});$('reset').addEventListener('click',()=>{$('service').value='all';$('from').value='2026-10-01';$('to').value='2026-10-30';$('search').value='';load()});
load().catch(e=>{$('cards').innerHTML=`<div class="insight">${esc(e.message)}</div>`});

const sectionLinks=[...document.querySelectorAll('.rail-icon')];
function activateSection(id){sectionLinks.forEach(link=>{const active=link.dataset.section===id;link.classList.toggle('active',active);if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current')})}
sectionLinks.forEach(link=>link.addEventListener('click',()=>activateSection(link.dataset.section)));
if('IntersectionObserver' in window){
  const sectionObserver=new IntersectionObserver(entries=>{const visible=entries.filter(entry=>entry.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];if(visible)activateSection(visible.target.id)},{rootMargin:'-15% 0px -65% 0px',threshold:[0,.2,.5]});
  sectionLinks.forEach(link=>{const section=document.getElementById(link.dataset.section);if(section)sectionObserver.observe(section)});
}
