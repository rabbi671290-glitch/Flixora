// Flixora v2: pages, hero, characters, admin tools (loads after app.js)
const PAGES = ["home","movies","anime","series","characters","browse"];
const oldRoute = route;
route = () => {
  const h = location.hash.slice(1) || "home";
  if (h.startsWith("title-")) { hideModal("charModal"); return showDetails(h.slice(6)); }
  hideModal("detailsModal"); hideModal("charModal"); $("detailsContent").innerHTML = "";
  const page = PAGES.includes(h) ? h : "home";
  document.body.dataset.page = page;
  const type = { movies: "movie", anime: "anime", series: "series", browse: "" }[page];
  if (type !== undefined) { $("typeFilter").value = type; renderMovies(); }
  setActiveNav(type || page);
  scrollTo(0, 0);
};
removeEventListener("hashchange", oldRoute);
addEventListener("hashchange", route);
$("focusSearch").addEventListener("click", () => { location.hash = "browse"; document.body.dataset.page = "browse"; $("searchInput").focus(); });

// Hero: 2 trending movies, anime and series; cutout character in the middle
renderSpot = () => {
  const top = t => movies.filter(m => m.type === t).sort((a, b) => !!b.trending - !!a.trending || !!b.featured - !!a.featured || (b.release_year || 0) - (a.release_year || 0) || (b.rating || 0) - (a.rating || 0)).slice(0, 2);
  spotList = [...top("movie"), ...top("anime"), ...top("series")];
  $("spotRail").innerHTML = spotList.map(m => `<button type="button" aria-label="${esc(m.title)}"></button>`).join("");
  [...$("spotRail").children].forEach((b, i) => { b.style.backgroundImage = cssUrl(spotList[i].poster_url || makeFallbackArt(spotList[i].title)); b.onclick = () => setSpot(i); });
  setSpot(0);
};
const baseSpot = setSpot;
setSpot = i => {
  baseSpot(i);
  const m = spotList[spotIndex]; if (!m) return;
  const cut = (m.characters || []).find(c => c.cutout && c.image);
  if (cut) $("spotPoster").src = cut.image;
  $("spotPoster").classList.toggle("cutout", !!cut);
  const yt = (trailerEmbedUrl(m.trailer_url) || "").match(/youtube.*embed\/([\w-]+)/);
  if (yt) $("spotTrailerImg").src = `https://img.youtube.com/vi/${yt[1]}/hqdefault.jpg`;
};

// Details: a backdrop that is neither the poster nor the trailer frame
async function realBackdrop(m) {
  const file = u => String(u || "").split("/").pop();
  const b = m.backdrop_url;
  if (b && file(b) !== file(m.poster_url) && !/ytimg|youtube/.test(b)) return b;
  if (m.type === "anime") {
    const r = await fetch("https://graphql.anilist.co", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query: "query($s:String){Media(search:$s,type:ANIME){bannerImage}}", variables: { s: m.title } }) });
    return (await r.json()).data?.Media?.bannerImage || "";
  }
  if (m.type !== "series") return "";
  const show = await (await fetch("https://api.tvmaze.com/singlesearch/shows?q=" + encodeURIComponent(m.title))).json();
  const imgs = await (await fetch(`https://api.tvmaze.com/shows/${show.id}/images`)).json();
  return imgs.find(x => x.type === "background")?.resolutions.original.url || "";
}
const baseDetails = showDetails;
showDetails = async id => {
  baseDetails(id);
  const m = movies.find(x => String(x.id) === String(id)); if (!m) return;
  const hero = $("detailsContent").querySelector(".d-hero");
  hero.style.backgroundImage = "none";
  const url = await realBackdrop(m).catch(() => "");
  if (url) hero.style.backgroundImage = cssUrl(url);
};

// Character click opens a showcase stage instead of the movie
$("charactersGrid").addEventListener("click", e => {
  const card = e.target.closest(".character-card"); if (!card) return;
  e.stopPropagation();
  const m = movies.find(x => String(x.id) === card.dataset.movieId);
  const c = m.characters.find(x => x.name === card.querySelector("h3").textContent);
  $("charStage").innerHTML = `<div><h2>${esc(c.name)}</h2><p>${esc(c.about || m.synopsis || "")}</p><a class="pill-cta" href="#title-${esc(m.id)}">View title</a></div>
    <img class="${c.cutout ? "cutout" : ""}" src="${esc(c.image || makeFallbackArt(c.name))}" alt="${esc(c.name)}">
    <div><div class="score-ring">${esc(m.rating || "–")}</div><b>${esc(m.title)}</b><p>${esc(c.role || "")}</p></div>`;
  showModal("charModal");
}, true);

// Admin: live sync is admin-only and saves new titles as drafts
const baseSync = syncInternetUpdates;
syncInternetUpdates = async manual => {
  if (!ADMIN_PAGE || !session || !manual) return;
  await baseSync(manual);
  const have = new Set(adminData.map(m => m.title.toLowerCase()));
  const items = JSON.parse(localStorage.getItem(LIVE_CACHE_KEY) || "{}").items || [];
  const rows = items.filter(m => !have.has(m.title.toLowerCase())).map(({ id, is_live, ...m }) => ({ ...m, published: false }));
  if (!rows.length) return;
  const { error } = await db.from("movies").insert(rows);
  toast(error ? error.message : `${rows.length} new drafts added`);
  loadAdminList();
};

// Admin: one-tap delete and multi-select
deleteMovie = async id => {
  const { error } = await db.from("movies").delete().eq("id", id);
  toast(error ? error.message : "Title deleted");
  loadAdminList(); loadMovies();
};
const baseDraw = drawAdminList;
drawAdminList = () => {
  baseDraw();
  $("pickAll").checked = false;
  document.querySelectorAll("#adminList .admin-row").forEach(r => r.insertAdjacentHTML("afterbegin", `<input type="checkbox" class="pick" value="${r.querySelector("[data-delete]").dataset.delete}">`));
};
$("adminSearch").removeEventListener("input", baseDraw);
$("adminSearch").addEventListener("input", drawAdminList);
$("pickAll").onchange = e => document.querySelectorAll(".pick").forEach(x => x.checked = e.target.checked);
$("bulkDel").onclick = async () => {
  const ids = [...document.querySelectorAll(".pick:checked")].map(x => x.value);
  if (!ids.length) return toast("Select titles first");
  const { error } = await db.from("movies").delete().in("id", ids);
  toast(error ? error.message : `${ids.length} deleted`);
  loadAdminList(); loadMovies();
};

// Admin: sections in a top navbar
const baseTab = switchTab;
switchTab = tab => { baseTab(tab); $("adminStats").classList.toggle("hidden", tab !== "stats"); $("toolsView").classList.toggle("hidden", tab !== "tools"); };
switchTab("stats");

// Admin: upload a normal photo, get a transparent cutout
const baseAddChar = addChar;
addChar = c => {
  c = c && c.name !== undefined ? c : {};
  baseAddChar(c);
  const row = $("charList").lastElementChild;
  row.insertAdjacentHTML("beforeend", `<input type="hidden" data-k="cutout"><label>Upload photo (background is removed)<input type="file" accept="image/*"></label>`);
  row.querySelector("[data-k=cutout]").value = c.cutout || "";
  row.querySelector("[type=file]").onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    toast("Removing background, please wait...");
    try {
      const { removeBackground } = await import("https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.5.5/+esm");
      const path = `characters/${crypto.randomUUID()}.png`;
      const up = await db.storage.from("movie-art").upload(path, await removeBackground(f), { contentType: "image/png" });
      if (up.error) throw up.error;
      row.querySelector("[data-k=image]").value = db.storage.from("movie-art").getPublicUrl(path).data.publicUrl;
      row.querySelector("[data-k=cutout]").value = "1";
      toast("Done. Now save the title.");
    } catch (err) { toast("Background removal failed: " + err.message); }
  };
};
// Your own/licensed file link also fills the download field
$("mStream").addEventListener("change", () => { if (!$("mDl1080").value) $("mDl1080").value = $("mStream").value; });
if (movies.length) renderSpot();
route();
