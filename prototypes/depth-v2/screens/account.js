/*
 * Account area of the AriadnevFeed "Depth v2" prototype: everything a signed-in
 * member owns. Sample-data design prototype; never product code.
 *
 * Routes (layout "app", access "member"):
 *   #saved  #collections  #collection-<id>  #import-stars
 *   #account  #account-prefs  #account-keys  #account-ai  #account-privacy  #notifications
 *
 * Shared store keys, coordinated with the other screen modules:
 *   saved        array of repository ids (the repository page toggles it)
 *   collections  array of { id, name, description, repoIds, updatedAt, color, visibility, shareId }
 *   prefs        { topics, languages, sources } default feed filters (core seeds the sample
 *                member's at boot and sign-in; onboarding writes a new member's)
 *   consent      { granted, version, at, purposes? } personalisation consent (onboarding writes it).
 *                Purpose ids come from AVX.consentTerms; older ids are migrated on read.
 *   notif-read   ids of read notifications (shared with the top-bar popover)
 * Keys owned here start with "acct-"; per-person ones are scoped by the session user id.
 *
 * Loading: the foundation adds this file for members and admins, possibly after the first
 * route render. Strings are added before routes, so a late registration renders translated,
 * and a second copy of the file returns at once.
 *
 * Prototype states: add ?demo=loading, ?demo=error or ?demo=empty to any route here.
 * Deep links: ?new=1 (collections, account-keys), ?focus=<section> (account pages).
 */
(function () {
  "use strict";
  const A = window.AVApp;
  if (!A || window.AVAccountArea) return;
  window.AVAccountArea = true;
  const AV = window.AV || {};
  const AVX = window.AVX || {};
  const h = A.h, t = A.t, ui = A.ui, fmt = A.fmt, charts = A.charts, store = A.store;
  const T = function (key, vars) { return t("acc." + key, vars); };
  const NOW = AVX.now || Date.parse("2026-11-23T08:30:00+07:00");
  const DAY = 86400000;
  const TZ = "Asia/Ho_Chi_Minh";

  /* ================= Area sample data (SAMPLE DATA, invented for the prototype) ================= */
  // Devices use the documentation IP range 203.0.113.0/24. Counts are invented.
  const SAMPLE = {
    sessions: [
      { id: "s-1", browser: "Chrome", os: "macOS", device: "monitor", city: { vi: "TP. Hồ Chí Minh", en: "Ho Chi Minh City" }, ip: "203.0.113.24", minutesAgo: 0, current: true },
      { id: "s-2", browser: "Safari", os: "iOS", device: "smartphone", city: { vi: "TP. Hồ Chí Minh", en: "Ho Chi Minh City" }, ip: "203.0.113.57", minutesAgo: 130 },
      { id: "s-3", browser: "Firefox", os: "Ubuntu", device: "monitor", city: { vi: "Đà Nẵng", en: "Da Nang" }, ip: "203.0.113.91", minutesAgo: 60 * 24 * 3 },
      { id: "s-4", browser: "AriadnevFeed PWA", os: "Android", device: "smartphone", city: { vi: "Hà Nội", en: "Hanoi" }, ip: "203.0.113.130", minutesAgo: 60 * 24 * 12 }
    ],
    // The member's GitHub stars: the tracked sample repositories plus invented untracked ones.
    stars: { untracked: 52, archived: 11, unavailable: 7, perPage: 30 },
    // Stories and repositories opened since the current consent was granted (the one thing consent records).
    behaviour: { opened: 1284 },
    // The sample member's own feed choices, as core seeds them; used only without core seeding.
    prefs: { topics: ["ai", "dotnet", "frontend"], languages: ["vi", "en"], sources: ["hn", "rss", "release"] },
    // Archived summaries of earlier personalisation terms, so the consent history can say what each
    // recorded grant covered. Only the purposes were kept when 2026-09 replaced 2026-04. The receipt
    // is the one the 2026-04 withdrawal in AVX.consent.history produced.
    archivedTerms: {
      "2026-04": {
        replacedBy: "2026-09",
        purposes: [
          { id: "ranking-personalisation", label: { vi: "Sắp xếp repo trên trang chủ theo mức quan tâm của bạn", en: "Order repositories on your home by your interests" } },
          { id: "digest-personalisation", label: { vi: "Chọn tin cho bản tin gửi bạn", en: "Pick stories for the digest sent to you" } }
        ],
        receipts: (function () {
          const w = ((AVX.consent && AVX.consent.history) || []).find(function (x) { return x.action === "withdrawn" && x.termsVersion === "2026-04"; });
          if (!w) return [];
          return [{ id: "DR-" + w.at.slice(0, 10).replace(/-/g, "") + "-K7Q2", at: w.at, version: "2026-04", opened: 846,
            purposes: ["ranking-personalisation", "digest-personalisation"], kept: ["topic-preferences", "saved-repos"] }];
        })()
      }
    },
    models: {
      anthropic: ["Claude Sonnet", "Claude Haiku", "Claude Opus"],
      openai: ["GPT-4.1 mini", "GPT-4.1"],
      gemini: ["Gemini Flash", "Gemini Pro"]
    },
    keyPrefix: { anthropic: "sk-ant-", openai: "sk-", gemini: "AIza", openrouter: "sk-or-" },
    latency: { anthropic: 640, openai: 520, gemini: 710, openrouter: 880, "openai-compatible": 1340 },
    reservedHandles: ["admin", "ariadnev", "support", "root"]
  };
  const NOTIF_TYPES = ["rank", "release", "digest", "key", "security", "system"];
  // Type is told by icon and label; colour is kept for change and status.
  const NOTIF_ICON = { rank: "trending-up", release: "package", digest: "book-open", key: "key", security: "shield", system: "info" };
  const AI_FEATURES = ["summaries", "explain", "digestqa"];
  const DIGEST_TIMES = ["05:00", "05:30", "06:00", "06:30", "07:00", "07:30", "08:00", "08:30", "09:00", "10:00", "12:00", "17:00", "20:00"];
  const TIMEZONES = [
    { id: "Asia/Saigon", iana: "Asia/Ho_Chi_Minh" }, { id: "Asia/Bangkok", iana: "Asia/Bangkok" },
    { id: "Asia/Singapore", iana: "Asia/Singapore" }, { id: "Asia/Tokyo", iana: "Asia/Tokyo" },
    { id: "Europe/Berlin", iana: "Europe/Berlin" }, { id: "Europe/London", iana: "Europe/London" },
    { id: "America/New_York", iana: "America/New_York" }, { id: "America/Los_Angeles", iana: "America/Los_Angeles" },
    { id: "UTC", iana: "UTC" }
  ];

  /* ================= Generic helpers ================= */
  const PR = {};
  function plural(key, n, vars) {
    const loc = A.locale === "vi" ? "vi-VN" : "en-US";
    const pr = PR[loc] || (PR[loc] = new Intl.PluralRules(loc));
    return T(key + "." + (pr.select(n) === "one" ? "one" : "other"), Object.assign({ count: fmt.number(n) }, vars || {}));
  }
  function nowIso() { return A.now().toISOString(); }
  function randId(len, alphabet) {
    const abc = alphabet || "abcdefghijklmnopqrstuvwxyz0123456789";
    const buf = new Uint32Array(len);
    try { crypto.getRandomValues(buf); } catch (e) { for (let i = 0; i < len; i++) buf[i] = Math.floor(Math.random() * 4294967296); }
    let out = "";
    for (let i = 0; i < len; i++) out += abc[buf[i] % abc.length];
    return out;
  }
  function norm(s) {
    return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
  }
  function repoById(id) { return (AV.repos || []).find(function (r) { return r.id === id; }) || null; }
  function repoHref(id) { return A.href("repo-" + A.repoSlug(id)); }
  function repoLink(id, cls) { return h("a", { class: "acc-repo-link t-repo" + (cls ? " " + cls : ""), href: repoHref(id), title: id, "data-focus-key": "acc-repo-" + A.repoSlug(id) }, id); }
  // Colour carries one meaning here: lime is an increase, rose a decrease. Languages stay neutral.
  // A foundation with AVApp.colors.change already maps languages to 0; an older one is overridden.
  function hasChangeColors() { return !!(A.colors && typeof A.colors.change === "function"); }
  function langTone(lang) { return hasChangeColors() ? A.colors.language(lang) : 0; }
  function changeDir(n) { return hasChangeColors() ? A.colors.change(n) : (n > 0 ? "up" : n < 0 ? "down" : "flat"); }
  function changeIndex(n) { return { up: 2, down: 4 }[changeDir(n)] || null; }
  function changeVar(n) { return { up: "var(--pos)", down: "var(--neg)" }[changeDir(n)] || "var(--fg-3)"; }
  function langBadge(lang) { return ui.badge(lang, langTone(lang), { dot: true }); }
  function dayLabels(n) { const out = []; for (let i = n - 1; i >= 0; i--) out.push(fmt.date(NOW - i * DAY, "day")); return out; }
  function gains(repo, n) {
    const s = (repo.history || []).slice(-(n + 1));
    const out = [];
    for (let i = 1; i < s.length; i++) out.push(Math.max(0, s[i] - s[i - 1]));
    while (out.length < n) out.unshift(0);
    return out;
  }
  function initialsOf(name) {
    const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "?";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  function downloadFile(name, text, type) {
    const url = URL.createObjectURL(new Blob([text], { type: type || "application/json" }));
    const a = h("a", { href: url, download: name, hidden: true });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }
  function busy(btn, on) {
    if (!btn) return;
    if (on) btn.setAttribute("aria-busy", "true"); else btn.removeAttribute("aria-busy");
    btn.disabled = !!on;
  }
  // Motion durations come from the tokens, so the in-app and OS reduce-motion settings apply.
  function dur(name) { const v = A.token(name) || "0ms"; return v.indexOf("ms") > -1 ? parseFloat(v) : parseFloat(v) * 1000; }
  function later(ms, fn) { return setTimeout(fn, A.motion.reduced() ? Math.min(ms, 260) : ms); }
  function dialogButton(p, index) {
    const btns = p.el.querySelectorAll(".dialog__footer .btn");
    return index == null ? btns[btns.length - 1] : btns[index];
  }
  // Relative time placed inside a sentence. Vietnamese Intl output can start with a capital
  // ("Hôm qua"), which reads wrong mid-sentence, so only Vietnamese is lowered, by its own rules.
  // English output is already lower case. Standalone times use fmt.relative directly.
  function relIn(x) {
    const v = fmt.relative(x);
    return A.locale === "vi" ? v.replace(/^\p{Lu}/u, function (c) { return c.toLocaleLowerCase("vi"); }) : v;
  }
  function bytes(n) { return n < 1024 ? fmt.unit(n, "byte") : fmt.unit(n / 1024, "kilobyte"); }
  function starsNode(n) {
    return h("span", { class: "acc-stars t-num" }, ui.icon("star", 13), fmt.compact(n), h("span", { class: "sr-only" }, " " + T("starsWord")));
  }
  function canFocus(el) { return !!(el && el.isConnected && !el.disabled && el.getClientRects().length); }
  // After an async step (a dialog closing, a simulated request) left focus nowhere, move it to the
  // first of the given ids that is present, enabled and visible. The screen heading counts as
  // nowhere: the foundation parks focus there when the control it restored to is gone.
  function refocus(id, fallbackId) {
    setTimeout(function () {
      const a = document.activeElement;
      const parked = a && a.tagName === "H1" && !!a.closest(".screen");
      if (a && a !== document.body && a.isConnected && !parked) return;
      const el = [id, fallbackId].map(function (x) { return x ? document.getElementById(x) : null; }).find(canFocus);
      if (el) el.focus();
    }, 0);
  }
  // Rebuild a region and keep keyboard focus on the equivalent control, matched by data-focus-key
  // and then by id. Uses the foundation's AVApp.ui.keepFocus when it is there.
  function keep(fn) {
    if (A.ui.keepFocus) { A.ui.keepFocus(fn); return; }
    const a = document.activeElement;
    const keyed = a && a.closest ? a.closest("[data-focus-key]") : null;
    const key = keyed ? keyed.getAttribute("data-focus-key") : null;
    const id = a && a.id;
    fn();
    if (!a || a === document.body || a.isConnected) return;
    let next = key ? document.querySelector('[data-focus-key="' + CSS.escape(key) + '"]') : null;
    if (!next && id) next = document.getElementById(id);
    if (next && !next.matches("button, input, select, textarea, a[href], [tabindex]")) next = next.querySelector("button, input, select, textarea, a[href], [tabindex]");
    if (canFocus(next)) next.focus({ preventScroll: true });
  }
  // Menu items run after the menu has closed without restoring focus. Hand focus back to the menu
  // button first, so a dialog opened from an item returns focus there when it closes.
  function menuFrom(anchor, items, opts) {
    ui.menu(anchor, items.map(function (it) {
      if (!it.run) return it;
      return Object.assign({}, it, { run: function (e) { if (anchor.isConnected) anchor.focus({ preventScroll: true }); it.run(e); } });
    }), opts);
  }

  // A labelled field whose error can be set and cleared without rebuilding the input.
  function fieldBox(o) {
    const host = h("div", { class: "acc-fieldbox" });
    const inner = function () {
      const c = o.input;
      return c && c.matches && c.matches("input, select, textarea") ? c : (c && c.querySelector ? c.querySelector("input, select, textarea") : null);
    };
    function set(err, help) {
      const el = inner();
      if (el) { el.removeAttribute("aria-invalid"); el.removeAttribute("aria-describedby"); }
      host.replaceChildren(ui.field(Object.assign({}, o, { error: err || null, help: help != null ? help : o.help })));
    }
    set(null);
    return { el: host, set: set, input: inner };
  }
  function checkRow(input, label, help) {
    return h("label", { class: "check acc-check" }, input, h("span", { class: "check__text" },
      h("span", { class: "check__label" }, label), help ? h("span", { class: "check__help" }, help) : null));
  }
  function hitCheckbox(label, checked, onChange, focusKey) {
    const cb = h("input", { type: "checkbox", class: "checkbox", "aria-label": label, "data-focus-key": focusKey || null });
    cb.checked = !!checked;
    if (onChange) cb.addEventListener("change", function () { onChange(cb.checked); });
    return h("label", { class: "acc-hit" }, cb);
  }

  /* ================= Store: shared keys ================= */
  function getSaved() {
    let v = store.get("saved", null);
    if (!Array.isArray(v)) { v = (AVX.saved || []).map(function (s) { return s.repoId; }); store.set("saved", v); }
    return v.filter(function (id) { return typeof id === "string"; });
  }
  function seedSavedAt(id) { const s = (AVX.saved || []).find(function (x) { return x.repoId === id; }); return s ? s.savedAt : null; }
  function stampSaved(ids) {
    const m = store.get("acct-saved-at", {});
    let changed = false;
    ids.forEach(function (id) {
      if (m[id] === "removed" || (!m[id] && !seedSavedAt(id))) { m[id] = nowIso(); changed = true; }
    });
    if (changed) store.set("acct-saved-at", m);
  }
  function savedAt(id) {
    const m = store.get("acct-saved-at", {});
    return (m[id] && m[id] !== "removed") ? m[id] : (seedSavedAt(id) || nowIso());
  }
  function addSaved(ids) {
    const cur = getSaved();
    const m = store.get("acct-saved-at", {});
    let added = 0;
    ids.forEach(function (id) { if (cur.indexOf(id) < 0) { cur.push(id); m[id] = nowIso(); added++; } });
    store.set("saved", cur);
    store.set("acct-saved-at", m);
    return added;
  }
  function removeSaved(ids) {
    const before = getSaved();
    const m = store.get("acct-saved-at", {});
    const removed = ids.map(function (id) { return { id: id, index: before.indexOf(id), at: m[id] }; }).filter(function (x) { return x.index >= 0; });
    removed.forEach(function (x) { m[x.id] = "removed"; });
    store.set("saved", before.filter(function (id) { return ids.indexOf(id) < 0; }));
    store.set("acct-saved-at", m);
    return function undo() {
      const cur = getSaved();
      const mm = store.get("acct-saved-at", {});
      removed.slice().sort(function (a, b) { return a.index - b.index; }).forEach(function (x) {
        if (cur.indexOf(x.id) < 0) cur.splice(Math.min(x.index, cur.length), 0, x.id);
        if (x.at) mm[x.id] = x.at; else delete mm[x.id];
      });
      store.set("saved", cur);
      store.set("acct-saved-at", mm);
    };
  }

  function normalizeColl(c) {
    return {
      id: String(c.id), name: String(c.name || ""), description: String(c.description || ""),
      repoIds: Array.isArray(c.repoIds) ? c.repoIds.filter(function (x) { return typeof x === "string"; }) : [],
      updatedAt: c.updatedAt || nowIso(), color: [1, 2, 3, 4, 5].indexOf(c.color) >= 0 ? c.color : 1,
      visibility: c.visibility === "public" ? "public" : "private", shareId: c.shareId || null
    };
  }
  function getCollections() {
    let v = store.get("collections", null);
    if (!Array.isArray(v)) {
      v = (AVX.collections || []).map(function (c) {
        return normalizeColl(Object.assign({}, c, { shareId: c.visibility === "public" ? randId(10) : null }));
      });
      store.set("collections", v);
    }
    return v.filter(function (c) { return c && c.id; }).map(normalizeColl);
  }
  function setCollections(list) { store.set("collections", list); }
  function collectionById(id) { return getCollections().find(function (c) { return c.id === id; }) || null; }
  function updateCollection(id, fn) {
    const list = getCollections();
    const c = list.find(function (x) { return x.id === id; });
    if (!c) return null;
    fn(c);
    c.updatedAt = nowIso();
    setCollections(list);
    return c;
  }

  function arr(v) { return Array.isArray(v) ? v.slice() : []; }
  // The routes where a new member makes these choices themselves (onboarding reads "prefs" to prefill).
  const WAY_IN = ["sign-up", "check-email", "onboarding"];
  // The sample member's own choices are seeded by core: at boot and on sign-in, before the route
  // renders and outside the way-in routes, core writes "prefs" when it is absent, and this module
  // loads right after either step. So a signed-in member without "prefs" at that moment means a
  // core without that step; only then does this module seed them itself (fallbackSeed), so the
  // feed's "For you" view, these preferences and the privacy page still read the same choices.
  let fallbackSeed = false;
  function prefsMissing() {
    if (store.get("prefs", null) != null || !A.session.user || A.session.role === "guest") return false;
    return !(A.route && WAY_IN.indexOf(A.route.name) >= 0);
  }
  function seedPrefs() {
    if (!fallbackSeed || !prefsMissing()) return false;
    store.set("prefs", { topics: SAMPLE.prefs.topics.slice(), languages: SAMPLE.prefs.languages.slice(), sources: SAMPLE.prefs.sources.slice() });
    return true;
  }
  function getPrefs() {
    seedPrefs();
    const p = store.get("prefs", null) || {};
    return Object.assign({}, p, { topics: arr(p.topics), languages: arr(p.languages), sources: arr(p.sources) });
  }
  /* ================= Consent terms: AVX.consentTerms is the one definition ================= */
  // Purposes, data recorded with consent, choices kept without it, unaffected areas, version and the
  // withdraw note are rendered from it, as onboarding and the landing page do, so the record a member
  // agreed to reads the same everywhere.
  const LEGACY_PURPOSES = { "ranking-personalisation": "home-order", "digest-personalisation": "digest-selection" };
  function terms() {
    const tm = AVX.consentTerms || {};
    return {
      version: tm.version || (AVX.consent && AVX.consent.currentTermsVersion) || "2026-09",
      purposes: tm.purposes || [], dataCollected: tm.dataCollected || [], notAffected: tm.notAffected || [],
      choicesKept: tm.choicesKept || [], choicesNote: tm.choicesNote || null,
      withoutConsent: tm.withoutConsent || null, withConsent: tm.withConsent || null, withdraw: tm.withdraw || null
    };
  }
  function currentTerms() { return terms().version; }
  function allPurposes() { return terms().purposes.map(function (p) { return p.id; }); }
  function allData() { return terms().dataCollected.map(function (d) { return d.id; }); }
  // Known purpose ids in terms order; ids written by older builds are mapped to their successors.
  function purposeIds(list) {
    const want = (Array.isArray(list) ? list : []).map(function (id) { return LEGACY_PURPOSES[id] || id; });
    return allPurposes().filter(function (id) { return want.indexOf(id) >= 0; });
  }
  // Data ids the current terms record with consent. Older builds also listed saved repositories and
  // topic choices here; those are the member's own choices now (choicesKept) and are dropped.
  function dataIds(list) {
    const want = Array.isArray(list) ? list : [];
    return allData().filter(function (id) { return want.indexOf(id) >= 0; });
  }
  function purposeLabel(id) { const p = terms().purposes.find(function (x) { return x.id === id; }); return p ? A.loc(p.label) : id; }
  // The archived summary of an earlier terms version (sample data above), or null.
  function archivedTerms(version) { return version && version !== currentTerms() ? (SAMPLE.archivedTerms[version] || null) : null; }
  function purposeLabelFor(version, id) {
    const a = archivedTerms(version);
    const p = a && a.purposes.find(function (x) { return x.id === id; });
    return p ? A.loc(p.label) : purposeLabel(id);
  }
  function sameList(a, b) { return a.length === b.length && a.every(function (x, i) { return x === b[i]; }); }
  // Brings a stored consent record, history entry or receipt up to the current model in place.
  // Returns true when something changed.
  function migrateRecord(o) {
    if (!o || typeof o !== "object") return false;
    let changed = false;
    if (Array.isArray(o.purposes) && !archivedTerms(o.version)) {
      const m = purposeIds(o.purposes);
      if (!sameList(m, o.purposes)) { o.purposes = m; changed = true; }
    }
    if (Array.isArray(o.dataCollected)) {
      const d = dataIds(o.dataCollected);
      if (!sameList(d, o.dataCollected)) { o.dataCollected = d; changed = true; }
    }
    // Receipts from older builds also counted topic interest scores, which the terms no longer record.
    if (o.topics != null && o.opened != null) { delete o.topics; changed = true; }
    return changed;
  }
  function getConsent() {
    let c = store.get("consent", null);
    if (!c || typeof c !== "object") {
      const p = (AVX.consent && AVX.consent.personalisation) || {};
      c = { granted: !!p.granted, version: p.termsVersion || currentTerms(), at: p.grantedAt || nowIso(),
        purposes: p.granted ? purposeIds(p.purposes || allPurposes()) : [], dataCollected: p.granted ? dataIds(p.dataCollected || allData()) : [] };
      store.set("consent", c);
    } else if (migrateRecord(c)) {
      store.set("consent", c);
    }
    const granted = !!c.granted;
    // A record without purposes or data (onboarding writes { granted, version, at, purposes }) covers
    // everything its terms list.
    const purposes = !granted ? [] : (Array.isArray(c.purposes) && c.purposes.length ? c.purposes.slice() : allPurposes());
    const data = !granted ? [] : (Array.isArray(c.dataCollected) && c.dataCollected.length ? c.dataCollected.slice() : allData());
    return { granted: granted, version: c.version || currentTerms(), at: c.at || nowIso(), purposes: purposes, dataCollected: data };
  }
  function consentRecord(granted, version, at, purposes) {
    return { granted: granted, version: version, at: at, purposes: purposes, dataCollected: granted ? allData() : [] };
  }

  /* ================= Store: per-person keys ================= */
  function me() { return A.session.user || { id: "guest", name: "", handle: "", email: "", provider: "email", color: 1 }; }
  function ukey(name) { return "acct-" + me().id + "-" + name; }
  function uget(name, seed) {
    let v = store.get(ukey(name), null);
    if (v == null) { v = seed(); store.set(ukey(name), v); }
    return v;
  }
  function uset(name, v) { store.set(ukey(name), v); }
  function getProfile() {
    return uget("profile", function () { const u = me(); return { name: u.name, handle: u.handle, email: u.email, color: u.color || 1, pendingEmail: null }; });
  }
  function getProviders() {
    return uget("providers", function () {
      const u = me();
      const since = u.joined ? u.joined + "T09:00:00+07:00" : nowIso();
      return [
        { id: "github", connected: u.provider === "github", account: u.provider === "github" ? "@" + u.handle : null, since: since },
        { id: "google", connected: u.provider === "google", account: u.provider === "google" ? u.email : null, since: since },
        { id: "email", connected: true, account: u.email, since: since }
      ];
    });
  }
  function getSessions() { return uget("sessions", function () { return SAMPLE.sessions.map(function (s) { return Object.assign({}, s); }); }); }
  function getNotify() {
    return uget("notify", function () {
      return {
        digest: { enabled: true, time: "07:00", tz: "Asia/Saigon" },
        cats: {
          rank: { app: true, email: false }, release: { app: true, email: true }, digest: { app: true, email: true },
          key: { app: true, email: true }, security: { app: true, email: true }, system: { app: true, email: false }
        }
      };
    });
  }
  function getKeys() {
    return uget("keys", function () {
      return (AVX.apiKeys || []).filter(function (k) { return k.owner === me().id; }).map(function (k) {
        return { id: k.id, name: k.name, masked: k.masked, created: k.created, lastUsed: k.lastUsed, scopes: k.scopes.slice(), status: k.status,
          limitPerDay: k.limitPerDay, used24h: k.used24h, usage30d: k.usage30d.slice(), expires: null, revokedAt: k.status === "revoked" ? k.lastUsed : null };
      });
    });
  }
  function getAi() {
    return uget("ai", function () {
      const isOwner = me().id === "u-01";
      return (AVX.aiProviders || []).map(function (p) {
        const base = { id: p.id, name: p.name, configured: false, status: "not-set", keyMasked: null, model: null, lastVerified: null, baseUrl: null, isDefault: false, lastError: null };
        return isOwner ? Object.assign(base, p) : base;
      });
    });
  }
  function getAiFeatures() { return uget("ai-features", function () { return { summaries: "default", explain: "default", digestqa: "off" }; }); }
  // The withdrawal receipt the archive holds for a seeded history entry (matched by version and time).
  function archivedReceipt(x) {
    const a = archivedTerms(x.version);
    return a && x.action === "withdrawn" ? (a.receipts || []).find(function (r) { return r.at === x.at; }) || null : null;
  }
  function getConsentHistory() {
    const list = uget("consent-history", function () {
      return ((AVX.consent && AVX.consent.history) || []).map(function (x) {
        const e = { action: x.action, version: x.termsVersion, at: x.at, receipt: null, purposes: Array.isArray(x.purposes) ? x.purposes.slice() : null };
        const r = archivedReceipt(e);
        if (r) e.receipt = Object.assign({}, r, { purposes: r.purposes.slice() });
        return e;
      });
    });
    let changed = false;
    list.forEach(function (x) {
      // History stored by an earlier build has no receipt for the archived withdrawal.
      if (!x.receipt) { const r = archivedReceipt(x); if (r) { x.receipt = Object.assign({}, r, { purposes: r.purposes.slice() }); changed = true; } }
      if (migrateRecord(x)) changed = true;
      if (migrateRecord(x.receipt)) changed = true;
    });
    if (changed) uset("consent-history", list);
    return list;
  }
  // Purposes of a history entry, as labels: entries of the current terms cover what they list (all
  // purposes when they list none); entries of an archived version read the archive's summary.
  // null when no summary of that version exists.
  function entryPurposeLabels(x) {
    const a = archivedTerms(x.version);
    if (a) return a.purposes.map(function (p) { return A.loc(p.label); });
    if (x.version !== currentTerms()) return null;
    return (Array.isArray(x.purposes) && x.purposes.length ? x.purposes : allPurposes()).map(purposeLabel);
  }
  function entryPurposeIds(x) {
    const a = archivedTerms(x.version);
    if (a) return a.purposes.map(function (p) { return p.id; });
    return Array.isArray(x.purposes) && x.purposes.length ? x.purposes : (x.version === currentTerms() ? allPurposes() : null);
  }

  /* ================= Shared notifications state (same key as the top-bar popover) ================= */
  function readIds() { return store.get("notif-read", []); }
  function isRead(n) { return !!n.read || readIds().indexOf(n.id) >= 0; }
  function unreadCount() { return (AVX.notifications || []).filter(function (n) { return !isRead(n); }).length; }
  function markRead(ids) {
    const set = readIds();
    ids.forEach(function (id) { if (set.indexOf(id) < 0) set.push(id); });
    store.set("notif-read", set);
    syncBell();
  }
  // The top-bar bell belongs to the foundation: AVApp.notifications.refresh() rebuilds it from
  // "notif-read". An older foundation without it gets its markup mirrored here.
  function syncBell() {
    const n = unreadCount();
    if (A.notifications && typeof A.notifications.refresh === "function") A.notifications.refresh();
    else document.querySelectorAll(".topbar .bell").forEach(function (bell) {
      bell.classList.toggle("icon-dot", n > 0);
      const label = n ? t("a11y.notificationsUnread", { count: n }) : t("a11y.notifications");
      bell.setAttribute("aria-label", label);
      bell.setAttribute("data-tooltip", label);
    });
    document.querySelectorAll(".acc-subnav [data-unread]").forEach(function (el) {
      el.textContent = fmt.number(n);
      el.hidden = n === 0;
    });
    document.querySelectorAll(".acc-subnav [data-unread-sr]").forEach(function (el) { el.hidden = n === 0; });
  }

  /* ================= Page scaffolding ================= */
  const seen = {};
  function demoOf(ctx) { const d = ctx.query.demo; return d === "loading" || d === "error" || d === "empty" ? d : null; }
  // Skeleton on the first visit of a route in this page session, then content.
  function load(ctx, host, shape, build) {
    const d = demoOf(ctx);
    if (d === "loading") { ui.skeleton(host, shape); return; }
    if (d === "error") { host.replaceChildren(errorBlock(ctx)); return; }
    const done = function () { host.replaceChildren(); const n = build(); if (n) host.appendChild(n); };
    if (seen[ctx.id]) { done(); return; }
    seen[ctx.id] = true;
    const finish = ui.skeleton(host, shape);
    const timer = setTimeout(function () { if (!host.isConnected) return; finish(); done(); }, 420);
    ctx.cleanup(function () { clearTimeout(timer); });
  }
  function errorBlock(ctx) {
    return h("div", { class: "card" }, ui.empty({
      icon: "alert-circle", headingLevel: "h2", title: T("error.title"), text: T("error.text"),
      actions: [ui.button({ label: T("error.retry"), variant: "primary", icon: "refresh", onClick: function () {
        const q = Object.assign({}, ctx.query); delete q.demo;
        A.navigate(ctx.name, q, { replace: true });
      } })]
    }));
  }
  // The header is rebuilt only with the whole screen, in the same shape, so one key on it lets a
  // locale switch return focus to the same crumb or action by position.
  function header(o) {
    return h("header", { class: "page-header acc-head", "data-focus-key": "acc-head" },
      h("div", { class: "page-header__text" },
        o.crumbs || null,
        // tabindex up front: the router adds it when it focuses the heading, and a fixed shape keeps
        // the header's positions stable for the focus key above.
        h("h1", { class: "t-h1 acc-title", tabindex: "-1" }, o.title),
        o.lead ? (typeof o.lead === "string" ? h("p", { class: "t-lead" }, o.lead) : o.lead) : null,
        o.meta || null),
      o.actions && o.actions.length ? h("div", { class: "page-header__actions" }, o.actions) : null);
  }
  const ACCOUNT_NAV = [
    ["account", "user", "nav.account"], ["account-prefs", "sliders", "nav.prefs"], ["account-keys", "key", "nav.apiKeys"],
    ["account-ai", "sparkles", "nav.ai"], ["account-privacy", "shield", "nav.privacy"], ["notifications", "bell", "nav.notifications"]
  ];
  function accountNav(active) {
    const unread = unreadCount();
    // On narrow screens the strip scrolls; bring the current page's tab into view.
    requestAnimationFrame(function () {
      const strip = document.querySelector(".acc-subnav .tabs");
      const cur = strip && strip.querySelector('[aria-current="page"]');
      if (!cur || strip.scrollWidth <= strip.clientWidth) return;
      const left = cur.getBoundingClientRect().left - strip.getBoundingClientRect().left + strip.scrollLeft;
      strip.scrollLeft = left - (strip.clientWidth - cur.offsetWidth) / 2;
    });
    return h("nav", { class: "acc-subnav", "aria-label": T("nav.label") },
      h("div", { class: "tabs" }, ACCOUNT_NAV.map(function (n) {
        return h("a", { class: "tab", href: A.href(n[0]), "aria-current": n[0] === active ? "page" : null, "data-focus-key": "acc-nav-" + n[0] },
          A.ui.icon(n[1], 16), h("span", null, t(n[2])),
          n[0] === "notifications" ? h("span", { class: "count", "data-unread": "", hidden: unread === 0 }, fmt.number(unread)) : null,
          n[0] === "notifications" ? h("span", { class: "sr-only", "data-unread-sr": "", hidden: unread === 0 }, " " + T("nav.unreadSr")) : null);
      })));
  }
  let headSeq = 0;
  function panel(o) {
    const hid = o.id ? "acc-sec-" + o.id + "-h" : "acc-h-" + (++headSeq);
    return h("section", { class: "card acc-panel" + (o.className ? " " + o.className : ""), id: o.id ? "acc-sec-" + o.id : null, "aria-labelledby": hid },
      h("div", { class: "acc-panel__head" },
        h("div", { class: "acc-panel__titles" },
          h("h2", { class: "acc-panel__title", id: hid, tabindex: "-1" }, o.title, o.badge || null),
          o.desc ? h("p", { class: "acc-panel__desc" }, o.desc) : null),
        o.actions ? h("div", { class: "acc-panel__actions" }, o.actions) : null),
      o.body ? h("div", { class: "acc-panel__body" }, o.body) : null);
  }
  // Reads a one-shot query intent and strips it from the address without a re-render.
  function takeIntent(ctx, key) {
    const v = ctx.query[key];
    if (v == null || location.hash.indexOf(key + "=") < 0) return null;
    const q = Object.assign({}, ctx.query);
    delete q[key];
    try { history.replaceState(history.state, "", A.href(ctx.name, q)); } catch (e) { /* ignore */ }
    return v;
  }
  function focusSection(ctx) {
    const f = takeIntent(ctx, "focus");
    if (!f) return;
    const timer = setTimeout(function () {
      const sec = document.getElementById("acc-sec-" + f);
      if (!sec) return;
      sec.scrollIntoView({ block: "start", behavior: A.motion.reduced() ? "auto" : "smooth" });
      const hd = sec.querySelector("h2");
      if (hd) hd.focus({ preventScroll: true });
    }, 380);
    ctx.cleanup(function () { clearTimeout(timer); });
  }
  // A one-shot deep-link action (?new=1) that must not fire after the member has left the route.
  function soon(ctx, fn) { const timer = setTimeout(fn, 60); ctx.cleanup(function () { clearTimeout(timer); }); }
  function liveRegion() { return h("div", { class: "sr-only", "aria-live": "polite", "aria-atomic": "true" }); }
  function say(region, text) { if (!region) return; region.textContent = ""; setTimeout(function () { region.textContent = text; }, 30); }

  /* ================= Collections: shared pickers and dialogs ================= */
  // Collections carry no colour of their own: in these views colour means growth (lime up, rose down).
  // Create or edit a collection. Resolves to the saved collection, or null when cancelled.
  function collectionDialog(o) {
    o = o || {};
    const editing = !!o.coll;
    const name = h("input", { class: "input", type: "text", maxlength: "60", autocomplete: "off", value: editing ? o.coll.name : "" });
    const desc = h("textarea", { class: "textarea", maxlength: "200", rows: "3" });
    desc.value = editing ? o.coll.description : "";
    const nameBox = fieldBox({ label: T("coll.name"), input: name, help: T("coll.nameHelp"), required: true });
    const counter = h("span", { class: "acc-counter t-num", "aria-live": "polite" });
    const syncCounter = function () { counter.textContent = T("coll.counter", { n: fmt.number(desc.value.length), max: fmt.number(200) }); };
    desc.addEventListener("input", syncCounter);
    syncCounter();
    let result = null;
    function validate() {
      const v = name.value.trim();
      if (!v) return T("coll.errEmpty");
      const clash = getCollections().some(function (c) { return (!editing || c.id !== o.coll.id) && norm(c.name.trim()) === norm(v); });
      return clash ? T("coll.errTaken", { name: v }) : null;
    }
    name.addEventListener("input", function () { if (name.getAttribute("aria-invalid")) nameBox.set(validate()); });
    const form = h("form", { class: "stack acc-form", novalidate: true, onSubmit: function (e) { e.preventDefault(); dialogButton(p).click(); } },
      o.repoIds && o.repoIds.length ? h("p", { class: "t-sm t-secondary" }, plural("coll.willAdd", o.repoIds.length)) : null,
      nameBox.el,
      h("div", { class: "field" },
        h("div", { class: "spread" }, h("label", { class: "field__label", for: "acc-coll-desc" }, T("coll.desc"), h("span", { class: "field__optional" }, " (" + t("ui.optional") + ")")), counter),
        Object.assign(desc, { id: "acc-coll-desc" })),
      h("button", { type: "submit", hidden: true, tabindex: "-1" }, T("coll.create")));
    const p = ui.dialog({
      title: editing ? T("coll.editTitle") : T("coll.newTitle"), body: form, className: "acc-dlg",
      actions: [
        { label: t("ui.cancel"), value: null, variant: "secondary" },
        { label: editing ? T("coll.saveChanges") : T("coll.create"), value: "ok", variant: "primary", run: function () {
          const err = validate();
          if (err) { nameBox.set(err); name.focus(); return false; }
          const v = name.value.trim(), d = desc.value.trim();
          if (editing) {
            result = updateCollection(o.coll.id, function (c) { c.name = v; c.description = d; });
          } else {
            const list = getCollections();
            result = normalizeColl({ id: "c-" + randId(6), name: v, description: d, repoIds: (o.repoIds || []).slice(), updatedAt: nowIso(), visibility: "private", shareId: null });
            list.unshift(result);
            setCollections(list);
          }
        } }
      ]
    });
    return p.then(function (v) {
      if (v !== "ok" || !result) return null;
      ui.toast(editing ? T("coll.updated", { name: result.name }) : T("coll.created", { name: result.name }), { tone: "pos" });
      return result;
    });
  }
  function addToCollection(id, ids) {
    let added = 0;
    const c = updateCollection(id, function (col) { ids.forEach(function (r) { if (col.repoIds.indexOf(r) < 0) { col.repoIds.push(r); added++; } }); });
    if (!c) return null;
    if (added) ui.toast(plural("pick.added", added, { name: c.name }), { tone: "pos", action: { label: T("pick.open"), run: function () { A.navigate("collection-" + c.id); } } });
    else ui.toast(T("pick.already", { name: c.name }), { tone: "info" });
    return c;
  }
  function pickCollection(anchor, ids, done, fallbackId) {
    const cols = getCollections();
    const items = [{ heading: plural("pick.heading", ids.length) }];
    const back = function () { if (anchor.id) refocus(anchor.id, fallbackId); };
    cols.forEach(function (c) {
      const inside = ids.every(function (id) { return c.repoIds.indexOf(id) >= 0; });
      items.push({ label: c.name, icon: "folder", checked: inside, run: function () { addToCollection(c.id, ids); if (done) done(); back(); } });
    });
    if (cols.length) items.push({ separator: true });
    items.push({ label: T("pick.new"), icon: "plus", run: function () { collectionDialog({ repoIds: ids }).then(function (c) { if (c && done) done(); back(); }); } });
    menuFrom(anchor, items, { label: T("pick.label"), placement: "bottom-start" });
  }
  function shareUrl(c) { return "https://feed.ariadnev.com/c/" + c.shareId; }
  function shareDialog(collId, onChange) {
    const body = h("div", { class: "stack acc-share" });
    function paint() {
      const c = collectionById(collId);
      if (!c) return;
      const on = c.visibility === "public" && !!c.shareId;
      const sw = ui.switch({ id: "acc-share-toggle", label: T("share.toggle"), help: T("share.toggleHelp"), checked: on, onChange: function (v) {
        updateCollection(collId, function (x) { x.visibility = v ? "public" : "private"; if (v && !x.shareId) x.shareId = randId(10); });
        ui.toast(v ? T("share.on") : T("share.off"), { tone: v ? "pos" : "neutral" });
        keep(paint);
        if (onChange) onChange();
      } });
      const parts = [sw];
      if (on) {
        const url = h("input", { class: "input input--mono", type: "text", readonly: true, value: shareUrl(c), "aria-label": T("share.link"), "data-focus-key": "acc-share-url" });
        url.addEventListener("focus", function () { url.select(); });
        parts.push(h("div", { class: "acc-copyrow" }, url, ui.button({ label: T("share.copy"), icon: "copy", attrs: { "data-focus-key": "acc-share-copy" }, onClick: function () { ui.copy(shareUrl(c), url); } })),
          h("ul", { class: "acc-bullets" }, h("li", null, T("share.sees")), h("li", null, T("share.cannot"))),
          h("div", { class: "cluster" }, ui.button({ label: T("share.rotate"), icon: "refresh", variant: "ghost", size: "sm", attrs: { "data-focus-key": "acc-share-rotate" }, onClick: function () {
            updateCollection(collId, function (x) { x.shareId = randId(10); });
            ui.toast(T("share.rotated"), { tone: "pos" });
            keep(paint);
          } })));
      }
      parts.push(h("p", { class: "t-caption" }, T("share.protoNote")));
      body.replaceChildren.apply(body, parts);
    }
    paint();
    return ui.dialog({ title: T("share.title"), body: body, className: "acc-dlg", actions: [{ label: t("ui.close"), value: null, variant: "secondary" }] });
  }
  function deleteCollection(c, after) {
    return ui.confirm({ title: T("coll.deleteTitle", { name: c.name }), message: T("coll.deleteText"), confirmLabel: T("coll.deleteAction"), tone: "danger" }).then(function (ok) {
      if (!ok) return false;
      const list = getCollections();
      const index = list.findIndex(function (x) { return x.id === c.id; });
      if (index < 0) return false;
      const removed = list.splice(index, 1)[0];
      setCollections(list);
      ui.toast(T("coll.deleted", { name: removed.name }), { action: { label: t("ui.undo"), run: function () {
        const cur = getCollections();
        if (!cur.some(function (x) { return x.id === removed.id; })) cur.splice(Math.min(index, cur.length), 0, removed);
        setCollections(cur);
        ui.toast(T("coll.restored", { name: removed.name }), { tone: "pos" });
        if (after) after(true);
      } } });
      if (after) after(false);
      return true;
    });
  }

  /* ================= #saved ================= */
  const SORTS = ["recent", "stars", "growth", "name"];
  function renderSaved(ctx) {
    const page = h("div", { class: "page acc-page" });
    const lead = h("p", { class: "t-lead" });
    page.appendChild(header({
      title: t("route.saved"), lead: lead,
      actions: [ui.button({ label: T("saved.import"), icon: "github", href: A.href("import-stars") })]
    }));
    const body = h("div", { class: "acc-saved" });
    page.appendChild(body);
    load(ctx, body, "table:6", function () { return buildSaved(ctx, lead); });
    return page;
  }
  function buildSaved(ctx, lead) {
    const demoEmpty = demoOf(ctx) === "empty";
    const st = {
      q: ctx.query.q || "", lang: "all", sel: new Set(),
      sort: SORTS.indexOf(ctx.query.sort) >= 0 ? ctx.query.sort : (SORTS.indexOf(store.get("acct-saved-sort", "recent")) >= 0 ? store.get("acct-saved-sort", "recent") : "recent"),
      view: store.get("acct-saved-view", "list") === "grid" ? "grid" : "list"
    };
    const wrap = h("div", { class: "stack acc-saved__wrap" });
    const live = liveRegion();
    const mq = window.matchMedia("(max-width: 639px)");
    const search = h("input", { class: "input", type: "search", id: "acc-saved-search", placeholder: T("saved.searchPh"), "aria-label": T("saved.searchLabel"), autocomplete: "off", spellcheck: "false", value: st.q });
    search.addEventListener("input", function () { st.q = search.value; paint(); });
    const langHost = h("div", { class: "acc-toolbar__item" });
    const sortSel = ui.select({ id: "acc-saved-sort", label: T("saved.sortLabel"), value: st.sort, options: SORTS.map(function (s) { return { value: s, label: T("saved.sort." + s) }; }),
      onChange: function (v) { st.sort = v; store.set("acct-saved-sort", v); paint(); } });
    const viewSeg = ui.segmented({ label: T("saved.viewLabel"), value: st.view, className: "acc-view-toggle", focusKey: "acc-saved-view",
      options: [{ value: "list", icon: "list", ariaLabel: T("saved.viewList") }, { value: "grid", icon: "grid", ariaLabel: T("saved.viewGrid") }],
      onChange: function (v) { st.view = v; store.set("acct-saved-view", v); paint(); } });
    keyOptions(viewSeg, "acc-saved-view-", ["list", "grid"]);
    const toolbar = h("div", { class: "acc-toolbar", role: "search", "aria-label": T("saved.toolbar") },
      h("span", { class: "input-wrap acc-toolbar__search" }, ui.icon("search", 16), search),
      langHost,
      h("div", { class: "acc-toolbar__item acc-toolbar__sort" }, h("label", { class: "acc-toolbar__label", for: "acc-saved-sort" }, T("saved.sortShort")), sortSel),
      viewSeg);
    const allBox = h("input", { type: "checkbox", class: "checkbox", id: "acc-saved-all" });
    const countEl = h("span", { class: "t-sm t-secondary" });
    const resultBar = h("div", { class: "acc-resultbar" },
      h("label", { class: "check acc-check", for: "acc-saved-all" }, allBox, h("span", { class: "check__label" }, T("saved.selectAll"))), countEl);
    const results = h("div", { class: "acc-saved__results" });
    const selCount = h("span", { class: "acc-selbar__count" });
    const selbar = h("div", { class: "acc-selbar glass", role: "region", "aria-label": T("saved.selection"), hidden: true },
      selCount,
      h("div", { class: "acc-selbar__actions" },
        ui.button({ label: T("saved.addTo"), icon: "folder", size: "sm", attrs: { id: "acc-saved-addto" }, onClick: function (e) { pickCollection(e.currentTarget, Array.from(st.sel), function () { st.sel.clear(); paint(); }, "acc-saved-all"); } }),
        ui.button({ label: T("saved.remove"), icon: "trash", size: "sm", variant: "ghost", className: "btn--danger", onClick: function () { remove(Array.from(st.sel)); } }),
        ui.iconButton({ icon: "x", label: T("saved.clearSel"), size: "sm", onClick: function () { st.sel.clear(); paint(); allBox.focus(); } })));
    allBox.addEventListener("change", function () {
      const vis = visible();
      if (allBox.checked) vis.forEach(function (r) { st.sel.add(r.id); }); else st.sel.clear();
      paint();
    });
    wrap.append(toolbar, resultBar, results, selbar, live);

    function all() {
      const ids = demoEmpty ? [] : getSaved();
      stampSaved(ids);
      return ids.map(repoById).filter(Boolean);
    }
    function visible() {
      const q = norm(st.q.trim());
      const list = all().filter(function (r) {
        if (st.lang !== "all" && r.language !== st.lang) return false;
        return !q || norm(r.id + " " + r.description.vi + " " + r.description.en + " " + (r.topics || []).join(" ") + " " + r.language).indexOf(q) >= 0;
      });
      const by = {
        recent: function (a, b) { return Date.parse(savedAt(b.id)) - Date.parse(savedAt(a.id)); },
        stars: function (a, b) { return b.stars - a.stars; },
        growth: function (a, b) { return b.delta.week - a.delta.week; },
        name: function (a, b) { return a.id.localeCompare(b.id); }
      }[st.sort];
      return list.sort(by);
    }
    function remove(ids) {
      if (!ids.length) return;
      const undo = removeSaved(ids);
      ids.forEach(function (id) { st.sel.delete(id); });
      paint();
      refocus("acc-saved-all", "acc-saved-search");
      say(live, plural("saved.removed", ids.length));
      ui.toast(plural("saved.removed", ids.length), { action: { label: t("ui.undo"), run: function () {
        undo();
        if (wrap.isConnected) paint();
        ui.toast(T("saved.restored"), { tone: "pos" });
      } } });
    }
    function rowMenu(anchor, r) {
      menuFrom(anchor, [
        { label: T("saved.openRepo"), icon: "arrow-up-right", run: function () { A.navigate("repo-" + A.repoSlug(r.id)); } },
        { label: T("saved.addToOne"), icon: "folder", run: function () { setTimeout(function () { pickCollection(anchor, [r.id]); }, 0); } },
        { separator: true },
        { label: T("saved.removeOne"), icon: "trash", tone: "danger", run: function () { remove([r.id]); } }
      ], { label: T("saved.rowMenu", { repo: r.id }) });
    }
    function toggle(id, on) { if (on) st.sel.add(id); else st.sel.delete(id); paintSelection(); }
    function pick(r) { return hitCheckbox(T("saved.selectOne", { repo: r.id }), st.sel.has(r.id), function (v) { toggle(r.id, v); }, "acc-sel-" + A.repoSlug(r.id)); }
    function more(r) {
      return ui.iconButton({ icon: "more", label: T("saved.rowMenu", { repo: r.id }), size: "sm", attrs: { id: "acc-saved-more-" + A.repoSlug(r.id) }, onClick: function (e) { rowMenu(e.currentTarget, r); } });
    }
    function savedMeta(r) { return T("saved.savedAgo", { when: relIn(savedAt(r.id)) }); }
    function tableView(list) {
      const table = h("table", { class: "table acc-table" },
        h("caption", { class: "sr-only" }, t("route.saved")),
        h("thead", null, h("tr", null,
          h("th", { class: "col-shrink", scope: "col" }, h("span", { class: "sr-only" }, T("saved.colSelect"))),
          h("th", { scope: "col" }, T("saved.colRepo")),
          h("th", { scope: "col" }, T("saved.colLang")),
          h("th", { scope: "col", class: "num" }, T("saved.colStars")),
          h("th", { scope: "col", class: "num" }, T("saved.colWeek")),
          h("th", { scope: "col", class: "acc-col-wide" }, T("saved.colTrend")),
          h("th", { scope: "col", class: "acc-col-wide" }, T("saved.colSaved")),
          h("th", { class: "col-shrink", scope: "col" }, h("span", { class: "sr-only" }, T("saved.colActions"))))),
        h("tbody", null, list.map(function (r) {
          const sel = st.sel.has(r.id);
          return h("tr", { "aria-selected": String(sel), dataset: { id: r.id } },
            h("td", { class: "col-shrink" }, pick(r)),
            h("td", { class: "acc-cell-repo" }, repoLink(r.id), h("span", { class: "acc-desc t-sm t-muted", lang: A.locale }, A.loc(r.description))),
            h("td", null, langBadge(r.language)),
            h("td", { class: "num" }, fmt.number(r.stars)),
            h("td", { class: "num" }, ui.delta(r.delta.week)),
            h("td", { class: "acc-col-wide" }, charts.sparkline(r.history.slice(-30), { width: 96, height: 28, color: changeVar(r.delta.week), label: T("saved.trendLabel", { repo: r.id }) })),
            h("td", { class: "acc-col-wide t-sm t-muted" }, h("time", { datetime: savedAt(r.id), title: fmt.date(savedAt(r.id), "datetime") }, fmt.relative(savedAt(r.id)))),
            h("td", { class: "col-shrink" }, more(r)));
        })));
      return h("div", { class: "table-wrap" }, table);
    }
    function gridView(list) {
      return h("ul", { class: "acc-repo-grid", role: "list" }, list.map(function (r) {
        const sel = st.sel.has(r.id);
        return h("li", { class: "card acc-repo-card" + (sel ? " card--selected" : ""), dataset: { id: r.id } },
          h("div", { class: "acc-repo-card__top" },
            pick(r),
            h("h2", { class: "acc-repo-card__name" }, repoLink(r.id, "t-truncate")),
            more(r)),
          h("p", { class: "acc-desc acc-clamp t-sm t-secondary" }, A.loc(r.description)),
          h("div", { class: "acc-repo-card__stats" },
            langBadge(r.language),
            starsNode(r.stars),
            ui.delta(r.delta.week)),
          h("div", { class: "acc-repo-card__foot" },
            charts.sparkline(r.history.slice(-30), { width: 120, height: 30, color: changeVar(r.delta.week), label: T("saved.trendLabel", { repo: r.id }) }),
            h("span", { class: "t-caption" }, savedMeta(r))));
      }));
    }
    function compactView(list) {
      return h("ul", { class: "list list--divided card acc-compact", role: "list" }, list.map(function (r) {
        const sel = st.sel.has(r.id);
        return h("li", { dataset: { id: r.id } }, h("div", { class: "list-item acc-compact__row" + (sel ? " is-selected" : "") },
          pick(r),
          h("div", { class: "list-item__main" },
            repoLink(r.id, "t-truncate"),
            h("span", { class: "acc-compact__meta" }, h("span", { class: "acc-langdot", "aria-hidden": "true" }), r.language,
              starsNode(r.stars), ui.delta(r.delta.week))),
          more(r)));
      }));
    }
    let langSig = "";
    function paintLang(allRepos) {
      const counts = {};
      allRepos.forEach(function (r) { counts[r.language] = (counts[r.language] || 0) + 1; });
      const langs = Object.keys(counts).sort();
      if (st.lang !== "all" && !counts[st.lang]) st.lang = "all";
      const options = [{ value: "all", label: T("saved.langAll") }].concat(langs.map(function (l) { return { value: l, label: T("saved.langCount", { lang: l, n: fmt.number(counts[l]) }) }; }));
      const sig = JSON.stringify(options);
      // Rebuild only when the options change, so keyboard focus stays on the select.
      if (sig === langSig) { const s = langHost.querySelector("select"); if (s) s.value = st.lang; return; }
      langSig = sig;
      langHost.replaceChildren(ui.select({ id: "acc-saved-lang", label: T("saved.langLabel"), value: st.lang, options: options, onChange: function (v) { st.lang = v; paint(); } }));
    }
    function paintSelection() {
      const n = st.sel.size;
      const vis = visible();
      allBox.checked = n > 0 && n === vis.length;
      allBox.indeterminate = n > 0 && n < vis.length;
      selCount.textContent = plural("saved.selected", n);
      const wasHidden = selbar.hidden;
      selbar.hidden = n === 0;
      if (wasHidden && n > 0) A.motion.animate(selbar, [{ opacity: 0, transform: "translateY(16px) scale(0.98)" }, { opacity: 1, transform: "none" }], { duration: dur("--dur-3") });
      results.querySelectorAll("[data-id]").forEach(function (row) {
        const on = st.sel.has(row.dataset.id);
        if (row.tagName === "TR") row.setAttribute("aria-selected", String(on));
        else if (row.classList.contains("acc-repo-card")) row.classList.toggle("card--selected", on);
        else { const it = row.querySelector(".acc-compact__row"); if (it) it.classList.toggle("is-selected", on); }
        const cb = row.querySelector("input.checkbox");
        if (cb) cb.checked = on;
      });
    }
    function paint() { keep(paintNow); }
    function paintNow() {
      const allRepos = all();
      const total = allRepos.length;
      if (!total) {
        lead.textContent = T("saved.leadEmpty");
        toolbar.hidden = true; resultBar.hidden = true; selbar.hidden = true;
        st.sel.clear();
        results.replaceChildren(savedEmpty());
        return;
      }
      toolbar.hidden = false; resultBar.hidden = false;
      paintLang(allRepos);
      const list = visible();
      Array.from(st.sel).forEach(function (id) { if (!list.some(function (r) { return r.id === id; })) st.sel.delete(id); });
      lead.textContent = plural("saved.lead", total);
      countEl.textContent = list.length === total ? plural("saved.countAll", total) : T("saved.countSome", { shown: fmt.number(list.length), total: fmt.number(total) });
      if (!list.length) {
        results.replaceChildren(h("div", { class: "card" }, ui.empty({ icon: "search", headingLevel: "h2", title: T("saved.noMatch"), text: T("saved.noMatchText"),
          actions: [ui.button({ label: T("saved.clearFilters"), variant: "secondary", onClick: function () { st.q = ""; search.value = ""; st.lang = "all"; paint(); search.focus(); } })] })));
      } else if (mq.matches) results.replaceChildren(compactView(list));
      else results.replaceChildren(st.view === "grid" ? gridView(list) : tableView(list));
      paintSelection();
    }
    const onMq = function () { if (wrap.isConnected) paint(); };
    if (mq.addEventListener) { mq.addEventListener("change", onMq); ctx.cleanup(function () { mq.removeEventListener("change", onMq); }); }
    paint();
    return wrap;
  }
  function savedEmpty() {
    return h("div", { class: "acc-teach" },
      h("div", { class: "acc-teach__demo", "aria-hidden": "true" },
        h("div", { class: "acc-teach__repo" }, h("span", { class: "t-repo" }, "ollama/ollama"), ui.delta(903)),
        h("span", { class: "btn btn--secondary btn--sm acc-teach__btn" }, ui.icon("bookmark", 14), h("span", null, T("saved.teachButton")))),
      ui.empty({ icon: null, headingLevel: "h2", title: T("saved.emptyTitle"), text: T("saved.emptyText"),
        actions: [
          ui.button({ label: T("saved.emptyRankings"), variant: "primary", icon: "trending-up", href: A.href("rankings") }),
          ui.button({ label: T("saved.import"), variant: "secondary", icon: "github", href: A.href("import-stars") })
        ] }));
  }

  /* ================= #collections ================= */
  function renderCollections(ctx) {
    const page = h("div", { class: "page acc-page" });
    const lead = h("p", { class: "t-lead" });
    const body = h("div");
    const newBtn = ui.button({ label: T("coll.new"), icon: "plus", variant: "primary", attrs: { id: "acc-coll-new" }, onClick: function () { collectionDialog().then(function (c) { if (c) paint(c.id); }); } });
    page.append(header({ title: t("route.collections"), lead: lead, actions: [ui.button({ label: T("saved.import"), icon: "github", href: A.href("import-stars") }), newBtn] }), body);
    let paint = function () {};
    load(ctx, body, "grid:3", function () {
      const host = h("div");
      // Card actions repaint and then put focus back themselves (menu button, or "New collection").
      const afterAction = function () { keep(function () { paint(null); }); };
      paint = function (freshId) {
        const list = demoOf(ctx) === "empty" ? [] : getCollections().sort(function (a, b) { return Date.parse(b.updatedAt) - Date.parse(a.updatedAt); });
        const repos = new Set();
        list.forEach(function (c) { c.repoIds.forEach(function (r) { repos.add(r); }); });
        lead.textContent = list.length ? T("coll.lead", { n: plural("coll.count", list.length), r: plural("coll.repos", repos.size) }) : T("coll.leadEmpty");
        if (!list.length) { host.replaceChildren(collectionsEmpty(newBtn)); return; }
        host.replaceChildren(h("ul", { class: "acc-coll-grid", role: "list" }, list.map(function (c) { return collectionCard(c, afterAction); })));
        if (freshId) {
          const card = host.querySelector('[data-id="' + freshId + '"]');
          if (card) {
            A.motion.animate(card, [{ opacity: 0, transform: "scale(0.96)" }, { opacity: 1, transform: "none" }], { duration: dur("--dur-3") });
            const link = card.querySelector("a"); if (link) link.focus();
          }
        }
      };
      paint();
      if (takeIntent(ctx, "new")) soon(ctx, function () { newBtn.click(); });
      return host;
    });
    return page;
  }
  function collectionsEmpty(newBtn) {
    return h("div", { class: "card" }, ui.empty({ icon: "folder", headingLevel: "h2", title: T("coll.emptyTitle"), text: T("coll.emptyText"),
      actions: [ui.button({ label: T("coll.new"), variant: "primary", icon: "plus", onClick: function () { newBtn.click(); } }),
        ui.button({ label: T("coll.fromSaved"), variant: "ghost", href: A.href("saved") })] }));
  }
  function collectionCard(c, repaint) {
    const repos = c.repoIds.map(repoById).filter(Boolean);
    const week = repos.reduce(function (s, r) { return s + r.delta.week; }, 0);
    const preview = c.repoIds.slice(0, 3);
    const moreId = "acc-coll-more-" + c.id;
    const back = function () { refocus(moreId, "acc-coll-new"); };
    const menuBtn = ui.iconButton({ icon: "more", label: T("coll.menu", { name: c.name }), size: "sm", attrs: { id: moreId }, onClick: function (e) {
      menuFrom(e.currentTarget, [
        { label: T("coll.open"), icon: "arrow-up-right", run: function () { A.navigate("collection-" + c.id); } },
        { label: T("coll.edit"), icon: "edit", run: function () { collectionDialog({ coll: c }).then(function (x) { if (x) repaint(); back(); }); } },
        { label: T("coll.share"), icon: "share", run: function () { shareDialog(c.id, repaint).then(back); } },
        { separator: true },
        { label: T("coll.delete"), icon: "trash", tone: "danger", run: function () { deleteCollection(c, function (restored) { repaint(); if (restored) refocus(moreId); }).then(back); } }
      ], { label: T("coll.menu", { name: c.name }) });
    } });
    return h("li", { class: "card acc-coll-card", dataset: { id: c.id } },
      h("div", { class: "acc-coll-card__head" },
        h("h2", { class: "acc-coll-card__name" }, h("a", { href: A.href("collection-" + c.id), "data-focus-key": "acc-coll-link-" + c.id }, c.name)),
        menuBtn),
      c.description ? h("p", { class: "acc-clamp t-sm t-secondary" }, c.description) : h("p", { class: "t-sm t-muted" }, T("coll.noDesc")),
      preview.length ? h("ul", { class: "acc-coll-card__repos", role: "list" }, preview.map(function (id) { return h("li", { class: "t-repo t-truncate", title: id }, id); }),
        c.repoIds.length > 3 ? h("li", { class: "t-sm t-muted" }, T("coll.more", { n: fmt.number(c.repoIds.length - 3) })) : null)
        : h("p", { class: "t-sm t-muted" }, T("coll.noRepos")),
      h("div", { class: "acc-coll-card__foot" },
        h("span", { class: "t-sm t-secondary" }, plural("coll.repos", c.repoIds.length)),
        repos.length ? h("span", { class: "acc-coll-card__week" }, h("span", { class: "t-caption" }, T("coll.week")), ui.delta(week)) : null,
        c.visibility === "public" ? ui.badge(T("coll.public"), "info", { icon: "globe" }) : ui.badge(T("coll.private"), null, { icon: "lock" }),
        h("span", { class: "t-caption acc-coll-card__time" }, T("coll.updated2", { when: relIn(c.updatedAt) }))));
  }

  /* ================= #collection-<id> ================= */
  function renderCollection(ctx) {
    const page = h("div", { class: "page acc-page" });
    const body = h("div");
    page.appendChild(body);
    load(ctx, body, "chart", function () { return buildCollection(ctx); });
    return page;
  }
  function buildCollection(ctx) {
    const id = ctx.params;
    const wrap = h("div", { class: "stack acc-coll" });
    const live = liveRegion();
    function paint() {
      const c = collectionById(id);
      if (!c) {
        wrap.replaceChildren(ui.breadcrumbs([{ label: t("route.collections"), route: "collections" }, { label: T("coll.missingCrumb") }]),
          h("div", { class: "card acc-gap-top" }, ui.empty({ icon: "folder", headingLevel: "h1", title: T("coll.missing"), text: T("coll.missingText", { id: id }),
            actions: [ui.button({ label: T("coll.backToList"), variant: "primary", icon: "arrow-left", href: A.href("collections") })] })));
        return;
      }
      // The router writes the route title after render; the collection name replaces it.
      setTimeout(function () { if (wrap.isConnected) ctx.setTitle(c.name); }, 0);
      const crumbs = ui.breadcrumbs([{ label: t("route.collections"), route: "collections" }, { label: c.name }]);
      const shareBtn = ui.button({ label: c.visibility === "public" ? T("coll.sharing") : T("coll.share"), icon: c.visibility === "public" ? "globe" : "share", attrs: { id: "acc-coll-share" },
        onClick: function () { shareDialog(c.id, paint).then(function () { refocus("acc-coll-share"); }); } });
      const editBtn = ui.button({ label: T("coll.edit"), icon: "edit", attrs: { id: "acc-coll-edit" },
        onClick: function () { collectionDialog({ coll: c }).then(function (x) { if (x) paint(); refocus("acc-coll-edit"); }); } });
      const moreBtn = ui.iconButton({ icon: "more", label: T("coll.menu", { name: c.name }), variant: "secondary", attrs: { id: "acc-coll-more" }, onClick: function (e) {
        menuFrom(e.currentTarget, [
          { label: T("coll.addRepos"), icon: "plus", run: function () { addReposDialog(c.id).then(function (n) { if (n) keep(paint); refocus("acc-coll-more"); }); } },
          { separator: true },
          { label: T("coll.delete"), icon: "trash", tone: "danger", run: function () {
            deleteCollection(c, function (restored) {
              if (!restored) A.navigate("collections");
              else if (A.route && A.route.id === "collections") A.navigate("collections", null, { force: true });
            }).then(function (ok) { if (!ok) refocus("acc-coll-more"); });
          } }
        ], { label: T("coll.menu", { name: c.name }) });
      } });
      const meta = h("div", { class: "cluster acc-coll__meta" },
        h("span", { class: "t-sm t-secondary" }, plural("coll.repos", c.repoIds.length)),
        c.visibility === "public" ? ui.badge(T("coll.public"), "info", { icon: "globe" }) : ui.badge(T("coll.private"), null, { icon: "lock" }),
        h("span", { class: "t-sm t-muted" }, T("coll.updated2", { when: relIn(c.updatedAt) })));
      const head = header({
        crumbs: crumbs, title: c.name,
        lead: c.description ? h("p", { class: "t-lead acc-break" }, c.description) : h("p", { class: "t-lead t-muted" }, T("coll.noDesc")),
        meta: meta, actions: [shareBtn, editBtn, moreBtn]
      });
      const repos = c.repoIds.map(repoById).filter(Boolean);
      const parts = [head];
      if (!repos.length) {
        parts.push(h("div", { class: "card" }, ui.empty({ icon: "folder", headingLevel: "h2", title: T("coll.emptyOneTitle"), text: T("coll.emptyOneText"),
          actions: [ui.button({ label: T("coll.addRepos"), variant: "primary", icon: "plus", onClick: function () { addReposDialog(c.id).then(function (n) { if (n) paint(); }); } }),
            ui.button({ label: T("coll.fromSaved"), variant: "ghost", href: A.href("saved") })] })));
      } else {
        parts.push(growthPanel(c, repos), orderPanel(c, repos, function () { keep(paint); }, live, ctx));
      }
      parts.push(live);
      wrap.replaceChildren.apply(wrap, parts);
    }
    paint();
    return wrap;
  }
  function growthPanel(c, repos) {
    const days = 30;
    const total = new Array(days).fill(0);
    repos.forEach(function (r) { gains(r, days).forEach(function (v, i) { total[i] += v; }); });
    const stars = repos.reduce(function (s, r) { return s + r.stars; }, 0);
    const week = repos.reduce(function (s, r) { return s + r.delta.week; }, 0);
    const fastest = repos.slice().sort(function (a, b) { return b.growth.week - a.growth.week; })[0];
    // Stars gained are increases, so the series is lime; each bar takes the colour of its own change.
    const area = charts.area([{ name: T("growth.series"), values: total, color: changeIndex(1) }], {
      xLabels: dayLabels(days), height: 220, title: T("growth.chartTitle", { name: c.name }),
      formatValue: function (v) { return fmt.signed(v); }
    });
    const bars = charts.bars(repos.slice().sort(function (a, b) { return b.delta.week - a.delta.week; }).slice(0, 8).map(function (r) {
      return { label: r.id, value: r.delta.week, color: changeIndex(r.delta.week) };
    }), { title: T("growth.barsTitle"), format: function (v) { return fmt.signed(v); } });
    return panel({
      id: "growth", title: T("growth.title"), desc: T("growth.desc"),
      body: h("div", { class: "acc-growth" },
        h("dl", { class: "acc-kv acc-kv--stats" },
          h("div", null, h("dt", null, T("growth.stars")), h("dd", { class: "t-num" }, fmt.number(stars))),
          h("div", null, h("dt", null, T("growth.week")), h("dd", null, ui.delta(week))),
          h("div", null, h("dt", null, T("growth.fastest")), h("dd", null, ui.delta(fastest.growth.week, { percent: true }),
            h("span", { class: "acc-stat-sub" }, repoLink(fastest.id, "t-truncate"))))),
        h("div", { class: "acc-growth__charts" },
          h("figure", { class: "acc-figure", "data-focus-key": "acc-growth-daily" }, h("figcaption", { class: "t-label" }, T("growth.daily")), area),
          h("figure", { class: "acc-figure acc-coll-bars", "data-focus-key": "acc-growth-bars" }, h("figcaption", { class: "t-label" }, T("growth.byRepo")), bars)))
    });
  }
  function orderPanel(c, repos, repaint, live, ctx) {
    const hintId = "acc-order-hint-" + c.id;
    const list = h("ol", { class: "acc-order", role: "list" });
    let drag = null;
    // A drag still running when the member leaves the route ends here and puts the order back.
    ctx.cleanup(function () { if (drag) drag.finish(false); });
    function ids() { return Array.from(list.children).map(function (li) { return li.dataset.id; }); }
    function commit(msgFor) {
      const order = ids();
      updateCollection(c.id, function (x) { x.repoIds = order; });
      if (msgFor) say(live, T("order.moved", { repo: msgFor, pos: fmt.number(order.indexOf(msgFor) + 1), total: fmt.number(order.length) }));
    }
    function renumber() {
      Array.from(list.children).forEach(function (li, i) {
        const pos = li.querySelector(".acc-order__pos");
        if (pos) pos.textContent = fmt.number(i + 1);
      });
    }
    function flip(mutate) {
      const items = Array.from(list.children);
      const first = new Map(items.map(function (el) { return [el, el.offsetTop]; }));
      mutate();
      items.forEach(function (el) {
        const dy = first.get(el) - el.offsetTop;
        if (dy) A.motion.animate(el, [{ transform: "translateY(" + dy + "px)" }, { transform: "none" }], { duration: dur("--dur-2") });
      });
    }
    function moveTo(li, target) {
      const items = Array.from(list.children);
      const i = items.indexOf(li);
      const j = Math.max(0, Math.min(items.length - 1, target));
      if (i === j || i < 0) return false;
      flip(function () {
        if (j > i) list.insertBefore(li, items[j].nextSibling);
        else list.insertBefore(li, items[j]);
      });
      renumber();
      return true;
    }
    function keyMove(li, target) {
      if (moveTo(li, target)) {
        commit(li.dataset.id);
        const hd = li.querySelector(".acc-handle");
        if (hd) hd.focus();
      }
    }
    function startDrag(e, li, handle) {
      if (drag || (e.pointerType === "mouse" && e.button !== 0)) return;
      e.preventDefault();
      try { handle.setPointerCapture(e.pointerId); } catch (err) { /* capture unsupported */ }
      const snapshot = ids();
      drag = { li: li, pid: e.pointerId, handle: handle };
      li.classList.add("is-dragging");
      list.classList.add("is-sorting");
      handle.setAttribute("aria-pressed", "true");
      function onMove(ev) {
        if (!drag || ev.pointerId !== drag.pid) return;
        const y = ev.clientY - list.getBoundingClientRect().top;
        const items = Array.from(list.children);
        const i = items.indexOf(li);
        const prev = items[i - 1], next = items[i + 1];
        if (prev && y < prev.offsetTop + prev.offsetHeight / 2) moveTo(li, i - 1);
        else if (next && y > next.offsetTop + next.offsetHeight / 2) moveTo(li, i + 1);
      }
      function finish(keep) {
        if (!drag) return;
        handle.removeEventListener("pointermove", onMove);
        handle.removeEventListener("pointerup", onUp);
        handle.removeEventListener("pointercancel", onCancel);
        handle.removeEventListener("lostpointercapture", onLost);
        window.removeEventListener("blur", onBlur);
        document.removeEventListener("keydown", onKey, true);
        try { handle.releasePointerCapture(drag.pid); } catch (err) { /* already released */ }
        li.classList.remove("is-dragging");
        list.classList.remove("is-sorting");
        handle.setAttribute("aria-pressed", "false");
        drag = null;
        if (!keep) {
          flip(function () { snapshot.forEach(function (rid) { const el = list.querySelector('[data-id="' + CSS.escape(rid) + '"]'); if (el) list.appendChild(el); }); });
          renumber();
          return;
        }
        if (ids().join("|") !== snapshot.join("|")) commit(li.dataset.id);
      }
      function onUp(ev) { if (ev.pointerId === (drag && drag.pid)) finish(true); }
      function onCancel() { finish(false); }
      function onLost() { finish(true); }
      function onBlur() { finish(true); }
      function onKey(ev) { if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); finish(false); } }
      drag.finish = finish;
      handle.addEventListener("pointermove", onMove);
      handle.addEventListener("pointerup", onUp);
      handle.addEventListener("pointercancel", onCancel);
      handle.addEventListener("lostpointercapture", onLost);
      window.addEventListener("blur", onBlur);
      document.addEventListener("keydown", onKey, true);
    }
    function removeRepo(li, r) {
      const before = ids();
      const index = before.indexOf(r.id);
      updateCollection(c.id, function (x) { x.repoIds = x.repoIds.filter(function (v) { return v !== r.id; }); });
      ui.toast(T("order.removed", { repo: r.id, name: c.name }), { action: { label: t("ui.undo"), run: function () {
        updateCollection(c.id, function (x) { if (x.repoIds.indexOf(r.id) < 0) x.repoIds.splice(Math.min(index, x.repoIds.length), 0, r.id); });
        repaint();
        ui.toast(T("order.restored", { repo: r.id }), { tone: "pos" });
      } } });
      repaint();
      refocus("acc-coll-addrepos", "acc-coll-edit");
    }
    repos.forEach(function (r) {
      const handle = h("button", { type: "button", class: "btn btn--ghost btn--icon btn--sm acc-handle", "aria-label": T("order.handle", { repo: r.id }), "aria-describedby": hintId, "aria-pressed": "false", "data-focus-key": "acc-handle-" + A.repoSlug(r.id) }, ui.icon("drag", 16));
      const li = h("li", { class: "acc-order__item", dataset: { id: r.id } },
        handle,
        h("span", { class: "acc-order__pos t-num", "aria-hidden": "true" }),
        h("div", { class: "acc-order__main" }, repoLink(r.id, "t-truncate"), h("span", { class: "acc-desc t-sm t-muted acc-clamp1" }, A.loc(r.description))),
        h("div", { class: "acc-order__stats" }, langBadge(r.language), starsNode(r.stars), ui.delta(r.delta.week)),
        ui.iconButton({ icon: "more", size: "sm", label: T("order.rowMenu", { repo: r.id }), attrs: { "data-focus-key": "acc-order-more-" + A.repoSlug(r.id) }, onClick: function (e) {
          const items = Array.from(list.children);
          const i = items.indexOf(li);
          ui.menu(e.currentTarget, [
            { label: T("order.top"), icon: "chevrons-up-down", disabled: i === 0, run: function () { keyMove(li, 0); } },
            { label: T("order.up"), icon: "arrow-up", disabled: i === 0, run: function () { keyMove(li, i - 1); } },
            { label: T("order.down"), icon: "arrow-down", disabled: i === items.length - 1, run: function () { keyMove(li, i + 1); } },
            { separator: true },
            { label: T("saved.openRepo"), icon: "arrow-up-right", run: function () { A.navigate("repo-" + A.repoSlug(r.id)); } },
            { label: T("order.remove"), icon: "x", tone: "danger", run: function () { removeRepo(li, r); } }
          ], { label: T("order.rowMenu", { repo: r.id }) });
        } }));
      handle.addEventListener("pointerdown", function (e) { startDrag(e, li, handle); });
      handle.addEventListener("keydown", function (e) {
        const i = Array.from(list.children).indexOf(li);
        if (e.key === "ArrowUp") { e.preventDefault(); keyMove(li, i - 1); }
        else if (e.key === "ArrowDown") { e.preventDefault(); keyMove(li, i + 1); }
        else if (e.key === "Home") { e.preventDefault(); keyMove(li, 0); }
        else if (e.key === "End") { e.preventDefault(); keyMove(li, list.children.length - 1); }
      });
      list.appendChild(li);
    });
    renumber();
    return panel({
      id: "repos", title: T("order.title"), desc: T("order.desc"),
      actions: [ui.button({ label: T("coll.addRepos"), icon: "plus", size: "sm", attrs: { id: "acc-coll-addrepos" }, onClick: function () { addReposDialog(c.id).then(function (n) { if (n) repaint(); refocus("acc-coll-addrepos"); }); } })],
      body: h("div", { class: "stack", style: { "--gap": "var(--sp-3)" } }, h("p", { class: "t-caption", id: hintId }, T("order.hint")), list)
    });
  }
  function addReposDialog(collId) {
    const c = collectionById(collId);
    if (!c) return Promise.resolve(0);
    const saved = getSaved();
    const pool = (AV.repos || []).filter(function (r) { return c.repoIds.indexOf(r.id) < 0; })
      .sort(function (a, b) { return (saved.indexOf(b.id) >= 0) - (saved.indexOf(a.id) >= 0) || b.delta.week - a.delta.week; });
    const chosen = new Set();
    const search = h("input", { class: "input", type: "search", placeholder: T("addRepos.search"), "aria-label": T("addRepos.search"), autocomplete: "off" });
    const listHost = h("div", { class: "acc-pick-list" });
    const err = h("div", { class: "field__error", role: "alert", hidden: true }, ui.icon("alert-circle", 14), h("span", null, T("addRepos.none")));
    function paint() {
      const q = norm(search.value.trim());
      const shown = pool.filter(function (r) { return !q || norm(r.id + " " + r.description.vi + " " + r.description.en).indexOf(q) >= 0; });
      if (!pool.length) { listHost.replaceChildren(h("p", { class: "t-sm t-muted acc-pad" }, T("addRepos.all"))); return; }
      if (!shown.length) { listHost.replaceChildren(h("p", { class: "t-sm t-muted acc-pad" }, T("addRepos.noMatch"))); return; }
      listHost.replaceChildren(h("ul", { class: "list list--divided", role: "list" }, shown.map(function (r) {
        const cb = h("input", { type: "checkbox", class: "checkbox" });
        cb.checked = chosen.has(r.id);
        cb.addEventListener("change", function () { if (cb.checked) chosen.add(r.id); else chosen.delete(r.id); err.hidden = true; });
        return h("li", null, h("label", { class: "list-item acc-pick" }, cb,
          h("span", { class: "list-item__main" }, h("span", { class: "t-repo t-truncate" }, r.id), h("span", { class: "list-item__meta" }, A.loc(r.description))),
          saved.indexOf(r.id) >= 0 ? h("span", { class: "list-item__end" }, ui.badge(T("addRepos.saved"), "brand")) : null));
      })));
    }
    search.addEventListener("input", paint);
    paint();
    const p = ui.dialog({
      title: T("addRepos.title", { name: c.name }), className: "acc-dlg", size: "lg",
      body: h("div", { class: "stack", style: { "--gap": "var(--sp-3)" } }, h("span", { class: "input-wrap" }, ui.icon("search", 16), search), listHost, err),
      actions: [{ label: t("ui.cancel"), value: 0, variant: "secondary" }, { label: T("addRepos.add"), value: "ok", variant: "primary", run: function () {
        if (!chosen.size) { err.hidden = false; return false; }
      } }]
    });
    return p.then(function (v) {
      if (v !== "ok") return 0;
      const ids = Array.from(chosen);
      updateCollection(collId, function (x) { ids.forEach(function (r) { if (x.repoIds.indexOf(r) < 0) x.repoIds.push(r); }); });
      ui.toast(plural("pick.added", ids.length, { name: c.name }), { tone: "pos" });
      return ids.length;
    });
  }

  /* ================= #import-stars ================= */
  // The import job runs outside any screen, like a server job: leaving the page does not stop it.
  const job = { phase: "connect", processed: 0, total: 0, matched: [], already: [], untracked: 0, archived: 0, unavailable: 0, page: 0, waiting: 0, timer: 0, error: null, picks: {}, result: null, paint: null };
  function starPool() {
    const repos = (AV.repos || []).map(function (r) { return { kind: "match", id: r.id }; });
    const out = repos.slice();
    for (let i = 0; i < SAMPLE.stars.untracked; i++) out.push({ kind: "untracked" });
    for (let i = 0; i < SAMPLE.stars.archived; i++) out.push({ kind: "archived" });
    for (let i = 0; i < SAMPLE.stars.unavailable; i++) out.push({ kind: "unavailable" });
    const rand = (AV.rng || function () { return Math.random; })(4242);
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); const tmp = out[i]; out[i] = out[j]; out[j] = tmp; }
    return out;
  }
  function jobPaint() { if (job.paint) job.paint(); }
  function startImport(failDemo) {
    clearTimeout(job.timer);
    const pool = starPool();
    const savedNow = getSaved();
    Object.assign(job, { phase: "running", processed: 0, total: pool.length, matched: [], already: [], untracked: 0, archived: 0, unavailable: 0, page: 1, waiting: 0, error: null, picks: {}, result: null });
    const rand = (AV.rng || function () { return Math.random; })(77);
    function step() {
      if (job.phase !== "running") return;
      if (failDemo && job.processed > pool.length * 0.4) {
        job.phase = "error"; job.error = "502"; jobPaint(); return;
      }
      const n = 3 + Math.floor(rand() * 5);
      for (let k = 0; k < n && job.processed < pool.length; k++) {
        const it = pool[job.processed++];
        if (it.kind === "match") (savedNow.indexOf(it.id) >= 0 ? job.already : job.matched).push(it.id);
        else job[it.kind]++;
      }
      job.page = Math.max(1, Math.ceil(job.processed / SAMPLE.stars.perPage));
      jobPaint();
      if (job.processed >= pool.length) {
        job.phase = "review";
        job.matched.forEach(function (id) { job.picks[id] = { on: true, coll: "" }; });
        jobPaint();
        if (!(A.route && A.route.id === "import-stars")) ui.toast(T("imp.readyToast"), { tone: "pos", action: { label: T("imp.readyOpen"), run: function () { A.navigate("import-stars"); } } });
        return;
      }
      // GitHub asks clients to slow down between pages; the job waits instead of failing.
      if (job.page === 3 && !job.waited) {
        job.waited = true;
        job.waiting = 2;
        jobPaint();
        const tick = function () {
          if (job.phase !== "running") return;
          job.waiting--;
          jobPaint();
          if (job.waiting > 0) job.timer = setTimeout(tick, 1000); else job.timer = setTimeout(step, 120);
        };
        job.timer = setTimeout(tick, 1000);
        return;
      }
      job.timer = setTimeout(step, 150);
    }
    job.waited = false;
    job.timer = setTimeout(step, 300);
    jobPaint();
  }
  function cancelImport() {
    clearTimeout(job.timer);
    job.phase = "connect";
    jobPaint();
    ui.toast(T("imp.cancelled"));
  }
  function githubLinked() { return getProviders().some(function (p) { return p.id === "github" && p.connected; }); }
  function renderImport(ctx) {
    const page = h("div", { class: "page page--narrow acc-page" });
    page.appendChild(header({ title: t("route.import-stars"), lead: T("imp.lead"),
      crumbs: ui.breadcrumbs([{ label: t("route.saved"), route: "saved" }, { label: t("route.import-stars") }]) }));
    const body = h("div");
    page.appendChild(body);
    load(ctx, body, "card", function () { return buildImport(ctx); });
    return page;
  }
  const IMP_STEPS = ["connect", "read", "review", "done"];
  function stepIndex() { return { connect: 0, running: 1, error: 1, review: 2, done: 3 }[job.phase] || 0; }
  function stepper() {
    const cur = stepIndex();
    return h("ol", { class: "acc-steps", "aria-label": T("imp.stepsLabel") }, IMP_STEPS.map(function (s, i) {
      const state = i < cur ? "done" : i === cur ? "current" : "todo";
      return h("li", { class: "acc-steps__item is-" + state, "aria-current": state === "current" ? "step" : null },
        h("span", { class: "acc-steps__mark", "aria-hidden": "true" }, state === "done" ? ui.icon("check", 14) : fmt.number(i + 1)),
        h("span", { class: "acc-steps__label" }, T("imp.step." + s), state === "done" ? h("span", { class: "sr-only" }, " " + T("imp.stepDone")) : null));
    }));
  }
  function buildImport(ctx) {
    const wrap = h("div", { class: "stack acc-import", style: { "--gap": "var(--sp-5)" } });
    const live = liveRegion();
    const failDemo = ctx.query.fail === "1";
    let lastPhase = null, running = null;
    function paint() {
      if (!wrap.isConnected && lastPhase !== null) { job.paint = null; return; }
      // While reading, update numbers in place so focus and the status line stay put.
      if (job.phase === "running" && lastPhase === "running" && running) { running.update(); return; }
      const phaseChanged = lastPhase !== job.phase;
      lastPhase = job.phase;
      running = null;
      const card = h("section", { class: "card card--pad acc-import__card", "aria-labelledby": "acc-imp-h" });
      if (job.phase === "connect") card.append.apply(card, connectStep(failDemo));
      else if (job.phase === "running") { running = runningStep(); card.append.apply(card, running.nodes); }
      else if (job.phase === "error") card.append.apply(card, errorStep());
      else if (job.phase === "review") card.append.apply(card, reviewStep(function () { keep(paint); }));
      else card.append.apply(card, doneStep());
      wrap.replaceChildren(stepper(), card, live);
      if (phaseChanged) {
        const hd = card.querySelector("h2");
        if (hd && document.activeElement && (document.activeElement === document.body || !document.activeElement.isConnected)) hd.focus({ preventScroll: true });
        say(live, T("imp.step." + IMP_STEPS[stepIndex()]));
      }
    }
    job.paint = paint;
    ctx.cleanup(function () { if (job.paint === paint) job.paint = null; });
    paint();
    return wrap;
  }
  function connectStep(failDemo) {
    const linked = githubLinked();
    const last = store.get(ukey("import-last"), null);
    const out = [h("h2", { class: "t-h3", id: "acc-imp-h", tabindex: "-1" }, linked ? T("imp.readyTitle") : T("imp.connectTitle")),
      h("p", { class: "t-secondary acc-measure" }, T("imp.connectText"))];
    out.push(h("ul", { class: "acc-bullets" }, h("li", null, T("imp.scopeRead")), h("li", null, T("imp.scopeNoWrite")), h("li", null, T("imp.scopeOnly"))));
    if (linked) {
      const gh = getProviders().find(function (p) { return p.id === "github"; });
      out.push(h("div", { class: "acc-linked" }, ui.icon("github", 18), h("span", null, T("imp.linkedAs", { account: gh.account || "@" + getProfile().handle })), ui.badge(T("imp.linked"), null, { icon: "check" })));
      out.push(h("div", { class: "cluster" }, ui.button({ label: T("imp.start"), variant: "primary", icon: "download", focusKey: "acc-imp-start", onClick: function () { startImport(failDemo); } })));
    } else {
      out.push(ui.banner({ tone: "info", text: T("imp.notLinked") }));
      const btn = ui.button({ label: T("imp.connect"), variant: "primary", icon: "github", focusKey: "acc-imp-connect", onClick: function () {
        busy(btn, true);
        later(900, function () {
          const list = getProviders();
          const gh = list.find(function (p) { return p.id === "github"; });
          gh.connected = true; gh.account = "@" + getProfile().handle; gh.since = nowIso();
          uset("providers", list);
          ui.toast(T("imp.connectedToast"), { tone: "pos" });
          jobPaint();
        });
      } });
      out.push(h("div", { class: "cluster" }, btn));
    }
    if (last) {
      out.push(h("p", { class: "t-sm t-muted" }, T("imp.last", { when: relIn(last.at), n: plural("imp.repoCount", last.added) })));
    }
    return out;
  }
  function runningStep() {
    const status = h("p", { class: "t-secondary", role: "status" });
    const bar = h("div", { class: "progress__bar" });
    const prog = h("div", { class: "progress progress--lg", role: "progressbar", "aria-label": T("imp.progressLabel"), "aria-valuemin": "0" }, bar);
    const vals = {};
    const item = function (key, label, tone) {
      vals[key] = h("dd", { class: "acc-counter__value t-num" + (tone ? " t-" + tone : "") });
      return h("div", { class: "acc-counter__item" }, h("dt", null, label), vals[key]);
    };
    const dl = h("dl", { class: "acc-counters" }, item("read", T("imp.cRead")), item("fresh", T("imp.cNew"), "pos"), item("already", T("imp.cAlready")), item("skipped", T("imp.cSkipped")));
    function update() {
      const pages = Math.ceil(job.total / SAMPLE.stars.perPage);
      const text = job.waiting > 0 ? T("imp.waiting", { s: fmt.number(job.waiting) }) : T("imp.reading", { page: fmt.number(job.page), pages: fmt.number(pages) });
      if (status.textContent !== text) status.textContent = text;
      prog.classList.toggle("progress--warn", job.waiting > 0);
      prog.setAttribute("aria-valuemax", String(job.total));
      prog.setAttribute("aria-valuenow", String(job.processed));
      prog.setAttribute("aria-valuetext", T("imp.progressText", { done: fmt.number(job.processed), total: fmt.number(job.total) }));
      bar.style.setProperty("--value", (job.total ? job.processed / job.total : 0).toFixed(4));
      vals.read.textContent = fmt.number(job.processed);
      vals.fresh.textContent = fmt.number(job.matched.length);
      vals.already.textContent = fmt.number(job.already.length);
      vals.skipped.textContent = fmt.number(job.untracked + job.archived + job.unavailable);
    }
    update();
    return {
      update: update,
      nodes: [h("h2", { class: "t-h3", id: "acc-imp-h", tabindex: "-1" }, T("imp.readingTitle")), status, prog, dl,
        h("div", { class: "cluster" }, ui.button({ label: T("imp.cancel"), variant: "ghost", focusKey: "acc-imp-cancel", onClick: cancelImport }))]
    };
  }
  function errorStep() {
    return [
      h("h2", { class: "t-h3", id: "acc-imp-h", tabindex: "-1" }, T("imp.errorTitle")),
      ui.banner({ tone: "neg", title: T("imp.errorBanner", { code: job.error || "502" }), text: T("imp.errorText", { n: fmt.number(job.processed), total: fmt.number(job.total) }) }),
      h("div", { class: "cluster" },
        ui.button({ label: T("imp.retry"), variant: "primary", icon: "refresh", focusKey: "acc-imp-retry", onClick: function () { startImport(false); } }),
        ui.button({ label: T("imp.back"), variant: "ghost", focusKey: "acc-imp-back", onClick: function () { job.phase = "connect"; jobPaint(); } }))
    ];
  }
  function reviewStep(repaint) {
    const cols = getCollections();
    const skipped = job.untracked + job.archived + job.unavailable;
    const out = [h("h2", { class: "t-h3", id: "acc-imp-h", tabindex: "-1" }, T("imp.reviewTitle")),
      h("p", { class: "t-secondary" }, T("imp.reviewSummary", { read: fmt.number(job.total), fresh: plural("imp.repoCount", job.matched.length), already: fmt.number(job.already.length), skipped: fmt.number(skipped) }))];
    function collOptions() {
      return [{ value: "", label: T("imp.onlySave") }].concat(getCollections().map(function (c) { return { value: c.id, label: c.name }; }));
    }
    if (!job.matched.length) {
      out.push(ui.empty({ icon: "check-circle", headingLevel: "h3", title: T("imp.nothingNew"), text: T("imp.nothingNewText"),
        actions: [ui.button({ label: T("imp.toSaved"), variant: "primary", href: A.href("saved") })] }));
    } else {
      const chosen = function () { return job.matched.filter(function (id) { return job.picks[id] && job.picks[id].on; }); };
      const allCb = h("input", { type: "checkbox", class: "checkbox", id: "acc-imp-all" });
      const bulkSel = ui.select({ id: "acc-imp-bulk", label: T("imp.bulkLabel"), value: "", options: collOptions() });
      const saveBtn = ui.button({ label: "", variant: "primary", icon: "bookmark", focusKey: "acc-imp-save", onClick: function () { commitImport(); } });
      const syncHead = function () {
        const n = chosen().length;
        allCb.checked = n === job.matched.length;
        allCb.indeterminate = n > 0 && n < job.matched.length;
        saveBtn.querySelector("span").textContent = plural("imp.saveN", n);
        saveBtn.disabled = n === 0;
      };
      allCb.addEventListener("change", function () { job.matched.forEach(function (id) { job.picks[id].on = allCb.checked; }); repaint(); refocus("acc-imp-all"); });
      const rows = job.matched.map(function (id) {
        const r = repoById(id);
        const pick = job.picks[id];
        const cb = h("input", { type: "checkbox", class: "checkbox", "aria-label": T("saved.selectOne", { repo: id }), "data-focus-key": "acc-imp-cb-" + A.repoSlug(id) });
        cb.checked = pick.on;
        const sel = ui.select({ id: "acc-imp-coll-" + A.repoSlug(id), label: T("imp.collFor", { repo: id }), value: pick.coll, options: collOptions(), size: "sm", disabled: !pick.on, onChange: function (v) { pick.coll = v; } });
        const selEl = sel.querySelector("select");
        if (selEl) selEl.setAttribute("data-focus-key", "acc-imp-sel-" + A.repoSlug(id));
        cb.addEventListener("change", function () { pick.on = cb.checked; sel.querySelector("select").disabled = !cb.checked; row.classList.toggle("is-off", !cb.checked); syncHead(); });
        const row = h("li", { class: "acc-imp-row" + (pick.on ? "" : " is-off") },
          h("label", { class: "acc-hit" }, cb),
          h("div", { class: "acc-imp-row__main" }, h("span", { class: "t-repo t-truncate", title: id }, id),
            h("span", { class: "acc-imp-row__meta t-sm t-muted" }, langBadge(r.language), starsNode(r.stars), ui.delta(r.delta.week))),
          h("div", { class: "acc-imp-row__coll" }, sel));
        return row;
      });
      syncHead();
      out.push(
        h("div", { class: "acc-imp-tools" },
          h("label", { class: "check acc-check", for: "acc-imp-all" }, allCb, h("span", { class: "check__label" }, T("imp.selectAll"))),
          h("div", { class: "acc-imp-bulk" },
            h("label", { class: "acc-toolbar__label", for: "acc-imp-bulk" }, T("imp.bulkLabel")), bulkSel,
            ui.button({ label: T("imp.apply"), size: "sm", attrs: { id: "acc-imp-apply" }, onClick: function () {
              const v = bulkSel.querySelector("select").value;
              chosen().forEach(function (id) { job.picks[id].coll = v; });
              repaint();
              refocus("acc-imp-apply");
              ui.toast(v ? T("imp.appliedTo", { name: (collectionById(v) || {}).name || "" }) : T("imp.appliedNone"), { tone: "pos" });
            } }),
            ui.button({ label: T("coll.new"), size: "sm", variant: "ghost", icon: "plus", attrs: { id: "acc-imp-newcoll" }, onClick: function () {
              collectionDialog().then(function (c) { if (c) repaint(); refocus("acc-imp-newcoll"); });
            } }))),
        h("ul", { class: "acc-imp-list", role: "list" }, rows));
      out.push(h("div", { class: "acc-imp-actions" },
        ui.button({ label: T("imp.restart"), variant: "ghost", focusKey: "acc-imp-restart", onClick: function () { job.phase = "connect"; jobPaint(); } }), saveBtn));
    }
    out.push(h("details", { class: "acc-details" }, h("summary", null, plural("imp.alreadyN", job.already.length)),
      job.already.length ? h("ul", { class: "acc-plainlist" }, job.already.map(function (id) { return h("li", { class: "t-repo" }, id); })) : h("p", { class: "t-sm t-muted" }, T("imp.alreadyNone"))));
    out.push(h("details", { class: "acc-details" }, h("summary", null, plural("imp.skippedN", skipped)),
      h("ul", { class: "acc-plainlist" },
        h("li", null, plural("imp.skipUntracked", job.untracked)),
        h("li", null, plural("imp.skipArchived", job.archived)),
        h("li", null, plural("imp.skipUnavailable", job.unavailable))),
      h("p", { class: "t-sm t-muted" }, T("imp.skipNote"))));
    return out;
  }
  function commitImport() {
    const ids = job.matched.filter(function (id) { return job.picks[id] && job.picks[id].on; });
    if (!ids.length) return;
    const added = addSaved(ids);
    const per = {};
    ids.forEach(function (id) {
      const cid = job.picks[id].coll;
      if (!cid) return;
      updateCollection(cid, function (c) { if (c.repoIds.indexOf(id) < 0) c.repoIds.push(id); });
      per[cid] = (per[cid] || 0) + 1;
    });
    job.result = { added: added, per: per, skipped: job.untracked + job.archived + job.unavailable, already: job.already.length, at: nowIso() };
    store.set(ukey("import-last"), job.result);
    job.phase = "done";
    jobPaint();
  }
  function doneStep() {
    const r = job.result || { added: 0, per: {}, skipped: 0, already: 0 };
    const per = Object.keys(r.per).map(function (cid) { return { c: collectionById(cid), n: r.per[cid] }; }).filter(function (x) { return x.c; });
    return [
      h("div", { class: "acc-done" }, h("span", { class: "acc-done__icon" }, ui.icon("check-circle", 28)),
        h("h2", { class: "t-h3", id: "acc-imp-h", tabindex: "-1" }, plural("imp.doneTitle", r.added))),
      h("ul", { class: "acc-bullets" },
        per.map(function (x) { return h("li", null, plural("imp.doneColl", x.n, { name: x.c.name })); }),
        h("li", null, plural("imp.doneAlready", r.already)),
        h("li", null, plural("imp.doneSkipped", r.skipped))),
      h("div", { class: "cluster" },
        ui.button({ label: T("imp.toSaved"), variant: "primary", icon: "bookmark", href: A.href("saved") }),
        per.length ? ui.button({ label: T("imp.openColl", { name: per[0].c.name }), icon: "folder", href: A.href("collection-" + per[0].c.id) }) : null,
        ui.button({ label: T("imp.again"), variant: "ghost", onClick: function () { job.phase = "connect"; jobPaint(); } }))
    ];
  }

  /* ================= #account ================= */
  function renderAccount(ctx) {
    const page = h("div", { class: "page acc-page" });
    page.append(accountNav("account"), header({ title: t("route.account"), lead: T("profile.lead") }));
    const body = h("div", { class: "stack acc-panels" });
    page.appendChild(body);
    load(ctx, body, "card", function () {
      const frag = h("div", { class: "stack acc-panels" }, profilePanel(), methodsPanel(), sessionsPanel(),
        h("p", { class: "t-sm t-muted" }, T("profile.dangerPointer"), " ", h("a", { href: A.href("account-privacy", { focus: "delete" }), "data-focus-key": "acc-danger-link" }, T("profile.dangerLink"))));
      focusSection(ctx);
      return frag;
    });
    return page;
  }
  // The top bar and the user menu show the session user; keep them in step with the saved profile.
  // AVApp.session.updateUser refreshes the chrome with focus kept; an older foundation without it
  // only gets the top-bar avatar patched in place.
  function syncUser(p) {
    const u = A.session.user;
    if (!u || !p || !p.name) return;
    const patch = { name: p.name, handle: p.handle, initials: initialsOf(p.name) };
    if (typeof A.session.updateUser === "function") {
      if (u.name !== patch.name || u.handle !== patch.handle || u.initials !== patch.initials) A.session.updateUser(patch);
      return;
    }
    document.querySelectorAll(".topbar .user-trigger .avatar").forEach(function (av) { av.textContent = patch.initials; av.setAttribute("aria-label", patch.name); });
  }
  function profilePanel() {
    const prof = getProfile();
    const name = h("input", { class: "input", type: "text", id: "acc-profile-name", maxlength: "64", autocomplete: "name", value: prof.name });
    const handle = h("input", { class: "input", type: "text", id: "acc-profile-handle", maxlength: "39", autocomplete: "username", spellcheck: "false", value: prof.handle });
    const nameBox = fieldBox({ label: T("profile.name"), input: name, help: T("profile.nameHelp"), required: true });
    const handleBox = fieldBox({ label: T("profile.handle"), input: h("span", { class: "input-wrap" }, ui.icon("at-sign", 16), handle), help: T("profile.handleHelp"), required: true });
    const av = h("span", { class: "acc-avatar-host" });
    const paintAvatar = function () { av.replaceChildren(ui.avatar({ name: name.value || prof.name, initials: initialsOf(name.value || prof.name), color: prof.color }, "xl")); };
    paintAvatar();
    const saveBtn = ui.button({ label: T("profile.save"), variant: "primary", type: "submit", disabled: true, focusKey: "acc-profile-save" });
    const resetBtn = ui.button({ label: T("profile.reset"), variant: "ghost", disabled: true, focusKey: "acc-profile-reset", onClick: function () { name.value = prof.name; handle.value = prof.handle; nameBox.set(null); handleBox.set(null); dirty(); paintAvatar(); } });
    function dirty() {
      const d = name.value.trim() !== prof.name || handle.value.trim() !== prof.handle;
      saveBtn.disabled = !d; resetBtn.disabled = !d;
    }
    function validate() {
      let ok = true;
      const n = name.value.trim();
      if (!n) { nameBox.set(T("profile.errName")); ok = false; } else nameBox.set(null);
      const hd = handle.value.trim().toLowerCase();
      let herr = null;
      if (hd.length < 3) herr = T("profile.errHandleShort");
      else if (!/^[a-z0-9-]+$/.test(hd)) herr = T("profile.errHandleChars");
      else if (/^-|-$|--/.test(hd)) herr = T("profile.errHandleDash");
      else if (hd !== prof.handle && (SAMPLE.reservedHandles.indexOf(hd) >= 0 || (AVX.users || []).some(function (u) { return u.handle === hd && u.id !== me().id; }))) herr = T("profile.errHandleTaken", { handle: hd });
      handleBox.set(herr);
      return ok && !herr;
    }
    [name, handle].forEach(function (el) { el.addEventListener("input", function () { dirty(); if (el === name) paintAvatar(); if (el.getAttribute("aria-invalid")) validate(); }); });
    const emailRow = h("div", { class: "acc-email" });
    function paintEmail() {
      const p = getProfile();
      emailRow.replaceChildren(
        h("div", { class: "acc-email__main" }, h("span", { class: "field__label" }, T("profile.email")),
          h("span", { class: "acc-email__value" }, p.email), h("span", { class: "field__help" }, T("profile.emailHelp"))),
        ui.button({ label: T("profile.changeEmail"), size: "sm", attrs: { id: "acc-email-change" }, onClick: function () { emailDialog(function () { keep(paintEmail); refocus("acc-email-change"); }); } }));
      if (p.pendingEmail) emailRow.appendChild(ui.banner({ tone: "info", title: T("profile.pendingTitle"), text: T("profile.pendingText", { email: p.pendingEmail }),
        actions: [ui.button({ label: T("profile.cancelChange"), size: "sm", variant: "ghost", onClick: function () { const x = getProfile(); x.pendingEmail = null; uset("profile", x); paintEmail(); refocus("acc-email-change"); ui.toast(T("profile.changeCancelled")); } })] }));
    }
    paintEmail();
    const form = h("form", { class: "acc-profile", novalidate: true, onSubmit: function (e) {
      e.preventDefault();
      if (!validate()) { const bad = form.querySelector("[aria-invalid='true']"); if (bad) bad.focus(); return; }
      busy(saveBtn, true);
      later(500, function () {
        const x = getProfile();
        x.name = name.value.trim(); x.handle = handle.value.trim().toLowerCase();
        uset("profile", x);
        prof.name = x.name; prof.handle = x.handle;
        handle.value = x.handle;
        busy(saveBtn, false); dirty();
        syncUser(x);
        // Save is disabled again once nothing differs, which drops focus; keep it on the name field.
        refocus(null, name.id);
        ui.toast(T("profile.saved"), { tone: "pos" });
      });
    } },
      h("div", { class: "acc-profile__id" }, av, h("p", { class: "t-caption" }, T("profile.avatarNote"))),
      h("div", { class: "acc-profile__fields" }, h("div", { class: "form-grid" }, nameBox.el, handleBox.el), emailRow,
        h("div", { class: "form-actions" }, resetBtn, saveBtn)));
    return panel({ id: "profile", title: T("profile.title"), body: form });
  }
  function emailDialog(after) {
    const input = h("input", { class: "input", type: "email", autocomplete: "email", spellcheck: "false" });
    const box = fieldBox({ label: T("profile.newEmail"), input: input, help: T("profile.newEmailHelp"), required: true });
    const p = ui.dialog({ title: T("profile.changeEmail"), className: "acc-dlg", size: "sm",
      body: h("form", { class: "stack", novalidate: true, onSubmit: function (e) { e.preventDefault(); dialogButton(p).click(); } }, box.el),
      actions: [{ label: t("ui.cancel"), value: null, variant: "secondary" }, { label: T("profile.sendLink"), value: "ok", variant: "primary", run: function () {
        const v = input.value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { box.set(T("profile.errEmail")); input.focus(); return false; }
        if (v.toLowerCase() === getProfile().email.toLowerCase()) { box.set(T("profile.errSameEmail")); input.focus(); return false; }
        const x = getProfile(); x.pendingEmail = v; uset("profile", x);
      } }] });
    p.then(function (v) { if (v === "ok") { ui.toast(T("profile.linkSent", { email: getProfile().pendingEmail }), { tone: "info" }); after(); } });
  }
  const PROVIDER_ICON = { github: "github", google: "google", email: "mail" };
  function providerLabel(id) { return id === "email" ? T("methods.email") : t("provider." + id); }
  function methodsPanel() {
    const list = h("ul", { class: "list list--divided acc-methods", role: "list" });
    function paint() {
      const items = getProviders();
      const connected = items.filter(function (p) { return p.connected; }).length;
      list.replaceChildren.apply(list, items.map(function (p) {
        const last = p.connected && connected === 1;
        const action = p.connected
          ? ui.button({ label: T("methods.disconnect"), size: "sm", variant: "ghost", className: "btn--danger", disabled: last, attrs: Object.assign({ id: "acc-method-" + p.id }, last ? { "aria-describedby": "acc-last-" + p.id } : {}), onClick: function () { disconnect(p); } })
          : ui.button({ label: T("methods.connect"), size: "sm", attrs: { id: "acc-method-" + p.id }, onClick: function (e) { connect(p, e.currentTarget); } });
        return h("li", null, h("div", { class: "list-item acc-method" },
          h("span", { class: "acc-method__icon" }, ui.icon(PROVIDER_ICON[p.id], 18)),
          h("div", { class: "list-item__main" },
            h("span", { class: "list-item__title" }, providerLabel(p.id),
              A.session.provider === p.id && p.connected ? h("span", { class: "acc-inline-badge" }, ui.badge(T("methods.current"), "brand")) : null),
            h("span", { class: "list-item__meta" }, p.connected ? T("methods.connectedAs", { account: p.account || "", when: fmt.date(p.since, "medium") }) : T("methods.notConnected." + p.id)),
            last ? h("span", { class: "t-caption", id: "acc-last-" + p.id }, T("methods.lastOne")) : null),
          h("span", { class: "list-item__end" }, action)));
      }));
    }
    function connect(p, btn) {
      busy(btn, true);
      later(900, function () {
        const items = getProviders();
        const x = items.find(function (i) { return i.id === p.id; });
        x.connected = true; x.since = nowIso();
        x.account = p.id === "github" ? "@" + getProfile().handle : getProfile().email;
        uset("providers", items);
        keep(paint);
        refocus("acc-method-" + p.id);
        ui.toast(T("methods.connected." + p.id), { tone: "pos" });
      });
    }
    function disconnect(p) {
      ui.confirm({ title: T("methods.disconnectTitle", { provider: providerLabel(p.id) }), message: T("methods.disconnectText"), confirmLabel: T("methods.disconnect"), tone: "danger" }).then(function (ok) {
        if (!ok) return;
        const items = getProviders();
        if (items.filter(function (i) { return i.connected; }).length <= 1) { ui.toast(T("methods.lastOne"), { tone: "warn" }); return; }
        const x = items.find(function (i) { return i.id === p.id; });
        x.connected = false; x.account = null;
        uset("providers", items);
        keep(paint);
        refocus("acc-method-" + p.id);
        ui.toast(T("methods.disconnected", { provider: providerLabel(p.id) }));
      });
    }
    paint();
    return panel({ id: "methods", title: T("methods.title"), desc: T("methods.desc"), body: list });
  }
  function sessionsPanel() {
    const list = h("ul", { class: "list list--divided acc-sessions", role: "list" });
    const outBtn = ui.button({ label: T("sessions.signOutOthers"), size: "sm", icon: "log-out", attrs: { id: "acc-sessions-out" }, onClick: function () { signOutOthers(); } });
    function paint() {
      const items = getSessions();
      outBtn.disabled = items.filter(function (s) { return !s.current; }).length === 0;
      list.replaceChildren.apply(list, items.map(function (s) {
        return h("li", { dataset: { id: s.id } }, h("div", { class: "list-item acc-session" },
          h("span", { class: "acc-method__icon" }, ui.icon(s.device, 18)),
          h("div", { class: "list-item__main" },
            h("span", { class: "list-item__title" }, T("sessions.device", { browser: s.browser, os: s.os }), s.current ? h("span", { class: "acc-inline-badge" }, ui.badge(T("sessions.thisDevice"), "brand", { dot: true })) : null),
            h("span", { class: "list-item__meta" }, T("sessions.meta", { city: A.loc(s.city), ip: s.ip, when: s.current ? T("sessions.activeNow") : relIn(new Date(A.now().getTime() - s.minutesAgo * 60000)) }))),
          s.current ? null : h("span", { class: "list-item__end" }, ui.button({ label: T("sessions.signOut"), size: "sm", variant: "ghost", focusKey: "acc-session-out-" + s.id, onClick: function () { signOut(s); } }))));
      }));
      if (items.length === 1) list.appendChild(h("li", null, h("p", { class: "t-sm t-muted acc-pad" }, T("sessions.none"))));
    }
    function collapse(ids, done) {
      const rows = ids.map(function (id) { return list.querySelector('[data-id="' + id + '"]'); }).filter(Boolean);
      if (!rows.length || A.motion.reduced()) { done(); return; }
      rows.forEach(function (r, i) { A.motion.animate(r, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(16px)" }], { duration: dur("--dur-2"), delay: i * dur("--dur-1") * 0.4, fill: "forwards" }); });
      setTimeout(done, dur("--dur-2") + rows.length * dur("--dur-1") * 0.4);
    }
    function signOut(s) {
      collapse([s.id], function () {
        uset("sessions", getSessions().filter(function (x) { return x.id !== s.id; }));
        paint();
        refocus("acc-sessions-out", "acc-sec-sessions-h");
        ui.toast(T("sessions.signedOut", { device: T("sessions.device", { browser: s.browser, os: s.os }) }), { tone: "pos" });
      });
    }
    function signOutOthers() {
      const others = getSessions().filter(function (s) { return !s.current; });
      ui.confirm({ title: T("sessions.confirmTitle"), message: plural("sessions.confirmText", others.length), confirmLabel: T("sessions.signOutOthers"), tone: "danger" }).then(function (ok) {
        if (!ok) return;
        collapse(others.map(function (s) { return s.id; }), function () {
          uset("sessions", getSessions().filter(function (s) { return s.current; }));
          paint();
          refocus("acc-sec-sessions-h");
          ui.toast(plural("sessions.signedOutN", others.length), { tone: "pos" });
        });
      });
    }
    paint();
    return panel({ id: "sessions", title: T("sessions.title"), desc: T("sessions.desc"), actions: [outBtn], body: list });
  }

  /* ================= #account-prefs ================= */
  function renderPrefs(ctx) {
    const page = h("div", { class: "page acc-page" });
    page.append(accountNav("account-prefs"), header({ title: t("route.account-prefs"), lead: T("prefs.lead") }));
    const body = h("div");
    page.appendChild(body);
    load(ctx, body, "card", function () {
      const frag = h("div", { class: "stack acc-panels" }, displayPanel(ctx), feedPanel(), digestPanel(), categoriesPanel());
      focusSection(ctx);
      return frag;
    });
    return page;
  }
  function savedStatus() {
    const el = h("span", { class: "acc-status t-sm", role: "status" });
    let timer = 0;
    el.flash = function () {
      clearTimeout(timer);
      el.replaceChildren(ui.icon("check", 14), h("span", null, T("prefs.savedNow")));
      el.classList.add("is-on");
      timer = setTimeout(function () { el.classList.remove("is-on"); }, 2200);
    };
    return el;
  }
  // Keys on segmented options, so a re-render (a locale switch rebuilds the page) keeps focus on the
  // same option. Newer foundations key the options themselves; this only fills keys that are missing.
  function keyOptions(seg, prefix, values) {
    seg.querySelectorAll('[role="radio"]').forEach(function (b, i) { if (values[i] != null && !b.hasAttribute("data-focus-key")) b.setAttribute("data-focus-key", prefix + values[i]); });
  }
  // A key for a rebuilt control the builder did not key (feature detection, as above).
  function fk(el, key) { if (el && !el.hasAttribute("data-focus-key")) el.setAttribute("data-focus-key", key); return el; }
  function displayPanel(ctx) {
    const locSeg = ui.segmented({ label: T("prefs.language"), value: A.locale, focusKey: "acc-pref-locale", options: [{ value: "vi", label: T("prefs.langVi") }, { value: "en", label: T("prefs.langEn") }], onChange: function (v) { A.setLocale(v); } });
    locSeg.querySelectorAll("button").forEach(function (b, i) { b.setAttribute("lang", i === 0 ? "vi" : "en"); });
    locSeg.setAttribute("aria-labelledby", "acc-lang-l");
    keyOptions(locSeg, "acc-pref-locale-", ["vi", "en"]);
    const themeSeg = ui.segmented({ label: T("prefs.theme"), value: A.theme.get(), focusKey: "acc-pref-theme", options: [{ value: "dark", icon: "moon", label: T("prefs.dark") }, { value: "light", icon: "sun", label: T("prefs.light") }],
      onChange: function (v) { A.theme.set(v, themeSeg.querySelector('[aria-checked="true"]') || themeSeg); } });
    themeSeg.setAttribute("aria-labelledby", "acc-theme-l");
    keyOptions(themeSeg, "acc-pref-theme-", ["dark", "light"]);
    ctx.on("theme", function (v) { themeSeg.setValue(v); });
    const sys = A.motion.system();
    const motionSw = ui.switch({ id: "acc-pref-motion", label: T("prefs.motion"), help: sys ? T("prefs.motionSystem") : T("prefs.motionHelp"), checked: A.motion.reduced(), disabled: sys, onChange: function (v) { A.motion.set(v); ui.toast(v ? T("prefs.motionOn") : T("prefs.motionOff")); } });
    ctx.on("motion", function () { const i = motionSw.querySelector("input"); if (i) i.checked = A.motion.reduced(); });
    // Single-character shortcuts can fire from stray key presses or speech input (WCAG 2.1.4).
    // The switch needs AVApp.shortcuts; without it the switch is shown off-limits with a plain note.
    const sk = A.shortcuts && typeof A.shortcuts.singleKey === "function" && typeof A.shortcuts.setSingleKey === "function" ? A.shortcuts : null;
    const keysSw = ui.switch({ id: "acc-pref-shortcuts", label: T("prefs.shortcuts"), help: sk ? T("prefs.shortcutsHelp") : T("prefs.shortcutsMissing"),
      checked: sk ? !!sk.singleKey() : true, disabled: !sk,
      onChange: function (v) { sk.setSingleKey(v); ui.toast(v ? T("prefs.shortcutsOn") : T("prefs.shortcutsOff")); } });
    if (sk) ctx.on("shortcuts", function () { const i = keysSw.querySelector("input"); if (i) i.checked = !!sk.singleKey(); });
    return panel({ id: "display", title: T("prefs.displayTitle"), body: h("div", { class: "acc-rows" },
      h("div", { class: "acc-row" }, h("div", { class: "acc-row__text" }, h("span", { class: "acc-row__label", id: "acc-lang-l" }, T("prefs.language")), h("span", { class: "acc-row__help" }, T("prefs.languageHelp"))), locSeg),
      h("div", { class: "acc-row" }, h("div", { class: "acc-row__text" }, h("span", { class: "acc-row__label", id: "acc-theme-l" }, T("prefs.theme")), h("span", { class: "acc-row__help" }, T("prefs.themeHelp"))), themeSeg),
      h("div", { class: "acc-row" }, motionSw),
      h("div", { class: "acc-row" }, keysSw)) });
  }
  function feedPanel() {
    const status = savedStatus();
    // Topics, languages and sources are filters here, not the view's data, so the chips stay neutral.
    const groups = [
      { key: "topics", legend: T("prefs.topics"), values: AV.topics || [], label: function (v) { return t("topic." + v); } },
      { key: "languages", legend: T("prefs.languages"), values: ["vi", "en"], label: function (v) { return t("lang." + v); } },
      { key: "sources", legend: T("prefs.sources"), values: AV.sources || [], label: function (v) { return t("src." + v); } }
    ];
    const host = h("div", { class: "stack", style: { "--gap": "var(--sp-5)" } });
    function paint() {
      const p = getPrefs();
      host.replaceChildren.apply(host, groups.map(function (g) {
        const selected = p[g.key];
        return h("fieldset", { class: "fieldset" }, h("legend", null, g.legend, " ", h("span", { class: "t-caption" }, selected.filter(function (v) { return g.values.indexOf(v) >= 0; }).length ? T("prefs.nSelected", { n: fmt.number(selected.filter(function (v) { return g.values.indexOf(v) >= 0; }).length) }) : T("prefs.all"))),
          h("div", { class: "cluster" }, g.values.map(function (v) {
            const chip = ui.chip({ label: g.label(v), pressed: selected.indexOf(v) >= 0, onToggle: function (on) {
              const cur = getPrefs();
              const list = cur[g.key].filter(function (x) { return x !== v; });
              if (on) list.push(v);
              cur[g.key] = list;
              store.set("prefs", cur);
              status.flash();
              keep(paint);
            } });
            chip.setAttribute("data-focus-key", "acc-chip-" + g.key + "-" + v);
            return chip;
          })));
      }));
    }
    paint();
    const reset = ui.button({ label: T("prefs.clear"), size: "sm", variant: "ghost", focusKey: "acc-prefs-clear", onClick: function () {
      const cur = getPrefs(); cur.topics = []; cur.languages = []; cur.sources = [];
      store.set("prefs", cur); keep(paint); status.flash();
    } });
    return panel({ id: "feed", title: T("prefs.feedTitle"), desc: T("prefs.feedDesc"), actions: [status, reset], body: host });
  }
  function nextDigest(time, tzId) {
    const tz = (TIMEZONES.find(function (z) { return z.id === tzId; }) || TIMEZONES[0]).iana;
    const parts = time.split(":").map(Number);
    const now = A.now();
    const dtf = new Intl.DateTimeFormat("en-US", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });
    const get = function (d) { const o = {}; dtf.formatToParts(d).forEach(function (p) { o[p.type] = p.value; }); return o; };
    const local = get(now);
    const offset = Date.UTC(+local.year, +local.month - 1, +local.day, +local.hour % 24, +local.minute) - Math.floor(now.getTime() / 60000) * 60000;
    let when = Date.UTC(+local.year, +local.month - 1, +local.day, parts[0], parts[1]) - offset;
    if (when <= now.getTime()) when += DAY;
    return { at: new Date(when), tz: tz };
  }
  function digestPanel() {
    const status = savedStatus();
    const host = h("div", { class: "stack", style: { "--gap": "var(--sp-4)" } });
    function save(fn) { const n = getNotify(); fn(n); uset("notify", n); status.flash(); keep(paint); }
    function paint() {
      const n = getNotify();
      const d = n.digest;
      const sw = ui.switch({ id: "acc-digest-on", label: T("prefs.digestOn"), help: T("prefs.digestTo", { email: getProfile().email }), checked: d.enabled, onChange: function (v) { save(function (x) { x.digest.enabled = v; }); } });
      const parts = [sw];
      if (d.enabled) {
        const timeSel = ui.select({ id: "acc-digest-time", value: d.time, options: DIGEST_TIMES.map(function (v) { return { value: v, label: v }; }), onChange: function (v) { save(function (x) { x.digest.time = v; }); } });
        const tzSel = ui.select({ id: "acc-digest-tz", value: d.tz, options: TIMEZONES.map(function (z) { return { value: z.id, label: z.id + " (" + tzOffset(z.iana) + ")" }; }), onChange: function (v) { save(function (x) { x.digest.tz = v; }); } });
        const nx = nextDigest(d.time, d.tz);
        const when = new Intl.DateTimeFormat(A.locale === "vi" ? "vi-VN" : "en-US", { timeZone: nx.tz, weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hour12: false }).format(nx.at);
        parts.push(h("div", { class: "form-grid acc-digest-grid" },
          ui.field({ label: T("prefs.digestTime"), input: timeSel }),
          ui.field({ label: T("prefs.digestTz"), input: tzSel, help: T("prefs.digestTzHelp") })),
          h("p", { class: "acc-next t-sm" }, ui.icon("clock", 14), h("span", null, T("prefs.digestNext", { when: when }))));
      } else {
        parts.push(h("p", { class: "t-sm t-muted" }, T("prefs.digestOff")));
      }
      host.replaceChildren.apply(host, parts);
    }
    paint();
    return panel({ id: "digest", title: T("prefs.digestTitle"), desc: T("prefs.digestDesc"), actions: [status], body: host });
  }
  function tzOffset(iana) {
    try {
      const p = new Intl.DateTimeFormat("en-US", { timeZone: iana, timeZoneName: "shortOffset" }).formatToParts(new Date(NOW)).find(function (x) { return x.type === "timeZoneName"; });
      return p ? p.value.replace("GMT", "UTC") : iana;
    } catch (e) { return iana; }
  }
  function categoriesPanel() {
    const status = savedStatus();
    const table = h("table", { class: "table table--compact acc-cats" });
    function paint() {
      const n = getNotify();
      table.replaceChildren(
        h("caption", { class: "sr-only" }, T("prefs.catsTitle")),
        h("thead", null, h("tr", null, h("th", { scope: "col" }, T("prefs.catCol")), h("th", { scope: "col", class: "acc-cats__ch" }, T("prefs.inApp")), h("th", { scope: "col", class: "acc-cats__ch" }, T("prefs.byEmail")))),
        h("tbody", null, NOTIF_TYPES.map(function (k) {
          const cell = function (ch) {
            const locked = k === "security" && ch === "app";
            const cb = h("input", { type: "checkbox", class: "checkbox", "data-focus-key": "acc-cat-" + k + "-" + ch, "aria-label": T("prefs.catChannel", { cat: T("cat." + k), channel: ch === "app" ? T("prefs.inApp") : T("prefs.byEmail") }), disabled: locked || null, "aria-describedby": locked ? "acc-cat-lock" : null });
            cb.checked = locked || !!(n.cats[k] && n.cats[k][ch]);
            cb.addEventListener("change", function () { const x = getNotify(); x.cats[k] = x.cats[k] || { app: true, email: false }; x.cats[k][ch] = cb.checked; uset("notify", x); status.flash(); });
            return h("td", { class: "acc-cats__ch" }, h("label", { class: "acc-hit" }, cb));
          };
          return h("tr", null,
            h("th", { scope: "row" }, h("span", { class: "acc-cat" }, h("span", { class: "acc-cat__icon" }, ui.icon(NOTIF_ICON[k], 14)),
              h("span", { class: "acc-cat__text" }, h("span", { class: "acc-cat__name" }, T("cat." + k)), h("span", { class: "t-caption" }, T("cat." + k + ".help"))))),
            cell("app"), cell("email"));
        })));
    }
    paint();
    return panel({ id: "notifications", title: T("prefs.catsTitle"), desc: T("prefs.catsDesc"), actions: [status],
      body: h("div", { class: "stack", style: { "--gap": "var(--sp-3)" } }, h("div", { class: "table-wrap acc-cats-wrap" }, table), h("p", { class: "t-caption", id: "acc-cat-lock" }, T("prefs.securityLocked"))) });
  }

  /* ================= #account-keys ================= */
  function maskKey(secret) { return secret.slice(0, 8) + "••••••••••••" + secret.slice(-4); }
  function newSecret() { return "avf_" + randId(36, "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"); }
  function renderKeys(ctx) {
    const page = h("div", { class: "page acc-page" });
    const createBtn = ui.button({ label: T("keys.create"), variant: "primary", icon: "plus", attrs: { id: "acc-keys-create" } });
    page.append(accountNav("account-keys"), header({ title: t("route.account-keys"), lead: T("keys.lead"), actions: [createBtn] }));
    const body = h("div");
    page.appendChild(body);
    load(ctx, body, "table:4", function () {
      const wrap = h("div", { class: "stack acc-panels" });
      let selected = null;
      function paint() {
        const keys = demoOf(ctx) === "empty" ? [] : getKeys();
        const active = keys.filter(function (k) { return k.status === "active"; });
        const revoked = keys.filter(function (k) { return k.status !== "active"; });
        if (!active.some(function (k) { return k.id === selected; })) selected = active[0] ? active[0].id : null;
        const parts = [];
        if (!active.length) {
          parts.push(h("div", { class: "card" }, ui.empty({ icon: "key", headingLevel: "h2", title: T("keys.emptyTitle"), text: T("keys.emptyText"),
            actions: [ui.button({ label: T("keys.create"), variant: "primary", icon: "plus", onClick: function () { createKey(paint); } })] })));
        } else {
          parts.push(keysPanel(active, paint, function (id) { selected = id; keep(paint); const u = document.getElementById("acc-sec-usage"); if (u) u.scrollIntoView({ block: "start", behavior: A.motion.reduced() ? "auto" : "smooth" }); }),
            usagePanel(active, selected, function (id) { selected = id; keep(paint); refocus("acc-usage-key"); }));
        }
        parts.push(usageExample());
        if (revoked.length) parts.push(revokedPanel(revoked));
        wrap.replaceChildren.apply(wrap, parts);
      }
      createBtn.addEventListener("click", function () { createKey(paint); });
      paint();
      if (takeIntent(ctx, "new")) soon(ctx, function () { createKey(paint); });
      focusSection(ctx);
      return wrap;
    });
    return page;
  }
  function keyExpiry(k) {
    if (!k.expires) return T("keys.never");
    const left = Math.ceil((Date.parse(k.expires) - NOW) / DAY);
    return left <= 14 ? T("keys.expiresSoon", { date: fmt.date(k.expires, "medium"), n: fmt.number(Math.max(0, left)) }) : fmt.date(k.expires, "medium");
  }
  function keysPanel(active, repaint, showUsage) {
    const list = h("ul", { class: "acc-keys", role: "list" }, active.map(function (k) {
      const ratio = k.limitPerDay ? k.used24h / k.limitPerDay : 0;
      return h("li", { class: "acc-key" },
        h("div", { class: "acc-key__id" },
          h("h3", { class: "acc-key__name" }, k.name),
          h("code", { class: "acc-key__mask" }, k.masked),
          h("div", { class: "cluster acc-key__scopes" }, k.scopes.map(function (s) { return ui.badge(s, null); }))),
        h("dl", { class: "acc-kv acc-key__meta" },
          h("div", null, h("dt", null, T("keys.created")), h("dd", null, fmt.date(k.created, "medium"))),
          h("div", null, h("dt", null, T("keys.lastUsed")), h("dd", null, k.lastUsed ? fmt.relative(k.lastUsed) : T("keys.neverUsed"))),
          h("div", null, h("dt", null, T("keys.expires")), h("dd", null, keyExpiry(k)))),
        h("div", { class: "acc-key__usage" }, charts.meter(k.used24h, { max: k.limitPerDay, label: T("keys.today"), format: function (v) { return fmt.number(v); } }),
          ratio >= 0.9 ? h("span", { class: "t-caption t-neg" }, T("keys.nearLimit")) : null),
        h("div", { class: "acc-key__actions" },
          ui.button({ label: T("keys.usage"), size: "sm", icon: "chart", attrs: { "data-focus-key": "acc-key-usage-" + k.id }, onClick: function () { showUsage(k.id); } }),
          ui.iconButton({ icon: "more", size: "sm", label: T("keys.menu", { name: k.name }), attrs: { id: "acc-key-more-" + k.id }, onClick: function (e) {
            menuFrom(e.currentTarget, [
              { label: T("keys.rotate"), icon: "refresh", run: function () { rotateKey(k, repaint); } },
              { separator: true },
              { label: T("keys.revoke"), icon: "ban", tone: "danger", run: function () { revokeKey(k, repaint); } }
            ], { label: T("keys.menu", { name: k.name }) });
          } })));
    }));
    return panel({ id: "keys", title: T("keys.activeTitle"), desc: plural("keys.activeCount", active.length), body: list });
  }
  function usagePanel(active, selectedId, onSelect) {
    const k = active.find(function (x) { return x.id === selectedId; }) || active[0];
    const sel = ui.select({ id: "acc-usage-key", label: T("keys.usageFor"), value: k.id, options: active.map(function (x) { return { value: x.id, label: x.name }; }), onChange: onSelect });
    const peak = Math.max.apply(null, k.usage30d.concat([0]));
    const hot = k.usage30d.filter(function (v) { return v >= k.limitPerDay * 0.8; }).length;
    const chart = charts.area([
      { name: T("keys.calls"), values: k.usage30d, color: 1 },
      { name: T("keys.limit"), values: k.usage30d.map(function () { return k.limitPerDay; }), color: "var(--fg-3)" }
    ], { xLabels: dayLabels(30), height: 240, fill: false, title: T("keys.chartTitle", { name: k.name }), formatValue: function (v) { return fmt.number(v); } });
    return panel({ id: "usage", title: T("keys.usageTitle"), desc: T("keys.usageDesc"),
      actions: [h("div", { class: "acc-toolbar__item" }, h("label", { class: "acc-toolbar__label", for: "acc-usage-key" }, T("keys.usageFor")), sel)],
      body: h("div", { class: "stack", style: { "--gap": "var(--sp-5)" } },
        h("dl", { class: "acc-kv acc-kv--stats" },
          h("div", null, h("dt", null, T("keys.limitDay")), h("dd", { class: "t-num" }, fmt.number(k.limitPerDay))),
          h("div", null, h("dt", null, T("keys.peak")), h("dd", { class: "t-num" }, fmt.number(peak))),
          h("div", null, h("dt", null, T("keys.hotDays")), h("dd", { class: "t-num" + (hot ? " t-warn" : "") }, fmt.number(hot)))),
        fk(chart, "acc-usage-chart"),
        h("p", { class: "t-caption" }, T("keys.resetNote"))) });
  }
  function usageExample() {
    return panel({ id: "example", title: T("keys.exampleTitle"), desc: T("keys.exampleDesc"),
      body: fk(ui.codeBlock('curl -H "Authorization: Bearer avf_…" \\\n  "https://feed.ariadnev.com/v1/rankings?period=week&limit=5"', { label: T("keys.exampleTitle") }), "acc-example-code") });
  }
  function revokedPanel(revoked) {
    return h("details", { class: "acc-details acc-revoked", "data-focus-key": "acc-revoked" },
      h("summary", null, plural("keys.revokedN", revoked.length)),
      h("ul", { class: "list list--divided", role: "list" }, revoked.map(function (k) {
        return h("li", null, h("div", { class: "list-item" },
          h("span", { class: "t-muted" }, ui.icon("ban", 16)),
          h("div", { class: "list-item__main" }, h("span", { class: "list-item__title" }, k.name), h("code", { class: "acc-key__mask t-muted" }, k.masked)),
          h("span", { class: "list-item__end t-sm" }, T("keys.revokedOn", { date: fmt.date(k.revokedAt || k.lastUsed || k.created, "medium") }))));
      })));
  }
  function createKey(repaint) {
    const name = h("input", { class: "input", type: "text", maxlength: "40", autocomplete: "off", placeholder: T("keys.namePh") });
    const nameBox = fieldBox({ label: T("keys.name"), input: name, help: T("keys.nameHelp"), required: true });
    const scopes = AVX.scopes || [];
    const picked = new Set(["read:rankings"]);
    const scopeErr = h("div", { class: "field__error", role: "alert", hidden: true }, ui.icon("alert-circle", 14), h("span", null, T("keys.errScopes")));
    const scopeList = h("div", { class: "stack", style: { "--gap": "var(--sp-3)" } }, scopes.map(function (s) {
      const cb = h("input", { type: "checkbox", class: "checkbox" });
      cb.checked = picked.has(s);
      cb.addEventListener("change", function () { if (cb.checked) picked.add(s); else picked.delete(s); scopeErr.hidden = true; });
      return checkRow(cb, h("code", null, s), T("keys.scope." + s));
    }));
    const expiry = ui.select({ id: "acc-key-exp", value: "90", options: [
      { value: "30", label: T("keys.exp30") }, { value: "90", label: T("keys.exp90") }, { value: "365", label: T("keys.exp365") }, { value: "0", label: T("keys.expNever") }] });
    const expWarn = h("p", { class: "t-caption t-warn", hidden: true }, T("keys.expNeverWarn"));
    expiry.querySelector("select").addEventListener("change", function (e) { expWarn.hidden = e.target.value !== "0"; });
    let created = null;
    const p = ui.dialog({ title: T("keys.createTitle"), className: "acc-dlg", size: "md",
      body: h("form", { class: "stack acc-form", novalidate: true, onSubmit: function (e) { e.preventDefault(); dialogButton(p).click(); } },
        nameBox.el,
        h("fieldset", { class: "fieldset" }, h("legend", null, T("keys.scopes")), h("p", { class: "field__help" }, T("keys.scopesHelp")), scopeList, scopeErr),
        h("div", { class: "field" }, h("label", { class: "field__label", for: "acc-key-exp" }, T("keys.expiry")), expiry, expWarn),
        h("button", { type: "submit", hidden: true, tabindex: "-1" }, T("keys.createAction"))),
      actions: [{ label: t("ui.cancel"), value: null, variant: "secondary" }, { label: T("keys.createAction"), value: "ok", variant: "primary", run: function () {
        const v = name.value.trim();
        let bad = false;
        if (!v) { nameBox.set(T("keys.errName")); bad = true; }
        else if (getKeys().some(function (k) { return k.status === "active" && norm(k.name) === norm(v); })) { nameBox.set(T("keys.errNameTaken", { name: v })); bad = true; }
        else nameBox.set(null);
        if (!picked.size) { scopeErr.hidden = false; bad = true; }
        if (bad) { (name.getAttribute("aria-invalid") ? name : scopeList.querySelector("input")).focus(); return false; }
        const days = +expiry.querySelector("select").value;
        const secret = newSecret();
        created = { secret: secret, key: { id: "key-" + randId(6), name: v, masked: maskKey(secret), created: nowIso(), lastUsed: null, scopes: scopes.filter(function (s) { return picked.has(s); }),
          status: "active", limitPerDay: 5000, used24h: 0, usage30d: new Array(30).fill(0), expires: days ? new Date(A.now().getTime() + days * DAY).toISOString() : null, revokedAt: null } };
      } }] });
    p.then(function (v) {
      if (v !== "ok" || !created) return;
      const keys = getKeys();
      keys.unshift(created.key);
      uset("keys", keys);
      repaint();
      revealDialog(created.secret, created.key.name, false).then(function () { refocus("acc-key-more-" + created.key.id, "acc-keys-create"); });
    });
  }
  function revealDialog(secret, name, rotated) {
    const ack = h("input", { type: "checkbox", class: "checkbox", id: "acc-reveal-ack" });
    const value = h("code", { class: "acc-secret__value", tabindex: "0", "aria-label": T("keys.secretLabel") }, secret);
    const body = h("div", { class: "stack", style: { "--gap": "var(--sp-4)" } },
      ui.banner({ tone: "warn", title: T("keys.revealWarnTitle"), text: T("keys.revealWarn") }),
      h("p", null, rotated ? T("keys.revealRotated", { name: name }) : T("keys.revealFor", { name: name })),
      h("div", { class: "acc-secret" }, value, ui.button({ label: T("keys.copy"), icon: "copy", size: "sm", onClick: function () { ui.copy(secret, value); } })),
      h("label", { class: "check acc-check", for: "acc-reveal-ack" }, ack, h("span", { class: "check__text" }, h("span", { class: "check__label" }, T("keys.revealAck")))));
    const p = ui.dialog({ title: T("keys.revealTitle"), body: body, dismissible: false, className: "acc-dlg", actions: [{ label: T("keys.revealDone"), value: true, variant: "primary" }] });
    const done = dialogButton(p);
    done.disabled = true;
    ack.addEventListener("change", function () { done.disabled = !ack.checked; });
    A.motion.animate(value, [{ clipPath: "inset(0 100% 0 0)", opacity: 0.4 }, { clipPath: "inset(0 0 0 0)", opacity: 1 }], { duration: dur("--dur-4") });
    // No success toast here or after the copy: ui.copy reports its own outcome (and selects the key
    // when the clipboard refuses), and the acknowledgement checkbox confirms the key was stored.
    return p;
  }
  function rotateKey(k, repaint) {
    ui.confirm({ title: T("keys.rotateTitle", { name: k.name }), message: T("keys.rotateText"), confirmLabel: T("keys.rotateAction"), tone: "danger" }).then(function (ok) {
      if (!ok) { refocus("acc-key-more-" + k.id); return; }
      const secret = newSecret();
      const keys = getKeys();
      const x = keys.find(function (i) { return i.id === k.id; });
      if (!x) return;
      x.masked = maskKey(secret); x.created = nowIso(); x.lastUsed = null;
      uset("keys", keys);
      repaint();
      revealDialog(secret, x.name, true).then(function () { refocus("acc-key-more-" + x.id, "acc-keys-create"); });
    });
  }
  function revokeKey(k, repaint) {
    const input = h("input", { class: "input", type: "text", autocomplete: "off", spellcheck: "false", "aria-describedby": "acc-revoke-phrase" });
    const p = ui.dialog({ title: T("keys.revokeTitle", { name: k.name }), className: "acc-dlg", size: "sm",
      body: h("form", { class: "stack", novalidate: true, onSubmit: function (e) { e.preventDefault(); const b = dialogButton(p); if (!b.disabled) b.click(); } },
        h("p", null, T("keys.revokeText")),
        h("ul", { class: "acc-bullets" }, h("li", null, T("keys.revokeNow")), h("li", null, T("keys.revokeNoUndo"))),
        h("div", { class: "field" }, h("label", { class: "field__label", for: "acc-revoke-input" }, T("typed.label")),
          h("p", { class: "acc-phrase", id: "acc-revoke-phrase" }, k.name), Object.assign(input, { id: "acc-revoke-input" }))),
      actions: [{ label: t("ui.cancel"), value: false, variant: "secondary", autofocus: true }, { label: T("keys.revokeAction"), value: true, variant: "danger" }] });
    const btn = dialogButton(p);
    btn.disabled = true;
    input.addEventListener("input", function () { btn.disabled = input.value.trim() !== k.name; });
    setTimeout(function () { input.focus(); }, 30);
    p.then(function (v) {
      if (v !== true) { refocus("acc-key-more-" + k.id); return; }
      const keys = getKeys();
      const x = keys.find(function (i) { return i.id === k.id; });
      if (!x) return;
      x.status = "revoked"; x.revokedAt = nowIso(); x.used24h = 0;
      uset("keys", keys);
      repaint();
      refocus("acc-keys-create");
      ui.toast(T("keys.revoked", { name: k.name }), { tone: "neg" });
    });
  }

  /* ================= #account-ai ================= */
  // SSRF rules for custom endpoints. The server repeats the address check after DNS resolution.
  function ipv4Block(a) {
    const n = a.split(".").map(Number);
    if (n.length !== 4 || n.some(function (x) { return !(x >= 0 && x <= 255); })) return null;
    const ip = ((n[0] << 24) >>> 0) + (n[1] << 16) + (n[2] << 8) + n[3];
    const inR = function (base, bits) { const b = base.split(".").map(Number); const bv = ((b[0] << 24) >>> 0) + (b[1] << 16) + (b[2] << 8) + b[3]; const mask = bits === 0 ? 0 : (0xFFFFFFFF << (32 - bits)) >>> 0; return ((ip & mask) >>> 0) === ((bv & mask) >>> 0); };
    if (a === "169.254.169.254") return { key: "ssrf.metadata", range: "169.254.169.254" };
    const ranges = [["0.0.0.0", 8, "ssrf.thisNet"], ["127.0.0.0", 8, "ssrf.loopback"], ["10.0.0.0", 8, "ssrf.private"], ["172.16.0.0", 12, "ssrf.private"],
      ["192.168.0.0", 16, "ssrf.private"], ["169.254.0.0", 16, "ssrf.linkLocal"], ["100.64.0.0", 10, "ssrf.cgnat"], ["192.0.2.0", 24, "ssrf.doc"],
      ["198.51.100.0", 24, "ssrf.doc"], ["203.0.113.0", 24, "ssrf.doc"], ["224.0.0.0", 4, "ssrf.multicast"], ["240.0.0.0", 4, "ssrf.reserved"]];
    for (let i = 0; i < ranges.length; i++) if (inR(ranges[i][0], ranges[i][1])) return { key: ranges[i][2], range: ranges[i][0] + "/" + ranges[i][1] };
    return null;
  }
  function hostProblem(host) {
    if (host.charAt(0) === "[") {
      const v6 = host.slice(1, -1);
      if (v6 === "::1" || v6 === "::") return { key: "ssrf.loopback", vars: { host: host, range: "::1" } };
      const mapped = v6.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
      if (mapped) {
        const hi = parseInt(mapped[1], 16), lo = parseInt(mapped[2], 16);
        const v4 = [hi >> 8, hi & 255, lo >> 8, lo & 255].join(".");
        const b = ipv4Block(v4);
        if (b) return { key: b.key, vars: { host: v4, range: b.range } };
      }
      if (/^f[cd]/.test(v6)) return { key: "ssrf.private", vars: { host: host, range: "fc00::/7" } };
      if (/^fe[89ab]/.test(v6)) return { key: "ssrf.linkLocal", vars: { host: host, range: "fe80::/10" } };
      return null;
    }
    if (host === "localhost" || /\.localhost$/.test(host)) return { key: "ssrf.loopback", vars: { host: host, range: "localhost" } };
    if (/^[\d.]+$/.test(host)) { const b = ipv4Block(host); return b ? { key: b.key, vars: { host: host, range: b.range } } : null; }
    if (/\.(local|internal|lan|intranet|home\.arpa)$/.test(host) || host.indexOf(".") < 0) return { key: "ssrf.internalName", vars: { host: host } };
    return null;
  }
  function checkEndpoint(raw) {
    const v = String(raw || "").trim();
    if (!v) return { ok: false, key: "ssrf.empty" };
    let u;
    try { u = new URL(v); } catch (e) { return { ok: false, key: "ssrf.invalid" }; }
    if (u.protocol !== "https:" && u.protocol !== "http:") return { ok: false, key: "ssrf.https", vars: { scheme: u.protocol.replace(":", "") } };
    const host = u.hostname.toLowerCase();
    // The URL parser rewrites tricks such as https://2130706433/ to 127.0.0.1; say so.
    const rewritten = v.toLowerCase().indexOf(host) < 0;
    const bad = hostProblem(host);
    if (bad) return { ok: false, key: bad.key, vars: bad.vars, rewritten: rewritten ? host : null };
    if (u.protocol !== "https:") return { ok: false, key: "ssrf.https", vars: { scheme: "http" } };
    if (u.username || u.password) return { ok: false, key: "ssrf.credentials" };
    return { ok: true, host: host };
  }
  const SSRF_EXAMPLES = ["http://localhost:11434/v1", "https://192.168.1.20/v1", "https://169.254.169.254/latest/meta-data", "https://2130706433/v1", "https://[::1]:8080/v1", "https://llm.homelab.example.com/v1"];
  // A URL field with live SSRF feedback and example addresses to try.
  function endpointField(o) {
    const input = h("input", { class: "input input--mono", type: "url", id: o.id || null, autocomplete: "off", spellcheck: "false", value: o.value || "", placeholder: "https://llm.example.com/v1" });
    const box = fieldBox({ label: o.label, input: input, help: T("ai.baseUrlHelp"), required: !!o.required });
    const state = h("div", { class: "acc-ssrf-state", role: "status" });
    const exId = "acc-ssrf-ex-" + (++headSeq);
    function check() {
      const r = checkEndpoint(input.value);
      if (!input.value.trim()) { state.className = "acc-ssrf-state"; state.replaceChildren(); return r; }
      state.className = "acc-ssrf-state " + (r.ok ? "is-ok" : "is-bad");
      state.replaceChildren(ui.icon(r.ok ? "check-circle" : "ban", 16), h("span", null,
        r.ok ? T("ssrf.ok", { host: r.host }) : T(r.key, r.vars || {}),
        r.rewritten ? " " + T("ssrf.rewritten", { host: r.rewritten }) : ""));
      return r;
    }
    input.addEventListener("input", function () { check(); if (input.getAttribute("aria-invalid")) box.set(null); });
    if (o.value) setTimeout(check, 0);
    const el = h("div", { class: "stack acc-endpoint", style: { "--gap": "var(--sp-2)" } }, box.el, state,
      h("div", { class: "acc-ssrf-demo" }, h("span", { class: "t-caption", id: exId }, T("ai.tryExamples")),
        h("div", { class: "cluster", role: "group", "aria-labelledby": exId }, SSRF_EXAMPLES.map(function (ex, i) {
          return h("button", { type: "button", class: "chip chip--sm acc-chip-mono", "data-focus-key": (o.id || "acc-endpoint") + "-ex-" + i, onClick: function () { input.value = ex; box.set(null); check(); input.focus(); } }, ex);
        }))));
    return { el: el, input: input, box: box, check: check };
  }
  function providerName(p) { return p.id === "openai-compatible" ? T("ai.compatible") : p.name; }
  function renderAi(ctx) {
    const page = h("div", { class: "page acc-page" });
    page.append(accountNav("account-ai"), header({ title: t("route.account-ai"), lead: T("ai.lead") }));
    const body = h("div");
    page.appendChild(body);
    load(ctx, body, "list:5", function () {
      const wrap = h("div", { class: "stack acc-panels" });
      const tests = {};
      function paint() { keep(paintNow); }
      function paintNow() {
        wrap.replaceChildren(
          ui.banner({ tone: "info", icon: "lock", title: T("ai.secureTitle"), text: T("ai.secureText") }),
          providersPanel(paint, tests),
          featuresPanel(paint),
          ssrfPanel());
      }
      paint();
      focusSection(ctx);
      return wrap;
    });
    return page;
  }
  function aiStatusBadge(p) {
    // A verified key is a state, so it is neutral; an invalid key needs action and keeps the danger tone.
    if (p.status === "verified") return ui.badge(T("ai.status.verified"), null, { icon: "check" });
    if (p.status === "invalid") return ui.badge(T("ai.status.invalid"), "neg", { icon: "alert-circle" });
    if (p.status === "checking") return ui.badge(T("ai.status.checking"), "info");
    return ui.badge(T("ai.status.notSet"), null);
  }
  function providersPanel(repaint, tests) {
    const items = getAi();
    const list = h("ul", { class: "acc-ai", role: "list" }, items.map(function (p) {
      const test = tests[p.id];
      const actions = [];
      if (p.configured) {
        const testBtn = ui.button({ label: T("ai.test"), size: "sm", icon: "zap", disabled: p.status === "checking", attrs: { id: "acc-ai-test-" + p.id }, onClick: function () { runTest(p.id, testBtn, repaint, tests); } });
        actions.push(testBtn, ui.iconButton({ icon: "more", size: "sm", label: T("ai.menu", { name: providerName(p) }), attrs: { id: "acc-ai-more-" + p.id }, onClick: function (e) {
          menuFrom(e.currentTarget, [
            { label: T("ai.replace"), icon: "edit", run: function () { aiKeyDialog(p, repaint, tests); } },
            { label: T("ai.makeDefault"), icon: "check", disabled: p.isDefault, run: function () { setDefault(p.id); repaint(); refocus("acc-ai-more-" + p.id); ui.toast(T("ai.defaultSet", { name: providerName(p) }), { tone: "pos" }); } },
            { separator: true },
            { label: T("ai.remove"), icon: "trash", tone: "danger", run: function () { removeAi(p, repaint, tests); } }
          ], { label: T("ai.menu", { name: providerName(p) }) });
        } }));
      } else {
        actions.push(ui.button({ label: T("ai.add"), size: "sm", icon: "plus", attrs: { id: "acc-ai-add-" + p.id }, onClick: function () { aiKeyDialog(p, repaint, tests); } }));
      }
      const meta = p.configured
        ? [p.keyMasked ? h("code", { class: "acc-key__mask" }, p.keyMasked) : h("span", null, T("ai.noKey")),
          p.model ? h("span", null, p.model) : null,
          p.baseUrl ? h("span", { class: "t-mono acc-break" }, p.baseUrl) : null,
          p.lastVerified ? h("span", null, T("ai.verifiedAgo", { when: relIn(p.lastVerified) })) : null]
        : [h("span", null, T("ai.notSetHelp." + (p.id === "openai-compatible" ? "compat" : "std")))];
      return h("li", { class: "acc-ai__item", dataset: { provider: p.id } },
        h("div", { class: "list-item acc-ai__row" },
          h("span", { class: "acc-mono-mark", "aria-hidden": "true" }, providerName(p).slice(0, 1)),
          h("div", { class: "list-item__main" },
            h("span", { class: "acc-ai__title" }, h("span", { class: "list-item__title" }, providerName(p)), aiStatusBadge(p), p.isDefault ? ui.badge(T("ai.default"), "brand") : null),
            h("span", { class: "acc-ai__meta t-sm t-muted" }, meta)),
          h("span", { class: "list-item__end acc-ai__actions" }, actions)),
        test ? h("div", { class: "acc-test acc-test--" + test.tone, role: "status" }, ui.icon(test.tone === "pos" ? "check-circle" : "alert-circle", 16),
          h("div", null, h("span", null, test.text), h("span", { class: "t-caption acc-test__note" }, T("ai.simulated")))) : null,
        p.status === "invalid" && !test ? h("div", { class: "acc-test acc-test--neg" }, ui.icon("alert-circle", 16), h("span", null, T("ai.invalidHint", { error: p.lastError || "401 Unauthorized" }))) : null);
    }));
    return panel({ id: "providers", title: T("ai.providersTitle"), desc: T("ai.providersDesc"), body: list });
  }
  function setDefault(id) {
    const items = getAi();
    items.forEach(function (p) { p.isDefault = p.id === id; });
    uset("ai", items);
  }
  function verifyOutcome(p) {
    if (p.status === "invalid" || p.formatMismatch) return { ok: false, text: T("ai.fail401") };
    return { ok: true, text: T("ai.ok", { model: p.model || "", ms: fmt.number(SAMPLE.latency[p.id] || 700) }) };
  }
  function runTest(id, btn, repaint, tests) {
    busy(btn, true);
    later(950, function () {
      const items = getAi();
      const p = items.find(function (x) { return x.id === id; });
      if (!p) return;
      const out = verifyOutcome(p);
      p.status = out.ok ? "verified" : "invalid";
      p.lastVerified = nowIso();
      p.lastError = out.ok ? null : "401 Unauthorized";
      uset("ai", items);
      tests[id] = { tone: out.ok ? "pos" : "neg", text: out.text };
      repaint();
      refocus("acc-ai-test-" + id);
      const row = document.querySelector('[data-provider="' + id + '"] .acc-test');
      if (row) A.motion.animate(row, [{ opacity: 0, clipPath: "inset(0 0 100% 0)" }, { opacity: 1, clipPath: "inset(0 0 0 0)" }], { duration: dur("--dur-3") });
    });
  }
  function aiKeyDialog(p, repaint, tests) {
    const compat = p.id === "openai-compatible";
    const freeModel = compat || p.id === "openrouter";
    const prefix = SAMPLE.keyPrefix[p.id] || "";
    const key = h("input", { class: "input input--mono", type: "password", autocomplete: "off", spellcheck: "false", placeholder: prefix ? prefix + "…" : "" });
    const eye = ui.iconButton({ icon: "eye", label: T("ai.showKey"), size: "sm", onClick: function () {
      const show = key.type === "password";
      key.type = show ? "text" : "password";
      eye.replaceChildren(ui.icon(show ? "eye-off" : "eye", 14));
      eye.setAttribute("aria-label", show ? T("ai.hideKey") : T("ai.showKey"));
      eye.setAttribute("data-tooltip", show ? T("ai.hideKey") : T("ai.showKey"));
    } });
    const keyBox = fieldBox({ label: T("ai.key"), optional: compat, input: h("span", { class: "input-wrap input-wrap--end acc-keywrap" }, key, h("span", { class: "input-wrap__end" }, eye)),
      help: p.configured ? T("ai.keyReplaceHelp") : T("ai.keyHelp") });
    const warn = h("p", { class: "t-caption t-warn", role: "status" });
    key.addEventListener("input", function () {
      const v = key.value.trim();
      warn.textContent = prefix && v.length > 6 && v.indexOf(prefix) !== 0 ? T("ai.prefixWarn", { name: providerName(p), prefix: prefix }) : "";
      if (key.getAttribute("aria-invalid")) keyBox.set(null);
    });
    let model, modelBox;
    if (freeModel) {
      model = h("input", { class: "input input--mono", type: "text", autocomplete: "off", spellcheck: "false", value: p.model || "", placeholder: compat ? "llama3.1:8b" : "meta-llama/llama-3.1-8b-instruct" });
      modelBox = fieldBox({ label: T("ai.model"), input: model, help: T("ai.modelFreeHelp"), required: true });
    } else {
      const opts = SAMPLE.models[p.id] || [];
      model = ui.select({ value: p.model || opts[0], options: opts.map(function (m) { return { value: m, label: m }; }) });
      modelBox = fieldBox({ label: T("ai.model"), input: model, help: T("ai.modelHelp") });
    }
    let urlInput = null, urlBox = null;
    const parts = [];
    if (compat) {
      const ep = endpointField({ label: T("ai.baseUrl"), value: p.baseUrl || "", required: true });
      urlInput = ep.input;
      urlBox = ep.box;
      parts.push(ep.el);
    }
    parts.push(keyBox.el, warn, modelBox.el);
    const form = h("form", { class: "stack acc-form", novalidate: true, onSubmit: function (e) { e.preventDefault(); dialogButton(dlg).click(); } }, parts,
      h("p", { class: "t-caption" }, T("ai.storeNote")),
      h("button", { type: "submit", hidden: true, tabindex: "-1" }, T("ai.saveKey")));
    let pending = null;
    const dlg = ui.dialog({ title: p.configured ? T("ai.replaceTitle", { name: providerName(p) }) : T("ai.addTitle", { name: providerName(p) }), className: "acc-dlg", size: compat ? "lg" : "md", body: form,
      actions: [{ label: t("ui.cancel"), value: null, variant: "secondary" }, { label: T("ai.saveKey"), value: "ok", variant: "primary", run: function () {
        let bad = null;
        if (compat) {
          const r = checkEndpoint(urlInput.value);
          if (!r.ok) { urlBox.set(T(r.key, r.vars || {})); bad = bad || urlInput; } else urlBox.set(null);
        }
        const kv = key.value.trim();
        if (!compat && !kv && !p.configured) { keyBox.set(T("ai.errKey")); bad = bad || key; }
        else if (kv && kv.length < 20) { keyBox.set(T("ai.errKeyShort")); bad = bad || key; }
        else keyBox.set(null);
        const mv = freeModel ? model.value.trim() : model.querySelector("select").value;
        if (freeModel && !mv) { modelBox.set(T("ai.errModel")); bad = bad || model; } else if (freeModel) modelBox.set(null);
        if (bad) { bad.focus(); return false; }
        pending = { key: kv, model: mv, baseUrl: compat ? urlInput.value.trim() : null };
      } }] });
    dlg.then(function (v) {
      if (v !== "ok" || !pending) { refocus("acc-ai-more-" + p.id, "acc-ai-add-" + p.id); return; }
      const items = getAi();
      const x = items.find(function (i) { return i.id === p.id; });
      const wasConfigured = x.configured;
      if (pending.key) {
        x.keyMasked = pending.key.slice(0, Math.min(prefix.length || 3, 7)) + "••••••••••••••••" + pending.key.slice(-4);
        x.formatMismatch = !!(prefix && pending.key.indexOf(prefix) !== 0);
      } else if (!wasConfigured) { x.keyMasked = null; x.formatMismatch = false; }
      pending.key = null;
      key.value = "";
      x.model = pending.model; x.baseUrl = pending.baseUrl; x.configured = true; x.status = "checking"; x.lastError = null;
      if (!items.some(function (i) { return i.isDefault && i.configured; })) items.forEach(function (i) { i.isDefault = i.id === x.id; });
      uset("ai", items);
      delete tests[p.id];
      repaint();
      refocus("acc-ai-more-" + p.id);
      ui.toast(T("ai.savedKey", { name: providerName(p) }), { tone: "pos" });
      later(950, function () {
        const list = getAi();
        const y = list.find(function (i) { return i.id === p.id; });
        if (!y || y.status !== "checking") return;
        const out = verifyOutcome(y);
        y.status = out.ok ? "verified" : "invalid"; y.lastVerified = nowIso(); y.lastError = out.ok ? null : "401 Unauthorized";
        uset("ai", list);
        tests[p.id] = { tone: out.ok ? "pos" : "neg", text: out.text };
        if (document.querySelector(".acc-ai")) { repaint(); refocus("acc-ai-test-" + p.id); }
      });
    });
  }
  function removeAi(p, repaint, tests) {
    ui.confirm({ title: T("ai.removeTitle", { name: providerName(p) }), message: T("ai.removeText"), confirmLabel: T("ai.removeAction"), tone: "danger" }).then(function (ok) {
      if (!ok) { refocus("acc-ai-more-" + p.id); return; }
      const items = getAi();
      const x = items.find(function (i) { return i.id === p.id; });
      const wasDefault = x.isDefault;
      Object.assign(x, { configured: false, status: "not-set", keyMasked: null, model: null, lastVerified: null, baseUrl: null, isDefault: false, lastError: null, formatMismatch: false });
      if (wasDefault) { const next = items.find(function (i) { return i.configured; }); if (next) next.isDefault = true; }
      uset("ai", items);
      delete tests[p.id];
      repaint();
      refocus("acc-ai-add-" + p.id);
      ui.toast(T("ai.removed", { name: providerName(p) }));
    });
  }
  function featuresPanel(repaint) {
    const items = getAi().filter(function (p) { return p.configured; });
    const def = items.find(function (p) { return p.isDefault; });
    const feats = getAiFeatures();
    const rows = AI_FEATURES.map(function (f) {
      const id = "acc-feat-" + f;
      const opts = [{ value: "default", label: def ? T("ai.useDefault", { name: providerName(def) }) : T("ai.useDefaultNone") }]
        .concat(items.map(function (p) { return { value: p.id, label: providerName(p) }; }), [{ value: "off", label: T("ai.off") }]);
      const value = feats[f] === "default" || feats[f] === "off" || items.some(function (p) { return p.id === feats[f]; }) ? feats[f] : "default";
      const sel = ui.select({ id: id, value: value, options: opts, disabled: !items.length, onChange: function (v) {
        const x = getAiFeatures(); x[f] = v; uset("ai-features", x);
        ui.toast(T("ai.featureSaved", { feature: T("feat." + f) }), { tone: "pos" });
      } });
      return h("div", { class: "acc-row" },
        h("div", { class: "acc-row__text" }, h("label", { class: "acc-row__label", for: id }, T("feat." + f)), h("span", { class: "acc-row__help" }, T("feat." + f + ".help"))),
        h("div", { class: "acc-row__control" }, sel));
    });
    return panel({ id: "features", title: T("ai.featuresTitle"), desc: T("ai.featuresDesc"),
      body: h("div", { class: "acc-rows" }, items.length ? null : ui.banner({ tone: "neutral", text: T("ai.featuresNone") }), rows) });
  }
  function ssrfPanel() {
    const tester = endpointField({ id: "acc-ssrf-tester", label: T("ai.tester") });
    return panel({ id: "endpoint", title: T("ai.ssrfTitle"), desc: T("ai.ssrfDesc"),
      body: h("div", { class: "acc-ssrf" },
        h("div", { class: "stack", style: { "--gap": "var(--sp-3)" } },
          h("ul", { class: "acc-bullets" },
            h("li", null, T("ai.ssrfHttps")), h("li", null, T("ai.ssrfPrivate")), h("li", null, T("ai.ssrfNames")), h("li", null, T("ai.ssrfDns")), h("li", null, T("ai.ssrfRedirect"))),
          h("p", { class: "t-caption" }, T("ai.ssrfWhere"))),
        h("div", { class: "stack acc-ssrf__try", style: { "--gap": "var(--sp-2)" } }, tester.el, h("p", { class: "t-caption" }, T("ai.testerNote")))) });
  }

  /* ================= #account-privacy ================= */
  // Withdrawal and export continue while the member is on another screen, like server jobs.
  const wd = { phase: "idle", step: 0, deleted: 0, receipt: null, paint: null };
  const ex = { phase: "idle", file: null, paint: null };
  function renderPrivacy(ctx) {
    // historyHost is module state for live repaints; dropping it on leave lets the screen go.
    ctx.cleanup(function () { historyHost = null; });
    const page = h("div", { class: "page acc-page" });
    page.append(accountNav("account-privacy"), header({ title: t("route.account-privacy"), lead: T("priv.lead") }));
    const body = h("div");
    page.appendChild(body);
    load(ctx, body, "card", function () {
      const wrap = h("div", { class: "stack acc-panels" });
      const consentHost = h("div"), exportHost = h("div"), deleteHost = h("div");
      // Repaints keep focus on the same control; focusId says where it lands when that control is gone.
      // The delete panel lists consent data, so it follows the consent state.
      wd.paint = function (focusId) { keep(function () { consentHost.replaceChildren(consentPanel()); deleteHost.replaceChildren(deletePanel()); }); if (focusId) refocus(focusId); };
      ex.paint = function (focusId) { keep(function () { exportHost.replaceChildren(exportPanel()); }); if (focusId) refocus(focusId); };
      ctx.cleanup(function () { wd.paint = null; ex.paint = null; });
      consentHost.appendChild(consentPanel());
      exportHost.appendChild(exportPanel());
      deleteHost.appendChild(deletePanel());
      wrap.append(consentHost, historyPanel(), exportHost, deleteHost);
      focusSection(ctx);
      return wrap;
    });
    return page;
  }
  // One list per terms group, with each purpose's detail line, read from AVX.consentTerms.
  function termsList(items) {
    return h("ul", { class: "acc-bullets" }, items.map(function (x) {
      return h("li", null, A.loc(x.label), x.detail ? h("span", { class: "acc-bullets__detail" }, A.loc(x.detail)) : null);
    }));
  }
  function termsBlock() {
    const tm = terms();
    const group = function (key, items) { return h("div", { class: "acc-terms__group" }, h("h3", { class: "t-label acc-terms__h" }, T(key)), termsList(items)); };
    return h("div", { class: "acc-terms" },
      group("priv.purposes", tm.purposes), group("priv.collected", tm.dataCollected), group("priv.notAffected", tm.notAffected));
  }
  // What consent changes (withoutConsent / withConsent), with the state in force marked.
  function modesBlock(granted) {
    const tm = terms();
    const row = function (text, on) {
      if (!text) return null;
      return h("li", { class: "acc-modes__item" + (on ? " is-current" : ""), "aria-current": on ? "true" : null },
        h("span", { class: "acc-modes__mark", "aria-hidden": "true" }, ui.icon(on ? "check" : "dot", 14)),
        h("span", { class: "acc-modes__text" }, h("span", null, A.loc(text)), on ? h("span", { class: "acc-modes__now" }, T("priv.modeNow")) : null));
    };
    return h("ul", { class: "acc-modes", "aria-label": T("priv.modesLabel") }, row(tm.withoutConsent, !granted), row(tm.withConsent, granted));
  }
  // What this account holds for each of the member's own choices.
  function choiceSummary(id) {
    if (id === "topic-preferences") {
      const p = getPrefs();
      if (!p.topics.length && !p.languages.length && !p.sources.length) return T("priv.choiceFeedNone");
      return [
        p.topics.length ? plural("priv.nTopics", p.topics.length) : T("priv.allTopics"),
        p.languages.length ? plural("priv.nLangs", p.languages.length) : T("priv.allLangs"),
        p.sources.length ? plural("priv.nSources", p.sources.length) : T("priv.allSources")
      ].join(", ");
    }
    if (id === "saved-repos") return plural("priv.nRepos", getSaved().length) + ", " + plural("priv.nColls", getCollections().length);
    return null;
  }
  // The member's own choices (choicesKept + choicesNote): always stored and applied, with or without
  // consent, never used to learn behaviour. Dialogs show it without the links that leave the page.
  const CHOICE_LINKS = { "topic-preferences": ["priv.editChoices", "account-prefs", { focus: "feed" }], "saved-repos": ["priv.viewSaved", "saved", null] };
  function choicesBlock(prefix, links) {
    const tm = terms();
    if (!tm.choicesKept.length) return null;
    const hid = prefix + "-choices-h";
    return h("section", { class: "acc-choices", "aria-labelledby": hid },
      h("h3", { class: "t-label acc-terms__h", id: hid }, T("priv.choicesTitle")),
      h("ul", { class: "acc-bullets" }, tm.choicesKept.map(function (x) {
        const now = choiceSummary(x.id);
        const l = links ? CHOICE_LINKS[x.id] : null;
        const link = l ? h("a", { href: A.href(l[1], l[2]), "data-focus-key": prefix + "-choice-" + x.id }, T(l[0])) : null;
        return h("li", null, A.loc(x.label), now || link ? h("span", { class: "acc-bullets__detail" }, now, now && link ? " · " : null, link) : null);
      })),
      tm.choicesNote ? h("p", { class: "t-sm t-secondary acc-measure" }, A.loc(tm.choicesNote)) : null);
  }
  function choiceItems() {
    return terms().choicesKept.map(function (x) { const now = choiceSummary(x.id); return h("li", null, A.loc(x.label), now ? " (" + now + ")" : null); });
  }
  // A terms version ("2026-09") stays on one line: it never breaks at its hyphen. Every version
  // number in the text is kept whole.
  function withVersion(text) {
    return text.split(/(\b\d{4}-\d{2}\b)/).map(function (part, i) { return i % 2 ? h("span", { class: "acc-version" }, part) : part; });
  }
  // The terms' withdraw note opens with where to withdraw ("in Account > Privacy"). Everything that
  // shows it here is on that page, so its first sentence points at the control instead: in the
  // consent panel it moves focus to the withdraw button at the top of the panel; in a dialog over
  // the page it names the button. The rest, what a withdrawal deletes and keeps, is the terms' text.
  function withdrawNote(inPanel) {
    const w = terms().withdraw;
    if (!w) return null;
    const m = /^(.+?[.!?])\s+([\s\S]+)$/.exec(A.loc(w));
    const rest = m ? m[2] : "";
    let lead;
    if (inPanel) {
      const parts = T("priv.withdrawHere").split("{action}");
      const jump = h("button", { type: "button", class: "acc-inline-link", "data-focus-key": "acc-withdraw-jump", onClick: function () {
        const b = document.getElementById("acc-consent-action");
        if (!canFocus(b)) return;
        b.scrollIntoView({ block: "center", behavior: A.motion.reduced() ? "auto" : "smooth" });
        b.focus({ preventScroll: true });
      } }, T("priv.withdraw"));
      lead = parts.length === 2 ? [parts[0], jump, parts[1]] : [T("priv.withdrawOnPage", { action: T("priv.withdraw") })];
    } else {
      lead = [T("priv.withdrawOnPage", { action: T("priv.withdraw") })];
    }
    return h("p", { class: "t-sm t-secondary acc-measure" }, lead, rest ? " " + rest : null);
  }
  function purposeItems(ids, version) { return ids.map(function (id) { return h("li", null, purposeLabelFor(version, id)); }); }
  function kv(label, value, ddAttrs) { return h("div", null, h("dt", null, label), h("dd", ddAttrs || null, value)); }
  function consentPanel() {
    const c = getConsent();
    const outdated = c.granted && c.version !== currentTerms();
    const running = wd.phase === "running";
    // Status is neutral: the word and the icon carry it (lime and rose are kept for change).
    const badge = running ? ui.badge(T("priv.withdrawing"), null, { icon: "clock" })
      : c.granted ? ui.badge(T("priv.on"), null, { icon: "check" }) : ui.badge(T("priv.off"), null, { icon: "minus" });
    const everWithdrawn = getConsentHistory().some(function (x) { return x.action === "withdrawn"; });
    const facts = h("dl", { class: "acc-kv" },
      kv(T("priv.terms"), c.version, { class: "t-num acc-version" }),
      kv(c.granted ? T("priv.grantedAt") : everWithdrawn ? T("priv.withdrawnAt") : T("priv.declinedAt"), h("time", { datetime: c.at }, fmt.date(c.at, "medium"))),
      c.granted ? kv(T("priv.recorded"), plural("priv.nOpened", SAMPLE.behaviour.opened)) : null);
    // While on, the panel shows the terms the member agreed to; while off nothing is recorded,
    // and the full terms appear in the dialog that turns it on. The member's own choices show in both.
    const parts = [modesBlock(c.granted), facts];
    if (c.granted) parts.push(termsBlock());
    parts.push(choicesBlock("acc-priv", true));
    if (c.granted) parts.push(withdrawNote(true));
    if (outdated) parts.unshift(ui.banner({ tone: "warn", title: withVersion(T("priv.outdatedTitle", { version: currentTerms() })), text: T("priv.outdatedText") }));
    if (wd.phase !== "idle") parts.push(wdBlock());
    let actions;
    if (running) actions = [];
    else if (c.granted) actions = [ui.button({ label: T("priv.withdraw"), variant: "ghost", className: "btn--danger", icon: "x-circle", attrs: { id: "acc-consent-action" }, onClick: withdrawConsent })];
    else actions = [ui.button({ label: T("priv.grant"), variant: "primary", icon: "check", attrs: { id: "acc-consent-action" }, onClick: grantConsent })];
    if (outdated) actions.unshift(ui.button({ label: T("priv.review"), variant: "primary", attrs: { id: "acc-consent-review" }, onClick: grantConsent }));
    return panel({ id: "consent", title: T("priv.consentTitle"), badge: h("span", { class: "acc-inline-badge" }, badge), actions: actions, body: h("div", { class: "stack", style: { "--gap": "var(--sp-4)" } }, parts) });
  }
  // The current terms as one block: the grant dialog and the record of a grant show the same texts.
  function currentTermsBody(prefix, granted) {
    return [modesBlock(granted), termsBlock(), choicesBlock(prefix, false), withdrawNote()];
  }
  function grantConsent() {
    const ack = h("input", { type: "checkbox", class: "checkbox", id: "acc-grant-ack" });
    const p = ui.dialog({ title: T("priv.grantTitle"), className: "acc-dlg",
      body: h("div", { class: "stack", style: { "--gap": "var(--sp-4)" } },
        h("p", null, withVersion(T("priv.grantIntro", { version: currentTerms() }))),
        currentTermsBody("acc-grant", false),
        h("label", { class: "check acc-check", for: "acc-grant-ack" }, ack, h("span", { class: "check__text" }, h("span", { class: "check__label" }, withVersion(T("priv.grantAck", { version: currentTerms() })))))),
      // Focus starts on "Not now", so the terms open at their top and declining is the resting choice.
      actions: [{ label: T("priv.notNow"), value: null, variant: "secondary", autofocus: true }, { label: T("priv.grantAction"), value: "ok", variant: "primary" }] });
    const btn = dialogButton(p);
    btn.disabled = true;
    ack.addEventListener("change", function () { btn.disabled = !ack.checked; });
    p.then(function (v) {
      if (v !== "ok") { refocus("acc-consent-action", "acc-consent-review"); return; }
      const at = nowIso();
      const purposes = allPurposes();
      store.set("consent", consentRecord(true, currentTerms(), at, purposes));
      const hist = getConsentHistory(); hist.push({ action: "granted", version: currentTerms(), at: at, receipt: null, purposes: purposes }); uset("consent-history", hist);
      wd.phase = "idle"; wd.receipt = null; wd.block = null;
      ui.toast(T("priv.granted"), { tone: "pos" });
      if (wd.paint) wd.paint("acc-consent-action");
      repaintHistory();
    });
  }
  const WD_STEPS = ["stop", "opened", "reset"];
  function withdrawConsent() {
    const c = getConsent();
    ui.dialog({ title: T("priv.withdrawTitle"), className: "acc-dlg", size: "sm",
      body: h("div", { class: "stack", style: { "--gap": "var(--sp-3)" } },
        h("p", null, T("priv.withdrawIntro")),
        h("ul", { class: "acc-bullets" },
          h("li", null, T("priv.wStop")),
          h("li", null, T("priv.wDelete", { opened: plural("priv.nOpened", SAMPLE.behaviour.opened) })),
          h("li", null, T("priv.wPurposes"), h("ul", { class: "acc-bullets acc-bullets--nested" }, purposeItems(c.purposes, c.version))),
          h("li", null, T("priv.wKeep"), h("ul", { class: "acc-bullets acc-bullets--nested" }, choiceItems())))),
      actions: [{ label: t("ui.cancel"), value: false, variant: "secondary", autofocus: true }, { label: T("priv.withdrawAction"), value: true, variant: "danger" }] })
      .then(function (ok) {
        if (ok !== true) { refocus("acc-consent-action"); return; }
        const at = nowIso();
        // One withdrawal at a time: a pending step of an earlier run never resumes.
        clearTimeout(wd.timer);
        Object.assign(wd, { phase: "running", step: 0, deleted: 0, receipt: null, version: c.version, purposes: c.purposes.slice(), startedAt: at, block: null });
        store.set("consent", consentRecord(false, c.version, at, []));
        if (wd.paint) wd.paint("acc-wd-title");
        const total = SAMPLE.behaviour.opened;
        const next = function (ms) { wd.timer = setTimeout(advance, ms); };
        const advance = function () {
          if (wd.phase !== "running") return;
          if (wd.step === 1 && wd.deleted < total) {
            wd.deleted = Math.min(total, wd.deleted + 97 + Math.floor(Math.random() * 60));
            wdUpdate();
            next(A.motion.reduced() ? 40 : 90);
            return;
          }
          wd.step++;
          if (wd.step >= WD_STEPS.length) {
            wd.phase = "done";
            wd.receipt = { id: "DR-" + nowIso().slice(0, 10).replace(/-/g, "") + "-" + randId(4).toUpperCase(), at: nowIso(), version: wd.version,
              opened: total, purposes: wd.purposes, kept: terms().choicesKept.map(function (x) { return x.id; }) };
            const hist = getConsentHistory(); hist.push({ action: "withdrawn", version: wd.version, at: wd.receipt.at, receipt: wd.receipt, purposes: wd.purposes }); uset("consent-history", hist);
            if (wd.paint) wd.paint("acc-wd-title");
            else ui.toast(T("priv.doneToast"), { tone: "pos", action: { label: T("priv.viewReceipt"), run: function () { A.navigate("account-privacy", { focus: "consent" }); } } });
            repaintHistory();
            return;
          }
          wdUpdate();
          next(A.motion.reduced() ? 120 : 650);
        };
        next(500);
      });
  }
  // One progress block per withdrawal, updated in place so focus and live text stay stable.
  function wdBlock() {
    if (wd.block && wd.blockLocale !== A.locale) wd.block = null;
    if (!wd.block) {
      wd.blockLocale = A.locale;
      const title = h("h3", { class: "t-h4", id: "acc-wd-title", tabindex: "-1" });
      const rows = WD_STEPS.map(function (s) {
        const mark = h("span", { class: "acc-wsteps__mark", "aria-hidden": "true" });
        const count = h("span", { class: "t-caption t-num" });
        const sr = h("span", { class: "sr-only" });
        const li = h("li", { class: "acc-wsteps__item" }, mark,
          h("div", { class: "acc-wsteps__text" }, h("span", null, T("priv.step." + s, { n: plural("priv.nOpened", SAMPLE.behaviour.opened) })), count, sr));
        return { s: s, li: li, mark: mark, count: count, sr: sr, state: "" };
      });
      const note = h("p", { class: "t-caption", role: "status" });
      const receiptHost = h("div");
      wd.block = h("div", { class: "acc-withdraw" }, title, h("ol", { class: "acc-wsteps", "aria-label": T("priv.progressLabel") }, rows.map(function (r) { return r.li; })), note, receiptHost);
      wd.refs = { title: title, rows: rows, note: note, receiptHost: receiptHost };
    }
    wdUpdate();
    return wd.block;
  }
  function wdUpdate() {
    const r = wd.refs;
    if (!r || !wd.block) return;
    const total = SAMPLE.behaviour.opened;
    r.title.textContent = wd.phase === "done" ? T("priv.doneTitle") : T("priv.runningTitle");
    r.rows.forEach(function (row, i) {
      const done = wd.phase === "done" || i < wd.step;
      const now = wd.phase === "running" && i === wd.step;
      const state = done ? "done" : now ? "now" : "todo";
      if (row.state !== state) {
        row.state = state;
        row.li.className = "acc-wsteps__item is-" + state;
        row.mark.replaceChildren(done ? ui.icon("check", 14) : now ? h("span", { class: "spinner" }) : "");
        row.sr.textContent = " " + (done ? T("priv.stepDone") : now ? T("priv.stepNow") : T("priv.stepTodo"));
        if (done) A.motion.animate(row.mark, [{ transform: "scale(0.6)" }, { transform: "none" }], { duration: dur("--dur-2") });
      }
      if (row.s === "opened") row.count.textContent = done || now ? T("priv.deletedOf", { done: fmt.number(done ? total : wd.deleted), total: fmt.number(total) }) : "";
    });
    const note = wd.phase === "running" ? T("priv.runningNote") : "";
    if (r.note.textContent !== note) r.note.textContent = note;
    r.note.hidden = !note;
    if (wd.phase === "done" && wd.receipt && !r.receiptHost.firstChild) r.receiptHost.appendChild(receiptBlock(wd.receipt, "acc-receipt"));
  }
  function keptIds(r) { return Array.isArray(r.kept) && r.kept.length ? r.kept : terms().choicesKept.map(function (x) { return x.id; }); }
  function keptLabel(id) { const x = terms().choicesKept.find(function (c) { return c.id === id; }); return x ? A.loc(x.label) : id; }
  function receiptJson(r) {
    return JSON.stringify({ type: "behavioural-data-deletion", receipt: r.id, completedAt: r.at, termsVersion: r.version, account: "@" + getProfile().handle,
      purposesWithdrawn: r.purposes || [], deleted: { openedItems: r.opened }, kept: keptIds(r), note: "Prototype sample receipt" }, null, 2);
  }
  // The deletion receipt, in the words of the terms: purposes stopped, the data recorded with consent
  // that was deleted, and the member's own choices that stay.
  // In its own dialog the dialog title names the receipt, so the block drops its heading row.
  function receiptBlock(r, hid, inDialog) {
    const purposes = r.purposes || [];
    const data = terms().dataCollected.map(function (d) { return A.loc(d.label); }).join("; ");
    return h("section", { class: "acc-receipt", "aria-labelledby": inDialog ? null : hid },
      inDialog ? null : h("div", { class: "spread" }, h("h3", { class: "t-h4", id: hid }, T("priv.receipt")), h("code", null, r.id)),
      h("dl", { class: "acc-kv" },
        inDialog ? kv(T("priv.receiptId"), h("code", null, r.id)) : null,
        kv(T("priv.rCompleted"), fmt.date(r.at, "datetime")),
        kv(T("priv.terms"), r.version, { class: "t-num acc-version" }),
        kv(T("priv.rPurposes"), h("ul", { class: "acc-cell-list" }, purposeItems(purposes, r.version))),
        kv(T("priv.rDeleted"), [h("span", { class: "acc-receipt__data" }, data), h("span", null, plural("priv.nOpened", r.opened || 0))]),
        kv(T("priv.rKept"), h("ul", { class: "acc-cell-list" }, keptIds(r).map(function (id) { return h("li", null, keptLabel(id)); })))),
      h("div", { class: "cluster" },
        ui.button({ label: T("priv.copyReceipt"), size: "sm", icon: "copy", focusKey: hid + "-copy", onClick: function () { ui.copy(receiptJson(r)); } }),
        ui.button({ label: T("priv.downloadReceipt"), size: "sm", icon: "download", focusKey: hid + "-download", onClick: function () { downloadFile(r.id + ".json", receiptJson(r)); ui.toast(T("priv.downloaded"), { tone: "pos" }); } })));
  }
  function receiptDialog(r) {
    ui.dialog({ title: T("priv.receiptTitle"), className: "acc-dlg", body: receiptBlock(r, "acc-receipt-dlg", true),
      actions: [{ label: t("ui.close"), value: null, variant: "secondary", autofocus: true }] });
  }
  // The terms a grant agreed to: the current terms in full, an archived version as its summary.
  function termsDialog(version) {
    const a = archivedTerms(version);
    const body = a
      ? [h("p", null, withVersion(T("priv.archivedIntro", { version: version, next: a.replacedBy }))),
        h("div", { class: "acc-terms__group" }, h("h3", { class: "t-label acc-terms__h" }, T("priv.purposes")),
          h("ul", { class: "acc-bullets" }, a.purposes.map(function (p) { return h("li", null, A.loc(p.label)); })))]
      : [h("p", null, withVersion(T("priv.termsIntro", { version: version })))].concat(currentTermsBody("acc-terms-dlg", getConsent().granted));
    ui.dialog({ title: T("priv.termsTitle", { version: version }), className: "acc-dlg", body: h("div", { class: "stack", style: { "--gap": "var(--sp-4)" } }, body),
      actions: [{ label: t("ui.close"), value: null, variant: "secondary", autofocus: true }] });
  }
  let historyHost = null;
  function repaintHistory() { if (historyHost && historyHost.isConnected) { const old = historyHost; keep(function () { old.replaceWith(historyPanel()); }); } }
  // Every event keeps its record: a grant the terms version it agreed to, a withdrawal its deletion
  // receipt. What the prototype holds no record of is said once under the table, not on every row.
  // Where the panel is narrower than the table (about 640px, phones), each entry is a card instead:
  // the action badge with its version and date, the purposes as a list, the record as the action.
  // Both come from the same entries; CSS shows the one that fits the panel.
  function historyPanel() {
    const hist = getConsentHistory().slice().reverse();
    const gaps = {};
    const noRecord = function () { return h("span", { class: "t-muted" }, h("span", { "aria-hidden": "true" }, "–"), h("span", { class: "sr-only" }, T("priv.noRecord"))); };
    const entries = hist.map(function (x) {
      const labels = entryPurposeLabels(x);
      if (archivedTerms(x.version)) gaps.archived = x.version;
      if (!labels) gaps.terms = true;
      const kind = x.receipt ? "receipt" : x.action === "granted" && labels ? "terms" : null;
      if (!kind) gaps[x.action === "granted" ? "terms" : "receipt"] = true;
      const key = "acc-rec-" + x.action + "-" + x.at;
      // The entry's record as a control; in a card it is the card's one action.
      const record = function (inCard) {
        const fk = inCard ? key + "-card" : key;
        if (kind === "receipt") return ui.button({ label: inCard ? [T("priv.receipt"), " ", h("span", { class: "t-num" }, x.receipt.id)] : x.receipt.id, size: "sm", variant: inCard ? "secondary" : "link", className: "acc-rec" + (inCard ? "" : " t-num"), focusKey: fk, attrs: { "aria-label": T("priv.openReceipt", { id: x.receipt.id }) }, onClick: function () { receiptDialog(x.receipt); } });
        if (kind === "terms") return ui.button({ label: inCard ? withVersion(T("priv.termsOf", { version: x.version })) : T("priv.termsOf", { version: x.version }), size: "sm", variant: inCard ? "secondary" : "link", className: "acc-rec", focusKey: fk, onClick: function () { termsDialog(x.version); } });
        return inCard ? h("span", { class: "t-sm t-muted" }, T("priv.noRecord")) : noRecord();
      };
      const badge = function () { return x.action === "granted" ? ui.badge(T("priv.hGranted"), null, { icon: "check" }) : ui.badge(T("priv.hWithdrawn"), null, { icon: "minus" }); };
      const purposes = function () { return labels ? h("ul", { class: "acc-cell-list" }, labels.map(function (l) { return h("li", null, l); })) : null; };
      return { x: x, record: record, badge: badge, purposes: purposes };
    });
    const table = h("table", { class: "table table--compact acc-history" },
      h("caption", { class: "sr-only" }, T("priv.historyTitle")),
      h("thead", null, h("tr", null, h("th", { scope: "col" }, T("priv.hAction")), h("th", { scope: "col" }, T("priv.terms")), h("th", { scope: "col" }, T("priv.purposes")), h("th", { scope: "col" }, T("priv.hWhen")), h("th", { scope: "col" }, T("priv.hRecord")))),
      h("tbody", null, entries.map(function (e) {
        return h("tr", null,
          h("td", null, e.badge()),
          h("td", { class: "t-num acc-version" }, e.x.version),
          h("td", null, e.purposes() || noRecord()),
          h("td", null, fmt.date(e.x.at, "medium")),
          h("td", null, e.record(false)));
      })));
    const cards = h("ul", { class: "acc-hcards", role: "list", "aria-label": T("priv.historyTitle") }, entries.map(function (e) {
      return h("li", { class: "acc-hcard" },
        h("div", { class: "acc-hcard__head" }, e.badge(),
          h("span", { class: "acc-hcard__meta" },
            h("span", { class: "acc-hcard__version" }, withVersion(T("priv.hVersion", { version: e.x.version }))),
            h("span", { "aria-hidden": "true" }, " · "),
            h("time", { datetime: e.x.at }, fmt.date(e.x.at, "medium")))),
        h("div", { class: "acc-hcard__purposes" },
          h("span", { class: "t-caption acc-hcard__label" }, T("priv.purposes")),
          e.purposes() || h("span", { class: "t-sm t-muted" }, T("priv.noRecord"))),
        h("div", { class: "acc-hcard__action" }, e.record(true)));
    }));
    const notes = [];
    if (gaps.archived) notes.push(T("priv.archivedNote", { version: gaps.archived, next: archivedTerms(gaps.archived).replacedBy }));
    if (gaps.terms) notes.push(T("priv.noTermsNote"));
    if (gaps.receipt) notes.push(T("priv.noReceiptNote"));
    historyHost = panel({ id: "history", title: T("priv.historyTitle"), desc: T("priv.historyDesc"),
      body: h("div", { class: "stack acc-history-host", style: { "--gap": "var(--sp-3)" } }, h("div", { class: "table-wrap" }, table), cards,
        notes.length ? h("p", { class: "t-caption acc-history-note acc-measure" }, withVersion(notes.join(" "))) : null) });
    return historyHost;
  }
  function exportData() {
    const prof = getProfile();
    const consent = getConsent();
    const consentOut = { current: consent, history: getConsentHistory().map(function (x) { return { action: x.action, termsVersion: x.version, at: x.at, purposes: entryPurposeIds(x), receipt: x.receipt ? x.receipt.id : null }; }) };
    if (consent.granted) consentOut.openedItemsRecorded = SAMPLE.behaviour.opened;
    return {
      exportedAt: nowIso(), format: "ariadnevfeed-export/1", note: "Prototype sample data",
      profile: { name: prof.name, handle: prof.handle, email: prof.email },
      signInMethods: getProviders().filter(function (p) { return p.connected; }).map(function (p) { return { provider: p.id, since: p.since }; }),
      savedRepositories: getSaved().map(function (id) { return { repo: id, savedAt: savedAt(id) }; }),
      collections: getCollections().map(function (c) { return { name: c.name, description: c.description, repositories: c.repoIds, visibility: c.visibility, updatedAt: c.updatedAt }; }),
      preferences: { feedDefaults: getPrefs(), notifications: getNotify() },
      personalisationConsent: consentOut,
      apiKeys: getKeys().map(function (k) { return { name: k.name, maskedKey: k.masked, scopes: k.scopes, status: k.status, created: k.created, lastUsed: k.lastUsed, expires: k.expires }; }),
      aiProviders: getAi().filter(function (p) { return p.configured; }).map(function (p) { return { provider: p.id, model: p.model, baseUrl: p.baseUrl, status: p.status }; })
    };
  }
  function exportPanel() {
    const parts = [h("ul", { class: "acc-bullets acc-cols" },
      ["profile", "saved", "collections", "prefs", "consent", "keys", "ai"].map(function (k) { return h("li", null, T("exp.inc." + k)); })),
      h("p", { class: "t-caption" }, T("exp.never"))];
    let actions;
    if (ex.phase === "running") {
      parts.push(h("div", { class: "stack", style: { "--gap": "var(--sp-2)" }, role: "status" }, h("span", { class: "t-sm" }, T("exp.preparing")),
        h("div", { class: "progress progress--indeterminate", "aria-label": T("exp.preparing") }, h("div", { class: "progress__bar" }))));
      actions = [];
    } else if (ex.phase === "ready" && ex.file) {
      parts.push(ui.banner({ tone: "pos", title: T("exp.ready"), text: T("exp.readyText", { size: bytes(ex.file.text.length), when: fmt.date(ex.file.at, "datetime") }),
        actions: [ui.button({ label: T("exp.download"), size: "sm", variant: "primary", icon: "download", attrs: { id: "acc-exp-download" }, onClick: function () { downloadFile(ex.file.name, ex.file.text); ui.toast(T("exp.downloaded"), { tone: "pos" }); } })] }));
      actions = [ui.button({ label: T("exp.again"), variant: "ghost", icon: "refresh", attrs: { id: "acc-exp-again" }, onClick: startExport })];
    } else {
      actions = [ui.button({ label: T("exp.prepare"), icon: "download", attrs: { id: "acc-exp-prepare" }, onClick: startExport })];
    }
    return panel({ id: "export", title: T("exp.title"), desc: T("exp.desc"), actions: actions, body: h("div", { class: "stack", style: { "--gap": "var(--sp-3)" } }, parts) });
  }
  function startExport() {
    ex.phase = "running";
    if (ex.paint) ex.paint("acc-sec-export-h");
    later(1400, function () {
      const text = JSON.stringify(exportData(), null, 2);
      ex.file = { name: "ariadnevfeed-" + getProfile().handle + "-" + nowIso().slice(0, 10) + ".json", text: text, at: nowIso() };
      ex.phase = "ready";
      if (ex.paint) ex.paint("acc-exp-download");
      else ui.toast(T("exp.readyToast"), { tone: "pos", action: { label: T("exp.open"), run: function () { A.navigate("account-privacy", { focus: "export" }); } } });
    });
  }
  // What deleting the account removes, with counts. The page panel and the confirmation dialog show
  // the same list, because the panel sits behind the dialog's backdrop.
  function deleteFacts() {
    const consent = getConsent();
    const history = plural("del.historyN", getConsentHistory().length);
    return [
      plural("del.saved", getSaved().length),
      plural("del.collections", getCollections().length),
      plural("del.keys", getKeys().filter(function (k) { return k.status === "active"; }).length),
      plural("del.ai", getAi().filter(function (p) { return p.configured; }).length),
      consent.granted
        ? T("del.consentOn", { opened: plural("priv.nOpened", SAMPLE.behaviour.opened), history: history })
        : T("del.consentOff", { history: history }),
      T("del.methods", { handle: getProfile().handle })
    ];
  }
  function deleteList(extra) { return h("ul", { class: "acc-bullets" }, deleteFacts().concat(extra || []).map(function (x) { return h("li", null, x); })); }
  function deletePanel() {
    const btn = ui.button({ label: T("del.action"), variant: "danger", icon: "trash", attrs: { id: "acc-del-open" }, onClick: function () { deleteAccount(); } });
    return panel({ id: "delete", className: "acc-panel--danger", title: T("del.title"), desc: T("del.desc"), actions: [btn], body: deleteList([T("del.final")]) });
  }
  function deleteAccount() {
    const phrase = getProfile().handle;
    const input = h("input", { class: "input", type: "text", autocomplete: "off", spellcheck: "false", id: "acc-del-input", "aria-describedby": "acc-del-phrase" });
    const p = ui.dialog({ title: T("del.confirmTitle"), className: "acc-dlg", size: "sm",
      body: h("form", { class: "stack", novalidate: true, onSubmit: function (e) { e.preventDefault(); const b = dialogButton(p); if (!b.disabled) b.click(); } },
        ui.banner({ tone: "neg", text: T("del.confirmText") }),
        deleteList(),
        h("div", { class: "field" }, h("label", { class: "field__label", for: "acc-del-input" }, T("typed.label")), h("p", { class: "acc-phrase", id: "acc-del-phrase" }, phrase), input)),
      actions: [{ label: t("ui.cancel"), value: false, variant: "secondary", autofocus: true }, { label: T("del.confirmAction"), value: true, variant: "danger", run: function (d) {
        const b = dialogButton(p);
        if (b.getAttribute("aria-busy") === "true") return false;
        busy(b, true);
        d.querySelectorAll(".dialog__footer .btn")[0].disabled = true;
        input.disabled = true;
        later(1200, function () { p.close(true); });
        return false;
      } }] });
    const btn = dialogButton(p);
    btn.disabled = true;
    input.addEventListener("input", function () { btn.disabled = input.value.trim() !== phrase; });
    setTimeout(function () { input.focus(); }, 30);
    p.then(function (v) {
      if (v !== true) return;
      const id = me().id;
      ["profile", "providers", "sessions", "notify", "keys", "ai", "ai-features", "consent-history", "import-last"].forEach(function (k) { store.remove("acct-" + id + "-" + k); });
      ["saved", "collections", "prefs", "consent", "acct-saved-at", "notif-read"].forEach(function (k) { store.remove(k); });
      A.session.signOut({ silent: true });
      ui.toast(T("del.done"), { tone: "neutral", duration: 7000 });
    });
  }

  /* ================= #notifications ================= */
  function dayKey(d) { return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d); }
  function renderNotifications(ctx) {
    const page = h("div", { class: "page acc-page" });
    const markBtn = ui.button({ label: T("notif.markAll"), icon: "check" });
    page.append(accountNav("notifications"), header({ title: t("route.notifications"), lead: h("p", { class: "t-lead", "data-lead": "" }),
      actions: [ui.button({ label: T("notif.settings"), variant: "ghost", icon: "sliders", href: A.href("account-prefs", { focus: "notifications" }) }), markBtn] }));
    const body = h("div");
    page.appendChild(body);
    let tab = ctx.query.tab === "all" ? "all" : (unreadCount() ? "unread" : "all");
    load(ctx, body, "list:6", function () {
      const wrap = h("div", { class: "stack", style: { "--gap": "var(--sp-5)" } });
      const live = liveRegion();
      const listHost = h("div", { id: "acc-notif-panel", class: "acc-npanel", role: "tabpanel" });
      function all() { return demoOf(ctx) === "empty" ? [] : (AVX.notifications || []).slice().sort(function (a, b) { return Date.parse(b.at) - Date.parse(a.at); }); }
      function paint(fade) {
        const items = all();
        const unread = items.filter(function (n) { return !isRead(n); });
        const lead = page.querySelector("[data-lead]");
        if (lead) lead.textContent = unread.length ? plural("notif.lead", unread.length) : T("notif.leadNone");
        markBtn.disabled = unread.length === 0;
        const tabs = ui.tabs({ label: T("notif.tabs"), value: tab, items: [
          { value: "unread", label: T("notif.unread"), count: unread.length, id: "acc-n-unread", controls: "acc-notif-panel" },
          { value: "all", label: T("notif.all"), count: items.length, id: "acc-n-all", controls: "acc-notif-panel" }],
          onChange: function (v) { tab = v; paint(); const b = wrap.querySelector('[role="tab"][aria-selected="true"]'); if (b) b.focus(); } });
        listHost.setAttribute("aria-labelledby", tab === "unread" ? "tab-acc-n-unread" : "tab-acc-n-all");
        const shown = tab === "unread" ? unread : items;
        if (!shown.length) {
          listHost.replaceChildren(h("div", { class: "card" }, items.length
            ? ui.empty({ icon: "check-circle", headingLevel: "h2", title: T("notif.caughtUp"), text: T("notif.caughtUpText"), actions: [ui.button({ label: T("notif.showAll"), variant: "secondary", focusKey: "acc-notif-showall", onClick: function () { tab = "all"; paint(); } })] })
            : ui.empty({ icon: "bell", headingLevel: "h2", title: T("notif.emptyTitle"), text: T("notif.emptyText"), actions: [ui.button({ label: T("notif.settings"), variant: "secondary", icon: "sliders", focusKey: "acc-notif-empty-settings", href: A.href("account-prefs", { focus: "notifications" }) })] })));
        } else {
          const groups = [];
          const today = dayKey(A.now());
          const yesterday = dayKey(new Date(A.now().getTime() - DAY));
          shown.forEach(function (n) {
            const k = dayKey(new Date(n.at));
            let g = groups.find(function (x) { return x.k === k; });
            if (!g) { g = { k: k, label: k === today ? T("notif.today") : k === yesterday ? T("notif.yesterday") : fmt.date(n.at, "long"), items: [] }; groups.push(g); }
            g.items.push(n);
          });
          listHost.replaceChildren.apply(listHost, groups.map(function (g, gi) {
            return h("section", { class: "acc-ngroup", "aria-labelledby": "acc-ng-" + gi },
              h("h2", { class: "acc-ngroup__title", id: "acc-ng-" + gi }, g.label),
              h("ul", { class: "card acc-nlist", role: "list" }, g.items.map(function (n) { return notifRow(n, function () { paint(); }); })));
          }));
        }
        wrap.replaceChildren(tabs, listHost, live);
        if (fade) {
          wrap.querySelectorAll(".acc-nrow__dot").forEach(function (d) { A.motion.animate(d, [{ transform: "scale(1)", opacity: 1 }, { transform: "scale(0)", opacity: 0 }], { duration: dur("--dur-3"), fill: "forwards" }); });
        }
      }
      markBtn.addEventListener("click", function () {
        const ids = all().map(function (n) { return n.id; });
        const before = readIds();
        if (tab === "unread") {
          // Show the dots leaving before the unread list empties.
          wrap.querySelectorAll(".acc-nrow__dot").forEach(function (d) { A.motion.animate(d, [{ transform: "scale(1)", opacity: 1 }, { transform: "scale(0)", opacity: 0 }], { duration: dur("--dur-2"), fill: "forwards" }); });
        }
        markRead(ids);
        setTimeout(function () { paint(tab === "all"); }, tab === "unread" && !A.motion.reduced() ? dur("--dur-2") : 0);
        say(live, T("notif.allRead"));
        ui.toast(T("notif.allRead"), { tone: "pos", action: { label: t("ui.undo"), run: function () { store.set("notif-read", before); syncBell(); if (wrap.isConnected) paint(); } } });
      });
      paint();
      return wrap;
    });
    return page;
  }
  function notifRow(n, repaint) {
    const unread = !isRead(n);
    return h("li", { class: "acc-nrow" + (unread ? " is-unread" : "") },
      h("a", { class: "acc-nrow__link", href: A.href(n.route), "data-focus-key": "acc-nrow-" + n.id, onClick: function () { markRead([n.id]); } },
        h("span", { class: "acc-cat__icon acc-nrow__icon", "aria-hidden": "true" }, ui.icon(NOTIF_ICON[n.type] || NOTIF_ICON.system, 16)),
        h("span", { class: "acc-nrow__main" },
          h("span", { class: "acc-nrow__title" }, A.loc(n.title), unread ? h("span", { class: "sr-only" }, " (" + T("notif.unreadSr") + ")") : null),
          n.body ? h("span", { class: "acc-nrow__body" }, A.loc(n.body)) : null,
          h("span", { class: "acc-nrow__meta" }, T("notif.type." + n.type), " · ", h("time", { datetime: n.at, title: fmt.date(n.at, "datetime") }, fmt.relative(n.at)))),
        unread ? h("span", { class: "acc-nrow__dot", "aria-hidden": "true" }) : null),
      unread ? ui.iconButton({ icon: "check", size: "sm", label: T("notif.markOne", { title: A.loc(n.title) }), className: "acc-nrow__mark", focusKey: "acc-nmark-" + n.id, onClick: function () {
        markRead([n.id]);
        repaint();
        const tabSel = document.querySelector('.acc-page [role="tab"][aria-selected="true"]');
        if (tabSel) refocus(tabSel.id);
      } }) : null);
  }

  /* ================= Strings ================= */
  A.i18n.add({
    vi: {
      "route.import-stars": "Nhập star từ GitHub",
      "acc.starsWord": "star",
      "acc.error.title": "Không tải được trang này",
      "acc.error.text": "Dịch vụ tài khoản không phản hồi. Dữ liệu của bạn vẫn an toàn; thử lại sau ít phút.",
      "acc.error.retry": "Thử lại",
      "acc.nav.label": "Tài khoản",
      "acc.nav.unreadSr": "chưa đọc",
      "acc.typed.label": "Nhập chính xác nội dung dưới đây để xác nhận",

      "acc.saved.import": "Nhập star từ GitHub",
      "acc.saved.searchPh": "Lọc theo tên, mô tả hoặc chủ đề",
      "acc.saved.searchLabel": "Lọc repo đã lưu",
      "acc.saved.toolbar": "Lọc và sắp xếp",
      "acc.saved.sortLabel": "Sắp xếp repo đã lưu",
      "acc.saved.sortShort": "Sắp xếp",
      "acc.saved.sort.recent": "Mới lưu gần đây",
      "acc.saved.sort.stars": "Nhiều star nhất",
      "acc.saved.sort.growth": "Tăng nhanh nhất tuần",
      "acc.saved.sort.name": "Tên A–Z",
      "acc.saved.viewLabel": "Kiểu hiển thị",
      "acc.saved.viewList": "Dạng bảng",
      "acc.saved.viewGrid": "Dạng lưới",
      "acc.saved.selectAll": "Chọn tất cả",
      "acc.saved.selection": "Repo đã chọn",
      "acc.saved.addTo": "Thêm vào bộ sưu tập",
      "acc.saved.remove": "Bỏ lưu",
      "acc.saved.clearSel": "Bỏ chọn",
      "acc.saved.restored": "Đã khôi phục",
      "acc.saved.openRepo": "Mở trang repo",
      "acc.saved.addToOne": "Thêm vào bộ sưu tập…",
      "acc.saved.removeOne": "Bỏ lưu",
      "acc.saved.rowMenu": "Thao tác cho {repo}",
      "acc.saved.savedAgo": "Lưu {when}",
      "acc.saved.colSelect": "Chọn",
      "acc.saved.colRepo": "Repo",
      "acc.saved.colLang": "Ngôn ngữ",
      "acc.saved.colStars": "Star",
      "acc.saved.colWeek": "Tăng 7 ngày",
      "acc.saved.colTrend": "30 ngày",
      "acc.saved.colSaved": "Đã lưu",
      "acc.saved.colActions": "Thao tác",
      "acc.saved.selectOne": "Chọn {repo}",
      "acc.saved.trendLabel": "Star 30 ngày qua của {repo}",
      "acc.saved.langLabel": "Lọc theo ngôn ngữ",
      "acc.saved.langAll": "Mọi ngôn ngữ",
      "acc.saved.langCount": "{lang} ({n})",
      "acc.saved.leadEmpty": "Repo bạn lưu sẽ xuất hiện ở đây.",
      "acc.saved.lead.one": "{count} repo đã lưu",
      "acc.saved.lead.other": "{count} repo đã lưu",
      "acc.saved.countAll.one": "Hiển thị {count} repo",
      "acc.saved.countAll.other": "Hiển thị tất cả {count} repo",
      "acc.saved.countSome": "Hiển thị {shown} trên {total} repo",
      "acc.saved.selected.one": "Đã chọn {count} repo",
      "acc.saved.selected.other": "Đã chọn {count} repo",
      "acc.saved.removed.one": "Đã bỏ lưu {count} repo",
      "acc.saved.removed.other": "Đã bỏ lưu {count} repo",
      "acc.saved.noMatch": "Không có repo khớp bộ lọc",
      "acc.saved.noMatchText": "Thử từ khoá khác hoặc bỏ bộ lọc ngôn ngữ.",
      "acc.saved.clearFilters": "Xoá bộ lọc",
      "acc.saved.teachButton": "Lưu",
      "acc.saved.emptyTitle": "Chưa lưu repo nào",
      "acc.saved.emptyText": "Bấm Lưu trên trang repo hoặc trong Xếp hạng để theo dõi tăng trưởng của repo đó ở đây, rồi gom chúng vào bộ sưu tập. Hoặc nhập các repo bạn đã star trên GitHub.",
      "acc.saved.emptyRankings": "Mở Xếp hạng",

      "acc.pick.heading.one": "Thêm {count} repo vào",
      "acc.pick.heading.other": "Thêm {count} repo vào",
      "acc.pick.added.one": "Đã thêm {count} repo vào “{name}”",
      "acc.pick.added.other": "Đã thêm {count} repo vào “{name}”",
      "acc.pick.already": "Các repo này đã có trong “{name}”",
      "acc.pick.new": "Bộ sưu tập mới…",
      "acc.pick.open": "Mở",
      "acc.pick.label": "Chọn bộ sưu tập",

      "acc.coll.name": "Tên",
      "acc.coll.nameHelp": "Tối đa 60 ký tự. Chỉ bạn thấy, trừ khi bạn chia sẻ liên kết.",
      "acc.coll.counter": "{n}/{max}",
      "acc.coll.errEmpty": "Nhập tên cho bộ sưu tập.",
      "acc.coll.errTaken": "Bạn đã có bộ sưu tập tên “{name}”. Chọn tên khác.",
      "acc.coll.willAdd.one": "{count} repo đã chọn sẽ được thêm vào bộ sưu tập mới.",
      "acc.coll.willAdd.other": "{count} repo đã chọn sẽ được thêm vào bộ sưu tập mới.",
      "acc.coll.desc": "Mô tả",
      "acc.coll.create": "Tạo bộ sưu tập",
      "acc.coll.editTitle": "Sửa bộ sưu tập",
      "acc.coll.newTitle": "Bộ sưu tập mới",
      "acc.coll.saveChanges": "Lưu thay đổi",
      "acc.coll.updated": "Đã lưu “{name}”",
      "acc.coll.created": "Đã tạo “{name}”",
      "acc.coll.deleteTitle": "Xoá “{name}”?",
      "acc.coll.deleteText": "Repo trong bộ sưu tập vẫn nằm trong danh sách đã lưu. Liên kết chia sẻ, nếu có, sẽ ngừng hoạt động.",
      "acc.coll.deleteAction": "Xoá bộ sưu tập",
      "acc.coll.deleted": "Đã xoá “{name}”",
      "acc.coll.restored": "Đã khôi phục “{name}”",
      "acc.coll.new": "Bộ sưu tập mới",
      "acc.coll.lead": "{n} · {r}",
      "acc.coll.count.one": "{count} bộ sưu tập",
      "acc.coll.count.other": "{count} bộ sưu tập",
      "acc.coll.repos.one": "{count} repo",
      "acc.coll.repos.other": "{count} repo",
      "acc.coll.leadEmpty": "Gom repo theo chủ đề để theo dõi và chia sẻ.",
      "acc.coll.emptyTitle": "Chưa có bộ sưu tập nào",
      "acc.coll.emptyText": "Bộ sưu tập gom các repo cùng chủ đề để bạn so sánh tốc độ tăng star và chia sẻ bằng một liên kết chỉ đọc. Bắt đầu từ các repo bạn đã lưu.",
      "acc.coll.fromSaved": "Xem repo đã lưu",
      "acc.coll.menu": "Thao tác cho “{name}”",
      "acc.coll.open": "Mở",
      "acc.coll.edit": "Đổi tên và mô tả",
      "acc.coll.share": "Chia sẻ",
      "acc.coll.delete": "Xoá",
      "acc.coll.noDesc": "Chưa có mô tả.",
      "acc.coll.more": "và {n} repo khác",
      "acc.coll.noRepos": "Chưa có repo nào.",
      "acc.coll.week": "7 ngày",
      "acc.coll.public": "Chia sẻ qua liên kết",
      "acc.coll.private": "Riêng tư",
      "acc.coll.updated2": "Cập nhật {when}",
      "acc.coll.missingCrumb": "Không tìm thấy",
      "acc.coll.missing": "Không tìm thấy bộ sưu tập",
      "acc.coll.missingText": "Bộ sưu tập “{id}” không tồn tại hoặc đã bị xoá.",
      "acc.coll.backToList": "Về danh sách bộ sưu tập",
      "acc.coll.sharing": "Đang chia sẻ",
      "acc.coll.addRepos": "Thêm repo",
      "acc.coll.emptyOneTitle": "Bộ sưu tập này chưa có repo",
      "acc.coll.emptyOneText": "Thêm repo từ danh sách đang theo dõi để xem tổng tăng trưởng và sắp xếp theo thứ tự của bạn.",

      "acc.share.title": "Chia sẻ bộ sưu tập",
      "acc.share.toggle": "Liên kết chỉ đọc công khai",
      "acc.share.toggleHelp": "Ai có liên kết đều xem được. Tắt bất cứ lúc nào để thu hồi.",
      "acc.share.on": "Đã bật liên kết chia sẻ",
      "acc.share.off": "Đã tắt liên kết chia sẻ; liên kết cũ không còn mở được",
      "acc.share.link": "Liên kết chia sẻ",
      "acc.share.copy": "Sao chép",
      "acc.share.sees": "Người xem thấy tên, mô tả và danh sách repo theo thứ tự của bạn.",
      "acc.share.cannot": "Họ không sửa được và không thấy tài khoản hay các bộ sưu tập khác của bạn.",
      "acc.share.rotate": "Tạo liên kết mới",
      "acc.share.rotated": "Đã tạo liên kết mới; liên kết cũ ngừng hoạt động",
      "acc.share.protoNote": "Bản mẫu: liên kết chỉ minh hoạ, chưa có trang công khai nào được tạo.",

      "acc.growth.series": "Star tăng mỗi ngày",
      "acc.growth.chartTitle": "Star tăng mỗi ngày của bộ sưu tập {name}, 30 ngày",
      "acc.growth.barsTitle": "Star tăng trong 7 ngày theo repo",
      "acc.growth.title": "Tăng trưởng",
      "acc.growth.desc": "Tổng hợp từ ảnh chụp star hằng ngày của các repo trong bộ sưu tập.",
      "acc.growth.stars": "Tổng star",
      "acc.growth.week": "Tăng 7 ngày",
      "acc.growth.fastest": "Tăng nhanh nhất",
      "acc.growth.daily": "Star tăng mỗi ngày, 30 ngày",
      "acc.growth.byRepo": "Tăng 7 ngày theo repo",

      "acc.order.moved": "Đã chuyển {repo} tới vị trí {pos} trên {total}",
      "acc.order.handle": "Đổi thứ tự {repo}",
      "acc.order.removed": "Đã bỏ {repo} khỏi “{name}”",
      "acc.order.restored": "Đã đưa {repo} trở lại",
      "acc.order.rowMenu": "Thao tác cho {repo}",
      "acc.order.top": "Đưa lên đầu",
      "acc.order.up": "Lên một bậc",
      "acc.order.down": "Xuống một bậc",
      "acc.order.remove": "Bỏ khỏi bộ sưu tập",
      "acc.order.title": "Repo trong bộ sưu tập",
      "acc.order.desc": "Thứ tự này cũng là thứ tự người xem thấy qua liên kết chia sẻ.",
      "acc.order.hint": "Kéo tay nắm để đổi thứ tự. Với bàn phím: chọn tay nắm rồi dùng mũi tên lên hoặc xuống, Home hoặc End.",

      "acc.addRepos.search": "Tìm repo theo tên hoặc mô tả",
      "acc.addRepos.none": "Chọn ít nhất một repo.",
      "acc.addRepos.all": "Mọi repo đang theo dõi đều đã có trong bộ sưu tập này.",
      "acc.addRepos.noMatch": "Không có repo khớp. Thử tên khác.",
      "acc.addRepos.saved": "Đã lưu",
      "acc.addRepos.title": "Thêm repo vào “{name}”",
      "acc.addRepos.add": "Thêm vào bộ sưu tập",

      "acc.imp.lead": "Lưu các repo bạn đã star trên GitHub, chỉ những repo AriadnevFeed đang theo dõi.",
      "acc.imp.stepsLabel": "Các bước nhập",
      "acc.imp.step.connect": "Kết nối",
      "acc.imp.step.read": "Đọc star",
      "acc.imp.step.review": "Chọn repo",
      "acc.imp.step.done": "Xong",
      "acc.imp.stepDone": "(đã xong)",
      "acc.imp.readyTitle": "Sẵn sàng đọc star từ GitHub",
      "acc.imp.connectTitle": "Kết nối GitHub",
      "acc.imp.connectText": "AriadnevFeed đọc danh sách star công khai của bạn, đối chiếu với các repo đang theo dõi, rồi để bạn chọn repo nào cần lưu. Chưa có gì được lưu cho tới bước cuối.",
      "acc.imp.scopeRead": "Chỉ đọc hồ sơ công khai và danh sách star công khai.",
      "acc.imp.scopeNoWrite": "Không ghi gì lên GitHub và không star thay bạn.",
      "acc.imp.scopeOnly": "Repo riêng tư không được đọc.",
      "acc.imp.linkedAs": "Đã kết nối GitHub: {account}",
      "acc.imp.linked": "Đã kết nối",
      "acc.imp.start": "Bắt đầu đọc star",
      "acc.imp.notLinked": "Tài khoản này chưa kết nối GitHub. Kết nối xong, GitHub cũng thành một cách đăng nhập của bạn.",
      "acc.imp.connect": "Kết nối GitHub",
      "acc.imp.connectedToast": "Đã kết nối GitHub (bản mẫu: mô phỏng, không mở trang GitHub)",
      "acc.imp.last": "Lần nhập gần nhất {when}: {n}.",
      "acc.imp.repoCount.one": "{count} repo",
      "acc.imp.repoCount.other": "{count} repo",
      "acc.imp.readingTitle": "Đang đọc star từ GitHub",
      "acc.imp.waiting": "GitHub yêu cầu chờ trước trang tiếp theo. Tiếp tục sau {s} giây.",
      "acc.imp.reading": "Đang đọc trang {page} trên {pages}",
      "acc.imp.progressLabel": "Tiến độ đọc star",
      "acc.imp.progressText": "Đã đọc {done} trên {total} star",
      "acc.imp.cRead": "Đã đọc",
      "acc.imp.cNew": "Có thể lưu",
      "acc.imp.cAlready": "Đã lưu sẵn",
      "acc.imp.cSkipped": "Bỏ qua",
      "acc.imp.cancel": "Dừng nhập",
      "acc.imp.cancelled": "Đã dừng nhập. Chưa có repo nào được lưu.",
      "acc.imp.readyToast": "Đã đọc xong star từ GitHub. Chọn repo để lưu.",
      "acc.imp.readyOpen": "Chọn repo",
      "acc.imp.errorTitle": "Không đọc tiếp được từ GitHub",
      "acc.imp.errorBanner": "GitHub trả về lỗi {code}",
      "acc.imp.errorText": "Đã đọc {n} trên {total} star trước khi lỗi. Chưa có repo nào được lưu; thử lại sẽ đọc từ đầu.",
      "acc.imp.retry": "Thử lại",
      "acc.imp.back": "Quay lại",
      "acc.imp.reviewTitle": "Chọn repo để lưu",
      "acc.imp.reviewSummary": "Đã đọc {read} star: {fresh} có thể lưu, {already} đã có trong danh sách lưu, {skipped} bị bỏ qua.",
      "acc.imp.onlySave": "Chỉ lưu",
      "acc.imp.nothingNew": "Không có repo mới để lưu",
      "acc.imp.nothingNewText": "Mọi repo khớp đều đã nằm trong danh sách lưu của bạn.",
      "acc.imp.toSaved": "Xem repo đã lưu",
      "acc.imp.bulkLabel": "Thêm mục đã chọn vào",
      "acc.imp.saveN.one": "Lưu {count} repo",
      "acc.imp.saveN.other": "Lưu {count} repo",
      "acc.imp.collFor": "Bộ sưu tập cho {repo}",
      "acc.imp.selectAll": "Chọn tất cả",
      "acc.imp.apply": "Áp dụng",
      "acc.imp.appliedTo": "Mục đã chọn sẽ vào “{name}”",
      "acc.imp.appliedNone": "Mục đã chọn sẽ chỉ được lưu",
      "acc.imp.restart": "Nhập lại từ đầu",
      "acc.imp.alreadyN.one": "{count} repo đã có trong danh sách lưu",
      "acc.imp.alreadyN.other": "{count} repo đã có trong danh sách lưu",
      "acc.imp.alreadyNone": "Không có repo nào đã lưu sẵn.",
      "acc.imp.skippedN.one": "{count} star bị bỏ qua",
      "acc.imp.skippedN.other": "{count} star bị bỏ qua",
      "acc.imp.skipUntracked.one": "{count} repo AriadnevFeed chưa theo dõi",
      "acc.imp.skipUntracked.other": "{count} repo AriadnevFeed chưa theo dõi",
      "acc.imp.skipArchived.one": "{count} repo đã lưu trữ (archived)",
      "acc.imp.skipArchived.other": "{count} repo đã lưu trữ (archived)",
      "acc.imp.skipUnavailable.one": "{count} repo đã bị xoá hoặc chuyển sang riêng tư",
      "acc.imp.skipUnavailable.other": "{count} repo đã bị xoá hoặc chuyển sang riêng tư",
      "acc.imp.skipNote": "AriadnevFeed chỉ lưu những repo nằm trong danh sách đang theo dõi, để repo nào cũng có số liệu tăng trưởng.",
      "acc.imp.doneTitle.one": "Đã lưu {count} repo từ GitHub",
      "acc.imp.doneTitle.other": "Đã lưu {count} repo từ GitHub",
      "acc.imp.doneColl.one": "{count} repo được thêm vào “{name}”",
      "acc.imp.doneColl.other": "{count} repo được thêm vào “{name}”",
      "acc.imp.doneAlready.one": "{count} repo đã có sẵn, giữ nguyên",
      "acc.imp.doneAlready.other": "{count} repo đã có sẵn, giữ nguyên",
      "acc.imp.doneSkipped.one": "{count} star bị bỏ qua",
      "acc.imp.doneSkipped.other": "{count} star bị bỏ qua",
      "acc.imp.openColl": "Mở “{name}”",
      "acc.imp.again": "Nhập lại",

      "acc.profile.lead": "Tên, tên người dùng và cách bạn đăng nhập.",
      "acc.profile.dangerPointer": "Cần xuất dữ liệu hoặc xoá tài khoản?",
      "acc.profile.dangerLink": "Mở Quyền riêng tư",
      "acc.profile.title": "Hồ sơ",
      "acc.profile.name": "Tên hiển thị",
      "acc.profile.nameHelp": "Hiện trên các bộ sưu tập bạn chia sẻ.",
      "acc.profile.handle": "Tên người dùng",
      "acc.profile.handleHelp": "3 đến 39 ký tự: chữ thường, số và dấu gạch ngang.",
      "acc.profile.save": "Lưu hồ sơ",
      "acc.profile.reset": "Hoàn lại",
      "acc.profile.errName": "Nhập tên hiển thị.",
      "acc.profile.errHandleShort": "Tên người dùng cần ít nhất 3 ký tự.",
      "acc.profile.errHandleChars": "Chỉ dùng chữ thường không dấu, số và dấu gạch ngang.",
      "acc.profile.errHandleDash": "Không bắt đầu hoặc kết thúc bằng dấu gạch ngang, và không dùng hai dấu liền nhau.",
      "acc.profile.errHandleTaken": "@{handle} đã có người dùng. Thử tên khác.",
      "acc.profile.email": "Email",
      "acc.profile.emailHelp": "Dùng cho liên kết đăng nhập và bản tin. Không hiển thị công khai.",
      "acc.profile.changeEmail": "Đổi email",
      "acc.profile.pendingTitle": "Đang chờ xác minh email mới",
      "acc.profile.pendingText": "Mở liên kết đã gửi tới {email}. Email hiện tại vẫn được dùng cho tới khi bạn xác minh.",
      "acc.profile.cancelChange": "Huỷ yêu cầu",
      "acc.profile.changeCancelled": "Đã huỷ yêu cầu đổi email",
      "acc.profile.saved": "Đã lưu hồ sơ",
      "acc.profile.avatarNote": "Ảnh đại diện lấy từ chữ cái đầu của tên.",
      "acc.profile.newEmail": "Email mới",
      "acc.profile.newEmailHelp": "Chúng tôi gửi liên kết xác minh tới địa chỉ này.",
      "acc.profile.sendLink": "Gửi liên kết xác minh",
      "acc.profile.errEmail": "Nhập email đúng dạng, ví dụ ten@example.vn.",
      "acc.profile.errSameEmail": "Đây là email bạn đang dùng.",
      "acc.profile.linkSent": "Đã gửi liên kết xác minh tới {email} (bản mẫu: không gửi email thật)",

      "acc.methods.title": "Cách đăng nhập",
      "acc.methods.desc": "Giữ ít nhất một cách. Có hai cách thì an toàn hơn, không lo bị khoá ngoài.",
      "acc.methods.disconnect": "Gỡ",
      "acc.methods.connect": "Kết nối",
      "acc.methods.email": "Liên kết qua email",
      "acc.methods.current": "Phiên này",
      "acc.methods.connectedAs": "{account} · từ {when}",
      "acc.methods.notConnected.github": "Chưa kết nối. Đăng nhập bằng tài khoản GitHub.",
      "acc.methods.notConnected.google": "Chưa kết nối. Đăng nhập bằng tài khoản Google.",
      "acc.methods.notConnected.email": "Chưa bật. Nhận liên kết đăng nhập qua email.",
      "acc.methods.lastOne": "Đây là cách đăng nhập duy nhất. Thêm cách khác trước khi gỡ.",
      "acc.methods.connected.github": "Đã kết nối GitHub (bản mẫu: mô phỏng)",
      "acc.methods.connected.google": "Đã kết nối Google (bản mẫu: mô phỏng)",
      "acc.methods.connected.email": "Đã bật đăng nhập bằng liên kết email",
      "acc.methods.disconnectTitle": "Gỡ {provider}?",
      "acc.methods.disconnectText": "Bạn sẽ không đăng nhập bằng cách này được nữa. Các phiên đang mở vẫn giữ nguyên.",
      "acc.methods.disconnected": "Đã gỡ {provider}",

      "acc.sessions.title": "Phiên và thiết bị",
      "acc.sessions.desc": "Các nơi tài khoản đang đăng nhập. Vị trí được ước tính theo địa chỉ IP.",
      "acc.sessions.signOutOthers": "Đăng xuất các thiết bị khác",
      "acc.sessions.device": "{browser} trên {os}",
      "acc.sessions.thisDevice": "Thiết bị này",
      "acc.sessions.meta": "{city} · {ip} · {when}",
      "acc.sessions.activeNow": "đang hoạt động",
      "acc.sessions.signOut": "Đăng xuất",
      "acc.sessions.none": "Không có thiết bị nào khác đang đăng nhập.",
      "acc.sessions.signedOut": "Đã đăng xuất {device}",
      "acc.sessions.confirmTitle": "Đăng xuất các thiết bị khác?",
      "acc.sessions.confirmText.one": "{count} thiết bị khác sẽ phải đăng nhập lại. Thiết bị này vẫn giữ phiên.",
      "acc.sessions.confirmText.other": "{count} thiết bị khác sẽ phải đăng nhập lại. Thiết bị này vẫn giữ phiên.",
      "acc.sessions.signedOutN.one": "Đã đăng xuất {count} thiết bị",
      "acc.sessions.signedOutN.other": "Đã đăng xuất {count} thiết bị",

      "acc.prefs.lead": "Giao diện, bộ lọc mặc định và những gì AriadnevFeed gửi cho bạn. Thay đổi được lưu ngay.",
      "acc.prefs.savedNow": "Đã lưu",
      "acc.prefs.displayTitle": "Hiển thị và bàn phím",
      "acc.prefs.language": "Ngôn ngữ giao diện",
      "acc.prefs.languageHelp": "Nội dung tin vẫn giữ ngôn ngữ gốc.",
      "acc.prefs.langVi": "Tiếng Việt",
      "acc.prefs.langEn": "English",
      "acc.prefs.theme": "Giao diện",
      "acc.prefs.themeHelp": "Tối dùng nền đen thật, dịu mắt trên màn OLED.",
      "acc.prefs.dark": "Tối",
      "acc.prefs.light": "Sáng",
      "acc.prefs.motion": "Giảm chuyển động",
      "acc.prefs.motionHelp": "Tắt hiệu ứng chuyển cảnh và hoạt ảnh trang trí.",
      "acc.prefs.motionSystem": "Hệ điều hành đang yêu cầu giảm chuyển động nên tuỳ chọn này luôn bật.",
      "acc.prefs.motionOn": "Đã bật giảm chuyển động",
      "acc.prefs.motionOff": "Đã tắt giảm chuyển động",
      "acc.prefs.shortcuts": "Phím tắt một phím",
      "acc.prefs.shortcutsHelp": "Khi tắt, chuỗi g rồi một chữ, phím “/”, “?” và các phím danh sách như j/k ngừng hoạt động, để phím gõ nhầm hay lệnh giọng nói không kích hoạt thao tác. Ctrl/Cmd+K vẫn mở bảng lệnh.",
      "acc.prefs.shortcutsMissing": "Bản mẫu này chưa cho tắt: phím tắt một phím luôn bật. Ctrl/Cmd+K mở bảng lệnh.",
      "acc.prefs.shortcutsOn": "Đã bật phím tắt một phím",
      "acc.prefs.shortcutsOff": "Đã tắt phím tắt một phím. Ctrl/Cmd+K vẫn hoạt động.",
      "acc.prefs.feedTitle": "Bộ lọc mặc định cho Tin",
      "acc.prefs.feedDesc": "Áp dụng mỗi khi bạn mở Tin; vẫn đổi được tại chỗ. Không chọn mục nào nghĩa là hiện tất cả.",
      "acc.prefs.topics": "Chủ đề",
      "acc.prefs.languages": "Ngôn ngữ bài",
      "acc.prefs.sources": "Nguồn",
      "acc.prefs.nSelected": "đã chọn {n}",
      "acc.prefs.all": "tất cả",
      "acc.prefs.clear": "Bỏ chọn tất cả",
      "acc.prefs.digestTitle": "Bản tin qua email",
      "acc.prefs.digestDesc": "Mỗi ngày một email với các repo tăng nhanh và những tin đáng đọc.",
      "acc.prefs.digestOn": "Nhận bản tin hằng ngày",
      "acc.prefs.digestTo": "Gửi tới {email}",
      "acc.prefs.digestTime": "Giờ gửi",
      "acc.prefs.digestTz": "Múi giờ",
      "acc.prefs.digestTzHelp": "Mặc định theo giờ Sài Gòn.",
      "acc.prefs.digestNext": "Lần gửi tiếp theo: {when}",
      "acc.prefs.digestOff": "Bạn sẽ không nhận email bản tin. Bản tin vẫn có trong mục Bản tin.",
      "acc.prefs.catsTitle": "Loại thông báo",
      "acc.prefs.catsDesc": "Chọn loại nào hiện trong ứng dụng và loại nào gửi qua email.",
      "acc.prefs.catCol": "Loại",
      "acc.prefs.inApp": "Trong ứng dụng",
      "acc.prefs.byEmail": "Email",
      "acc.prefs.catChannel": "{cat}: {channel}",
      "acc.prefs.securityLocked": "Cảnh báo bảo mật luôn hiện trong ứng dụng để bạn không bỏ lỡ khoá bị từ chối hay lần đăng nhập lạ.",
      "acc.cat.rank": "Thứ hạng repo đã lưu",
      "acc.cat.rank.help": "Khi repo bạn lưu vào top hoặc tăng hạng mạnh.",
      "acc.cat.release": "Bản phát hành",
      "acc.cat.release.help": "Phiên bản mới của repo đã lưu.",
      "acc.cat.digest": "Bản tin sẵn sàng",
      "acc.cat.digest.help": "Khi bản tin ngày được xuất bản.",
      "acc.cat.key": "Hạn mức khoá API",
      "acc.cat.key.help": "Khi một khoá dùng quá 90% hạn mức ngày.",
      "acc.cat.security": "Bảo mật tài khoản",
      "acc.cat.security.help": "Khoá AI bị từ chối, lần đăng nhập mới, cách đăng nhập thay đổi.",
      "acc.cat.system": "Điều khoản và hệ thống",
      "acc.cat.system.help": "Thay đổi điều khoản và thông báo bảo trì.",

      "acc.keys.create": "Tạo khoá",
      "acc.keys.lead": "Gọi API công khai /v1 từ script, tiện ích hoặc dashboard của bạn. Khoá chỉ đọc; hạn mức tính riêng cho từng khoá.",
      "acc.keys.emptyTitle": "Chưa có khoá API nào",
      "acc.keys.emptyText": "Tạo một khoá để lấy bảng xếp hạng, tin và bản tin qua API. Mỗi khoá có quyền và hạn mức riêng, nên hãy tạo một khoá cho mỗi công cụ.",
      "acc.keys.never": "Không hết hạn",
      "acc.keys.expiresSoon": "{date} (còn {n} ngày)",
      "acc.keys.created": "Tạo lúc",
      "acc.keys.lastUsed": "Dùng lần cuối",
      "acc.keys.neverUsed": "Chưa dùng",
      "acc.keys.expires": "Hết hạn",
      "acc.keys.today": "24 giờ qua",
      "acc.keys.nearLimit": "Gần chạm hạn mức ngày",
      "acc.keys.usage": "Mức dùng",
      "acc.keys.menu": "Thao tác cho khoá “{name}”",
      "acc.keys.rotate": "Xoay khoá",
      "acc.keys.revoke": "Thu hồi khoá",
      "acc.keys.activeTitle": "Khoá đang hoạt động",
      "acc.keys.activeCount.one": "{count} khoá đang hoạt động",
      "acc.keys.activeCount.other": "{count} khoá đang hoạt động",
      "acc.keys.usageFor": "Khoá",
      "acc.keys.calls": "Lượt gọi mỗi ngày",
      "acc.keys.limit": "Hạn mức ngày",
      "acc.keys.chartTitle": "Lượt gọi mỗi ngày của khoá {name} so với hạn mức, 30 ngày",
      "acc.keys.usageTitle": "Mức dùng 30 ngày",
      "acc.keys.usageDesc": "Lượt gọi mỗi ngày so với hạn mức của khoá.",
      "acc.keys.limitDay": "Hạn mức ngày",
      "acc.keys.peak": "Ngày cao nhất",
      "acc.keys.hotDays": "Ngày vượt 80% hạn mức",
      "acc.keys.resetNote": "Hạn mức đặt lại lúc 07:00 giờ Sài Gòn. Vượt hạn mức, API trả về 429 cho tới lần đặt lại.",
      "acc.keys.exampleTitle": "Gọi thử",
      "acc.keys.exampleDesc": "Gửi khoá trong header Authorization.",
      "acc.keys.revokedN.one": "{count} khoá đã thu hồi",
      "acc.keys.revokedN.other": "{count} khoá đã thu hồi",
      "acc.keys.revokedOn": "Thu hồi {date}",
      "acc.keys.name": "Tên khoá",
      "acc.keys.namePh": "Ví dụ: Script bản tin sáng",
      "acc.keys.nameHelp": "Đặt theo công cụ dùng khoá để dễ nhận ra khi cần thu hồi.",
      "acc.keys.errName": "Nhập tên khoá.",
      "acc.keys.errNameTaken": "Đã có khoá đang hoạt động tên “{name}”.",
      "acc.keys.scopes": "Quyền",
      "acc.keys.scopesHelp": "Chỉ chọn quyền công cụ cần. Mọi quyền đều chỉ đọc.",
      "acc.keys.errScopes": "Chọn ít nhất một quyền.",
      "acc.keys.scope.read:rankings": "Bảng xếp hạng tăng trưởng",
      "acc.keys.scope.read:repos": "Chi tiết và lịch sử star của repo",
      "acc.keys.scope.read:news": "Luồng tin",
      "acc.keys.scope.read:digests": "Bản tin hằng ngày",
      "acc.keys.scope.read:collections": "Bộ sưu tập của bạn",
      "acc.keys.expiry": "Hết hạn sau",
      "acc.keys.exp30": "30 ngày",
      "acc.keys.exp90": "90 ngày",
      "acc.keys.exp365": "1 năm",
      "acc.keys.expNever": "Không hết hạn",
      "acc.keys.expNeverWarn": "Khoá không hết hạn chỉ nên dùng cho công cụ bạn tự quản lý. Nhớ xoay khoá định kỳ.",
      "acc.keys.createTitle": "Tạo khoá API",
      "acc.keys.createAction": "Tạo khoá",
      "acc.keys.secretLabel": "Khoá API đầy đủ",
      "acc.keys.revealTitle": "Lưu khoá ngay bây giờ",
      "acc.keys.revealWarnTitle": "Khoá chỉ hiện một lần",
      "acc.keys.revealWarn": "Sau khi đóng hộp thoại này, AriadnevFeed chỉ giữ dạng đã che. Nếu mất khoá, hãy xoay để lấy khoá mới.",
      "acc.keys.revealFor": "Khoá mới cho “{name}”:",
      "acc.keys.revealRotated": "Khoá mới cho “{name}”. Khoá cũ đã ngừng hoạt động.",
      "acc.keys.copy": "Sao chép",
      "acc.keys.revealAck": "Tôi đã lưu khoá ở nơi an toàn",
      "acc.keys.revealDone": "Xong",
      "acc.keys.rotateTitle": "Xoay khoá “{name}”?",
      "acc.keys.rotateText": "AriadnevFeed tạo khoá mới cùng tên và quyền. Khoá cũ ngừng hoạt động ngay, nên công cụ đang dùng nó cần khoá mới.",
      "acc.keys.rotateAction": "Xoay khoá",
      "acc.keys.revokeTitle": "Thu hồi “{name}”?",
      "acc.keys.revokeText": "Công cụ đang dùng khoá này sẽ nhận lỗi 401 từ lần gọi tiếp theo.",
      "acc.keys.revokeNow": "Có hiệu lực ngay lập tức.",
      "acc.keys.revokeNoUndo": "Không thể hoàn tác; muốn gọi API lại phải tạo khoá mới.",
      "acc.keys.revokeAction": "Thu hồi khoá",
      "acc.keys.revoked": "Đã thu hồi khoá “{name}”",

      "acc.ssrf.empty": "Nhập địa chỉ endpoint.",
      "acc.ssrf.invalid": "Không phải URL hợp lệ. Ví dụ: https://llm.example.com/v1",
      "acc.ssrf.https": "Bị từ chối: chỉ chấp nhận https, không chấp nhận {scheme}.",
      "acc.ssrf.credentials": "Bị từ chối: không đưa tên đăng nhập hay mật khẩu vào URL. Dán khoá vào ô Khoá API.",
      "acc.ssrf.loopback": "Bị từ chối: {host} trỏ ngược về chính máy chủ ({range}).",
      "acc.ssrf.private": "Bị từ chối: {host} thuộc dải mạng riêng {range}.",
      "acc.ssrf.linkLocal": "Bị từ chối: {host} thuộc dải link-local {range}.",
      "acc.ssrf.metadata": "Bị từ chối: {host} là địa chỉ metadata của máy chủ đám mây, nơi có thể lộ thông tin bí mật.",
      "acc.ssrf.thisNet": "Bị từ chối: {host} thuộc dải {range}, không phải địa chỉ công khai.",
      "acc.ssrf.cgnat": "Bị từ chối: {host} thuộc dải dùng chung của nhà mạng {range}.",
      "acc.ssrf.doc": "Bị từ chối: {host} thuộc dải dành cho tài liệu {range}, không định tuyến được.",
      "acc.ssrf.multicast": "Bị từ chối: {host} là địa chỉ multicast.",
      "acc.ssrf.reserved": "Bị từ chối: {host} thuộc dải dành riêng {range}.",
      "acc.ssrf.internalName": "Bị từ chối: {host} là tên máy nội bộ, không phải tên miền công khai.",
      "acc.ssrf.ok": "Được chấp nhận: {host} là tên công khai. Máy chủ vẫn kiểm tra lại IP sau khi phân giải DNS.",
      "acc.ssrf.rewritten": "Trình đọc URL hiểu địa chỉ này là {host}.",

      "acc.ai.compatible": "Endpoint tương thích OpenAI",
      "acc.ai.lead": "Tuỳ chọn. Dùng khoá của chính bạn cho các tính năng AI bạn tự bấm. Nội dung công khai của AriadnevFeed không dùng AI trả phí.",
      "acc.ai.secureTitle": "Khoá được mã hoá phía máy chủ",
      "acc.ai.secureText": "AriadnevFeed không bao giờ ghi khoá vào log, không trả khoá về trình duyệt hay qua API. Sau khi lưu, bạn chỉ thấy vài ký tự đầu và 4 ký tự cuối.",
      "acc.ai.providersTitle": "Nhà cung cấp",
      "acc.ai.providersDesc": "Mỗi nhà cung cấp một khoá. Khoá mặc định dùng cho mọi tính năng, trừ khi bạn chọn khác.",
      "acc.ai.status.verified": "Đã xác minh",
      "acc.ai.status.invalid": "Bị từ chối",
      "acc.ai.status.checking": "Đang kiểm tra",
      "acc.ai.status.notSet": "Chưa thêm",
      "acc.ai.test": "Kiểm tra kết nối",
      "acc.ai.menu": "Thao tác cho {name}",
      "acc.ai.replace": "Thay khoá",
      "acc.ai.makeDefault": "Đặt làm mặc định",
      "acc.ai.defaultSet": "{name} là khoá mặc định",
      "acc.ai.remove": "Gỡ khoá",
      "acc.ai.add": "Thêm khoá",
      "acc.ai.noKey": "Không dùng khoá",
      "acc.ai.verifiedAgo": "kiểm tra {when}",
      "acc.ai.notSetHelp.std": "Chưa có khoá.",
      "acc.ai.notSetHelp.compat": "Cho máy chủ riêng có API kiểu OpenAI, ví dụ vLLM hay Ollama đặt sau một tên miền công khai.",
      "acc.ai.default": "Mặc định",
      "acc.ai.simulated": "Kết quả mô phỏng: bản mẫu không gửi yêu cầu nào tới nhà cung cấp.",
      "acc.ai.invalidHint": "Lần kiểm tra trước, nhà cung cấp trả về {error}. Thay khoá để bật lại các tính năng.",
      "acc.ai.fail401": "Nhà cung cấp trả về 401 Unauthorized: khoá sai, đã bị thu hồi hoặc thuộc nhà cung cấp khác. Thay khoá để tiếp tục.",
      "acc.ai.ok": "Kết nối được: {model} trả lời sau {ms} ms.",
      "acc.ai.showKey": "Hiện khoá",
      "acc.ai.hideKey": "Ẩn khoá",
      "acc.ai.key": "Khoá API",
      "acc.ai.keyHelp": "Dán khoá từ trang quản lý của nhà cung cấp. Khoá đi thẳng tới máy chủ để được mã hoá.",
      "acc.ai.keyReplaceHelp": "Để trống nếu chỉ muốn đổi model; khoá hiện tại được giữ nguyên.",
      "acc.ai.prefixWarn": "Khoá {name} thường bắt đầu bằng {prefix}. Kiểm tra bạn đã dán đúng khoá.",
      "acc.ai.model": "Model",
      "acc.ai.modelHelp": "Model dùng cho tóm tắt và giải thích.",
      "acc.ai.modelFreeHelp": "Nhập đúng mã model mà endpoint nhận.",
      "acc.ai.baseUrl": "Địa chỉ endpoint",
      "acc.ai.baseUrlHelp": "Phải là https và trỏ tới địa chỉ công khai. Địa chỉ riêng tư và nội bộ bị từ chối.",
      "acc.ai.tryExamples": "Thử với:",
      "acc.ai.storeNote": "Khi lưu, AriadnevFeed kiểm tra khoá một lần rồi chỉ giữ dạng đã mã hoá.",
      "acc.ai.saveKey": "Lưu và kiểm tra",
      "acc.ai.addTitle": "Thêm khoá {name}",
      "acc.ai.replaceTitle": "Thay khoá {name}",
      "acc.ai.errKey": "Dán khoá API.",
      "acc.ai.errKeyShort": "Khoá này quá ngắn. Kiểm tra bạn đã dán đủ.",
      "acc.ai.errModel": "Nhập mã model.",
      "acc.ai.savedKey": "Đã lưu khoá {name}, đang kiểm tra",
      "acc.ai.removeTitle": "Gỡ khoá {name}?",
      "acc.ai.removeText": "Khoá bị xoá khỏi máy chủ. Tính năng đang dùng khoá này sẽ tắt cho tới khi bạn thêm khoá khác.",
      "acc.ai.removeAction": "Gỡ khoá",
      "acc.ai.removed": "Đã gỡ khoá {name}",
      "acc.ai.featuresTitle": "Tính năng dùng khoá",
      "acc.ai.featuresDesc": "Chỉ chạy khi bạn bấm và tính phí vào tài khoản của bạn ở nhà cung cấp.",
      "acc.ai.featuresNone": "Thêm một khoá để bật các tính năng này.",
      "acc.ai.useDefault": "Khoá mặc định ({name})",
      "acc.ai.useDefaultNone": "Khoá mặc định",
      "acc.ai.off": "Tắt",
      "acc.ai.featureSaved": "Đã lưu lựa chọn cho “{feature}”",
      "acc.ai.ssrfTitle": "Quy tắc cho endpoint tuỳ chỉnh",
      "acc.ai.ssrfDesc": "Endpoint do bạn nhập được coi là không đáng tin, nên máy chủ chặn mọi đường vào mạng nội bộ.",
      "acc.ai.ssrfHttps": "Chỉ chấp nhận https.",
      "acc.ai.ssrfPrivate": "Từ chối localhost, 127.0.0.0/8, 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16, 169.254.0.0/16, ::1, fc00::/7 và fe80::/10.",
      "acc.ai.ssrfNames": "Từ chối tên máy nội bộ như .local, .internal hoặc tên không có dấu chấm.",
      "acc.ai.ssrfDns": "Sau khi phân giải DNS, máy chủ kiểm tra lại IP để chặn DNS rebinding.",
      "acc.ai.ssrfRedirect": "Không đi theo chuyển hướng tới địa chỉ bị chặn.",
      "acc.ai.ssrfWhere": "Kiểm tra trong trình duyệt chỉ để báo lỗi sớm; quyết định cuối cùng nằm ở máy chủ.",
      "acc.ai.tester": "Thử một địa chỉ",
      "acc.ai.testerNote": "Ô này chỉ để thử quy tắc, không lưu gì.",
      "acc.feat.summaries": "Tóm tắt bài viết trong Tin",
      "acc.feat.summaries.help": "Nút Tóm tắt trên mỗi bài; chỉ dùng phần trích dẫn được phép.",
      "acc.feat.explain": "Giải thích vì sao repo tăng",
      "acc.feat.explain.help": "Trên trang chi tiết repo, dựa vào lịch sử star và bản phát hành.",
      "acc.feat.digestqa": "Hỏi đáp về bản tin ngày",
      "acc.feat.digestqa.help": "Hỏi thêm về một tin trong bản tin.",

      "acc.priv.lead": "Cá nhân hoá, dữ liệu của bạn và tài khoản.",
      "acc.priv.consentTitle": "Cá nhân hoá theo hành vi",
      "acc.priv.on": "Đang bật",
      "acc.priv.off": "Đang tắt",
      "acc.priv.withdrawing": "Đang rút lại",
      "acc.priv.modesLabel": "Khác biệt khi đồng ý",
      "acc.priv.modeNow": "Đang áp dụng",
      "acc.priv.terms": "Phiên bản điều khoản",
      "acc.priv.grantedAt": "Đồng ý ngày",
      "acc.priv.withdrawnAt": "Rút lại ngày",
      "acc.priv.declinedAt": "Chọn không đồng ý ngày",
      "acc.priv.recorded": "Đã ghi lại đến nay",
      "acc.priv.nOpened.one": "{count} lượt mở tin và repo",
      "acc.priv.nOpened.other": "{count} lượt mở tin và repo",
      "acc.priv.purposes": "Mục đích",
      "acc.priv.collected": "Chỉ ghi lại khi bạn đồng ý",
      "acc.priv.notAffected": "Không bị ảnh hưởng",
      "acc.priv.choicesTitle": "Lựa chọn của bạn luôn được giữ",
      "acc.priv.nTopics.one": "{count} chủ đề",
      "acc.priv.nTopics.other": "{count} chủ đề",
      "acc.priv.nLangs.one": "{count} ngôn ngữ",
      "acc.priv.nLangs.other": "{count} ngôn ngữ",
      "acc.priv.nSources.one": "{count} nguồn",
      "acc.priv.nSources.other": "{count} nguồn",
      "acc.priv.allTopics": "mọi chủ đề",
      "acc.priv.allLangs": "mọi ngôn ngữ",
      "acc.priv.allSources": "mọi nguồn",
      "acc.priv.choiceFeedNone": "Chưa chọn gì: feed hiện mọi chủ đề, ngôn ngữ và nguồn",
      "acc.priv.nRepos.one": "{count} repo đã lưu",
      "acc.priv.nRepos.other": "{count} repo đã lưu",
      "acc.priv.nColls.one": "{count} bộ sưu tập",
      "acc.priv.nColls.other": "{count} bộ sưu tập",
      "acc.priv.editChoices": "Sửa trong Tuỳ chọn",
      "acc.priv.viewSaved": "Xem repo đã lưu",
      "acc.priv.outdatedTitle": "Điều khoản đã cập nhật lên phiên bản {version}",
      "acc.priv.outdatedText": "Xem thay đổi và đồng ý lại để tiếp tục cá nhân hoá.",
      "acc.priv.withdraw": "Rút lại đồng ý",
      "acc.priv.grant": "Bật cá nhân hoá",
      "acc.priv.review": "Xem và đồng ý lại",
      "acc.priv.grantTitle": "Bật cá nhân hoá theo hành vi",
      "acc.priv.grantIntro": "Điều khoản phiên bản {version}. Đây là một lựa chọn riêng, không ảnh hưởng tới việc dùng AriadnevFeed.",
      "acc.priv.grantAck": "Tôi đồng ý với điều khoản cá nhân hoá phiên bản {version}",
      "acc.priv.notNow": "Để sau",
      "acc.priv.grantAction": "Đồng ý và bật",
      "acc.priv.granted": "Đã bật cá nhân hoá",
      "acc.priv.withdrawTitle": "Rút lại đồng ý cá nhân hoá?",
      "acc.priv.withdrawIntro": "Khi rút lại:",
      "acc.priv.withdrawHere": "Rút lại bất cứ lúc nào bằng nút {action} ở đầu mục này.",
      "acc.priv.withdrawOnPage": "Rút lại bất cứ lúc nào bằng nút “{action}” trên trang này.",
      "acc.priv.wStop": "Ngừng ghi lại tin và repo bạn mở, ngay lập tức.",
      "acc.priv.wDelete": "Những gì đã ghi lại bị xoá: {opened}.",
      "acc.priv.wPurposes": "Các mục đích sau dừng lại:",
      "acc.priv.wKeep": "Lựa chọn của bạn vẫn được giữ và vẫn có tác dụng:",
      "acc.priv.withdrawAction": "Rút lại và xoá dữ liệu",
      "acc.priv.runningTitle": "Đang xoá những gì đã ghi lại",
      "acc.priv.doneTitle": "Đã xoá những gì đã ghi lại",
      "acc.priv.progressLabel": "Tiến độ xoá",
      "acc.priv.step.stop": "Ngừng ghi lại tin và repo bạn mở",
      "acc.priv.step.opened": "Xoá {n}",
      "acc.priv.step.reset": "Sắp xếp lại trang chủ và bản tin chỉ theo lựa chọn của bạn",
      "acc.priv.deletedOf": "{done} trên {total}",
      "acc.priv.stepDone": "đã xong",
      "acc.priv.stepNow": "đang chạy",
      "acc.priv.stepTodo": "đang chờ",
      "acc.priv.runningNote": "Việc xoá chạy trên máy chủ; bạn có thể rời trang này.",
      "acc.priv.doneToast": "Đã xoá xong những gì đã ghi lại",
      "acc.priv.viewReceipt": "Xem biên nhận",
      "acc.priv.receipt": "Biên nhận",
      "acc.priv.receiptTitle": "Biên nhận xoá dữ liệu",
      "acc.priv.receiptId": "Mã biên nhận",
      "acc.priv.openReceipt": "Mở biên nhận {id}",
      "acc.priv.rCompleted": "Hoàn tất",
      "acc.priv.rPurposes": "Mục đích đã dừng",
      "acc.priv.rDeleted": "Đã xoá",
      "acc.priv.rKept": "Vẫn được giữ",
      "acc.priv.copyReceipt": "Sao chép biên nhận",
      "acc.priv.downloadReceipt": "Tải biên nhận (JSON)",
      "acc.priv.downloaded": "Đã tải tệp xuống",
      "acc.priv.historyTitle": "Lịch sử đồng ý",
      "acc.priv.historyDesc": "Mỗi lần đồng ý được ghi kèm phiên bản điều khoản bạn đồng ý; mỗi lần rút lại tạo một biên nhận xoá dữ liệu.",
      "acc.priv.hAction": "Hành động",
      "acc.priv.hWhen": "Thời gian",
      "acc.priv.hRecord": "Bản ghi",
      "acc.priv.hGranted": "Đồng ý",
      "acc.priv.hWithdrawn": "Rút lại",
      "acc.priv.termsOf": "Điều khoản {version}",
      "acc.priv.hVersion": "Phiên bản {version}",
      "acc.priv.termsTitle": "Điều khoản cá nhân hoá, phiên bản {version}",
      "acc.priv.termsIntro": "Phiên bản {version} đang áp dụng. Đây là nội dung bạn đã đồng ý.",
      "acc.priv.archivedIntro": "Phiên bản {version} đã được thay bằng {next}. Bản lưu trữ chỉ giữ tóm tắt mục đích.",
      "acc.priv.archivedNote": "Mục đích của phiên bản {version} lấy từ bản tóm tắt được lưu khi {next} thay thế nó.",
      "acc.priv.noTermsNote": "Không còn bản tóm tắt cho một phiên bản điều khoản cũ, nên dòng đó không có mục đích.",
      "acc.priv.noReceiptNote": "Lần rút lại không có biên nhận được ghi trước khi có biên nhận xoá dữ liệu.",
      "acc.priv.noRecord": "Không có bản ghi",

      "acc.exp.title": "Xuất dữ liệu của tôi",
      "acc.exp.desc": "Một tệp JSON chứa mọi thứ tài khoản này lưu.",
      "acc.exp.inc.profile": "Hồ sơ và cách đăng nhập",
      "acc.exp.inc.saved": "Repo đã lưu",
      "acc.exp.inc.collections": "Bộ sưu tập và thứ tự repo",
      "acc.exp.inc.prefs": "Tuỳ chọn và cài đặt thông báo",
      "acc.exp.inc.consent": "Đồng ý cá nhân hoá, lịch sử và số lượt mở đã ghi",
      "acc.exp.inc.keys": "Thông tin khoá API (dạng đã che)",
      "acc.exp.inc.ai": "Nhà cung cấp AI và model",
      "acc.exp.never": "Không bao giờ có trong tệp: khoá API đầy đủ và khoá AI.",
      "acc.exp.prepare": "Chuẩn bị tệp xuất",
      "acc.exp.preparing": "Đang chuẩn bị tệp…",
      "acc.exp.ready": "Tệp xuất đã sẵn sàng",
      "acc.exp.readyText": "JSON, {size}, tạo lúc {when}.",
      "acc.exp.download": "Tải xuống",
      "acc.exp.downloaded": "Đã tải tệp xuất",
      "acc.exp.again": "Tạo lại",
      "acc.exp.readyToast": "Tệp xuất dữ liệu đã sẵn sàng",
      "acc.exp.open": "Mở",

      "acc.del.title": "Xoá tài khoản",
      "acc.del.desc": "Xoá vĩnh viễn tài khoản và mọi thứ gắn với nó.",
      "acc.del.action": "Xoá tài khoản",
      "acc.del.saved.one": "{count} repo đã lưu bị xoá",
      "acc.del.saved.other": "{count} repo đã lưu bị xoá",
      "acc.del.collections.one": "{count} bộ sưu tập bị xoá, liên kết chia sẻ ngừng hoạt động",
      "acc.del.collections.other": "{count} bộ sưu tập bị xoá, liên kết chia sẻ ngừng hoạt động",
      "acc.del.keys.one": "{count} khoá API bị thu hồi ngay",
      "acc.del.keys.other": "{count} khoá API bị thu hồi ngay",
      "acc.del.ai.one": "{count} khoá AI bị xoá khỏi máy chủ",
      "acc.del.ai.other": "{count} khoá AI bị xoá khỏi máy chủ",
      "acc.del.consentOn": "Những gì đã ghi khi bạn đồng ý bị xoá: {opened}, cùng lịch sử đồng ý ({history})",
      "acc.del.consentOff": "Lịch sử đồng ý bị xoá ({history})",
      "acc.del.historyN.one": "{count} mục",
      "acc.del.historyN.other": "{count} mục",
      "acc.del.methods": "@{handle} và mọi cách đăng nhập bị gỡ",
      "acc.del.final": "Không thể hoàn tác. Xuất dữ liệu trước nếu bạn cần giữ lại.",
      "acc.del.confirmTitle": "Xoá vĩnh viễn tài khoản?",
      "acc.del.confirmText": "Những mục sau bị xoá và bạn bị đăng xuất. Không thể hoàn tác.",
      "acc.del.confirmAction": "Xoá vĩnh viễn",
      "acc.del.done": "Đã xoá tài khoản. Bản mẫu: dữ liệu mẫu được tạo lại khi bạn đăng nhập lần sau.",

      "acc.notif.markAll": "Đánh dấu tất cả đã đọc",
      "acc.notif.settings": "Tuỳ chỉnh thông báo",
      "acc.notif.lead.one": "{count} thông báo chưa đọc",
      "acc.notif.lead.other": "{count} thông báo chưa đọc",
      "acc.notif.leadNone": "Bạn đã đọc hết thông báo.",
      "acc.notif.tabs": "Lọc thông báo",
      "acc.notif.unread": "Chưa đọc",
      "acc.notif.all": "Tất cả",
      "acc.notif.caughtUp": "Không còn thông báo chưa đọc",
      "acc.notif.caughtUpText": "Thông báo cũ vẫn nằm trong Tất cả.",
      "acc.notif.showAll": "Xem tất cả",
      "acc.notif.emptyTitle": "Chưa có thông báo",
      "acc.notif.emptyText": "Bạn sẽ nhận thông báo khi repo đã lưu tăng hạng hoặc phát hành, khi bản tin sẵn sàng và khi một khoá của bạn cần chú ý.",
      "acc.notif.today": "Hôm nay",
      "acc.notif.yesterday": "Hôm qua",
      "acc.notif.allRead": "Đã đánh dấu tất cả là đã đọc",
      "acc.notif.unreadSr": "chưa đọc",
      "acc.notif.markOne": "Đánh dấu đã đọc: {title}",
      "acc.notif.type.rank": "Thứ hạng",
      "acc.notif.type.release": "Bản phát hành",
      "acc.notif.type.digest": "Bản tin",
      "acc.notif.type.key": "Khoá API",
      "acc.notif.type.security": "Bảo mật",
      "acc.notif.type.system": "Hệ thống",

      "acc.cmd.savedGrowth": "Xem repo đã lưu theo tăng trưởng tuần",
      "acc.cmd.newCollection": "Tạo bộ sưu tập mới",
      "acc.cmd.importStars": "Nhập star từ GitHub",
      "acc.cmd.sessions": "Đăng xuất các thiết bị khác",
      "acc.cmd.digestTime": "Đổi giờ gửi bản tin qua email",
      "acc.cmd.createKey": "Tạo khoá API",
      "acc.cmd.aiKey": "Thêm hoặc thay khoá AI",
      "acc.cmd.export": "Xuất dữ liệu của tôi",
      "acc.cmd.consent": "Xem hoặc rút lại đồng ý cá nhân hoá",
      "acc.cmd.readAll": "Đánh dấu mọi thông báo đã đọc"
    },
    en: {
      "route.import-stars": "Import GitHub stars",
      "acc.starsWord": "stars",
      "acc.error.title": "This page did not load",
      "acc.error.text": "The account service did not respond. Your data is safe; try again in a minute.",
      "acc.error.retry": "Try again",
      "acc.nav.label": "Account",
      "acc.nav.unreadSr": "unread",
      "acc.typed.label": "Type the text below exactly to confirm",

      "acc.saved.import": "Import GitHub stars",
      "acc.saved.searchPh": "Filter by name, description or topic",
      "acc.saved.searchLabel": "Filter saved repositories",
      "acc.saved.toolbar": "Filter and sort",
      "acc.saved.sortLabel": "Sort saved repositories",
      "acc.saved.sortShort": "Sort",
      "acc.saved.sort.recent": "Recently saved",
      "acc.saved.sort.stars": "Most stars",
      "acc.saved.sort.growth": "Fastest this week",
      "acc.saved.sort.name": "Name A–Z",
      "acc.saved.viewLabel": "View",
      "acc.saved.viewList": "Table",
      "acc.saved.viewGrid": "Grid",
      "acc.saved.selectAll": "Select all",
      "acc.saved.selection": "Selected repositories",
      "acc.saved.addTo": "Add to collection",
      "acc.saved.remove": "Remove",
      "acc.saved.clearSel": "Clear selection",
      "acc.saved.restored": "Restored",
      "acc.saved.openRepo": "Open repository",
      "acc.saved.addToOne": "Add to collection…",
      "acc.saved.removeOne": "Remove from saved",
      "acc.saved.rowMenu": "Actions for {repo}",
      "acc.saved.savedAgo": "Saved {when}",
      "acc.saved.colSelect": "Select",
      "acc.saved.colRepo": "Repository",
      "acc.saved.colLang": "Language",
      "acc.saved.colStars": "Stars",
      "acc.saved.colWeek": "7 days",
      "acc.saved.colTrend": "30 days",
      "acc.saved.colSaved": "Saved",
      "acc.saved.colActions": "Actions",
      "acc.saved.selectOne": "Select {repo}",
      "acc.saved.trendLabel": "{repo} stars over 30 days",
      "acc.saved.langLabel": "Filter by language",
      "acc.saved.langAll": "All languages",
      "acc.saved.langCount": "{lang} ({n})",
      "acc.saved.leadEmpty": "Repositories you save show up here.",
      "acc.saved.lead.one": "{count} saved repository",
      "acc.saved.lead.other": "{count} saved repositories",
      "acc.saved.countAll.one": "Showing {count} repository",
      "acc.saved.countAll.other": "Showing all {count} repositories",
      "acc.saved.countSome": "Showing {shown} of {total}",
      "acc.saved.selected.one": "{count} repository selected",
      "acc.saved.selected.other": "{count} repositories selected",
      "acc.saved.removed.one": "Removed {count} repository from saved",
      "acc.saved.removed.other": "Removed {count} repositories from saved",
      "acc.saved.noMatch": "No repositories match",
      "acc.saved.noMatchText": "Try another word or clear the language filter.",
      "acc.saved.clearFilters": "Clear filters",
      "acc.saved.teachButton": "Save",
      "acc.saved.emptyTitle": "No saved repositories yet",
      "acc.saved.emptyText": "Press Save on a repository page or in Rankings to follow its growth here, then group them into collections. Or import the repositories you starred on GitHub.",
      "acc.saved.emptyRankings": "Open Rankings",

      "acc.pick.heading.one": "Add {count} repository to",
      "acc.pick.heading.other": "Add {count} repositories to",
      "acc.pick.added.one": "Added {count} repository to “{name}”",
      "acc.pick.added.other": "Added {count} repositories to “{name}”",
      "acc.pick.already": "Already in “{name}”",
      "acc.pick.new": "New collection…",
      "acc.pick.open": "Open",
      "acc.pick.label": "Choose a collection",

      "acc.coll.name": "Name",
      "acc.coll.nameHelp": "Up to 60 characters. Only you see it unless you share a link.",
      "acc.coll.counter": "{n}/{max}",
      "acc.coll.errEmpty": "Enter a name for the collection.",
      "acc.coll.errTaken": "You already have a collection called “{name}”. Choose another name.",
      "acc.coll.willAdd.one": "{count} selected repository will be added to the new collection.",
      "acc.coll.willAdd.other": "{count} selected repositories will be added to the new collection.",
      "acc.coll.desc": "Description",
      "acc.coll.create": "Create collection",
      "acc.coll.editTitle": "Edit collection",
      "acc.coll.newTitle": "New collection",
      "acc.coll.saveChanges": "Save changes",
      "acc.coll.updated": "Saved “{name}”",
      "acc.coll.created": "Created “{name}”",
      "acc.coll.deleteTitle": "Delete “{name}”?",
      "acc.coll.deleteText": "Its repositories stay on your saved list. Any share link stops working.",
      "acc.coll.deleteAction": "Delete collection",
      "acc.coll.deleted": "Deleted “{name}”",
      "acc.coll.restored": "Restored “{name}”",
      "acc.coll.new": "New collection",
      "acc.coll.lead": "{n} · {r}",
      "acc.coll.count.one": "{count} collection",
      "acc.coll.count.other": "{count} collections",
      "acc.coll.repos.one": "{count} repository",
      "acc.coll.repos.other": "{count} repositories",
      "acc.coll.leadEmpty": "Group repositories by theme to follow and share them.",
      "acc.coll.emptyTitle": "No collections yet",
      "acc.coll.emptyText": "A collection groups repositories on one theme so you can compare their star growth and share them with a read-only link. Start from the repositories you saved.",
      "acc.coll.fromSaved": "Open saved repositories",
      "acc.coll.menu": "Actions for “{name}”",
      "acc.coll.open": "Open",
      "acc.coll.edit": "Rename and describe",
      "acc.coll.share": "Share",
      "acc.coll.delete": "Delete",
      "acc.coll.noDesc": "No description yet.",
      "acc.coll.more": "and {n} more",
      "acc.coll.noRepos": "No repositories yet.",
      "acc.coll.week": "7 days",
      "acc.coll.public": "Shared by link",
      "acc.coll.private": "Private",
      "acc.coll.updated2": "Updated {when}",
      "acc.coll.missingCrumb": "Not found",
      "acc.coll.missing": "Collection not found",
      "acc.coll.missingText": "The collection “{id}” does not exist or was deleted.",
      "acc.coll.backToList": "Back to collections",
      "acc.coll.sharing": "Sharing",
      "acc.coll.addRepos": "Add repositories",
      "acc.coll.emptyOneTitle": "This collection has no repositories yet",
      "acc.coll.emptyOneText": "Add tracked repositories to see their combined growth and put them in your own order.",

      "acc.share.title": "Share collection",
      "acc.share.toggle": "Public read-only link",
      "acc.share.toggleHelp": "Anyone with the link can view it. Turn it off at any time to revoke it.",
      "acc.share.on": "Share link turned on",
      "acc.share.off": "Share link turned off; the old link no longer opens",
      "acc.share.link": "Share link",
      "acc.share.copy": "Copy",
      "acc.share.sees": "Viewers see the name, description and your ordered list of repositories.",
      "acc.share.cannot": "They cannot edit it or see your account or other collections.",
      "acc.share.rotate": "Create a new link",
      "acc.share.rotated": "New link created; the old one stopped working",
      "acc.share.protoNote": "Prototype: the link is illustrative; no public page exists.",

      "acc.growth.series": "Stars gained per day",
      "acc.growth.chartTitle": "Daily stars gained by {name}, 30 days",
      "acc.growth.barsTitle": "Stars gained in 7 days by repository",
      "acc.growth.title": "Growth",
      "acc.growth.desc": "Summed from the daily star snapshots of the repositories in this collection.",
      "acc.growth.stars": "Total stars",
      "acc.growth.week": "Gained in 7 days",
      "acc.growth.fastest": "Fastest growing",
      "acc.growth.daily": "Stars gained per day, 30 days",
      "acc.growth.byRepo": "7-day gain by repository",

      "acc.order.moved": "Moved {repo} to position {pos} of {total}",
      "acc.order.handle": "Reorder {repo}",
      "acc.order.removed": "Removed {repo} from “{name}”",
      "acc.order.restored": "Put {repo} back",
      "acc.order.rowMenu": "Actions for {repo}",
      "acc.order.top": "Move to top",
      "acc.order.up": "Move up",
      "acc.order.down": "Move down",
      "acc.order.remove": "Remove from collection",
      "acc.order.title": "Repositories",
      "acc.order.desc": "This order is also what viewers see through a share link.",
      "acc.order.hint": "Drag a handle to reorder. With a keyboard, focus a handle and press the Up or Down arrow, Home or End.",

      "acc.addRepos.search": "Search by name or description",
      "acc.addRepos.none": "Select at least one repository.",
      "acc.addRepos.all": "Every tracked repository is already in this collection.",
      "acc.addRepos.noMatch": "No repositories match. Try another name.",
      "acc.addRepos.saved": "Saved",
      "acc.addRepos.title": "Add repositories to “{name}”",
      "acc.addRepos.add": "Add to collection",

      "acc.imp.lead": "Save the repositories you starred on GitHub, limited to the ones AriadnevFeed tracks.",
      "acc.imp.stepsLabel": "Import steps",
      "acc.imp.step.connect": "Connect",
      "acc.imp.step.read": "Read stars",
      "acc.imp.step.review": "Choose",
      "acc.imp.step.done": "Done",
      "acc.imp.stepDone": "(done)",
      "acc.imp.readyTitle": "Ready to read your GitHub stars",
      "acc.imp.connectTitle": "Connect GitHub",
      "acc.imp.connectText": "AriadnevFeed reads your public stars, matches them against the repositories it tracks, then lets you choose what to save. Nothing is saved until the last step.",
      "acc.imp.scopeRead": "Reads your public profile and public stars only.",
      "acc.imp.scopeNoWrite": "Never writes to GitHub or stars anything for you.",
      "acc.imp.scopeOnly": "Private repositories are not read.",
      "acc.imp.linkedAs": "GitHub connected as {account}",
      "acc.imp.linked": "Connected",
      "acc.imp.start": "Start reading stars",
      "acc.imp.notLinked": "This account is not connected to GitHub. Once connected, GitHub also becomes one of your sign-in methods.",
      "acc.imp.connect": "Connect GitHub",
      "acc.imp.connectedToast": "GitHub connected (prototype: simulated, no GitHub page opened)",
      "acc.imp.last": "Last import {when}: {n}.",
      "acc.imp.repoCount.one": "{count} repository",
      "acc.imp.repoCount.other": "{count} repositories",
      "acc.imp.readingTitle": "Reading your GitHub stars",
      "acc.imp.waiting": "GitHub asked us to slow down. Continuing in {s} s.",
      "acc.imp.reading": "Reading page {page} of {pages}",
      "acc.imp.progressLabel": "Star reading progress",
      "acc.imp.progressText": "{done} of {total} stars read",
      "acc.imp.cRead": "Read",
      "acc.imp.cNew": "Ready to save",
      "acc.imp.cAlready": "Already saved",
      "acc.imp.cSkipped": "Skipped",
      "acc.imp.cancel": "Stop import",
      "acc.imp.cancelled": "Import stopped. Nothing was saved.",
      "acc.imp.readyToast": "Finished reading your GitHub stars. Choose what to save.",
      "acc.imp.readyOpen": "Choose",
      "acc.imp.errorTitle": "Could not keep reading from GitHub",
      "acc.imp.errorBanner": "GitHub returned error {code}",
      "acc.imp.errorText": "{n} of {total} stars were read before the error. Nothing was saved; trying again starts from the beginning.",
      "acc.imp.retry": "Try again",
      "acc.imp.back": "Back",
      "acc.imp.reviewTitle": "Choose repositories to save",
      "acc.imp.reviewSummary": "Read {read} stars: {fresh} ready to save, {already} already saved, {skipped} skipped.",
      "acc.imp.onlySave": "Save only",
      "acc.imp.nothingNew": "Nothing new to save",
      "acc.imp.nothingNewText": "Every matching repository is already on your saved list.",
      "acc.imp.toSaved": "Open saved repositories",
      "acc.imp.bulkLabel": "Put selected in",
      "acc.imp.saveN.one": "Save {count} repository",
      "acc.imp.saveN.other": "Save {count} repositories",
      "acc.imp.collFor": "Collection for {repo}",
      "acc.imp.selectAll": "Select all",
      "acc.imp.apply": "Apply",
      "acc.imp.appliedTo": "Selected repositories will go to “{name}”",
      "acc.imp.appliedNone": "Selected repositories will be saved only",
      "acc.imp.restart": "Start over",
      "acc.imp.alreadyN.one": "{count} repository already saved",
      "acc.imp.alreadyN.other": "{count} repositories already saved",
      "acc.imp.alreadyNone": "None were already saved.",
      "acc.imp.skippedN.one": "{count} star skipped",
      "acc.imp.skippedN.other": "{count} stars skipped",
      "acc.imp.skipUntracked.one": "{count} repository AriadnevFeed does not track",
      "acc.imp.skipUntracked.other": "{count} repositories AriadnevFeed does not track",
      "acc.imp.skipArchived.one": "{count} archived repository",
      "acc.imp.skipArchived.other": "{count} archived repositories",
      "acc.imp.skipUnavailable.one": "{count} repository deleted or made private",
      "acc.imp.skipUnavailable.other": "{count} repositories deleted or made private",
      "acc.imp.skipNote": "AriadnevFeed only saves repositories it tracks, so every one has growth data.",
      "acc.imp.doneTitle.one": "Saved {count} repository from GitHub",
      "acc.imp.doneTitle.other": "Saved {count} repositories from GitHub",
      "acc.imp.doneColl.one": "{count} added to “{name}”",
      "acc.imp.doneColl.other": "{count} added to “{name}”",
      "acc.imp.doneAlready.one": "{count} already saved, left as it was",
      "acc.imp.doneAlready.other": "{count} already saved, left as they were",
      "acc.imp.doneSkipped.one": "{count} star skipped",
      "acc.imp.doneSkipped.other": "{count} stars skipped",
      "acc.imp.openColl": "Open “{name}”",
      "acc.imp.again": "Import again",

      "acc.profile.lead": "Your name, username and how you sign in.",
      "acc.profile.dangerPointer": "Need to export your data or delete the account?",
      "acc.profile.dangerLink": "Open Privacy",
      "acc.profile.title": "Profile",
      "acc.profile.name": "Display name",
      "acc.profile.nameHelp": "Shown on collections you share.",
      "acc.profile.handle": "Username",
      "acc.profile.handleHelp": "3 to 39 characters: lowercase letters, numbers and hyphens.",
      "acc.profile.save": "Save profile",
      "acc.profile.reset": "Revert",
      "acc.profile.errName": "Enter a display name.",
      "acc.profile.errHandleShort": "A username needs at least 3 characters.",
      "acc.profile.errHandleChars": "Use only lowercase letters without accents, numbers and hyphens.",
      "acc.profile.errHandleDash": "Do not start or end with a hyphen, or use two in a row.",
      "acc.profile.errHandleTaken": "@{handle} is taken. Try another.",
      "acc.profile.email": "Email",
      "acc.profile.emailHelp": "Used for sign-in links and the digest. Never shown publicly.",
      "acc.profile.changeEmail": "Change email",
      "acc.profile.pendingTitle": "Waiting for the new email to be verified",
      "acc.profile.pendingText": "Open the link sent to {email}. Your current email stays in use until then.",
      "acc.profile.cancelChange": "Cancel request",
      "acc.profile.changeCancelled": "Email change cancelled",
      "acc.profile.saved": "Profile saved",
      "acc.profile.avatarNote": "Your avatar uses the initials of your name.",
      "acc.profile.newEmail": "New email",
      "acc.profile.newEmailHelp": "We send a verification link to this address.",
      "acc.profile.sendLink": "Send verification link",
      "acc.profile.errEmail": "Enter a valid email, such as name@example.com.",
      "acc.profile.errSameEmail": "That is your current email.",
      "acc.profile.linkSent": "Verification link sent to {email} (prototype: no email was sent)",

      "acc.methods.title": "Sign-in methods",
      "acc.methods.desc": "Keep at least one. Two is safer, so you are never locked out.",
      "acc.methods.disconnect": "Remove",
      "acc.methods.connect": "Connect",
      "acc.methods.email": "Email link",
      "acc.methods.current": "This session",
      "acc.methods.connectedAs": "{account} · since {when}",
      "acc.methods.notConnected.github": "Not connected. Sign in with your GitHub account.",
      "acc.methods.notConnected.google": "Not connected. Sign in with your Google account.",
      "acc.methods.notConnected.email": "Off. Get a sign-in link by email.",
      "acc.methods.lastOne": "This is your only sign-in method. Add another before removing it.",
      "acc.methods.connected.github": "GitHub connected (prototype: simulated)",
      "acc.methods.connected.google": "Google connected (prototype: simulated)",
      "acc.methods.connected.email": "Email link sign-in turned on",
      "acc.methods.disconnectTitle": "Remove {provider}?",
      "acc.methods.disconnectText": "You will no longer be able to sign in this way. Open sessions stay signed in.",
      "acc.methods.disconnected": "Removed {provider}",

      "acc.sessions.title": "Sessions and devices",
      "acc.sessions.desc": "Where your account is signed in. Locations are estimated from IP addresses.",
      "acc.sessions.signOutOthers": "Sign out other devices",
      "acc.sessions.device": "{browser} on {os}",
      "acc.sessions.thisDevice": "This device",
      "acc.sessions.meta": "{city} · {ip} · {when}",
      "acc.sessions.activeNow": "active now",
      "acc.sessions.signOut": "Sign out",
      "acc.sessions.none": "No other devices are signed in.",
      "acc.sessions.signedOut": "Signed out {device}",
      "acc.sessions.confirmTitle": "Sign out other devices?",
      "acc.sessions.confirmText.one": "{count} other device will need to sign in again. This device stays signed in.",
      "acc.sessions.confirmText.other": "{count} other devices will need to sign in again. This device stays signed in.",
      "acc.sessions.signedOutN.one": "Signed out {count} device",
      "acc.sessions.signedOutN.other": "Signed out {count} devices",

      "acc.prefs.lead": "Display, default filters and what AriadnevFeed sends you. Changes save as you go.",
      "acc.prefs.savedNow": "Saved",
      "acc.prefs.displayTitle": "Display and keyboard",
      "acc.prefs.language": "Interface language",
      "acc.prefs.languageHelp": "News keeps its original language.",
      "acc.prefs.langVi": "Tiếng Việt",
      "acc.prefs.langEn": "English",
      "acc.prefs.theme": "Theme",
      "acc.prefs.themeHelp": "Dark uses true black, easy on OLED screens.",
      "acc.prefs.dark": "Dark",
      "acc.prefs.light": "Light",
      "acc.prefs.motion": "Reduce motion",
      "acc.prefs.motionHelp": "Turns off transitions and decorative animation.",
      "acc.prefs.motionSystem": "Your operating system asks for reduced motion, so this stays on.",
      "acc.prefs.motionOn": "Reduced motion on",
      "acc.prefs.motionOff": "Reduced motion off",
      "acc.prefs.shortcuts": "Single-key shortcuts",
      "acc.prefs.shortcutsHelp": "When off, “g” sequences, “/”, “?” and list keys such as j/k stop working, so stray key presses and speech input cannot trigger actions. Ctrl/Cmd+K still opens the command palette.",
      "acc.prefs.shortcutsMissing": "Not adjustable in this prototype yet: single-key shortcuts stay on. Ctrl/Cmd+K opens the command palette.",
      "acc.prefs.shortcutsOn": "Single-key shortcuts on",
      "acc.prefs.shortcutsOff": "Single-key shortcuts off. Ctrl/Cmd+K still works.",
      "acc.prefs.feedTitle": "Default feed filters",
      "acc.prefs.feedDesc": "Applied whenever you open the feed; you can still change them there. Nothing selected means everything shows.",
      "acc.prefs.topics": "Topics",
      "acc.prefs.languages": "Article language",
      "acc.prefs.sources": "Sources",
      "acc.prefs.nSelected": "{n} selected",
      "acc.prefs.all": "all",
      "acc.prefs.clear": "Clear all",
      "acc.prefs.digestTitle": "Email digest",
      "acc.prefs.digestDesc": "One email a day with the fastest-rising repositories and the stories worth reading.",
      "acc.prefs.digestOn": "Send me the daily digest",
      "acc.prefs.digestTo": "Sent to {email}",
      "acc.prefs.digestTime": "Send time",
      "acc.prefs.digestTz": "Time zone",
      "acc.prefs.digestTzHelp": "Saigon time by default.",
      "acc.prefs.digestNext": "Next digest: {when}",
      "acc.prefs.digestOff": "You will not get digest emails. The digest is still under Digest.",
      "acc.prefs.catsTitle": "Notification types",
      "acc.prefs.catsDesc": "Choose which types show in the app and which arrive by email.",
      "acc.prefs.catCol": "Type",
      "acc.prefs.inApp": "In the app",
      "acc.prefs.byEmail": "Email",
      "acc.prefs.catChannel": "{cat}: {channel}",
      "acc.prefs.securityLocked": "Security alerts always show in the app, so you never miss a rejected key or an unusual sign-in.",
      "acc.cat.rank": "Saved repository rankings",
      "acc.cat.rank.help": "When a saved repository enters the top or climbs sharply.",
      "acc.cat.release": "Releases",
      "acc.cat.release.help": "New versions of saved repositories.",
      "acc.cat.digest": "Digest ready",
      "acc.cat.digest.help": "When the daily digest is published.",
      "acc.cat.key": "API key quota",
      "acc.cat.key.help": "When a key passes 90% of its daily quota.",
      "acc.cat.security": "Account security",
      "acc.cat.security.help": "Rejected AI keys, new sign-ins, changed sign-in methods.",
      "acc.cat.system": "Terms and system",
      "acc.cat.system.help": "Terms changes and maintenance notices.",

      "acc.keys.create": "Create key",
      "acc.keys.lead": "Call the public /v1 API from your scripts, extensions or dashboards. Keys are read-only, with a quota per key.",
      "acc.keys.emptyTitle": "No API keys yet",
      "acc.keys.emptyText": "Create a key to fetch rankings, news and digests over the API. Each key has its own scopes and quota, so make one per tool.",
      "acc.keys.never": "Never",
      "acc.keys.expiresSoon": "{date} ({n} days left)",
      "acc.keys.created": "Created",
      "acc.keys.lastUsed": "Last used",
      "acc.keys.neverUsed": "Not used yet",
      "acc.keys.expires": "Expires",
      "acc.keys.today": "Last 24 hours",
      "acc.keys.nearLimit": "Close to the daily quota",
      "acc.keys.usage": "Usage",
      "acc.keys.menu": "Actions for key “{name}”",
      "acc.keys.rotate": "Rotate key",
      "acc.keys.revoke": "Revoke key",
      "acc.keys.activeTitle": "Active keys",
      "acc.keys.activeCount.one": "{count} active key",
      "acc.keys.activeCount.other": "{count} active keys",
      "acc.keys.usageFor": "Key",
      "acc.keys.calls": "Calls per day",
      "acc.keys.limit": "Daily quota",
      "acc.keys.chartTitle": "Daily calls for {name} against its quota, 30 days",
      "acc.keys.usageTitle": "Usage over 30 days",
      "acc.keys.usageDesc": "Calls per day against the key's quota.",
      "acc.keys.limitDay": "Daily quota",
      "acc.keys.peak": "Busiest day",
      "acc.keys.hotDays": "Days above 80% of quota",
      "acc.keys.resetNote": "Quotas reset at 07:00 Saigon time. Past the quota, the API returns 429 until the reset.",
      "acc.keys.exampleTitle": "Try a call",
      "acc.keys.exampleDesc": "Send the key in the Authorization header.",
      "acc.keys.revokedN.one": "{count} revoked key",
      "acc.keys.revokedN.other": "{count} revoked keys",
      "acc.keys.revokedOn": "Revoked {date}",
      "acc.keys.name": "Key name",
      "acc.keys.namePh": "For example: Morning digest script",
      "acc.keys.nameHelp": "Name it after the tool that uses it, so you can find it when revoking.",
      "acc.keys.errName": "Enter a key name.",
      "acc.keys.errNameTaken": "An active key is already called “{name}”.",
      "acc.keys.scopes": "Scopes",
      "acc.keys.scopesHelp": "Pick only what the tool needs. Every scope is read-only.",
      "acc.keys.errScopes": "Choose at least one scope.",
      "acc.keys.scope.read:rankings": "Growth rankings",
      "acc.keys.scope.read:repos": "Repository details and star history",
      "acc.keys.scope.read:news": "News feed",
      "acc.keys.scope.read:digests": "Daily digests",
      "acc.keys.scope.read:collections": "Your collections",
      "acc.keys.expiry": "Expires after",
      "acc.keys.exp30": "30 days",
      "acc.keys.exp90": "90 days",
      "acc.keys.exp365": "1 year",
      "acc.keys.expNever": "No expiry",
      "acc.keys.expNeverWarn": "Use non-expiring keys only for tools you run yourself, and rotate them regularly.",
      "acc.keys.createTitle": "Create API key",
      "acc.keys.createAction": "Create key",
      "acc.keys.secretLabel": "Full API key",
      "acc.keys.revealTitle": "Store your key now",
      "acc.keys.revealWarnTitle": "This key is shown once",
      "acc.keys.revealWarn": "After you close this, AriadnevFeed keeps only a masked form. If you lose it, rotate the key to get a new one.",
      "acc.keys.revealFor": "Your new key for “{name}”:",
      "acc.keys.revealRotated": "The new key for “{name}”. The old one has stopped working.",
      "acc.keys.copy": "Copy",
      "acc.keys.revealAck": "I have stored the key somewhere safe",
      "acc.keys.revealDone": "Done",
      "acc.keys.rotateTitle": "Rotate “{name}”?",
      "acc.keys.rotateText": "AriadnevFeed creates a new key with the same name and scopes. The old key stops working immediately, so update any tool that uses it.",
      "acc.keys.rotateAction": "Rotate key",
      "acc.keys.revokeTitle": "Revoke “{name}”?",
      "acc.keys.revokeText": "Tools using this key get a 401 error from their next call.",
      "acc.keys.revokeNow": "Takes effect immediately.",
      "acc.keys.revokeNoUndo": "Cannot be undone; create a new key to call the API again.",
      "acc.keys.revokeAction": "Revoke key",
      "acc.keys.revoked": "Revoked key “{name}”",

      "acc.ssrf.empty": "Enter an endpoint address.",
      "acc.ssrf.invalid": "Not a valid URL. For example: https://llm.example.com/v1",
      "acc.ssrf.https": "Refused: only https is accepted, not {scheme}.",
      "acc.ssrf.credentials": "Refused: do not put a username or password in the URL. Paste the key in the API key field.",
      "acc.ssrf.loopback": "Refused: {host} points back at the server itself ({range}).",
      "acc.ssrf.private": "Refused: {host} is in the private range {range}.",
      "acc.ssrf.linkLocal": "Refused: {host} is in the link-local range {range}.",
      "acc.ssrf.metadata": "Refused: {host} is the cloud metadata address, where secrets can leak.",
      "acc.ssrf.thisNet": "Refused: {host} is in {range}, not a public address.",
      "acc.ssrf.cgnat": "Refused: {host} is in the carrier-shared range {range}.",
      "acc.ssrf.doc": "Refused: {host} is in the documentation range {range} and cannot be routed.",
      "acc.ssrf.multicast": "Refused: {host} is a multicast address.",
      "acc.ssrf.reserved": "Refused: {host} is in the reserved range {range}.",
      "acc.ssrf.internalName": "Refused: {host} is an internal host name, not a public domain.",
      "acc.ssrf.ok": "Accepted: {host} is a public name. The server checks the IP again after DNS resolution.",
      "acc.ssrf.rewritten": "URL parsing reads this address as {host}.",

      "acc.ai.compatible": "OpenAI-compatible endpoint",
      "acc.ai.lead": "Optional. Use your own key for the AI features you trigger. AriadnevFeed's public content uses no paid AI.",
      "acc.ai.secureTitle": "Keys are encrypted on the server",
      "acc.ai.secureText": "AriadnevFeed never logs your key and never returns it to the browser or the API. After saving, you only see a few leading characters and the last 4.",
      "acc.ai.providersTitle": "Providers",
      "acc.ai.providersDesc": "One key per provider. The default key powers every feature unless you pick another.",
      "acc.ai.status.verified": "Verified",
      "acc.ai.status.invalid": "Rejected",
      "acc.ai.status.checking": "Checking",
      "acc.ai.status.notSet": "Not added",
      "acc.ai.test": "Test connection",
      "acc.ai.menu": "Actions for {name}",
      "acc.ai.replace": "Replace key",
      "acc.ai.makeDefault": "Make default",
      "acc.ai.defaultSet": "{name} is now the default",
      "acc.ai.remove": "Remove key",
      "acc.ai.add": "Add key",
      "acc.ai.noKey": "No key",
      "acc.ai.verifiedAgo": "checked {when}",
      "acc.ai.notSetHelp.std": "No key added.",
      "acc.ai.notSetHelp.compat": "For your own server with an OpenAI-style API, such as vLLM or Ollama behind a public domain.",
      "acc.ai.default": "Default",
      "acc.ai.simulated": "Simulated result: the prototype sends no request to the provider.",
      "acc.ai.invalidHint": "On the last check the provider returned {error}. Replace the key to turn features back on.",
      "acc.ai.fail401": "The provider returned 401 Unauthorized: the key is wrong, revoked, or belongs to another provider. Replace it to continue.",
      "acc.ai.ok": "Connected: {model} answered in {ms} ms.",
      "acc.ai.showKey": "Show key",
      "acc.ai.hideKey": "Hide key",
      "acc.ai.key": "API key",
      "acc.ai.keyHelp": "Paste the key from the provider's console. It goes straight to the server to be encrypted.",
      "acc.ai.keyReplaceHelp": "Leave empty to change only the model; the current key stays.",
      "acc.ai.prefixWarn": "{name} keys usually start with {prefix}. Check you pasted the right one.",
      "acc.ai.model": "Model",
      "acc.ai.modelHelp": "Used for summaries and explanations.",
      "acc.ai.modelFreeHelp": "Enter the model id exactly as the endpoint expects.",
      "acc.ai.baseUrl": "Endpoint URL",
      "acc.ai.baseUrlHelp": "Must be https and point to a public address. Private and internal addresses are refused.",
      "acc.ai.tryExamples": "Try:",
      "acc.ai.storeNote": "On save, AriadnevFeed checks the key once and then keeps only the encrypted form.",
      "acc.ai.saveKey": "Save and test",
      "acc.ai.addTitle": "Add {name} key",
      "acc.ai.replaceTitle": "Replace {name} key",
      "acc.ai.errKey": "Paste an API key.",
      "acc.ai.errKeyShort": "This key is too short. Check you pasted all of it.",
      "acc.ai.errModel": "Enter a model id.",
      "acc.ai.savedKey": "Saved the {name} key, testing it now",
      "acc.ai.removeTitle": "Remove the {name} key?",
      "acc.ai.removeText": "The key is erased from the server. Features using it turn off until you add another key.",
      "acc.ai.removeAction": "Remove key",
      "acc.ai.removed": "Removed the {name} key",
      "acc.ai.featuresTitle": "Features that use your key",
      "acc.ai.featuresDesc": "They run only when you ask and are billed to your provider account.",
      "acc.ai.featuresNone": "Add a key to turn these on.",
      "acc.ai.useDefault": "Default key ({name})",
      "acc.ai.useDefaultNone": "Default key",
      "acc.ai.off": "Off",
      "acc.ai.featureSaved": "Saved the choice for “{feature}”",
      "acc.ai.ssrfTitle": "Rules for custom endpoints",
      "acc.ai.ssrfDesc": "An endpoint you enter is treated as untrusted, so the server blocks any path into internal networks.",
      "acc.ai.ssrfHttps": "https only.",
      "acc.ai.ssrfPrivate": "Refuses localhost, 127.0.0.0/8, 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16, 169.254.0.0/16, ::1, fc00::/7 and fe80::/10.",
      "acc.ai.ssrfNames": "Refuses internal names such as .local, .internal or names without a dot.",
      "acc.ai.ssrfDns": "After DNS resolution, the server checks the IP again to stop DNS rebinding.",
      "acc.ai.ssrfRedirect": "Redirects to a blocked address are not followed.",
      "acc.ai.ssrfWhere": "The browser check only reports problems early; the server makes the final decision.",
      "acc.ai.tester": "Try an address",
      "acc.ai.testerNote": "This field only tests the rules; nothing is saved.",
      "acc.feat.summaries": "Summaries in the feed",
      "acc.feat.summaries.help": "The Summarise button on each item; uses only the permitted excerpt.",
      "acc.feat.explain": "Why a repository is rising",
      "acc.feat.explain.help": "On repository pages, from star history and releases.",
      "acc.feat.digestqa": "Questions about the daily digest",
      "acc.feat.digestqa.help": "Ask follow-up questions about a digest story.",

      "acc.priv.lead": "Personalisation, your data and your account.",
      "acc.priv.consentTitle": "Behavioural personalisation",
      "acc.priv.on": "On",
      "acc.priv.off": "Off",
      "acc.priv.withdrawing": "Withdrawing",
      "acc.priv.modesLabel": "What consent changes",
      "acc.priv.modeNow": "In force",
      "acc.priv.terms": "Terms version",
      "acc.priv.grantedAt": "Granted on",
      "acc.priv.withdrawnAt": "Withdrawn on",
      "acc.priv.declinedAt": "Declined on",
      "acc.priv.recorded": "Recorded so far",
      "acc.priv.nOpened.one": "{count} opened story or repository",
      "acc.priv.nOpened.other": "{count} opened stories and repositories",
      "acc.priv.purposes": "Purposes",
      "acc.priv.collected": "Recorded only with your consent",
      "acc.priv.notAffected": "Not affected",
      "acc.priv.choicesTitle": "Your choices are always kept",
      "acc.priv.nTopics.one": "{count} topic",
      "acc.priv.nTopics.other": "{count} topics",
      "acc.priv.nLangs.one": "{count} language",
      "acc.priv.nLangs.other": "{count} languages",
      "acc.priv.nSources.one": "{count} source",
      "acc.priv.nSources.other": "{count} sources",
      "acc.priv.allTopics": "all topics",
      "acc.priv.allLangs": "all languages",
      "acc.priv.allSources": "all sources",
      "acc.priv.choiceFeedNone": "Nothing chosen yet: the feed shows every topic, language and source",
      "acc.priv.nRepos.one": "{count} saved repository",
      "acc.priv.nRepos.other": "{count} saved repositories",
      "acc.priv.nColls.one": "{count} collection",
      "acc.priv.nColls.other": "{count} collections",
      "acc.priv.editChoices": "Edit in Preferences",
      "acc.priv.viewSaved": "View saved repositories",
      "acc.priv.outdatedTitle": "Terms updated to version {version}",
      "acc.priv.outdatedText": "Review the changes and agree again to keep personalisation.",
      "acc.priv.withdraw": "Withdraw consent",
      "acc.priv.grant": "Turn on personalisation",
      "acc.priv.review": "Review and agree",
      "acc.priv.grantTitle": "Turn on behavioural personalisation",
      "acc.priv.grantIntro": "Terms version {version}. This is a separate choice and does not affect using AriadnevFeed.",
      "acc.priv.grantAck": "I agree to the personalisation terms, version {version}",
      "acc.priv.notNow": "Not now",
      "acc.priv.grantAction": "Agree and turn on",
      "acc.priv.granted": "Personalisation turned on",
      "acc.priv.withdrawTitle": "Withdraw personalisation consent?",
      "acc.priv.withdrawIntro": "When you withdraw:",
      "acc.priv.withdrawHere": "Withdraw any time with the {action} button at the top of this section.",
      "acc.priv.withdrawOnPage": "Withdraw any time with the “{action}” button on this page.",
      "acc.priv.wStop": "Recording the stories and repositories you open stops at once.",
      "acc.priv.wDelete": "What was recorded is deleted: {opened}.",
      "acc.priv.wPurposes": "These purposes stop:",
      "acc.priv.wKeep": "Your choices stay stored and keep working:",
      "acc.priv.withdrawAction": "Withdraw and delete data",
      "acc.priv.runningTitle": "Deleting what was recorded",
      "acc.priv.doneTitle": "What was recorded is deleted",
      "acc.priv.progressLabel": "Deletion progress",
      "acc.priv.step.stop": "Stop recording the stories and repositories you open",
      "acc.priv.step.opened": "Delete {n}",
      "acc.priv.step.reset": "Order your home and digest by your own choices only",
      "acc.priv.deletedOf": "{done} of {total}",
      "acc.priv.stepDone": "done",
      "acc.priv.stepNow": "in progress",
      "acc.priv.stepTodo": "waiting",
      "acc.priv.runningNote": "Deletion runs on the server; you can leave this page.",
      "acc.priv.doneToast": "Recorded data deleted",
      "acc.priv.viewReceipt": "View receipt",
      "acc.priv.receipt": "Receipt",
      "acc.priv.receiptTitle": "Deletion receipt",
      "acc.priv.receiptId": "Receipt ID",
      "acc.priv.openReceipt": "Open receipt {id}",
      "acc.priv.rCompleted": "Completed",
      "acc.priv.rPurposes": "Purposes stopped",
      "acc.priv.rDeleted": "Deleted",
      "acc.priv.rKept": "Still kept",
      "acc.priv.copyReceipt": "Copy receipt",
      "acc.priv.downloadReceipt": "Download receipt (JSON)",
      "acc.priv.downloaded": "File downloaded",
      "acc.priv.historyTitle": "Consent history",
      "acc.priv.historyDesc": "Every grant is recorded with the terms version you agreed to; every withdrawal produces a deletion receipt.",
      "acc.priv.hAction": "Action",
      "acc.priv.hWhen": "Date",
      "acc.priv.hRecord": "Record",
      "acc.priv.hGranted": "Granted",
      "acc.priv.hWithdrawn": "Withdrawn",
      "acc.priv.termsOf": "Terms {version}",
      "acc.priv.hVersion": "Version {version}",
      "acc.priv.termsTitle": "Personalisation terms, version {version}",
      "acc.priv.termsIntro": "Version {version} is in force. This is what you agreed to.",
      "acc.priv.archivedIntro": "Version {version} was replaced by {next}. The archive keeps a summary of its purposes only.",
      "acc.priv.archivedNote": "The purposes of version {version} come from the summary archived when {next} replaced it.",
      "acc.priv.noTermsNote": "No summary is left for an older terms version, so that row shows no purposes.",
      "acc.priv.noReceiptNote": "A withdrawal without a receipt was recorded before deletion receipts existed.",
      "acc.priv.noRecord": "No record",

      "acc.exp.title": "Export my data",
      "acc.exp.desc": "One JSON file with everything this account stores.",
      "acc.exp.inc.profile": "Profile and sign-in methods",
      "acc.exp.inc.saved": "Saved repositories",
      "acc.exp.inc.collections": "Collections and their order",
      "acc.exp.inc.prefs": "Preferences and notification settings",
      "acc.exp.inc.consent": "Personalisation consent, its history and the count of recorded opens",
      "acc.exp.inc.keys": "API key details (masked)",
      "acc.exp.inc.ai": "AI providers and models",
      "acc.exp.never": "Never in the file: full API keys and AI keys.",
      "acc.exp.prepare": "Prepare export",
      "acc.exp.preparing": "Preparing the file…",
      "acc.exp.ready": "Your export is ready",
      "acc.exp.readyText": "JSON, {size}, created {when}.",
      "acc.exp.download": "Download",
      "acc.exp.downloaded": "Export downloaded",
      "acc.exp.again": "Create again",
      "acc.exp.readyToast": "Your data export is ready",
      "acc.exp.open": "Open",

      "acc.del.title": "Delete account",
      "acc.del.desc": "Permanently delete the account and everything tied to it.",
      "acc.del.action": "Delete account",
      "acc.del.saved.one": "{count} saved repository deleted",
      "acc.del.saved.other": "{count} saved repositories deleted",
      "acc.del.collections.one": "{count} collection deleted; share links stop working",
      "acc.del.collections.other": "{count} collections deleted; share links stop working",
      "acc.del.keys.one": "{count} API key revoked immediately",
      "acc.del.keys.other": "{count} API keys revoked immediately",
      "acc.del.ai.one": "{count} AI key erased from the server",
      "acc.del.ai.other": "{count} AI keys erased from the server",
      "acc.del.consentOn": "What consent recorded is deleted: {opened}, with the consent history ({history})",
      "acc.del.consentOff": "Consent history deleted ({history})",
      "acc.del.historyN.one": "{count} entry",
      "acc.del.historyN.other": "{count} entries",
      "acc.del.methods": "@{handle} and every sign-in method removed",
      "acc.del.final": "This cannot be undone. Export your data first if you need it.",
      "acc.del.confirmTitle": "Permanently delete your account?",
      "acc.del.confirmText": "The following is deleted and you are signed out. This cannot be undone.",
      "acc.del.confirmAction": "Delete permanently",
      "acc.del.done": "Account deleted. Prototype: sample data is recreated the next time you sign in.",

      "acc.notif.markAll": "Mark all as read",
      "acc.notif.settings": "Notification settings",
      "acc.notif.lead.one": "{count} unread notification",
      "acc.notif.lead.other": "{count} unread notifications",
      "acc.notif.leadNone": "You are all caught up.",
      "acc.notif.tabs": "Filter notifications",
      "acc.notif.unread": "Unread",
      "acc.notif.all": "All",
      "acc.notif.caughtUp": "No unread notifications",
      "acc.notif.caughtUpText": "Older ones are still under All.",
      "acc.notif.showAll": "Show all",
      "acc.notif.emptyTitle": "No notifications yet",
      "acc.notif.emptyText": "You will hear when a saved repository climbs or ships a release, when the digest is ready and when one of your keys needs attention.",
      "acc.notif.today": "Today",
      "acc.notif.yesterday": "Yesterday",
      "acc.notif.allRead": "All marked as read",
      "acc.notif.unreadSr": "unread",
      "acc.notif.markOne": "Mark as read: {title}",
      "acc.notif.type.rank": "Ranking",
      "acc.notif.type.release": "Release",
      "acc.notif.type.digest": "Digest",
      "acc.notif.type.key": "API key",
      "acc.notif.type.security": "Security",
      "acc.notif.type.system": "System",

      "acc.cmd.savedGrowth": "Saved repositories by weekly growth",
      "acc.cmd.newCollection": "Create a new collection",
      "acc.cmd.importStars": "Import GitHub stars",
      "acc.cmd.sessions": "Sign out other devices",
      "acc.cmd.digestTime": "Change the email digest time",
      "acc.cmd.createKey": "Create an API key",
      "acc.cmd.aiKey": "Add or replace an AI key",
      "acc.cmd.export": "Export my data",
      "acc.cmd.consent": "Review or withdraw personalisation consent",
      "acc.cmd.readAll": "Mark all notifications as read"
    }
  });

  /* ================= Registration (after the strings, so a late registration renders translated) ================= */
  // Routes. When the current route is an account placeholder, registering it re-renders it at once.
  const ROUTES = [
    { id: "saved", match: "saved", titleKey: "route.saved", icon: "bookmark", render: renderSaved },
    { id: "collections", match: "collections", titleKey: "route.collections", icon: "folder", render: renderCollections },
    { id: "collection", match: "collection-", titleKey: "route.collection", icon: "folder", render: renderCollection },
    { id: "import-stars", match: "import-stars", titleKey: "route.import-stars", icon: "github", render: renderImport },
    { id: "account", match: "account", titleKey: "route.account", icon: "user", render: renderAccount },
    { id: "account-prefs", match: "account-prefs", titleKey: "route.account-prefs", icon: "sliders", render: renderPrefs },
    { id: "account-keys", match: "account-keys", titleKey: "route.account-keys", icon: "key", render: renderKeys },
    { id: "account-ai", match: "account-ai", titleKey: "route.account-ai", icon: "sparkles", render: renderAi },
    { id: "account-privacy", match: "account-privacy", titleKey: "route.account-privacy", icon: "shield", render: renderPrivacy },
    { id: "notifications", match: "notifications", titleKey: "route.notifications", icon: "bell", render: renderNotifications }
  ];
  ROUTES.forEach(function (r) { A.register(Object.assign({ layout: "app", access: "member" }, r)); });

  // Command palette.
  [
    { id: "acc-saved-growth", labelKey: "acc.cmd.savedGrowth", icon: "bookmark", keywords: "saved repo da luu tang truong growth", run: function () { A.navigate("saved", { sort: "growth" }); } },
    { id: "acc-new-collection", labelKey: "acc.cmd.newCollection", icon: "folder", keywords: "new collection bo suu tap moi tao create", run: function () { A.navigate("collections", { "new": "1" }); } },
    { id: "acc-import-stars", labelKey: "acc.cmd.importStars", icon: "github", keywords: "import github stars nhap star", run: function () { A.navigate("import-stars"); } },
    { id: "acc-sessions", labelKey: "acc.cmd.sessions", icon: "log-out", keywords: "sessions devices sign out thiet bi dang xuat phien", run: function () { A.navigate("account", { focus: "sessions" }); } },
    { id: "acc-digest-time", labelKey: "acc.cmd.digestTime", icon: "clock", keywords: "digest email time ban tin gio gui preferences tuy chon", run: function () { A.navigate("account-prefs", { focus: "digest" }); } },
    { id: "acc-create-key", labelKey: "acc.cmd.createKey", icon: "key", keywords: "create api key tao khoa api token", run: function () { A.navigate("account-keys", { "new": "1" }); } },
    { id: "acc-ai-key", labelKey: "acc.cmd.aiKey", icon: "sparkles", keywords: "ai key byok anthropic openai gemini openrouter khoa ai", run: function () { A.navigate("account-ai", { focus: "providers" }); } },
    { id: "acc-export", labelKey: "acc.cmd.export", icon: "download", keywords: "export data xuat du lieu privacy quyen rieng tu", run: function () { A.navigate("account-privacy", { focus: "export" }); } },
    { id: "acc-consent", labelKey: "acc.cmd.consent", icon: "shield", keywords: "consent personalisation withdraw dong y ca nhan hoa rut lai", run: function () { A.navigate("account-privacy", { focus: "consent" }); } },
    { id: "acc-read-all", labelKey: "acc.cmd.readAll", icon: "check", keywords: "notifications mark read thong bao danh dau da doc", run: function () {
      markRead((AVX.notifications || []).map(function (n) { return n.id; }));
      ui.toast(T("notif.allRead"), { tone: "pos" });
      if (A.route && A.route.id === "notifications") A.navigate("notifications", null, { force: true });
    } }
  ].forEach(function (c) { A.commands.add(Object.assign({ access: "member", group: "account" }, c)); });

  // The top bar shows the session user; bring it in line with a profile saved earlier, now and after
  // a role switch (each person has their own profile).
  function syncStoredProfile() { if (A.session.user) { const p = store.get(ukey("profile"), null); if (p) syncUser(p); } }
  syncStoredProfile();
  A.on("session", syncStoredProfile);

  // Core seeds "prefs" before the route renders, so with core seeding nothing here writes it or
  // redraws the feed. Only when this module finds a signed-in member without "prefs" right after
  // load or sign-in (a core without its own seeding) does it seed them, and redraw a feed already
  // drawn without them once in place (same address, so scroll and focus are kept).
  function seedOnLoad() {
    if (!fallbackSeed && prefsMissing()) fallbackSeed = true;
    if (!seedPrefs()) return;
    const r = A.route;
    if (r && r.name === "feed" && !Object.keys(r.query || {}).length) A.navigate("feed", null, { force: true });
  }
  seedOnLoad();
  A.on("session", seedOnLoad);
})();
