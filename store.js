(() => {
  const cfg=window.AK_CONFIG||{}, status=document.getElementById("status");
  const grid=document.getElementById("apps"), search=document.getElementById("search"), cats=document.getElementById("categories");
  const legacyCategories=["Games","Music","Learning","Entertainment","Apps"];
  const notSpecified="Not Specified";
  if(!window.supabase||!cfg.SUPABASE_URL||!cfg.SUPABASE_ANON_KEY){status.textContent="Setup needed: check config.js.";return;}
  const db=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
  document.documentElement.style.setProperty("--store-wallpaper-url","#000");
  let rows=[],categoryNames=[],selectedCategory="All Apps",loadedLimit=20,catsExpanded=false;
  const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  // Icons live in Supabase (icon_url), not in this repo. Use the plain URL:
  // Supabase image transforms are off on this project (403), so a WebP rewrite only slows icons down.
  // Extra download links: one extra URL lives in download_url2/download_name2; two or more are a JSON array of {url,name} in download_url2.
  function extraDownloads(app){const raw=String(app.download_url2||"").trim();if(!raw)return [];if(raw.charAt(0)==="["){try{const list=JSON.parse(raw);if(Array.isArray(list))return list.map(entry=>typeof entry==="string"?{url:entry,name:""}:{url:String(entry&&entry.url||"").trim(),name:String(entry&&entry.name||"").trim()}).filter(entry=>entry.url);}catch(_){}}return [{url:raw,name:String(app.download_name2||"").trim()}];}
  function formatSize(value){const text=String(value??"").trim();const match=text.match(/^(\d+(?:\.\d+)?|\.\d+)\s*(?:MB)?$/i);return match?match[1]+" MB":text;}
  function formatVersion(value){const text=String(value??"").trim();if(!text||text.toLowerCase()==="unknown")return text||"Unknown";return "v"+text.replace(/^[vV]\s*/,"");}
const shownCategory=value=>!value?notSpecified:value;
  /* Clear (x) in the search field: it shows only while the box holds text and
     empties the query in one tap, keeping the caret in the box. syncSearchClear
     also runs from render(), because the value gets cleared without an input
     event too (the Clear search chip, leaving search mode). */
  function syncSearchClear(){const clearButton=document.getElementById("searchClear");if(clearButton)clearButton.hidden=!search.value;}
  (function(){
    const clearButton=document.getElementById("searchClear");
    if(!clearButton)return;
    /* The button sits inside the search label: stop the press from blurring the
       field first, or the field leaves search mode before the click lands. */
    clearButton.addEventListener("mousedown",e=>{e.preventDefault();});
    clearButton.addEventListener("click",()=>{search.value="";loadedLimit=20;render();try{search.focus();}catch(_){}});
    search.addEventListener("input",syncSearchClear);
  })();
  function render(){
    const q=search.value.trim().toLowerCase();
    let filtered=rows.filter(a=>(selectedCategory==="All Apps"||selectedCategory==="Recently Added"||shownCategory(a.category)===selectedCategory)&&`${a.name} ${shownCategory(a.category)} ${a.description||""}`.toLowerCase().includes(q));
    if(selectedCategory==="Recently Added")filtered=filtered.slice(0,12);
    if(document.body.classList.contains("search-mode")){const qi=document.getElementById("searchInfo");if(qi)qi.textContent=q?filtered.length+" result"+(filtered.length===1?"":"s"):"Type to search the store.";document.body.classList.toggle("has-query",!!q);}
    const total=filtered.length, shown=selectedCategory==="Recently Added"?filtered:filtered.slice(0,loadedLimit);
    document.getElementById("sectionTitle").textContent=selectedCategory;
    const catTotal=rows.filter(a=>selectedCategory==="All Apps"||selectedCategory==="Recently Added"||shownCategory(a.category)===selectedCategory).length;
    const catShown=selectedCategory==="Recently Added"?Math.min(12,catTotal):catTotal;
    document.getElementById("count").textContent=catShown+(catShown===1?" app":" apps");

    grid.innerHTML=shown.map(a=>`<article class="app-card" role="button" tabindex="0" data-app-id="${esc(a.id)}" aria-label="View details for ${esc(a.name)}"><div class="app-icon">${a.icon_url?`<img src="${esc(a.icon_url)}" alt="" width="58" height="58" loading="lazy" decoding="async" onerror="this.style.display='none';">`:esc((a.name||"A").slice(0,2).toUpperCase())}</div><span class="tag">${esc(shownCategory(a.category))}</span><h3>${esc(a.name)}</h3><p>${esc(a.description||"Tap to view app details.")}</p><div class="meta">${esc(formatVersion(a.version))} · ${esc(formatSize(a.size)||"Size unknown")}</div></article>`).join("")||"<div class=\"no-results\" role=\"status\" aria-live=\"polite\"><p>"+(q?"No apps match your search.":"No apps found in this section.")+"</p>"+(q?'<button type="button" class="chip" id="clearSearchButton">Clear search</button>':"")+"</div>";
    let pager=document.getElementById("loadMoreApps");
    if(!pager){pager=document.createElement("div");pager.id="loadMoreApps";pager.className="load-more-row";grid.insertAdjacentElement("afterend",pager);}
    pager.innerHTML=`${total?`<span class="load-count">${shown.length} of ${total} apps loaded</span>`:""}${selectedCategory!=="Recently Added"&&shown.length<total?'<button type="button" class="chip" id="loadMoreButton">Load more</button>':""}`;
    const loadBtn=document.getElementById("loadMoreButton");
    if(loadBtn)loadBtn.addEventListener("click",()=>{loadedLimit+=20;render();});
    const clearBtn=document.getElementById("clearSearchButton");
    if(clearBtn)clearBtn.addEventListener("click",()=>{search.value="";loadedLimit=20;if(document.body.classList.contains("search-mode")){exitSearchMode();if(screenKind()==="search")replaceScreen("home");}else{render();}});
    grid.querySelectorAll("[data-app-id]").forEach(card=>{
      const open=()=>{const app=rows.find(a=>String(a.id)===card.dataset.appId);if(app)openAppDetails(app);};
      card.addEventListener("click",open);
      card.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();open();}});
    });
    const chipItems=[{name:"All Apps"},...categoryNames.map(name=>({name})),{name:"Recently Added"}];
    cats.innerHTML=chipItems.map(c=>`<button type="button" class="chip ${c.name===selectedCategory?"selected":""}" data-cat="${esc(c.name)}" aria-pressed="${c.name===selectedCategory}">${esc(c.name)}</button>`).join("")+'<button type="button" class="chip chip-more" id="catsMoreButton" aria-expanded="'+catsExpanded+'" aria-controls="categories" hidden>'+(catsExpanded?"Less \u25B4":"More \u25BE")+"</button>";
    layoutCats();
    syncSearchClear();
  }
  /* Category chips: one line + More/Less. Expanded state is session-only
     (a plain variable, never localStorage). Measuring happens with every
     chip temporarily shown, synchronously before paint, so nothing jumps. */
  function layoutCats(){
    const toggle=document.getElementById("catsMoreButton");
    if(!toggle)return;
    const chips=[...cats.querySelectorAll("[data-cat]")];
    chips.forEach(c=>{c.hidden=false;});
    toggle.hidden=false;toggle.textContent=catsExpanded?"Less \u25B4":"More \u25BE";toggle.setAttribute("aria-expanded",String(catsExpanded));
    const width=cats.clientWidth;
    if(!width){chips.forEach(c=>{c.hidden=false;});toggle.hidden=true;return;}
    const gap=parseFloat(getComputedStyle(cats).columnGap)||8;
    const widths=chips.map(c=>c.getBoundingClientRect().width);
    const total=widths.reduce((a,w)=>a+w,0)+gap*Math.max(0,chips.length-1);
    if(total<=width){toggle.hidden=true;return;}
    if(catsExpanded)return;
    const toggleWidth=toggle.getBoundingClientRect().width;
    const visible=new Set();let used=toggleWidth;
    for(let i=0;i<chips.length;i++){const add=widths[i]+gap;if(used+add>width)break;visible.add(i);used+=add;}
    const sel=chips.findIndex(c=>c.dataset.cat===selectedCategory);
    if(sel>=0&&!visible.has(sel)){
      visible.add(sel);used+=widths[sel]+gap;
      [...visible].sort((a,b)=>b-a).forEach(i=>{if(used>width&&i!==sel&&visible.size>1){visible.delete(i);used-=widths[i]+gap;}});
    }
    chips.forEach((c,i)=>{c.hidden=!visible.has(i);});
  }
  let catsResizeTimer=null;
  window.addEventListener("resize",()=>{clearTimeout(catsResizeTimer);catsResizeTimer=setTimeout(layoutCats,100);});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(layoutCats);
  /* ---------- Back button ----------
     Every screen (search, app details, settings) gets its own history entry
     with its own hash in the URL. Before this, search mode pushed no entry at
     all, and the other screens pushed a state while keeping the same URL, so
     Back left the page - and the Android wrapper around the site closed the
     app instead of returning to the store. */
  const HASH_SEARCH="#modstore-search",HASH_DETAILS="#modstore-app",HASH_SETTINGS="#modstore-settings";
  const hashKind=()=>location.hash===HASH_SEARCH?"search":location.hash===HASH_DETAILS?"details":location.hash===HASH_SETTINGS?"settings":"home";
  const hashOf=kind=>kind==="search"?HASH_SEARCH:kind==="details"?HASH_DETAILS:kind==="settings"?HASH_SETTINGS:"";
  const screenKind=()=>{const fromHash=hashKind();if(fromHash!=="home")return fromHash;const k=history.state&&history.state.k;return k||"home";};
  function pushScreen(kind){try{history.pushState({k:kind},"",location.pathname+location.search+hashOf(kind));}catch(_){try{if(hashOf(kind))location.hash=hashOf(kind);}catch(__){}}}
  function replaceScreen(kind){try{history.replaceState({k:kind},"",location.pathname+location.search+hashOf(kind));}catch(_){try{if(kind!=="home"&&hashOf(kind))location.hash=hashOf(kind);}catch(__){}}}
  function removeDetails(){const screen=document.getElementById("appDetailsScreen");if(screen)screen.remove();document.body.style.overflow="";}
  function closeDetails(){removeDetails();if(screenKind()==="details")history.back();}
  function syncScreens(){const kind=screenKind();if(kind!=="details")removeDetails();if(kind!=="search")exitSearchMode();}
  window.addEventListener("popstate",syncScreens);
  window.addEventListener("hashchange",syncScreens);
  try{const startKind=hashKind()==="settings"?"settings":"home";history.replaceState({k:startKind},"",location.pathname+location.search+(startKind==="settings"?HASH_SETTINGS:""));}catch(_){}
  function openAppDetails(app){
    if(document.getElementById("appDetailsScreen"))removeDetails();
    if(screenKind()!=="details")pushScreen("details");
    const screen=document.createElement("section");screen.id="appDetailsScreen";screen.className="app-details-screen";
    const icon=app.icon_url?`<img src="${esc(app.icon_url)}" alt="${esc(app.name)}">`:esc((app.name||"A").slice(0,2).toUpperCase());
    const url=String(app.download_url||"").trim();const customName1=String(app.download_name||"").trim();
    const download=/^https?:\/\//i.test(url)?`<a class="app-details-download" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${customName1?esc(customName1):`Download${app.version?` · ${esc(formatVersion(app.version))}`:""}`}</a>`:"<p class=\"app-details-sub\">Download link not available yet.</p>";
    const download2=extraDownloads(app).map((entry,index)=>{const label=entry.name?esc(entry.name):(index===0?"Download 2 (mirror)":`Download ${index+2}`);return /^https?:\/\//i.test(entry.url)?`<a class="app-details-download" href="${esc(entry.url)}" target="_blank" rel="noopener noreferrer">${label}</a>`:"";}).join("");
    screen.innerHTML=`<header class="app-details-top"><button type="button" class="app-details-back" data-close>‹ Back to Home</button><strong>App Details</strong></header><div class="app-details-content"><div class="app-details-hero"><div class="app-details-icon">${icon}</div><div><h1>${esc(app.name)}</h1><div class="app-details-sub">${esc(shownCategory(app.category))}</div><div class="app-details-stats"><span class="app-details-stat">Version ${esc(formatVersion(app.version))}</span><span class="app-details-stat">Size ${esc(formatSize(app.size)||"Unknown")}</span></div></div></div><section class="app-details-section"><h2>About</h2><p>${esc(app.description||"No description provided yet.")}</p></section><section class="app-details-section"><h2>App information</h2><p>Category: ${esc(shownCategory(app.category))}\nVersion: ${esc(app.version||"Unknown")}\nSize: ${esc(formatSize(app.size)||"Unknown")}</p></section>${download}${download2}</div>`;
    document.body.appendChild(screen);document.body.style.overflow="hidden";
    screen.querySelector("[data-close]").addEventListener("click",closeDetails);
  }
  cats.addEventListener("click",e=>{
    if(e.target.closest("#catsMoreButton")){catsExpanded=!catsExpanded;layoutCats();return;}
    const b=e.target.closest("[data-cat]");
    if(b){selectedCategory=b.dataset.cat;loadedLimit=20;render();}
  });
  /* Typing while the box still holds focus from an earlier search must also
     create the search history entry, or Back would leave the page again. */
  let searchTimer=null;
  search.addEventListener("input",()=>{if(search.value.trim()&&!document.body.classList.contains("search-mode"))enterSearch();loadedLimit=20;clearTimeout(searchTimer);searchTimer=setTimeout(render,200);});
  search.setAttribute("type","search");search.setAttribute("enterkeyhint","search");search.setAttribute("autocomplete","off");
  document.querySelector("label.search").insertAdjacentHTML("afterend",'<p id="searchInfo" class="search-info"></p>');
  let prevCategory="All Apps",searchHistoryOpen=false;
  function exitSearchMode(){if(!document.body.classList.contains("search-mode"))return;document.body.classList.remove("search-mode","has-query");search.value="";selectedCategory=prevCategory;loadedLimit=20;render();}
  const restoreBrowsing=exitSearchMode;
  const enterSearch=()=>{if(document.body.classList.contains("search-mode"))return;prevCategory=selectedCategory;selectedCategory="All Apps";loadedLimit=20;document.body.classList.add("search-mode");window.scrollTo(0,0);render();pushScreen("search");};
  const exitSearch=()=>{if(search.value.trim()||!document.body.classList.contains("search-mode"))return;exitSearchMode();if(screenKind()==="search")replaceScreen("home");};
  search.addEventListener("focus",enterSearch);
  search.addEventListener("blur",exitSearch);
  search.addEventListener("input",()=>{if(!search.value.trim()&&document.activeElement!==search)exitSearch();});
  search.addEventListener("keydown",e=>{if(e.key==="Enter"||e.keyCode===13){e.preventDefault();search.blur();}});
  search.addEventListener("search",()=>{if(document.activeElement===search&&search.value.trim())search.blur();});

  async function load(){
    status.textContent="Loading apps…";
    grid.setAttribute("aria-busy","true");
    grid.innerHTML=Array.from({length:8},()=>'<article class="app-card skeleton-card" aria-hidden="true"><div class="app-icon skeleton-block"></div><span class="skeleton-line skeleton-tag"></span><h3 class="skeleton-line skeleton-title"></h3><p class="skeleton-line"></p><p class="skeleton-line skeleton-short"></p><div class="meta skeleton-line skeleton-short"></div></article>').join("");
    const [{data:apps,error:appsError},{data:catData,error:catError}]=await Promise.all([
      db.from("apps").select("id,name,category,description,version,size,icon_url,download_url,download_url2,download_name,download_name2,created_at").order("created_at",{ascending:false}),
      db.from("store_categories").select("name").order("name")
    ]);
    if(appsError){grid.removeAttribute("aria-busy");grid.innerHTML="";status.textContent="Could not load apps: "+appsError.message;return;}
    rows=apps||[];
    const storedNames=!catError&&catData?catData.map(c=>c.name):[];
    categoryNames=[...new Set(storedNames.filter(name=>name&&name.toLowerCase()!==notSpecified.toLowerCase()))].sort((a,b)=>a.localeCompare(b));
    if(!["All Apps","Recently Added",...categoryNames].includes(selectedCategory))selectedCategory="All Apps";
    if(rows.length){status.innerHTML='<span class="status-icon" aria-hidden="true">\u2713</span><span class="status-text"><strong>Catalogue Connected</strong><small>Synced \u2022 '+rows.length+' app'+(rows.length===1?'':'s')+' available</small></span>';status.classList.add("status-ok");}else{status.textContent="Connected — no apps added yet.";}grid.removeAttribute("aria-busy");render();
  }
  load().catch(error=>{status.textContent="Catalogue error: "+(error?.message||"Could not connect.");console.error(error);});
})();
