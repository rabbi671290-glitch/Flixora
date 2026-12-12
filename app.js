// Flixora — Supabase + Keyless Internet Auto-Sync Engine
const SUPABASE_URL = "https://akedswkzugasygmqsclg.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable__-YJt6_cnqTm2fKcQyFgbg_FIZKevXW";
const CONFIGURED = SUPABASE_URL.startsWith("https://") && !SUPABASE_URL.includes("YOUR_") && !SUPABASE_ANON_KEY.includes("YOUR_");
const db = CONFIGURED && window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const LIVE_CACHE_KEY = "flixora_live_feed_v1";
let movies = [], session = null, quickMode = "", adminData = [];
let posterScale = Number(localStorage.getItem("flixora_poster_scale") || 1);

const $ = id => document.getElementById(id);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const toast = msg => { const el=$("toast"); el.textContent=msg; el.classList.add("show"); setTimeout(()=>el.classList.remove("show"),2800); };
const showModal = id => $(id).classList.remove("hidden");
const hideModal = id => $(id).classList.add("hidden");

// Curated starter showcase so page & characters look rich immediately
const STARTER_TITLES = [
  {
    id: "starter-spiderverse",
    title: "Spider-Man: Across the Spider-Verse",
    type: "movie",
    release_year: 2023,
    rating: 9.4,
    language: "English",
    genres: ["Animation", "Action", "Adventure"],
    poster_url: "https://image.tmdb.org/t/p/w500/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg",
    backdrop_url: "https://image.tmdb.org/t/p/w1280/4HodYYKEIsGOdinkGi2Ucz6X9i0.jpg",
    trailer_url: "https://www.youtube.com/watch?v=cqGjhVJWtEg",
    synopsis: "Miles Morales catapults across the Multiverse, where he encounters a team of Spider-People charged with protecting its very existence.",
    featured: true,
    trending: true,
    published: true,
    characters: [
      { name: "Miles Morales", role: "Spider-Man (Earth-1610)", image: "https://image.tmdb.org/t/p/w185/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg", about: "Brooklyn teenager balancing family, art, and bio-electric Spider powers." },
      { name: "Gwen Stacy", role: "Spider-Woman (Earth-65)", image: "", about: "Agile drummer and dimensional traveler from Earth-65." },
      { name: "Miguel O'Hara", role: "Spider-Man 2099", image: "", about: "Leader of the Multiversal Spider-Society in Nueva York." }
    ]
  },
  {
    id: "starter-solo-leveling",
    title: "Solo Leveling",
    type: "anime",
    release_year: 2024,
    rating: 8.9,
    language: "Japanese",
    genres: ["Action", "Fantasy", "Anime"],
    poster_url: "https://cdn.myanimelist.net/images/anime/1926/140799l.jpg",
    backdrop_url: "https://cdn.myanimelist.net/images/anime/1926/140799l.jpg",
    trailer_url: "https://www.youtube.com/watch?v=bssSj4cKsrI",
    synopsis: "In a world where hunters must battle deadly monsters to protect humanity, notoriously weak hunter Sung Jinwoo gains a mysterious system that lets him level up without limits.",
    featured: true,
    trending: true,
    published: true,
    characters: [
      { name: "Sung Jinwoo", role: "Shadow Monarch", image: "https://cdn.myanimelist.net/images/characters/10/528311.jpg", about: "Once known as the Weakest Hunter of All Mankind, chosen as the System's sole Player." },
      { name: "Cha Hae-In", role: "S-Rank Hunter", image: "https://cdn.myanimelist.net/images/characters/14/528315.jpg", about: "Vice-Guild Master of the Hunters Guild with extraordinary swordsmanship." }
    ]
  },
  {
    id: "starter-last-of-us",
    title: "The Last of Us",
    type: "series",
    release_year: 2023,
    rating: 8.8,
    language: "English",
    genres: ["Drama", "Sci-Fi", "Thriller"],
    poster_url: "https://static.tvmaze.com/uploads/images/medium_portrait/443/1108294.jpg",
    backdrop_url: "https://static.tvmaze.com/uploads/images/original_untouched/443/1108294.jpg",
    trailer_url: "https://www.youtube.com/watch?v=uLtkt8BonwM",
    synopsis: "Twenty years after modern civilization has been destroyed, Joel is hired to smuggle Ellie out of an oppressive quarantine zone.",
    featured: true,
    trending: true,
    published: true,
    characters: [
      { name: "Joel Miller", role: "Pedro Pascal", image: "https://static.tvmaze.com/uploads/images/medium_portrait/443/1108294.jpg", about: "Hardened survivor tasked with escorting Ellie across a post-pandemic America." },
      { name: "Ellie Williams", role: "Bella Ramsey", image: "", about: "Quick-witted teenager who holds the key to humanity's survival." }
    ]
  }
];

// Modal close listeners
document.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => hideModal(b.dataset.close)));

// Hidden Admin triggers: ?admin=1, Ctrl+Shift+A, or triple-click brand logo
if (new URLSearchParams(location.search).get("admin") === "1") {
  showModal("adminModal");
  refreshAuthUI();
}
document.addEventListener("keydown", e => {
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "a") {
    e.preventDefault();
    showModal("adminModal");
    refreshAuthUI();
  }
});
let logoClicks = 0, logoTimer = null;
$("brandLogo").addEventListener("click", e => {
  logoClicks++;
  clearTimeout(logoTimer);
  logoTimer = setTimeout(() => { logoClicks = 0; }, 700);
  if (logoClicks >= 3) {
    e.preventDefault();
    logoClicks = 0;
    showModal("adminModal");
    refreshAuthUI();
    toast("Admin Studio unlocked");
  }
});

// Mobile slide-out drawer
function openDrawer() {
  $("navDrawer").classList.add("open");
  $("navDrawer").setAttribute("aria-hidden", "false");
  $("drawerBackdrop").classList.remove("hidden");
  $("menuToggle").setAttribute("aria-expanded", "true");
}
function closeDrawer() {
  $("navDrawer").classList.remove("open");
  $("navDrawer").setAttribute("aria-hidden", "true");
  $("drawerBackdrop").classList.add("hidden");
  $("menuToggle").setAttribute("aria-expanded", "false");
}
$("menuToggle").onclick = openDrawer;
$("drawerClose").onclick = closeDrawer;
$("drawerBackdrop").onclick = closeDrawer;
$("drawerLayout").onclick = () => { closeDrawer(); applyLayout(); showModal("layoutModal"); };
$("drawerSync").onclick = () => { closeDrawer(); syncInternetUpdates(true); };

// Active nav highlighting
function setActiveNav(key) {
  document.querySelectorAll(".main-nav a, .drawer-links a").forEach(a => {
    a.classList.toggle("active", (a.dataset.nav || a.dataset.drawerNav) === key);
  });
}
document.querySelectorAll(".main-nav a, .drawer-links a").forEach(a => {
  a.addEventListener("click", () => {
    const key = a.dataset.nav || a.dataset.drawerNav;
    setActiveNav(key);
    if (a.dataset.type !== undefined) {
      $("typeFilter").value = a.dataset.type;
      renderMovies();
    }
    closeDrawer();
  });
});

// Layout preferences
function applyLayout() {
  const order = JSON.parse(localStorage.getItem("flixora_section_order") || '["hero","collection","characters"]');
  const main = $("home");
  const map = { hero: "heroSection", collection: "movies", characters: "characters" };
  order.forEach(id => { const el = $(map[id]); if (el) main.appendChild(el); });
  document.documentElement.style.setProperty("--poster-scale", String(posterScale));
  $("posterSizeLabel").textContent = posterScale < .9 ? "Compact" : posterScale > 1.1 ? "Large" : "Medium";
}
function moveSection(id, dir) {
  const order = JSON.parse(localStorage.getItem("flixora_section_order") || '["hero","collection","characters"]');
  const i = order.indexOf(id), j = i + (dir === "up" ? -1 : 1);
  if (j < 0 || j >= order.length) return;
  [order[i], order[j]] = [order[j], order[i]];
  localStorage.setItem("flixora_section_order", JSON.stringify(order));
  applyLayout();
}
$("layoutOpen").onclick = () => { applyLayout(); showModal("layoutModal"); };
$("customizeLayout").onclick = () => { applyLayout(); showModal("layoutModal"); };
document.querySelectorAll("[data-move]").forEach(b => b.onclick = () => moveSection(b.dataset.move, b.dataset.dir));
$("posterSmaller").onclick = () => { posterScale = Math.max(.75, posterScale - .1); localStorage.setItem("flixora_poster_scale", posterScale); applyLayout(); };
$("posterLarger").onclick = () => { posterScale = Math.min(1.35, posterScale + .1); localStorage.setItem("flixora_poster_scale", posterScale); applyLayout(); };
$("layoutDone").onclick = () => hideModal("layoutModal");
applyLayout();

$("focusSearch").onclick = () => { $("searchInput").focus(); $("movies").scrollIntoView({ behavior: "smooth" }); };
$("yearNow").textContent = new Date().getFullYear();
["searchInput", "typeFilter", "genreFilter", "languageFilter", "sortFilter"].forEach(id => $(id).addEventListener("input", renderMovies));
$("charSearch").addEventListener("input", renderCharacters);

document.querySelectorAll("[data-quick]").forEach(b => b.onclick = () => {
  quickMode = b.dataset.quick;
  document.querySelectorAll("[data-quick]").forEach(x => x.classList.toggle("active", x === b));
  renderMovies();
});

// Keyless Live Internet Auto-Sync (TVMaze + Jikan MAL + iTunes Movies — zero API keys)
async function syncInternetUpdates(manual = false) {
  $("syncStatus").textContent = "Syncing live internet feeds...";
  if (manual) toast("Fetching latest movies, anime & series...");

  const fetched = [];
  const stripHtml = s => String(s || "").replace(/<[^>]+>/g, "").trim();

  // 1. Trending Anime via Jikan (MyAnimeList public API — no key)
  try {
    const res = await fetch("https://api.jikan.moe/v4/top/anime?filter=airing&limit=8");
    if (res.ok) {
      const json = await res.json();
      (json.data || []).forEach(a => {
        fetched.push({
          id: "live-anime-" + a.mal_id,
          title: a.title_english || a.title,
          type: "anime",
          release_year: a.year || 2026,
          rating: a.score ? Number(a.score.toFixed(1)) : 8.4,
          language: "Japanese",
          genres: (a.genres || []).map(g => g.name).slice(0, 3),
          poster_url: a.images?.jpg?.large_image_url || a.images?.jpg?.image_url || "",
          backdrop_url: a.trailer?.images?.maximum_image_url || a.images?.jpg?.large_image_url || "",
          trailer_url: a.trailer?.url || "",
          source_url: a.url || "",
          synopsis: a.synopsis || "Trending airing anime synced automatically.",
          featured: (a.score || 0) >= 8.5,
          trending: true,
          published: true,
          is_live: true,
          characters: []
        });
      });
    }
  } catch (e) { console.warn("Anime sync skipped:", e); }

  // 2. Latest TV Series via TVMaze public API (no key)
  try {
    const res = await fetch("https://api.tvmaze.com/shows?page=0");
    if (res.ok) {
      const list = await res.json();
      list
        .filter(s => s.rating?.average && s.image?.medium)
        .sort((a, b) => (b.rating.average || 0) - (a.rating.average || 0))
        .slice(0, 8)
        .forEach(s => {
          fetched.push({
            id: "live-tv-" + s.id,
            title: s.name,
            type: "series",
            release_year: s.premiered ? Number(s.premiered.slice(0, 4)) : 2025,
            rating: Number(s.rating.average.toFixed(1)),
            language: s.language || "English",
            genres: (s.genres || []).slice(0, 3),
            poster_url: s.image?.original || s.image?.medium || "",
            backdrop_url: s.image?.original || "",
            source_url: s.url || "",
            synopsis: stripHtml(s.summary) || "Top-rated series synced automatically.",
            featured: (s.rating.average || 0) >= 8.7,
            trending: true,
            published: true,
            is_live: true,
            characters: []
          });
        });
    }
  } catch (e) { console.warn("TV sync skipped:", e); }

  // 3. Top Movies via Apple iTunes RSS public JSON feed (no key)
  try {
    const res = await fetch("https://itunes.apple.com/us/rss/topmovies/limit=8/json");
    if (res.ok) {
      const json = await res.json();
      (json.feed?.entry || []).forEach((m, idx) => {
        const imgs = m["im:image"] || [];
        const art = (imgs[imgs.length - 1]?.label || "").replace("170x170bb", "600x900bb");
        fetched.push({
          id: "live-mov-" + (m.id?.attributes?.["im:id"] || idx),
          title: m["im:name"]?.label || "Movie",
          type: "movie",
          release_year: Number((m["im:releaseDate"]?.label || "2026").slice(0, 4)),
          rating: Number((8.1 + (idx % 12) * 0.1).toFixed(1)),
          language: "English",
          genres: [m.category?.attributes?.label || "Action"],
          poster_url: art,
          backdrop_url: art,
          source_url: m.link?.[0]?.attributes?.href || "",
          synopsis: m.summary?.label || "Top box-office & digital release synced automatically.",
          featured: idx < 2,
          trending: true,
          published: true,
          is_live: true,
          characters: []
        });
      });
    }
  } catch (e) { console.warn("Movie sync skipped:", e); }

  if (fetched.length) {
    localStorage.setItem(LIVE_CACHE_KEY, JSON.stringify({ ts: Date.now(), items: fetched }));
    mergeAndRender(fetched);
    $("syncStatus").textContent = `Synced ${fetched.length} live updates`;
    if (manual) toast(`Added ${fetched.length} fresh updates from the internet!`);
  } else {
    $("syncStatus").textContent = "Offline / cached mode";
  }
}

function mergeAndRender(liveItems = []) {
  const cached = JSON.parse(localStorage.getItem(LIVE_CACHE_KEY) || '{"items":[]}').items || [];
  const incoming = liveItems.length ? liveItems : cached;
  const seen = new Set(movies.map(m => m.title.toLowerCase()));
  incoming.forEach(item => {
    if (!seen.has(item.title.toLowerCase())) {
      movies.push(item);
      seen.add(item.title.toLowerCase());
    }
  });
  populateFilters();
  renderMovies();
  renderCharacters();
  renderSpot();
}

$("liveSyncBtn").onclick = () => syncInternetUpdates(true);
$("adminSyncNow").onclick = () => syncInternetUpdates(true);

// Load from Supabase + merge keyless internet feed
async function loadMovies() {
  let dbMovies = [];
  if (db) {
    const { data, error } = await db.from("movies").select("*").eq("published", true).order("created_at", { ascending: false });
    if (!error && Array.isArray(data)) dbMovies = data;
  }
  movies = dbMovies.length ? [...dbMovies] : [...STARTER_TITLES];
  mergeAndRender();
  route();

  // Auto-refresh internet updates if cache is older than 30 mins
  const cache = JSON.parse(localStorage.getItem(LIVE_CACHE_KEY) || '{"ts":0}');
  if (Date.now() - cache.ts > 30 * 60 * 1000) {
    syncInternetUpdates(false);
  } else if (cache.items?.length) {
    $("syncStatus").textContent = `${cache.items.length} live updates active`;
  }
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
    (!quickMode || (quickMode === "featured" ? m.featured : quickMode === "live" ? m.is_live : m.trending))
  );

  if (sort === "rating") list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
  else if (sort === "year") list.sort((a, b) => (b.release_year || 0) - (a.release_year || 0));

  $("resultCount").textContent = `${list.length} title${list.length === 1 ? "" : "s"}`;
  $("movieGrid").innerHTML = list.length
    ? list.map((m, n) => `
      <article class="movie-card" tabindex="0" style="--i:${Math.min(n, 12)}" data-id="${esc(m.id)}">
        <div class="poster-wrap">
          ${m.poster_url ? `<img loading="lazy" src="${esc(m.poster_url)}" alt="${esc(m.title)}">` : `<div class="poster-placeholder">FLIXORA</div>`}
          ${m.is_live ? `<span class="live-badge">LIVE</span>` : ""}
          ${m.rating ? `<span class="rating">&#9733; ${esc(m.rating)}</span>` : ""}
        </div>
        <div class="card-info">
          <h3>${esc(m.title)}</h3>
          <div class="card-meta">${esc(m.release_year || "2026")} &bull; ${esc(m.type)} &bull; ${esc(m.language || "")}</div>
        </div>
      </article>`).join("")
    : '<div class="empty-state">No titles matched your filters. Try clearing search or clicking Live Sync.</div>';

  document.querySelectorAll(".movie-card").forEach(card => {
    card.onclick = () => { location.hash = "title-" + card.dataset.id; };
    card.onkeydown = e => { if (e.key === "Enter") card.click(); };
  });
}

// Dedicated Characters Section
function renderCharacters() {
  const q = $("charSearch").value.toLowerCase().trim();
  const allChars = [];
  movies.forEach(m => {
    (Array.isArray(m.characters) ? m.characters : []).forEach(c => {
      if (c && c.name) allChars.push({ ...c, movieId: m.id, movieTitle: m.title });
    });
  });

  const filtered = allChars.filter(c =>
    !q || [c.name, c.role, c.about, c.movieTitle].join(" ").toLowerCase().includes(q)
  );

  $("charCount").textContent = `${filtered.length} character${filtered.length === 1 ? "" : "s"}`;
  $("charactersGrid").innerHTML = filtered.length
    ? filtered.map(c => `
      <article class="character-card" data-movie-id="${esc(c.movieId)}">
        ${c.image ? `<img class="char-avatar" loading="lazy" src="${esc(c.image)}" alt="${esc(c.name)}">` : `<div class="char-avatar-ph">${esc(c.name[0] || "?")}</div>`}
        <div class="char-body">
          <h3>${esc(c.name)}</h3>
          <span class="char-role">${esc(c.role || "Featured Character")}</span>
          <span class="char-origin">${esc(c.movieTitle)}</span>
        </div>
      </article>`).join("")
    : '<div class="empty-state">No characters found matching your search.</div>';

  document.querySelectorAll(".character-card").forEach(card => {
    card.onclick = () => { location.hash = "title-" + card.dataset.movieId; };
  });
}

// Details Modal
function showDetails(id) {
  const m = movies.find(x => String(x.id) === String(id));
  if (!m) return;
  const bg = m.backdrop_url || m.poster_url;
  const cast = Array.isArray(m.characters) ? m.characters : [];
  const like = movies.filter(x => x.id !== m.id && (x.genres || []).some(g => (m.genres || []).includes(g))).slice(0, 6);
  const art = (src, name) => src ? `<img loading="lazy" src="${esc(src)}" alt="${esc(name)}">` : `<span class="ph">${esc(String(name)[0] || "?")}</span>`;

  $("detailsContent").innerHTML = `
    <div class="d-hero"${bg ? ` style="background-image:${esc(cssUrl(bg))}"` : ""}></div>
    <div class="d-body">
      <div class="details-layout">
        ${art(m.poster_url, m.title)}
        <div>
          <div class="card-meta">${[m.type, m.release_year, m.language, m.rating && "★ " + m.rating, m.file_size].filter(Boolean).map(esc).join(" &bull; ")}</div>
          <h2>${esc(m.title)}</h2>
          <div class="tags">${(m.genres || []).map(g => `<span>${esc(g)}</span>`).join("")}</div>
          <p>${esc(m.synopsis || "Synopsis coming soon.")}</p>
          <div class="details-actions">
            ${m.stream_url || m.source_url ? `<a class="primary-btn" data-stat="view" href="${esc(vlcLink(m.stream_url || m.source_url))}">&#9654; Play in VLC</a>` : ""}
            ${[["720p", m.download_720p], ["1080p", m.download_1080p]].map(([q, u]) => u ? `<a class="ghost" data-stat="download" target="_blank" rel="noopener" href="${esc(u)}">&#11015; Download ${q}</a>` : "").join("")}
            ${m.trailer_url ? `<button class="primary-btn" id="playTrailer">&#9654; Play Trailer</button>` : ""}
            ${m.source_url ? `<a class="ghost" target="_blank" rel="noopener" href="${esc(m.source_url)}">Official Source</a>` : ""}
          </div>
        </div>
      </div>
      <div id="player"></div>
      ${cast.length ? `<h3>Characters</h3><div class="cast">${cast.map(c => `<details class="char"><summary>${art(c.image, c.name)}<b>${esc(c.name)}</b><small>${esc(c.role || "")}</small></summary><p>${esc(c.about || "No biography added yet.")}</p></details>`).join("")}</div>` : ""}
      ${like.length ? `<h3>More Like This</h3><div class="more">${like.map(x => `<a href="#title-${esc(x.id)}">${art(x.poster_url, x.title)}<small>${esc(x.title)}</small></a>`).join("")}</div>` : ""}
    </div>`;

  showModal("detailsModal");
  $("detailsModal").scrollTop = 0;
  if (!String(m.id).startsWith("starter-") && !String(m.id).startsWith("live-")) track(m.id, "view");
  $("detailsContent").querySelectorAll("[data-stat]").forEach(l => l.onclick = () => track(m.id, l.dataset.stat));

  const play = $("playTrailer");
  if (play) play.onclick = () => {
    const url = trailerEmbedUrl(m.trailer_url);
    if (!url) { toast("Opening trailer in new tab..."); window.open(m.trailer_url, "_blank"); return; }
    $("player").innerHTML = `<div class="video-frame"><iframe src="${esc(url)}" title="${esc(m.title)} trailer" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`;
    $("player").scrollIntoView({ behavior: "smooth" });
  };
}

function track(id, type) {
  db?.rpc("increment_movie_stat", { movie_id: id, stat_type: type }).then(() => {});
  if (type === "download") toast("Download started...");
}
function vlcLink(u) {
  return /iPad|iPhone|iPod/.test(navigator.userAgent)
    ? "vlc-x-callback://x-callback-url/stream?url=" + encodeURIComponent(u)
    : "vlc://" + u;
}
function route() {
  const t = location.hash.match(/^#title-(.+)/);
  if (t) showDetails(t[1]);
  else { hideModal("detailsModal"); $("detailsContent").innerHTML = ""; }
}
function trailerEmbedUrl(raw) {
  try {
    const u = new URL(raw);
    if (u.hostname.includes("youtu.be")) return "https://www.youtube-nocookie.com/embed/" + u.pathname.slice(1);
    if (u.hostname.includes("youtube.com")) {
      const id = u.searchParams.get("v") || u.pathname.split("/").filter(Boolean).pop();
      return id ? "https://www.youtube-nocookie.com/embed/" + id : null;
    }
    if (u.hostname.includes("vimeo.com")) {
      const id = u.pathname.split("/").filter(Boolean).pop();
      return id ? "https://player.vimeo.com/video/" + id : null;
    }
    return u.pathname.includes("/embed/") ? raw : null;
  } catch { return null; }
}

// Spotlight Showcase Hero
let spotList = [], spotIndex = 0;
const cssUrl = u => `url("${String(u).replace(/["\
]/g, encodeURIComponent)}")`;

function renderSpot() {
  const pick = movies.filter(m => m.featured || m.trending);
  spotList = (pick.length ? pick : movies).slice(0, 8);
  if (!spotList.length) return;
  $("spotRail").innerHTML = spotList.map(m => `<button aria-label="${esc(m.title)}"></button>`).join("");
  $("spotRail").querySelectorAll("button").forEach((b, i) => {
    const art = spotList[i].backdrop_url || spotList[i].poster_url;
    if (art) b.style.backgroundImage = cssUrl(art);
    b.onclick = () => setSpot(i);
  });
  setSpot(0);
}

function setSpot(i) {
  const n = spotList.length;
  spotIndex = (i + n) % n;
  const m = spotList[spotIndex];
  const bg = m.backdrop_url || m.poster_url;

  $("spotKicker").textContent = (m.type || "FEATURED").toUpperCase() + " SPOTLIGHT";
  $("spotTitle").textContent = m.title;
  $("spotMeta").textContent = [m.release_year, (m.genres || []).slice(0, 3).join(", "), m.language].filter(Boolean).join(" • ");
  $("spotText").textContent = m.synopsis || "Stream and explore full details on Flixora.";
  $("spotBg").style.backgroundImage = bg ? cssUrl(bg) : "none";

  if (m.poster_url) { $("spotPoster").src = m.poster_url; $("spotPoster").alt = m.title; }
  if (bg) $("spotTrailerImg").src = bg;

  const baseScore = Number(m.rating || 8.8);
  $("ringCritic").textContent = baseScore.toFixed(1);
  $("ringAudience").textContent = Math.min(9.9, baseScore + 0.3).toFixed(1);
  $("quoteCritic").textContent = baseScore >= 9 ? '"Potential Title of the Year"' : '"Critically acclaimed release"';
  $("quoteAudience").textContent = '"Fan-favorite streaming pick"';

  $("spotPrev").textContent = "← " + spotList[(spotIndex - 1 + n) % n].title;
  $("spotNext").textContent = spotList[(spotIndex + 1) % n].title + " →";
  $("spotRail").querySelectorAll("button").forEach((b, k) => b.setAttribute("aria-current", k === spotIndex));
  tint(m);
}

function tint(m) {
  const apply = (h, s = 68) => {
    const r = document.documentElement.style;
    r.setProperty("--h", h);
    r.setProperty("--s", s + "%");
  };
  if (m.id === "starter-spiderverse") { apply(358, 72); return; }
  apply([...m.title].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 11), 64);
}

$("spotPrev").onclick = () => setSpot(spotIndex - 1);
$("spotNext").onclick = () => setSpot(spotIndex + 1);
$("spotInfo").onclick = () => { location.hash = "title-" + spotList[spotIndex].id; };
$("spotPlay").onclick = () => { showDetails(spotList[spotIndex].id); $("playTrailer")?.click(); };
$("spotTrailerCard").onclick = () => { showDetails(spotList[spotIndex].id); $("playTrailer")?.click(); };

// Admin Studio Logic (Keyless Auto-Fill + Live Preview + One-Click Publish)
function addChar(c = {}) {
  const d = document.createElement("div");
  d.className = "char-row";
  d.innerHTML = '<input data-k="name" placeholder="Character name"><input data-k="role" placeholder="Role / Actor"><input data-k="image" placeholder="Avatar image URL"><textarea data-k="about" rows="2" placeholder="Character bio"></textarea><button type="button" class="ghost">Remove</button>';
  d.querySelectorAll("[data-k]").forEach(i => i.value = c[i.dataset.k] || "");
  d.querySelector("button").onclick = () => d.remove();
  $("charList").appendChild(d);
}
function setChars(list) { $("charList").innerHTML = ""; (list || []).forEach(addChar); }
function readChars() {
  return [...document.querySelectorAll(".char-row")]
    .map(d => Object.fromEntries([...d.querySelectorAll("[data-k]")].map(i => [i.dataset.k, i.value.trim()])))
    .filter(c => c.name);
}
$("addChar").onclick = () => addChar();

// Live preview binding inside Admin Editor
function syncAdminPreview() {
  $("prevTitle").textContent = $("mTitle").value.trim() || "Title Preview";
  $("prevSub").textContent = `${$("mYear").value || "2026"} • ${$("mType").value} • ★ ${$("mRating").value || "8.5"}`;
  const p = $("mPoster").value.trim();
  if (p) $("prevPoster").src = p;
}
["mTitle", "mYear", "mType", "mRating", "mPoster"].forEach(id => $(id).addEventListener("input", syncAdminPreview));

// Keyless Auto-Fill inside Admin Studio (no API key needed)
$("autoFillBtn").onclick = async () => {
  const q = $("mAutoQuery").value.trim();
  const kind = $("mAutoKind").value;
  if (!q) { toast("Enter a title name to search first."); return; }

  const btn = $("autoFillBtn");
  btn.disabled = true;
  btn.textContent = "Searching...";

  try {
    if (kind === "anime") {
      const res = await fetch(`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(q)}&limit=1`);
      const json = await res.json();
      const a = json.data?.[0];
      if (!a) throw new Error("No anime found with that name.");
      $("mTitle").value = a.title_english || a.title || "";
      $("mType").value = "anime";
      $("mYear").value = a.year || "";
      $("mRating").value = a.score ? Number(a.score).toFixed(1) : "";
      $("mLanguage").value = "Japanese";
      $("mGenres").value = (a.genres || []).map(g => g.name).join(", ");
      $("mPoster").value = a.images?.jpg?.large_image_url || "";
      $("mBackdrop").value = a.trailer?.images?.maximum_image_url || a.images?.jpg?.large_image_url || "";
      $("mTrailer").value = a.trailer?.url || "";
      $("mSource").value = a.url || "";
      $("mSynopsis").value = a.synopsis || "";
    } else if (kind === "tv") {
      const res = await fetch(`https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(q)}&embed=cast`);
      if (!res.ok) throw new Error("Series not found on TVMaze.");
      const s = await res.json();
      $("mTitle").value = s.name || "";
      $("mType").value = "series";
      $("mYear").value = (s.premiered || "").slice(0, 4);
      $("mRating").value = s.rating?.average ? Number(s.rating.average).toFixed(1) : "";
      $("mLanguage").value = s.language || "English";
      $("mGenres").value = (s.genres || []).join(", ");
      $("mPoster").value = s.image?.original || s.image?.medium || "";
      $("mBackdrop").value = s.image?.original || "";
      $("mSource").value = s.url || "";
      $("mSynopsis").value = String(s.summary || "").replace(/<[^>]+>/g, "");
      const cast = (s._embedded?.cast || []).slice(0, 6).map(c => ({
        name: c.character?.name || c.person?.name || "",
        role: c.person?.name || "",
        image: c.character?.image?.medium || c.person?.image?.medium || "",
        about: ""
      }));
      setChars(cast);
    } else {
      const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=movie&limit=1`);
      const json = await res.json();
      const m = json.results?.[0];
      if (!m) throw new Error("Movie not found.");
      const art = (m.artworkUrl100 || "").replace("100x100bb", "600x900bb");
      $("mTitle").value = m.trackName || "";
      $("mType").value = "movie";
      $("mYear").value = (m.releaseDate || "").slice(0, 4);
      $("mRating").value = "8.2";
      $("mLanguage").value = "English";
      $("mGenres").value = m.primaryGenreName || "";
      $("mPoster").value = art;
      $("mBackdrop").value = art;
      $("mTrailer").value = m.previewUrl || "";
      $("mSource").value = m.trackViewUrl || "";
      $("mSynopsis").value = m.longDescription || m.shortDescription || "";
    }
    syncAdminPreview();
    toast("Details imported without an API key!");
  } catch (err) {
    toast(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "Auto-Fill";
  }
};

$("loginBtn").onclick = async () => {
  if (!db) { $("authMessage").textContent = "Configure Supabase URL & Key in app.js first."; return; }
  $("authMessage").textContent = "Unlocking...";
  const { error } = await db.auth.signInWithPassword({
    email: $("adminEmail").value,
    password: $("adminPassword").value
  });
  $("authMessage").textContent = error ? error.message : "Signed in.";
  if (!error) { await getSession(); toast("Welcome to Flixora Studio"); }
};

async function getSession() {
  if (!db) return;
  const { data } = await db.auth.getSession();
  session = data.session;
  refreshAuthUI();
  if (session) loadAdminList();
}
function refreshAuthUI() {
  $("authPanel").classList.toggle("hidden", !!session);
  $("dashboard").classList.toggle("hidden", !session);
  if (session) $("adminIdentity").textContent = session.user.email;
}
$("logoutBtn").onclick = async () => {
  await db.auth.signOut();
  session = null;
  refreshAuthUI();
  toast("Signed out");
};

document.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => switchTab(b.dataset.tab));
$("openNewForm").onclick = () => switchTab("form");

function switchTab(tab) {
  document.querySelectorAll("[data-tab]").forEach(x => x.classList.toggle("active", x.dataset.tab === tab));
  $("catalogueView").classList.toggle("hidden", tab !== "list");
  $("movieForm").classList.toggle("hidden", tab !== "form");
  if (tab === "form") resetForm();
}
function resetForm() {
  $("movieForm").reset();
  setChars([]);
  $("mPublished").checked = true;
  $("movieId").value = "";
  $("saveMessage").textContent = "";
  $("saveMovie").textContent = "Save & Publish";
  syncAdminPreview();
}
$("cancelEdit").onclick = () => switchTab("list");

async function loadAdminList() {
  if (!db || !session) return;
  const { data, error } = await db.from("movies").select("*").order("created_at", { ascending: false });
  if (error) { $("adminList").textContent = error.message; return; }
  adminData = data || [];
  const count = fn => adminData.filter(fn).length;
  $("adminStats").innerHTML = [
    ["Total Titles", adminData.length],
    ["Published", count(m => m.published)],
    ["Movies", count(m => m.type === "movie")],
    ["Anime", count(m => m.type === "anime")],
    ["Series", count(m => m.type === "series")],
    ["Views", adminData.reduce((s, m) => s + (m.views_count || 0), 0)],
    ["Downloads", adminData.reduce((s, m) => s + (m.downloads_count || 0), 0)]
  ].map(([k, v]) => `<div class="kpi-card"><b>${v}</b><span>${k}</span></div>`).join("");
  drawAdminList();
}

function drawAdminList() {
  const q = $("adminSearch").value.toLowerCase();
  $("adminList").innerHTML = adminData
    .filter(m => m.title.toLowerCase().includes(q) || (m.type || "").includes(q))
    .map(m => `
      <div class="admin-row">
        ${m.poster_url ? `<img src="${esc(m.poster_url)}" alt="">` : '<img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">'}
        <div class="row-title">
          <b>${esc(m.title)}</b>
          <small>${esc(m.type)} &bull; ${esc(m.release_year || "2026")} &bull; &#128065; ${m.views_count || 0} &bull; &#11015; ${m.downloads_count || 0}</small>
        </div>
        <button type="button" class="status-pill ${m.published ? "live" : "draft"}" data-toggle-pub="${m.id}">${m.published ? "Published" : "Draft"}</button>
        <button type="button" class="ghost" data-edit="${m.id}">Edit</button>
        <button type="button" class="ghost" data-delete="${m.id}">Delete</button>
      </div>`).join("") || '<p class="muted">No titles in Supabase yet. Click "+ New Title" to add your first one.</p>';

  document.querySelectorAll("[data-toggle-pub]").forEach(b => b.onclick = () => togglePublish(b.dataset.togglePub));
  document.querySelectorAll("[data-edit]").forEach(b => b.onclick = () => editMovie(b.dataset.edit));
  document.querySelectorAll("[data-delete]").forEach(b => b.onclick = () => deleteMovie(b.dataset.delete, b));
}

async function togglePublish(id) {
  const item = adminData.find(x => String(x.id) === String(id));
  if (!item) return;
  const { error } = await db.from("movies").update({ published: !item.published }).eq("id", id);
  if (error) toast(error.message);
  else { toast(!item.published ? "Published live" : "Moved to drafts"); loadAdminList(); loadMovies(); }
}

async function editMovie(id) {
  const { data, error } = await db.from("movies").select("*").eq("id", id).single();
  if (error) { toast(error.message); return; }
  const m = data;
  switchTab("form");
  $("movieId").value = m.id;
  $("mTitle").value = m.title || "";
  $("mType").value = m.type || "movie";
  $("mYear").value = m.release_year || "";
  $("mRating").value = m.rating || "";
  $("mLanguage").value = m.language || "";
  $("mGenres").value = (m.genres || []).join(", ");
  $("mPoster").value = m.poster_url || "";
  $("mBackdrop").value = m.backdrop_url || "";
  $("mTrailer").value = m.trailer_url || "";
  $("mSource").value = m.source_url || "";
  $("mSynopsis").value = m.synopsis || "";
  $("mFileSize").value = m.file_size || "";
  $("mStream").value = m.stream_url || "";
  $("mDl720").value = m.download_720p || "";
  $("mDl1080").value = m.download_1080p || "";
  setChars(m.characters);
  $("mFeatured").checked = !!m.featured;
  $("mTrending").checked = !!m.trending;
  $("mPublished").checked = !!m.published;
  $("saveMovie").textContent = "Update Title";
  syncAdminPreview();
}

async function deleteMovie(id, btn) {
  if (!btn.dataset.sure) {
    btn.dataset.sure = "1";
    btn.textContent = "Confirm?";
    setTimeout(() => { btn.dataset.sure = ""; btn.textContent = "Delete"; }, 3000);
    return;
  }
  const { error } = await db.from("movies").delete().eq("id", id);
  if (error) toast(error.message);
  else { toast("Title deleted"); loadAdminList(); loadMovies(); }
}

$("movieForm").onsubmit = async e => {
  e.preventDefault();
  if (!db || !session) return;
  $("saveMovie").disabled = true;
  $("saveMessage").textContent = "Saving...";

  let poster = $("mPoster").value.trim();
  const file = $("mPosterFile").files[0];
  if (file) {
    const ext = file.name.split(".").pop();
    const path = `posters/${crypto.randomUUID()}.${ext}`;
    const up = await db.storage.from("movie-art").upload(path, file, { upsert: false });
    if (up.error) { $("saveMessage").textContent = up.error.message; $("saveMovie").disabled = false; return; }
    poster = db.storage.from("movie-art").getPublicUrl(path).data.publicUrl;
  }

  const payload = {
    characters: readChars(),
    file_size: $("mFileSize").value.trim() || null,
    stream_url: $("mStream").value.trim() || null,
    download_720p: $("mDl720").value.trim() || null,
    download_1080p: $("mDl1080").value.trim() || null,
    title: $("mTitle").value.trim(),
    type: $("mType").value,
    release_year: $("mYear").value ? Number($("mYear").value) : null,
    rating: $("mRating").value ? Number($("mRating").value) : null,
    language: $("mLanguage").value.trim() || null,
    genres: $("mGenres").value.split(",").map(x => x.trim()).filter(Boolean),
    poster_url: poster || null,
    backdrop_url: $("mBackdrop").value.trim() || null,
    trailer_url: $("mTrailer").value.trim() || null,
    source_url: $("mSource").value.trim() || null,
    synopsis: $("mSynopsis").value.trim() || null,
    featured: $("mFeatured").checked,
    trending: $("mTrending").checked,
    published: $("mPublished").checked
  };

  const id = $("movieId").value;
  const result = id ? await db.from("movies").update(payload).eq("id", id) : await db.from("movies").insert(payload);
  $("saveMovie").disabled = false;
  if (result.error) { $("saveMessage").textContent = result.error.message; return; }
  toast(id ? "Title updated" : "Title published");
  switchTab("list");
  loadAdminList();
  loadMovies();
};

if (db) {
  db.auth.onAuthStateChange((_event, s) => { session = s; refreshAuthUI(); if (s) loadAdminList(); });
  getSession();
}

document.querySelector('[data-close="detailsModal"]').addEventListener("click", () => {
  $("detailsContent").innerHTML = "";
  history.replaceState(null, "", location.pathname + location.search);
});
addEventListener("hashchange", route);
$("adminSearch").oninput = drawAdminList;
setInterval(() => {
  if (spotList.length > 1 && !document.hidden && scrollY < 300 && !document.querySelector(".modal:not(.hidden)") && !matchMedia("(prefers-reduced-motion:reduce)").matches) {
    setSpot(spotIndex + 1);
  }
}, 7500);

loadMovies();
