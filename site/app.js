const panel = $("#panel");
const genres = {
  Action: 0,
  Adventure: 1,
  Fantasy: 2,
  ScienceFiction: 3,
  Horror: 4,
  Romance: 5,
  Comedy: 6,
  Drama: 7,
  Crime: 8,
  Thriller: 9,
  Mystery: 9,
  Animation: 10,
  Family: 10,
  Music: 11,
  Western: 12,
  History: 13,
  War: 13,
  Documentary: 14,
  Foreign: 15,
  TVMovie: 15,
};
const genreName = (g) =>
  ({ ScienceFiction: "Sci-Fi", TVMovie: "TV Movie" })[g] || g || "All Genres";
const esc = (t) =>
  String(t ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const normalize = (s) =>
  s
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const numbers = (n) => n.toLocaleString("en-US");
let rows = [],
  catalog = [],
  byID = new Map(),
  dataReady,
  historyStack = [];
const saved = new Set(read("saved", [])),
  loved = new Set(read("loved", []));
function updateCount() {
  const n = $("#counter");
  n.hidden = !saved.size;
  n.textContent = saved.size > 99 ? "99+" : saved.size;
}
function loadCatalogue() {
  return Promise.resolve(window.reelwalkCatalogue)
    .then((data) => {
      rows = data;
      byID = new Map();
      for (const m of rows) {
        m.key = normalize(m.title);
        if (!byID.has(m.id)) byID.set(m.id, m);
      }
      catalog = Array.from(byID.values()).sort(
        (a, b) => b.popularity - a.popularity,
      );
      return true;
    })
    .catch(() => false);
}
function recommended(m) {
  const ids = new Set([m.id]);
  return m.recommendations
    .map((i) => rows[i])
    .filter((r) => {
      if (!r || ids.has(r.id)) return false;
      ids.add(r.id);
      return true;
    });
}
function show(state, push = false) {
  if (!push) historyStack = [];
  if (modal.open === false) {
    keys.clear();
    cancelWalk();
    $("#toast").hidden = true;
    modal.showModal();
  }
  historyStack.push(state);
  render();
}
function exit() {
  modal.close();
  historyStack = [];
  manual = false;
  dir = "down";
  drawActor();
}
function back() {
  if (historyStack.length > 1) {
    historyStack.pop();
    render();
  } else exit();
}
modal.addEventListener("cancel", (e) => {
  e.preventDefault();
  exit();
});
modal.addEventListener("click", (e) => {
  if (e.target === modal) exit();
});
function bar(title, over = "") {
  return (
    '<div class="bar">' +
    (historyStack.length > 1
      ? '<button class="round" data-do="back" aria-label="Back">' +
        icon("chevron-left") +
        "</button>"
      : "") +
    "<div>" +
    (over ? '<div class="eyebrow">' + over + "</div>" : "") +
    '<h1 id="heading">' +
    esc(title) +
    '</h1></div><button class="round close" aria-label="Close" data-do="exit">' +
    icon("x") +
    "</button></div>"
  );
}
function render() {
  const s = historyStack.at(-1);
  modal.className = s.page;
  panel.scrollTop = 0;
  if (s.page === "map") renderMap();
  else if (s.page === "help") renderHelp();
  else if (s.page === "custom") renderCustom(s);
  else if (!catalog.length) {
    panel.innerHTML =
      bar("Cinema Square") +
      '<p class="empty" id="loading">Loading movies…</p>';
    dataReady.then((ok) => {
      if (s !== historyStack.at(-1)) return;
      if (ok) render();
      else
        $("#loading").innerHTML =
          'The catalogue could not load.<br><button class="btn" data-do="retry">Try again</button>';
    });
    return;
  } else if (s.page === "detail") renderMovie(s);
  else renderList(s);
  const focus =
    panel.querySelector("[data-focus]") || panel.querySelector("button");
  focus?.focus({ preventScroll: true });
}
function enter(t) {
  chime(523);
  chime(784, 0.12);
  browse(t.genre);
}
function browse(genre = "", search = false) {
  show({
    page: "list",
    genre,
    search,
    q: "",
    sort: "popular",
    limit: 24,
    scroll: 0,
  });
}
function collection(tab = "saved") {
  show({
    page: "list",
    tab,
    q: "",
    sort: "recent",
    genre: "",
    limit: 24,
    scroll: 0,
  });
}
function randomMovie(push = false) {
  if (!catalog.length) {
    show({ page: "detail", random: true }, push);
    return;
  }
  let m;
  do {
    m = catalog[Math.floor(Math.random() * catalog.length)];
  } while (m.row === historyStack.at(-1)?.row);
  chime(660);
  chime(880, 0.11);
  show({ page: "detail", row: m.row, random: true }, push);
}
function meta(m) {
  return [
    m.year,
    m.runtime > 0
      ? Math.floor(m.runtime / 60) + "h " + (m.runtime % 60) + "m"
      : "",
    m.votes > 0 ? "★ " + m.rating.toFixed(1) : "",
  ]
    .filter(Boolean)
    .join("  ·  ");
}
function cover(m, genre) {
  const g = genre && m.genres.includes(genre) ? genre : m.genres[0];
  const idx = genres[g] ?? 15;
  return (
    '<div aria-hidden="true" class="art" style="--px:' +
    (idx % 4) * 33.3333 +
    "%;--py:" +
    Math.floor(idx / 4) * 33.3333 +
    "%;--hue:" +
    ((m.id % 41) - 20) +
    'deg"></div>'
  );
}
function card(m, g = "") {
  return (
    '<button class="movie" data-row="' +
    m.row +
    '" title="' +
    esc(m.title) +
    '">' +
    cover(m, g) +
    '<span class="cardText"><strong>' +
    esc(m.title) +
    "</strong><small>" +
    esc(
      [m.year, genreName(m.genres[0] || "Film")].filter(Boolean).join(" · "),
    ) +
    "</small></span>" +
    (saved.has(m.id)
      ? '<span class="flag">' + icon("bookmark") + "</span>"
      : "") +
    "</button>"
  );
}
function options(entries, cur) {
  return entries
    .map(
      ([v, n]) =>
        '<option value="' +
        v +
        '" ' +
        (cur === v ? "selected" : "") +
        ">" +
        n +
        "</option>",
    )
    .join("");
}
function renderList(s) {
  const title = s.tab
    ? "My collection"
    : s.search
      ? "Search movies"
      : genreName(s.genre);
  let sorts = [
    ["popular", "Popularity"],
    ["rating", "Top rated"],
    ["year", "Newest"],
    ["az", "Title A–Z"],
  ];
  if (s.tab) sorts.unshift(["recent", "Recently saved"]);
  const list = [
    ["", "All genres"],
    ...Object.keys(genres)
      .sort()
      .map((g) => [g, genreName(g)]),
  ];
  panel.innerHTML =
    bar(title, s.tab ? "REELWALK" : "CINEMA SQUARE") +
    (s.tab
      ? '<div class="tabs">' +
        ["saved", "loved"]
          .map(
            (t) =>
              '<button data-tab="' +
              t +
              '" class="' +
              (t === s.tab ? "active" : "") +
              '">' +
              icon(t === "saved" ? "bookmark" : "heart") +
              (t === "saved" ? "Watchlist" : "Favourites") +
              "</button>",
          )
          .join("") +
        "</div>"
      : "") +
    '<div class="filters"><label class="query">' +
    icon("search") +
    "<input " +
    (s.search ? "data-focus" : "") +
    ' type="search" autocomplete="off" aria-label="Movie title" placeholder="Search by title…" value="' +
    esc(s.q) +
    '"></label>' +
    '<label><select id="genre" aria-label="Genre">' +
    options(list, s.genre) +
    "</select>" +
    icon("chevron-down") +
    '</label><label><select id="sort" aria-label="Sort movies">' +
    options(sorts, s.sort) +
    "</select>" +
    icon("chevron-down") +
    "</label></div>" +
    '<div class="resultbar"><span id="total" aria-live="polite"></span><button class="link" data-do="pick">' +
    icon("dice-5") +
    ' Pick one</button></div><div class="scroll" id="results"></div>';
  const reset = () => {
    s.limit = 24;
    s.scroll = 0;
    results(s);
  };
  $(".query input").oninput = (e) => {
    s.q = e.target.value;
    reset();
  };
  $("#genre").onchange = (e) => {
    s.genre = e.target.value;
    if (!s.tab && !s.search) $("#heading").textContent = genreName(s.genre);
    reset();
  };
  $("#sort").onchange = (e) => {
    s.sort = e.target.value;
    reset();
  };
  results(s);
}
function matches(s) {
  const q = normalize(s.q);
  let arr = s.tab
    ? Array.from(s.tab === "saved" ? saved : loved)
        .reverse()
        .map((id) => byID.get(id))
        .filter(Boolean)
    : catalog;
  arr = arr.filter(
    (m) =>
      (!s.genre || m.genres.includes(s.genre)) && (!q || m.key.includes(q)),
  );
  const cmp = {
    rating: (a, b) => b.rating - a.rating || b.votes - a.votes,
    year: (a, b) => Number(b.year) - Number(a.year),
    az: (a, b) => a.title.localeCompare(b.title),
    popular: (a, b) => b.popularity - a.popularity,
  }[s.sort];
  if (cmp) arr.sort(cmp);
  if (q)
    arr.sort(
      (a, b) =>
        +(b.key === q) * 2 +
        b.key.startsWith(q) -
        (+(a.key === q) * 2 + a.key.startsWith(q)),
    );
  return arr;
}
function results(s) {
  const arr = matches(s),
    el = $("#results");
  $("#total").textContent =
    numbers(arr.length) + (arr.length === 1 ? " movie" : " movies");
  $('[data-do="pick"]').disabled = !arr.length;
  if (!arr.length) {
    const empty = s.tab && !s.q && !s.genre;
    el.innerHTML =
      '<div class="empty">' +
      icon(empty ? (s.tab === "saved" ? "bookmark" : "heart") : "search") +
      "<h2>" +
      (empty
        ? s.tab === "saved"
          ? "Your watchlist is empty"
          : "No favourites yet"
        : "No matching movies") +
      "</h2><p>" +
      (empty
        ? "Open a movie and tap the " +
          (s.tab === "saved"
            ? "bookmark to watch it later."
            : "heart to add it here.")
        : "Try another title or clear the filters.") +
      '</p><button class="btn yellow" data-do="' +
      (empty ? "explore" : "clear") +
      '">' +
      (empty ? "Explore movies" : "Clear filters") +
      "</button></div>";
    return;
  }
  el.innerHTML =
    '<div class="grid">' +
    arr
      .slice(0, s.limit)
      .map((m) => card(m, s.genre))
      .join("") +
    "</div>" +
    (arr.length > s.limit
      ? '<button class="btn more" data-do="more">Show more</button>'
      : "");
  el.scrollTop = s.scroll;
}
function renderMovie(s) {
  if (s.row === undefined)
    s.row = catalog[Math.floor(Math.random() * catalog.length)].row;
  const m = rows[s.row],
    picks = recommended(m);
  panel.innerHTML =
    bar(m.title, s.random ? "SURPRISE PICK" : "MOVIE DETAILS") +
    '<div class="scroll" id="details"><div class="feature">' +
    cover(m) +
    '<div class="copy"><div class="metadata">' +
    esc(meta(m)) +
    '</div><div class="tags">' +
    m.genres
      .map(
        (g) =>
          '<button data-genre="' +
          esc(g) +
          '">' +
          esc(genreName(g)) +
          "</button>",
      )
      .join("") +
    "</div><p>" +
    esc(m.overview) +
    "</p>" +
    '<div class="actions"><button class="btn yellow" data-do="save"></button><button class="btn square" data-do="love" aria-label="Favourite"></button><a class="btn" target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/results?search_query=' +
    encodeURIComponent(m.title + " " + m.year + " official trailer") +
    '" title="Search YouTube in a new tab">' +
    icon("play") +
    "Find trailer</a>" +
    (s.random
      ? '<button class="btn" data-do="again">' +
        icon("dice-5") +
        "Roll again</button>"
      : "") +
    "</div></div></div>" +
    '<div class="recs"><h2>More like this</h2><div class="grid">' +
    picks.map((p) => card(p)).join("") +
    "</div></div></div>";
  syncActions(m);
  $("#details").scrollTop = s.scroll || 0;
}
function syncActions(m) {
  const saveBtn = $('[data-do="save"]'),
    loveBtn = $('[data-do="love"]');
  saveBtn.innerHTML =
    icon(saved.has(m.id) ? "check" : "bookmark") +
    (saved.has(m.id) ? "In watchlist" : "Watchlist");
  saveBtn.setAttribute("aria-pressed", saved.has(m.id));
  loveBtn.setAttribute("aria-pressed", loved.has(m.id));
  loveBtn.innerHTML = icon("heart");
  loveBtn.title = loved.has(m.id)
    ? "Remove from favourites"
    : "Add to favourites";
  updateCount();
}
function showMap() {
  show({ page: "map" });
}
function renderMap() {
  panel.innerHTML =
    bar("Cinema Square", "THEATRE MAP") +
    '<div class="scroll"><div class="mini"><img src="square.png" alt="Map of the square">' +
    theatres
      .map(
        (t, i) =>
          '<button data-place="' +
          i +
          '" style="left:' +
          X(t.lx) +
          ";top:" +
          Y(t.ly) +
          ";--color:" +
          t.color +
          '">' +
          t.name +
          "</button>",
      )
      .join("") +
    '<b title="Your position" style="left:' +
    X(pos.x) +
    ";top:" +
    Y(pos.y) +
    '"></b></div><p class="caption">Choose a theatre to walk there.</p></div>';
}
function help() {
  show({ page: "help" });
}
function renderHelp() {
  panel.innerHTML =
    bar("How to play", "CINEMA SQUARE") +
    '<div class="scroll tips">' +
    [
      [
        "footprints",
        "Walk the square",
        "Click or tap the pavement, or move with WASD or the arrow keys. Drag to pan on smaller screens.",
      ],
      [
        "ticket",
        "Visit a theatre",
        "Choose a building to walk inside, or press E at its entrance. The grand cinema has all 20 genres.",
      ],
      [
        "search",
        "Find a film",
        "Press / to search or M for the map. Open a title for similar movies ranked by your recommender.",
      ],
      [
        "bookmark",
        "Keep your picks",
        "Bookmark films for later or heart your favourites. Both lists and your character stay in this browser.",
      ],
    ]
      .map(
        ([i, t, p]) =>
          "<div>" +
          icon(i) +
          "<div><h3>" +
          t +
          "</h3><p>" +
          p +
          "</p></div></div>",
      )
      .join("") +
    '<button class="btn yellow" data-do="exit">Got it</button><p class="credit">Movie data from TMDB 5000. This project is not endorsed or certified by TMDB.</p></div>';
}
function customize() {
  show({ page: "custom", look: { ...look } });
}
function renderCustom(s) {
  panel.innerHTML =
    bar("Your character", "DRESSING ROOM") +
    '<div class="scroll dressing"><div class="doll"></div>' +
    [
      ["outfit", "Hoodie", outfits],
      ["hair", "Hair", hairTones],
      ["skin", "Skin tone", skinTones],
    ]
      .map(
        ([key, label, colors]) =>
          "<fieldset><legend>" +
          label +
          "</legend><div>" +
          colors
            .map(
              (c, i) =>
                '<button aria-label="' +
                (key === "outfit" ? c[0] : label + " " + (i + 1)) +
                '" data-part="' +
                key +
                '" data-choice="' +
                i +
                '" style="--swatch:' +
                c[key === "outfit" ? 1 : 0] +
                '"></button>',
            )
            .join("") +
          "</div></fieldset>",
      )
      .join("") +
    '<button class="btn yellow" data-do="apply">Save character</button></div>';
  drawLook(s);
}
function drawLook(s) {
  $(".doll").innerHTML = sprite(s.look);
  panel
    .querySelectorAll("[data-part]")
    .forEach((b) =>
      b.setAttribute(
        "aria-pressed",
        s.look[b.dataset.part] === Number(b.dataset.choice),
      ),
    );
}
panel.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const s = historyStack.at(-1),
    d = b.dataset;
  s.scroll = panel.querySelector(".scroll")?.scrollTop ?? 0;
  if (d.row !== undefined) {
    chime(587);
    show({ page: "detail", row: +d.row }, true);
  }
  if (d.place !== undefined) {
    exit();
    travel(theatres[+d.place]);
  }
  if (d.genre)
    show(
      {
        page: "list",
        genre: d.genre,
        q: "",
        sort: "popular",
        limit: 24,
        scroll: 0,
      },
      true,
    );
  if (d.tab) collection(d.tab);
  if (d.part) {
    s.look[d.part] = +d.choice;
    drawLook(s);
  }
  switch (d.do) {
    case "back":
      back();
      break;
    case "exit":
      exit();
      break;
    case "apply":
      look = s.look;
      save("character", look);
      portrait();
      exit();
      break;
    case "explore":
      browse();
      break;
    case "clear":
      s.q = "";
      s.genre = "";
      s.limit = 24;
      s.scroll = 0;
      render();
      break;
    case "retry":
      location.reload();
      break;
    case "more":
      s.limit += 30;
      results(s);
      break;
    case "pick": {
      const choices = matches(s);
      if (choices.length)
        show(
          {
            page: "detail",
            row: choices[Math.floor(Math.random() * choices.length)].row,
          },
          true,
        );
      break;
    }
    case "again":
      historyStack.pop();
      randomMovie(true);
      break;
    case "save":
    case "love": {
      const m = rows[s.row],
        set = d.do === "love" ? loved : saved;
      if (set.has(m.id)) set.delete(m.id);
      else {
        set.add(m.id);
        chime(784);
      }
      save(set === loved ? "loved" : "saved", [...set]);
      syncActions(m);
      break;
    }
  }
});
$("#search").onclick = () => browse("", true);
$("#watch").onclick = () => collection();
$("#profile").onclick = customize;
$("#guide").onclick = help;
$("#map").onclick = showMap;
$("#random").onclick = () => randomMovie();
updateCount();
plant();
dataReady = loadCatalogue();
