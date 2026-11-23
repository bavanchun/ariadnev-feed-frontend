/*
 * Core product area for the "Depth v2" prototype: #home (bento), #rankings,
 * #repo-<owner>--<name>, #compare, #feed, #digest, #digest-<yyyymmdd>, #search.
 * Owned by the core screen agent. Plain ES2020, no framework, sample data only.
 *
 * Preview states for design review: add ?state=loading | empty | error to any
 * of these routes (for example #rankings?state=error).
 * Store keys used: home-layout, home-preset (read only), home-tiles, saved,
 * prefs (read only), compare-selection, search-recent.
 */
(function () {
  "use strict";

  const A = window.AVApp;
  const AV = window.AV || {};
  const AVX = window.AVX || {};
  if (!A) return;

  const h = A.h, t = A.t, ui = A.ui, fmt = A.fmt, charts = A.charts, store = A.store;
  const icon = ui.icon;
  function C(key, vars) { return t("core." + key, vars); }

  const REPOS = AV.repos || [];
  const PERIODS = ["day", "week", "month"];
  const MAX_COMPARE = 4;
  const HOLD_MS = 1600;   // how long a live highlight stays on a changed row
  const PEEK_DELAY = 420; // hover settle time before the quick look opens
  const LOAD_MS = 380;    // simulated first fetch: each screen shows its skeleton once per session
  const PHONE_MQ = "(max-width: 639px)"; // rankings list, feed filter summary, home overflow menu

  // The daily star snapshot is taken at 06:00 (Asia/Saigon); hot repositories are
  // re-snapshotted hourly and the live stream moves the figures in between. LIVE_AT is when
  // this session's figures were loaded (08:30 in the sample). SNAP holds the figures of the
  // 06:00 daily snapshot (the sample's loaded values, before any live update this session):
  // digests and every subtraction caption quote it; rankings, home and the repository page
  // show the live figures, captioned "live, updated HH:MM".
  const LIVE_AT = A.now();
  const SNAP_AT = (function () {
    const day = 86400000, tz = 7 * 3600000, at = 6 * 3600000;
    return new Date(Math.floor((LIVE_AT.getTime() + tz - at) / day) * day + at - tz);
  })();
  const SNAP = {};
  REPOS.forEach(function (r) { SNAP[r.id] = { stars: r.stars, day: r.delta.day, week: r.delta.week, month: r.delta.month }; });

  /* ====================================================================
   * Session state shared by every core screen
   * ==================================================================== */
  const session = {
    liveNews: [],   // { item, at } received over the simulated stream this session, newest first
    rankLog: [],    // rank-change events this session, newest first
    liveAt: null,   // time of the latest live rank update
    loaded: {},     // route ids that already showed their first-load skeleton
    morphSlug: null, // set by a rankings row click so the repo header can take the morph
    rankOpen: new Set() // rankings rows whose subtraction detail is open (kept across re-renders)
  };
  A.live.on("news-new", function (ev) {
    session.liveNews.unshift({ item: ev.item, at: A.now() });
    if (session.liveNews.length > 40) session.liveNews.length = 40;
  });
  A.live.on("rank-change", function (ev) {
    session.liveAt = A.now();
    session.rankLog.unshift(Object.assign({ atDate: session.liveAt }, ev));
    if (session.rankLog.length > 30) session.rankLog.length = 30;
  });

  /* ====================================================================
   * Small helpers
   * ==================================================================== */
  function reduced() { return A.motion.reduced(); }
  function msToken(name) {
    const v = String(A.token(name) || "");
    if (!v) return 0;
    return v.indexOf("ms") > -1 ? parseFloat(v) : parseFloat(v) * 1000;
  }
  function animate(el, frames, o) {
    if (!el || !el.animate || reduced()) return null;
    return el.animate(frames, Object.assign({ duration: msToken("--dur-3"), easing: A.token("--ease-out") }, o || {}));
  }
  function captureRects(root, sel) {
    const m = new Map();
    root.querySelectorAll(sel).forEach(function (el) { m.set(el.getAttribute("data-key"), el.getBoundingClientRect()); });
    return m;
  }
  function playFlip(root, sel, before) {
    if (!before || reduced()) return;
    root.querySelectorAll(sel).forEach(function (el) {
      const a = before.get(el.getAttribute("data-key"));
      if (!a) return;
      const b = el.getBoundingClientRect();
      const dy = a.top - b.top;
      if (Math.abs(dy) < 1) return;
      el.animate([{ transform: "translateY(" + dy + "px)" }, { transform: "none" }],
        { duration: msToken("--dur-3"), easing: A.token("--ease-out") });
    });
  }
  function holdClass(el, cls) {
    if (!el) return;
    el.classList.add(cls);
    setTimeout(function () { el.classList.remove(cls); }, HOLD_MS);
  }
  function currentRaw() { return location.hash.replace(/^#/, ""); }
  // Keep the URL in step with in-page state without re-rendering the screen.
  function hrefList(name, query) { return A.href(name, query).replace(/%2C/gi, ","); }
  function syncQuery(name, query) {
    const target = hrefList(name, query);
    if (location.hash === target) return;
    try { history.replaceState(history.state, "", target); } catch (e) { /* replaceState blocked */ }
  }
  function listParam(v, allowed) {
    return String(v || "").split(",").map(function (x) { return x.trim(); }).filter(function (x) { return x && (!allowed || allowed.indexOf(x) >= 0); });
  }
  function modifiedClick(e) { return e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button > 0; }
  function deferTitle(ctx, text) { setTimeout(function () { if (A.route && A.route.id === ctx.id) ctx.setTitle(text); }, 0); }
  function intl() { return A.locale === "vi" ? "vi-VN" : "en-US"; }
  function timeHMS(d) {
    return new Intl.DateTimeFormat(intl(), { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, timeZone: "Asia/Ho_Chi_Minh" }).format(d);
  }
  function dayLabel(daysAgo) { return fmt.date(new Date(A.now().getTime() - daysAgo * 86400000), "day"); }
  function timeHM(d) {
    return new Intl.DateTimeFormat(intl(), { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Ho_Chi_Minh" }).format(d);
  }
  function snapTime() { return timeHM(SNAP_AT); }
  // When the live figures were last updated: the latest live rank update, else the load time.
  function liveTime() { return timeHM(session.liveAt || LIVE_AT); }
  function isPhone() { return !!(window.matchMedia && window.matchMedia(PHONE_MQ).matches); }
  // Re-run fn when the phone breakpoint is crossed; removed when the screen is left.
  function onPhoneChange(ctx, fn) {
    if (!window.matchMedia) return;
    const mq = window.matchMedia(PHONE_MQ);
    const handler = function () { fn(mq.matches); };
    mq.addEventListener("change", handler);
    ctx.cleanup(function () { mq.removeEventListener("change", handler); });
  }
  // Single-key shortcuts follow the member's setting; on when the foundation has no switch.
  function singleKeys() {
    return !(A.shortcuts && typeof A.shortcuts.singleKey === "function") || !!A.shortcuts.singleKey();
  }
  // Rebuild DOM without losing focus: the foundation helper when present, else the same
  // contract locally (match data-focus-key on the focused element or its closest holder).
  function keepFocus(fn) {
    if (A.ui && typeof A.ui.keepFocus === "function") return A.ui.keepFocus(fn);
    const a = document.activeElement;
    const holder = a && a.closest ? a.closest("[data-focus-key]") : null;
    const key = holder ? holder.getAttribute("data-focus-key") : null;
    const out = fn();
    if (key && !holder.isConnected) {
      const next = document.querySelector('[data-focus-key="' + (window.CSS && CSS.escape ? CSS.escape(key) : key) + '"]');
      if (next && next.focus) next.focus({ preventScroll: true });
    }
    return out;
  }

  /* Colour roles (one colour dimension per view):
   * change -> lime up, rose down, neutral flat; languages and topics -> neutral;
   * sources -> a categorical hue, used only in the feed where source is the dimension. */
  function changeDir(delta) {
    if (A.colors && typeof A.colors.change === "function") return A.colors.change(delta);
    return delta > 0 ? "up" : delta < 0 ? "down" : "flat";
  }
  function chgCls(delta) { return "core-chg is-" + changeDir(delta); }
  // Negative and subtracted figures use the true minus sign (U+2212) in vi and en, never "-".
  function minus(text) { return String(text).replace(/-/g, "−"); }
  function signed(n, o) { return minus(fmt.signed(n, o)); }
  // A count that is taken away, written with its sign: "−20".
  function less(n) { return "−" + fmt.number(Math.abs(n)); }
  // A gain is a change: always signed and in the change colour.
  function gainEl(n, cls) { return h("span", { class: "t-num " + chgCls(n) + (cls ? " " + cls : "") }, signed(n)); }
  // A translated sentence whose variables may be nodes (a coloured gain inside the text).
  function richText(key, vars) {
    const nodes = [], plain = {};
    Object.keys(vars).forEach(function (k) {
      const v = vars[k];
      if (v && v.nodeType) { plain[k] = "\u0000" + nodes.length + "\u0000"; nodes.push(v); } else plain[k] = v;
    });
    return C(key, plain).split("\u0000").map(function (part, i) { return i % 2 ? nodes[+part] : part; }).filter(function (x) { return x !== ""; });
  }
  function sourceHue(src) {
    const v = A.colors.source(src);
    return v === 2 ? 1 : v === 4 ? 3 : v; // lime and rose are reserved for change
  }
  // Percentages always carry one decimal ("+1,8%", "+30,5%").
  function pct(v) { return minus(fmt.percent(v, { signed: true, digits: 1, fixed: true })); }
  function share(v) { return minus(fmt.percent(v, { digits: 1, fixed: true })); }
  // Counts keep an explicit unit word instead of a compact letter ("38,4 nghìn", not "38,4 N").
  function bigCount(n) {
    if (Math.abs(n) < 10000) return fmt.number(n);
    return C("unit.thousand", { n: fmt.number(Math.round(n / 100) / 10, { maximumFractionDigits: 1 }) });
  }

  // Accent-insensitive text matching (Vietnamese diacritics fold to ASCII).
  function norm(str) {
    return String(str || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
  }
  function tokens(q) { return norm(q).split(/\s+/).filter(Boolean); }
  // Wrap every token match in <mark>, mapping folded positions back to the original characters.
  function marked(text, toks) {
    const chars = Array.from(String(text || ""));
    if (!toks || !toks.length) return [chars.join("")];
    let folded = "";
    const map = [];
    chars.forEach(function (ch, i) { const f = norm(ch); for (let k = 0; k < f.length; k++) { folded += f[k]; map.push(i); } });
    const hit = new Array(chars.length).fill(false);
    toks.forEach(function (tk) {
      let from = 0, at;
      while (tk && (at = folded.indexOf(tk, from)) >= 0) {
        for (let k = at; k < at + tk.length; k++) hit[map[k]] = true;
        from = at + tk.length;
      }
    });
    const out = [];
    let buf = "", on = false;
    chars.forEach(function (ch, i) {
      if (hit[i] !== on) { if (buf) out.push(on ? h("mark", null, buf) : buf); buf = ""; on = hit[i]; }
      buf += ch;
    });
    if (buf) out.push(on ? h("mark", null, buf) : buf);
    return out;
  }

  /* ====================================================================
   * Repository data: consistent daily series, ranks, saved list, selection
   * ==================================================================== */
  function repoById(id) { return REPOS.find(function (r) { return r.id === id; }) || null; }
  function repoSlug(r) { return A.repoSlug(r.id); }
  function repoHref(r) { return A.href("repo-" + repoSlug(r)); }
  function growth(r, p) { const d = r.delta[p], base = r.stars - d; return base > 0 ? d / base * 100 : 0; }
  function languages() {
    const seen = [];
    REPOS.forEach(function (r) { if (seen.indexOf(r.language) < 0) seen.push(r.language); });
    return seen.sort();
  }

  // 90 daily gains that agree with the stated day, week and month deltas; the one
  // definition lives in data.js so every screen reads the same days.
  function dailyGains(r) { return AV.dailyGains(r); }
  function totals(r) {
    const g = dailyGains(r);
    const out = new Array(g.length);
    out[g.length - 1] = r.stars;
    for (let i = g.length - 1; i > 0; i--) out[i - 1] = out[i] - g[i];
    return out;
  }
  function sumRange(a, from, to) { let x = 0; for (let i = from; i < to; i++) x += a[i]; return x; }
  const PERIOD_DAYS = { day: 1, week: 7, month: 30 };
  // SAMPLE: the period's new stars and unstars, summed from the one split every screen
  // shows (AV.starSplit): today is the last day, a week the last 7, a month the last 30.
  // added - removed always equals the period's net gain (r.delta[p]).
  function splitSum(r, p) {
    return AV.starSplit(r.id, PERIOD_DAYS[p] || 1).reduce(function (a, d) {
      a.added += d.added; a.removed += d.removed; a.net += d.net; return a;
    }, { added: 0, removed: 0, net: 0 });
  }
  function byGain(p) { return REPOS.slice().sort(function (a, b) { return b.delta[p] - a.delta[p] || b.stars - a.stars; }); }
  function rankMap(p) { const m = {}; byGain(p).forEach(function (r, i) { m[r.id] = i + 1; }); return m; }
  // Previous-period ranking from the snapshot series, computed once before any live update.
  const PREV_RANK = (function () {
    const out = {};
    const win = { day: [88, 89], week: [76, 83], month: [29, 59] };
    PERIODS.forEach(function (p) {
      const list = REPOS.map(function (r) { const g = dailyGains(r); return { id: r.id, v: sumRange(g, win[p][0], win[p][1]) }; });
      list.sort(function (a, b) { return b.v - a.v; });
      out[p] = {};
      list.forEach(function (x, i) { out[p][x.id] = i + 1; });
    });
    return out;
  })();
  // Weekly rank on each of the last `days` days, from the consistent series.
  function rankHistory(r, days) {
    const series = REPOS.map(function (x) { return { id: x.id, g: dailyGains(x) }; });
    const n = series[0].g.length;
    const out = [];
    for (let k = days - 1; k >= 0; k--) {
      const end = n - k;
      const list = series.map(function (x) { return { id: x.id, v: sumRange(x.g, end - 7, end) }; }).sort(function (a, b) { return b.v - a.v; });
      out.push(list.findIndex(function (x) { return x.id === r.id; }) + 1);
    }
    return out;
  }

  function savedIds() {
    const raw = store.get("saved", null);
    if (raw == null) {
      const seed = (AVX.saved || []).map(function (x) { return x.repoId; });
      store.set("saved", seed);
      return seed.slice();
    }
    return (Array.isArray(raw) ? raw : []).map(function (x) { return typeof x === "string" ? x : (x && x.repoId); }).filter(Boolean);
  }
  function isSaved(id) { return savedIds().indexOf(id) >= 0; }
  // Returns the new state, or null when a guest was sent to sign in.
  function toggleSave(r) {
    if (!A.session.isMember()) {
      A.navigate("sign-in", { "return": currentRaw() });
      return null;
    }
    const before = savedIds();
    const on = before.indexOf(r.id) < 0;
    store.set("saved", on ? before.concat([r.id]) : before.filter(function (x) { return x !== r.id; }));
    ui.toast(C(on ? "save.added" : "save.removed", { name: r.id }), {
      tone: on ? "pos" : "neutral",
      action: { label: t("ui.undo"), run: function () { store.set("saved", before); document.dispatchEvent(new CustomEvent("core-saved")); } }
    });
    return on;
  }
  // Save control. o.compact gives an icon button (rankings rows). Guests are sent to sign in
  // and come back here. The undo listener is removed with the screen.
  function saveButton(ctx, r, o) {
    o = o || {};
    const btn = o.compact
      ? ui.iconButton({ icon: "bookmark", label: C("save.named", { name: r.id }), variant: "ghost", size: "sm", className: "core-save core-save--icon", attrs: { "data-focus-key": "save:" + r.id } })
      : ui.button({ label: "", icon: "bookmark", variant: "secondary", size: o.size, className: "core-save", attrs: { "data-focus-key": "save:" + r.id } });
    function paint() {
      const member = A.session.isMember();
      const on = member && isSaved(r.id);
      btn.classList.toggle("is-on", on);
      if (member) btn.setAttribute("aria-pressed", String(on)); else btn.removeAttribute("aria-pressed");
      if (o.compact) {
        const label = member ? C(on ? "save.namedOn" : "save.named", { name: r.id }) : C("save.signInNamed", { name: r.id });
        btn.setAttribute("aria-label", label);
        btn.setAttribute("data-tooltip", label);
      } else {
        btn.querySelector("span").textContent = member ? (on ? t("action.saved") : t("repo.saveRepo")) : C("save.signIn");
      }
    }
    btn.addEventListener("click", function () { if (toggleSave(r) != null) paint(); });
    btn.__paint = paint;
    // o.shared: the screen repaints its save buttons with one listener of its own.
    if (!o.shared) {
      const sync = function () { if (btn.isConnected) paint(); };
      document.addEventListener("core-saved", sync);
      ctx.cleanup(function () { document.removeEventListener("core-saved", sync); });
    }
    paint();
    return btn;
  }

  function selection() {
    const raw = store.get("compare-selection", []);
    return (Array.isArray(raw) ? raw : []).filter(function (id) { return !!repoById(id); }).slice(0, MAX_COMPARE);
  }
  function setSelection(ids) { store.set("compare-selection", ids.slice(0, MAX_COMPARE)); }
  function compareQuery(ids) { return { ids: ids.map(function (id) { return A.repoSlug(id); }).join(",") }; }

  /* ====================================================================
   * News data
   * ==================================================================== */
  function newsTime(n) { return n.__at ? fmt.relative(n.__at) : fmt.minutesAgo(n.minutesAgo || 0); }
  function allNews() {
    return session.liveNews.map(function (x) { return Object.assign({}, x.item, { __at: x.at }); }).concat(AV.news || []);
  }
  function newsById(id) { return allNews().find(function (n) { return n.id === id; }) || null; }
  function sourceName(n) { return n.feed || t("src." + n.source); }
  // Sources take a hue only where source is the view's dimension (the feed); elsewhere neutral.
  // The hue is a small dot on a neutral outline badge, so it never reads as a selected filter.
  function sourceBadge(n, hued) {
    return hued ? h("span", { class: "badge badge--outline core-src core-src--hued c-" + sourceHue(n.source) }, h("span", { class: "core-src__dot", "aria-hidden": "true" }), sourceName(n))
      : h("span", { class: "badge badge--outline core-src" }, sourceName(n));
  }
  function langBadge(lang) {
    const vi = lang === "vi";
    return h("span", { class: "badge badge--outline core-lang" },
      h("span", { "aria-hidden": "true" }, vi ? "VI" : "EN"),
      h("span", { class: "sr-only" }, C("lang.original", { lang: t("lang." + (vi ? "vi" : "en")) })));
  }
  function versionBadge(v) { return h("span", { class: "badge badge--outline core-version" }, v || ""); }
  // A member's saved feed choices (store key "prefs", written by onboarding and Preferences);
  // guests have none. Absent or empty means no "For you" feed yet.
  function readPrefs() {
    if (!A.session.isMember()) return null;
    const p = store.get("prefs", null);
    if (!p || typeof p !== "object") return null;
    const arr = function (v) { return Array.isArray(v) ? v.filter(function (x) { return typeof x === "string"; }) : []; };
    const topics = arr(p.topics).filter(function (x) { return (AV.topics || []).indexOf(x) >= 0; });
    const known = (AV.sources || []).concat((AVX.sources || []).map(function (x) { return x.id; }));
    const sources = arr(p.sources).filter(function (x) { return known.indexOf(x) >= 0; });
    const langs = arr(p.langs || p.languages || p.articleLangs || p.articleLanguages || p.contentLanguages)
      .filter(function (x) { return x === "vi" || x === "en"; });
    if (!topics.length && !sources.length && !langs.length) return null;
    return { topics: topics, sources: sources, langs: langs };
  }
  // A story matches a source preference by its kind (hn, release, devto) or by its RSS feed's id.
  function sourceKeys(n) {
    const keys = [n.source];
    if (n.source === "rss") { const f = (AVX.sources || []).find(function (x) { return x.name === n.feed; }); if (f) keys.push(f.id); }
    return keys;
  }
  function sourceLabel(id) {
    if ((AV.sources || []).indexOf(id) >= 0) return t("src." + id);
    const f = (AVX.sources || []).find(function (x) { return x.id === id; });
    return f ? f.name : id;
  }
  function openOriginal(n) {
    ui.toast(C("feed.originalBlocked", { domain: n.domain || "" }), { tone: "info" });
  }

  /* ====================================================================
   * Shared screen pieces
   * ==================================================================== */
  function pageHeader(title, lead, actions, extra) {
    return h("header", { class: "page-header" },
      h("div", { class: "page-header__text" },
        h("h1", { class: "t-h1" }, title),
        lead ? h("p", { class: "t-lead" }, lead) : null,
        extra || null),
      actions && actions.length ? h("div", { class: "page-header__actions" }, actions) : null);
  }
  // First visit shows a short skeleton (the simulated fetch); ?state=loading pins it.
  function firstLoad(ctx, host, shape, paint) {
    if (ctx.query.state === "loading") { ui.skeleton(host, shape); return; }
    if (session.loaded[ctx.id]) { paint(); return; }
    session.loaded[ctx.id] = true;
    const done = ui.skeleton(host, shape);
    const timer = setTimeout(function () { done(); paint(); }, LOAD_MS);
    ctx.cleanup(function () { clearTimeout(timer); });
  }
  function errorState(ctx, retryName, retryQuery, textKey) {
    return h("div", { class: "card core-state" }, ui.empty({
      icon: "alert-triangle", headingLevel: "h2",
      title: C("error.title"), text: C(textKey || "error.text"),
      actions: [ui.button({ label: t("sys.retry"), icon: "refresh", variant: "primary", onClick: function () { A.navigate(retryName, retryQuery || null); } })]
    }));
  }
  function stripState(q) { const out = Object.assign({}, q); delete out.state; return out; }
  function announcer() { return h("div", { class: "sr-only", "aria-live": "polite", "aria-atomic": "true" }); }
  function say(el, text) { el.textContent = ""; setTimeout(function () { el.textContent = text; }, 40); }
  function sparkFor(r, days, o) {
    const s = totals(r);
    return charts.sparkline(s.slice(s.length - days), Object.assign({ width: 96, height: 28, color: "var(--fg-2)", fill: false }, o || {}));
  }
  function repoName(r, cls) {
    return h("span", { class: "core-rname" + (cls ? " " + cls : "") },
      h("span", { class: "core-rname__owner" }, r.owner + "/"), h("span", { class: "core-rname__repo" }, r.name));
  }
  // Programming languages are neutral: text and a neutral dot, never a hue.
  function langDot(lang) {
    return h("span", { class: "core-langdot" }, h("span", { class: "swatch", "aria-hidden": "true" }), lang);
  }
  function prepareMorph(el, r) {
    if (reduced() || !document.startViewTransition) return;
    A.morph(el, "core-repo-title");
    session.morphSlug = repoSlug(r);
  }
  // Where the numbers on a screen come from: live figures (updated at load, 08:30 in the
  // sample, then on every live rank update), counted from the 06:00 daily snapshots.
  function freshLine(ctx, o) {
    o = o || {};
    const text = h("span", { class: "core-fresh__text" });
    function paint() { text.textContent = C("fresh.updated", { time: liveTime(), snap: snapTime() }); }
    ctx.liveOn("rank-change", paint);
    paint();
    return h("p", { class: "core-fresh" + (o.cls ? " " + o.cls : "") }, ui.liveIndicator({ types: ["rank-change"] }), text);
  }
  // Typing targets never take single-key shortcuts.
  function isTyping(el) {
    return !!(el && (el.isContentEditable || (el.matches && el.matches("input:not([type=checkbox]):not([type=radio]), textarea, select"))));
  }
  // Follow the member's single-key setting: fn runs on every "shortcuts" event from the
  // foundation, and once now. Removed with the screen.
  function onShortcuts(ctx, fn) {
    if (typeof A.on === "function") { const off = A.on("shortcuts", fn); if (typeof off === "function") ctx.cleanup(off); }
    fn();
  }
  // Single-key row navigation for a screen's main list. Inside the list: j/k move between
  // rows (to the row's o.link, or to the row itself when o.link is null), s saves, Enter on
  // a focused row runs o.enter. A row's disclosed detail (data-owner = the row's key) counts
  // as that row, so j/k from inside it move to the next or previous row. From anywhere else
  // on the page (nothing typed into, no dialog or menu open), j/k move into the list at the
  // first or last row in view, so the visible hint works from page load. Off when single-key
  // shortcuts are off, and quiet while a "g" sequence is pending (AVApp.shortcuts.pending():
  // the second key is the foundation's, so "g" then "s" opens Search).
  function rowKeys(ctx, container, o) {
    const keys = o.enter ? "J K Enter S" : "J K S";
    onShortcuts(ctx, function () {
      if (singleKeys()) container.setAttribute("aria-keyshortcuts", keys); else container.removeAttribute("aria-keyshortcuts");
    });
    function sequencePending() { return !!(A.shortcuts && typeof A.shortcuts.pending === "function" && A.shortcuts.pending()); }
    function rowsOf() { return Array.prototype.slice.call(container.querySelectorAll(o.rows)); }
    function rowOf(el) {
      if (!el || !el.closest) return null;
      const owned = el.closest("[data-owner]");
      if (owned && container.contains(owned)) {
        const key = owned.getAttribute("data-owner");
        const row = rowsOf().find(function (x) { return x.getAttribute("data-key") === key; });
        if (row) return row;
      }
      return el.closest(o.rows);
    }
    function focusRow(row) {
      const el = row && (o.link ? row.querySelector(o.link) : row);
      if (el) { el.focus({ preventScroll: true }); el.scrollIntoView({ block: "nearest" }); }
    }
    container.addEventListener("keydown", function (e) {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || !singleKeys() || sequencePending()) return;
      const key = e.key;
      const target = e.target;
      const row = rowOf(target);
      if (key === "Enter" && o.enter && row && target === row) { e.preventDefault(); o.enter(row); return; }
      if (key !== "j" && key !== "k" && key !== "s") return;
      if (isTyping(target)) return;
      if (key === "s") {
        if (!row || !o.save) return;
        e.preventDefault();
        o.save(row);
        return;
      }
      e.preventDefault();
      const rows = rowsOf();
      let i = row ? rows.indexOf(row) : -1;
      i = key === "j" ? Math.min(rows.length - 1, i + 1) : Math.max(0, i - 1);
      focusRow(rows[i]);
    });
    function onDocKey(e) {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || !singleKeys() || sequencePending()) return;
      if (e.key !== "j" && e.key !== "k") return;
      if (!container.isConnected || container.contains(e.target)) return;
      const a = document.activeElement;
      if (isTyping(e.target) || isTyping(a)) return;
      if (document.querySelector("dialog[open]") || (a && a.closest && a.closest("[role='menu'], [role='listbox'], [popover]"))) return;
      const rows = rowsOf();
      if (!rows.length) return;
      e.preventDefault();
      const top = 64, bottom = window.innerHeight;
      const inView = rows.filter(function (r) { const b = r.getBoundingClientRect(); return b.bottom > top && b.top < bottom; });
      focusRow(e.key === "k" && inView.length ? inView[inView.length - 1] : (inView[0] || rows[0]));
    }
    document.addEventListener("keydown", onDocKey);
    ctx.cleanup(function () { document.removeEventListener("keydown", onDocKey); });
  }
  // The visible key hint; hidden while single-key shortcuts are off (and on touch, in CSS).
  function keyHint(ctx, parts) {
    const el = h("p", { class: "core-keys t-caption" }, parts.map(function (p) {
      return h("span", { class: "core-keys__item" }, ui.kbd(p[0]), h("span", null, p[1]));
    }));
    onShortcuts(ctx, function () { el.hidden = !singleKeys(); });
    return el;
  }

  /* ====================================================================
   * HOME: bento dashboard
   * ==================================================================== */
  // Tiles carry no decorative tint: colour on the board is change only (lime up, rose down).
  const WIDGET_META = {
    pulse: { route: "rankings" },
    "top-repos": { route: "rankings" },
    rising: { route: "rankings", query: { sort: "growth", period: "week" } },
    "latest-news": { route: "feed" },
    releases: { route: "feed", query: { source: "release" } },
    languages: { route: "rankings", query: { period: "week" } },
    digest: { route: "digest" },
    vietnamese: { route: "feed", query: { lang: "vi" } },
    saved: { route: "saved" },
    live: { route: "rankings" }
  };
  const EXTRA_WIDGETS = [
    { id: "saved", w: 4, h: 3, minW: 3, minH: 2 },
    { id: "live", w: 4, h: 4, minW: 3, minH: 2 }
  ];
  if (Array.isArray(AV.widgets)) {
    EXTRA_WIDGETS.forEach(function (w) { if (!AV.widgets.some(function (x) { return x.id === w.id; })) AV.widgets.push(w); });
  }
  // On the 4-column phone grid every tile spans the full width, so headlines and lists wrap
  // instead of being cut.
  function catalogue() {
    return (AV.widgets || EXTRA_WIDGETS).filter(function (w) { return WIDGET_META[w.id]; }).map(function (w) {
      const out = Object.assign({}, w);
      delete out.phoneMinW;
      return out;
    });
  }
  function tileName(id) { return id === "saved" || id === "live" ? C("w." + id) : t("w." + id); }

  // Local preset table. Ids shared with onboarding (AVWayIn.homePresets) take their tiles
  // from there at runtime, so the board matches the layout the member picked.
  const LOCAL_PRESETS = {
    full: [
      { id: "pulse", w: 4, h: 2 }, { id: "digest", w: 4, h: 2 }, { id: "rising", w: 4, h: 2 },
      { id: "top-repos", w: 8, h: 4 }, { id: "live", w: 4, h: 4 },
      { id: "latest-news", w: 6, h: 4 }, { id: "releases", w: 6, h: 2 }, { id: "languages", w: 3, h: 2 }, { id: "vietnamese", w: 3, h: 2 },
      { id: "saved", w: 12, h: 2 }
    ],
    balanced: [
      { id: "pulse", w: 4, h: 2 }, { id: "top-repos", w: 8, h: 4 }, { id: "rising", w: 4, h: 2 },
      { id: "latest-news", w: 6, h: 4 }, { id: "releases", w: 6, h: 2 }, { id: "digest", w: 6, h: 2 }
    ],
    "repos-first": [
      { id: "top-repos", w: 8, h: 4 }, { id: "rising", w: 4, h: 2 }, { id: "languages", w: 4, h: 2 },
      { id: "releases", w: 6, h: 2 }, { id: "pulse", w: 6, h: 2 }
    ],
    "news-first": [
      { id: "latest-news", w: 8, h: 4 }, { id: "digest", w: 4, h: 2 }, { id: "vietnamese", w: 4, h: 2 },
      { id: "releases", w: 6, h: 3 }, { id: "top-repos", w: 6, h: 3 }
    ],
    minimal: [
      { id: "pulse", w: 4, h: 3 }, { id: "top-repos", w: 8, h: 3 }, { id: "latest-news", w: 12, h: 3 }
    ],
    vietnamese: [
      { id: "vietnamese", w: 6, h: 4 }, { id: "digest", w: 6, h: 2 }, { id: "pulse", w: 3, h: 2 }, { id: "rising", w: 3, h: 2 },
      { id: "latest-news", w: 6, h: 4 }, { id: "top-repos", w: 6, h: 4 },
      { id: "saved", w: 12, h: 2 }
    ]
  };
  const PRESET_IDS = ["full", "balanced", "repos-first", "news-first", "minimal", "vietnamese"];
  const PRESET_ALIASES = {
    "default": "full", full: "full", all: "full", everything: "full",
    balanced: "balanced", mixed: "balanced",
    repos: "repos-first", repositories: "repos-first", rankings: "repos-first", developer: "repos-first", "repos-first": "repos-first",
    news: "news-first", reader: "news-first", reading: "news-first", "news-first": "news-first",
    minimal: "minimal", vietnamese: "vietnamese", vi: "vietnamese", "vietnamese-first": "vietnamese"
  };
  function wayInPreset(id) {
    const list = (window.AVWayIn && window.AVWayIn.homePresets) || [];
    return list.find(function (p) { return p.id === id && Array.isArray(p.tiles) && p.tiles.length; }) || null;
  }
  function presetTiles(id) { const w = wayInPreset(id); return w ? w.tiles : LOCAL_PRESETS[id]; }
  function presetLabel(id) {
    const w = wayInPreset(id);
    return w && w.labelKey && A.i18n.has(w.labelKey) ? t(w.labelKey) : C("preset." + id);
  }
  // Onboarding stores a preset id; an object with an id or a full layout is accepted too.
  function onboardingPreset() {
    const raw = store.get("home-preset", null);
    if (!raw) return null;
    if (Array.isArray(raw)) return { layout: raw };
    const id = typeof raw === "string" ? raw : (raw.id || raw.preset || raw.name);
    const key = PRESET_ALIASES[String(id || "").toLowerCase()] || (wayInPreset(id) ? id : null);
    return key ? { id: key } : null;
  }
  function defaultLayout() {
    const p = onboardingPreset();
    if (p && p.layout) return p.layout;
    return presetTiles((p && p.id) || "full") || LOCAL_PRESETS.full;
  }
  function sameLayout(a, b) {
    if (!a || !b || a.length !== b.length) return false;
    return a.every(function (x, i) { return x.id === b[i].id && x.w === b[i].w && x.h === b[i].h; });
  }
  function tileSettings() { return Object.assign({ period: "day" }, store.get("home-tiles", {}) || {}); }

  // Tile chrome: a heading row and a content area sized by the grid. o.def is a short
  // definition printed beside the title (what the tile's figure measures).
  function tileShell(body, o) {
    const head = h("div", { class: "tile-head" },
      h("h2", { class: "tile-title" }, o.title),
      o.def ? h("span", { class: "tile-def" }, o.def) : null,
      o.aside || null,
      o.href ? h("a", { class: "tile-more", href: o.href, "data-focus-key": "tile-more:" + o.href, "aria-label": C("tile.moreFor", { name: o.title }) }, h("span", { class: "tile-more__text" }, C("tile.more")), icon("arrow-right", 14)) : null);
    const content = h("div", { class: "tile-content" });
    body.replaceChildren(h("div", { class: "tile" + (o.cls ? " " + o.cls : "") }, head, content));
    return content;
  }
  function fit(el, rowH, min, max) {
    const n = Math.floor((el.clientHeight + 1) / rowH);
    return Math.max(min || 1, Math.min(max || 99, n));
  }
  function tileEmpty(content, iconName, text, action) {
    content.appendChild(h("div", { class: "tile-empty" },
      icon(iconName, 22), h("p", null, text), action || null));
  }

  const TILE = {};
  TILE.pulse = function (body, sz, env) {
    const c = tileShell(body, { title: t("w.pulse"), aside: ui.liveIndicator({ types: ["rank-change", "news-new"] }) });
    const W = c.clientWidth, H = c.clientHeight;
    const stars = REPOS.reduce(function (a, r) { return a + r.delta.day; }, 0);
    const items = (AV.news || []).length + session.liveNews.length;
    const tracked = (AVX.ingestion && AVX.ingestion.current && AVX.ingestion.current.reposTracked) || REPOS.length;
    const prev = env.pulsePrev || {};
    // The stars figure is a gain (signed, change colour) summed over the sample repositories.
    function num(value, key, cls, isGain) {
      const el = h("span", { class: (cls || "tile-big") + " t-num" + (isGain ? " " + chgCls(value) : "") }, isGain ? signed(value) : fmt.number(value));
      if (prev[key] != null && prev[key] !== value) ui.countUp(el, value, isGain ? { from: prev[key], format: signed } : { from: prev[key] });
      return el;
    }
    if (W < 340) {
      c.appendChild(h("div", { class: "pulse-hero" }, num(stars, "stars", null, true), h("span", { class: "tile-label" }, C("pulse.starsSample", { n: fmt.number(REPOS.length) }))));
      c.appendChild(h("p", { class: "tile-meta" }, C("pulse.line", { items: fmt.number(items), repos: bigCount(tracked) })));
    } else {
      c.appendChild(h("dl", { class: "pulse-stats" },
        h("div", null, h("dt", null, C("pulse.starsDt")), h("dd", null, num(stars, "stars", null, true))),
        h("div", null, h("dt", null, C("pulse.itemsDt")), h("dd", null, num(items, "items", "tile-mid"))),
        W >= 420 ? h("div", null, h("dt", null, C("pulse.reposDt")), h("dd", null, h("span", { class: "tile-mid t-num" }, bigCount(tracked)))) : null));
      c.appendChild(h("p", { class: "tile-meta" }, C("pulse.sampleNote", { n: fmt.number(REPOS.length) })));
    }
    if (H >= 150) {
      const top = byGain("day")[0];
      c.appendChild(h("p", { class: "tile-meta" }, C("pulse.leaderLabel", { name: top.id }), " ", gainEl(top.delta.day)));
    }
    env.pulsePrev = { stars: stars, items: items };
  };

  TILE["top-repos"] = function (body, sz, env) {
    const st = tileSettings();
    const p = PERIODS.indexOf(st.period) >= 0 ? st.period : "day";
    const wide = body.clientWidth >= 460;
    const seg = wide && !env.preview ? ui.segmented({
      label: C("rank.period"), size: "sm", value: p,
      options: PERIODS.map(function (x) { return { value: x, label: t("period." + x) }; }),
      onChange: function (v) { store.set("home-tiles", Object.assign(tileSettings(), { period: v })); env.repaint("top-repos", { flip: true }); }
    }) : null;
    const c = tileShell(body, { title: t("w.top-repos"), aside: seg, href: A.href("rankings", { period: p }) });
    const W = c.clientWidth;
    const n = fit(c, 40, 2, 12);
    const rm = rankMap(p);
    // Columns appear as the width allows and the 30-day line takes what is left, so no
    // column sits empty between the name and the numbers.
    const showGrowth = W >= 440, showLang = W >= 620, showSpark = W >= 380;
    const fixed = 28 + 200 + 64 + (showGrowth ? 60 : 0) + (showLang ? 96 : 0) + 12 * (3 + (showGrowth ? 1 : 0) + (showLang ? 1 : 0));
    const sparkW = showSpark ? Math.max(56, Math.min(260, W - fixed)) : 0;
    const cols = ["2.5ch", "minmax(0, 1fr)"].concat(showLang ? ["minmax(0, 12ch)"] : [], sparkW ? [sparkW + "px"] : [], ["minmax(6ch, auto)"], showGrowth ? ["7ch"] : []).join(" ");
    c.appendChild(h("ol", { class: "tile-rows tile-rows--repos", style: { "--row-cols": cols } }, byGain(p).slice(0, n).map(function (r) {
      const d = r.delta[p];
      return h("li", null, h("a", { class: "tile-row", href: repoHref(r), "data-key": r.id, "data-focus-key": "tile-top:" + r.id },
        h("span", { class: "tile-row__rank t-num" }, fmt.number(rm[r.id])),
        repoName(r, "tile-row__name"),
        showLang ? h("span", { class: "tile-row__lang t-truncate" }, r.language) : null,
        sparkW ? h("span", { class: "tile-row__spark" }, sparkFor(r, 30, { width: sparkW, height: 22 })) : null,
        h("span", { class: "tile-row__num t-num " + chgCls(d) }, signed(d)),
        showGrowth ? h("span", { class: "tile-row__num t-num " + chgCls(growth(r, p)) }, pct(growth(r, p))) : null));
    })));
  };

  // "Rising" is growth by rate over 7 days, while the weekly rank follows stars gained, so a
  // small repository can rise fast and still drop places: the tile says both, in words.
  function weekRankLine(r, cls) {
    const from = PREV_RANK.week[r.id], to = rankMap("week")[r.id];
    if (!from || !to) return null;
    const moved = from - to, dir = changeDir(moved);
    return h("span", { class: "tile-meta rising-rank" + (cls ? " " + cls : "") },
      C("rising.rankPre"), " ",
      h("span", { class: "rising-rank__move " + chgCls(moved) },
        icon(dir === "up" ? "arrow-up" : dir === "down" ? "arrow-down" : "minus", 12),
        h("span", { class: "t-num" }, moved ? "#" + from + " \u2192 #" + to : "#" + to)),
      " ", C(moved < 0 ? "rising.rankPostDown" : "rising.rankPost", { n: fmt.number(REPOS.length) }));
  }
  TILE.rising = function (body) {
    const list = REPOS.slice().sort(function (a, b) { return growth(b, "week") - growth(a, "week"); });
    const c = tileShell(body, { title: t("w.rising"), def: C("rising.def"), href: A.href("rankings", { sort: "growth", period: "week" }) });
    const W = c.clientWidth, H = c.clientHeight;
    if (H < 190 && W < 560) {
      const r = list[0];
      const g = growth(r, "week");
      c.appendChild(h("a", { class: "rising-hero", href: repoHref(r), "data-focus-key": "tile-rising:" + r.id },
        repoName(r, "rising-hero__name"),
        h("span", { class: "rising-hero__row" },
          h("span", { class: "tile-big t-num " + chgCls(g) }, pct(g)),
          H >= 130 && W >= 240 ? sparkFor(r, 30, { width: Math.min(140, W - 150), height: 30 }) : null),
        h("span", { class: "tile-meta" }, gainEl(r.delta.week), " ", C("rising.metaPost")),
        weekRankLine(r)));
      return;
    }
    // One row is kept for the note that explains the rank arrows.
    const n = Math.max(2, fit(c, 40, 3, 11) - 1);
    const rm = rankMap("week");
    c.appendChild(h("ol", { class: "tile-rows tile-rows--rising" + (W >= 420 ? " has-spark" : "") }, list.slice(0, n).map(function (r) {
      const g = growth(r, "week");
      return h("li", null, h("a", { class: "tile-row", href: repoHref(r), "data-focus-key": "tile-rising:" + r.id },
        repoName(r, "tile-row__name"),
        W >= 420 ? h("span", { class: "tile-row__spark" }, sparkFor(r, 30, { width: 64, height: 22 })) : null,
        h("span", { class: "tile-row__num t-num " + chgCls(g) }, pct(g)),
        rankChange(rm[r.id], PREV_RANK.week[r.id], "week")));
    })));
    c.appendChild(h("p", { class: "tile-meta" }, C("rising.note", { n: fmt.number(REPOS.length) })));
  };

  // Titles get two lines (then an ellipsis) on wide tiles and on the one-column phone grid,
  // where the tile takes the height of what it shows.
  function newsRows(c, items, o) {
    const W = c.clientWidth;
    const two = W >= 640 || !!(c.closest && c.closest(".bento.is-single"));
    const n = fit(c, two ? 76 : 58, 1, 12);
    const owner = c.closest && c.closest(".bento-tile");
    const fk = "tile-news:" + (owner ? owner.dataset.id : "x") + ":";
    c.appendChild(h("ol", { class: "tile-news" + (two ? " is-two-line" : "") }, items.slice(0, n).map(function (it) {
      return h("li", null, h("a", { class: "tile-news__row" + (o && o.freshId === it.id ? " is-fresh" : ""), href: A.href("feed", { item: it.id }), "data-key": it.id, "data-focus-key": fk + it.id },
        h("span", { class: "tile-news__meta" },
          h("span", { class: "tile-news__src" }, sourceName(it)),
          langBadge(it.lang),
          h("span", { class: "t-muted" }, newsTime(it))),
        h("span", { class: "tile-news__title", lang: it.lang }, it.title)));
    })));
  }
  TILE["latest-news"] = function (body, sz, env) {
    const c = tileShell(body, { title: t("w.latest-news"), href: A.href("feed") });
    newsRows(c, allNews(), { freshId: env.freshNews });
  };

  TILE.releases = function (body) {
    const rel = allNews().filter(function (n) { return n.source === "release"; });
    const c = tileShell(body, { title: t("w.releases"), href: A.href("feed", { source: "release" }) });
    const W = c.clientWidth, H = c.clientHeight;
    if (!rel.length) { tileEmpty(c, "package", C("releases.empty")); return; }
    if (W < 420 && H < 190) {
      const it = rel[0];
      const r = repoById(it.repo);
      c.appendChild(h("div", { class: "release-hero" },
        h("span", { class: "release-hero__top" }, r ? h("a", { href: repoHref(r), class: "t-repo" }, it.repo) : h("span", { class: "t-repo" }, it.repo), h("span", { class: "t-muted t-sm" }, newsTime(it))),
        h("span", { class: "tile-big t-num" }, it.version || ""),
        h("a", { class: "release-hero__title", href: A.href("feed", { item: it.id }), lang: it.lang }, it.title)));
      return;
    }
    const n = fit(c, 40, 1, 8);
    c.appendChild(h("ol", { class: "tile-rows tile-rows--releases" }, rel.slice(0, n).map(function (it) {
      return h("li", null, h("a", { class: "tile-row", href: A.href("feed", { item: it.id }), "data-focus-key": "tile-rel:" + it.id },
        h("span", { class: "t-repo tile-row__name" }, it.repo || it.domain),
        versionBadge(it.version),
        W >= 520 ? h("span", { class: "tile-row__title", lang: it.lang }, it.title.replace((it.repo || "") + " ", "")) : null,
        h("span", { class: "tile-row__num t-muted" }, newsTime(it))));
    })));
  };

  TILE.languages = function (body, sz, env) {
    const agg = {};
    REPOS.forEach(function (r) { agg[r.language] = (agg[r.language] || 0) + r.delta.week; });
    const list = Object.keys(agg).map(function (l) { return { label: l, value: agg[l] }; }).sort(function (a, b) { return b.value - a.value; });
    const total = list.reduce(function (a, x) { return a + x.value; }, 0) || 1;
    // Wide tiles show each language's share of the week's gain; narrow ones the gain itself,
    // signed and in the change colour like every other gain.
    const c = tileShell(body, { title: t("w.languages"), def: C("lang.defGain"), href: A.href("rankings", { period: "week" }), cls: "tile--langs" });
    const H = c.clientHeight, shares = c.clientWidth >= 420;
    // The caption names the measure and its period ("% star tăng, 7 ngày").
    const def = c.parentElement.querySelector(".tile-def");
    if (def && shares) def.textContent = C("lang.defShare");
    c.parentElement.classList.toggle("is-gains", !shares);
    const n = Math.max(2, Math.min(list.length, Math.floor((H - (H >= 200 ? 28 : 0)) / 29)));
    const chart = charts.bars(list.slice(0, n).map(function (x) {
      return { label: x.label, value: shares ? Math.round(x.value / total * 1000) / 10 : x.value };
    }), { orientation: "horizontal", title: C(shares ? "lang.chartTitleShare" : "lang.chartTitle"), format: shares ? share : function (v) { return signed(v); } });
    if (env.preview) chart.querySelectorAll(".hbar__fill").forEach(function (f) { f.getAnimations && f.getAnimations().forEach(function (a) { a.finish(); }); });
    c.appendChild(chart);
    if (H >= 200) c.appendChild(h("p", { class: "tile-meta" }, C("lang.leader", { lang: list[0].label, share: share(list[0].value / total * 100) })));
  };

  TILE.digest = function (body) {
    const d = digestList()[0];
    const narrow = body.clientWidth < 260;
    const c = tileShell(body, { title: t("w.digest"), aside: d ? h("span", { class: "tile-meta digest-tile__date" }, fmt.date(d.date, "day")) : null, cls: "tile--digest" });
    if (!d) { tileEmpty(c, "book-open", C("digest.none")); return; }
    const H = c.clientHeight;
    const ed = composeEdition(d, 0);
    // The headline always wraps in full; the bento row grows to fit it.
    c.appendChild(h("p", { class: "digest-tile__headline" }, A.loc(d.headline)));
    if (!narrow && H >= 170) c.appendChild(h("p", { class: "tile-meta" }, C("digest.counts", { stories: fmt.number(ed.counts.stories), repos: fmt.number(ed.counts.repos), releases: fmt.number(ed.counts.releases) })));
    if (H >= 300) {
      // The edition's repositories in its own order: stars gained in 7 days, highest first.
      c.appendChild(h("ul", { class: "digest-tile__repos" }, ed.repos.slice(0, 3).map(function (x) {
        return h("li", null, h("span", { class: "t-repo t-truncate" }, x.r.id), gainEl(x.week));
      })));
      c.appendChild(h("p", { class: "tile-meta" }, C("digest.snapShort", { snap: snapTime() })));
    }
    c.appendChild(ui.button({
      label: narrow ? C("digest.ctaShort") : t("digest.cta"), iconEnd: "arrow-right", variant: "primary", href: A.href("digest"),
      className: "digest-tile__cta", attrs: narrow ? { "aria-label": t("digest.cta") } : null
    }));
  };

  TILE.vietnamese = function (body) {
    const items = allNews().filter(function (n) { return n.lang === "vi"; });
    const feeds = (AVX.sources || []).filter(function (s) { return s.lang === "vi" && s.status === "approved"; });
    const c = tileShell(body, { title: t("w.vietnamese"), href: A.href("feed", { lang: "vi" }) });
    const W = c.clientWidth, H = c.clientHeight;
    if (!items.length) { tileEmpty(c, "language", C("vi.empty")); return; }
    if (W < 420 && H < 190) {
      const it = items[0];
      c.appendChild(h("a", { class: "vi-hero", href: A.href("feed", { item: it.id }), "data-focus-key": "tile-vi:" + it.id },
        h("span", { class: "vi-hero__title", lang: "vi" }, it.title),
        h("span", { class: "tile-meta" }, sourceName(it) + " · " + newsTime(it))));
      c.appendChild(h("p", { class: "tile-meta" }, C("vi.count", { items: fmt.number(items.length), feeds: fmt.number(feeds.length) })));
      return;
    }
    if (W >= 560 && H >= 230) {
      const left = h("div", { class: "vi-cols__main" });
      const right = h("div", { class: "vi-cols__side" },
        h("h3", { class: "tile-sub" }, C("vi.feeds")),
        h("ul", { class: "vi-feeds" }, feeds.map(function (s) {
          return h("li", null, h("span", { class: "t-truncate" }, s.name), h("span", { class: "t-num t-muted" }, C("vi.perDay", { n: fmt.number(s.itemsPerDay, { maximumFractionDigits: 1 }) })));
        })));
      c.appendChild(h("div", { class: "vi-cols" }, left, right));
      newsRows(left, items);
      return;
    }
    newsRows(c, items);
  };

  TILE.saved = function (body) {
    const repos = A.session.isMember() ? savedIds().map(repoById).filter(Boolean) : [];
    const c = tileShell(body, { title: C("w.saved"), href: repos.length ? A.href("saved") : null });
    const W = c.clientWidth, H = c.clientHeight;
    if (!repos.length) {
      tileEmpty(c, "bookmark", C("saved.empty"), h("a", { href: A.href("rankings"), class: "tile-link" }, C("saved.browse")));
      return;
    }
    if (W >= 520) {
      // A grid of cards sized to the tile: every card shows today's gain and a 30-day line
      // tall enough to use the height, so nothing is clipped and no half of the tile sits empty.
      const GAP = 12, CARD = 64, MIN_SPARK = 20;
      const perRow = Math.max(1, Math.min(repos.length, Math.floor((W + GAP) / 168)));
      const fitLines = Math.max(1, Math.floor((H + GAP) / (CARD + MIN_SPARK + GAP)));
      let lines = Math.min(fitLines, Math.ceil(repos.length / perRow));
      let shown = repos.slice(0, perRow * lines);
      const more = repos.length - shown.length;
      const spare = H - (more > 0 ? 24 : 0) - lines * CARD - (lines - 1) * GAP;
      const sparkH = Math.max(MIN_SPARK, Math.min(48, Math.floor(spare / lines)));
      const sparkW = Math.max(80, Math.floor((W - GAP * (perRow - 1)) / perRow) - 24);
      c.appendChild(h("ul", { class: "saved-grid", style: { "--saved-cols": String(perRow) } }, shown.map(function (r) {
        return h("li", null, h("a", { href: repoHref(r), class: "saved-card", "data-focus-key": "tile-saved:" + r.id },
          repoName(r, "saved-card__name"),
          h("span", { class: "saved-card__row" },
            h("span", { class: "t-num " + chgCls(r.delta.day) }, signed(r.delta.day)),
            h("span", { class: "t-muted" }, C("saved.today"))),
          sparkFor(r, 30, { width: sparkW, height: sparkH })));
      })));
      if (more > 0) c.appendChild(h("p", { class: "tile-meta" }, C("saved.more", { n: fmt.number(more) })));
      return;
    }
    const n = fit(c, 40, 1, 10);
    c.appendChild(h("ol", { class: "tile-rows" + (W >= 420 ? " has-spark" : "") }, repos.slice(0, n).map(function (r) {
      return h("li", null, h("a", { class: "tile-row", href: repoHref(r), "data-focus-key": "tile-saved:" + r.id },
        repoName(r, "tile-row__name"),
        W >= 420 ? h("span", { class: "tile-row__spark" }, sparkFor(r, 30, { width: 64, height: 22 })) : null,
        h("span", { class: "tile-row__num t-num " + chgCls(r.delta.day) }, signed(r.delta.day))));
    })));
    if (repos.length > n) c.appendChild(h("p", { class: "tile-meta" }, C("saved.more", { n: fmt.number(repos.length - n) })));
  };

  // Today's biggest daily-rank moves against yesterday: the same numbers as the arrows on
  // the rankings page.
  function dayMovers() {
    const rm = rankMap("day"), pm = PREV_RANK.day;
    return REPOS.map(function (r) { return { repoId: r.id, from: pm[r.id], to: rm[r.id] }; })
      .filter(function (x) { return x.from && x.from !== x.to; })
      .sort(function (a, b) { return Math.abs(b.from - b.to) - Math.abs(a.from - a.to) || a.to - b.to; });
  }
  function moveCell(from, to) {
    const moved = from - to;
    const dir = changeDir(moved);
    return h("span", { class: "live-log__move " + chgCls(moved) },
      icon(dir === "up" ? "arrow-up" : dir === "down" ? "arrow-down" : "minus", 12),
      // One rank-change glyph everywhere: "#15 → #14".
      dir === "flat" ? h("span", { class: "t-num" }, "#" + to) : [h("span", { class: "t-num live-log__from" }, "#" + from), h("span", { class: "live-log__arrow" }, " \u2192 "), h("span", { class: "t-num" }, "#" + to)],
      h("span", { class: "sr-only" }, moved > 0 ? C("live.srUp", { n: moved }) : moved < 0 ? C("live.srDown", { n: -moved }) : C("live.srSame")));
  }
  TILE.live = function (body, sz, env) {
    const c = tileShell(body, { title: C("w.live"), aside: ui.liveIndicator({ types: ["rank-change"] }) });
    const W = c.clientWidth;
    const log = session.rankLog;
    // Live changes from this session come first; the remaining rows show today's rank moves
    // against yesterday, so a quiet stream still leaves an honest, useful tile.
    let budget = Math.max(2, Math.floor((c.clientHeight + 1) / 36));
    if (log.length) {
      const movers0 = dayMovers().length;
      const nLive = Math.min(log.length, Math.max(1, budget - 1 - (movers0 && budget >= 6 ? 3 : 0)));
      c.appendChild(h("h3", { class: "tile-sub live-sub" }, C("live.session")));
      c.appendChild(h("ol", { class: "live-log" }, log.slice(0, nLive).map(function (ev, i) {
        return h("li", { class: "live-log__row" + (i === 0 && env.freshRank ? " is-fresh" : ""), "data-key": ev.at },
          h("span", { class: "t-num t-muted live-log__time" }, timeHMS(ev.atDate)),
          h("span", { class: "t-repo live-log__name t-truncate" }, ev.repoId),
          moveCell(ev.from, ev.to),
          W >= 300 ? h("span", { class: "t-num live-log__gain " + chgCls(ev.gained) }, signed(ev.gained)) : null);
      })));
      budget -= 1 + nLive;
    } else {
      c.appendChild(h("p", { class: "live-wait" }, icon("radio", 14), h("span", null, C("live.waitingShort", { time: timeHM(LIVE_AT) }))));
      budget -= 1;
    }
    const movers = dayMovers();
    if (budget >= 2 && movers.length) {
      c.appendChild(h("h3", { class: "tile-sub live-sub" }, C("live.vsYesterday")));
      c.appendChild(h("ol", { class: "live-log live-log--movers" }, movers.slice(0, budget - 1).map(function (x) {
        return h("li", { class: "live-log__row" },
          h("span", { class: "t-repo live-log__name t-truncate" }, x.repoId),
          moveCell(x.from, x.to));
      })));
    }
  };

  function renderTileContent(id, body, size, env) {
    const tile = body.parentElement;
    if (tile) tile.classList.add("core-tile");
    try {
      (TILE[id] || function () {})(body, size, env);
    } catch (err) {
      console.error("[core] tile failed", id, err);
      body.replaceChildren(h("div", { class: "tile" }, h("div", { class: "tile-content" }, h("div", { class: "tile-empty" }, icon("alert-triangle", 20), h("p", null, C("tile.failed"))))));
    }
  }

  function renderHome(ctx) {
    const user = ctx.user;
    const st = ctx.query.state;
    const env = { pulsePrev: null, freshNews: null, freshRank: false, preview: false, repaint: function () {} };
    let loading = st === "loading" || !session.loaded.home;
    let grid = null;
    let editing = false;
    let appliedPreset = "";

    const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Ho_Chi_Minh" }).format(A.now()));
    const greetKey = hour < 11 ? "home.morning" : hour < 14 ? "home.noon" : hour < 18 ? "home.afternoon" : "home.evening";
    const live = announcer();
    const board = h("div", { class: "core-bento", "aria-label": C("home.board") });
    const emptyHost = h("div", { class: "core-home__empty", hidden: true });

    const editBtn = ui.button({ label: t("action.edit"), icon: "edit", variant: "secondary", className: "core-home__edit", onClick: function () { setEditing(!editing); } });
    editBtn.setAttribute("aria-pressed", "false");
    // Phones: layout tools sit in an overflow menu so the morning's content comes first.
    const moreBtn = ui.iconButton({ icon: "more-vertical", label: C("home.layoutMenu"), variant: "secondary", className: "core-home__more", onClick: function (e) { openLayoutMenu(e.currentTarget); } });
    const addBtn = ui.button({ label: t("action.add"), icon: "plus", variant: "secondary", size: "sm", onClick: openGallery });
    const presetBtn = ui.button({ label: C("home.presets"), icon: "layout-dashboard", iconEnd: "chevron-down", variant: "secondary", size: "sm", onClick: function (e) { openPresets(e.currentTarget); } });
    const resetBtn = ui.button({ label: t("action.reset"), icon: "refresh", variant: "ghost", size: "sm", className: "core-editbar__reset", attrs: { "aria-label": t("action.reset") }, onClick: function () { if (grid) grid.reset(); } });
    // Phones: the sticky bar is one row and carries its own Done button.
    const doneBtn = ui.button({ label: t("action.done"), icon: "check", variant: "primary", size: "sm", className: "core-editbar__done", onClick: function () { setEditing(false); layoutControl().focus(); } });
    const editbar = h("div", { class: "core-editbar", role: "toolbar", "aria-label": C("home.editTools"), hidden: true },
      h("p", { class: "core-editbar__hint" }, icon("drag", 16), h("span", null, C("home.editHint"))),
      h("div", { class: "cluster core-editbar__tools" }, addBtn, presetBtn, resetBtn, doneBtn));

    const header = pageHeader(
      user ? C(greetKey, { name: user.name }) : t("route.home"),
      null,
      [editBtn, moreBtn],
      h("div", { class: "core-home__meta" },
        h("p", { class: "t-secondary core-home__date" }, fmt.date(A.now(), "long") + " · " + t("sample")),
        freshLine(ctx)));

    const root = h("div", { class: "page page--wide core-home" }, header);
    if (st === "error") {
      root.appendChild(ui.banner({
        tone: "warn", title: C("home.errorTitle"), text: C("home.errorText", { time: liveTime() }),
        actions: [ui.button({ label: t("sys.retry"), icon: "refresh", size: "sm", onClick: function () { A.navigate("home"); } })]
      }));
    }
    root.appendChild(editbar);
    root.appendChild(board);
    root.appendChild(emptyHost);
    root.appendChild(live);

    // The control that opens layout editing on this screen size.
    function layoutControl() { return isPhone() && !editing ? moreBtn : editBtn; }
    function setEditing(on) {
      editing = !!on;
      if (grid) grid.setEditing(editing);
      board.classList.toggle("is-editing", editing);
      root.classList.toggle("is-editing", editing);
      // Edit mode reserves room for the tile controls (top row, resize corner): tiles render
      // again for the height they now have, so nothing is clipped or covered.
      if (grid && !loading) keepFocus(function () { grid.rerender(); });
      editbar.hidden = !editing;
      editBtn.setAttribute("aria-pressed", String(editing));
      editBtn.classList.toggle("btn--primary", editing);
      editBtn.classList.toggle("btn--secondary", !editing);
      editBtn.replaceChildren(icon(editing ? "check" : "edit", 16), h("span", null, editing ? t("action.done") : t("action.edit")));
      if (editing) {
        animate(editbar, [{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], { duration: msToken("--dur-2") });
        say(live, C("home.editOn"));
        const first = board.querySelector(".bento-handle");
        if (first) first.focus({ preventScroll: true });
      } else {
        if (st !== "empty" && grid) store.set("home-layout", grid.layout());
        say(live, C("home.editOff"));
      }
    }
    function onKey(e) {
      if (e.key === "Escape" && editing && !document.querySelector("dialog[open]")) { e.preventDefault(); setEditing(false); layoutControl().focus(); }
    }
    document.addEventListener("keydown", onKey);
    ctx.cleanup(function () { document.removeEventListener("keydown", onKey); });

    function syncEmpty() {
      const isEmpty = !grid || !grid.layout().length;
      board.hidden = isEmpty;
      emptyHost.hidden = !isEmpty;
      if (isEmpty && !emptyHost.firstChild) {
        emptyHost.appendChild(h("div", { class: "card" }, ui.empty({
          icon: "layout-dashboard", headingLevel: "h2",
          title: C("home.emptyTitle"), text: C("home.emptyText"),
          actions: [
            ui.button({ label: t("action.add"), icon: "plus", variant: "primary", onClick: openGallery }),
            ui.button({ label: C("home.usePreset"), icon: "layout-dashboard", onClick: function () { if (grid) { appliedPreset = presetLabel("full"); grid.setLayout(presetTiles("full"), { reason: "preset" }); } } })
          ]
        })));
      }
      if (!isEmpty) emptyHost.replaceChildren();
    }

    function undoToast(msg, previous) {
      ui.toast(msg, { action: { label: t("ui.undo"), run: function () { if (grid) grid.setLayout(previous, { reason: "undo" }); else store.set("home-layout", previous); } } });
    }
    function onChange(layout, info) {
      const name = info.id ? tileName(info.id) : "";
      if (info.reason === "move") {
        say(live, C("home.moved", { name: name, pos: layout.findIndex(function (x) { return x.id === info.id; }) + 1, total: layout.length }));
      } else if (info.reason === "resize") {
        const tl = layout.find(function (x) { return x.id === info.id; });
        if (tl) say(live, C("home.resized", { name: name, w: tl.w, h: tl.h }));
      } else if (info.reason === "remove") {
        undoToast(C("home.removed", { name: name }), info.previous);
      } else if (info.reason === "add") {
        say(live, C("home.added", { name: name }));
      } else if (info.reason === "preset") {
        undoToast(C("home.presetApplied", { name: appliedPreset }), info.previous);
      } else if (info.reason === "reset") {
        undoToast(C("home.resetDone"), info.previous);
      } else if (info.reason === "undo") {
        say(live, C("home.undone"));
        // The undo button left with its toast: put focus on the tile that came back.
        const back = layout.filter(function (x) { return !(info.previous || []).some(function (p) { return p.id === x.id; }); })[0];
        const a = document.activeElement;
        if (!a || a === document.body || (a.closest && a.closest(".toast"))) focusTile(back ? back.id : null);
      }
      syncEmpty();
    }
    function focusTile(id) {
      const tile = id ? board.querySelector('.bento-tile[data-id="' + id + '"]') : null;
      const target = tile && !board.hidden ? (editing ? tile.querySelector(":scope > .bento-remove") : tile.querySelector(".bento-body a[href], .bento-body button")) : null;
      (target || (editing ? addBtn : layoutControl())).focus({ preventScroll: false });
    }

    // Live data re-renders one tile through the engine (which sizes the body the same way
    // as a full render), keeping focus on the equivalent link when it was inside.
    function repaint(id, o) {
      o = o || {};
      const body = board.querySelector('.bento-tile[data-id="' + id + '"] > .bento-body');
      if (!body || loading) return;
      const tile = body.parentElement;
      const before = o.flip ? captureRects(body, "[data-key]") : null;
      keepFocus(function () {
        if (grid && typeof grid.repaint === "function") grid.repaint(id);
        else renderTileContent(id, body, { w: +tile.dataset.w, h: +tile.dataset.h, cols: grid ? grid.cols() : 12 }, env);
      });
      playFlip(body, "[data-key]", before);
      if (o.fresh) holdClass(body.querySelector(".is-fresh"), "is-flash");
    }
    env.repaint = repaint;

    function renderTile(id, body, size) {
      if (loading) { ui.skeleton(body, "tile"); return; }
      renderTileContent(id, body, size, env);
    }

    function mount() {
      if (!board.isConnected) return;
      if (!window.AVBento) {
        board.replaceWith(errorState(ctx, "home", stripState(ctx.query), "error.home"));
        return;
      }
      grid = window.AVBento.mount(board, {
        catalogue: catalogue(),
        load: function () { return st === "empty" ? [] : store.get("home-layout", null); },
        save: function (layout) { if (st !== "empty") store.set("home-layout", layout); },
        clear: function () { store.remove("home-layout"); },
        defaults: defaultLayout,
        renderTile: renderTile,
        tileLabel: tileName,
        labels: function () { return { move: C("home.move"), resize: C("home.resize"), remove: t("action.remove") }; },
        onChange: onChange,
        reduceMotion: reduced,
        focusFallback: function () { focusTile(null); },
        fitSingleColumn: true
      });
      if (ctx.query.edit === "1") setEditing(true);
      syncEmpty();
      if (loading && st !== "loading") {
        session.loaded.home = true;
        const timer = setTimeout(function () { loading = false; if (grid) grid.rerender(); if (editing && grid) grid.setEditing(true); }, LOAD_MS);
        ctx.cleanup(function () { clearTimeout(timer); });
      }
      // Re-render a tile when its width crosses a design breakpoint.
      const buckets = {};
      const bucket = function (w) { return w < 240 ? 0 : w < 340 ? 1 : w < 420 ? 2 : w < 520 ? 3 : w < 640 ? 4 : 5; };
      if (window.ResizeObserver) {
        const ro = new ResizeObserver(function () {
          board.querySelectorAll(".bento-tile").forEach(function (tile) {
            const id = tile.dataset.id;
            const b = bucket(tile.clientWidth) + ":" + tile.dataset.h;
            if (buckets[id] != null && buckets[id] !== b) repaint(id);
            buckets[id] = b;
          });
        });
        ro.observe(board);
        ctx.cleanup(function () { ro.disconnect(); });
      }
    }
    Promise.resolve().then(mount);
    ctx.cleanup(function () { if (grid) grid.destroy(); grid = null; });

    if (st !== "error") {
      ctx.liveOn("rank-change", function () {
        env.freshRank = true;
        repaint("pulse");
        repaint("top-repos", { flip: true });
        repaint("rising");
        repaint("live", { fresh: true });
        repaint("saved");
        repaint("languages");
      });
      ctx.liveOn("news-new", function (ev) {
        env.freshNews = ev.item.id;
        repaint("pulse");
        repaint("latest-news", { fresh: true });
        if (ev.item.lang === "vi") repaint("vietnamese");
        if (ev.item.source === "release") repaint("releases");
      });
    }

    function openLayoutMenu(anchor) {
      ui.menu(anchor, [
        { label: C("home.editLayout"), icon: "edit", run: function () { setEditing(true); } },
        { label: t("action.add"), icon: "plus", run: openGallery },
        { label: C("home.presets"), icon: "layout-dashboard", run: function () { setTimeout(function () { openPresets(anchor); }, 0); } }
      ], { label: C("home.layoutMenu"), placement: "bottom-end" });
    }

    function openPresets(anchor) {
      const cur = grid ? grid.layout() : [];
      ui.menu(anchor, [{ heading: C("home.presetsHint") }].concat(PRESET_IDS.map(function (id) {
        return {
          label: presetLabel(id), checked: sameLayout(cur, presetTiles(id)),
          run: function () { if (!grid) return; appliedPreset = presetLabel(id); grid.setLayout(presetTiles(id), { reason: "preset" }); }
        };
      })), { label: C("home.presets"), placement: "bottom-start" });
    }

    function openGallery() {
      const on = new Set(grid ? grid.layout().map(function (x) { return x.id; }) : []);
      const previews = [];
      const cards = catalogue().map(function (w) {
        const pbody = h("div", { class: "bento-body" });
        const ptile = h("div", { class: "core-tile core-gallery__tile" }, pbody);
        previews.push(function () { renderTileContent(w.id, pbody, { w: Math.min(w.w, 6), h: 2, cols: 12 }, Object.assign({}, env, { preview: true, repaint: function () {} })); });
        const status = h("div", { class: "core-gallery__action" });
        function paintAction() {
          if (on.has(w.id)) {
            status.replaceChildren(ui.badge(C("gallery.onBoard"), "pos", { icon: "check" }));
          } else {
            status.replaceChildren(ui.button({
              label: C("gallery.add"), icon: "plus", size: "sm", variant: "secondary",
              attrs: { "aria-label": C("gallery.addNamed", { name: tileName(w.id) }) },
              onClick: function () {
                if (!grid) return;
                if (editing === false) setEditing(true);
                grid.add(w.id);
                on.add(w.id);
                paintAction();
                syncEmpty();
              }
            }));
          }
        }
        paintAction();
        return h("li", { class: "core-gallery__item" },
          h("div", { class: "core-gallery__preview", "aria-hidden": "true", inert: true }, ptile),
          h("div", { class: "core-gallery__meta" },
            h("h3", { class: "t-h4" }, tileName(w.id)),
            h("p", { class: "t-sm t-secondary" }, C("wd." + w.id))),
          status);
      });
      const dlg = ui.dialog({
        title: C("gallery.title"), size: "xl", className: "core-gallery-dialog",
        body: h("div", { class: "core-gallery" }, h("p", { class: "t-secondary" }, C("gallery.lead")), h("ul", { class: "core-gallery__grid" }, cards)),
        actions: [{ label: t("ui.close"), variant: "secondary", value: null }],
        onOpen: function () { requestAnimationFrame(function () { previews.forEach(function (fn) { fn(); }); }); }
      });
      ctx.cleanup(function () { if (dlg.el && dlg.el.isConnected && dlg.close) dlg.close(null); });
    }

    return root;
  }

  /* ====================================================================
   * RANKINGS
   * ==================================================================== */
  const SORTS = ["rank", "name", "stars", "gained", "growth"];
  function defaultDir(key) { return key === "rank" || key === "name" ? "asc" : "desc"; }

  function methodPopover(anchor) {
    const points = ["m1", "m2", "m3", "m4", "m5"];
    ui.popover(anchor, h("div", { class: "core-method" },
      h("h2", { class: "t-h4" }, C("rank.methodTitle")),
      h("ul", { class: "core-method__list" }, points.map(function (k) { return h("li", null, C("rank." + k)); }))),
    { label: C("rank.methodTitle"), placement: "bottom-start" });
  }

  function rankChange(rank, prev, period) {
    if (prev == null) return h("span", { class: "core-rchg is-new" }, C("rank.new"));
    const d = prev - rank;
    const dir = changeDir(d);
    const text = d > 0 ? C("rank.upBy", { n: d, period: t("period." + period).toLowerCase() }) : d < 0 ? C("rank.downBy", { n: -d, period: t("period." + period).toLowerCase() }) : C("rank.same");
    return h("span", { class: "core-rchg " + chgCls(d), "data-tooltip": text },
      h("span", { "aria-hidden": "true", class: "core-rchg__vis" }, icon(dir === "up" ? "arrow-up" : dir === "down" ? "arrow-down" : "minus", 12), d ? fmt.number(Math.abs(d)) : null),
      h("span", { class: "sr-only" }, text));
  }

  // Quick look: an informational card for a repository name the pointer rests on or the
  // keyboard focuses (no focus is moved). Moving across rows with j/k does not open it.
  // It stays inside the repository column (it may reach over the rank and selection
  // columns to its left), within the table, under the row or above it, so the toolbar, the
  // Star, gain and growth columns and any open subtraction stay in view. Where the full card
  // has no room it drops its description and topics; with no room at all it does not open.
  function createPeek(ctx) {
    const el = h("div", { class: "layer core-peek", role: "tooltip", id: "core-peek", hidden: true });
    document.body.appendChild(el);
    let timer = 0, anchor = null;
    const TOP = 64, M = 8, GAP = 6, MIN_W = 220, MAX_W = 300;
    function place(link) {
      const cell = link.closest("td") || link.parentElement;
      const row = link.closest("tr, li") || cell;
      const host = link.closest(".core-rank-rows");
      const c = cell.getBoundingClientRect(), rr = row.getBoundingClientRect();
      const from = Math.max(M, rr.left), to = Math.min(window.innerWidth - M, c.right);
      const ceiling = Math.max(TOP, host ? host.getBoundingClientRect().top : TOP);
      if (to - from < MIN_W) return false;
      el.style.width = Math.round(Math.min(MAX_W, to - from)) + "px";
      el.classList.remove("is-compact");
      return spot(c, rr, from, to, ceiling) || (el.classList.add("is-compact"), spot(c, rr, from, to, ceiling));
    }
    function spot(c, rr, from, to, ceiling) {
      const r = el.getBoundingClientRect();
      const left = Math.max(from, Math.min(c.left, to - r.width));
      const open = Array.prototype.map.call(document.querySelectorAll(".core-rdetail:not([hidden]), .core-rrow__detail:not([hidden])"), function (d) { return d.getBoundingClientRect(); });
      function fits(top) {
        return top >= ceiling && top + r.height <= window.innerHeight - M &&
          !open.some(function (b) { return top < b.bottom && top + r.height > b.top; });
      }
      const below = rr.bottom + GAP, above = rr.top - GAP - r.height;
      const top = fits(below) ? below : fits(above) ? above : null;
      if (top == null) return false;
      el.style.left = Math.round(left) + "px";
      el.style.top = Math.round(top) + "px";
      return true;
    }
    function fill(r) {
      const s = totals(r);
      el.replaceChildren(
        h("div", { class: "core-peek__head" }, repoName(r, "core-peek__name"), langDot(r.language)),
        h("p", { class: "core-peek__desc" }, A.loc(r.description)),
        charts.sparkline(s.slice(s.length - 30), { width: 264, height: 52, color: "var(--fg-2)", label: C("peek.trend", { name: r.id }) }),
        h("dl", { class: "core-peek__stats" },
          h("div", null, h("dt", null, t("rank.col.stars")), h("dd", { class: "t-num" }, fmt.number(r.stars))),
          h("div", null, h("dt", null, t("repo.gainDay")), h("dd", { class: "t-num " + chgCls(r.delta.day) }, signed(r.delta.day))),
          h("div", null, h("dt", null, t("repo.gainWeek")), h("dd", { class: "t-num " + chgCls(r.delta.week) }, signed(r.delta.week))),
          h("div", null, h("dt", null, t("repo.gainMonth")), h("dd", { class: "t-num " + chgCls(r.delta.month) }, signed(r.delta.month)))),
        h("p", { class: "core-peek__topics" }, (r.topics || []).map(function (tp) { return h("span", { class: "core-peek__topic" }, "#" + tp); })),
        h("p", { class: "core-peek__hint" }, C("peek.hint")));
    }
    // link: the repository-name link in a rankings row.
    function show(r, link) {
      clearTimeout(timer);
      timer = setTimeout(function () {
        if (!link.isConnected) return;
        fill(r);
        el.style.visibility = "hidden";
        el.hidden = false;
        if (el.showPopover && !el.matches(":popover-open")) { el.setAttribute("popover", "manual"); try { el.showPopover(); } catch (e) { /* not supported */ } }
        if (!place(link)) { hide(); return; }
        el.style.visibility = "";
        anchor = link;
        link.setAttribute("aria-describedby", "core-peek");
        animate(el, [{ opacity: 0, transform: "translateY(4px) scale(0.98)" }, { opacity: 1, transform: "none" }], { duration: msToken("--dur-2") });
      }, PEEK_DELAY);
    }
    function hide() {
      clearTimeout(timer);
      if (anchor) anchor.removeAttribute("aria-describedby");
      anchor = null;
      if (el.hidePopover && el.matches(":popover-open")) { try { el.hidePopover(); } catch (e) { /* not open */ } }
      el.hidden = true;
    }
    function onKey(e) { if (e.key === "Escape" && !el.hidden) hide(); }
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", hide, true);
    ctx.cleanup(function () {
      hide();
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", hide, true);
      el.remove();
    });
    return { show: show, hide: hide };
  }

  function compareBar(ctx, getSel, onClear) {
    const bar = h("div", { class: "core-cmpbar glass", role: "region", "aria-label": C("cmp.bar"), hidden: true });
    function paint() {
      const sel = getSel();
      if (!sel.length) { bar.hidden = true; return; }
      const wasHidden = bar.hidden;
      bar.hidden = false;
      bar.replaceChildren(
        h("span", { class: "core-cmpbar__count" }, C("cmp.count", { n: sel.length, max: MAX_COMPARE })),
        h("span", { class: "core-cmpbar__names" }, sel.map(function (id) { return h("span", { class: "t-repo" }, id); })),
        h("span", { class: "core-cmpbar__actions" },
          sel.length < 2 ? h("span", { class: "t-sm t-muted core-cmpbar__hint" }, C("cmp.needTwo")) : null,
          ui.button({ label: C("cmp.go"), icon: "chart", variant: "primary", size: "sm", disabled: sel.length < 2, onClick: function () { A.navigate("compare", compareQuery(getSel())); } }),
          ui.button({ label: C("cmp.clear"), variant: "ghost", size: "sm", onClick: onClear })));
      if (wasHidden) animate(bar, [{ opacity: 0, transform: "translate(-50%, 12px)" }, { opacity: 1, transform: "translate(-50%, 0)" }], { duration: msToken("--dur-2") });
    }
    return { el: bar, paint: paint };
  }

  const SORT_PICK = ["rank", "gained", "growth", "stars", "name"];

  /* The subtraction behind every net gain (the product's signature fact). Each row shows
   * "+432 mới · −20 bỏ" under its net gain; the line is a disclosure button that opens the
   * snapshot subtraction, the new-stars and unstars equation and 14 days of the split. All
   * figures come from AV.starSplit and the daily series, so they match the landing and the
   * repository page for the same repository and day. */
  function detailIdOf(r) { return "core-rd-" + repoSlug(r); }
  function splitText(r, p) {
    const s = splitSum(r, p);
    return C("rank.split", { added: signed(s.added), removed: less(s.removed) });
  }
  function splitLabel(r, p, open) { return splitText(r, p) + ". " + C(open ? "rank.splitLess" : "rank.splitMore", { name: r.id }); }
  function splitButton(r, p, open, onToggle) {
    const btn = h("button", {
      type: "button", class: "core-split", "aria-expanded": String(open), "aria-controls": detailIdOf(r),
      "data-focus-key": "rank-split:" + r.id, "aria-label": splitLabel(r, p, open)
    }, h("span", { class: "core-split__text" }, splitText(r, p)), icon("chevron-down", 12));
    btn.addEventListener("click", function () { onToggle(r.id); });
    return btn;
  }
  function periodPhrase(p) { return C("rank.periodPhrase." + p); }
  function splitStrip(r, p) {
    const days = 14;
    const data = AV.starSplit(r.id, days);
    const inN = Math.min(days, PERIOD_DAYS[p] || 1);
    const up = Math.max.apply(null, data.map(function (d) { return d.added; }).concat([1]));
    const down = Math.max.apply(null, data.map(function (d) { return d.removed; }).concat([1]));
    // One scale above and below zero, as on the repository page: unstars are drawn at their true size.
    const W = days * 10, H = 100, sc = H / (up + down), base = up * sc;
    const svg = A.s("svg", { class: "core-strip__svg", viewBox: "0 0 " + W + " " + H, preserveAspectRatio: "none", "aria-hidden": "true", focusable: "false" });
    data.forEach(function (d, k) {
      const x = k * 10 + 2, cls = k >= days - inN ? " is-in" : "";
      svg.appendChild(A.s("rect", { class: "core-strip__up" + cls, x: x, width: 6, y: base - d.added * sc, height: Math.max(0.8, d.added * sc) }));
      svg.appendChild(A.s("rect", { class: "core-strip__down" + cls, x: x, width: 6, y: base, height: Math.max(0.8, d.removed * sc) }));
    });
    svg.appendChild(A.s("line", { class: "core-micro__zero", x1: 0, x2: W, y1: base, y2: base }));
    const title = C("rank.stripTitle", { name: r.id });
    return h("figure", { class: "core-strip" },
      h("figcaption", { class: "core-strip__cap" },
        h("span", { class: "core-strip__title" }, C("rank.stripHead")),
        h("span", { class: "core-micro__legend" },
          h("span", { class: "core-key core-key--up" }, C("repo.flowNew")),
          h("span", { class: "core-key core-key--down" }, C("repo.flowLost")),
          inN < days ? h("span", { class: "core-strip__inkey" }, C("rank.stripIn", { period: periodPhrase(p) })) : null,
          ui.badge(t("sample"), null, { icon: "info" }))),
      h("div", { class: "core-strip__plot" }, svg),
      h("div", { class: "core-strip__axis", "aria-hidden": "true" }, h("span", null, fmt.date(data[0].date, "day")), h("span", null, C("micro.today"))),
      srTable(title + " (" + t("sample") + ")", [t("chart.point"), C("repo.flowNew"), C("repo.flowLost"), C("repo.flowNet")],
        data.map(function (d) { return [fmt.date(d.date, "day"), signed(d.added), less(d.removed), signed(d.net)]; })));
  }
  // The period's net gain as the subtraction of two 06:00 daily snapshots (today's and the
  // one `days` earlier), its new stars and unstars from AV.starSplit, then the live figure.
  // Stars the live stream added after 06:00 are today's new stars: they are left out of the
  // snapshot window and shown on the live line, so the three lines always add up.
  function rankDetailBody(r, p) {
    const snap = SNAP[r.id] || { stars: r.stars, day: r.delta.day, week: r.delta.week, month: r.delta.month };
    const days = PERIOD_DAYS[p] || 1;
    const now = snap.stars, then = snap.stars - snap[p], net = snap[p];
    const since = r.delta[p] - snap[p];
    const s = splitSum(r, p);
    const added = s.added - since;
    const thenCap = p === "day" ? C("rank.eqThenDay", { time: snapTime() })
      : C("rank.eqThen", { time: snapTime(), date: fmt.date(new Date(SNAP_AT.getTime() - days * 86400000), "day") });
    function term(num, cap, numCls) {
      return h("span", { class: "core-eq__term" }, h("span", { class: "core-eq__num t-num" + (numCls ? " " + numCls : "") }, num), h("span", { class: "core-eq__cap" }, cap));
    }
    function op(sym, word) { return [h("span", { class: "core-eq__op", "aria-hidden": "true" }, sym), h("span", { class: "sr-only" }, " " + word + " ")]; }
    const link = h("a", { class: "core-rdetail__link", href: repoHref(r), "data-focus-key": "rank-open:" + r.id }, h("span", null, C("rank.openRepo", { name: r.id })), icon("arrow-right", 14));
    link.addEventListener("click", function (e) { if (!modifiedClick(e)) prepareMorph(link, r); });
    return h("div", { class: "core-rdetail__inner" },
      h("div", { class: "core-rdetail__calc", role: "group", "aria-label": C("rank.calcLabel", { name: r.id, period: periodPhrase(p) }) },
        h("p", { class: "core-eq" },
          term(fmt.number(now), C("rank.eqNow", { time: snapTime() })),
          op("−", C("rank.wordMinus")),
          term(fmt.number(then), thenCap),
          op("=", C("rank.wordEquals")),
          term(signed(net), C("rank.eqNet", { period: periodPhrase(p) }), chgCls(net))),
        h("p", { class: "core-eq-split" },
          h("span", { class: "t-num core-chg is-up" }, signed(added)), " ", C("rank.newStars"), " ",
          op("−", C("rank.wordMinus")),
          " ", h("span", { class: "t-num core-chg is-down" }, fmt.number(s.removed)), " ", C("rank.unstars"), " ",
          op("=", C("rank.wordEquals")),
          " ", gainEl(net), " ", C("rank.net")),
        h("p", { class: "core-eq-live" }, richText(since ? "rank.liveSince" : "rank.live", {
          time: liveTime(), snap: snapTime(), stars: h("span", { class: "t-num" }, fmt.number(r.stars)), gain: gainEl(since)
        }))),
      splitStrip(r, p),
      link);
  }

  function renderRankings(ctx) {
    const q0 = ctx.query;
    const langs = languages();
    const state = {
      period: PERIODS.indexOf(q0.period) >= 0 ? q0.period : "day",
      lang: langs.indexOf(q0.lang) >= 0 ? q0.lang : "",
      q: q0.q || "",
      sort: SORTS.indexOf(q0.sort) >= 0 ? q0.sort : "rank",
      dir: null,
      compare: q0.compare === "1" // phones: show selection boxes and 90-day lines
    };
    state.dir = q0.dir === "asc" || q0.dir === "desc" ? q0.dir : defaultDir(state.sort);
    const sel = new Set(selection());
    const open = session.rankOpen;
    const live = announcer();
    let phone = isPhone();
    let hovering = false, queued = 0;
    const bump = new Set();
    const bumpedUntil = {}; // repo id -> time its live highlight ends, kept across re-renders

    const methodBtn = h("button", { type: "button", class: "btn btn--link core-method-link", "data-focus-key": "rank-method", onClick: function (e) { methodPopover(e.currentTarget); } }, C("rank.methodMore"));
    const methodLine = h("p", { class: "core-method-line t-secondary" }, h("span", null, C("rank.methodLine")), " ", methodBtn);
    const intro = h("div", { class: "core-rank__intro" }, methodLine, freshLine(ctx));
    const header = pageHeader(t("rank.title"), null, null, intro);

    const periodSeg = ui.segmented({
      label: C("rank.period"), value: state.period,
      options: PERIODS.map(function (p) { return { value: p, label: t("period." + p) }; }),
      onChange: function (v) { state.period = v; update({ flip: true }); }
    });
    const langSel = ui.select({
      label: t("rank.filter.lang"), value: state.lang,
      options: [{ value: "", label: C("rank.allLangs") }].concat(langs.map(function (l) { return { value: l, label: l }; })),
      onChange: function (v) { state.lang = v; update(); }
    });
    const sortSel = ui.select({
      label: C("rank.sortBy"), value: SORT_PICK.indexOf(state.sort) >= 0 ? state.sort : "rank",
      options: SORT_PICK.map(function (k) { return { value: k, label: C("rank.sort." + k) }; }),
      onChange: function (v) { state.sort = v; state.dir = defaultDir(v); update({ flip: true }); }
    });
    const cmpMode = h("button", { type: "button", class: "btn btn--secondary core-rank__cmpmode", "aria-pressed": String(state.compare), "data-focus-key": "rank-compare-mode" },
      icon("chart", 16), h("span", null, C("rank.compareMode")));
    function setCompare(on) {
      state.compare = !!on;
      cmpMode.setAttribute("aria-pressed", String(state.compare));
      update();
      bar.paint();
      say(live, C(state.compare ? "rank.compareOn" : "rank.compareOff"));
    }
    cmpMode.addEventListener("click", function () { setCompare(!state.compare); });
    const search = h("input", { class: "input", type: "search", placeholder: C("rank.searchPh"), "aria-label": C("rank.searchLabel"), autocomplete: "off", spellcheck: "false" });
    search.value = state.q;
    search.addEventListener("input", function () { state.q = search.value; update(); });
    const count = h("span", { class: "t-sm t-muted core-count", "aria-live": "polite" });
    const queuedNote = h("span", { class: "badge badge--info", hidden: true });

    // Phones: the period switch stays inline; language, sort, compare mode and the filter box
    // live in a sheet behind one summary button, so the first rows are in view.
    const filterSum = h("span", { class: "core-rank__filtersum" });
    const filterCount = h("span", { class: "count", hidden: true });
    const filterBtn = h("button", { type: "button", class: "btn btn--secondary core-rank__filterbtn", "data-focus-key": "rank-filters", "aria-haspopup": "dialog" },
      icon("sliders", 16),
      h("span", { class: "core-rank__filtertext" },
        h("span", { class: "core-rank__filterlabel" }, C("rank.filters")),
        h("span", { class: "core-rank__filtersep" }, " · "),
        filterSum),
      filterCount);
    filterBtn.addEventListener("click", function () { openSheet(); });
    function paintFilterBtn() {
      const parts = [state.lang || C("rank.allLangs"), C("rank.sort." + (SORT_PICK.indexOf(state.sort) >= 0 ? state.sort : "rank"))];
      if (state.q) parts.push(C("rank.searchShort", { q: state.q }));
      if (state.compare) parts.push(C("rank.compareMode"));
      filterSum.textContent = parts.join(" · ");
      const active = (state.lang ? 1 : 0) + (state.q ? 1 : 0);
      filterCount.hidden = !active;
      filterCount.textContent = fmt.number(active);
    }
    // Desktop controls follow changes made in the sheet, so a wider window shows the same state.
    function syncToolbar() {
      const l = langSel.querySelector("select"); if (l) l.value = state.lang;
      const s = sortSel.querySelector("select"); if (s && SORT_PICK.indexOf(state.sort) >= 0) s.value = state.sort;
      if (search.value !== state.q) search.value = state.q;
      cmpMode.setAttribute("aria-pressed", String(state.compare));
    }
    function clearFilters() {
      state.lang = ""; state.q = "";
      syncToolbar();
      update();
    }
    function openSheet() {
      const langS = ui.select({
        label: t("rank.filter.lang"), value: state.lang,
        options: [{ value: "", label: C("rank.allLangs") }].concat(langs.map(function (l) { return { value: l, label: l }; })),
        onChange: function (v) { state.lang = v; syncToolbar(); update(); }
      });
      const sortS = ui.select({
        label: C("rank.sortBy"), value: SORT_PICK.indexOf(state.sort) >= 0 ? state.sort : "rank",
        options: SORT_PICK.map(function (k) { return { value: k, label: C("rank.sort." + k) }; }),
        onChange: function (v) { state.sort = v; state.dir = defaultDir(v); syncToolbar(); update({ flip: true }); }
      });
      const q = h("input", { class: "input", type: "search", placeholder: C("rank.searchPh"), autocomplete: "off", spellcheck: "false" });
      q.value = state.q;
      q.addEventListener("input", function () { state.q = q.value; syncToolbar(); update(); });
      const cmpS = ui.switch({ label: C("rank.compareLong"), help: C("rank.compareHelp"), checked: state.compare, onChange: function (v) { setCompare(v); } });
      const body = h("div", { class: "core-rank-sheet" },
        ui.field({ label: t("rank.filter.lang"), input: langS }),
        ui.field({ label: C("rank.sortBy"), input: sortS }),
        ui.field({ label: C("rank.searchLabel"), input: h("span", { class: "input-wrap" }, icon("search", 16), q) }),
        cmpS);
      const dlg = ui.dialog({
        title: C("rank.filters"), sheet: true, body: body, className: "core-rank-sheetdlg",
        actions: [
          { label: C("rank.clearFilters"), variant: "ghost", run: function () {
            clearFilters();
            const l = langS.querySelector("select"); if (l) l.value = "";
            q.value = "";
            return false;
          } },
          { label: t("action.done"), variant: "primary", value: true }
        ]
      });
      ctx.cleanup(function () { if (dlg.close && dlg.el && dlg.el.isConnected) dlg.close(null); });
    }

    const toolbar = h("div", { class: "core-toolbar core-rank__toolbar" },
      periodSeg,
      filterBtn,
      h("div", { class: "core-toolbar__field core-toolbar__lang" }, langSel),
      h("div", { class: "core-toolbar__field core-toolbar__sort" }, sortSel),
      h("div", { class: "core-toolbar__field core-toolbar__search" }, h("span", { class: "input-wrap" }, icon("search", 16), search)),
      cmpMode,
      h("div", { class: "core-toolbar__end" }, queuedNote, count));
    // What the numbers mean: open above the table on wide screens (the Tốc độ header also has
    // a tooltip); on phones it sits under the list, one tap away, so the rows come first.
    const legendDetails = h("details", { class: "core-rank-legend__details", open: phone ? null : true },
      h("summary", null, icon("help-circle", 14), h("span", null, C("rank.legendTitle"))),
      h("p", { class: "t-caption", id: "core-rank-legend" }, C("rank.legend", { n: fmt.number(REPOS.length) })));
    const legend = h("div", { class: "core-rank-legend" }, legendDetails,
      keyHint(ctx, [[["J", "K"], C("keys.move")], [["enter"], C("keys.split")], [["S"], C("keys.save")]]));
    // Phones: how the ranking is computed reads under the list with the legend (every row
    // already shows its own subtraction), so the first rows are in view.
    function placeMethod() { if (phone) legend.insertBefore(methodLine, legend.firstChild); else intro.insertBefore(methodLine, intro.firstChild); }

    const thead = h("thead");
    const tbody = h("tbody");
    const table = h("table", { class: "table core-rank-table" },
      h("caption", { class: "sr-only" }, C("rank.caption")), thead, tbody);
    const wrap = h("div", { class: "table-wrap core-rank-wrap" }, table);
    const list = h("ol", { class: "core-rank-list", "aria-label": C("rank.caption") });
    const rowsHost = h("div", { class: "core-rank-rows" });
    const emptyHost = h("div", { class: "core-rank-empty", hidden: true });
    const peek = createPeek(ctx);
    const bar = compareBar(ctx, function () { return phone && !state.compare ? [] : Array.from(sel); }, function () {
      sel.clear(); setSelection([]); keepFocus(paintBody); bar.paint(); say(live, C("cmp.cleared"));
    });

    rowsHost.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") hovering = true; });
    rowsHost.addEventListener("pointerleave", function () { hovering = false; peek.hide(); if (queued && !rowsHost.contains(document.activeElement)) flush(); });
    rowsHost.addEventListener("focusout", function () { setTimeout(function () { if (queued && !hovering && !rowsHost.contains(document.activeElement)) flush(); }, 0); });
    // j/k focus a whole row; Enter on a focused row opens or closes its subtraction.
    rowKeys(ctx, rowsHost, {
      rows: "[data-key]", link: null,
      enter: function (row) { toggleDetail(row.getAttribute("data-key"), true); },
      save: function (row) { const r = repoById(row.getAttribute("data-key")); if (r && toggleSave(r) != null) paintSaves(); }
    });
    // One listener repaints every row's save button after an undo from the toast.
    function paintSaves() { root.querySelectorAll(".core-save").forEach(function (b) { if (b.__paint) b.__paint(); }); }
    document.addEventListener("core-saved", paintSaves);
    ctx.cleanup(function () { document.removeEventListener("core-saved", paintSaves); });

    function toggleDetail(id, announce) {
      const r = repoById(id);
      if (!r) return;
      peek.hide();
      const isOpen = !open.has(id);
      if (isOpen) open.add(id); else open.delete(id);
      const det = document.getElementById(detailIdOf(r));
      if (det) {
        const holder = det.tagName === "TR" ? det.firstElementChild : det;
        holder.replaceChildren.apply(holder, isOpen ? [rankDetailBody(r, state.period)] : []);
        det.hidden = !isOpen;
        if (isOpen) animate(holder.firstElementChild, [{ opacity: 0, transform: "translateY(-4px)" }, { opacity: 1, transform: "none" }], { duration: msToken("--dur-2") });
      }
      const btn = rowsHost.querySelector('[data-focus-key="rank-split:' + id + '"]');
      if (btn) { btn.setAttribute("aria-expanded", String(isOpen)); btn.setAttribute("aria-label", splitLabel(r, state.period, isOpen)); }
      const row = rowsHost.querySelector('[data-key="' + id + '"]');
      if (row) row.classList.toggle("is-open", isOpen);
      if (announce) say(live, C(isOpen ? "rank.detailOpened" : "rank.detailClosed", { name: r.id }));
    }

    function matches(r) {
      if (!state.q) return true;
      const hay = norm([r.id, r.language, (r.topics || []).join(" "), r.description.vi, r.description.en].join(" "));
      return tokens(state.q).every(function (tk) { return hay.indexOf(tk) >= 0; });
    }
    function rows() {
      const rm = rankMap(state.period), pm = PREV_RANK[state.period];
      const out = REPOS.filter(function (r) { return (!state.lang || r.language === state.lang) && matches(r); })
        .map(function (r) { return { r: r, rank: rm[r.id], prev: pm[r.id] }; });
      const mul = state.dir === "asc" ? 1 : -1;
      const val = {
        rank: function (x) { return x.rank; },
        name: function (x) { return x.r.id.toLowerCase(); },
        stars: function (x) { return x.r.stars; },
        gained: function (x) { return x.r.delta[state.period]; },
        growth: function (x) { return growth(x.r, state.period); }
      }[state.sort];
      out.sort(function (a, b) { const va = val(a), vb = val(b); return (va < vb ? -1 : va > vb ? 1 : 0) * mul || a.rank - b.rank; });
      return out;
    }
    function th(key, label, cls, tip) {
      const dir = state.sort === key ? (state.dir === "asc" ? "ascending" : "descending") : "none";
      const btn = h("button", { type: "button", class: "th-sort", "data-focus-key": "rank-sort:" + key, "aria-describedby": tip ? "core-rank-legend" : null, onClick: function () {
        if (state.sort === key) state.dir = state.dir === "asc" ? "desc" : "asc";
        else { state.sort = key; state.dir = defaultDir(key); }
        keepFocus(function () { update({ flip: true }); });
      } }, label, tip ? icon("help-circle", 13) : null, icon(dir === "ascending" ? "arrow-up" : dir === "descending" ? "arrow-down" : "chevrons-up-down", 13));
      if (tip) btn.setAttribute("data-tooltip", tip);
      return h("th", { scope: "col", class: cls || null, "aria-sort": dir }, btn);
    }
    function paintHead() {
      thead.replaceChildren(h("tr", null,
        h("th", { scope: "col", class: "col-shrink core-col-select" }, h("span", { class: "sr-only" }, C("rank.selectCol"))),
        th("rank", t("rank.col.rank"), "col-shrink"),
        th("name", t("rank.col.repo")),
        th("stars", t("rank.col.stars"), "num"),
        th("gained", t("rank.col.gain"), "num"),
        th("growth", t("rank.col.growth"), "num", C("rank.growthTip")),
        h("th", { scope: "col", class: "core-col-trend" }, t("rank.col.trend")),
        h("th", { scope: "col", class: "col-shrink core-col-save" }, h("span", { class: "sr-only" }, C("rank.saveCol")))));
    }
    function toggleSel(id, cb) {
      if (cb.checked && sel.size >= MAX_COMPARE) {
        cb.checked = false;
        ui.toast(C("cmp.max", { max: MAX_COMPARE }), { tone: "warn" });
        return;
      }
      if (cb.checked) sel.add(id); else sel.delete(id);
      setSelection(Array.from(sel));
      const row = cb.closest("[data-key]");
      if (row) row.classList.toggle("is-selected", cb.checked);
      bar.paint();
    }
    function checkbox(r) {
      const cb = h("input", { type: "checkbox", class: "checkbox", "aria-label": C("rank.selectRow", { name: r.id }), "data-focus-key": "rank-sel:" + r.id });
      cb.checked = sel.has(r.id);
      cb.addEventListener("change", function () { toggleSel(r.id, cb); });
      return cb;
    }
    // The quick look opens from the repository name only (pointer resting on it, or keyboard
    // focus on it), on wide screens.
    function repoLink(r) {
      const link = h("a", { class: "core-rank__link", href: repoHref(r), "data-focus-key": "rank-link:" + r.id }, repoName(r));
      link.addEventListener("click", function (e) { if (!modifiedClick(e)) { peek.hide(); prepareMorph(link, r); } });
      link.addEventListener("focus", function () { if (!phone && link.matches(":focus-visible")) peek.show(r, link); });
      link.addEventListener("blur", function () { peek.hide(); });
      link.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse" && !phone) peek.show(r, link); });
      link.addEventListener("pointerleave", function () { if (document.activeElement !== link) peek.hide(); });
      return link;
    }
    function holdBump(el, id) {
      const left = (bumpedUntil[id] || 0) - Date.now();
      if (left > 0) { el.classList.add("is-bumped"); setTimeout(function () { el.classList.remove("is-bumped"); }, left); }
    }
    function tableRow(x) {
      const r = x.r, d = r.delta[state.period];
      const isOpen = open.has(r.id);
      const cb = checkbox(r);
      const link = repoLink(r);
      const tr = h("tr", { "data-key": r.id, tabindex: "-1", "data-focus-key": "rank-row:" + r.id, class: (cb.checked ? "is-selected" : "") + (isOpen ? " is-open" : "") || null },
        h("td", { class: "col-shrink core-col-select" }, cb),
        h("td", { class: "col-shrink core-col-rank" }, h("span", { class: "core-rankcell" }, h("span", { class: "t-num core-rankcell__n" }, fmt.number(x.rank)), rankChange(x.rank, x.prev, state.period))),
        h("td", { class: "core-col-repo" },
          link,
          h("span", { class: "core-rank__sub" }, langDot(r.language), h("span", { class: "core-rank__desc" }, A.loc(r.description)))),
        h("td", { class: "num" }, fmt.number(r.stars)),
        h("td", { class: "num core-col-gain" }, h("span", { class: "core-gainstack" }, gainEl(d, "core-gainstack__net"), splitButton(r, state.period, isOpen, toggleDetail))),
        h("td", { class: "num" }, h("span", { class: chgCls(growth(r, state.period)) }, pct(growth(r, state.period)))),
        h("td", { class: "core-col-trend" }, sparkFor(r, 90, { label: C("rank.trendLabel", { name: r.id }) })),
        h("td", { class: "col-shrink core-col-save" }, saveButton(ctx, r, { compact: true, shared: true })));
      holdBump(tr, r.id);
      const det = h("tr", { class: "core-rdetail", id: detailIdOf(r), "data-owner": r.id, hidden: !isOpen },
        h("td", { colspan: "8" }, isOpen ? rankDetailBody(r, state.period) : null));
      return [tr, det];
    }
    // Phone row: rank and move, the name, the net gain and save on the first line; the
    // language, growth and the subtraction (the disclosure) on the second. Compare mode adds
    // the selection box and the 90-day line.
    function listRow(x) {
      const r = x.r, d = r.delta[state.period];
      const isOpen = open.has(r.id);
      const cb = state.compare ? checkbox(r) : null;
      const link = repoLink(r);
      const g = growth(r, state.period);
      const li = h("li", { class: "core-rrow" + (cb && cb.checked ? " is-selected" : "") + (isOpen ? " is-open" : ""), "data-key": r.id, tabindex: "-1", "data-focus-key": "rank-row:" + r.id },
        cb ? h("span", { class: "core-rrow__sel" }, cb) : null,
        h("span", { class: "core-rrow__rank" }, h("span", { class: "t-num core-rankcell__n" }, fmt.number(x.rank)), rankChange(x.rank, x.prev, state.period)),
        h("span", { class: "core-rrow__main" }, link),
        h("span", { class: "core-rrow__nums" },
          h("span", { class: "t-num core-rrow__gain " + chgCls(d) }, h("span", { class: "sr-only" }, t("rank.col.gain") + " "), signed(d))),
        h("span", { class: "core-rrow__save" }, saveButton(ctx, r, { compact: true, shared: true })),
        h("span", { class: "core-rrow__sub" },
          h("span", { class: "core-rrow__meta" },
            h("span", { class: "core-rrow__lang" }, r.language), " · ",
            h("span", { class: "t-num " + chgCls(g) }, h("span", { class: "sr-only" }, t("rank.col.growth") + " "), pct(g))),
          splitButton(r, state.period, isOpen, toggleDetail)),
        state.compare ? h("span", { class: "core-rrow__trend" },
          h("span", { class: "core-rrow__trendlabel" }, t("rank.col.trend")),
          sparkFor(r, 90, { width: 160, height: 28, label: C("rank.trendLabel", { name: r.id }) })) : null,
        h("div", { class: "core-rrow__detail", id: detailIdOf(r), "data-owner": r.id, hidden: !isOpen }, isOpen ? rankDetailBody(r, state.period) : null));
      holdBump(li, r.id);
      return li;
    }
    function paintBody() {
      const data = rows();
      const none = !data.length;
      if (phone) {
        list.classList.toggle("is-compare", state.compare);
        list.replaceChildren.apply(list, data.map(listRow));
        if (rowsHost.firstChild !== list) rowsHost.replaceChildren(list);
      } else {
        paintHead();
        const trs = [];
        data.forEach(function (x) { trs.push.apply(trs, tableRow(x)); });
        tbody.replaceChildren.apply(tbody, trs);
        if (rowsHost.firstChild !== wrap) rowsHost.replaceChildren(wrap);
      }
      rowsHost.hidden = none;
      emptyHost.hidden = !none;
      if (none) {
        emptyHost.replaceChildren(h("div", { class: "card" }, ui.empty({
          icon: "filter", headingLevel: "h2", title: C("rank.noneTitle"), text: C("rank.noneText"),
          actions: [ui.button({ label: C("rank.clearFilters"), icon: "x", variant: "primary", onClick: function () {
            clearFilters();
            (phone ? filterBtn : search).focus();
          } })]
        })));
      }
      count.textContent = data.length === REPOS.length ? C("rank.countAll", { n: fmt.number(data.length) }) : C("rank.countSome", { n: fmt.number(data.length), total: fmt.number(REPOS.length) });
    }
    function update(o) {
      o = o || {};
      syncQuery("rankings", {
        period: state.period === "day" ? null : state.period, lang: state.lang || null, q: state.q || null,
        sort: state.sort === "rank" ? null : state.sort, dir: state.dir === defaultDir(state.sort) ? null : state.dir,
        compare: state.compare ? "1" : null
      });
      const sortNative = sortSel.querySelector("select");
      if (sortNative && SORT_PICK.indexOf(state.sort) >= 0) sortNative.value = state.sort;
      paintFilterBtn();
      const before = o.flip ? captureRects(rowsHost, "[data-key]") : null;
      bump.forEach(function (id) { bumpedUntil[id] = Date.now() + HOLD_MS; });
      bump.clear();
      keepFocus(paintBody);
      playFlip(rowsHost, "[data-key]", before);
    }
    function flush() {
      queued = 0;
      queuedNote.hidden = true;
      update({ flip: true });
    }

    const root = h("div", { class: "page page--wide core-rank" + (phone ? " is-phone" : "") }, header, toolbar, legend, live);
    paintFilterBtn();
    if (ctx.query.state === "error") {
      root.appendChild(errorState(ctx, "rankings", stripState(ctx.query), "error.rankings"));
      return root;
    }
    const host = h("div", { class: "core-rank-host" });
    root.appendChild(host);
    root.appendChild(bar.el);
    function placeLegend() { if (phone) host.after(legend); else toolbar.after(legend); placeMethod(); }
    placeLegend();
    if (ctx.query.state === "empty") { state.q = "zzzz-no-match"; search.value = state.q; }
    firstLoad(ctx, host, "table:8", function () {
      host.replaceChildren(rowsHost, emptyHost);
      update();
      bar.paint();
    });
    onPhoneChange(ctx, function (m) {
      phone = m;
      legendDetails.open = !m;
      root.classList.toggle("is-phone", m);
      placeLegend();
      peek.hide();
      if (host.contains(rowsHost)) { update(); bar.paint(); }
    });

    ctx.liveOn("rank-change", function (ev) {
      if (!rowsHost.isConnected) return;
      bump.add(ev.repoId);
      if (hovering || rowsHost.contains(document.activeElement)) {
        queued++;
        queuedNote.hidden = false;
        queuedNote.textContent = C("rank.queued", { n: queued });
        return;
      }
      flush();
    });
    return root;
  }

  /* ====================================================================
   * REPOSITORY DETAIL
   * ==================================================================== */
  function relatedNews(r) {
    const name = norm(r.name);
    return allNews().map(function (n) {
      const direct = n.repo === r.id || norm(n.title).indexOf(name) >= 0;
      const topical = (r.topics || []).indexOf(n.topic) >= 0;
      return { n: n, score: direct ? 2 : topical ? 1 : 0 };
    }).filter(function (x) { return x.score; }).sort(function (a, b) { return b.score - a.score; }).slice(0, 4).map(function (x) { return x.n; });
  }
  function relatedRepos(r) {
    return REPOS.filter(function (x) { return x.id !== r.id; }).map(function (x) {
      const shared = (x.topics || []).filter(function (tp) { return (r.topics || []).indexOf(tp) >= 0; }).length;
      return { x: x, score: shared * 2 + (x.language === r.language ? 1 : 0) };
    }).filter(function (o) { return o.score > 0; }).sort(function (a, b) { return b.score - a.score || b.x.delta.week - a.x.delta.week; }).slice(0, 4).map(function (o) { return o.x; });
  }
  function newsList(items, o) {
    o = o || {};
    return h("ol", { class: "core-newslist" + (o.compact ? " is-compact" : "") }, items.map(function (n) {
      return h("li", null, h("a", { class: "core-newslist__row", href: A.href("feed", { item: n.id }) },
        h("span", { class: "core-newslist__meta" }, sourceBadge(n), langBadge(n.lang), h("span", { class: "t-muted t-sm" }, newsTime(n))),
        h("span", { class: "core-newslist__title", lang: n.lang }, n.title)));
    }));
  }

  /* Small SVG charts for the repository page: a fixed viewBox stretched to the card width
   * (strokes stay crisp with non-scaling-stroke), HTML axis labels, a day readout driven by
   * pointer, touch and arrow keys, and a screen-reader table. */
  function microChart(o) {
    const readout = h("p", { class: "core-micro__readout t-sm", "aria-live": "polite" });
    const yAxis = h("div", { class: "core-micro__y", "aria-hidden": "true" }, o.yLabels.map(function (y) {
      return h("span", { style: { top: y.at.toFixed(2) + "%" } }, y.text);
    }));
    const plot = h("div", { class: "core-micro__plot", tabindex: "0", role: "group", "data-focus-key": o.key, "aria-label": o.title + ". " + C("micro.hint") }, yAxis, o.svg);
    let active = o.n - 1;
    function pick(i, speak) {
      active = Math.max(0, Math.min(o.n - 1, i));
      o.mark(active);
      const text = o.readout(active);
      if (Array.isArray(text)) readout.replaceChildren.apply(readout, text); else readout.textContent = text;
      readout.setAttribute("aria-live", speak ? "polite" : "off");
    }
    plot.addEventListener("keydown", function (e) {
      let i = active;
      if (e.key === "ArrowRight") i++;
      else if (e.key === "ArrowLeft") i--;
      else if (e.key === "Home") i = 0;
      else if (e.key === "End") i = o.n - 1;
      else return;
      e.preventDefault();
      pick(i, true);
    });
    function fromX(e) { const rr = o.svg.getBoundingClientRect(); return Math.floor((e.clientX - rr.left) / Math.max(1, rr.width) * o.n); }
    plot.addEventListener("pointermove", function (e) { pick(fromX(e), false); });
    plot.addEventListener("pointerdown", function (e) { pick(fromX(e), false); });
    pick(active, false);
    return h("figure", { class: "core-micro" + (o.cls ? " " + o.cls : "") },
      o.legend || null,
      plot,
      h("div", { class: "core-micro__x", "aria-hidden": "true" }, h("span", null, o.xLabels[0]), h("span", null, o.xLabels[1])),
      readout,
      o.table);
  }
  function srTable(caption, head, rowsData) {
    return h("div", { class: "sr-only" }, h("table", null,
      h("caption", null, caption),
      h("thead", null, h("tr", null, head.map(function (x) { return h("th", { scope: "col" }, x); }))),
      h("tbody", null, rowsData.map(function (r) { return h("tr", null, r.map(function (c, i) { return i ? h("td", null, c) : h("th", { scope: "row" }, c); })); }))));
  }
  // SAMPLE: the new-stars / unstars split shared with the landing (AV.starSplit); the
  // 30 nets add up exactly to the stated 30-day gain.
  function starFlow(r, days) {
    return AV.starSplit(r.id, days).map(function (d, k) {
      return { net: d.net, gained: d.added, lost: d.removed, label: dayLabel(days - 1 - k) };
    });
  }
  function flowChart(r) {
    const days = 30;
    const data = starFlow(r, days);
    const up = Math.max.apply(null, data.map(function (d) { return d.gained; }).concat([1]));
    const down = Math.max.apply(null, data.map(function (d) { return d.lost; }).concat([1]));
    // One scale above and below zero: unstars are drawn as small as they really are.
    const W = days * 10, H = 100, sc = H / (up + down), base = up * sc;
    const svg = A.s("svg", { class: "core-micro__svg", viewBox: "0 0 " + W + " " + H, preserveAspectRatio: "none", "aria-hidden": "true", focusable: "false" });
    const band = A.s("rect", { class: "core-micro__band", x: 0, y: 0, width: 10, height: H });
    svg.appendChild(band);
    data.forEach(function (d, k) {
      const x = k * 10 + 2;
      svg.appendChild(A.s("rect", { class: "core-flow__up", x: x, width: 6, y: base - d.gained * sc, height: Math.max(0.8, d.gained * sc) }));
      svg.appendChild(A.s("rect", { class: "core-flow__down", x: x, width: 6, y: base, height: Math.max(0.8, d.lost * sc) }));
      const yn = base - d.net * sc;
      svg.appendChild(A.s("line", { class: "core-flow__net", x1: x - 1.5, x2: x + 7.5, y1: yn, y2: yn }));
    });
    svg.appendChild(A.s("line", { class: "core-micro__zero", x1: 0, x2: W, y1: base, y2: base }));
    const basePct = base / H * 100;
    const yLabels = [{ at: 0, text: signed(up) }, { at: basePct, text: "0" }];
    if (100 - basePct >= 14) yLabels.push({ at: 100, text: less(down) });
    const totals = data.reduce(function (a, d) { a.g += d.gained; a.l += d.lost; a.n += d.net; return a; }, { g: 0, l: 0, n: 0 });
    const title = C("repo.flowTitle", { name: r.id });
    return {
      totals: totals,
      el: microChart({
        key: "repo-flow", n: days, title: title, svg: svg, yLabels: yLabels, cls: "core-flow",
        xLabels: [data[0].label, C("micro.today")],
        legend: h("div", { class: "core-micro__legend" },
          h("span", { class: "core-key core-key--up" }, C("repo.flowNew")),
          h("span", { class: "core-key core-key--down" }, C("repo.flowLost")),
          h("span", { class: "core-key core-key--net" }, C("repo.flowNet")),
          ui.badge(t("sample"), null, { icon: "info" })),
        mark: function (i) { band.setAttribute("x", i * 10); },
        readout: function (i) { const d = data[i]; return richText("repo.flowDay", { day: d.label, gained: gainEl(d.gained), lost: h("span", { class: "t-num " + chgCls(-d.lost) }, less(d.lost)), net: gainEl(d.net) }); },
        table: srTable(title + " (" + t("sample") + ")", [t("chart.point"), C("repo.flowNew"), C("repo.flowLost"), C("repo.flowNet")],
          data.map(function (d) { return [d.label, signed(d.gained), less(d.lost), signed(d.net)]; }))
      })
    };
  }
  // Weekly rank as a step line: flat while the rank holds, a riser on the day it changes,
  // lime when it climbs and rose when it falls.
  function rankSteps(r, ranks) {
    const n = ranks.length;
    const best = Math.min.apply(null, ranks), worst = Math.max.apply(null, ranks);
    const lo = best, hi = Math.max(best + 1, worst);
    const W = n * 10, H = 100, pad = 8;
    const Y = function (v) { return pad + (v - lo) / (hi - lo) * (H - pad * 2); };
    const svg = A.s("svg", { class: "core-micro__svg", viewBox: "0 0 " + W + " " + H, preserveAspectRatio: "none", "aria-hidden": "true", focusable: "false" });
    const band = A.s("rect", { class: "core-micro__band", x: 0, y: 0, width: 10, height: H });
    svg.appendChild(band);
    for (let v = lo; v <= hi; v++) svg.appendChild(A.s("line", { class: "core-micro__grid", x1: 0, x2: W, y1: Y(v), y2: Y(v) }));
    for (let i = 0; i < n; i++) {
      svg.appendChild(A.s("line", { class: "core-step__flat", x1: i * 10, x2: (i + 1) * 10, y1: Y(ranks[i]), y2: Y(ranks[i]) }));
      if (i > 0 && ranks[i] !== ranks[i - 1]) {
        svg.appendChild(A.s("line", { class: "core-step__rise " + chgCls(ranks[i - 1] - ranks[i]), x1: i * 10, x2: i * 10, y1: Y(ranks[i - 1]), y2: Y(ranks[i]) }));
      }
    }
    const yLabels = [{ at: Y(lo), text: "#" + lo }];
    if (hi !== lo) yLabels.push({ at: Y(hi), text: "#" + hi });
    const labels = ranks.map(function (_, i) { return dayLabel(n - 1 - i); });
    const title = C("repo.rankTitle", { name: r.id });
    return microChart({
      key: "repo-rank", n: n, title: title, svg: svg, cls: "core-steps",
      yLabels: yLabels.map(function (y) { return { at: y.at, text: y.text }; }),
      xLabels: [labels[0], C("micro.today")],
      legend: h("div", { class: "core-micro__legend" },
        h("span", { class: "core-key core-key--up" }, C("repo.rankUp")),
        h("span", { class: "core-key core-key--down" }, C("repo.rankDown"))),
      mark: function (i) { band.setAttribute("x", i * 10); },
      readout: function (i) {
        const d = i > 0 ? ranks[i - 1] - ranks[i] : 0;
        return C("repo.rankDay", { day: labels[i], n: ranks[i], total: fmt.number(REPOS.length) }) + (d > 0 ? " · " + C("live.srUp", { n: d }) : d < 0 ? " · " + C("live.srDown", { n: -d }) : "");
      },
      table: srTable(title, [t("chart.point"), C("repo.weeklyRank")], ranks.map(function (v, i) { return [labels[i], "#" + v]; }))
    });
  }

  function renderRepo(ctx) {
    const r = A.repoBySlug(ctx.params);
    const crumbs = function (label) { return ui.breadcrumbs([{ label: t("nav.rankings"), route: "rankings" }, { label: label }]); };
    if (!r) {
      // A typo still matches the repo- prefix, so this card (not the 404 screen) offers the
      // closest tracked repositories, with the 404 screen's similarity threshold. The nearest
      // repository comes first, right under the message; search and rankings follow.
      const near = (window.AVWayIn && typeof window.AVWayIn.nearRepos === "function") ? (window.AVWayIn.nearRepos(ctx.params) || []) : [];
      const typed = ctx.params.replace("--", "/");
      const empty = ui.empty({ icon: "git-branch", headingLevel: "h1", title: C("repo.notFound"), text: C("repo.notFoundText", { slug: typed }) });
      if (near.length) {
        empty.appendChild(h("nav", { class: "core-near", "aria-labelledby": "core-near-h" },
          h("h2", { class: "core-near__h t-label", id: "core-near-h" }, C("repo.didYouMean")),
          h("ul", { class: "core-near__list" }, near.map(function (x) {
            const nr = repoById(x.id);
            return h("li", null, h("a", { class: "core-near__link", href: A.href("repo-" + (x.slug || A.repoSlug(x.id))) },
              nr ? repoName(nr) : h("span", { class: "t-repo" }, x.id), icon("arrow-right", 14)));
          }))));
      }
      empty.appendChild(h("div", { class: "empty__actions" },
        ui.button({ label: C("repo.searchFor"), icon: "search", variant: near.length ? "secondary" : "primary", href: A.href("search", { q: ctx.params.split("--").pop() }) }),
        ui.button({ label: t("nav.rankings"), icon: "trending-up", variant: "ghost", href: A.href("rankings") })));
      return h("div", { class: "page core-repo" }, crumbs(typed), h("div", { class: "card core-state" }, empty));
    }
    deferTitle(ctx, r.id);
    const title = h("h1", { class: "core-repo__title" }, repoName(r));
    if (session.morphSlug === ctx.params) { A.morph(title, "core-repo-title"); session.morphSlug = null; }

    const cmpBtn = ui.button({ label: C("repo.compare"), icon: "chart", onClick: function () {
      const ids = selection().filter(function (id) { return id !== r.id; });
      const next = [r.id].concat(ids).slice(0, MAX_COMPARE);
      A.navigate("compare", compareQuery(next));
    } });
    const ghBtn = ui.iconButton({ icon: "external-link", label: C("repo.openGithub"), variant: "secondary", onClick: function () {
      ui.toast(C("repo.githubBlocked", { url: "github.com/" + r.id }), { tone: "info" });
    } });
    const rankHost = h("span", { class: "core-repo__rank" });
    function paintRank() {
      const rm = rankMap("week");
      rankHost.replaceChildren(
        h("span", { class: "badge badge--outline" }, C("repo.rankBadge", { n: rm[r.id], total: fmt.number(REPOS.length) })),
        rankChange(rm[r.id], PREV_RANK.week[r.id], "week"));
    }
    paintRank();
    const head = h("header", { class: "core-repo__head" },
      h("div", { class: "core-repo__titles" },
        title,
        h("p", { class: "t-lead core-repo__desc" }, A.loc(r.description)),
        h("div", { class: "cluster core-repo__meta" },
          langDot(r.language),
          rankHost,
          (r.topics || []).map(function (tp) { return h("a", { class: "chip chip--sm", href: A.href("search", { q: tp }) }, "#" + tp); })),
        freshLine(ctx)),
      h("div", { class: "core-repo__actions" }, saveButton(ctx, r), cmpBtn, ghBtn));

    // Live figures: rebuilt whenever a rank update arrives so every number on the page agrees.
    const statsHost = h("div", { class: "core-repo__stats" });
    function gainStat(label, v, p) {
      const el = ui.stat({ label: label, value: signed(v), size: "sm", meta: C("repo.growthMeta", { p: pct(growth(r, p)) }) });
      el.querySelector(".stat__value").classList.add.apply(el.querySelector(".stat__value").classList, chgCls(v).split(" "));
      return el;
    }
    function paintStats() {
      const rm = rankMap("week");
      statsHost.replaceChildren(
        ui.stat({ label: t("rank.col.stars"), value: r.stars, size: "sm", meta: C("repo.liveMeta", { time: liveTime() }) }),
        gainStat(t("repo.gainDay"), r.delta.day, "day"),
        gainStat(t("repo.gainWeek"), r.delta.week, "week"),
        gainStat(t("repo.gainMonth"), r.delta.month, "month"),
        ui.stat({ label: t("repo.rank"), value: "#" + rm[r.id], size: "sm", meta: C("repo.rankOf", { n: fmt.number(REPOS.length) }) }));
    }

    // Star history: range and measure toggles, crosshair from the chart kit.
    const hist = { range: ctx.query.range === "30" ? 30 : 90, mode: ctx.query.mode === "gained" ? "gained" : "total" };
    const histHost = h("div", { class: "core-chart" });
    let firstDraw = true;
    function paintHistory() {
      const s = totals(r);
      const vals = s.slice(s.length - hist.range);
      const base = vals[0];
      const series = hist.mode === "total" ? vals : vals.map(function (v) { return v - base; });
      const labels = vals.map(function (_, i) { return dayLabel(hist.range - 1 - i); });
      const chart = charts.area([{ name: hist.mode === "total" ? C("repo.totalStars") : C("repo.gainedSince"), values: series, color: hist.mode === "total" ? "var(--fg-2)" : 2 }], {
        xLabels: labels, height: 260, zeroBased: hist.mode === "gained", fill: true, legend: false,
        title: C("repo.historyTitle", { name: r.id, days: hist.range }),
        formatValue: function (v) { return hist.mode === "total" ? fmt.number(v) : signed(v); }
      });
      const plotEl = chart.querySelector(".chart__plot");
      if (plotEl) plotEl.setAttribute("data-focus-key", "repo-history");
      histHost.replaceChildren(chart);
      if (firstDraw) {
        firstDraw = false;
        animate(chart.querySelector(".chart__plot"), [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], { duration: msToken("--dur-4") * 1.5, easing: A.token("--ease-out") });
      }
      syncQuery("repo-" + ctx.params, { range: hist.range === 90 ? null : String(hist.range), mode: hist.mode === "total" ? null : hist.mode });
    }
    const histTools = h("div", { class: "cluster" },
      ui.segmented({ label: C("repo.range"), size: "sm", value: String(hist.range), options: [{ value: "30", label: t("repo.range.30") }, { value: "90", label: t("repo.range.90") }], onChange: function (v) { hist.range = +v; paintHistory(); } }),
      ui.segmented({ label: C("repo.measure"), size: "sm", value: hist.mode, options: [{ value: "total", label: C("repo.total") }, { value: "gained", label: C("repo.gained") }], onChange: function (v) { hist.mode = v; paintHistory(); } }));

    const flowHost = h("div", { class: "core-chart" });
    const flowNote = h("span", { class: "t-sm t-muted" });
    function paintFlow() {
      const f = flowChart(r);
      flowNote.replaceChildren.apply(flowNote, richText("repo.flowSum", { gained: signed(f.totals.g), lost: less(f.totals.l), net: gainEl(f.totals.n) }));
      flowHost.replaceChildren(f.el);
    }
    const rankChartHost = h("div", { class: "core-chart" });
    const bestNote = h("span", { class: "t-sm t-muted" });
    let lastRanks = "";
    function paintRankChart() {
      const ranks = rankHistory(r, 30);
      ranks[ranks.length - 1] = rankMap("week")[r.id]; // today is the live weekly rank, as in the badge
      const key = ranks.join(",");
      if (key === lastRanks) return;
      lastRanks = key;
      bestNote.textContent = C("repo.bestRank", { n: Math.min.apply(null, ranks) });
      rankChartHost.replaceChildren(rankSteps(r, ranks));
    }

    const news = relatedNews(r);
    const related = relatedRepos(r);

    function section(id, titleText, tools, body, cls) {
      return h("section", { class: "card core-section" + (cls ? " " + cls : ""), "aria-labelledby": "core-s-" + id },
        h("div", { class: "card__header" }, h("h2", { class: "card__title", id: "core-s-" + id }, titleText), tools || null),
        h("div", { class: "card__body" }, body));
    }

    const content = h("div", { class: "core-repo__grid" },
      section("history", t("repo.history"), histTools, histHost, "core-repo__wide"),
      section("daily", C("repo.daily"), flowNote, flowHost),
      section("rank", C("repo.rankHistory"), bestNote, rankChartHost),
      section("news", C("repo.news"), null, news.length ? newsList(news, { compact: true }) : ui.empty({
        icon: "newspaper", title: C("repo.noNews"), text: C("repo.noNewsText"),
        actions: [ui.button({ label: t("nav.feed"), size: "sm", href: A.href("feed") })]
      })),
      section("related", C("repo.related"), h("span", { class: "t-sm t-muted" }, C("repo.relatedUnit")), related.length ? h("ol", { class: "core-related" }, related.map(function (x) {
        return h("li", null, h("a", { class: "core-related__row", href: repoHref(x) },
          h("span", { class: "core-related__main" }, repoName(x), h("span", { class: "t-sm t-muted t-truncate" }, A.loc(x.description))),
          sparkFor(x, 30, { width: 72, height: 24 }),
          h("span", { class: "t-num core-related__gain " + chgCls(x.delta.week) }, signed(x.delta.week))));
      })) : ui.empty({ icon: "git-branch", title: C("repo.noRelated") })));

    const root = h("div", { class: "page core-repo" }, crumbs(r.id), head);
    if (ctx.query.state === "error") {
      root.appendChild(errorState(ctx, "repo-" + ctx.params, stripState(ctx.query), "error.repo"));
      return root;
    }
    const host = h("div", { class: "core-repo__body" });
    root.appendChild(host);
    let painted = false;
    firstLoad(ctx, host, "chart", function () {
      paintStats();
      host.replaceChildren(statsHost, content);
      paintHistory();
      paintFlow();
      paintRankChart();
      painted = true;
    });
    ctx.liveOn("rank-change", function (ev) {
      if (!painted) return;
      keepFocus(function () {
        paintRank();
        paintStats();
        paintRankChart();
        if (ev.repoId === r.id) { paintFlow(); paintHistory(); }
      });
    });
    return root;
  }

  /* ====================================================================
   * COMPARE
   * ==================================================================== */
  function renderCompare(ctx) {
    const q = ctx.query;
    const unknown = [];
    let ids = [];
    listParam(q.ids).forEach(function (slugText) {
      const r = A.repoBySlug(slugText);
      if (!r) unknown.push(slugText);
      else if (ids.indexOf(r.id) < 0 && ids.length < MAX_COMPARE) ids.push(r.id);
    });
    const st = { range: q.range === "30" ? 30 : 90, mode: q.mode === "absolute" ? "absolute" : "normalised" };
    // Normalise the address: readable commas, only the repositories shown.
    if (q.ids && !q.state) syncQuery("compare", { ids: ids.map(function (id) { return A.repoSlug(id); }).join(",") || null, range: q.range === "30" ? "30" : null, mode: st.mode === "absolute" ? "absolute" : null });
    const root = h("div", { class: "page page--wide core-compare" });
    const live = announcer();
    const body = h("div", { class: "core-compare__body" });

    // Series identity: cyan, amber, violet, then a neutral dashed line (charts.order).
    function colorOf(i) { return charts.order[i % charts.order.length]; }
    function dashOf(i) { return colorOf(i) === 0; }
    function focusLost() { const a = document.activeElement; return !a || a === document.body || !a.isConnected; }
    // Every change repaints the body with focus kept on the equivalent control (range and
    // scale options, chips and column buttons carry focus keys). When that control is gone,
    // `next` names where focus goes; otherwise Add, or its note when Add is full, never <body>.
    function commit(next) {
      syncQuery("compare", { ids: ids.map(function (id) { return A.repoSlug(id); }).join(",") || null, range: st.range === 90 ? null : "30", mode: st.mode === "normalised" ? null : st.mode });
      setSelection(ids);
      const hadFocus = body.contains(document.activeElement) || root.contains(document.activeElement);
      keepFocus(paint);
      if (!hadFocus || !focusLost()) return;
      const target = (next && next()) || (addBtn.disabled ? maxNote : addBtn);
      if (target && target.isConnected) target.focus({ preventScroll: true });
    }
    function add(id) { if (ids.indexOf(id) < 0 && ids.length < MAX_COMPARE) { ids.push(id); commit(); say(live, C("cmpPage.added", { name: id })); } }
    // A removed chip or column hands focus to the one now in its place (else the one before).
    function remove(id, kind) {
      const at = ids.indexOf(id);
      ids = ids.filter(function (x) { return x !== id; });
      commit(function () {
        const list = body.querySelectorAll(kind === "column" ? '.core-cmp-table [data-focus-key^="cmp-remove:"]' : ".core-cmp-chips .chip__remove");
        return list.length ? list[Math.min(at, list.length - 1)] : null;
      });
      say(live, C("cmpPage.removed", { name: id }));
    }

    // At four the button is disabled and the note beside it says why (the chart has four
    // distinguishable series styles) and how to make room. The note takes focus when the
    // fourth repository is added from the focused button, so the reason is read out.
    const maxNote = h("p", { class: "t-sm t-muted core-cmp-maxnote", id: "core-cmp-maxnote", tabindex: "-1", hidden: true }, C("cmpPage.maxNote", { max: MAX_COMPARE }));
    const addBtn = ui.button({ label: C("cmpPage.add"), icon: "plus", iconEnd: "chevron-down", variant: "secondary", attrs: { "aria-describedby": "core-cmp-maxnote", "data-focus-key": "cmp-add" }, onClick: function (e) { openAdd(e.currentTarget); } });
    const addGroup = h("div", { class: "core-cmp-add" }, addBtn, maxNote);
    function openAdd(anchor) {
      if (ids.length >= MAX_COMPARE) { ui.toast(C("cmp.max", { max: MAX_COMPARE }), { tone: "warn" }); return; }
      const items = byGain("week").filter(function (r) { return ids.indexOf(r.id) < 0; }).map(function (r) {
        return { label: r.id, end: gainEl(r.delta.week), run: function () { add(r.id); } };
      });
      const m = ui.menu(anchor, [{ heading: C("cmpPage.addHint") }].concat(items), { label: C("cmpPage.add") });
      if (m && m.el) m.el.classList.add("core-addmenu");
    }
    root.appendChild(pageHeader(C("route.compare"), C("cmpPage.lead")));
    if (unknown.length) {
      root.appendChild(ui.banner({ tone: "warn", dismissible: true, title: C("cmpPage.unknown", { n: unknown.length }), text: unknown.join(", ") }));
    }
    root.appendChild(body);
    root.appendChild(live);

    function paint() {
      const full = ids.length >= MAX_COMPARE;
      const onAdd = document.activeElement === addBtn;
      maxNote.hidden = !full;
      addBtn.disabled = full;
      body.replaceChildren();
      if (ctx.query.state === "error") { body.appendChild(errorState(ctx, "compare", stripState(ctx.query), "error.compare")); return; }
      const repos = ids.map(repoById);
      const empty = !repos.length || ctx.query.state === "empty";
      // The chosen repositories and the Add control share one row; Add and its reason stay together.
      const picks = h("div", { class: "core-cmp-picks" });
      if (!empty) {
        picks.appendChild(h("ul", { class: "core-cmp-chips", "aria-label": C("cmpPage.chosen") }, repos.map(function (r, i) {
          return h("li", { class: dashOf(i) ? "is-dash" : null, "data-focus-key": "cmp-chip:" + r.id }, ui.chip({ label: r.id, color: colorOf(i), onRemove: function () { remove(r.id, "chip"); } }));
        })));
      }
      picks.appendChild(addGroup);
      body.appendChild(picks);
      // Adding the fourth from the focused Add button disables it: focus moves to the note
      // beside it, which says why, instead of falling to <body>.
      if (full && onAdd) maxNote.focus({ preventScroll: true });
      if (empty) {
        const saved = A.session.isMember() ? savedIds().slice(0, MAX_COMPARE) : [];
        body.appendChild(h("div", { class: "card core-state" }, ui.empty({
          icon: "chart", headingLevel: "h2", title: C("cmpPage.emptyTitle"), text: C("cmpPage.emptyText"),
          actions: [
            ui.button({ label: C("cmpPage.topThree"), icon: "trending-up", variant: "primary", onClick: function () { ids = byGain("week").slice(0, 3).map(function (r) { return r.id; }); commit(); } }),
            saved.length >= 2 ? ui.button({ label: C("cmpPage.useSaved"), icon: "bookmark", onClick: function () { ids = saved; commit(); } }) : null,
            ui.button({ label: t("nav.rankings"), variant: "ghost", href: A.href("rankings") })
          ]
        })));
        return;
      }
      if (repos.length < 2) body.appendChild(ui.banner({ tone: "info", text: C("cmpPage.addOne") }));

      const chartHost = h("div", { class: "core-chart" });
      function paintChart() {
        const series = repos.map(function (r, i) {
          const s = totals(r);
          const vals = s.slice(s.length - st.range);
          const v0 = vals[0] || 1;
          return { name: r.id, color: colorOf(i), dash: dashOf(i), values: vals.map(function (v) { return st.mode === "normalised" ? Math.round((v - v0) / v0 * 10000) / 100 : v - v0; }) };
        });
        chartHost.replaceChildren(charts.area(series, {
          xLabels: series[0].values.map(function (_, i) { return dayLabel(st.range - 1 - i); }),
          // Lines only: four filled areas stacked on each other muddy the chart.
          height: 300, zeroBased: true, legend: true, fill: false,
          title: C(st.mode === "normalised" ? "cmpPage.chartNorm" : "cmpPage.chartAbs", { days: st.range }),
          formatY: st.mode === "normalised" ? share : function (v) { return minus(fmt.number(v)); },
          formatValue: st.mode === "normalised" ? pct : function (v) { return signed(v); }
        }));
      }
      const tools = h("div", { class: "cluster" },
        ui.segmented({ label: C("repo.range"), size: "sm", value: String(st.range), options: [{ value: "30", label: t("repo.range.30") }, { value: "90", label: t("repo.range.90") }], onChange: function (v) { st.range = +v; commit(); } }),
        ui.segmented({ label: C("cmpPage.scale"), size: "sm", value: st.mode, options: [{ value: "normalised", label: C("cmpPage.normalised") }, { value: "absolute", label: C("cmpPage.absolute") }], onChange: function (v) { st.mode = v; commit(); } }));
      body.appendChild(h("section", { class: "card core-section", "aria-labelledby": "core-cmp-chart" },
        h("div", { class: "card__header" }, h("h2", { class: "card__title", id: "core-cmp-chart" }, C("cmpPage.growth")), tools),
        h("div", { class: "card__body" }, h("p", { class: "t-sm t-muted core-cmp-note" }, C(st.mode === "normalised" ? "cmpPage.normNote" : "cmpPage.absNote")), chartHost)));
      paintChart();

      // Side by side, leader per metric marked with text, not colour alone. Gains are
      // changes (signed, change colour). Wide screens get a table; phones get one block per
      // metric listing every repository, so all of them are read together.
      const rmW = rankMap("week");
      const metrics = [
        { key: "stars", label: t("rank.col.stars"), v: function (r) { return r.stars; }, f: function (v) { return fmt.number(v); }, best: "max" },
        { key: "day", label: t("repo.gainDay"), v: function (r) { return r.delta.day; }, f: gainEl, best: "max" },
        { key: "week", label: t("repo.gainWeek"), v: function (r) { return r.delta.week; }, f: gainEl, best: "max" },
        { key: "month", label: t("repo.gainMonth"), v: function (r) { return r.delta.month; }, f: gainEl, best: "max" },
        { key: "growth", label: C("cmpPage.growthWeek"), v: function (r) { return growth(r, "week"); }, f: function (v) { return h("span", { class: chgCls(v) }, pct(v)); }, best: "max" },
        { key: "rank", label: C("cmpPage.rankSample", { n: fmt.number(REPOS.length) }), v: function (r) { return rmW[r.id]; }, f: function (v) { return "#" + v; }, best: "min" },
        { key: "lang", label: t("rank.col.lang"), v: function (r) { return r.language; }, f: function (v) { return v; } },
        { key: "topics", label: t("repo.topics"), v: function (r) { return (r.topics || []).map(function (x) { return "#" + x; }).join(" "); }, f: function (v) { return v; } }
      ];
      function bestOf(m, vals) {
        if (!m.best || repos.length < 2) return null;
        return m.best === "max" ? Math.max.apply(null, vals) : Math.min.apply(null, vals);
      }
      function leadMark() { return h("span", { class: "core-lead" }, icon("check", 12), h("span", null, C("cmpPage.leader"))); }
      function who(r, i) {
        return h("span", { class: "core-cmp-th c-" + colorOf(i) + (dashOf(i) ? " is-dash" : "") },
          h("span", { class: "swatch swatch--line", "aria-hidden": "true" }),
          h("a", { href: repoHref(r), class: "t-repo" }, r.id));
      }
      let side;
      if (isPhone()) {
        side = h("div", { class: "core-cmp-blocks" }, metrics.map(function (m) {
          const vals = repos.map(m.v), bestV = bestOf(m, vals), hid = "core-cmp-m-" + m.key;
          return h("section", { class: "core-cmp-metric", "aria-labelledby": hid },
            h("h3", { class: "core-cmp-metric__h", id: hid }, m.label),
            h("ul", { class: "core-cmp-metric__list" }, repos.map(function (r, i) {
              const lead = bestV != null && vals[i] === bestV;
              return h("li", { class: "core-cmp-metric__row" + (lead ? " is-lead" : "") },
                who(r, i),
                h("span", { class: "core-cmp-metric__val" + (m.best ? " t-num" : "") }, m.f(vals[i]), lead ? leadMark() : null));
            })));
        }));
      } else {
        const table = h("table", { class: "table core-cmp-table" },
          h("caption", { class: "sr-only" }, C("cmpPage.tableCaption")),
          h("thead", null, h("tr", null, h("th", { scope: "col" }, h("span", { class: "sr-only" }, C("cmpPage.metric"))),
            repos.map(function (r, i) {
              const cell = who(r, i);
              cell.appendChild(ui.iconButton({ icon: "x", label: C("cmpPage.removeNamed", { name: r.id }), size: "sm", attrs: { "data-focus-key": "cmp-remove:" + r.id }, onClick: function () { remove(r.id, "column"); } }));
              return h("th", { scope: "col" }, cell);
            }))),
          h("tbody", null, metrics.map(function (m) {
            const vals = repos.map(m.v), bestV = bestOf(m, vals);
            return h("tr", null, h("th", { scope: "row" }, m.label), vals.map(function (v) {
              const lead = bestV != null && v === bestV;
              return h("td", { class: (m.best ? "num" : "") + (lead ? " is-lead" : "") }, m.f(v), lead ? leadMark() : null);
            }));
          })));
        side = h("div", { class: "table-wrap" }, table);
      }
      body.appendChild(h("section", { class: "core-section-plain", "aria-labelledby": "core-cmp-table" },
        h("h2", { class: "t-h3", id: "core-cmp-table" }, C("cmpPage.side")),
        side));
    }
    firstLoad(ctx, body, "chart", paint);
    // Crossing the phone breakpoint swaps the table and the per-metric blocks.
    onPhoneChange(ctx, function () { if (body.querySelector(".core-section-plain")) keepFocus(paint); });
    return root;
  }

  /* ====================================================================
   * FEED
   * ==================================================================== */
  function itemBody(n) {
    const r = n.repo ? repoById(n.repo) : null;
    return h("div", { class: "core-item" },
      h("div", { class: "cluster core-item__meta" },
        sourceBadge(n, true), langBadge(n.lang),
        h("span", { class: "core-topic" }, t("topic." + n.topic)),
        h("span", { class: "t-sm t-muted" }, newsTime(n))),
      n.excerpt ? h("p", { class: "core-item__excerpt", lang: n.lang }, n.excerpt) : null,
      h("dl", { class: "core-item__facts" },
        h("div", null, h("dt", null, C("item.source")), h("dd", null, sourceName(n) + (n.domain ? " · " : ""), n.domain ? h("span", { class: "t-mono" }, n.domain) : null)),
        n.score != null ? h("div", null, h("dt", null, C("item.score")), h("dd", null, richText("item.scoreValue", { points: h("span", { class: "t-num" }, fmt.number(n.score)), comments: h("span", { class: "t-num" }, fmt.number(n.comments || 0)) }))) : null,
        r ? h("div", null, h("dt", null, C("item.repo")), h("dd", null, h("a", { href: repoHref(r), class: "t-repo" }, r.id), n.version ? " " : null, n.version ? versionBadge(n.version) : null)) : null,
        h("div", null, h("dt", null, C("item.language")), h("dd", null, t("lang." + n.lang)))),
      h("p", { class: "t-sm t-muted" }, C("item.note")));
  }

  function renderFeed(ctx) {
    const q = ctx.query;
    const prefs = readPrefs();
    const f = {
      view: q.view === "foryou" || q.view === "all" ? q.view : (prefs ? "foryou" : "all"),
      topics: listParam(q.topic, AV.topics),
      sources: listParam(q.source, AV.sources),
      lang: q.lang === "vi" || q.lang === "en" ? q.lang : ""
    };
    let shownLive = session.liveNews.length;
    const live = announcer();
    const list = h("ol", { class: "core-feed-list" });
    const listHost = h("div", { class: "core-feed-host" });
    const summary = h("div", { class: "core-feed-summary" });
    const pill = h("button", { type: "button", class: "core-newpill", hidden: true, onClick: showNew });
    let openDlg = null;
    let sheet = null;

    function visible() {
      const items = session.liveNews.slice(session.liveNews.length - shownLive).map(function (x) { return Object.assign({}, x.item, { __at: x.at }); }).concat(AV.news || []);
      return items.filter(function (n) {
        if (f.topics.length && f.topics.indexOf(n.topic) < 0) return false;
        if (f.sources.length && f.sources.indexOf(n.source) < 0) return false;
        if (f.lang && n.lang !== f.lang) return false;
        if (f.view === "foryou" && prefs) {
          if (prefs.topics.length && prefs.topics.indexOf(n.topic) < 0) return false;
          if (prefs.sources.length && !sourceKeys(n).some(function (k) { return prefs.sources.indexOf(k) >= 0; })) return false;
          if (prefs.langs.length && prefs.langs.indexOf(n.lang) < 0) return false;
        }
        return true;
      });
    }
    function sync() {
      syncQuery("feed", {
        view: f.view === (prefs ? "foryou" : "all") ? null : f.view,
        topic: f.topics.join(",") || null, source: f.sources.join(",") || null, lang: f.lang || null,
        item: openDlg ? openDlg : null
      });
    }
    function article(n, fresh) {
      const titleLink = h("a", { href: A.href("feed", { item: n.id }), lang: n.lang, "data-focus-key": "feed-item:" + n.id, onClick: function (e) { if (modifiedClick(e)) return; e.preventDefault(); openItem(n.id); } }, n.title);
      return h("li", { "data-key": n.id }, h("article", { class: "core-news" + (fresh ? " is-fresh" : ""), "data-key": n.id },
        h("div", { class: "core-news__meta" },
          sourceBadge(n, true), langBadge(n.lang),
          h("span", { class: "core-topic" }, t("topic." + n.topic)),
          h("span", { class: "t-muted" }, newsTime(n))),
        h("h2", { class: "core-news__title" }, titleLink),
        n.excerpt ? h("p", { class: "core-news__excerpt", lang: n.lang }, n.excerpt) : null,
        h("div", { class: "core-news__foot" },
          h("span", { class: "t-mono t-muted core-news__domain" }, n.domain || ""),
          // Numbers in mono, their words in the interface font.
          n.score != null ? h("span", { class: "core-news__stat" }, h("span", { class: "t-num" }, fmt.number(n.score)), " " + t("feed.points")) : null,
          n.comments != null ? h("span", { class: "core-news__stat" }, h("span", { class: "t-num" }, fmt.number(n.comments)), " " + t("feed.comments")) : null,
          ui.button({ label: t("action.read"), iconEnd: "external-link", variant: "ghost", size: "sm", className: "core-news__read",
            attrs: { "aria-label": C("feed.readNamed", { title: n.title }) }, onClick: function () { openOriginal(n); } }))));
    }
    // "For you" reads the member's saved preferences (store key "prefs"). Without any, it
    // says so instead of quietly showing every story under that name.
    function noPrefsState() {
      const member = A.session.isMember();
      listHost.replaceChildren(h("div", { class: "card core-state" }, ui.empty({
        icon: "sparkles", headingLevel: "h2", title: C("feed.noPrefsTitle"), text: C(member ? "feed.noPrefsText" : "feed.noPrefsGuest"),
        actions: [
          member ? ui.button({ label: C("feed.setPrefs"), icon: "sliders", variant: "primary", href: A.href("account-prefs") })
            : ui.button({ label: C("feed.signInPrefs"), icon: "log-in", variant: "primary", href: A.href("sign-in", { "return": currentRaw() }) }),
          ui.button({ label: C("feed.showAll"), onClick: function () { setView("all"); } })
        ]
      })));
    }
    function paintList(freshIds) {
      if (f.view === "foryou" && !prefs) { noPrefsState(); return; }
      const items = visible();
      if (!items.length) {
        listHost.replaceChildren(h("div", { class: "card core-state" }, ui.empty({
          icon: "filter", headingLevel: "h2", title: C("feed.noneTitle"), text: t("feed.empty"),
          actions: [ui.button({ label: C("feed.clear"), icon: "x", variant: "primary", onClick: clearFilters }),
            f.view === "foryou" ? ui.button({ label: C("feed.showAll"), onClick: function () { setView("all"); } }) : null]
        })));
        return;
      }
      list.replaceChildren.apply(list, items.map(function (n) { return article(n, freshIds && freshIds.indexOf(n.id) >= 0); }));
      listHost.replaceChildren(list, h("p", { class: "core-feed-end t-sm t-muted" }, C("feed.end", { n: fmt.number(items.length) })));
    }
    // One summary of what applies, the same words on every width: "For you" names the
    // preferences it reads, and filters picked on top of them are named as extra filters,
    // so the two never read as competing filters.
    function prefsList() {
      const bits = [];
      if (prefs.topics.length) bits.push(prefs.topics.map(function (x) { return t("topic." + x); }).join(", "));
      if (prefs.sources.length) bits.push(prefs.sources.length > 3 ? C("feed.sourceCount", { n: prefs.sources.length }) : prefs.sources.map(sourceLabel).join(", "));
      if (prefs.langs.length) bits.push(prefs.langs.map(function (x) { return t("lang." + x); }).join(", "));
      return bits.join(" · ");
    }
    function filtersList() {
      const bits = [];
      if (f.topics.length) bits.push(f.topics.map(function (x) { return t("topic." + x); }).join(", "));
      if (f.sources.length) bits.push(f.sources.map(function (x) { return t("src." + x); }).join(", "));
      if (f.lang) bits.push(t("lang." + f.lang));
      return bits.join(" · ");
    }
    function appliedText() {
      const extra = filtersList();
      if (f.view === "foryou") {
        if (!prefs) return C("feed.sumForYouNone");
        return C(extra ? "feed.sumForYouPlus" : "feed.sumForYou", { list: prefsList(), filters: extra });
      }
      return extra ? C("feed.sumAllFiltered", { filters: extra }) : C("feed.sumAll");
    }
    function activeCount() { return f.topics.length + f.sources.length + (f.lang ? 1 : 0); }
    function paintSummary() {
      const active = activeCount();
      const text = appliedText();
      const edit = f.view === "foryou" && prefs ? h("a", { href: A.href("account-prefs") }, C("feed.editPrefs")) : null;
      // Wide screens: the summary with its links under the scope switch (the chips show the
      // filters). Phones: the same summary in the row with the Filters button.
      const parts = [];
      if (f.view === "foryou" ? !!prefs : !!active) {
        parts.push(h("p", { class: "t-sm t-secondary" }, text, edit ? " " : null, edit,
          active ? " " : null,
          active ? h("button", { type: "button", class: "btn btn--link", onClick: clearFilters }, C("feed.clear")) : null));
      }
      summary.replaceChildren.apply(summary, parts);
      compactText.replaceChildren(text, edit ? " " : "", edit ? h("a", { href: A.href("account-prefs") }, C("feed.editPrefs")) : "");
      compactCount.hidden = !active;
      compactCount.textContent = fmt.number(active);
    }
    function refresh() { sync(); paintSummary(); paintList(); }
    function setView(v) { f.view = v; viewSeg.setValue(v); refresh(); }
    function clearFilters() {
      f.topics = []; f.sources = []; f.lang = "";
      keepFocus(function () { filtersHost.replaceChildren(buildFilters("desk")); });
      if (sheet && sheet.body) sheet.body.replaceChildren(buildFilters("sheet"));
      refresh();
    }

    const viewSeg = ui.segmented({
      label: C("feed.scope"), value: f.view,
      options: [{ value: "foryou", label: C("feed.forYou"), icon: "sparkles" }, { value: "all", label: C("feed.all") }],
      onChange: function (v) { f.view = v; refresh(); }
    });
    // Topic chips are neutral; only sources carry a hue (the feed's colour dimension).
    function chipGroup(prefix, labelText, values, selected, hue, labelFn) {
      const id = "core-fg-" + prefix + "-" + labelText.replace(/\W+/g, "");
      return h("div", { class: "core-filter", role: "group", "aria-labelledby": id },
        h("span", { class: "core-filter__label", id: id }, labelText),
        h("div", { class: "core-filter__chips" }, values.map(function (v) {
          const chip = ui.chip({ label: labelFn(v), color: hue ? hue(v) : null, pressed: selected.indexOf(v) >= 0, size: "sm",
            onToggle: function (on) {
              const i = selected.indexOf(v);
              if (on && i < 0) selected.push(v); else if (!on && i >= 0) selected.splice(i, 1);
              refresh();
            } });
          // Selected looks the same on every chip (ui.chip: cyan wash, hairline and check); a
          // source keeps its hue only in its dot.
          chip.setAttribute("data-focus-key", prefix + "-chip:" + v);
          return chip;
        })));
    }
    function buildFilters(prefix) {
      const langSeg = ui.segmented({
        label: t("feed.filter.lang"), size: "sm", value: f.lang,
        options: [{ value: "", label: t("feed.all") }, { value: "vi", label: t("lang.vi") }, { value: "en", label: t("lang.en") }],
        onChange: function (v) { f.lang = v; refresh(); }
      });
      const langId = "core-fg-" + prefix + "-lang";
      return h("div", { class: "core-filters__groups" },
        chipGroup(prefix, t("feed.filter.topic"), AV.topics || [], f.topics, null, function (v) { return t("topic." + v); }),
        chipGroup(prefix, t("feed.filter.source"), AV.sources || [], f.sources, sourceHue, function (v) { return t("src." + v); }),
        h("div", { class: "core-filter", role: "group", "aria-labelledby": langId },
          h("span", { class: "core-filter__label", id: langId }, t("feed.filter.lang")), langSeg));
    }
    const filtersHost = h("div", { class: "core-filters" }, buildFilters("desk"));

    // Phones: one summary row and a sheet with the same controls, so the first story is in view.
    const compactText = h("span", { class: "core-feed-compact__text" });
    const compactCount = h("span", { class: "count", hidden: true });
    const filterBtn = ui.button({ label: C("feed.filters"), icon: "sliders", variant: "secondary", size: "sm", className: "core-feed-compact__btn", onClick: openSheet });
    filterBtn.appendChild(compactCount);
    const compact = h("div", { class: "core-feed-compact" }, compactText, filterBtn);
    function openSheet() {
      const body = h("div", { class: "core-feed-sheet" });
      const scope = ui.segmented({
        label: C("feed.scope"), value: f.view,
        options: [{ value: "foryou", label: C("feed.forYou"), icon: "sparkles" }, { value: "all", label: C("feed.all") }],
        onChange: function (v) { f.view = v; viewSeg.setValue(v); refresh(); }
      });
      const groups = h("div", null, buildFilters("sheet"));
      body.appendChild(h("div", { class: "core-filter", role: "group", "aria-label": C("feed.scope") }, h("span", { class: "core-filter__label" }, C("feed.scope")), scope));
      body.appendChild(groups);
      const dlg = ui.dialog({
        title: C("feed.filters"), sheet: true, body: body, className: "core-feed-sheetdlg",
        actions: [
          { label: C("feed.clear"), variant: "ghost", run: function () { clearFilters(); return false; } },
          { label: t("action.done"), variant: "primary", value: true }
        ],
        onClose: function () { sheet = null; filtersHost.replaceChildren(buildFilters("desk")); }
      });
      sheet = { body: groups, dlg: dlg };
      ctx.cleanup(function () { if (dlg.close && dlg.el && dlg.el.isConnected) dlg.close(null); });
    }

    function paintPill() {
      const pending = session.liveNews.length - shownLive;
      pill.hidden = pending <= 0;
      if (pending > 0) pill.replaceChildren(icon("arrow-up", 14), h("span", null, C("feed.newItems", { n: pending })));
    }
    function showNew() {
      const fresh = session.liveNews.slice(0, session.liveNews.length - shownLive).map(function (x) { return x.item.id; });
      shownLive = session.liveNews.length;
      paintPill();
      paintList(fresh);
      const top = listHost.getBoundingClientRect().top + window.scrollY - 96;
      window.scrollTo({ top: Math.max(0, top), behavior: reduced() ? "auto" : "smooth" });
      const first = list.querySelector(".core-news.is-fresh .core-news__title a") || list.querySelector(".core-news__title a");
      if (first) first.focus({ preventScroll: true });
      list.querySelectorAll(".core-news.is-fresh").forEach(function (el) {
        animate(el, [{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }], { duration: msToken("--dur-3") });
        holdClass(el, "is-flash");
      });
    }
    function openItem(id) {
      const n = newsById(id);
      if (!n) {
        ui.toast(C("feed.itemGone"), { tone: "warn" });
        openDlg = null; sync();
        return;
      }
      openDlg = id;
      sync();
      const dlg = ui.dialog({
        title: n.title, sheet: true, body: itemBody(n),
        actions: [
          { label: C("item.copy"), icon: "link", variant: "secondary", run: function () { ui.copy(location.href.split("#")[0] + A.href("feed", { item: n.id })); return false; } },
          { label: t("action.read"), icon: "external-link", variant: "primary", run: function () { openOriginal(n); return false; } }
        ],
        onClose: function () { openDlg = null; if (/^#feed(\?|$)/.test(location.hash)) sync(); }
      });
      const titleEl = dlg.el && dlg.el.querySelector(".dialog__title");
      if (titleEl) titleEl.setAttribute("lang", n.lang);
      ctx.cleanup(function () { if (dlg.close && dlg.el && dlg.el.isConnected) dlg.close(null); });
    }
    // s on a story saves the repository it is about; stories without one say so.
    function saveFromStory(row) {
      const n = newsById(row.getAttribute("data-key"));
      const r = n && n.repo ? repoById(n.repo) : null;
      if (!r) { ui.toast(C("feed.noRepoToSave"), { tone: "info" }); return; }
      toggleSave(r);
    }
    rowKeys(ctx, listHost, { rows: "li[data-key]", link: ".core-news__title a", save: saveFromStory });

    const root = h("div", { class: "page page--narrow core-feed" },
      pageHeader(t("feed.title"), t("feed.subtitle"), [ui.liveIndicator({ types: ["news-new"] })]),
      compact,
      h("div", { class: "core-feed-scope" }, viewSeg),
      summary, filtersHost,
      keyHint(ctx, [[["J", "K"], C("keys.move")], [["enter"], C("keys.open")], [["S"], C("keys.saveRepo")]]),
      pill, listHost, live);
    if (ctx.query.state === "error") {
      listHost.appendChild(errorState(ctx, "feed", stripState(ctx.query), "error.feed"));
      return root;
    }
    if (ctx.query.state === "empty") { f.view = "all"; f.topics = ["security"]; f.lang = "vi"; filtersHost.replaceChildren(buildFilters("desk")); viewSeg.setValue("all"); }
    paintSummary();
    firstLoad(ctx, listHost, "list:6", function () {
      paintList();
      if (q.item) setTimeout(function () { openItem(q.item); }, 0);
    });
    ctx.liveOn("news-new", function () {
      paintPill();
      say(live, C("feed.newItems", { n: session.liveNews.length - shownLive }));
    });
    return root;
  }

  /* ====================================================================
   * DIGEST (read mode)
   * ==================================================================== */
  // SAMPLE: past editions are composed from the shared sample pool; the lead ids tie each
  // edition to the story its headline names.
  const DIGEST_LEAD = {
    "2026-11-23": ["n1", "n3"], "2026-11-22": ["n8"], "2026-11-21": ["n11"], "2026-11-20": ["n5"],
    "2026-11-19": ["n9"], "2026-11-18": ["n2"], "2026-11-17": ["n10"]
  };
  function digestList() { return (AVX.digests || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }); }
  function digestRoute(d) { return "digest-" + d.date.replace(/-/g, ""); }
  function editionAge(d) {
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(A.now());
    return Math.max(0, Math.round((Date.parse(today) - Date.parse(d.date)) / 86400000));
  }
  // Stars gained in the 7 days up to an edition's 06:00 daily snapshot: today's edition quotes
  // the snapshot figures (before any live update); older ones read the same daily series.
  function editionWeekGain(r, age) {
    if (!age) return (SNAP[r.id] || { week: r.delta.week }).week;
    const g = dailyGains(r), n = g.length;
    return sumRange(g, n - 7 - age, n - age);
  }
  // SAMPLE: an edition is composed from the stories published before its 06:00 snapshot
  // (live arrivals come later, so they are never in it). Its counts are what it shows, and
  // its repositories are sorted by the figure the section names.
  function composeEdition(d, index) {
    const pool = (AV.news || []).slice();
    const lead = (DIGEST_LEAD[d.date] || []).map(function (id) { return pool.find(function (n) { return n.id === id; }); }).filter(Boolean);
    const rotate = function (arr, k) { if (!arr.length) return arr; k = k % arr.length; return arr.slice(k).concat(arr.slice(0, k)); };
    const stories = rotate(pool.filter(function (n) { return n.source !== "release" && lead.indexOf(n) < 0; }), index * 3);
    const leadStories = lead.filter(function (n) { return n.source !== "release"; });
    const storyList = leadStories.concat(stories).slice(0, Math.max(leadStories.length, d.stories));
    const releases = rotate(pool.filter(function (n) { return n.source === "release"; }), index).slice(0, d.releases);
    const age = editionAge(d);
    const repoIds = d.topRepoIds.slice();
    REPOS.slice().sort(function (a, b) { return editionWeekGain(b, age) - editionWeekGain(a, age); })
      .forEach(function (r) { if (repoIds.length < d.repos && repoIds.indexOf(r.id) < 0) repoIds.push(r.id); });
    const repos = repoIds.map(repoById).filter(Boolean).map(function (r) { return { r: r, week: editionWeekGain(r, age) }; })
      .sort(function (a, b) { return b.week - a.week; });
    return {
      digest: d, lead: storyList[0] || null, stories: storyList.slice(1), releases: releases, repos: repos,
      counts: { stories: storyList.length, repos: repos.length, releases: releases.length }
    };
  }
  /* Public, shared with the landing (screens/landing.js):
   * AVCore.digestEdition(digest?) -> edition | null
   *   digest: an AVX.digests entry, its date ("2026-11-23"), or nothing for the latest edition.
   *   Returns the object the #digest page and the home digest tile render:
   *   { digest, lead, stories, releases, repos: [{ r, week }], counts: { stories, repos, releases } },
   *   repos sorted by stars gained in the 7 days to the edition's 06:00 snapshot. */
  window.AVCore = window.AVCore || {};
  window.AVCore.digestEdition = function (digest) {
    const list = digestList();
    const date = typeof digest === "string" ? digest : digest && digest.date;
    const d = date ? list.find(function (x) { return x.date === date; }) : list[0];
    return d ? composeEdition(d, list.indexOf(d)) : null;
  };

  function renderDigest(ctx) {
    const list = digestList();
    let d = null;
    if (ctx.id === "digest-day") {
      const m = /^(\d{4})(\d{2})(\d{2})$/.exec(ctx.params || "");
      const date = m ? m[1] + "-" + m[2] + "-" + m[3] : "";
      d = list.find(function (x) { return x.date === date; }) || null;
    } else d = list[0] || null;

    const archive = h("aside", { class: "core-digest__archive", "aria-labelledby": "core-arch-h" },
      h("h2", { class: "t-h4", id: "core-arch-h" }, C("digest.archive")),
      h("ol", { class: "core-arch" }, list.map(function (x) {
        const cur = d && x.id === d.id;
        return h("li", null, h("a", { class: "core-arch__item", href: A.href(digestRoute(x)), "aria-current": cur ? "page" : null },
          h("span", { class: "core-arch__date" }, fmt.date(x.date, "weekday") + " " + fmt.date(x.date, "day")),
          h("span", { class: "core-arch__headline" }, A.loc(x.headline))));
      })));

    if (!d || ctx.query.state === "empty") {
      return h("div", { class: "page core-digest" },
        h("div", { class: "core-digest__layout" },
          h("div", { class: "core-digest__main" },
            h("div", { class: "card core-state" }, ui.empty({
              icon: "calendar", headingLevel: "h1", title: C("digest.missingTitle"),
              text: C("digest.missingText", { date: ctx.params || "" }),
              actions: list.length ? [ui.button({ label: C("digest.latest"), icon: "book-open", variant: "primary", href: A.href("digest") })] : []
            }))),
          archive));
    }
    const index = list.indexOf(d);
    const older = list[index + 1] || null;
    const newer = index > 0 ? list[index - 1] : null;
    const ed = composeEdition(d, index);
    deferTitle(ctx, C("digest.titleShort", { date: fmt.date(d.date, "day") }));

    function storyEl(n, big) {
      return h("article", { class: "core-story" + (big ? " is-lead" : "") },
        h("div", { class: "core-story__meta" }, sourceBadge(n), langBadge(n.lang), h("span", { class: "core-topic" }, t("topic." + n.topic))),
        h("h3", { class: "core-story__title", lang: n.lang }, h("a", { href: A.href("feed", { item: n.id }) }, n.title)),
        n.excerpt ? h("p", { class: "core-story__excerpt", lang: n.lang }, n.excerpt) : null,
        h("button", { type: "button", class: "btn btn--link core-story__read", onClick: function () { openOriginal(n); } },
          C("digest.readAt", { domain: n.domain || sourceName(n) }), icon("external-link", 14)));
    }
    function navLink(x, dir) {
      if (!x) return h("span", { class: "core-ednav__gap" });
      return h("a", { class: "core-ednav__link is-" + dir, href: A.href(digestRoute(x)), rel: dir === "older" ? "prev" : "next" },
        h("span", { class: "core-ednav__dir" }, icon(dir === "older" ? "arrow-left" : "arrow-right", 14), C(dir === "older" ? "digest.older" : "digest.newer")),
        h("span", { class: "core-ednav__date" }, fmt.date(x.date, "day")),
        h("span", { class: "core-ednav__headline" }, A.loc(x.headline)));
    }
    const words = [A.loc(d.headline)].concat(ed.stories.concat(ed.lead ? [ed.lead] : []).map(function (n) { return n.title + " " + (n.excerpt || ""); })).join(" ").split(/\s+/).length;
    const minutes = Math.max(1, Math.round(words / 200));
    const progress = h("div", { class: "core-progress", "aria-hidden": "true" }, h("span", { class: "core-progress__bar" }));

    const edition = h("article", { class: "core-edition", "aria-labelledby": "core-ed-title" },
      progress,
      h("header", { class: "core-edition__head" },
        h("h1", { class: "core-edition__title", id: "core-ed-title" }, C("digest.title", { date: fmt.date(d.date, "long") })),
        h("p", { class: "core-edition__headline" }, A.loc(d.headline)),
        h("p", { class: "core-edition__meta t-sm t-muted" },
          C("digest.counts", { stories: fmt.number(ed.counts.stories), repos: fmt.number(ed.counts.repos), releases: fmt.number(ed.counts.releases) }), " · ",
          C("digest.readTime", { n: minutes }))),
      ed.lead ? h("section", { class: "core-edition__section", "aria-labelledby": "core-ed-lead" },
        h("h2", { class: "core-edition__h2", id: "core-ed-lead" }, C("digest.lead")), storyEl(ed.lead, true)) : null,
      h("section", { class: "core-edition__section", "aria-labelledby": "core-ed-repos" },
        h("h2", { class: "core-edition__h2", id: "core-ed-repos" }, C("digest.repos")),
        // An edition quotes the 06:00 snapshot; the live figure is on Rankings and the repo page.
        h("p", { class: "t-sm t-muted core-edition__snap" }, C("digest.snapNote", { snap: snapTime(), date: fmt.date(d.date, "day") }), " ",
          h("a", { href: A.href("rankings", { period: "week" }) }, C("digest.liveLink"))),
        h("ol", { class: "core-edrepos" }, ed.repos.map(function (x) {
          const r = x.r;
          return h("li", null,
            h("a", { href: repoHref(r), class: "core-edrepos__name" }, repoName(r)),
            h("span", { class: "core-edrepos__gain" }, gainEl(x.week), " ", C("digest.repoGainUnit")),
            h("p", { class: "core-edrepos__desc" }, A.loc(r.description)));
        }))),
      h("section", { class: "core-edition__section", "aria-labelledby": "core-ed-stories" },
        h("h2", { class: "core-edition__h2", id: "core-ed-stories" }, C("digest.stories")),
        ed.stories.map(function (n) { return storyEl(n, false); })),
      ed.releases.length ? h("section", { class: "core-edition__section", "aria-labelledby": "core-ed-rel" },
        h("h2", { class: "core-edition__h2", id: "core-ed-rel" }, t("w.releases")),
        h("ul", { class: "core-edrel" }, ed.releases.map(function (n) {
          const r = repoById(n.repo);
          return h("li", null,
            r ? h("a", { href: repoHref(r), class: "t-repo" }, n.repo) : h("span", { class: "t-repo" }, n.repo || ""),
            versionBadge(n.version),
            h("span", { class: "core-edrel__title", lang: n.lang }, n.title.replace((n.repo || "") + " ", "")));
        }))) : null,
      h("footer", { class: "core-edition__foot" },
        h("p", { class: "t-sm t-muted" }, C("digest.sampleNote")),
        h("nav", { class: "core-ednav", "aria-label": C("digest.nav") }, navLink(older, "older"), navLink(newer, "newer"))));

    const topNav = h("nav", { class: "core-ednav core-ednav--top", "aria-label": C("digest.navTop") },
      older ? h("a", { class: "btn btn--ghost btn--sm", href: A.href(digestRoute(older)), rel: "prev" }, icon("arrow-left", 14), h("span", null, C("digest.older"))) : h("span"),
      newer ? h("a", { class: "btn btn--ghost btn--sm", href: A.href(digestRoute(newer)), rel: "next" }, h("span", null, C("digest.newer")), icon("arrow-right", 14)) : h("span"));

    const main = h("div", { class: "core-digest__main" }, topNav);
    const root = h("div", { class: "page core-digest" }, h("div", { class: "core-digest__layout" }, main, archive));
    if (ctx.query.state === "error") {
      main.appendChild(h("h1", { class: "t-h1 core-edition core-digest__errtitle" }, C("digest.title", { date: fmt.date(d.date, "long") })));
      main.appendChild(errorState(ctx, ctx.name, stripState(ctx.query), "error.digest"));
      return root;
    }
    const host = h("div");
    main.appendChild(host);
    firstLoad(ctx, host, "lines:8", function () {
      host.replaceChildren(edition);
      onScroll();
      if (typeof ctx.focusHeading === "function") ctx.focusHeading();
    });

    // Reading progress: where you are in the edition (position, not decoration).
    const bar = progress.firstChild;
    function onScroll() {
      if (!edition.isConnected) return;
      const r = edition.getBoundingClientRect();
      const total = Math.max(1, r.height - window.innerHeight * 0.6);
      const p = Math.min(1, Math.max(0, -r.top / total));
      bar.style.transform = "scaleX(" + p.toFixed(4) + ")";
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    ctx.cleanup(function () { window.removeEventListener("scroll", onScroll); });
    return root;
  }

  /* ====================================================================
   * SEARCH
   * ==================================================================== */
  const SEARCH_TYPES = ["all", "repos", "news", "digests"];
  function searchAll(q) {
    const toks = tokens(q);
    if (!toks.length) return { toks: toks, repos: [], news: [], digests: [] };
    function score(fields) {
      let total = 0;
      for (let i = 0; i < toks.length; i++) {
        let best = 0;
        fields.forEach(function (f) {
          const at = norm(f[0]).indexOf(toks[i]);
          if (at >= 0) best = Math.max(best, f[1] * (at === 0 ? 2 : 1));
        });
        if (!best) return 0;
        total += best;
      }
      return total;
    }
    const repos = REPOS.map(function (r) {
      return { r: r, s: score([[r.name, 6], [r.id, 5], [(r.topics || []).join(" "), 3], [r.language, 3], [r.description.vi + " " + r.description.en, 1]]) };
    }).filter(function (x) { return x.s; }).sort(function (a, b) { return b.s - a.s || b.r.delta.week - a.r.delta.week; });
    const news = allNews().map(function (n) {
      return { n: n, s: score([[n.title, 5], [n.repo || "", 3], [sourceName(n), 2], [t("topic." + n.topic) + " " + n.topic, 2], [n.domain || "", 2], [n.excerpt || "", 1]]) };
    }).filter(function (x) { return x.s; }).sort(function (a, b) { return b.s - a.s; });
    const digests = digestList().map(function (d) {
      const dateText = fmt.date(d.date, "long") + " " + d.date;
      return { d: d, s: score([[d.headline.vi + " " + d.headline.en, 4], [dateText, 3]]) };
    }).filter(function (x) { return x.s; }).sort(function (a, b) { return b.s - a.s; });
    return { toks: toks, repos: repos, news: news, digests: digests };
  }

  function renderSearch(ctx) {
    const st = { q: ctx.query.q || "", type: SEARCH_TYPES.indexOf(ctx.query.type) >= 0 ? ctx.query.type : "all" };
    const listId = "core-sr";
    const input = h("input", {
      class: "input input--lg core-search__input", type: "search", role: "combobox", "aria-expanded": "false",
      "aria-controls": listId, "aria-autocomplete": "list", "aria-label": C("search.label"),
      placeholder: C("search.placeholder"), autocomplete: "off", spellcheck: "false", id: "core-search-input"
    });
    input.value = st.q;
    const typeHost = h("div", { class: "core-search__types" });
    const results = h("div", { class: "core-search__results", id: listId, role: "listbox", "aria-label": C("search.results") });
    const status = h("p", { class: "sr-only", "aria-live": "polite" });
    const extra = h("div", { class: "core-search__extra" });
    let flat = [], active = -1, typeSeg = null, last = null;

    function remember(q) {
      q = q.trim();
      if (!q) return;
      const rec = (store.get("search-recent", []) || []).filter(function (x) { return x !== q; });
      rec.unshift(q);
      store.set("search-recent", rec.slice(0, 6));
    }
    function open(item) { remember(input.value); item.run(); }
    function setActive(i) {
      if (!flat.length) { active = -1; input.removeAttribute("aria-activedescendant"); return; }
      active = (i + flat.length) % flat.length;
      flat.forEach(function (x, k) { x.el.setAttribute("aria-selected", String(k === active)); });
      input.setAttribute("aria-activedescendant", flat[active].el.id);
      flat[active].el.scrollIntoView({ block: "nearest" });
    }
    function option(id, iconName, label, sub, end, run, labelCls, lang) {
      const el = h("div", { class: "core-sr__item", role: "option", id: id, "aria-selected": "false" },
        h("span", { class: "core-sr__icon" }, icon(iconName, 18)),
        h("span", { class: "core-sr__main" },
          h("span", { class: "core-sr__label" + (labelCls ? " " + labelCls : ""), lang: lang || null }, label),
          sub ? h("span", { class: "core-sr__sub", lang: lang || null }, sub) : null),
        end ? h("span", { class: "core-sr__end" }, end) : null);
      const item = { el: el, run: run };
      el.addEventListener("click", function () { open(item); });
      el.addEventListener("pointermove", function () { const k = flat.indexOf(item); if (k !== active) setActive(k); });
      flat.push(item);
      return el;
    }
    function group(key, count, nodes, moreType) {
      const gid = "core-srg-" + key;
      return h("div", { class: "core-sr__group", role: "group", "aria-labelledby": gid },
        h("div", { class: "core-sr__glabel", id: gid }, C("search.group." + key), h("span", { class: "count" }, fmt.number(count))),
        nodes,
        moreType ? option("core-sr-more-" + key, "arrow-right", C("search.showAll", { n: fmt.number(count) }), null, null, function () { setType(moreType); }, "core-sr__morelabel") : null);
    }
    function setType(v) { st.type = v; if (typeSeg) typeSeg.setValue(v); paint({ types: false }); input.focus(); }
    function paintTypes(res) {
      const counts = { all: res.repos.length + res.news.length + res.digests.length, repos: res.repos.length, news: res.news.length, digests: res.digests.length };
      typeSeg = ui.segmented({
        label: C("search.filter"), value: st.type,
        options: SEARCH_TYPES.map(function (k) { return { value: k, label: C("search.type." + k) + " " + fmt.number(counts[k]), disabled: k !== "all" && !counts[k] && k !== st.type }; }),
        onChange: function (v) { st.type = v; paint({ types: false }); }
      });
      typeHost.replaceChildren(typeSeg);
    }
    function paint(o) {
      o = o || {};
      const q = input.value;
      st.q = q;
      syncQuery("search", { q: q.trim() || null, type: st.type === "all" ? null : st.type });
      const res = searchAll(q);
      if (o.types !== false) paintTypes(res);
      flat = [];
      results.replaceChildren();
      extra.replaceChildren();
      const hasQ = res.toks.length > 0;
      input.setAttribute("aria-expanded", String(hasQ));
      typeHost.hidden = !hasQ;
      if (!hasQ) { status.textContent = ""; paintSuggestions(); setActive(-1); return; }
      const lim = st.type === "all" ? 4 : 50;
      if (st.type === "all" || st.type === "repos") {
        if (res.repos.length) results.appendChild(group("repos", res.repos.length, res.repos.slice(0, lim).map(function (x, i) {
          const r = x.r;
          return option("core-sr-r" + i, "git-branch", marked(r.id, res.toks), marked(A.loc(r.description), res.toks),
            h("span", { class: "core-sr__gain" }, h("span", { class: "t-num " + chgCls(r.delta.week) }, signed(r.delta.week)), h("span", { class: "t-muted" }, C("unit.week"))), function () { A.navigate("repo-" + repoSlug(r)); }, "t-repo");
        }), st.type === "all" && res.repos.length > lim ? "repos" : null));
      }
      if (st.type === "all" || st.type === "news") {
        if (res.news.length) results.appendChild(group("news", res.news.length, res.news.slice(0, lim).map(function (x, i) {
          const n = x.n;
          return option("core-sr-n" + i, "newspaper", marked(n.title, res.toks), sourceName(n) + " · " + t("lang." + n.lang) + " · " + newsTime(n),
            null, function () { A.navigate("feed", { item: n.id }); }, null, n.lang);
        }), st.type === "all" && res.news.length > lim ? "news" : null));
      }
      if (st.type === "all" || st.type === "digests") {
        if (res.digests.length) results.appendChild(group("digests", res.digests.length, res.digests.slice(0, lim).map(function (x, i) {
          const d = x.d;
          return option("core-sr-d" + i, "book-open", marked(A.loc(d.headline), res.toks), fmt.date(d.date, "long"),
            null, function () { A.navigate(digestRoute(d)); });
        }), st.type === "all" && res.digests.length > lim ? "digests" : null));
      }
      const shown = flat.length;
      status.textContent = shown ? C("search.statusSome", { n: shown }) : C("search.statusNone");
      if (!shown) paintNone(res);
      setActive(shown ? 0 : -1);
      last = res;
    }
    function paintSuggestions() {
      const rec = (store.get("search-recent", []) || []).filter(function (x) { return typeof x === "string"; });
      const tryList = C("search.tryList").split("|");
      extra.appendChild(h("div", { class: "core-suggest" },
        rec.length ? h("section", { class: "core-suggest__block", "aria-labelledby": "core-sg-recent" },
          h("div", { class: "spread" }, h("h2", { class: "t-label t-secondary", id: "core-sg-recent" }, C("search.recent")),
            h("button", { type: "button", class: "btn btn--link t-sm", onClick: function () { store.set("search-recent", []); paint(); } }, C("search.clearRecent"))),
          h("div", { class: "cluster" }, rec.map(function (x) { return h("button", { type: "button", class: "chip", onClick: function () { input.value = x; paint(); input.focus(); } }, icon("history", 14), h("span", null, x)); }))) : null,
        h("section", { class: "core-suggest__block", "aria-labelledby": "core-sg-try" },
          h("h2", { class: "t-label t-secondary", id: "core-sg-try" }, C("search.try")),
          h("div", { class: "cluster" }, tryList.map(function (x) { return h("button", { type: "button", class: "chip", onClick: function () { input.value = x; paint(); input.focus(); } }, h("span", null, x)); }))),
        h("section", { class: "core-suggest__block", "aria-labelledby": "core-sg-trend" },
          h("h2", { class: "t-label t-secondary", id: "core-sg-trend" }, C("search.trending")),
          h("ol", { class: "core-suggest__repos" }, byGain("day").slice(0, 5).map(function (r) {
            return h("li", null, h("a", { href: repoHref(r) }, repoName(r)), h("span", { class: "t-num " + chgCls(r.delta.day) }, signed(r.delta.day)));
          })))));
    }
    function paintNone(res) {
      const total = res.repos.length + res.news.length + res.digests.length;
      extra.appendChild(h("div", { class: "card core-state" }, ui.empty({
        icon: "search", headingLevel: "h2", title: C("search.noneTitle", { q: input.value.trim() }),
        text: total && st.type !== "all" ? C("search.noneInType", { n: total }) : C("search.noneText"),
        actions: [
          total && st.type !== "all" ? ui.button({ label: C("search.searchAll"), variant: "primary", onClick: function () { setType("all"); } }) : null,
          ui.button({ label: C("search.clear"), icon: "x", onClick: function () { input.value = ""; paint(); input.focus(); } }),
          ui.button({ label: t("nav.rankings"), variant: "ghost", href: A.href("rankings") }),
          ui.button({ label: t("nav.feed"), variant: "ghost", href: A.href("feed") })
        ]
      })));
    }
    input.addEventListener("input", function () { paint(); });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); setActive(active + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setActive(active - 1); }
      else if (e.key === "Enter") { e.preventDefault(); if (flat[active]) open(flat[active]); else remember(input.value); }
      else if (e.key === "Escape" && input.value) { e.preventDefault(); e.stopPropagation(); input.value = ""; paint(); }
    });

    const root = h("div", { class: "page page--narrow core-search" },
      pageHeader(t("route.search"), C("search.lead")),
      h("div", { class: "core-search__box" }, h("span", { class: "input-wrap" }, icon("search", 18), input),
        h("p", { class: "t-caption core-search__keys" }, C("search.keys"))),
      typeHost, results, extra, status);
    if (ctx.query.state === "error") {
      results.hidden = true;
      extra.appendChild(errorState(ctx, "search", stripState(ctx.query), "error.search"));
      return root;
    }
    if (ctx.query.state === "empty") input.value = "qqzz";
    if (ctx.query.state === "loading") { ui.skeleton(extra, "list:5"); typeHost.hidden = true; return root; }
    paint();
    setTimeout(function () { if (input.isConnected && !document.querySelector("dialog[open]")) input.focus({ preventScroll: true }); }, 0);
    return root;
  }

  /* ====================================================================
   * Registration, commands and strings
   * ==================================================================== */
  A.register({ id: "home", match: "home", layout: "app", access: "member", titleKey: "route.home", icon: "layout-dashboard", render: renderHome });
  A.register({ id: "rankings", match: "rankings", layout: "app", access: "any", titleKey: "route.rankings", icon: "trending-up", render: renderRankings });
  A.register({ id: "repo", match: "repo-", layout: "app", access: "any", titleKey: "route.repo", icon: "git-branch", render: renderRepo });
  A.register({ id: "compare", match: "compare", layout: "app", access: "any", titleKey: "core.route.compare", icon: "chart", render: renderCompare });
  A.register({ id: "feed", match: "feed", layout: "app", access: "any", titleKey: "route.feed", icon: "newspaper", render: renderFeed });
  A.register({ id: "digest", match: "digest", layout: "app", access: "any", titleKey: "route.digest", icon: "book-open", render: renderDigest });
  A.register({ id: "digest-day", match: "digest-", layout: "app", access: "any", titleKey: "route.digest-day", icon: "book-open", render: renderDigest });
  A.register({ id: "search", match: "search", layout: "app", access: "any", titleKey: "route.search", icon: "search", render: renderSearch });

  A.commands.add({ id: "core-home-edit", labelKey: "core.cmd.editHome", icon: "layout-dashboard", access: "member", group: "core",
    keywords: "bento layout edit tiles sua bo cuc o", run: function () { A.navigate("home", { edit: "1" }); } });
  A.commands.add({ id: "core-rank-day", labelKey: "core.cmd.rankDay", icon: "trending-up", group: "core",
    keywords: "rankings today xep hang hom nay", run: function () { A.navigate("rankings"); } });
  A.commands.add({ id: "core-rank-week", labelKey: "core.cmd.rankWeek", icon: "trending-up", group: "core",
    keywords: "rankings week xep hang tuan", run: function () { A.navigate("rankings", { period: "week" }); } });
  A.commands.add({ id: "core-rank-month", labelKey: "core.cmd.rankMonth", icon: "trending-up", group: "core",
    keywords: "rankings month xep hang thang", run: function () { A.navigate("rankings", { period: "month" }); } });
  A.commands.add({ id: "core-repo-top", labelKey: "core.cmd.repoTop", icon: "git-branch", group: "core",
    keywords: "repository top today repo dan dau hom nay", run: function () { A.navigate("repo-" + repoSlug(byGain("day")[0])); } });
  A.commands.add({ id: "core-compare-selected", labelKey: "core.cmd.compareSelected", icon: "chart", group: "core",
    keywords: "compare selected so sanh da chon", run: function () {
      const ids = selection();
      if (ids.length < 2) { ui.toast(C("cmd.compareNone"), { tone: "warn", action: { label: t("nav.rankings"), run: function () { A.navigate("rankings"); } } }); return; }
      A.navigate("compare", compareQuery(ids));
    } });
  A.commands.add({ id: "core-feed-foryou", labelKey: "core.cmd.feedForYou", icon: "sparkles", group: "core",
    keywords: "feed for you danh cho ban tin", run: function () { A.navigate("feed", { view: "foryou" }); } });
  A.commands.add({ id: "core-feed-vi", labelKey: "core.cmd.feedVi", icon: "language", group: "core",
    keywords: "vietnamese tieng viet tin feed", run: function () { A.navigate("feed", { lang: "vi" }); } });
  A.commands.add({ id: "core-digest-prev", labelKey: "core.cmd.digestPrev", icon: "calendar", group: "core",
    keywords: "digest yesterday ban tin hom qua", run: function () { const l = digestList(); if (l[1]) A.navigate(digestRoute(l[1])); } });

  A.i18n.add({
    vi: {
      "core.route.compare": "So sánh repo",
      "core.unit.thousand": "{n} nghìn",
      "core.pulse.starsSample": "star tăng hôm nay ở {n} repo mẫu",
      "core.pulse.starsDt": "Star tăng hôm nay",
      "core.pulse.itemsDt": "Tin mới",
      "core.pulse.reposDt": "Repo được theo dõi",
      "core.pulse.sampleNote": "Star tăng cộng từ {n} repo mẫu.",
      "core.rising.def": "% tăng 7 ngày",
      "core.lang.defShare": "% star tăng, 7 ngày",
      "core.lang.defGain": "star tăng, 7 ngày",
      "core.rising.rankPre": "Hạng tuần",
      "core.rising.rankPost": "trong {n} repo mẫu",
      "core.rising.rankPostDown": "trong {n} repo mẫu: hạng xếp theo số star tăng, không theo %",
      "core.rising.note": "Tốc độ: % tăng 7 ngày. Mũi tên: đổi hạng tuần, xếp theo số star tăng trong {n} repo mẫu.",
      "core.lang.chartTitleShare": "Tỉ lệ star tăng trong tuần theo ngôn ngữ",
      "core.keys.split": "xem phép trừ",
      "core.rank.split": "{added} mới · {removed} bỏ",
      "core.rank.splitMore": "Xem phép trừ của {name}",
      "core.rank.splitLess": "Ẩn phép trừ của {name}",
      "core.rank.periodPhrase.day": "hôm nay",
      "core.rank.periodPhrase.week": "7 ngày",
      "core.rank.periodPhrase.month": "30 ngày",
      "core.rank.stripHead": "14 ngày qua",
      "core.rank.stripTitle": "Star mới và lượt bỏ star mỗi ngày của {name}, 14 ngày qua",
      "core.rank.stripIn": "Cột đậm: {period}",
      "core.rank.eqNow": "Ảnh chụp {time} hôm nay",
      "core.rank.eqThenDay": "Ảnh chụp {time} hôm qua",
      "core.rank.eqThen": "Ảnh chụp {time}, {date}",
      "core.rank.live": "Hiện có {stars} star (trực tiếp, cập nhật {time}).",
      "core.rank.liveSince": "Hiện có {stars} star (trực tiếp, cập nhật {time}), {gain} sau ảnh chụp {snap}.",
      "core.rank.eqNet": "Tăng ròng {period}",
      "core.rank.wordMinus": "trừ",
      "core.rank.wordEquals": "bằng",
      "core.rank.newStars": "star mới",
      "core.rank.unstars": "lượt bỏ star",
      "core.rank.net": "ròng",
      "core.rank.calcLabel": "Phép tính tăng ròng của {name}, {period}",
      "core.rank.openRepo": "Mở trang {name}",
      "core.rank.filters": "Bộ lọc",
      "core.rank.searchShort": "“{q}”",
      "core.rank.compareLong": "Chọn repo để so sánh",
      "core.rank.compareHelp": "Mỗi dòng có ô chọn và đường 90 ngày.",
      "core.rank.detailOpened": "Đã mở phép trừ của {name}.",
      "core.rank.detailClosed": "Đã ẩn phép trừ của {name}.",
      "core.cmpPage.maxNote": "Đã đủ {max} repo, mức tối đa để các đường trên biểu đồ còn phân biệt được. Bỏ một repo (nút × trên thẻ) để thêm repo khác.",
      "core.cmpPage.rankSample": "Hạng tuần (trong {n} repo mẫu)",
      "core.fresh.updated": "cập nhật {time} · tính từ ảnh chụp star hằng ngày lúc {snap}",
      "core.keys.move": "chuyển dòng",
      "core.keys.open": "mở",
      "core.keys.save": "lưu repo",
      "core.keys.saveRepo": "lưu repo của tin",
      "core.save.named": "Lưu {name}",
      "core.save.namedOn": "Đã lưu {name}, bấm để bỏ lưu",
      "core.save.signInNamed": "Đăng nhập để lưu {name}",
      "core.home.layoutMenu": "Tuỳ chỉnh bảng",
      "core.home.editLayout": "Sửa bố cục",
      "core.saved.today": "hôm nay",
      "core.live.session": "Trong phiên này",
      "core.live.vsYesterday": "Hạng ngày so với hôm qua",
      "core.live.waitingShort": "Chưa có thay đổi trực tiếp nào kể từ {time}.",
      "core.digest.snapShort": "Star tăng 7 ngày, ảnh chụp lúc {snap}",
      "core.digest.snapNote": "Xếp từ cao xuống theo số star tăng trong 7 ngày tới ảnh chụp lúc {snap} ngày {date}, không cập nhật trực tiếp.",
      "core.digest.liveLink": "Xem số trực tiếp",
      "core.rank.sortBy": "Sắp xếp theo",
      "core.rank.sort.rank": "Hạng",
      "core.rank.sort.gained": "Tăng nhiều nhất",
      "core.rank.sort.growth": "Tốc độ cao nhất",
      "core.rank.sort.stars": "Nhiều star nhất",
      "core.rank.sort.name": "Tên A–Z",
      "core.rank.compareMode": "So sánh",
      "core.rank.compareOn": "Đang chọn để so sánh: mỗi dòng có ô chọn và đường 90 ngày.",
      "core.rank.compareOff": "Đã tắt chế độ so sánh.",
      "core.rank.legend": "Tăng: star ròng trong kỳ, bằng star mới trừ lượt bỏ star (bấm dòng “mới · bỏ” để xem phép trừ). Tốc độ: số star tăng chia cho số star ở đầu kỳ. Mũi tên: đổi hạng so với kỳ trước, trong {n} repo mẫu.",
      "core.rank.growthTip": "Tốc độ = số star tăng ÷ số star ở đầu kỳ",
      "core.rank.legendTitle": "Cách đọc số liệu",
      "core.rank.saveCol": "Lưu",
      "core.micro.hint": "Dùng phím mũi tên trái, phải để xem từng ngày.",
      "core.micro.today": "Hôm nay",
      "core.repo.flowTitle": "Star mới và lượt bỏ star mỗi ngày của {name} trong 30 ngày",
      "core.repo.flowNew": "Star mới",
      "core.repo.flowLost": "Lượt bỏ star",
      "core.repo.flowNet": "Tăng ròng",
      "core.repo.flowDay": "{day}: {gained} star mới, {lost} lượt bỏ, ròng {net}",
      "core.repo.flowSum": "ròng {net} trong 30 ngày",
      "core.repo.rankUp": "Lên hạng",
      "core.repo.rankDown": "Xuống hạng",
      "core.repo.rankDay": "{day}: hạng tuần #{n} trong {total} repo mẫu",
      "core.repo.relatedUnit": "Star tăng 7 ngày",
      "core.unit.week": "7 ngày",
      "core.feed.signInPrefs": "Đăng nhập để chọn chủ đề",
      "core.feed.filters": "Bộ lọc",
      "core.feed.noRepoToSave": "Tin này không gắn với repo nào. Phím S lưu repo của tin, khi có.",
      "core.w.saved": "Repo đã lưu",
      "core.w.live": "Biến động trực tiếp",
      "core.wd.pulse": "Tổng star tăng hôm nay, số tin mới và số repo đang theo dõi.",
      "core.wd.top-repos": "Repo tăng nhiều star nhất theo ngày, tuần hoặc tháng.",
      "core.wd.rising": "Repo tăng nhanh nhất theo % tăng 7 ngày, kể cả repo nhỏ.",
      "core.wd.latest-news": "Tin mới nhất từ mọi nguồn, giữ nguyên ngôn ngữ gốc.",
      "core.wd.releases": "Bản phát hành mới từ GitHub Releases.",
      "core.wd.languages": "Star tăng trong tuần chia theo ngôn ngữ lập trình.",
      "core.wd.digest": "Lối tắt tới bản tin hằng ngày.",
      "core.wd.vietnamese": "Bài mới từ các nguồn tiếng Việt đã được duyệt.",
      "core.wd.saved": "Các repo bạn đã lưu và số star tăng hôm nay.",
      "core.wd.live": "Thay đổi thứ hạng ngay khi có ảnh chụp mới.",
      "core.tile.more": "Xem tất cả",
      "core.tile.moreFor": "Xem tất cả: {name}",
      "core.tile.failed": "Ô này không hiển thị được. Tải lại trang để thử lại.",
      "core.pulse.line": "{items} tin mới · {repos} repo được theo dõi",
      "core.pulse.leaderLabel": "Tăng nhiều nhất: {name}",
      "core.rising.metaPost": "star trong 7 ngày",
      "core.releases.empty": "Chưa có bản phát hành nào hôm nay.",
      "core.lang.chartTitle": "Star tăng trong tuần theo ngôn ngữ",
      "core.lang.leader": "{lang} chiếm {share} số star tăng tuần này.",
      "core.lang.original": "Ngôn ngữ gốc: {lang}",
      "core.digest.none": "Bản tin hôm nay chưa phát hành.",
      "core.digest.counts": "{stories} tin · {repos} repo · {releases} bản phát hành",
      "core.digest.ctaShort": "Đọc ngay",
      "core.vi.empty": "Chưa có bài tiếng Việt nào hôm nay.",
      "core.vi.count": "{items} bài hôm nay từ {feeds} nguồn",
      "core.vi.feeds": "Nguồn đang theo dõi",
      "core.vi.perDay": "{n}/ngày",
      "core.saved.empty": "Lưu repo từ trang xếp hạng để theo dõi chúng tại đây.",
      "core.saved.browse": "Mở trang xếp hạng",
      "core.saved.more": "và {n} repo khác",
      "core.live.waiting": "Đang chờ ảnh chụp tiếp theo. Thay đổi thứ hạng sẽ hiện ở đây ngay khi có.",
      "core.live.srUp": "lên {n} hạng",
      "core.live.srDown": "xuống {n} hạng",
      "core.live.srSame": "giữ nguyên hạng",
      "core.home.morning": "Chào buổi sáng, {name}",
      "core.home.noon": "Chào buổi trưa, {name}",
      "core.home.afternoon": "Chào buổi chiều, {name}",
      "core.home.evening": "Chào buổi tối, {name}",
      "core.home.board": "Bảng bento của bạn",
      "core.home.editTools": "Công cụ sửa bố cục",
      "core.home.editHint": "Kéo tay nắm để đổi chỗ, kéo góc để đổi cỡ. Bàn phím: phím mũi tên trên tay nắm hoặc góc, Esc để xong.",
      "core.home.presets": "Bố cục mẫu",
      "core.home.presetsHint": "Thay toàn bộ bảng, có thể hoàn tác",
      "core.home.move": "Di chuyển",
      "core.home.resize": "Đổi cỡ",
      "core.home.editOn": "Đang sửa bố cục. Nhấn Esc để xong.",
      "core.home.editOff": "Đã lưu bố cục.",
      "core.home.moved": "Đã chuyển {name} tới vị trí {pos} trên {total}.",
      "core.home.resized": "{name} giờ rộng {w} cột, cao {h} hàng.",
      "core.home.removed": "Đã gỡ ô {name}",
      "core.home.added": "Đã thêm ô {name}.",
      "core.home.presetApplied": "Đã áp dụng bố cục {name}",
      "core.home.resetDone": "Đã khôi phục bố cục mặc định",
      "core.home.undone": "Đã hoàn tác thay đổi bố cục.",
      "core.home.emptyTitle": "Bảng của bạn đang trống",
      "core.home.emptyText": "Thêm các ô bạn muốn xem mỗi sáng, hoặc bắt đầu từ một bố cục mẫu rồi chỉnh tiếp.",
      "core.home.usePreset": "Dùng bố cục đầy đủ",
      "core.home.errorTitle": "Tạm thời không nhận được cập nhật trực tiếp",
      "core.home.errorText": "Kết nối tới luồng xếp hạng bị ngắt. Các ô đang hiển thị số liệu cập nhật lần cuối lúc {time}.",
      "core.preset.full": "Đầy đủ",
      "core.preset.balanced": "Cân bằng",
      "core.preset.repos-first": "Repo trước",
      "core.preset.news-first": "Tin trước",
      "core.preset.minimal": "Tối giản",
      "core.preset.vietnamese": "Tiếng Việt trước",
      "core.gallery.title": "Thêm ô vào bảng",
      "core.gallery.lead": "Bản xem trước dùng dữ liệu thật của bảng. Mỗi ô tự đổi nội dung theo kích thước bạn đặt.",
      "core.gallery.add": "Thêm",
      "core.gallery.addNamed": "Thêm ô {name}",
      "core.gallery.onBoard": "Đã có trên bảng",
      "core.rank.period": "Khoảng thời gian",
      "core.rank.methodLine": "Xếp theo số star tăng giữa các ảnh chụp hằng ngày của chúng tôi, đã trừ lượt bỏ star.",
      "core.rank.methodMore": "Cách tính",
      "core.rank.methodTitle": "Cách tính xếp hạng",
      "core.rank.m1": "Mỗi ngày chúng tôi chụp lại số star của mọi repo đang theo dõi; repo đang nóng được chụp mỗi giờ.",
      "core.rank.m2": "Star tăng là chênh lệch giữa hai ảnh chụp, nên lượt bỏ star được trừ đi.",
      "core.rank.m3": "Repo mới được tìm qua GitHub Search API. GH Archive chỉ là gợi ý, không dùng để tính điểm.",
      "core.rank.m4": "Tốc độ là số star tăng chia cho số star ở đầu kỳ.",
      "core.rank.m5": "Không có vị trí trả phí: thứ tự chỉ dựa trên số liệu.",
      "core.rank.allLangs": "Mọi ngôn ngữ",
      "core.rank.searchPh": "Lọc theo tên, chủ đề",
      "core.rank.searchLabel": "Lọc repo trong bảng xếp hạng",
      "core.rank.caption": "Bảng xếp hạng repo theo số star tăng",
      "core.rank.selectCol": "Chọn để so sánh",
      "core.rank.selectRow": "Chọn {name} để so sánh",
      "core.rank.new": "Mới",
      "core.rank.upBy": "Lên {n} hạng so với {period} trước",
      "core.rank.downBy": "Xuống {n} hạng so với {period} trước",
      "core.rank.same": "Giữ nguyên hạng",
      "core.rank.trendLabel": "Xu hướng star 90 ngày của {name}",
      "core.rank.noneTitle": "Không có repo nào khớp",
      "core.rank.noneText": "Thử bỏ bộ lọc ngôn ngữ hoặc tìm bằng từ khác, ví dụ tên chủ đề.",
      "core.rank.clearFilters": "Xoá bộ lọc",
      "core.rank.countAll": "{n} repo mẫu",
      "core.rank.countSome": "{n} trên {total} repo mẫu",
      "core.rank.queued": "{n} cập nhật đang chờ",
      "core.peek.trend": "Star 30 ngày qua của {name}",
      "core.peek.hint": "Mở repo để xem lịch sử star đầy đủ.",
      "core.cmp.bar": "Repo đã chọn để so sánh",
      "core.cmp.count": "Đã chọn {n}/{max}",
      "core.cmp.needTwo": "Chọn ít nhất 2 repo",
      "core.cmp.go": "So sánh",
      "core.cmp.clear": "Bỏ chọn",
      "core.cmp.cleared": "Đã bỏ chọn tất cả.",
      "core.cmp.max": "Chỉ so sánh được tối đa {max} repo cùng lúc.",
      "core.save.added": "Đã lưu {name}",
      "core.save.removed": "Đã bỏ lưu {name}",
      "core.save.signIn": "Đăng nhập để lưu",
      "core.repo.notFound": "Không tìm thấy repo này",
      "core.repo.notFoundText": "Chúng tôi chưa theo dõi {slug}, hoặc địa chỉ bị gõ sai. Thử tìm theo tên.",
      "core.repo.searchFor": "Tìm repo",
      "core.repo.didYouMean": "Có phải bạn muốn mở",
      "core.repo.compare": "So sánh",
      "core.repo.openGithub": "Mở trên GitHub",
      "core.repo.githubBlocked": "Bản mẫu không mở liên kết ngoài: {url}",
      "core.repo.rankBadge": "Hạng tuần #{n} trong {total} repo mẫu",
      "core.repo.growthMeta": "Tốc độ {p}",
      "core.repo.rankOf": "trong {n} repo mẫu",
      "core.repo.liveMeta": "trực tiếp, cập nhật {time}",
      "core.repo.range": "Khoảng thời gian",
      "core.repo.measure": "Cách đo",
      "core.repo.total": "Tổng star",
      "core.repo.gained": "Star tăng",
      "core.repo.totalStars": "Tổng star",
      "core.repo.gainedSince": "Star tăng từ đầu kỳ",
      "core.repo.historyTitle": "Lịch sử star của {name}, {days} ngày",
      "core.repo.daily": "Star tăng mỗi ngày",
      "core.repo.dailyTitle": "Star tăng mỗi ngày của {name} trong 30 ngày",
      "core.repo.dailySum": "{n} trong 30 ngày",
      "core.repo.rankHistory": "Lịch sử hạng tuần",
      "core.repo.weeklyRank": "Hạng tuần",
      "core.repo.rankTitle": "Hạng tuần của {name} trong 30 ngày",
      "core.repo.bestRank": "Cao nhất #{n}",
      "core.repo.news": "Tin liên quan",
      "core.repo.noNews": "Chưa có tin nào nhắc tới repo này",
      "core.repo.noNewsText": "Tin liên quan xuất hiện khi một bài viết hoặc bản phát hành nhắc tới repo hoặc chủ đề của nó.",
      "core.repo.related": "Repo liên quan",
      "core.repo.noRelated": "Chưa có repo cùng chủ đề",
      "core.cmpPage.lead": "Đặt tối đa bốn repo cạnh nhau để xem repo nào đang tăng nhanh hơn.",
      "core.cmpPage.add": "Thêm repo",
      "core.cmpPage.addHint": "Sắp theo star tăng trong tuần",
      "core.cmpPage.added": "Đã thêm {name} vào so sánh.",
      "core.cmpPage.removed": "Đã bỏ {name} khỏi so sánh.",
      "core.cmpPage.unknown": "{n} repo trong địa chỉ không tìm thấy",
      "core.cmpPage.emptyTitle": "Chọn repo để so sánh",
      "core.cmpPage.emptyText": "Chọn tối đa bốn repo từ bảng xếp hạng, hoặc bắt đầu nhanh với ba repo tăng nhiều nhất tuần này.",
      "core.cmpPage.topThree": "Ba repo dẫn đầu tuần",
      "core.cmpPage.useSaved": "Dùng repo đã lưu",
      "core.cmpPage.chosen": "Repo đang so sánh",
      "core.cmpPage.addOne": "Thêm ít nhất một repo nữa để so sánh.",
      "core.cmpPage.growth": "Tăng trưởng",
      "core.cmpPage.scale": "Thang đo",
      "core.cmpPage.normalised": "Chuẩn hoá",
      "core.cmpPage.absolute": "Tuyệt đối",
      "core.cmpPage.normNote": "Phần trăm tăng so với số star ở đầu kỳ, để repo lớn và nhỏ so được với nhau.",
      "core.cmpPage.absNote": "Số star tăng thêm kể từ đầu kỳ.",
      "core.cmpPage.chartNorm": "Tăng trưởng theo phần trăm trong {days} ngày",
      "core.cmpPage.chartAbs": "Số star tăng trong {days} ngày",
      "core.cmpPage.growthWeek": "Tốc độ 7 ngày",
      "core.cmpPage.tableCaption": "So sánh số liệu của các repo đã chọn",
      "core.cmpPage.metric": "Chỉ số",
      "core.cmpPage.removeNamed": "Bỏ {name} khỏi so sánh",
      "core.cmpPage.leader": "dẫn đầu",
      "core.cmpPage.side": "Đặt cạnh nhau",
      "core.item.source": "Nguồn",
      "core.item.score": "Điểm",
      "core.item.scoreValue": "{points} điểm · {comments} bình luận",
      "core.item.repo": "Repo",
      "core.item.language": "Ngôn ngữ bài",
      "core.item.note": "Tiêu đề và trích đoạn giữ nguyên ngôn ngữ gốc. Toàn văn chỉ có ở trang nguồn.",
      "core.item.copy": "Sao chép liên kết",
      "core.feed.scope": "Phạm vi",
      "core.feed.forYou": "Dành cho bạn",
      "core.feed.all": "Tất cả",
      "core.feed.sumForYou": "Dành cho bạn, theo tuỳ chọn: {list}.",
      "core.feed.sumForYouPlus": "Dành cho bạn, theo tuỳ chọn: {list}; lọc thêm: {filters}.",
      "core.feed.sumForYouNone": "Dành cho bạn: chưa có tuỳ chọn nào.",
      "core.feed.sumAll": "Tất cả tin, không lọc.",
      "core.feed.sumAllFiltered": "Tất cả tin, lọc: {filters}.",
      "core.feed.editPrefs": "Sửa tuỳ chọn",
      "core.feed.sourceCount": "{n} nguồn",
      "core.feed.noPrefsTitle": "Bạn chưa chọn chủ đề quan tâm",
      "core.feed.noPrefsText": "“Dành cho bạn” lọc theo chủ đề, nguồn và ngôn ngữ bạn chọn trong Tuỳ chọn. Bạn chưa chọn gì nên mục này chưa có tin; mục Tất cả vẫn có mọi tin.",
      "core.feed.noPrefsGuest": "“Dành cho bạn” lọc theo chủ đề, nguồn và ngôn ngữ bạn chọn sau khi đăng nhập. Mục Tất cả có mọi tin.",
      "core.feed.setPrefs": "Chọn chủ đề",
      "core.feed.showAll": "Xem tất cả",
      "core.feed.clear": "Xoá bộ lọc",
      "core.feed.noneTitle": "Không có tin nào khớp",
      "core.feed.end": "Đã hết {n} tin trong 24 giờ qua.",
      "core.feed.newItems": "{n} tin mới",
      "core.feed.readNamed": "Đọc bài gốc: {title}",
      "core.feed.originalBlocked": "Bản mẫu không mở liên kết ngoài. Bài gốc nằm ở {domain}.",
      "core.feed.itemGone": "Tin này không còn trong luồng tin.",
      "core.digest.archive": "Các số trước",
      "core.digest.missingTitle": "Không có bản tin cho ngày này",
      "core.digest.missingText": "Chưa có bản tin nào được phát hành cho “{date}”. Hãy chọn một số trong danh sách.",
      "core.digest.latest": "Đọc số mới nhất",
      "core.digest.titleShort": "Bản tin {date}",
      "core.digest.title": "Bản tin {date}",
      "core.digest.readTime": "Đọc trong khoảng {n} phút",
      "core.digest.lead": "Đáng chú ý",
      "core.digest.repos": "Repo nổi bật theo star tăng 7 ngày",
      "core.digest.repoGainUnit": "star trong 7 ngày",
      "core.digest.stories": "Tin trong ngày",
      "core.digest.readAt": "Đọc tại {domain}",
      "core.digest.older": "Số trước",
      "core.digest.newer": "Số sau",
      "core.digest.nav": "Chuyển giữa các số",
      "core.digest.navTop": "Chuyển nhanh giữa các số",
      "core.digest.sampleNote": "Bản tin mẫu: nội dung các số được dựng từ dữ liệu mẫu của bản thử nghiệm.",
      "core.search.lead": "Tìm repo, tin và bản tin cùng lúc. Gõ không dấu cũng được.",
      "core.search.label": "Tìm trong AriadnevFeed",
      "core.search.placeholder": "Ví dụ: rust, uuid v7, tiếng Việt",
      "core.search.results": "Kết quả tìm kiếm",
      "core.search.keys": "Mũi tên lên xuống để chọn, Enter để mở, Esc để xoá.",
      "core.search.filter": "Loại kết quả",
      "core.search.type.all": "Tất cả",
      "core.search.type.repos": "Repo",
      "core.search.type.news": "Tin",
      "core.search.type.digests": "Bản tin",
      "core.search.group.repos": "Repo",
      "core.search.group.news": "Tin",
      "core.search.group.digests": "Bản tin",
      "core.search.showAll": "Xem cả {n} kết quả",
      "core.search.statusSome": "{n} kết quả",
      "core.search.statusNone": "Không có kết quả",
      "core.search.recent": "Tìm gần đây",
      "core.search.clearRecent": "Xoá lịch sử",
      "core.search.try": "Thử tìm",
      "core.search.tryList": "rust|.NET|postgres|tiếng Việt|agents|release",
      "core.search.trending": "Đang tăng nhanh hôm nay",
      "core.search.noneTitle": "Không tìm thấy “{q}”",
      "core.search.noneText": "Kiểm tra chính tả, thử từ ngắn hơn hoặc tên chủ đề. Bạn cũng có thể duyệt bảng xếp hạng hay luồng tin.",
      "core.search.noneInType": "Không có kết quả trong mục này, nhưng có {n} kết quả ở mục khác.",
      "core.search.searchAll": "Tìm trong tất cả",
      "core.search.clear": "Xoá từ khoá",
      "core.error.title": "Không tải được dữ liệu",
      "core.error.text": "Có lỗi khi tải nội dung này. Thử lại sau giây lát.",
      "core.error.rankings": "Không tải được bảng xếp hạng. Ảnh chụp gần nhất vẫn an toàn; thử lại sau giây lát.",
      "core.error.repo": "Không tải được số liệu của repo này. Thử lại sau giây lát.",
      "core.error.compare": "Không tải được dữ liệu so sánh. Thử lại sau giây lát.",
      "core.error.feed": "Không tải được luồng tin. Các nguồn vẫn đang được thu thập; thử lại sau giây lát.",
      "core.error.digest": "Không tải được bản tin này. Thử lại sau giây lát.",
      "core.error.search": "Tìm kiếm đang tạm gián đoạn. Thử lại sau giây lát.",
      "core.error.home": "Không dựng được bảng bento. Tải lại trang để thử lại.",
      "core.cmd.editHome": "Sửa bố cục trang chủ",
      "core.cmd.rankDay": "Xếp hạng hôm nay",
      "core.cmd.rankWeek": "Xếp hạng tuần này",
      "core.cmd.rankMonth": "Xếp hạng tháng này",
      "core.cmd.compareSelected": "So sánh các repo đã chọn",
      "core.cmd.compareNone": "Chọn ít nhất 2 repo trong bảng xếp hạng để so sánh.",
      "core.cmd.feedForYou": "Tin dành cho bạn",
      "core.cmd.feedVi": "Chỉ xem tin tiếng Việt",
      "core.cmd.digestPrev": "Đọc bản tin hôm qua",
      "core.cmd.repoTop": "Mở repo tăng nhanh nhất hôm nay"
    },
    en: {
      "core.route.compare": "Compare repositories",
      "core.unit.thousand": "{n} thousand",
      "core.pulse.starsSample": "stars gained today across {n} sample repositories",
      "core.pulse.starsDt": "Stars gained today",
      "core.pulse.itemsDt": "New stories",
      "core.pulse.reposDt": "Tracked repositories",
      "core.pulse.sampleNote": "Stars gained, summed over {n} sample repositories.",
      "core.rising.def": "% gained, 7 days",
      "core.lang.defShare": "% of stars gained, 7 days",
      "core.lang.defGain": "stars gained, 7 days",
      "core.rising.rankPre": "Weekly rank",
      "core.rising.rankPost": "of {n} sample repositories",
      "core.rising.rankPostDown": "of {n} sample repositories: rank follows stars gained, not %",
      "core.rising.note": "Growth: % gained over 7 days. Arrows: weekly rank change, ranked by stars gained across {n} sample repositories.",
      "core.lang.chartTitleShare": "Share of this week's star gains by language",
      "core.keys.split": "show the subtraction",
      "core.rank.split": "{added} new · {removed} unstars",
      "core.rank.splitMore": "Show the subtraction for {name}",
      "core.rank.splitLess": "Hide the subtraction for {name}",
      "core.rank.periodPhrase.day": "today",
      "core.rank.periodPhrase.week": "7 days",
      "core.rank.periodPhrase.month": "30 days",
      "core.rank.stripHead": "Last 14 days",
      "core.rank.stripTitle": "New stars and unstars per day for {name}, last 14 days",
      "core.rank.stripIn": "Solid bars: {period}",
      "core.rank.eqNow": "Snapshot at {time} today",
      "core.rank.eqThenDay": "Snapshot at {time} yesterday",
      "core.rank.eqThen": "Snapshot at {time}, {date}",
      "core.rank.live": "Now {stars} stars (live, updated {time}).",
      "core.rank.liveSince": "Now {stars} stars (live, updated {time}), {gain} since the {snap} snapshot.",
      "core.rank.eqNet": "Net gain, {period}",
      "core.rank.wordMinus": "minus",
      "core.rank.wordEquals": "equals",
      "core.rank.newStars": "new stars",
      "core.rank.unstars": "unstars",
      "core.rank.net": "net",
      "core.rank.calcLabel": "Net gain calculation for {name}, {period}",
      "core.rank.openRepo": "Open {name}",
      "core.rank.filters": "Filters",
      "core.rank.searchShort": "“{q}”",
      "core.rank.compareLong": "Pick repositories to compare",
      "core.rank.compareHelp": "Each row gets a checkbox and its 90-day line.",
      "core.rank.detailOpened": "Showing the subtraction for {name}.",
      "core.rank.detailClosed": "Hid the subtraction for {name}.",
      "core.cmpPage.maxNote": "That makes {max}, the most the chart can keep apart. Remove one (the × on its chip) to add another.",
      "core.cmpPage.rankSample": "Weekly rank (of {n} sample repositories)",
      "core.fresh.updated": "updated {time} · counted from the daily {snap} star snapshots",
      "core.keys.move": "next or previous row",
      "core.keys.open": "open",
      "core.keys.save": "save the repository",
      "core.keys.saveRepo": "save the story's repository",
      "core.save.named": "Save {name}",
      "core.save.namedOn": "{name} saved, press to unsave",
      "core.save.signInNamed": "Sign in to save {name}",
      "core.home.layoutMenu": "Customise the board",
      "core.home.editLayout": "Edit layout",
      "core.saved.today": "today",
      "core.live.session": "This session",
      "core.live.vsYesterday": "Daily rank against yesterday",
      "core.live.waitingShort": "No live changes since {time} yet.",
      "core.digest.snapShort": "Stars gained in 7 days, {snap} snapshot",
      "core.digest.snapNote": "Highest first, by stars gained in the 7 days to the {snap} snapshot on {date}; not updated live.",
      "core.digest.liveLink": "See live figures",
      "core.rank.sortBy": "Sort by",
      "core.rank.sort.rank": "Rank",
      "core.rank.sort.gained": "Most stars gained",
      "core.rank.sort.growth": "Fastest growth",
      "core.rank.sort.stars": "Most stars",
      "core.rank.sort.name": "Name A–Z",
      "core.rank.compareMode": "Compare",
      "core.rank.compareOn": "Choosing repositories to compare: each row has a checkbox and its 90-day line.",
      "core.rank.compareOff": "Compare mode is off.",
      "core.rank.legend": "Gained: net stars in the period, new stars minus unstars (press the “new · unstars” line for the subtraction). Growth: stars gained divided by the stars at the start of the period. Arrows: rank change against the previous period, among {n} sample repositories.",
      "core.rank.growthTip": "Growth = stars gained ÷ stars at the start of the period",
      "core.rank.legendTitle": "How to read the figures",
      "core.rank.saveCol": "Save",
      "core.micro.hint": "Use the left and right arrow keys to read each day.",
      "core.micro.today": "Today",
      "core.repo.flowTitle": "New stars and unstars per day for {name} over 30 days",
      "core.repo.flowNew": "New stars",
      "core.repo.flowLost": "Unstars",
      "core.repo.flowNet": "Net gain",
      "core.repo.flowDay": "{day}: {gained} new stars, {lost} unstars, net {net}",
      "core.repo.flowSum": "net {net} over 30 days",
      "core.repo.rankUp": "Rank up",
      "core.repo.rankDown": "Rank down",
      "core.repo.rankDay": "{day}: weekly rank #{n} of {total} sample repositories",
      "core.repo.relatedUnit": "Stars gained, 7 days",
      "core.unit.week": "7 days",
      "core.feed.signInPrefs": "Sign in to pick topics",
      "core.feed.filters": "Filters",
      "core.feed.noRepoToSave": "This story is not about a repository. S saves a story's repository when it has one.",
      "core.w.saved": "Saved repositories",
      "core.w.live": "Live rank changes",
      "core.wd.pulse": "Stars gained today, new stories and how many repositories we track.",
      "core.wd.top-repos": "Repositories gaining the most stars by day, week or month.",
      "core.wd.rising": "The fastest growth by % gained over 7 days, so small repositories show up too.",
      "core.wd.latest-news": "The newest stories from every source, in their original language.",
      "core.wd.releases": "New versions from GitHub Releases.",
      "core.wd.languages": "This week's star gains split by programming language.",
      "core.wd.digest": "A shortcut to the daily digest.",
      "core.wd.vietnamese": "New posts from approved Vietnamese sources.",
      "core.wd.saved": "The repositories you saved and their stars gained today.",
      "core.wd.live": "Rank changes the moment a new snapshot lands.",
      "core.tile.more": "View all",
      "core.tile.moreFor": "View all: {name}",
      "core.tile.failed": "This tile could not be shown. Reload the page to try again.",
      "core.pulse.line": "{items} new stories · {repos} tracked repositories",
      "core.pulse.leaderLabel": "Biggest gain: {name}",
      "core.rising.metaPost": "stars in 7 days",
      "core.releases.empty": "No releases yet today.",
      "core.lang.chartTitle": "Stars gained this week by language",
      "core.lang.leader": "{lang} took {share} of this week's star gains.",
      "core.lang.original": "Original language: {lang}",
      "core.digest.none": "Today's digest is not out yet.",
      "core.digest.counts": "{stories} stories · {repos} repositories · {releases} releases",
      "core.digest.ctaShort": "Read now",
      "core.vi.empty": "No Vietnamese posts yet today.",
      "core.vi.count": "{items} posts today from {feeds} sources",
      "core.vi.feeds": "Sources we follow",
      "core.vi.perDay": "{n}/day",
      "core.saved.empty": "Save repositories from the rankings to follow them here.",
      "core.saved.browse": "Open the rankings",
      "core.saved.more": "and {n} more",
      "core.live.waiting": "Waiting for the next snapshot. Rank changes show up here as they land.",
      "core.live.srUp": "up {n} places",
      "core.live.srDown": "down {n} places",
      "core.live.srSame": "rank unchanged",
      "core.home.morning": "Good morning, {name}",
      "core.home.noon": "Good afternoon, {name}",
      "core.home.afternoon": "Good afternoon, {name}",
      "core.home.evening": "Good evening, {name}",
      "core.home.board": "Your bento board",
      "core.home.editTools": "Layout editing tools",
      "core.home.editHint": "Drag a handle to reorder and a corner to resize. Keyboard: arrow keys on a handle or corner, Esc when done.",
      "core.home.presets": "Layout presets",
      "core.home.presetsHint": "Replaces the whole board; you can undo",
      "core.home.move": "Move",
      "core.home.resize": "Resize",
      "core.home.editOn": "Editing the layout. Press Esc when done.",
      "core.home.editOff": "Layout saved.",
      "core.home.moved": "Moved {name} to position {pos} of {total}.",
      "core.home.resized": "{name} is now {w} columns wide and {h} rows tall.",
      "core.home.removed": "Removed the {name} tile",
      "core.home.added": "Added the {name} tile.",
      "core.home.presetApplied": "Applied the {name} layout",
      "core.home.resetDone": "Layout reset to default",
      "core.home.undone": "Layout change undone.",
      "core.home.emptyTitle": "Your board is empty",
      "core.home.emptyText": "Add the tiles you want to see each morning, or start from a preset and adjust it.",
      "core.home.usePreset": "Use the full layout",
      "core.home.errorTitle": "Live updates are paused for now",
      "core.home.errorText": "The connection to the ranking stream dropped. Tiles show the figures last updated at {time}.",
      "core.preset.full": "Everything",
      "core.preset.balanced": "Balanced",
      "core.preset.repos-first": "Repositories first",
      "core.preset.news-first": "News first",
      "core.preset.minimal": "Minimal",
      "core.preset.vietnamese": "Vietnamese first",
      "core.gallery.title": "Add a tile",
      "core.gallery.lead": "Previews use your board's live data. Each tile changes what it shows to suit the size you give it.",
      "core.gallery.add": "Add",
      "core.gallery.addNamed": "Add the {name} tile",
      "core.gallery.onBoard": "On your board",
      "core.rank.period": "Period",
      "core.rank.methodLine": "Ranked by stars gained between our own daily snapshots, with unstars subtracted.",
      "core.rank.methodMore": "How it works",
      "core.rank.methodTitle": "How rankings work",
      "core.rank.m1": "Every day we snapshot the star count of each tracked repository; hot ones are snapshotted hourly.",
      "core.rank.m2": "Stars gained is the difference between two snapshots, so unstars count against a repository.",
      "core.rank.m3": "New repositories come from the GitHub Search API. GH Archive is only a hint and never feeds the score.",
      "core.rank.m4": "Growth is stars gained divided by the star count at the start of the period.",
      "core.rank.m5": "There are no paid placements: the order comes from the numbers alone.",
      "core.rank.allLangs": "All languages",
      "core.rank.searchPh": "Filter by name or topic",
      "core.rank.searchLabel": "Filter repositories in the rankings",
      "core.rank.caption": "Repositories ranked by stars gained",
      "core.rank.selectCol": "Select to compare",
      "core.rank.selectRow": "Select {name} to compare",
      "core.rank.new": "New",
      "core.rank.upBy": "Up {n} since the previous {period}",
      "core.rank.downBy": "Down {n} since the previous {period}",
      "core.rank.same": "Rank unchanged",
      "core.rank.trendLabel": "90-day star trend for {name}",
      "core.rank.noneTitle": "No repositories match",
      "core.rank.noneText": "Try removing the language filter or searching another word, such as a topic name.",
      "core.rank.clearFilters": "Clear filters",
      "core.rank.countAll": "{n} sample repositories",
      "core.rank.countSome": "{n} of {total} sample repositories",
      "core.rank.queued": "{n} updates waiting",
      "core.peek.trend": "Stars over the last 30 days for {name}",
      "core.peek.hint": "Open the repository for its full star history.",
      "core.cmp.bar": "Repositories selected to compare",
      "core.cmp.count": "{n} of {max} selected",
      "core.cmp.needTwo": "Select at least 2",
      "core.cmp.go": "Compare",
      "core.cmp.clear": "Clear",
      "core.cmp.cleared": "Selection cleared.",
      "core.cmp.max": "You can compare up to {max} repositories at once.",
      "core.save.added": "Saved {name}",
      "core.save.removed": "Removed {name} from saved",
      "core.save.signIn": "Sign in to save",
      "core.repo.notFound": "We could not find this repository",
      "core.repo.notFoundText": "We do not track {slug} yet, or the address has a typo. Try searching by name.",
      "core.repo.searchFor": "Search repositories",
      "core.repo.didYouMean": "Did you mean",
      "core.repo.compare": "Compare",
      "core.repo.openGithub": "Open on GitHub",
      "core.repo.githubBlocked": "The prototype does not open external links: {url}",
      "core.repo.rankBadge": "Weekly rank #{n} of {total} sample repositories",
      "core.repo.growthMeta": "Growth {p}",
      "core.repo.rankOf": "of {n} sample repositories",
      "core.repo.liveMeta": "live, updated {time}",
      "core.repo.range": "Period",
      "core.repo.measure": "Measure",
      "core.repo.total": "Total stars",
      "core.repo.gained": "Stars gained",
      "core.repo.totalStars": "Total stars",
      "core.repo.gainedSince": "Stars gained since the start",
      "core.repo.historyTitle": "Star history for {name}, {days} days",
      "core.repo.daily": "Stars gained per day",
      "core.repo.dailyTitle": "Stars gained per day for {name} over 30 days",
      "core.repo.dailySum": "{n} in 30 days",
      "core.repo.rankHistory": "Weekly rank history",
      "core.repo.weeklyRank": "Weekly rank",
      "core.repo.rankTitle": "Weekly rank of {name} over 30 days",
      "core.repo.bestRank": "Best #{n}",
      "core.repo.news": "Related news",
      "core.repo.noNews": "No stories mention this repository yet",
      "core.repo.noNewsText": "Related news appears when a story or release mentions the repository or its topics.",
      "core.repo.related": "Related repositories",
      "core.repo.noRelated": "No repositories share its topics yet",
      "core.cmpPage.lead": "Put up to four repositories side by side to see which one is growing faster.",
      "core.cmpPage.add": "Add repository",
      "core.cmpPage.addHint": "Sorted by stars gained this week",
      "core.cmpPage.added": "Added {name} to the comparison.",
      "core.cmpPage.removed": "Removed {name} from the comparison.",
      "core.cmpPage.unknown": "{n} repositories in the address were not found",
      "core.cmpPage.emptyTitle": "Choose repositories to compare",
      "core.cmpPage.emptyText": "Pick up to four from the rankings, or start with this week's top three.",
      "core.cmpPage.topThree": "This week's top three",
      "core.cmpPage.useSaved": "Use saved repositories",
      "core.cmpPage.chosen": "Repositories in the comparison",
      "core.cmpPage.addOne": "Add at least one more repository to compare.",
      "core.cmpPage.growth": "Growth",
      "core.cmpPage.scale": "Scale",
      "core.cmpPage.normalised": "Normalised",
      "core.cmpPage.absolute": "Absolute",
      "core.cmpPage.normNote": "Percent growth from each repository's star count at the start, so large and small ones compare fairly.",
      "core.cmpPage.absNote": "Stars gained since the start of the period.",
      "core.cmpPage.chartNorm": "Percent growth over {days} days",
      "core.cmpPage.chartAbs": "Stars gained over {days} days",
      "core.cmpPage.growthWeek": "7-day growth",
      "core.cmpPage.tableCaption": "Figures for the selected repositories",
      "core.cmpPage.metric": "Metric",
      "core.cmpPage.removeNamed": "Remove {name} from the comparison",
      "core.cmpPage.leader": "leads",
      "core.cmpPage.side": "Side by side",
      "core.item.source": "Source",
      "core.item.score": "Score",
      "core.item.scoreValue": "{points} points · {comments} comments",
      "core.item.repo": "Repository",
      "core.item.language": "Article language",
      "core.item.note": "Titles and excerpts stay in their original language. The full text lives only at the source.",
      "core.item.copy": "Copy link",
      "core.feed.scope": "Scope",
      "core.feed.forYou": "For you",
      "core.feed.all": "All",
      "core.feed.sumForYou": "For you, from your preferences: {list}.",
      "core.feed.sumForYouPlus": "For you, from your preferences: {list}; also filtered by {filters}.",
      "core.feed.sumForYouNone": "For you: no preferences yet.",
      "core.feed.sumAll": "All stories, no filters.",
      "core.feed.sumAllFiltered": "All stories, filtered by {filters}.",
      "core.feed.editPrefs": "Edit preferences",
      "core.feed.sourceCount": "{n} sources",
      "core.feed.noPrefsTitle": "You have not picked any topics yet",
      "core.feed.noPrefsText": "“For you” filters by the topics, sources and languages you choose in Preferences. You have not chosen any yet, so it has no stories; All still has every story.",
      "core.feed.noPrefsGuest": "“For you” filters by the topics, sources and languages you choose once you sign in. All has every story.",
      "core.feed.setPrefs": "Choose topics",
      "core.feed.showAll": "Show all",
      "core.feed.clear": "Clear filters",
      "core.feed.noneTitle": "No stories match",
      "core.feed.end": "That is all {n} stories from the last 24 hours.",
      "core.feed.newItems": "{n} new stories",
      "core.feed.readNamed": "Read the original: {title}",
      "core.feed.originalBlocked": "The prototype does not open external links. The original lives at {domain}.",
      "core.feed.itemGone": "This story is no longer in the feed.",
      "core.digest.archive": "Past editions",
      "core.digest.missingTitle": "No digest for this date",
      "core.digest.missingText": "No digest was published for “{date}”. Pick an edition from the list.",
      "core.digest.latest": "Read the latest edition",
      "core.digest.titleShort": "Digest {date}",
      "core.digest.title": "Digest for {date}",
      "core.digest.readTime": "About {n} min read",
      "core.digest.lead": "Worth your attention",
      "core.digest.repos": "Standout repositories by stars gained in 7 days",
      "core.digest.repoGainUnit": "stars in 7 days",
      "core.digest.stories": "Today's stories",
      "core.digest.readAt": "Read at {domain}",
      "core.digest.older": "Previous edition",
      "core.digest.newer": "Next edition",
      "core.digest.nav": "Move between editions",
      "core.digest.navTop": "Jump between editions",
      "core.digest.sampleNote": "Sample digest: every edition is composed from the prototype's sample data.",
      "core.search.lead": "Search repositories, news and digests at once. Accents are optional.",
      "core.search.label": "Search AriadnevFeed",
      "core.search.placeholder": "For example: rust, uuid v7, tiếng Việt",
      "core.search.results": "Search results",
      "core.search.keys": "Up and down arrows to move, Enter to open, Esc to clear.",
      "core.search.filter": "Result type",
      "core.search.type.all": "All",
      "core.search.type.repos": "Repositories",
      "core.search.type.news": "News",
      "core.search.type.digests": "Digests",
      "core.search.group.repos": "Repositories",
      "core.search.group.news": "News",
      "core.search.group.digests": "Digests",
      "core.search.showAll": "Show all {n} results",
      "core.search.statusSome": "{n} results",
      "core.search.statusNone": "No results",
      "core.search.recent": "Recent searches",
      "core.search.clearRecent": "Clear history",
      "core.search.try": "Try",
      "core.search.tryList": "rust|.NET|postgres|Vietnamese|agents|release",
      "core.search.trending": "Rising fast today",
      "core.search.noneTitle": "Nothing found for “{q}”",
      "core.search.noneText": "Check the spelling, try a shorter word or a topic name, or browse the rankings and the feed.",
      "core.search.noneInType": "Nothing in this group, but there are {n} results in the others.",
      "core.search.searchAll": "Search everything",
      "core.search.clear": "Clear the search",
      "core.error.title": "We could not load this",
      "core.error.text": "Something went wrong while loading this content. Try again in a moment.",
      "core.error.rankings": "The rankings did not load. The latest snapshot is safe; try again in a moment.",
      "core.error.repo": "This repository's figures did not load. Try again in a moment.",
      "core.error.compare": "The comparison data did not load. Try again in a moment.",
      "core.error.feed": "The feed did not load. Sources are still being collected; try again in a moment.",
      "core.error.digest": "This edition did not load. Try again in a moment.",
      "core.error.search": "Search is briefly unavailable. Try again in a moment.",
      "core.error.home": "The bento board could not be built. Reload the page to try again.",
      "core.cmd.editHome": "Edit the home layout",
      "core.cmd.rankDay": "Today's rankings",
      "core.cmd.rankWeek": "This week's rankings",
      "core.cmd.rankMonth": "This month's rankings",
      "core.cmd.compareSelected": "Compare the selected repositories",
      "core.cmd.compareNone": "Select at least 2 repositories in the rankings to compare.",
      "core.cmd.feedForYou": "Stories for you",
      "core.cmd.feedVi": "Show only Vietnamese stories",
      "core.cmd.digestPrev": "Read yesterday's digest",
      "core.cmd.repoTop": "Open today's fastest-growing repository"
    }
  });
})();
