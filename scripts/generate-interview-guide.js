const fs = require('node:fs');
const path = require('node:path');

const W = 595, H = 842;
const C = { ink:[.13,.20,.25], muted:[.40,.47,.45], green:[.24,.44,.34], pale:[.93,.95,.91], line:[.86,.89,.85], white:[1,1,1], orange:[.69,.40,.20], cream:[.99,.97,.92], blue:[.30,.40,.73] };
const pages = [];
let ops = [];
const n = v => Number(v).toFixed(3).replace(/0+$/,'').replace(/\.$/,'');
function rgb(c, op='rg'){ return `${c.map(n).join(' ')} ${op}`; }
function rect(x,y,w,h,fill,stroke){ ops.push(`${rgb(fill)} ${x} ${y} ${w} ${h} re f`); if(stroke){ops.push(`${rgb(stroke,'RG')} 0.7 w ${x} ${y} ${w} ${h} re S`);} }
function line(x1,y1,x2,y2,color=C.line,width=.7){ops.push(`${rgb(color,'RG')} ${width} w ${x1} ${y1} m ${x2} ${y2} l S`);}
function circle(x,y,r,fill){const k=.55228475*r;ops.push(`${rgb(fill)} ${x+r} ${y} m ${x+r} ${y+k} ${x+k} ${y+r} ${x} ${y+r} c ${x-k} ${y+r} ${x-r} ${y+k} ${x-r} ${y} c ${x-r} ${y-k} ${x-k} ${y-r} ${x} ${y-r} c ${x+k} ${y-r} ${x+r} ${y-k} ${x+r} ${y} c h f`);}
function clean(s){return String(s).normalize('NFKD').replace(/[^\x20-\x7E]/g,'-').replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');}
function text(s,x,y,size=10,font='F1',color=C.ink){ops.push(`${rgb(color)} BT /${font} ${size} Tf ${x} ${y} Td (${clean(s)}) Tj ET`);}
function wrap(s,maxChars){const words=String(s).split(/\s+/),out=[];let row='';for(const word of words){if(!row){row=word;continue;}if((row+' '+word).length>maxChars){out.push(row);row=word;}else row+=' '+word;}if(row)out.push(row);return out;}
function para(s,x,y,width,size=10,color=C.ink,leading=14,font='F1'){const max=Math.max(18,Math.floor(width/(size*.51)));for(const row of wrap(s,max)){text(row,x,y,size,font,color);y-=leading;}return y;}
function bullet(s,x,y,width,size=10,color=C.ink){circle(x+3,y+3,2,C.green);return para(s,x+13,y,width-13,size,color,14)-5;}
function label(s,x,y,color=C.green){text(s.toUpperCase(),x,y,8,'F2',color);}
function title(s,y,sub){text(s,44,y,24,'F2',C.ink);if(sub)para(sub,44,y-21,505,10,C.muted,14);}
function startPage(num,tag='PROJECT FIELD GUIDE'){
  ops=[];rect(0,0,W,H,[.965,.973,.953]);rect(0,H-8,W,8,C.green);text('SERVICE USAGE DASHBOARD',44,H-35,8,'F2',C.green);text(tag,390,H-35,8,'F1',C.muted);line(44,H-47,W-44,H-47);
  line(44,43,W-44,43);text('INTERVIEW PREP  /  NEXT.JS + TYPESCRIPT',44,27,7,'F1',C.muted);text(String(num).padStart(2,'0'),W-58,27,8,'F2',C.green);
}
function endPage(){pages.push(ops.join('\n'));}
function section(s,y){label(s,44,y);line(44,y-7,551,y-7,C.line,.65);return y-24;}
function card(x,y,w,h,heading,body,accent=C.green){rect(x,y-h,w,h,C.white,C.line);rect(x,y-h,4,h,accent);text(heading,x+15,y-22,10,'F2',C.ink);para(body,x+15,y-42,w-29,9,C.muted,12);}

// Page 1: a quick, memorable project overview.
startPage(1,'TAKE-HOME WALKTHROUGH');
label('YOUR INTERVIEW FIELD GUIDE',44,753);
text('Service usage',44,703,36,'F2',C.ink);
text('dashboard',44,663,36,'F2',C.ink);
para('A practical guide to what you built, how it handles imperfect data, and how to explain the decisions clearly.',46,623,465,13,C.muted,19);
rect(44,469,507,105,C.ink);
label('THE ONE-SENTENCE VERSION',62,549,[.70,.84,.73]);
para('I built a Next.js TypeScript dashboard and typed API that turns 30 days of service usage into a morning health check, with filters, trend signals, and explicit handling for messy source rows.',62,525,463,12,C.white,17,'F2');
let y=438;
label('WHAT THE OPERATIONS LEAD CAN DO',44,y); y-=24;
card(44,y,157,94,'Scan the health','See requests, error rate, latency, cost, and service-level risk.');
card(218,y,157,94,'Narrow the view','Filter by service or dates; search services and regions.',C.blue);
card(392,y,159,94,'Choose where to act','Compare weekly error rates and spot worsening services.',C.orange);
y-=130;
label('PROJECT AT A GLANCE',44,y);y-=19;
const stats=[['30 days','Oct 01-30, 2026'],['8 services','After case normalization'],['240 rows','After exact duplicate removal'],['2 tests','Node test runner']];
for(let i=0;i<stats.length;i++){const x=44+i*127;rect(x,y-57,116,57,C.white,C.line);text(stats[i][0],x+11,y-24,13,'F2',C.ink);text(stats[i][1],x+11,y-42,7.5,'F1',C.muted);}
para('Run locally: npm run dev   |   Check data: npm test   |   Type check: npm run typecheck',44,113,500,10,C.green,14,'F2');
para('This guide describes the current local workspace. The code has not yet been published to a public Git repository.',44,82,507,8,C.muted,11);
endPage();

// Page 2: architecture and request path.
startPage(2);title('How the app works',766,'A small full-stack shape: Next.js App Router, a JSON snapshot, and a TypeScript React UI.');
let y2=702;
label('REQUEST PATH',44,y2);y2-=26;
const boxes=[['1  Source file','service-usage.json'],['2  Route Handler','GET /api/usage'],['3  React UI','filters + metrics'],['4  Decision','inspect / respond']];
for(let i=0;i<boxes.length;i++){const x=44+i*130;rect(x,y2-64,112,64,C.white,C.line);text(boxes[i][0],x+10,y2-24,9,'F2',C.ink);text(boxes[i][1],x+10,y2-44,7.5,'F1',C.muted);if(i<boxes.length-1){line(x+114,y2-32,x+126,y2-32,C.green,1.4);line(x+122,y2-28,x+126,y2-32,C.green,1.4);line(x+122,y2-36,x+126,y2-32,C.green,1.4);}}
y2-=101;
label('THE API CONTRACT',44,y2);y2-=20;
y2=bullet('GET /api/usage returns normalized rows plus service names and the dataset date bounds.',44,y2,500);
y2=bullet('Optional query parameters: service, from, to, and q (searches service name and region).',44,y2,500);
y2=bullet('The typed Route Handler imports the JSON snapshot, applies basic row validation, canonicalizes service names, and removes exact duplicate observations.',44,y2,500);
y2-=7;
card(44,y2,244,100,'Run the dashboard','npm run dev\nOpen http://localhost:3000\nDeploy with Vercel Next.js preset.',C.green);
card(307,y2,244,100,'Run the checks','npm test + npm run typecheck\nnode:test validates cleanup; tsc checks TypeScript.',C.blue);
y2-=132;
label('WHAT THE SCREEN CONTAINS',44,y2);y2-=20;
y2=bullet('Top summary: requests, weighted error rate, average available p95 latency, and total cost.',44,y2,500);
y2=bullet('Trend chart: daily request volume and error rate, with labeled left and right value scales.',44,y2,500);
y2=bullet('Service health list: current error rate plus week-over-week movement for each service.',44,y2,500);
y2=bullet('Daily activity table: date, service, region, requests, error rate, p95 latency, and cost.',44,y2,500);
endPage();

// Page 3: observed issues and metric semantics.
startPage(3);title('The data rough edges',766,'The aim was to correct clear ingestion problems without inventing values or discarding valid measurements.');
let y3=700;
const cols=[44,190,361];
rect(44,y3-24,507,24,C.ink);text('OBSERVED',54,y3-16,8,'F2',C.white);text('HANDLING',200,y3-16,8,'F2',C.white);text('WHY',371,y3-16,8,'F2',C.white);
const dataRows=[
 ['Mixed service casing','Trim + lowercase names','Same service groups together.'],
 ['Exact duplicate row on Oct 12','Drop exact normalized duplicate','Avoids double-counting totals.'],
 ['Two null p95 readings','Keep row; omit from latency mean','Requests, errors, and cost remain useful.'],
 ['Different values on Oct 19','Keep as a distinct observation','Different measurements are not safe to dedupe.']
];
y3-=24;
for(let i=0;i<dataRows.length;i++){const h=66;rect(44,y3-h,507,h,i%2?C.white:[.976,.982,.97],C.line);para(dataRows[i][0],cols[0]+10,y3-18,130,9,C.ink,12,'F2');para(dataRows[i][1],cols[1]+10,y3-18,153,8.5,C.ink,12);para(dataRows[i][2],cols[2]+10,y3-18,168,8.5,C.muted,12);y3-=h;}
y3-=21;label('METRICS: WHAT THEY MEAN',44,y3);y3-=22;
card(44,y3,244,97,'Error rate','Sum(errors) / sum(requests). Weighted by traffic; does not average daily percentages.',C.orange);
card(307,y3,244,97,'Average p95 latency','Arithmetic mean of available daily p95 readings. Null readings are skipped.',C.blue);
y3-=122;
card(44,y3,244,97,'Total requests','Sum of requests across matching rows. The duplicate is removed before aggregation.',C.green);
card(307,y3,244,97,'Cost','Sum of cost_usd. The UI rounds the top-line total to whole dollars; table rows retain cents.',C.green);
y3-=127;
rect(44,y3-63,507,63,C.cream,[.92,.86,.73]);label('A GOOD INTERVIEW LINE',58,y3-20,C.orange);
para('I only deduplicated observations that became exactly identical after service-name normalization. I kept rows with missing latency and rows with different measurements, because silently dropping either would lose valid signal.',58,y3-39,476,9,C.ink,12,'F2');
endPage();

// Page 4: product decisions, tests, and limitations.
startPage(4);title('Product decisions and tradeoffs',766,'Explain what the lead needs to decide, then connect each view to that decision.');
let y4=701;
const decisions=[
 ['Use weighted error rate','A high-traffic service should contribute more to the total error rate than a low-traffic one.'],
 ['Compare the most recent 7 days','The callout compares the selected range\'s last seven dates with the seven dates before them. It shows overall movement and the service with the largest worsening.'],
 ['Treat a 0.05 point rise as a watch signal','Per-service trend badges need a small noise threshold. This is a product heuristic, not a universal SLO.'],
 ['Keep filters composable','Service, date range, and text search can be combined. Search covers both service and region.'],
 ['Show raw daily detail','The table supports a quick drill-down when a summary or trend needs explaining. It displays up to 100 newest rows.']
];
for(const [head,body] of decisions){text(head,48,y4,11,'F2',C.ink);y4=para(body,48,y4-17,495,9,C.muted,13);y4-=13;line(44,y4+4,551,y4+4,C.line,.5);}
y4-=13;label('TESTS AND SELF-CHECKS',44,y4);y4-=22;
y4=bullet('Test 1: normalized exact duplicates are removed; canonical names are lowercase; the final row count is 240.',44,y4,500);
y4=bullet('Test 2: two missing p95 values remain present and their rows retain valid request and cost data.',44,y4,500);
y4=bullet('Manual smoke check: page, stylesheet, and API all return HTTP 200; API query filters return JSON.',44,y4,500);
y4-=9;
rect(44,y4-125,507,125,[.93,.95,.91]);label('LIMITATIONS TO OWN OPENLY',59,y4-22,C.green);
let ly=y4-43;ly=bullet('The source has no SLO targets, so watch thresholds are illustrative rather than policy.',59,ly,470,9);ly=bullet('Average p95 is a mean of daily p95 values, not a true percentile over all requests.',59,ly,470,9);ly=bullet('There is no persistence, authentication, deployment setup, or live ingestion; this serves a local static snapshot.',59,ly,470,9);
endPage();

// Page 5: a practical interview script.
startPage(5,'TALK TRACK + FOLLOW-UPS');title('How to talk through it',766,'A concise narrative, then likely follow-up questions and honest answers.');
rect(44,516,507,192,C.ink);label('60-90 SECOND WALKTHROUGH',60,685,[.70,.84,.73]);
const pitch='The brief was to help an operations lead make a decision quickly from 30 days of usage for eight services. I built a Next.js App Router application in TypeScript, with a typed Route Handler that serves filtered JSON and a React dashboard that consumes it. The page summarizes traffic, weighted error rate, available p95 latency, and spend, then lets the lead filter by service or date and search by service or region. I added a daily trend, a service health ranking, and a weekly comparison that calls out the service whose error rate rose most. I also checked the source data: I normalized service-name casing, removed one exact duplicate, and retained rows with missing latency while excluding only that value from the latency mean. Two data tests and the TypeScript check cover the implementation. The project uses the standard Vercel Next.js preset. If I had more time, I would define service SLOs with the operations team and add browser-level tests.';
para(pitch,60,659,474,10,C.white,15);
let y5=487;label('FOLLOW-UP QUESTIONS',44,y5);y5-=23;
const qa=[
 ['Why Next.js?','The brief needed a page plus an API. App Router gives the UI and typed Route Handler one application boundary, and Vercel deploys it with the standard Next.js preset.'],
 ['Why not delete the null-latency rows?','Those rows still contain valid requests, errors, and cost. Dropping them would bias those other totals.'],
 ['What would you improve first?','Agree on error-rate and latency SLOs, then drive alert thresholds from those targets. I would also add browser tests for combined filters and empty states.'],
 ['What is the most important limitation?','The dashboard shows operational indicators, but it does not know the team\'s actual service objectives. A rising rate is a signal, not proof of an incident.'],
 ['How did you check your work?','Two automated data tests, a JavaScript syntax check, and an HTTP smoke check for the page, CSS, and API.']
];
for(const [q,a] of qa){text(q,48,y5,9.5,'F2',C.ink);y5=para(a,48,y5-15,493,8.5,C.muted,12);y5-=10;}
rect(44,69,507,56,C.cream,[.92,.86,.73]);label('HONEST HANDOFF NOTE',58,106,C.orange);
para('Run locally with npm run dev. The source is in the local workspace and has not yet been published to a public Git repository.',58,87,474,8.5,C.ink,11,'F2');
endPage();

// Assemble a small PDF using built-in Type 1 fonts; no package install is needed.
const objects=[];
function obj(body){objects.push(body);return objects.length;}
const catalogId=obj('');
const pagesId=obj('');
const regularId=obj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
const boldId=obj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');
const pageIds=[];
for(const content of pages){
  const stream=Buffer.from(content,'ascii');
  const streamId=obj(`<< /Length ${stream.length} >>\nstream\n${stream.toString('ascii')}\nendstream`);
  const pageId=obj(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 ${regularId} 0 R /F2 ${boldId} 0 R >> >> /Contents ${streamId} 0 R >>`);
  pageIds.push(pageId);
}
objects[catalogId-1]=`<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
objects[pagesId-1]=`<< /Type /Pages /Kids [${pageIds.map(id=>`${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;
let pdf='%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';const offsets=[0];
for(let i=0;i<objects.length;i++){offsets.push(Buffer.byteLength(pdf,'binary'));pdf+=`${i+1} 0 obj\n${objects[i]}\nendobj\n`;}
const xref=Buffer.byteLength(pdf,'binary');pdf+=`xref\n0 ${objects.length+1}\n0000000000 65535 f \n`;
for(let i=1;i<offsets.length;i++)pdf+=`${String(offsets[i]).padStart(10,'0')} 00000 n \n`;
pdf+=`trailer\n<< /Size ${objects.length+1} /Root ${catalogId} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
const output=path.resolve(__dirname,'..','service-usage-interview-guide.pdf');
fs.writeFileSync(output,Buffer.from(pdf,'binary'));
console.log(`Wrote ${output} (${pages.length} pages)`);
