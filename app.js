// Flixora — configure these two values after creating your Supabase project.
const SUPABASE_URL = "https://akedswkzugasygmqsclg.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable__-YJt6_cnqTm2fKcQyFgbg_FIZKevXW";
const CONFIGURED = SUPABASE_URL.startsWith("https://") && !SUPABASE_URL.includes("YOUR_") && !SUPABASE_ANON_KEY.includes("YOUR_");
const db = CONFIGURED && window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
let movies = [], session = null, quickMode = "";

const $ = id => document.getElementById(id);
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const toast = msg => { const el=$("toast"); el.textContent=msg; el.classList.add("show"); setTimeout(()=>el.classList.remove("show"),2600); };
const showModal = id => $(id).classList.remove("hidden");
const hideModal = id => $(id).classList.add("hidden");

document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>hideModal(b.dataset.close)));
$("adminOpen").onclick=()=>{showModal("adminModal");refreshAuthUI();};
$("focusSearch").onclick=()=>{$("searchInput").focus();$("movies").scrollIntoView({behavior:"smooth"});};
$("yearNow").textContent=new Date().getFullYear();
["searchInput","typeFilter","genreFilter","languageFilter","sortFilter"].forEach(id=>$(id).addEventListener("input",renderMovies));
document.querySelectorAll("[data-quick]").forEach(b=>b.onclick=()=>{quickMode=b.dataset.quick;document.querySelectorAll("[data-quick]").forEach(x=>x.classList.toggle("active",x===b));renderMovies();});

async function loadMovies(){
  if(!db){$("movieGrid").innerHTML='<div class="empty-state">Flixora is ready. Add your Supabase URL and publishable key in <b>app.js</b>, then run the SQL setup in <b>supabase/schema.sql</b>.</div>';return;}
  const {data,error}=await db.from("movies").select("*").eq("published",true).order("created_at",{ascending:false});
  if(error){$("movieGrid").innerHTML='<div class="empty-state">Could not load titles. Check your Supabase setup and table policies.</div>';console.error(error);return;}
  movies=data||[];populateFilters();renderMovies();
}
function populateFilters(){
  const genres=[...new Set(movies.flatMap(m=>m.genres||[]))].sort();
  const langs=[...new Set(movies.map(m=>m.language).filter(Boolean))].sort();
  $("genreFilter").innerHTML='<option value="">All genres</option>'+genres.map(g=>`<option>${esc(g)}</option>`).join("");
  $("languageFilter").innerHTML='<option value="">All languages</option>'+langs.map(l=>`<option>${esc(l)}</option>`).join("");
}
function renderMovies(){
  const q=$("searchInput").value.toLowerCase().trim(), type=$("typeFilter").value, genre=$("genreFilter").value, lang=$("languageFilter").value, sort=$("sortFilter").value;
  let list=movies.filter(m=>(!q||[m.title,m.synopsis,m.language,...(m.genres||[])].join(" ").toLowerCase().includes(q))&&(!type||m.type===type)&&(!genre||(m.genres||[]).includes(genre))&&(!lang||m.language===lang)&&(!quickMode||(quickMode==="featured"?m.featured:m.trending)));
  if(sort==="rating")list.sort((a,b)=>(b.rating||0)-(a.rating||0));else if(sort==="year")list.sort((a,b)=>(b.release_year||0)-(a.release_year||0));
  $("resultCount").textContent=`${list.length} title${list.length===1?"":"s"}`;
  $("movieGrid").innerHTML=list.length?list.map(m=>`<article class="movie-card" data-id="${m.id}"><div class="poster-wrap">${m.poster_url?`<img loading="lazy" src="${esc(m.poster_url)}" alt="${esc(m.title)} poster">`:`<div class="poster-placeholder">FLIXORA</div>`}${m.rating?`<span class="rating">★ ${esc(m.rating)}</span>`:""}</div><div class="card-info"><h3>${esc(m.title)}</h3><div class="card-meta">${esc(m.release_year||"—")} · ${esc(m.type)} · ${esc(m.language||"")}</div></div></article>`).join(""):'<div class="empty-state">No titles found. Try another search or filter.</div>';
  document.querySelectorAll(".movie-card").forEach(card=>card.onclick=()=>showDetails(card.dataset.id));
}
function showDetails(id){
  const m=movies.find(x=>String(x.id)===String(id));if(!m)return;
  $("detailsContent").innerHTML=`<div class="details-layout">${m.poster_url?`<img src="${esc(m.poster_url)}" alt="">`:'<div class="poster-placeholder">FLIXORA</div>'}<div><span class="eyebrow">${esc(m.type)} ${m.release_year?`· ${esc(m.release_year)}`:""}</span><h2>${esc(m.title)}</h2><div class="card-meta">${esc((m.genres||[]).join(" · "))} ${m.language?`· ${esc(m.language)}`:""} ${m.rating?`· ★ ${esc(m.rating)}`:""}</div><p>${esc(m.synopsis||"Synopsis coming soon.")}</p><div class="details-actions">${m.trailer_url?`<a class="primary-btn" target="_blank" rel="noopener" href="${esc(m.trailer_url)}">Watch trailer ↗</a>`:""}${m.source_url?`<a class="ghost" target="_blank" rel="noopener" href="${esc(m.source_url)}">Open official source ↗</a>`:""}</div></div></div>`;
  showModal("detailsModal");
}

$("loginBtn").onclick=async()=>{
  if(!db){$("authMessage").textContent="Configure Supabase in app.js first.";return;}
  $("authMessage").textContent="Signing in…";
  const {error}=await db.auth.signInWithPassword({email:$("adminEmail").value,password:$("adminPassword").value});
  $("authMessage").textContent=error?error.message:"Signed in.";
  if(!error){await getSession();toast("Welcome to Flixora Admin");}
};
async function getSession(){if(!db)return;const {data}=await db.auth.getSession();session=data.session;refreshAuthUI();if(session)loadAdminList();}
function refreshAuthUI(){$("authPanel").classList.toggle("hidden",!!session);$("dashboard").classList.toggle("hidden",!session);if(session)$("adminIdentity").textContent=session.user.email;}
$("logoutBtn").onclick=async()=>{await db.auth.signOut();session=null;refreshAuthUI();toast("Signed out");};
document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));
function switchTab(tab){document.querySelectorAll("[data-tab]").forEach(x=>x.classList.toggle("active",x.dataset.tab===tab));$("adminList").classList.toggle("hidden",tab!=="list");$("movieForm").classList.toggle("hidden",tab!=="form");if(tab==="form")resetForm();}
function resetForm(){$("movieForm").reset();$("movieId").value="";$("saveMessage").textContent="";$("saveMovie").textContent="Save title";}
$("cancelEdit").onclick=()=>switchTab("list");
async function loadAdminList(){
  if(!db||!session)return;
  const {data,error}=await db.from("movies").select("*").order("created_at",{ascending:false});
  if(error){$("adminList").textContent=error.message;return;}
  $("adminList").innerHTML=(data||[]).map(m=>`<div class="admin-row"><img src="${esc(m.poster_url||"")}" alt=""><div class="row-title"><b>${esc(m.title)}</b><small>${esc(m.type)} · ${esc(m.release_year||"")} · ${m.published?"Published":"Draft"}</small></div><button data-edit="${m.id}">Edit</button><button data-delete="${m.id}">Delete</button></div>`).join("")||'<p class="muted">No titles yet. Add your first title.</p>';
  document.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>editMovie(b.dataset.edit));
  document.querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>deleteMovie(b.dataset.delete));
}
async function editMovie(id){
  const {data,error}=await db.from("movies").select("*").eq("id",id).single();if(error){toast(error.message);return;}
  const m=data;switchTab("form");$("movieId").value=m.id;$("mTitle").value=m.title||"";$("mType").value=m.type||"movie";$("mYear").value=m.release_year||"";$("mRating").value=m.rating||"";$("mLanguage").value=m.language||"";$("mGenres").value=(m.genres||[]).join(", ");$("mPoster").value=m.poster_url||"";$("mBackdrop").value=m.backdrop_url||"";$("mTrailer").value=m.trailer_url||"";$("mSource").value=m.source_url||"";$("mSynopsis").value=m.synopsis||"";$("mFeatured").checked=!!m.featured;$("mTrending").checked=!!m.trending;$("saveMovie").textContent="Update title";
}
async function deleteMovie(id){if(!confirm("Delete this title permanently?"))return;const {error}=await db.from("movies").delete().eq("id",id);if(error)toast(error.message);else{toast("Title deleted");loadAdminList();loadMovies();}}
$("movieForm").onsubmit=async e=>{
  e.preventDefault();if(!db||!session)return;
  $("saveMovie").disabled=true;$("saveMessage").textContent="Saving…";
  let poster=$("mPoster").value.trim();
  const file=$("mPosterFile").files[0];
  if(file){const ext=file.name.split(".").pop();const path=`posters/${crypto.randomUUID()}.${ext}`;const up=await db.storage.from("movie-art").upload(path,file,{upsert:false});if(up.error){$("saveMessage").textContent=up.error.message;$("saveMovie").disabled=false;return;}poster=db.storage.from("movie-art").getPublicUrl(path).data.publicUrl;}
  const payload={title:$("mTitle").value.trim(),type:$("mType").value,release_year:$("mYear").value?Number($("mYear").value):null,rating:$("mRating").value?Number($("mRating").value):null,language:$("mLanguage").value.trim()||null,genres:$("mGenres").value.split(",").map(x=>x.trim()).filter(Boolean),poster_url:poster||null,backdrop_url:$("mBackdrop").value.trim()||null,trailer_url:$("mTrailer").value.trim()||null,source_url:$("mSource").value.trim()||null,synopsis:$("mSynopsis").value.trim()||null,featured:$("mFeatured").checked,trending:$("mTrending").checked,published:true};
  const id=$("movieId").value;const result=id?await db.from("movies").update(payload).eq("id",id):await db.from("movies").insert(payload);
  $("saveMovie").disabled=false;
  if(result.error){$("saveMessage").textContent=result.error.message;return;}
  toast(id?"Title updated":"Title added");switchTab("list");loadAdminList();loadMovies();
};
if(db){db.auth.onAuthStateChange((_event,s)=>{session=s;refreshAuthUI();if(s)loadAdminList();});getSession();}
loadMovies();
