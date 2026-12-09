// Flixora — Main Frontend Script
const SUPABASE_URL = "https://akedswkzugasygmqsclg.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable__-YJt6_cnqTm2fKcQyFgbg_FIZKevXW";
const db = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

let movies = [], quickMode = "";

const $ = id => document.getElementById(id);
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const toast = msg => { const el=$("toast"); if(!el)return; el.textContent=msg; el.classList.add("show"); setTimeout(()=>el.classList.remove("show"),2600); };
const showModal = id => $(id)?.classList.remove("hidden");
const hideModal = id => $(id)?.classList.add("hidden");

document.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => hideModal(b.dataset.close)));

if ($("adminOpen")) {
  $("adminOpen").onclick = () => { window.location.href = "admin.html"; };
}
if ($("focusSearch")) {
  $("focusSearch").onclick = () => { $("searchInput").focus(); $("movies").scrollIntoView({behavior:"smooth"}); };
}
if ($("yearNow")) $("yearNow").textContent = new Date().getFullYear();

["searchInput","typeFilter","genreFilter","languageFilter","sortFilter"].forEach(id => {
  if ($(id)) $(id).addEventListener("input", renderMovies);
});

document.querySelectorAll("[data-quick]").forEach(b => b.onclick = () => {
  quickMode = b.dataset.quick;
  document.querySelectorAll("[data-quick]").forEach(x => x.classList.toggle("active", x === b));
  renderMovies();
});

async function loadMovies() {
  if (!db) return;
  const { data, error } = await db.from("movies").select("*").eq("published", true).order("created_at", { ascending: false });
  if (error) {
    $("movieGrid").innerHTML = '<div class="empty-state">Could not load titles. Check Supabase setup.</div>';
    console.error(error);
    return;
  }
  movies = data || [];
  populateFilters();
  renderMovies();
}

function populateFilters() {
  const genres = [...new Set(movies.flatMap(m => m.genres || []))].sort();
  const langs = [...new Set(movies.map(m => m.language).filter(Boolean))].sort();
  $("genreFilter").innerHTML = '<option value="">All genres</option>' + genres.map(g => `<option>${esc(g)}</option>`).join("");
  $("languageFilter").innerHTML = '<option value="">All languages</option>' + langs.map(l => `<option>${esc(l)}</option>`).join("");
}

function renderMovies() {
  const q = $("searchInput").value.toLowerCase().trim();
  const type = $("typeFilter").value;
  const genre = $("genreFilter").value;
  const lang = $("languageFilter").value;
  const sort = $("sortFilter").value;

  let list = movies.filter(m =>
    (!q || [m.title, m.synopsis, m.language, ...(m.genres || [])].join(" ").toLowerCase().includes(q)) &&
    (!type || m.type === type) &&
    (!genre || (m.genres || []).includes(genre)) &&
    (!lang || m.language === lang) &&
    (!quickMode || (quickMode === "featured" ? m.featured : m.trending))
  );

  if (sort === "rating") list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
  else if (sort === "year") list.sort((a, b) => (b.release_year || 0) - (a.release_year || 0));

  $("resultCount").textContent = `${list.length} title${list.length === 1 ? "" : "s"}`;
  $("movieGrid").innerHTML = list.length ? list.map(m => `
    <article class="movie-card" data-id="${m.id}">
      <div class="poster-wrap">
        ${m.poster_url ? `<img loading="lazy" src="${esc(m.poster_url)}" alt="${esc(m.title)} poster">` : `<div class="poster-placeholder">FLIXORA</div>`}
        ${m.rating ? `<span class="rating">★ ${esc(m.rating)}</span>` : ""}
      </div>
      <div class="card-info">
        <h3>${esc(m.title)}</h3>
        <div class="card-meta">${esc(m.release_year || "—")} · ${esc(m.type)} · ${esc(m.language || "")}</div>
      </div>
    </article>
  `).join("") : '<div class="empty-state">No titles found. Try another search or filter.</div>';

  document.querySelectorAll(".movie-card").forEach(card => card.onclick = () => showDetails(card.dataset.id));
}

function showDetails(id) {
  const m = movies.find(x => String(x.id) === String(id));
  if (!m) return;

  if (db) db.rpc("increment_movie_stat", { movie_id: m.id, stat_type: "view" });

  const streamLink = m.stream_url || m.source_url;
  const vlcUrl = streamLink ? `vlc://${streamLink}` : "";

  $("detailsContent").innerHTML = `
    <div class="details-layout">
      ${m.poster_url ? `<img src="${esc(m.poster_url)}" alt="">` : '<div class="poster-placeholder">FLIXORA</div>'}
      <div>
        <span class="eyebrow">${esc(m.type)} ${m.release_year ? `· ${esc(m.release_year)}` : ""} ${m.file_size ? `· ${esc(m.file_size)}` : ""}</span>
        <h2>${esc(m.title)}</h2>
        <div class="card-meta">${esc((m.genres || []).join(" · "))} ${m.language ? `· ${esc(m.language)}` : ""} ${m.rating ? `· ★ ${esc(m.rating)}` : ""}</div>
        <p>${esc(m.synopsis || "Synopsis coming soon.")}</p>

        <div class="details-actions" style="display:flex; flex-wrap:wrap; gap:10px; margin-top:16px;">
          ${streamLink ? `<a class="primary-btn" href="${esc(vlcUrl)}" onclick="trackStat('${m.id}','view')">▶ Play in VLC</a>` : ""}
          ${m.download_720p ? `<a class="primary-btn" style="background:#10b981;color:#fff;" target="_blank" rel="noopener" href="${esc(m.download_720p)}" onclick="trackStat('${m.id}','download')">⬇ Download 720p</a>` : ""}
          ${m.download_1080p ? `<a class="primary-btn" style="background:#3b82f6;color:#fff;" target="_blank" rel="noopener" href="${esc(m.download_1080p)}" onclick="trackStat('${m.id}','download')">⬇ Download 1080p</a>` : ""}
          ${m.trailer_url ? `<a class="ghost" target="_blank" rel="noopener" href="${esc(m.trailer_url)}">Watch Trailer ↗</a>` : ""}
        </div>
        ${streamLink ? `<p style="font-size:12px; color:#9ca3af; margin-top:10px;">* VLC-তে লাইভ প্রিভিউ দেখতে ফোনে বা পিসিতে VLC Media Player ইনস্টল থাকতে হবে।</p>` : ""}
      </div>
    </div>
  `;
  showModal("detailsModal");
}

window.trackStat = (id, type) => {
  if (db) db.rpc("increment_movie_stat", { movie_id: id, stat_type: type });
  if (type === "download") toast("Download started...");
};

loadMovies();
