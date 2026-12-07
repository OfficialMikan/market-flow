
const C=window.MF_CONFIG||{};
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const peso=v=>v==null||isNaN(v)?"?":(v<0?"-":"")+"₱"+Math.abs(Math.round(v)).toLocaleString("en-PH");
const num=v=>v==null||v===""?null:(isFinite(+v)?+v:null);
const timestamp=iso=>{const t=Date.parse(iso||"");return Number.isFinite(t)?t:null};
const mins=iso=>{const t=timestamp(iso);return t==null?null:Math.max(0,Math.round((Date.now()-t)/6e4))};
const ago=iso=>{const m=mins(iso);return m==null?"":m<60?m+" min ago":m<1440?Math.floor(m/60)+" h ago":Math.floor(m/1440)+" d ago"};
const safeUrl=u=>{try{const x=new URL(String(u||""));return x.protocol==="https:"&&!x.username&&!x.password&&x.href.length<=2048?x.href:""}catch(e){return""}};
const readStored=(key,fallback)=>{try{const v=localStorage.getItem(key);return v==null?fallback:v}catch(e){return fallback}};
const writeStored=(key,value)=>{try{localStorage.setItem(key,value);return true}catch(e){return false}};
const readJson=(key,fallback,valid)=>{try{const v=JSON.parse(readStored(key,"null"));return valid(v)?v:fallback}catch(e){return fallback}};
const isRecord=v=>v&&typeof v==="object"&&!Array.isArray(v);
const storedObject=key=>Object.assign(Object.create(null),readJson(key,{},isRecord));
const cleanAlerts=()=>{const out=Object.create(null);for(const [hash,value] of Object.entries(storedObject("mf-price-alerts"))){const target=num(value);if(/^[A-Za-z0-9_-]{1,128}$/.test(hash)&&target!=null&&target>0)out[hash]=target}return out};
const EMO={"Phones":"📱","Tablets & Wearables":"⌚","Laptops":"💻","Desktops & Parts":"🖥️","Monitors":"🖵","Peripherals":"⌨️","Audio":"🎧","Gaming":"🎮","Cameras & Drones":"📷","Networking & Storage":"💾","Smart Home & Power":"🔌","Printers & 3D":"🖨️","Other":"📦"};
const BASIS={buyer:"a buyer is asking",sold:"recent sold prices",asking:"current asking prices",ai:"an AI estimate"},CONF={A:["Buyer found","up"],B:["Sold comps","up"],C:["Market comps",""],D:["Estimate","warn"]};
const IC={flips:'<path d="M4 8h13l-3-3M20 16H7l3 3"/>',buy:'<path d="M3 12V4h8l9 9-8 8-9-9z"/><path d="M7.5 7.5h.01"/>',sell:'<path d="M12 3v18M16 7.5c0-1.7-1.8-3-4-3s-4 1.3-4 3 1.8 2.6 4 3 4 1.3 4 3-1.8 3-4 3-4-1.3-4-3"/>',profit:'<path d="M4 20V10M10 20V5M16 20v-7M22 20H2"/>',settings:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4"/>',places:'<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>'};
const NAV=[["flips","Flips"],["buy","Buy"],["sell","Sell"],["places","Places"],["profit","Profit"],["settings","Settings"]];
let ALL=[],GONE=0,VIEW="flips",cat="All",QS="",SORT="score",KIND="sell",F={profit:false,fresh:false,saved:false,drops:false},ST=Object.assign(Object.create(null),readJson("mf-saved",{},isRecord)),
  TR=readJson("mf-trades",[],Array.isArray).filter(t=>t&&typeof t.item==="string"&&String(t.buy??"").trim()!==""&&Number.isFinite(+t.buy)&&+t.buy>=0&&(t.sell==null||String(t.sell).trim()!==""&&Number.isFinite(+t.sell)&&+t.sell>=0)).map(t=>({...t,buy:+t.buy,sell:t.sell==null?null:+t.sell})),
  PRIV={},PASS=readStored("mf-pass",""),DEMO=new URLSearchParams(location.search).has("demo"),
  PRICE_ALERTS=cleanAlerts(),PRESETS=storedObject("mf-filter-presets");
const LV=num(readStored("mf-visit",String(Date.now()-3*36e5)))||Date.now()-3*36e5;
let ZONES={near:true,nearby:true,unknown:true,far:false},PLACE="",CFG={near_km:15,far_km:50,haggle_pct:5,fee_pct:3},SETT=null,
  OF=storedObject("mf-offers"),MAP=null,UNLOCK_MSG="",TRIED=false,LOAD_STATE="loading",LOAD_ERROR="",LOAD_BUSY=false,SEARCH_TIMER=0,TOAST_TIMER=0,
  COMPARE=[],ALERT_HASH="",ACTIVE_PRESET="",MARKET_STATS=Object.create(null);
const storedPass=readStored("mf-pass","")||(()=>{try{return sessionStorage.getItem("mf-pass-s")||""}catch(e){return""}})();
if(storedPass)PASS=storedPass;
document.addEventListener("visibilitychange",()=>{if(document.hidden)writeStored("mf-visit",String(Date.now()))});
const saveTR=()=>writeStored("mf-trades",JSON.stringify(TR));
const note=(text,duration=4200)=>{const box=$("msg");if(!box)return;clearTimeout(TOAST_TIMER);box.textContent="";if(!text)return;const el=document.createElement("div");el.className="note";el.textContent=String(text);box.appendChild(el);TOAST_TIMER=setTimeout(()=>{if(el.parentNode===box)box.textContent=""},duration)};
const H=()=>({apikey:C.anonKey,Authorization:"Bearer "+C.anonKey});
const API=()=>{try{const u=new URL(String(C.url||""));return u.protocol==="https:"&&!u.username&&!u.password&&!u.search&&!u.hash&&u.pathname.replace(/\/$/,"")===""?u.origin:""}catch(e){return""}};
const sells=()=>ALL.filter(x=>x.intent!=="wanted"),wants=()=>ALL.filter(x=>x.intent==="wanted");
const isNew=x=>(timestamp(x.first_seen)||0)>LV;
const svg=(n,c)=>`<svg viewBox="0 0 24 24" class="${c||""}" aria-hidden="true">${IC[n]}</svg>`;
const pin='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>';
const clock='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
const arrow='<svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

function spread(x){
  if(!x.sell_price||!x.price)return"";
  const sell=x.sell_price,fees=Math.round(sell*.08),tr=x.travel_cost||0,tot=Math.max(sell,x.price+fees+tr),p=v=>Math.max(0,v/tot*100).toFixed(1);
  return `<div class="spread" role="img" aria-label="Of ${peso(sell)}, ${peso(x.price)} is your cost, ${peso(fees+tr)} fees and travel, ${peso(sell-x.price-fees-tr)} profit"><i style="width:${p(x.price)}%"></i><u style="width:${p(fees+tr)}%"></u><b style="width:${p(sell-x.price-fees-tr)}%"></b></div>`}
function netTag(x){return x.net_profit==null?"":`<span class="net${x.net_profit<=0?" neg":""}" title="Expected profit after fees and travel">${x.net_profit>0?"+":""}${peso(x.net_profit)}</span>`}
function marketRows(){return sells().filter(x=>ZONES[zoneOf(x)]&&num(x.price)>0)}
function statsFor(rows){const prices=rows.map(x=>num(x.price)).filter(v=>v!=null&&v>0).sort((a,b)=>a-b);if(!prices.length)return null;const mid=prices.length>>1;return{count:prices.length,avg:prices.reduce((s,v)=>s+v,0)/prices.length,median:prices.length%2?prices[mid]:(prices[mid-1]+prices[mid])/2,min:prices[0],max:prices[prices.length-1]}}
function marketDeal(x){if(x.intent==="wanted")return"";const s=MARKET_STATS[x.category||"Other"],price=num(x.price);if(!s||s.count<2||price==null||price<=0||s.avg<=0)return"";const pct=Math.round((s.avg-price)/s.avg*100);return pct>0?`<span class="chip deal-chip">${pct}% below category avg</span>`:""}
function marketSummary(rows){
  const result=statsFor(rows.filter(x=>x.intent!=="wanted")),categories=Object.entries(MARKET_STATS).sort((a,b)=>a[0].localeCompare(b[0]));
  return `<section class="market-strip" aria-label="Live market price summary"><div class="market-heading"><strong>Live market snapshot</strong><span>${result?`${result.count} priced sale${result.count===1?"":"s"} in current results`:"No priced sale listings in current results"}</span></div>
${result?`<div><small>Average</small><b>${peso(result.avg)}</b></div><div><small>Median</small><b>${peso(result.median)}</b></div><div><small>Price range</small><b>${peso(result.min)}–${peso(result.max)}</b></div>`:""}
<details class="market-breakdown"><summary>Category averages, medians and ranges</summary><div class="market-cats">${categories.length?categories.map(([name,s])=>`<div class="market-cat"><b>${esc(name)}</b><small>${s.count} listing${s.count===1?"":"s"} · average ${peso(s.avg)} · median ${peso(s.median)} · ${peso(s.min)}–${peso(s.max)}</small></div>`).join(""):'<p class="hint">No priced listings in the active distance zones.</p>'}</div></details></section>`
}
function zoneOf(x){return x.distance_km==null?"unknown":x.distance_km<=CFG.near_km?"near":x.distance_km<=CFG.far_km?"nearby":"far"}
function where(x){const a=x.place||x.area||x.location_text||"",ap=x.geo_precision==="guess"||x.geo_precision==="geocoded"?" (approx.)":"";return (a?`<span>${pin}${esc(a)}${ap}</span>`:"")+(x.distance_km!=null?`<span>${x.distance_km} km away</span>`:"")+`<span>${clock}${esc(ago(x.posted_at||x.first_seen))}</span>`}
function tags(x){let t="";if(isNew(x))t+='<span class="chip warn">New</span>';if(x.price_drop_pct>0)t+=`<span class="chip up">Down ${x.price_drop_pct}%</span>`;const c=CONF[x.confidence];if(c)t+=`<span class="chip ${c[1]}">${c[0]}</span>`;if(x.kind==="post")t+='<span class="chip">Group post</span>';const z=zoneOf(x);if(z==="far")t+='<span class="chip bad">Far</span>';if(z==="unknown")t+='<span class="chip">Location unknown</span>';if(x.price_note)t+='<span class="chip warn">Price corrected</span>';if(x.mismatch)t+='<span class="chip bad">Photos differ</span>';return t}
function pic(x,i){const im=safeUrl(x.image_url);return `<div class="pic">${EMO[x.category]||"📦"}${im?`<img src="${esc(im)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-rm="">`:""}${i!=null?`<span class="rank">#${i+1}</span>`:""}</div>`}
function card(x,i){
  const w=x.intent==="wanted",buyers=(x.matches||[]).length,target=PRICE_ALERTS[x.hash],hit=target&&num(x.price)!=null&&num(x.price)<=target;
  return `<article class="card${hit?" alert-hit":""}" data-open="${esc(x.hash)}"><div>${pic(x,i)}</div><div><div class="ttl"><button class="lk" data-open="${esc(x.hash)}">${esc(x.title)}</button></div><div class="meta">${where(x)}</div><div>${tags(x)}${marketDeal(x)}${target?`<span class="chip warn">${hit?"Alert hit · ":"Alert ≤ "}${peso(target)}</span>`:""}</div></div>
${w?`<div class="strip"><div><small>Buyer's budget</small><b class="pr">${x.price?peso(x.price):"not stated"}</b></div>${netTag(x)}</div>`:`<div class="strip"><div><small>Buy at</small><b class="pr">${peso(x.price)}</b></div>${x.sell_price?arrow+`<div><small>Sell at</small><b class="pr">${peso(x.sell_price)}</b></div>`:""}${netTag(x)}</div>${spread(x)}`}
<div class="foot"><span>${w?(buyers?buyers+" seller"+(buyers>1?"s":"")+" can fill this":"No seller found yet"):(buyers?buyers+" buyer"+(buyers>1?"s":"")+" asking":"No buyer asking yet")}${!w&&x.sell_days?" · sells in ~"+Math.round(x.sell_days)+" d":""}</span><button class="btn" type="button" data-act="alert" data-h="${esc(x.hash)}">${target?"Edit alert":"Price alert"}</button><button class="btn" type="button" data-act="compare" data-h="${esc(x.hash)}" aria-pressed="${COMPARE.includes(x.hash)}">${COMPARE.includes(x.hash)?"Comparing":"Compare"}</button><button class="btn" type="button" data-act="save" data-h="${esc(x.hash)}">${ST[x.hash]?"Saved":"Save"}</button></div></article>`}
const cats=rows=>["All",...[...new Set(rows.map(x=>x.category||"Other"))]];
function zoneRow(rows){const z={near:0,nearby:0,far:0,unknown:0};rows.forEach(x=>z[zoneOf(x)]++);return `<div class="row" data-role="zones" aria-label="Distance filter">${[["near","Near"],["nearby","Nearby"],["unknown","Location unknown"],["far","Far"]].map(([k,l])=>`<button class="btn" data-z="${k}" aria-pressed="${ZONES[k]}">${l} (${z[k]})</button>`).join("")}${PLACE?`<button class="btn" data-place="">${PLACE==="__none"?"No place":esc(PLACE)} ✕</button>`:""}</div>`}
const chipRow=rows=>`<div class="row" data-role="cats">${cats(rows).map(c=>`<button class="btn" data-cat="${esc(c)}" aria-pressed="${c==cat}">${esc(c)}</button>`).join("")}</div>`+zoneRow(rows);
function filtered(rows){return rows.filter(x=>(cat==="All"||(x.category||"Other")===cat)&&`${x.title||""} ${x.name||""} ${x.place||""} ${x.category||""}`.toLowerCase().includes(QS)&&!!ZONES[zoneOf(x)]&&(!PLACE||(PLACE==="__none"?!x.place:x.place===PLACE))&&(!F.profit||x.net_profit>0)&&(!F.fresh||isNew(x))&&(!F.saved||!!ST[x.hash])&&(!F.drops||x.price_drop_pct>0))}
const SORTS={
  score:x=>-(num(x.score)??-Infinity),net:x=>-(num(x.net_profit)??-Infinity),margin:x=>-(num(x.margin_pct)??-Infinity),
  demand:x=>-(num(x.demand)??-Infinity),dist:x=>num(x.distance_km)??Infinity,
  new:x=>mins(x.first_seen)??Infinity,drop:x=>-(num(x.price_drop_pct)??0),
  newest:x=>-(timestamp(x.posted_at||x.first_seen)||0),
  "price-asc":x=>num(x.price)??Infinity,"price-desc":x=>-(num(x.price)??-Infinity)
};
const sortRows=rows=>rows.sort((a,b)=>(SORTS[SORT]||SORTS.score)(a)-(SORTS[SORT]||SORTS.score)(b));
const sortOptions=[["score","Best flip"],["net","Most profit"],["margin","Best return"],["demand","Highest demand"],["dist","Nearest"],["newest","Newest"],["price-asc","Price: low to high"],["price-desc","Price: high to low"],["drop","Biggest price drop"]];
function marketControls(rows,includeStatus=false){
  const items=filtered(rows),sorts=sortOptions.map(([v,l])=>`<option value="${v}"${v===SORT?" selected":""}>${l}</option>`).join("");
  return `${chipRow(rows)}<div class="tools">${includeStatus?`<select id="status" aria-label="Filter by listing status"><option value="sell"${KIND==="sell"?" selected":""}>For sale</option><option value="wanted"${KIND==="wanted"?" selected":""}>Wanted</option><option value="all"${KIND==="all"?" selected":""}>All types</option></select>`:""}<input id="q" type="search" placeholder="Search title, model, place…" aria-label="Search listings" value="${esc(QS)}"><select id="sort" aria-label="Sort by">${sorts}</select></div>
<div class="row">${[["profit","Profitable only"],["fresh","New since last visit ("+sells().filter(isNew).length+")"],["drops","Price drops"],["saved","Saved ("+Object.keys(ST).filter(h=>ST[h]).length+")"]].map(([k,l])=>`<button class="btn" type="button" data-f="${k}" aria-pressed="${!!F[k]}">${l}</button>`).join("")}<button class="btn" type="button" data-reset>Reset filters</button><button class="btn" type="button" data-refresh>Refresh listings</button></div>
${presetControls()}
<p class="result-count" aria-live="polite">${items.length?`Showing ${Math.min(items.length,100)} of ${items.length} result${items.length===1?"":"s"}`:"0 results"}</p>`;
}
function presetControls(){
  const names=Object.keys(PRESETS).filter(n=>n.trim()&&n.length<=40).sort((a,b)=>a.localeCompare(b));
  return `<div class="workflow-tools" aria-label="Filter presets"><select id="presetSelect" aria-label="Load saved filter preset"><option value="">Saved presets…</option>${names.map(n=>`<option value="${esc(n)}"${n===ACTIVE_PRESET?" selected":""}>${esc(n)}</option>`).join("")}</select><input id="presetName" maxlength="40" aria-label="Preset name" placeholder="Name these filters"><button class="btn" type="button" id="presetSave">Save preset</button><button class="btn" type="button" id="presetDelete"${ACTIVE_PRESET?"":" disabled"}>Delete preset</button><button class="btn" type="button" data-export-visible>Export visible CSV</button></div>`;
}
function presetState(){return{view:VIEW,category:cat,query:QS,sort:SORT,status:KIND,filters:{...F},zones:{...ZONES},place:PLACE}}
function applyPreset(value){
  if(!isRecord(value))return false;
  const views=new Set(NAV.map(([v])=>v)),filters=isRecord(value.filters)?value.filters:{},zones=isRecord(value.zones)?value.zones:{};
  VIEW=views.has(value.view)?value.view:"flips";cat=typeof value.category==="string"?value.category.slice(0,60):"All";
  QS=typeof value.query==="string"?value.query.slice(0,200).trim().toLowerCase():"";
  SORT=SORTS[value.sort]?value.sort:"score";KIND=["sell","wanted","all"].includes(value.status)?value.status:"sell";
  F={profit:filters.profit===true,fresh:filters.fresh===true,saved:filters.saved===true,drops:filters.drops===true};
  ZONES={near:zones.near===true,nearby:zones.nearby===true,unknown:zones.unknown===true,far:zones.far===true};
  if(!Object.values(ZONES).some(Boolean))ZONES={near:true,nearby:true,unknown:true,far:false};
  PLACE=typeof value.place==="string"?value.place.slice(0,100):"";
  return true
}
function savePreset(){
  const name=$("presetName")?.value.trim();
  if(!name||name.length>40){note("Enter a preset name (up to 40 characters).");return}
  if(!Object.prototype.hasOwnProperty.call(PRESETS,name)&&Object.keys(PRESETS).length>=20){note("You can save up to 20 filter presets.");return}
  const next=Object.assign(Object.create(null),PRESETS);next[name]=presetState();
  if(!writeStored("mf-filter-presets",JSON.stringify(next))){note("Could not save this preset. Check browser storage settings.");return}
  PRESETS=next;ACTIVE_PRESET=name;render();note("Filter preset saved.")
}
function removePreset(){
  if(!ACTIVE_PRESET||!Object.prototype.hasOwnProperty.call(PRESETS,ACTIVE_PRESET))return;
  const next=Object.assign(Object.create(null),PRESETS);delete next[ACTIVE_PRESET];
  if(!writeStored("mf-filter-presets",JSON.stringify(next))){note("Could not delete this preset. Check browser storage settings.");return}
  PRESETS=next;ACTIVE_PRESET="";render();note("Filter preset deleted.")
}
function currentVisibleRows(){
  if(VIEW==="flips")return sortRows(filtered(sells().filter(x=>x.net_profit>0))).slice(0,100);
  if(VIEW==="buy")return sortRows(filtered(KIND==="wanted"?wants():KIND==="all"?ALL:sells())).slice(0,100);
  if(VIEW==="sell")return filtered(wants()).sort((a,b)=>(num(b.score)??0)-(num(a.score)??0)).slice(0,40);
  return[]
}
function exportVisible(){
  const rows=currentVisibleRows();if(!rows.length){note("There are no visible listings to export.");return}
  const q=value=>{const s=String(value??""),safe=typeof value==="string"&&/^[\s]*[=+\-@]/.test(s)?"'"+s:s;return'"'+safe.replace(/"/g,'""')+'"'},
    cols=["title","category","intent","price","sell_price","net_profit","margin_pct","distance_km","place","posted_at","url"],
    csv=[cols,...rows.map(x=>cols.map(k=>x[k]??""))].map(r=>r.map(q).join(",")).join("\r\n"),
    href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"})),a=document.createElement("a");
  a.href=href;a.download="market-flow-visible-listings.csv";a.click();setTimeout(()=>URL.revokeObjectURL(href),0);note(`Exported ${rows.length} visible listing${rows.length===1?"":"s"}.`)
}
function clearFilters(){
  cat="All";QS="";SORT="score";KIND="sell";F={profit:false,fresh:false,saved:false,drops:false};ACTIVE_PRESET="";
  ZONES={near:true,nearby:true,unknown:true,far:false};PLACE="";
  render();note("Filters reset.");$("q")?.focus();
}
function products(){
  const g={};sells().filter(x=>ZONES[zoneOf(x)]).forEach(x=>{const k=x.name||x.title;(g[k]??={name:k,cat:x.category,rows:[],asks:0}).rows.push(x)});
  wants().forEach(w=>{if(g[w.name])g[w.name].asks++});
  return Object.values(g).map(p=>{const pos=p.rows.filter(r=>r.net_profit>0),avg=a=>a.reduce((s,r)=>s+(r.net_profit||0),0)/(a.length||1),dem=p.rows.reduce((s,r)=>s+r.demand,0)/p.rows.length;
    return {...p,count:p.rows.length,flips:pos.length,avgNet:avg(pos),best:Math.max(0,...p.rows.map(r=>r.net_profit||0)),demand:Math.round(dem),days:(p.rows.find(r=>r.sell_days)||{}).sell_days,score:avg(pos)*(.5+dem/100)+p.asks*100}}).filter(p=>p.flips>0).sort((a,b)=>b.score-a.score)}
const prodRow=p=>`<div class="fl"><b>${esc(p.name)}</b><div><div class="bar"><i style="width:${p.demand}%"></i></div><small>demand ${p.demand}${p.days?" · sells in ~"+Math.round(p.days)+" d":""}${p.asks?" · "+p.asks+" buyer"+(p.asks>1?"s":"")+" asking":""}</small></div><small>${p.flips} flip${p.flips>1?"s":""} · avg ${peso(p.avgNet)}</small></div>`;

function vFlips(){
  const fl=sells().filter(x=>x.net_profit>0),best=fl.filter(x=>ZONES[zoneOf(x)]).reduce((m,x)=>Math.max(m,x.net_profit),0),L=sortRows(filtered(fl)),pr=products().slice(0,5);
  return `<div class="tiles"><div class="tile"><span class="num">${best?peso(best):"-"}</span><small>best profit on one flip</small></div><div class="tile"><span class="num">${fl.filter(x=>ZONES[zoneOf(x)]).length}</span><small>flips worth doing</small></div><div class="tile"><span class="num">${wants().length}</span><small>buyers asking</small></div><div class="tile"><span class="num">${GONE}</span><small>sold or removed (48 h)</small></div></div>
<h2>Top products to flip</h2><p class="hint">Ranked by profit per item, demand and open buyer requests.</p>${pr.length?`<div class="panel">${pr.map(prodRow).join("")}</div>`:'<div class="empty">Nothing profitable yet. Run a scan, or open this page with ?demo to preview.</div>'}
<h2>Best flips right now</h2><p class="hint">Buy from the seller, sell to the buyer or at the market price. Profit is after fees and travel.</p>${marketControls(fl)}${marketSummary(L)}<div class="list">${L.length?L.slice(0,100).map(card).join(""):'<div class="empty">No flips match. Adjust or reset your filters.</div>'}</div>`}
function vBuy(){
  const rows=KIND==="wanted"?wants():KIND==="all"?ALL:sells(),L=sortRows(filtered(rows));
  return `<h2>Buy</h2><p class="hint">${KIND==="wanted"?'People looking to buy near you.':KIND==="all"?'For-sale listings and wanted posts near you.':'Every listing and group post for sale near you.'}</p>${marketControls(rows,true)}
${marketSummary(L)}<div class="list">${L.length?L.slice(0,100).map((x,i)=>card(x,i)).join(""):LOAD_STATE==="ready"?(ALL.length?'<div class="empty">No items match. Adjust or reset your filters.</div>':'<div class="empty">No listings yet. Run a scan, then refresh.</div>'):""}</div>`}
const sim=(a,b)=>{const A=new Set(String(a).toLowerCase().split(/\W+/).filter(Boolean)),B=new Set(String(b).toLowerCase().split(/\W+/).filter(Boolean));const i=[...A].filter(t=>B.has(t)).length;return i/(A.size+B.size-i||1)};
const med=a=>{const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length?(s.length%2?s[m]:(s[m-1]+s[m])/2):null};
function vSell(){
  const W=filtered(wants()).sort((a,b)=>(num(b.score)??0)-(num(a.score)??0)),stock=TR.filter(t=>t.sell==null),pr=products();
  const stockRows=stock.map(t=>{const m=sells().filter(x=>sim(t.item,x.name||x.title)>=.4).map(x=>x.sell_price||x.price),md=med(m);return `<div class="ag"><div><b>${esc(t.item)}</b><span>${md?`Market about ${peso(md)} from ${m.length} listing${m.length>1?"s":""}. List at ${peso(Math.round(md*.97/50)*50)}. You paid ${peso(t.buy)}.`:"No comparable listings yet. You paid "+peso(t.buy)+"."}</span></div></div>`}).join("");
  return `<h2>Sell</h2><p class="hint">Who wants to buy, what is in demand, and what to list your own stock at.</p>
${marketSummary(marketRows())}<div class="row"><button class="btn" type="button" data-export-visible>Export visible CSV</button></div><h3>Buyers asking near you</h3>${chipRow(wants())}<div class="list">${W.length?W.slice(0,40).map(card).join(""):'<div class="empty">No "wanted" posts yet. Add public Facebook groups in Settings.</div>'}</div>
<h3>In demand</h3>${pr.length?`<div class="panel">${pr.slice(0,12).map(prodRow).join("")}</div>`:'<div class="empty">No data yet.</div>'}
<h3>Your stock</h3>${stockRows||'<div class="empty">Items you log in Profit and have not sold show up here with a suggested price.</div>'}`}
function vProfit(){
  const sold=TR.filter(t=>t.sell!=null),stock=TR.filter(t=>t.sell==null),profit=sold.reduce((s,t)=>s+t.sell-t.buy,0),cost=sold.reduce((s,t)=>s+t.buy,0),byC={};
  sold.forEach(t=>{const c=t.cat||"Other";(byC[c]??=[0,0]);byC[c][0]+=t.sell-t.buy;byC[c][1]++});
  return `<h2>Profit tracker</h2><div class="tiles" id="pSum">${[[peso(profit),"profit"],[cost?Math.round(profit/cost*100)+"%":"-","return"],[stock.length,"in stock"],[peso(stock.reduce((s,t)=>s+t.buy,0)),"money tied up"]].map(a=>`<div class="tile"><span class="num">${esc(a[0])}</span><small>${a[1]}</small></div>`).join("")}</div>
<div class="form"><input id="tItem" placeholder="Item you bought" aria-label="Item you bought"><input id="tBuy" type="number" inputmode="decimal" placeholder="Paid (₱)" aria-label="Paid"><select id="tCat" aria-label="Category">${Object.keys(EMO).map(c=>`<option>${esc(c)}</option>`).join("")}</select><button class="btn pri" id="tAdd">Add item</button></div>
<div id="pList">${TR.length?TR.slice().reverse().map(t=>`<div class="ag"><div><b>${esc(t.item)}</b><span>${esc(t.cat||"Other")}, paid ${peso(t.buy)}${t.sell!=null?", sold "+peso(t.sell)+", "+(t.sell>=t.buy?"+":"")+peso(t.sell-t.buy):""}</span></div><div>${t.sell==null?`<button class="btn" data-sold="${t.id}">Sold</button> `:""}<button class="btn" data-del="${t.id}">Delete</button></div></div>`).join(""):'<div class="empty">Nothing yet. Add what you buy, or tap Bought in a listing preview.</div>'}</div>
<h3>Profit by category</h3><div class="panel" id="pCat">${Object.entries(byC).map(([c,v])=>`<div class="fl"><b>${esc(c)}</b><span></span><small>${v[1]} sold, ${peso(v[0])}</small></div>`).join("")||'<div class="empty">Mark items as sold to see this.</div>'}</div>
${offersHtml()}<div class="row" style="margin-top:12px"><button class="btn" id="tCsv">Export CSV</button></div><p class="hint">Saved on this device only. Clearing browser data erases it, so export now and then.</p>`}
const CATLIST=Object.keys(EMO).filter(c=>c!=="Other");
const GST={active:["On","up"],candidate:["Waiting for check",""],muted:["Muted","warn"],rejected:["Rejected","bad"]};
function lockHtml(){return `<h2>Settings</h2><p class="hint">Enter your passcode to view or change settings.</p><div class="sett"><label for="uPass">Passcode</label><input id="uPass" type="password" autocomplete="current-password"><label class="inl"><input type="checkbox" id="uRem"> Remember on this device</label><div class="row" style="margin-top:12px"><button class="btn pri" id="uGo">Unlock</button></div>${UNLOCK_MSG?`<div class="note">${esc(UNLOCK_MSG)}</div>`:""}</div>`}
function vSettings(){
  if(!SETT)return lockHtml();
  const s=SETT.settings||{},h=SETT.home||{};
  return `<h2>Settings</h2><p class="hint">Applied on the next scan. Leave a box empty for no limit.</p><div class="sett">
<div class="row"><button class="btn" id="lockNow">Lock settings</button></div>
<h3>What to scan</h3><label>Categories</label><div class="checks" id="sCats">${CATLIST.map(c=>`<label><input type="checkbox" value="${esc(c)}"${(s.categories||[]).includes(c)?" checked":""}> ${esc(c)}</label>`).join("")}</div>
<label for="sWatch">Your own searches, run every scan (separate with commas)</label><textarea id="sWatch" rows="2">${esc((s.watch||[]).join(", "))}</textarea>
<h3>Facebook groups</h3><p class="hint">Public groups near you are found and checked automatically. Turn them on or off here, or add your own below.</p>
<div id="gList">${(SETT.groups||[]).length?SETT.groups.map(g=>{const st=GST[g.status]||["",""];return `<div class="ag"><div><b>${esc(String(g.url).replace("https://www.facebook.com/groups/",""))}</b><span><span class="chip ${st[1]}">${st[0]}</span>${g.score!=null?` score ${g.score}, ${g.posts_seen||0} posts, ${Math.round((g.sell_ratio||0)*100)}% for sale, ${Math.round((g.local_ratio||0)*100)}% local`:""}${g.reason?", "+esc(g.reason):""}</span></div><div class="acts">${["active","muted","rejected"].filter(k=>k!==g.status).map(k=>`<button class="btn" data-grp="${esc(g.url)}" data-st="${k}">${{active:"Turn on",muted:"Mute",rejected:"Reject"}[k]}</button>`).join("")}</div></div>`}).join(""):'<div class="empty">No groups found yet. The finder runs during a scan.</div>'}</div>
<label for="sGroups">Add public groups yourself (one link per line)</label><textarea id="sGroups" rows="3" placeholder="https://www.facebook.com/groups/...">${esc((s.groups||[]).join("\n"))}</textarea>
<h3>Location and distance</h3><p class="hint">Near and nearby listings show first. Far ones are kept: show them with the Far button.</p>
<div class="two"><div><label for="sNear">Near means within (km)</label><input id="sNear" type="number" inputmode="decimal" value="${s.near_km??15}"></div><div><label for="sFar">Nearby means within (km)</label><input id="sFar" type="number" inputmode="decimal" value="${s.far_km??50}"></div></div>
<label>Your location (distances are measured from here)</label><div class="two"><input id="hLat" type="number" step="any" placeholder="Latitude" aria-label="Latitude" value="${h.lat??""}"><input id="hLng" type="number" step="any" placeholder="Longitude" aria-label="Longitude" value="${h.lng??""}"></div>
<input id="hName" placeholder="Place name, for example Magalang" aria-label="Place name" value="${esc(h.name||"")}" style="margin-top:8px"><div class="row" style="margin-top:8px"><button class="btn" id="useLoc">Use my current location</button><button class="btn" id="saveHome">Save location</button></div>
<h3>Profit math</h3><p class="hint">Haggling is the discount buyers usually ask for before they agree. Platform and payment fees cover e-wallet or bank charges, packaging, boosts and small costs. Facebook Marketplace and Carousell charge nothing for local meet-ups, so 3% is a safe allowance. Change both to match your real experience.</p>
<div class="two"><div><label for="sHaggle">Haggling (%)</label><input id="sHaggle" type="number" inputmode="decimal" value="${s.haggle_pct??5}"></div><div><label for="sFee">Platform and payment fees (%)</label><input id="sFee" type="number" inputmode="decimal" value="${s.fee_pct??3}"></div></div>
<h3>Alerts</h3><div class="two"><div><label for="sMargin">Return at least (%)</label><input id="sMargin" type="number" inputmode="decimal" value="${s.min_margin||""}"></div><div><label for="sNet">Profit at least (₱)</label><input id="sNet" type="number" inputmode="decimal" value="${s.min_net??""}"></div><div><label for="sPrice">Price at most (₱)</label><input id="sPrice" type="number" inputmode="decimal" value="${s.max_price??""}"></div><div><label for="sKm">Within (km)</label><input id="sKm" type="number" inputmode="decimal" value="${s.max_km??""}"></div></div>
<div class="row" style="margin-top:16px"><button class="btn pri" id="sSave">Save settings</button></div>
<h3>Change passcode</h3><label for="nPass">New passcode (12 characters or more)</label><input id="nPass" type="password" autocomplete="new-password"><div class="row" style="margin-top:8px"><button class="btn" id="chPass">Change passcode</button></div></div>`}
function vPlaces(){
  const rows=ALL.filter(x=>ZONES[zoneOf(x)]),g={};
  rows.forEach(x=>{const k=x.place||"Unknown place",p=g[k]??={name:k,km:null,n:0,cats:{},w:0};p.n++;if(x.intent==="wanted")p.w++;if(x.distance_km!=null)p.km=p.km==null?x.distance_km:Math.min(p.km,x.distance_km);const c=x.category||"Other";p.cats[c]=(p.cats[c]||0)+1});
  const P=Object.values(g).sort((a,b)=>(a.km??1e9)-(b.km??1e9));
  return `<h2>Places</h2><p class="hint">Where listings are, nearest first. Tap a place to see what is for sale there.</p>${zoneRow(ALL)}
<div class="tiles"><div class="tile"><span class="num">${P.length}</span><small>places</small></div><div class="tile"><span class="num">${P[0]?esc(P[0].name):"-"}</span><small>nearest place</small></div><div class="tile"><span class="num">${rows.filter(x=>x.lat!=null).length}</span><small>listings on the map</small></div></div>
<div class="map" id="map" role="region" aria-label="Map of listings"></div>
<div class="panel">${P.map(p=>`<div class="fl place" data-goplace="${esc(p.name==="Unknown place"?"__none":p.name)}" role="button" tabindex="0"><b>${esc(p.name)}</b><div>${Object.entries(p.cats).sort((a,b)=>b[1]-a[1]).map(([c,n])=>`<span class="chip">${esc(c)} ${n}</span>`).join("")}</div><small>${p.km==null?"distance unknown":p.km+" km"}, ${p.n} listing${p.n>1?"s":""}${p.w?`, ${p.w} wanted`:""}</small></div>`).join("")||'<div class="empty">No listings in these zones.</div>'}</div>`}
function initMap(rows){
  if(MAP){MAP.remove();MAP=null}
  const el=$("map");if(!el)return;
  if(!window.L){el.innerHTML='<div class="empty">The map could not load. The list below still works.</div>';return}
  const pts=rows.filter(x=>x.lat!=null&&x.lng!=null);
  if(!pts.length){el.innerHTML='<div class="empty">No mapped listings yet.</div>';return}
  MAP=L.map(el,{scrollWheelZoom:false}).setView([med(pts.map(p=>p.lat)),med(pts.map(p=>p.lng))],10);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:17,attribution:"© OpenStreetMap contributors"}).addTo(MAP);
  const col={near:"#0b8a5f",nearby:"#2540d9",far:"#c4351f",unknown:"#566782"},bounds=[];
  pts.forEach(p=>{const m=L.circleMarker([p.lat,p.lng],{radius:7,color:"#fff",weight:2,fillColor:col[zoneOf(p)],fillOpacity:.9}).addTo(MAP);m.bindTooltip(esc(String(p.title).slice(0,50))+" "+peso(p.price));m.on("click",()=>openSheet(p.hash));bounds.push([p.lat,p.lng])});
  if(bounds.length>1)MAP.fitBounds(bounds,{padding:[24,24],maxZoom:13});
}
function loadingView(){return `<p class="hint" role="status">Loading listings…</p><div class="list" aria-hidden="true">${[1,2,3,4].map(()=>'<div class="skeleton"></div>').join("")}</div>`}
function errorView(){return `<div class="empty"><h2>Listings could not be loaded</h2><p>${esc(LOAD_ERROR||"Check your connection and dashboard configuration, then try again.")}</p><button class="btn pri" id="retryBtn" type="button">Try again</button></div>`}
const URL_KEYS=["view","q","category","sort","status","saved","profit","fresh","drops","zone","place","item"];
function restoreUrlState(){
  const p=new URLSearchParams(location.search),views=new Set(NAV.map(([v])=>v));
  ACTIVE_PRESET="";
  VIEW=views.has(p.get("view"))?p.get("view"):"flips";
  QS=(p.get("q")||"").slice(0,200).trim().toLowerCase();
  cat=(p.get("category")||"All").slice(0,60)||"All";
  SORT=SORTS[p.get("sort")]?p.get("sort"):"score";
  KIND=["sell","wanted","all"].includes(p.get("status"))?p.get("status"):"sell";
  F={profit:p.get("profit")==="1",fresh:p.get("fresh")==="1",saved:p.get("saved")==="1",drops:p.get("drops")==="1"};
  ZONES={near:false,nearby:false,unknown:false,far:false};
  if(p.has("zone")){for(const z of (p.get("zone")||"").split(","))if(Object.prototype.hasOwnProperty.call(ZONES,z))ZONES[z]=true}
  else ZONES={near:true,nearby:true,unknown:true,far:false};
  PLACE=(p.get("place")||"").slice(0,100);
  PENDING_ITEM=/^[A-Za-z0-9_-]{1,100}$/.test(p.get("item")||"")?p.get("item"):"";
}
function syncUrl(){
  const url=new URL(location.href),p=url.searchParams;
  for(const key of URL_KEYS)p.delete(key);
  if(VIEW!=="flips")p.set("view",VIEW);
  if(QS)p.set("q",QS);
  if(cat!=="All")p.set("category",cat);
  if(SORT!=="score")p.set("sort",SORT);
  if(KIND!=="sell")p.set("status",KIND);
  for(const k of ["saved","profit","fresh","drops"])if(F[k])p.set(k,"1");
  const zone=Object.keys(ZONES).filter(k=>ZONES[k]);
  if(zone.join(",")!=="near,nearby,unknown")p.set("zone",zone.join(","));
  if(PLACE)p.set("place",PLACE);
  const item=CUR&&CUR.hash?CUR.hash:PENDING_ITEM;if(item)p.set("item",item);
  history.replaceState(history.state,"",url.pathname+(p.toString()?"?"+p.toString():"")+url.hash);
}
function render(){
  const main=$("main"),nav=$("nav");if(!main||!nav)return;
  const grouped=Object.create(null);marketRows().forEach(x=>{(grouped[x.category||"Other"]??=[]).push(x)});
  MARKET_STATS=Object.create(null);for(const [name,rows] of Object.entries(grouped)){const stats=statsFor(rows);if(stats)MARKET_STATS[name]=stats}
  const lm=ALL.reduce((m,x)=>Math.max(m,timestamp(x.last_seen)||0),0),m=lm?Math.round((Date.now()-lm)/6e4):null;
  const updated=$("upd");if(updated)updated.textContent=DEMO?"Demo data, not your real listings":LOAD_STATE==="loading"&&ALL.length===0?"Loading listings…":m==null?(C.url?"No listings yet":"Not connected"):"Last scan "+(m<60?m+" min":Math.floor(m/60)+" h")+" ago";
  if(!DEMO&&m!=null&&m>180)note("The scanner has not saved anything for over 3 hours. Check the Actions tab on GitHub.");
  try{const nb=sells().filter(isNew).length;navigator.setAppBadge&&navigator.setAppBadge(nb)}catch(e){}
  const savedCount=Object.keys(ST).filter(h=>ST[h]).length;
  nav.innerHTML=NAV.map(n=>`<button type="button" data-v="${n[0]}"${n[0]===VIEW?' aria-current="page"':""}>${svg(n[0])}<span>${n[1]}${n[0]==="buy"&&savedCount?`<span class="badge" aria-label="${savedCount} saved">${savedCount}</span>`:""}</span></button>`).join("");
  main.setAttribute("aria-busy",String(LOAD_STATE==="loading"));
  main.innerHTML=LOAD_STATE==="loading"&&ALL.length===0?loadingView():LOAD_STATE==="error"&&ALL.length===0?errorView():({flips:vFlips,buy:vBuy,sell:vSell,places:vPlaces,profit:vProfit,settings:vSettings}[VIEW]||vFlips)();
  if(VIEW=="places")initMap(ALL.filter(x=>ZONES[zoneOf(x)]));
  if(VIEW=="settings"&&!SETT&&PASS&&!TRIED){TRIED=true;unlock(PASS,false,true)}
  renderCompareBar();syncUrl();
}
function renderCompareBar(){
  const bar=$("compareBar");if(!bar)return;
  COMPARE=COMPARE.filter(hash=>ALL.some(x=>x.hash===hash));
  document.body.classList.toggle("has-compare",COMPARE.length>0);
  bar.hidden=COMPARE.length===0;
  if(bar.hidden){bar.textContent="";return}
  bar.innerHTML=`<div><span class="hint">${COMPARE.length} of 4 listings selected</span><div class="compare-actions"><button class="btn pri" type="button" data-compare-now${COMPARE.length<2?" disabled":""}>Compare now</button><button class="btn" type="button" data-compare-clear>Clear</button></div></div>`
}
function toggleCompare(hash){
  if(COMPARE.includes(hash))COMPARE=COMPARE.filter(h=>h!==hash);
  else if(COMPARE.length>=4){note("Compare up to 4 listings at a time.");return}
  else COMPARE=[...COMPARE,hash];
  render()
}
function comparisonHtml(items){
  const allSell=items.every(x=>x.intent!=="wanted"),prices=allSell?items.map((x,i)=>({i,price:num(x.price)})).filter(x=>x.price!=null&&x.price>0):[],
    bestPrice=prices.length?prices.reduce((a,b)=>a.price<=b.price?a:b).i:-1,
    profits=items.map((x,i)=>({i,value:num(x.net_profit)})).filter(x=>x.value!=null),
    bestProfit=profits.length?profits.reduce((a,b)=>a.value>=b.value?a:b).i:-1;
  const value=(x,key)=>{if(key==="price")return x.price==null?"—":`${x.intent==="wanted"?"Budget":"Asking"}: ${peso(x.price)}`;
    if(key==="deal"){if(x.intent==="wanted")return"—";const s=MARKET_STATS[x.category||"Other"],p=num(x.price);if(!s||s.count<2||s.avg<=0||p==null)return"Insufficient comparables";const pct=Math.round((s.avg-p)/s.avg*100);return pct>0?`${pct}% below average`:pct<0?`${Math.abs(pct)}% above average`:"At average"}
    if(key==="net")return x.net_profit==null?"—":peso(x.net_profit);
    if(key==="margin")return x.margin_pct==null?"—":`${x.margin_pct}%`;
    if(key==="distance")return x.distance_km==null?"Unknown":`${x.distance_km} km`;
    if(key==="condition")return x.condition&&x.condition!=="unknown"?x.condition:"Unknown";
    if(key==="posted")return ago(x.posted_at||x.first_seen)||"Unknown";
    return"—"};
  const rows=[["Status","status"],["Price","price"],["Relative to category","deal"],["Expected net profit","net"],["Estimated return","margin"],["Distance","distance"],["Condition","condition"],["Posted","posted"]];
  return `<div class="compare-table-wrap" role="region" aria-label="Side-by-side listing comparison" tabindex="0"><table class="compare-table"><caption class="hint">Lowest asking price and highest estimated net profit are highlighted where comparable.</caption><thead><tr><th scope="col">Metric</th>${items.map(x=>`<th scope="col" class="compare-title">${esc(x.title)}</th>`).join("")}</tr></thead><tbody>${rows.map(([label,key])=>`<tr><th scope="row">${label}</th>${items.map((x,i)=>{const text=key==="status"?(x.intent==="wanted"?"Wanted":"For sale"):value(x,key),best=key==="price"&&i===bestPrice||key==="net"&&i===bestProfit;return `<td${best?' class="compare-best"':""}>${esc(text)}${best?` <span class="chip deal-chip">${key==="price"?"Best price":"Best value"}</span>`:""}</td>`}).join("")}</tr>`).join("")}</tbody></table></div>`
}
function openCompare(){
  const dialog=$("compareDialog"),content=$("compareContent"),items=COMPARE.map(hash=>ALL.find(x=>x.hash===hash)).filter(Boolean);
  if(items.length<2){note("Select at least 2 listings to compare.");return}
  if(!dialog||typeof dialog.showModal!=="function"){note("This browser does not support the comparison dialog.");return}
  content.innerHTML=comparisonHtml(items);dialog.showModal()
}
function openPriceAlert(hash){
  const item=ALL.find(x=>x.hash===hash),dialog=$("alertDialog");if(!item||!dialog)return;
  ALERT_HASH=hash;$("alertItem").textContent=item.title;
  $("alertTarget").value=PRICE_ALERTS[hash]??(num(item.price)||"");
  $("alertRemove").hidden=!PRICE_ALERTS[hash];
  if(typeof dialog.showModal!=="function"){note("This browser does not support price alerts.");return}
  dialog.showModal();$("alertTarget").focus()
}
function persistAlert(remove=false){
  if(!ALERT_HASH)return;
  const target=num($("alertTarget").value);
  if(!remove&&(target==null||target<=0||target>1e12)){note("Enter a target price greater than 0 and no more than ₱1 trillion.");$("alertTarget").focus();return}
  const next=Object.assign(Object.create(null),PRICE_ALERTS);
  if(remove)delete next[ALERT_HASH];else next[ALERT_HASH]=target;
  if(!writeStored("mf-price-alerts",JSON.stringify(next))){note("Could not save this price alert. Check browser storage settings.");return}
  PRICE_ALERTS=next;$("alertDialog").close();render();note(remove?"Price alert removed.":"Price alert saved.")
}
function commandList(){
  return [...NAV.map(([view,label])=>({id:"view-"+view,label:"Go to "+label,detail:"Navigate to the "+label+" view"})),
    {id:"reset",label:"Reset filters",detail:"Clear search, sort and filters"},
    {id:"saved",label:"Show saved listings",detail:"Open Buy with the Saved filter"},
    {id:"export",label:"Export visible listings",detail:"Download the current result cards as CSV"},
    {id:"refresh",label:"Refresh listings",detail:"Fetch the latest market data"},
    {id:"compare",label:"Compare selected listings",detail:`${COMPARE.length} selected · select up to 4`}]
}
function drawCommands(query=""){
  const list=$("commandList"),q=query.trim().toLowerCase();if(!list)return;
  const matches=commandList().filter(c=>(c.label+" "+c.detail).toLowerCase().includes(q));
  list.innerHTML=matches.length?matches.map(c=>`<button class="btn" type="button" data-command="${c.id}">${esc(c.label)}<small>${esc(c.detail)}</small></button>`).join(""):'<p class="hint">No matching commands.</p>'
}
function openCommands(){
  const dialog=$("commandDialog");if(!dialog||typeof dialog.showModal!=="function"){note("This browser does not support the command palette.");return}
  drawCommands();dialog.showModal();$("commandInput").value="";$("commandInput").focus()
}
function runCommand(id){
  $("commandDialog").close();
  if(id.startsWith("view-")){const view=id.slice(5);VIEW=view;cat="All";QS="";KIND="sell";PLACE="";F={profit:false,fresh:false,saved:false,drops:false};ACTIVE_PRESET="";closeSheet();render();scrollTo(0,0);return}
  if(id==="reset"){clearFilters();return}
  if(id==="saved"){VIEW="buy";cat="All";QS="";KIND="sell";PLACE="";SORT="score";F={profit:false,fresh:false,saved:true,drops:false};ACTIVE_PRESET="";render();return}
  if(id==="export"){exportVisible();return}
  if(id==="refresh"){load(true);return}
  if(id==="compare")openCompare()
}
// ---------- preview sheet ----------
let CUR=null,LASTF=null,PENDING_ITEM="";
async function rpc(name,body){const r=await fetch(API()+"/rest/v1/rpc/"+name,{method:"POST",headers:{...H(),"content-type":"application/json"},body:JSON.stringify(body||{}),signal:AbortSignal.timeout(20000)});if(!r.ok)throw new Error("HTTP "+r.status+(r.status==404?" (run migration-4.sql in Supabase)":""));return r.json()}
const DEMO_PRIV=h=>({seller_name:h.startsWith("w")?"Demo Buyer":"Demo Seller",seller_url:"",seller_rating:4.8,seller_reviews:23,seller_tenure:3,seller_score:88,meetup:"SM Clark entrance",description:h.startsWith("w")?"WTB Nintendo Switch OLED, budget 14k, Mabalacat area. Cash ready, can meet today.":"Barely used, complete with box and charger. Selling because I upgraded. Meetup only."});
async function getPrivateMany(hs){
  if(DEMO){hs.forEach(h=>PRIV[h]=PRIV[h]||DEMO_PRIV(h));return PRIV}
  if(!PASS)return {none:"Unlock Settings with your passcode to see seller and buyer details."};
  const need=hs.filter(h=>!(h in PRIV));
  if(need.length){try{const r=await rpc("mf_get_private",{p_pass:PASS,p_hashes:need});if(!r.ok)return {none:r.error||"Passcode not accepted."};need.forEach(h=>PRIV[h]=null);(r.rows||[]).forEach(p=>PRIV[p.hash]=p)}catch(e){return {none:"Details unavailable: "+e.message}}}
  return PRIV}
async function getHistory(h){
  if(DEMO)return [3100,3000,2900,2700];
  const r=await fetch(API()+"/rest/v1/price_history?select=price,seen_at&order=seen_at.asc&hash=eq."+encodeURIComponent(h),{headers:H(),signal:AbortSignal.timeout(15000)});
  if(!r.ok)throw new Error("HTTP "+r.status);
  const rows=await r.json();if(!Array.isArray(rows))throw new Error("Unexpected price history response");
  return rows.map(p=>num(p.price)).filter(v=>v!=null)
}
const offerText=x=>`Hi! Is the ${(x.name||x.title).slice(0,60)} still available?${x.issues&&x.issues.length?" I noticed "+x.issues[0]+", so":""} Would you accept ${peso(x.offer_price||x.price)}? I can meet ${x.place||x.area||x.location_text?"around "+(x.place||x.area||x.location_text):"anywhere convenient"} and pay cash. Salamat po!`;
function spark(a){if(a.length<2)return"";const mn=Math.min(...a),mx=Math.max(...a),w=300,h=46,pts=a.map((v,i)=>`${(i/(a.length-1)*w).toFixed(1)},${(h-4-(mx==mn?.5:(v-mn)/(mx-mn))*(h-8)).toFixed(1)}`).join(" ");return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="Price history from ${peso(a[0])} to ${peso(a[a.length-1])}"><polyline points="${pts}"/></svg>`}
const kv=rows=>{const r=rows.filter(a=>a[1]!=null&&a[1]!==""&&a[1]!==false);return r.length?`<div class="kv">${r.map(a=>`<span>${esc(a[0])}</span><b>${esc(a[1])}</b>`).join("")}</div>`:""};
const PREC={exact:"Exact coordinates from the listing",town:"Town centre",guess:"Approximate: town name matched",geocoded:"Looked up from the place name",none:"Unknown"};
const OFFER_STATES=["Not contacted","Messaged","Replied","Negotiating","Bought","Dropped"];
function setOffer(h,patch){OF[h]={status:"Not contacted",...(OF[h]||{}),...patch,at:new Date().toISOString()};return writeStored("mf-offers",JSON.stringify(OF))}
function sellerHtml(p){const trust=p.seller_score!=null?` <span class="trust chip ${p.seller_score>=75?"up":p.seller_score>=50?"warn":"bad"}">Trust ${p.seller_score}</span>`:"";
  const nm=safeUrl(p.seller_url)?`<a href="${esc(safeUrl(p.seller_url))}" target="_blank" rel="noopener noreferrer">${esc(p.seller_name||"Profile")}</a>`:esc(p.seller_name||"Unknown");
  return `<div><b>${nm}</b>${trust}</div>`+kv([["Rating",p.seller_rating!=null?p.seller_rating+" ("+(p.seller_reviews||0)+" reviews)":""],["On the platform",p.seller_tenure!=null?p.seller_tenure+" years":""],["Meet-up spot",p.meetup]])}
function sheetHtml(x){
  const w=x.intent==="wanted",sell=x.sell_price||0,hg=Math.round(sell*CFG.haggle_pct/100),fe=Math.round(sell*CFG.fee_pct/100),tr=x.travel_cost||0,u=safeUrl(x.url);
  const imgs=[x.image_url,...(x.images||[])].filter((s,i,a)=>safeUrl(s)&&a.indexOf(s)===i),lvl=["","Minor issues","Major issues"][x.issue_level||0],z=zoneOf(x),o=OF[x.hash]||{status:"Not contacted",note:""};
  const photo=(x.defects||[]).length||(x.inclusions||[]).length||x.case_note||x.photo_notes||x.mismatch;
  const buyerRows=(x.matches||[]).map(m=>w?`<div class="ag"><div><b>${esc(m.title)}</b><span>${peso(m.price)}, you would net ${m.net==null?"?":peso(m.net)}</span></div><button class="btn" data-open="${esc(m.hash)}">Preview</button></div>`
    :`<div class="ag"><div><b>${m.budget?"Budget "+peso(m.budget):"Budget not stated"}</b><span>${esc(m.area||"area not stated")}${m.at?", "+esc(ago(m.at)):""}</span>${m.hash?`<span class="bi" data-bh="${esc(m.hash)}"></span>`:""}</div>${safeUrl(m.url)?`<a class="btn" href="${esc(safeUrl(m.url))}" target="_blank" rel="noopener noreferrer">Open post</a>`:""}</div>`).join("");
  return `<button class="btn x" type="button" data-act="close" aria-label="Close listing details">Close</button><h3 id="detailTitle" style="margin-top:2px">${esc(x.title)}</h3><div>${tags(x)}${x.condition&&x.condition!=="unknown"?`<span class="chip">${esc(x.condition)}</span>`:""}${x.negotiable?'<span class="chip">Negotiable</span>':""}</div>
<div class="row"><button class="btn" type="button" data-act="copyinfo" data-h="${esc(x.hash)}">Copy listing info</button><button class="btn" type="button" data-act="copylink" data-h="${esc(x.hash)}">Copy detail link</button>${navigator.share?`<button class="btn" type="button" data-act="share" data-h="${esc(x.hash)}">Share</button>`:""}</div>
<div class="gal"><div class="main" id="gmain">${imgs[0]?`<img class="big" src="${esc(imgs[0])}" alt="" referrerpolicy="no-referrer" data-rm="">`:EMO[x.category]||"📦"}</div>${imgs.length>1?`<div class="thumbs">${imgs.map((s,i)=>`<img src="${esc(s)}" alt="Photo ${i+1}" data-big="${esc(s)}" referrerpolicy="no-referrer"${i?"":' aria-current="true"'}>`).join("")}</div>`:""}</div>
${x.price_note?`<div class="note">Price corrected. ${esc(x.price_note)}.</div>`:""}${x.summary?`<p>${esc(x.summary)}</p>`:""}
${w?`<h3>Buyer's request</h3>${kv([["Budget",x.price?peso(x.price):"not stated"],["Area",x.place||x.area||x.location_text||"not stated"],["Posted",ago(x.posted_at||x.first_seen)]])}<div id="privBox" class="hint">Loading…</div>`
:`<h3>Profit breakdown</h3><div class="kv"><span>Expected sale price (${esc(BASIS[x.sell_basis]||"no estimate")})</span><b>${sell?peso(sell):"?"}</b><span>Haggling (${CFG.haggle_pct}%)</span><b>-${peso(hg)}</b><span>Platform and payment fees (${CFG.fee_pct}%)</span><b>-${peso(fe)}</b><span>You buy at</span><b>-${peso(x.price)}</b><span>Travel to meet</span><b>-${peso(tr)}</b><span class="tot">Net profit</span><b class="tot">${x.net_profit==null?"?":peso(x.net_profit)}${x.margin_pct!=null?" ("+x.margin_pct+"%)":""}</b></div><div style="margin-top:8px">${spread(x)}</div>
<details><summary>What are haggling and fees?</summary><p class="hint">Haggling is the discount buyers usually ask for before they agree. Platform and payment fees cover e-wallet or bank charges, packaging, boosts and small costs. Meet-ups on Facebook Marketplace and Carousell cost nothing, so these are allowances, not exact charges. You can change both percentages in Settings.</p></details>`}
<h3>Location</h3>${kv([["Place",x.place||x.area||x.location_text],["Distance",x.distance_km!=null?x.distance_km+" km ("+{near:"near",nearby:"nearby",far:"far",unknown:""}[z]+")":"unknown"],["How accurate",PREC[x.geo_precision]||""]])}<div id="meetBox"></div>
<h3>${w?"Sellers who can fill it":"Buyers asking"}</h3>${buyerRows||`<p class="hint">${w?"No seller found yet.":"No buyer asking yet. The sell price is based on "+esc(BASIS[x.sell_basis]||"nothing yet")+"."}</p>`}
<h3>Photo check</h3>${photo?`<div>${(x.defects||[]).map(s=>`<span class="chip bad">${esc(s)}</span>`).join("")}${(x.inclusions||[]).map(s=>`<span class="chip up">${esc(s)}</span>`).join("")}${x.case_note?`<span class="chip">${esc(x.case_note)}</span>`:""}</div>${x.mismatch?'<div class="note">The photos seem to differ from the description. Ask the seller before paying.</div>':""}${x.photo_notes?`<p class="hint">${esc(x.photo_notes)}</p>`:""}`:`<p class="hint">${x.vision_done?"Nothing notable seen in the photos.":"Photos are checked for a few new listings per scan. This one has not been checked yet."}</p>`}
${(x.specs||[]).length||(x.issues||[]).length?`<h3>Specs and issues</h3><div>${(x.specs||[]).map(s=>`<span class="chip">${esc(s)}</span>`).join("")}${(x.issues||[]).map(s=>`<span class="chip bad">${esc(s)}</span>`).join("")}</div>${lvl?`<p class="hint">${lvl}: the profit estimate already allows for this.</p>`:""}`:""}
<h3>All details</h3>${kv([["Brand",x.brand],["Model",x.model],["Color",x.color],["Year",x.year],["Quantity",x.quantity>1?x.quantity:""],["Warranty",x.warranty],["Receipt or box",x.has_receipt?"Yes":""],["Reason for selling",x.reason],["Delivery",x.delivery&&x.delivery!=="unknown"?x.delivery:""],["Negotiable",x.negotiable===true?"Yes":x.negotiable===false?"No":""],["Category",x.category],["Source",String(x.source||"").replace(/_/g," ")],["Posted",ago(x.posted_at)],["First seen",ago(x.first_seen)],...Object.entries(x.extra||{})])||'<p class="hint">No more details yet.</p>'}
<h3>${w?"Buyer":"Seller"}</h3>${w?"":'<div id="privBox" class="hint">Loading…</div>'}
<h3>Description</h3><div id="descBox" class="hint">Loading…</div>
<h3>Price history</h3><div id="histBox" class="hint">Loading…</div>
${w?`<div class="row" style="margin-top:8px">${u?`<a class="btn pri" href="${esc(u)}" target="_blank" rel="noopener noreferrer">Open post</a>`:""}</div>`
:`<h3>Message the seller</h3><textarea class="msg" id="offerTxt" readonly aria-label="Offer message">${esc(offerText(x))}</textarea><div class="row" style="margin-top:8px"><button class="btn pri" type="button" data-act="copyopen" data-h="${esc(x.hash)}">Copy and open listing</button><button class="btn" type="button" data-act="copy">Copy message</button><button class="btn" type="button" data-act="bought" data-h="${esc(x.hash)}">Bought</button></div>
<div class="tr"><label for="ofSel" style="margin:0">Where this deal stands</label><select id="ofSel" data-of="${esc(x.hash)}">${OFFER_STATES.map(s=>`<option${s==o.status?" selected":""}>${s}</option>`).join("")}</select><input data-ofn="${esc(x.hash)}" placeholder="Notes, for example seller replied, meet Saturday" aria-label="Notes" value="${esc(o.note||"")}"></div>`}`}
function fillPrivate(x,P){
  const box=$("privBox"),db=$("descBox");
  if(P.none){if(box)box.textContent=P.none;if(db)db.textContent=P.none;return}
  const p=P[x.hash];
  if(box)box.innerHTML=p?sellerHtml(p):"No details were saved for this one.";
  if(db)db.innerHTML=p&&p.description?`<p style="white-space:pre-wrap;color:var(--ink)">${esc(p.description)}</p>`:(x.has_details?"This listing has no description.":"Not fetched yet. New listings get their full details a few at a time, best price first, so this one will be filled in on a later scan. Open the listing to read it now.");
  if(p&&p.meetup&&$("meetBox"))$("meetBox").innerHTML=kv([["Meet-up spot",p.meetup]]);
  document.querySelectorAll("[data-bh]").forEach(el=>{const b=P[el.dataset.bh];el.innerHTML=b?`${esc(b.seller_name||"Unknown")}${b.seller_score!=null?`, trust ${b.seller_score}`:""}${b.description?`<details><summary>Their post</summary><p style="white-space:pre-wrap">${esc(b.description)}</p></details>`:""}`:""})}
async function openSheet(h){
  const x=ALL.find(y=>y.hash===h),sheet=$("sheet"),veil=$("veil");if(!x||!sheet||!veil)return;LASTF=document.activeElement;CUR=x;PENDING_ITEM="";
  sheet.innerHTML=sheetHtml(x);sheet.setAttribute("aria-labelledby","detailTitle");sheet.hidden=false;veil.hidden=false;sheet.scrollTop=0;document.body.style.overflow="hidden";sheet.focus();syncUrl();
  const P=await getPrivateMany([x.hash,...(x.intent==="wanted"?[]:(x.matches||[]).map(m=>m.hash).filter(Boolean))]);if(CUR!==x)return;fillPrivate(x,P);
  try{const hs=await getHistory(h);if(CUR!==x)return;const history=$("histBox");if(history)history.innerHTML=hs.length>1?spark(hs)+`<div class="hint">${peso(hs[0])} to ${peso(hs[hs.length-1])} over ${hs.length} scans</div>`:"No price changes recorded yet."}
  catch(e){if(CUR===x){const history=$("histBox");if(history)history.textContent="Price history is unavailable.";note("Could not load price history: "+e.message)}}
}
function closeSheet(){CUR=null;const sheet=$("sheet"),veil=$("veil");if(sheet)sheet.hidden=true;if(veil)veil.hidden=true;document.body.style.overflow="";if(LASTF&&LASTF.focus&&document.contains(LASTF))LASTF.focus();LASTF=null;syncUrl()}
function detailUrl(hash){const u=new URL(location.href);u.searchParams.set("item",hash);return u.href}
async function copyText(text){
  try{if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(text);return true}}catch(e){}
  const area=document.createElement("textarea");area.value=text;area.setAttribute("readonly","");area.style.position="fixed";area.style.opacity="0";document.body.appendChild(area);area.select();
  let copied=false;try{copied=!!document.execCommand("copy")}catch(e){}area.remove();return copied
}
function addTrade(item,cat,buy){TR.push({id:Date.now()+Math.floor(Math.random()*999),item,cat:cat||"Other",buy,boughtAt:new Date().toISOString(),sell:null});return saveTR()}
// ---------- events ----------
document.addEventListener("click",async e=>{
  const t=e.target instanceof Element?e.target:null;if(!t)return;const act=t.closest("[data-act]");
  if(act){const a=act.dataset.act,h=act.dataset.h;
    if(a=="close")closeSheet();
    if(a=="compare"){toggleCompare(h);return}
    if(a=="alert"){openPriceAlert(h);return}
    if(a=="save"){ST[h]=!ST[h];if(writeStored("mf-saved",JSON.stringify(ST))){note(ST[h]?"Saved item.":"Removed from saved items.");render()}else{ST[h]=!ST[h];note("Could not save this item. Check browser storage settings.")}}
    if(a=="copy"){const field=$("offerTxt"),ok=field&&await copyText(field.value);note(ok?"Offer message copied.":"Could not copy the offer message.");if(ok)act.textContent="Copied"}
    if(a=="copylink"){const ok=await copyText(detailUrl(h));note(ok?"Shareable listing link copied.":"Could not copy the listing link.")}
    if(a=="copyinfo"){const x=ALL.find(y=>y.hash===h);if(x){const info=[x.title,peso(x.price),x.place||x.area||x.location_text||"",safeUrl(x.url)].filter(Boolean).join("\n");note(await copyText(info)?"Listing details copied.":"Could not copy listing details.")}}
      if(a=="bought"){const x=ALL.find(y=>y.hash===h),n=parseFloat(prompt("How much did you pay (₱)?",x&&x.price));if(x&&Number.isFinite(n)&&n>0){note(addTrade(x.title,x.category,n)?"Added to your profit tracker.":"Added for this session, but browser storage is unavailable.");act.textContent="Added to Profit"}}
    return}
  const nb=t.closest("#nav [data-v]");if(nb){VIEW=nb.dataset.v;cat="All";QS="";KIND="sell";PLACE="";F={profit:false,fresh:false,saved:false,drops:false};ACTIVE_PRESET="";closeSheet();render();scrollTo(0,0);return}
  const big=t.closest("[data-big]");if(big){const main=$("gmain");if(main)main.innerHTML=`<img class="big" src="${esc(big.dataset.big)}" alt="" referrerpolicy="no-referrer">`;document.querySelectorAll(".thumbs img").forEach(i=>i.setAttribute("aria-current",String(i===big)));return}
  const cb=t.closest("[data-cat]");if(cb){cat=cb.dataset.cat;ACTIVE_PRESET="";render();return}
  const fb=t.closest("[data-f]");if(fb){F[fb.dataset.f]=!F[fb.dataset.f];ACTIVE_PRESET="";render();return}
  if(t.closest("[data-reset]")){clearFilters();return}
  if(t.closest("[data-refresh]")){load(true);return}
  const op=t.closest("[data-open]");if(op&&!t.closest("a")){openSheet(op.dataset.open);return}
  if(t.id=="veil"){closeSheet();return}
  const sold=t.dataset.sold,del=t.dataset.del;
  if(sold){const r=TR.find(x=>x.id==sold),value=prompt("Sold for (₱)?"),p=value===null?NaN:Number(value);if(r&&Number.isFinite(p)&&p>=0){r.sell=p;r.soldAt=new Date().toISOString();note(saveTR()?"Sale recorded.":"Sale recorded for this session, but browser storage is unavailable.");render()}return}
  if(del){if(confirm("Delete this item?")){TR=TR.filter(x=>x.id!=del);note(saveTR()?"Item deleted.":"Deleted for this session, but browser storage is unavailable.");render()}return}
  if(t.id=="retryBtn"){load();return}
  if(t.id=="tAdd"){const item=$("tItem").value.trim(),buy=parseFloat($("tBuy").value);if(!item||!Number.isFinite(buy)||!(buy>0)){note("Enter the item and a valid amount paid.");return}note(addTrade(item,$("tCat").value,buy)?"Item added to your profit tracker.":"Added for this session, but browser storage is unavailable.");render();return}
  if(t.id=="tCsv"){const q=v=>{const s=String(v??""),safe=typeof v==="string"&&/^[\s]*[=+\-@]/.test(s)?"'"+s:s;return'"'+safe.replace(/"/g,'""')+'"'};const rows=[["item","category","paid","sold_for","profit","bought_at","sold_at"],...TR.map(r=>[r.item,r.cat,r.buy,r.sell??"",r.sell==null?"":r.sell-r.buy,r.boughtAt||"",r.soldAt||""])];const a=document.createElement("a"),href=URL.createObjectURL(new Blob([rows.map(r=>r.map(q).join(",")).join("\n")],{type:"text/csv"}));a.href=href;a.download="market-flow-profit.csv";a.click();setTimeout(()=>URL.revokeObjectURL(href),0);return}
  if(t.id=="sSave"){saveSettings();return}
  if(t.id=="scanBtn"){scanNow(t);return}
});
document.addEventListener("input",e=>{if(e.target.id==="q"){QS=e.target.value.trim().toLowerCase();ACTIVE_PRESET="";const pos=e.target.selectionStart;clearTimeout(SEARCH_TIMER);SEARCH_TIMER=setTimeout(()=>{render();const q=$("q");if(q){q.focus();q.setSelectionRange(pos,pos)}},180)}
  if(e.target.id==="commandInput")drawCommands(e.target.value)});
document.addEventListener("change",e=>{
  if(e.target.id==="sort"&&SORTS[e.target.value]){SORT=e.target.value;ACTIVE_PRESET="";render()}
  if(e.target.id==="status"&&["sell","wanted","all"].includes(e.target.value)){KIND=e.target.value;cat="All";ACTIVE_PRESET="";render()}
  if(e.target.id==="presetSelect"&&e.target.value){const name=e.target.value;if(Object.prototype.hasOwnProperty.call(PRESETS,name)&&applyPreset(PRESETS[name])){ACTIVE_PRESET=name;render()}else note("This saved preset is invalid.")}
});
document.addEventListener("keydown",e=>{
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&e.key.toLowerCase()==="k"){e.preventDefault();const palette=$("commandDialog");if(palette.open)palette.close();else openCommands();return}
  if($("commandDialog")?.open&&(e.key==="ArrowDown"||e.key==="ArrowUp")){
    const buttons=[...$("commandList").querySelectorAll("button[data-command]")];if(buttons.length){e.preventDefault();const index=buttons.indexOf(document.activeElement),step=e.key==="ArrowDown"?1:-1;buttons[(index+step+buttons.length)%buttons.length].focus()}return
  }
  if(e.key==="Enter"&&e.target.id==="commandInput"){const first=$("commandList").querySelector("button[data-command]");if(first){e.preventDefault();first.click();return}}
  if(e.key==="Escape"){
    const dialog=["commandDialog","alertDialog","compareDialog"].map($).find(d=>d&&d.open);
    if(dialog){dialog.close();return}
    if(CUR){closeSheet();return}
  }
  if(e.key!=="Tab"||!CUR)return;
  const sheet=$("sheet"),focusable=sheet?[...sheet.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(el=>!el.hidden):[];
  if(!focusable.length){e.preventDefault();sheet&&sheet.focus();return}
  const first=focusable[0],last=focusable[focusable.length-1];
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
});
// ---------- settings (locked behind the passcode) ----------
const bounded=(value,fallback,min,max)=>{const n=num(value);return n!=null&&n>=min&&n<=max?n:fallback};
const pickCfg=s=>({near_km:bounded(s.near_km,15,1,500),far_km:bounded(s.far_km,50,1,2000),haggle_pct:bounded(s.haggle_pct,5,0,40),fee_pct:bounded(s.fee_pct,3,0,40)});
async function unlock(p,remember,silent){
  if(DEMO){SETT={settings:{categories:["Gaming","Phones"],watch:[],groups:[],near_km:15,far_km:50,haggle_pct:5,fee_pct:3},home:{lat:15.2147,lng:120.6586,name:"Magalang"},groups:DEMO_GROUPS};PASS="demo";render();return}
  try{
    const r=await rpc("mf_get_settings",{p_pass:p});if(!r.ok)throw new Error(r.error||"Locked");
    SETT=r;PASS=p;CFG=pickCfg(r.settings||{});UNLOCK_MSG="";PRIV={};
    try{sessionStorage.setItem("mf-pass-s",p);if(remember)localStorage.setItem("mf-pass",p)}catch(e){}
  }catch(e){SETT=null;PASS="";UNLOCK_MSG=silent?"":e.message;try{sessionStorage.removeItem("mf-pass-s");localStorage.removeItem("mf-pass")}catch(x){}}
  render()}
function lockNow(){SETT=null;PASS="";PRIV={};TRIED=true;try{sessionStorage.removeItem("mf-pass-s");localStorage.removeItem("mf-pass")}catch(e){}render()}
async function saveSettings(){
  const n=id=>{const v=$(id).value.trim();return v===""?null:Number(v)},split=(v,re)=>v.split(re).map(s=>s.trim()).filter(Boolean);
  const watch=split($("sWatch").value,","),categories=[...document.querySelectorAll("#sCats input:checked")].map(i=>i.value);
  const rawGroups=split($("sGroups").value,/[\n,]/),groups=[];
  for(const value of rawGroups){
    try{const u=new URL(value);if(u.protocol!=="https:"||!["facebook.com","www.facebook.com"].includes(u.hostname.toLowerCase())||!/^\/groups\/[A-Za-z0-9._-]+\/?$/.test(u.pathname))throw new Error();groups.push("https://www.facebook.com"+u.pathname.replace(/\/$/,""))}
    catch(e){note("Each group must be a public Facebook group link, such as https://www.facebook.com/groups/name.");return}
  }
  const p={watch,categories,groups,min_margin:n("sMargin"),min_net:n("sNet"),max_price:n("sPrice"),max_km:n("sKm"),near_km:n("sNear"),far_km:n("sFar"),haggle_pct:n("sHaggle"),fee_pct:n("sFee")};
  if(watch.length>40||watch.some(q=>q.length>100)||groups.length>20||categories.some(c=>!CATLIST.includes(c))){note("Reduce custom searches to 40 and groups to 20; each search must be under 100 characters.");return}
  const numeric=Object.values(p).filter(v=>typeof v==="number");
  if(numeric.some(v=>!Number.isFinite(v)||v<0)||p.near_km!=null&&(p.near_km<1||p.near_km>500)||p.far_km!=null&&(p.far_km<1||p.far_km>2000)||
    p.haggle_pct!=null&&p.haggle_pct>40||p.fee_pct!=null&&p.fee_pct>40||p.max_km!=null&&p.max_km>20000){
    note("Check the numeric settings: distances, prices and limits must be non-negative; near/far and fee values must be within their allowed ranges.");return
  }
  if(p.near_km!=null&&p.far_km!=null&&p.far_km<p.near_km){note("The nearby distance must be at least as large as the near distance.");return}
  if(DEMO){note("Demo mode: nothing is saved.");return}
  try{const r=await rpc("mf_save_settings",{p_pass:PASS,p});if(!r.ok)throw new Error(r.error||"Not saved");SETT.settings={...SETT.settings,...p};CFG=pickCfg(SETT.settings);render();note("Settings saved. They apply on the next scan.")}catch(e){note("Could not save: "+e.message)}}
async function setGroup(url,status){
  if(DEMO){const g=DEMO_GROUPS.find(x=>x.url==url);if(g)g.status=status;render();return}
  try{const r=await rpc("mf_set_group",{p_pass:PASS,p_url:url,p_status:status});if(!r.ok)throw new Error(r.error||"Not saved");await unlock(PASS)}catch(e){note("Could not update the group: "+e.message)}}
async function saveHome(){
  const lat=$("hLat").value.trim(),lng=$("hLng").value.trim(),la=Number(lat),lo=Number(lng);
  if(!lat||!lng||!Number.isFinite(la)||!Number.isFinite(lo)||la < -90||la>90||lo < -180||lo>180){note("Enter valid coordinates (latitude -90 to 90, longitude -180 to 180), or use your current location.");return}
  if(DEMO){note("Demo mode: nothing is saved.");return}
  try{const r=await rpc("mf_save_home",{p_pass:PASS,p_lat:la,p_lng:lo,p_name:$("hName").value});if(!r.ok)throw new Error(r.error||"Not saved");SETT.home={lat:la,lng:lo,name:$("hName").value};note("Location saved. Distances use it from the next scan.")}catch(e){note("Could not save the location: "+e.message)}}
function useLoc(){
  if(!navigator.geolocation){note("This browser cannot share your location. Type the coordinates instead.");return}
  navigator.geolocation.getCurrentPosition(pos=>{$("hLat").value=pos.coords.latitude.toFixed(5);$("hLng").value=pos.coords.longitude.toFixed(5);saveHome()},err=>note("Could not get your location: "+err.message),{enableHighAccuracy:true,timeout:15000})}
async function changePass(){
  const np=$("nPass").value;if(np.length<12){note("Use at least 12 characters.");return}
  if(DEMO){note("Demo mode: nothing is saved.");return}
  try{const r=await rpc("mf_change_pass",{p_pass:PASS,p_new:np});if(!r.ok)throw new Error(r.error||"Not changed");PASS=np;try{sessionStorage.setItem("mf-pass-s",np);if(localStorage.getItem("mf-pass"))localStorage.setItem("mf-pass",np)}catch(e){}$("nPass").value="";note("Passcode changed.")}catch(e){note("Could not change it: "+e.message)}}
document.addEventListener("click",async e=>{
  const t=e.target instanceof Element?e.target:null;if(!t)return;
  const close=t.closest("[data-dialog-close]");if(close){$(close.dataset.dialogClose)?.close();return}
  const command=t.closest("[data-command]");if(command){runCommand(command.dataset.command);return}
  if(t.id==="commandBtn"){openCommands();return}
  if(t.id==="presetSave"){savePreset();return}
  if(t.id==="presetDelete"){removePreset();return}
  if(t.closest("[data-export-visible]")){exportVisible();return}
  if(t.closest("[data-compare-now]")){openCompare();return}
  if(t.closest("[data-compare-clear]")){COMPARE=[];render();return}
  if(t.id==="alertSave"){persistAlert();return}
  if(t.id==="alertRemove"){persistAlert(true);return}
  const z=t.closest("[data-z]");if(z){ZONES[z.dataset.z]=!ZONES[z.dataset.z];ACTIVE_PRESET="";render();return}
  const gp=t.closest("[data-goplace]");if(gp){PLACE=gp.dataset.goplace||"__none";VIEW="buy";cat="All";ACTIVE_PRESET="";render();scrollTo(0,0);return}
  const pl=t.closest("[data-place]");if(pl){PLACE=pl.dataset.place;ACTIVE_PRESET="";render();return}
  const act=t.closest("[data-act]");
  if(act&&act.dataset.act==="copyopen"){
    const x=ALL.find(y=>y.hash===act.dataset.h),field=$("offerTxt");if(!x||!field)return;
    if(!await copyText(field.value)){note("Could not copy the offer. Allow clipboard access and try again.");return}
    if(!OF[x.hash]||OF[x.hash].status==="Not contacted")setOffer(x.hash,{status:"Messaged"});
    const sel=$("ofSel");if(sel)sel.value=OF[x.hash].status;
    const u=safeUrl(x.url);if(u)window.open(u,"_blank","noopener,noreferrer");
    note("Offer copied. Paste it into the listing chat.");return}
  if(act&&act.dataset.act==="share"){
    const x=ALL.find(y=>y.hash===act.dataset.h);if(!x||!navigator.share)return;
    try{await navigator.share({title:x.title,text:$("offerTxt")?.value||x.title,url:detailUrl(x.hash)})}
    catch(err){if(err.name!=="AbortError")note("Could not share this listing: "+err.message)}
    return}
  const g=t.closest("[data-grp]");if(g){setGroup(g.dataset.grp,g.dataset.st);return}
  if(t.id=="uGo"){unlock($("uPass").value,$("uRem").checked);return}
  if(t.id=="lockNow"){lockNow();return}
  if(t.id=="useLoc"){useLoc();return}
  if(t.id=="saveHome"){saveHome();return}
  if(t.id=="chPass"){changePass();return}
});
document.addEventListener("change",e=>{const t=e.target;if(t.dataset&&t.dataset.of&&!setOffer(t.dataset.of,{status:t.value}))note("Deal status updated for this session, but browser storage is unavailable.")});
document.addEventListener("input",e=>{const t=e.target;if(t.dataset&&t.dataset.ofn)setOffer(t.dataset.ofn,{note:t.value})});
document.addEventListener("keydown",e=>{const el=e.target.closest&&e.target.closest("[data-goplace]");if(el&&(e.key=="Enter"||e.key==" ")){e.preventDefault();el.click()}if(e.key=="Enter"&&e.target.id=="uPass")$("uGo").click()});
document.addEventListener("error",e=>{const t=e.target;if(t&&t.tagName==="IMG"&&t.hasAttribute("data-rm"))t.remove()},true);
window.addEventListener("popstate",()=>{
  restoreUrlState();render();
  if(PENDING_ITEM&&ALL.some(x=>x.hash===PENDING_ITEM))openSheet(PENDING_ITEM);
  else if(CUR)closeSheet();
  else if(PENDING_ITEM&&LOAD_STATE==="ready"){PENDING_ITEM="";syncUrl()}
});
function offersHtml(){const rows=Object.entries(OF).filter(([,o])=>o.status!=="Not contacted");return `<h3>Deals in progress</h3>${rows.length?rows.sort((a,b)=>String(b[1].at).localeCompare(String(a[1].at))).map(([h,o])=>{const x=ALL.find(y=>y.hash==h);return `<div class="ag"><div><b>${esc(x?x.title:"Listing")}</b><span><span class="chip ${o.status=="Bought"?"up":o.status=="Dropped"?"bad":"warn"}">${esc(o.status)}</span> ${esc(o.note||"")}</span></div>${x?`<button class="btn" data-open="${esc(h)}">Open</button>`:""}</div>`}).join(""):'<div class="empty">Messages you copy from a listing show up here, with their status.</div>'}`}
// ---------- scan now ----------
async function scanNow(b){
  const last=num(readStored("mf-last-scan","0"))||0;
  if(Date.now()-last<6e5){note("A scan was started less than 10 minutes ago. Please wait for it to finish.");return}
  const seg=location.pathname.split("/").filter(Boolean)[0];
  const repo=C.repo||(location.hostname.endsWith(".github.io")&&seg?location.hostname.replace(/\.github\.io$/,"")+"/"+seg:"");
  if(typeof repo!=="string"||!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)){note('Scan now needs a valid "owner/repository" in docs/config.js.');return}
  let tk=readStored("mf-gh-token","");
  if(!tk){tk=prompt("Paste a GitHub fine-grained token for this one repo with Actions: Read and write permission. It is stored only in this browser.");if(!tk)return;tk=tk.trim();if(!tk)return;writeStored("mf-gh-token",tk)}
  b.disabled=true;b.textContent="Starting…";
  try{
    const r=await fetch(`https://api.github.com/repos/${repo}/actions/workflows/scan.yml/dispatches`,{method:"POST",headers:{Authorization:"Bearer "+tk,Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"},body:JSON.stringify({ref:"main"}),signal:AbortSignal.timeout(20000)});
    if(r.status!==204)throw Object.assign(new Error("HTTP "+r.status),{status:r.status});
    writeStored("mf-last-scan",String(Date.now()));
    note("Scan started. New listings should appear in a few minutes. This page refreshes by itself.");
  }catch(err){
    if([401,403,404].includes(err.status)){try{localStorage.removeItem("mf-gh-token")}catch(x){}note("GitHub refused the token ("+err.message+"). Create a fine-grained token for this repo with Actions: Read and write, then try again.")}
    else note("Could not start the scan: "+err.message);
  }finally{b.disabled=false;b.textContent="Scan now"}}
// ---------- data ----------
const DEMO_GROUPS=[{url:"https://www.facebook.com/groups/pampangabuyandsell",status:"active",score:.78,posts_seen:12,sell_ratio:.8,local_ratio:.7},{url:"https://www.facebook.com/groups/gadgetsph",status:"candidate"},{url:"https://www.facebook.com/groups/manilaelectronics",status:"rejected",score:.2,posts_seen:9,sell_ratio:.3,local_ratio:.1,reason:"mostly not for sale or not local"}];
const DEMO_ROWS=()=>{const t=m=>new Date(Date.now()-m*6e4).toISOString(),b={source:"facebook_marketplace",kind:"listing",intent:"sell",specs:[],issues:[],images:[],matches:[],defects:[],inclusions:[],extra:{},last_seen:t(2),demand:80,issue_level:0,comments:0,geo_precision:"town",has_details:true,vision_done:true};return [
{...b,hash:"d1",category:"Gaming",title:"Nintendo Switch OLED, with dock and 2 games",name:"switch oled",price:10500,sell_price:13200,sell_basis:"buyer",confidence:"A",net_profit:1200,margin_pct:11,travel_cost:60,score:84,demand:92,place:"Angeles",lat:15.15,lng:120.59,distance_km:10.8,geo_precision:"exact",condition:"good",specs:["64GB","OLED screen","Dock and charger","2 games"],issues:["Light scratch on dock"],defects:["Light scratch on dock"],inclusions:["Box","Charger","Dock","Case"],case_note:"Carrying case included",photo_notes:"Console and dock look clean; a small scratch is visible on the dock.",issue_level:1,summary:"Switch OLED in good condition with dock, charger and two games.",brand:"Nintendo",model:"OLED",color:"White",year:2022,has_receipt:true,reason:"Upgrading",delivery:"meetup",negotiable:true,extra:{"Storage":"64GB","Battery":"Good"},offer_price:9500,sell_days:3,price_drop_pct:12,first_seen:t(40),posted_at:t(40),matches:[{hash:"w1",url:"https://www.facebook.com/groups/demo/posts/1",budget:14000,area:"Mabalacat",at:t(120)}]},
{...b,hash:"d2",category:"Desktops & Parts",title:"RTX 3060 12GB, used 1 year",name:"rtx 3060",price:9000,sell_price:11800,sell_basis:"sold",confidence:"B",net_profit:1700,margin_pct:19,travel_cost:40,score:78,demand:85,place:"Magalang",lat:15.21,lng:120.66,distance_km:1.2,condition:"good",specs:["12GB GDDR6","Dual fan"],summary:"RTX 3060 12GB used for a year, never mined.",offer_price:8500,sell_days:2,first_seen:t(300),posted_at:t(300)},
{...b,hash:"d3",category:"Phones",title:"iPhone 11 128GB, battery 82%",name:"iphone 11",price:13000,sell_price:11000,sell_basis:"asking",confidence:"C",net_profit:-3100,margin_pct:-24,travel_cost:200,score:40,demand:95,place:"Clark",lat:15.19,lng:120.55,distance_km:12,condition:"fair",issues:["Battery 82%"],issue_level:1,price_note:"Listed as 13, treated as ₱13,000",listed_price:13,offer_price:8500,mismatch:true,has_details:false,vision_done:false,first_seen:t(900),posted_at:t(900)},
{...b,hash:"d4",category:"Peripherals",title:"Keychron K2 mechanical keyboard",name:"keychron k2",price:2200,sell_price:3000,sell_basis:"ai",confidence:"D",net_profit:340,margin_pct:15,travel_cost:30,score:55,demand:70,place:"San Fernando",lat:15.03,lng:120.69,distance_km:20,geo_precision:"guess",specs:["75% layout","Brown switches"],offer_price:2000,first_seen:t(2000),posted_at:t(2000)},
{...b,hash:"d5",category:"Laptops",title:"MacBook Air M1 8GB 256GB",name:"macbook air m1",price:33000,sell_price:39000,sell_basis:"sold",confidence:"B",net_profit:2200,margin_pct:7,travel_cost:340,score:62,demand:88,place:"Manila",lat:14.6,lng:120.98,distance_km:86,condition:"like new",specs:["M1","8GB RAM","256GB SSD"],offer_price:30500,first_seen:t(700),posted_at:t(700)},
{...b,hash:"d6",category:"Audio",title:"AirPods Pro 2, sealed",name:"airpods pro 2",price:7200,sell_price:9000,sell_basis:"asking",confidence:"C",net_profit:610,margin_pct:8,travel_cost:0,score:50,demand:80,place:"",distance_km:null,geo_precision:"none",offer_price:6500,first_seen:t(1500),posted_at:t(1500)},
{...b,hash:"d7",category:"Gaming",title:"Nintendo Switch Lite with carry case",name:"switch lite",price:6000,sell_price:8000,sell_basis:"asking",confidence:"C",net_profit:900,margin_pct:15,travel_cost:40,score:58,demand:75,place:"Mabalacat",lat:15.22,lng:120.57,distance_km:9.4,condition:"good",specs:["32GB","Includes carry case"],summary:"Switch Lite with a carry case in good condition.",offer_price:5500,first_seen:t(150),posted_at:t(150)},
{...b,hash:"w1",category:"Gaming",kind:"post",source:"facebook_groups",intent:"wanted",title:"WTB Nintendo Switch OLED, budget 14k",name:"switch oled",price:14000,score:70,demand:80,place:"Mabalacat",lat:15.22,lng:120.57,distance_km:9.4,url:"https://www.facebook.com/groups/demo/posts/1",first_seen:t(120),posted_at:t(120),matches:[{hash:"d1",title:"Nintendo Switch OLED, with dock and 2 games",price:10500,net:1200}]},
{...b,hash:"w2",category:"Desktops & Parts",kind:"post",source:"facebook_groups",intent:"wanted",title:"Looking for RTX 3060, up to 12k",name:"rtx 3060",price:12000,score:62,demand:75,place:"Angeles",lat:15.15,lng:120.59,distance_km:10.8,url:"https://www.facebook.com/groups/demo/posts/2",first_seen:t(500),posted_at:t(500),matches:[{hash:"d2",title:"RTX 3060 12GB, used 1 year",price:9000,net:1900}]}]};
async function loadCfg(){if(DEMO||!API()||typeof C.anonKey!=="string"||!C.anonKey)return;try{const c=await rpc("mf_public_config",{});if(c&&c.near_km!=null)CFG=pickCfg(c)}catch(e){console.warn("Could not load public dashboard settings:",e.message)}}
async function load(showToast=false){
  if(LOAD_BUSY){if(showToast)note("A listings refresh is already in progress.");return}
  LOAD_BUSY=true;LOAD_ERROR="";if(!ALL.length){LOAD_STATE="loading";render()}
  if(DEMO){ALL=DEMO_ROWS();GONE=3;LOAD_STATE="ready";LOAD_BUSY=false;render();if(PENDING_ITEM&&ALL.some(x=>x.hash===PENDING_ITEM))openSheet(PENDING_ITEM);if(showToast)note("Demo listings refreshed.");return}
  if(!API()||typeof C.anonKey!=="string"||!C.anonKey.trim()){
    LOAD_STATE="error";LOAD_ERROR="Add a valid HTTPS Supabase project URL and its public anon key in docs/config.js.";LOAD_BUSY=false;render();return
  }
  try{
    const since=new Date(Date.now()-48*36e5).toISOString();
    const fields="hash,source,url,title,name,category,price,demand,score,distance_km,location_text,image_url,comments,posted_at,first_seen,last_seen,removed_at,intent,kind,brand,specs,condition,issues,issue_level,summary,images,sell_price,sell_basis,confidence,net_profit,margin_pct,travel_cost,offer_price,price_drop_pct,matches,negotiable,area,place,region,geo_precision,lat,lng,model,color,year,quantity,warranty,has_receipt,reason,delivery,extra,defects,inclusions,case_note,photo_notes,mismatch,has_details,vision_done,price_note,listed_price,sell_days";
    const r=await fetch(API()+"/rest/v1/listings?select="+fields+"&last_seen=gte."+encodeURIComponent(since)+"&order=score.desc&limit=600",{headers:H(),signal:AbortSignal.timeout(20000)});
    if(!r.ok)throw new Error("HTTP "+r.status);
    const raw=await r.json();if(!Array.isArray(raw))throw new Error("Unexpected listings response");
    const strings=v=>Array.isArray(v)?v.filter(x=>typeof x==="string"):[],rows=raw.filter(x=>isRecord(x)&&typeof x.hash==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(x.hash)&&typeof x.title==="string").map(x=>({...x,
      price:num(x.price),sell_price:num(x.sell_price),net_profit:num(x.net_profit),margin_pct:num(x.margin_pct),demand:num(x.demand),score:num(x.score),
      distance_km:num(x.distance_km),sell_days:num(x.sell_days),travel_cost:num(x.travel_cost),offer_price:num(x.offer_price),lat:num(x.lat),lng:num(x.lng),
      price_drop_pct:num(x.price_drop_pct)||0,intent:x.intent==="wanted"?"wanted":"sell",
      specs:strings(x.specs),issues:strings(x.issues),images:strings(x.images),matches:Array.isArray(x.matches)?x.matches.filter(isRecord):[],
      defects:strings(x.defects),inclusions:strings(x.inclusions),extra:isRecord(x.extra)?x.extra:{}}));
    GONE=rows.filter(x=>x.removed_at).length;ALL=rows.filter(x=>!x.removed_at);
    LOAD_STATE="ready";LOAD_ERROR="";
    if(!CUR&&!document.querySelector("#main input:focus, #main textarea:focus"))note("");
    render();if(showToast)note("Listings refreshed.");if(PENDING_ITEM){if(ALL.some(x=>x.hash===PENDING_ITEM))openSheet(PENDING_ITEM);else{PENDING_ITEM="";syncUrl();note("That shared listing is no longer available in the recent listings.")}}
  }catch(e){
    LOAD_ERROR="Could not load listings. Check the connection, public key, and that the Supabase schema and migrations are applied.";
    LOAD_STATE=ALL.length?"ready":"error";render();note("Could not refresh listings: "+e.message,7000)
  }finally{LOAD_BUSY=false}
}
restoreUrlState();render();
loadCfg().then(load).catch(e=>{LOAD_ERROR="Dashboard initialization failed.";LOAD_STATE=ALL.length?"ready":"error";LOAD_BUSY=false;render();note("Dashboard initialization failed: "+e.message,7000)});
setInterval(()=>{if(!document.hidden&&!CUR&&VIEW!=="settings"&&VIEW!=="profit"&&!document.querySelector("#main input:focus, #main textarea:focus, #main select:focus, #main button:focus"))load()},60000);
if("serviceWorker"in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
