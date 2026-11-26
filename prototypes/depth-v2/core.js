/*
 * AriadnevFeed "Depth v2" prototype core: window.AVApp.
 * Sample-data design prototype; never product code. Plain ES2020, no build.
 *
 * =====================================================================
 * CONTRACT FOR SCREEN MODULES (screens/*.js load after this file)
 * =====================================================================
 * Register a screen:
 *   AVApp.register({
 *     id: "rankings",              // unique; ASCII letters, digits, hyphens
 *     match: "rankings",           // exact name, or a prefix ending in "-" ("repo-")
 *     layout: "app" | "bare" | "admin",
 *     access: "any" | "guest-only" | "member" | "admin",
 *     titleKey: "route.rankings",  // i18n key for document.title
 *     render(ctx) { return Node },  // or fill ctx.el and return nothing
 *     onLeave() {}                 // optional
 *   });
 *   ctx = { id, name, params, query, el, locale, role, user, t, h, s, icon,
 *           navigate, fmt, ui, charts, cleanup(fn), on(type, fn),
 *           liveOn(type, fn), observe(resizeObserver), focusHeading(),
 *           rerender(), setTitle(text) }
 *   params = suffix after a prefix match ("repo-astral-sh--uv" -> "astral-sh--uv").
 *   query  = object from "#name?key=value". Never use route names settings,
 *   sidebar, customize, upgrade, downloads or comment-*.
 *   Access: member route as Guest -> "#sign-in?return=<route>"; admin route
 *   as non-admin -> 403 screen; unknown -> 404; render throws -> error screen.
 *   Planned routes (AVApp.routes) whose screen has not registered yet show the
 *   page title and "Đang mở trang…" / "Opening the page…" with a spinner; if
 *   it still has not registered after 6 s, the error screen with Retry.
 *   Teardown: ResizeObservers created while a screen renders (or later, from
 *   screen code) and the observers, charts and live indicators built by the
 *   kit below are disconnected when the screen is left; ctx.observe(ro)
 *   registers one explicitly. Register document listeners and timers with
 *   ctx.cleanup(fn). ctx.focusHeading() moves focus to the screen's h1 after an
 *   async first load (no-op on the first page load or once the person has
 *   moved focus); the router also refocuses an h1 that appears within 2 s.
 *   Lazy modules: kit.js loads on the first visit to #kit, screens/account.js
 *   when the role is member or admin, screens/admin.js when it is admin. Until
 *   a module registers, its routes show a loading skeleton. If it fails to
 *   load, its routes show an error screen with Retry (AVApp.route.failed), and
 *   the next navigation into the area tries again. Never rely on another
 *   area's module being loaded.
 *   AVApp.systemScreen("not-found" | "forbidden" | "error", { titleKey?, render(ctx, err) })
 *   replaces a built-in system screen (layout "bare"; err is set for "error").
 *   After a sign-in on a guest-only screen, the router sends the user to
 *   query.return (or home) automatically.
 *   Re-rendering the same address (an in-place role change, a module arriving,
 *   ctx.rerender()) keeps focus on the equivalent control; when it is gone,
 *   focus goes to the screen h1 (never <body>) and moves on to the control if
 *   it appears after a first load.
 *   Sample preferences: at boot and on sign-in, before the route renders, core
 *   writes the sample member's choices to store key "prefs" ({ topics:
 *   ["ai", "dotnet", "frontend"], languages: ["vi", "en"], sources: ["hn",
 *   "rss", "release"] }, or AVX.samplePrefs when the data provides it) when the
 *   key is absent and the address is not sign-up, check-email or onboarding
 *   (nor a sign-in whose return is one of them), where a new member makes
 *   these choices. Screens read "prefs" synchronously and never redraw for it;
 *   screens/account.js needs no seed-and-redraw of its own (it loads after
 *   the first render, so a redraw would swap the feed under the reader).
 *
 * Navigation and state
 *   AVApp.navigate(name, query?, { replace? })   AVApp.href(name, query?) -> "#..."
 *   AVApp.route -> { id, name, params, query, layout, placeholder, pending, failed }
 *   AVApp.routes (planned list)
 *   AVApp.morph(el, name)  shared-element morph for the next route change
 *   AVApp.session.role | user | provider | isMember() | isAdmin()
 *   AVApp.session.signIn(role = "member", provider = "github", { silent })
 *   AVApp.session.signOut()   AVApp.session.setRole(role)
 *   AVApp.session.updateUser(patch) -> user  (persists the patch for this role,
 *     refreshes the top bar avatar with focus kept, emits "user")
 *   AVApp.on(type, fn) -> off
 *     types: route, locale, theme, session, user, motion, shortcuts
 *   AVApp.store.get(key, fallback) / set(key, value) / remove(key)  ("av-v2-" prefix)
 *   AVApp.theme.get() / set("dark"|"light", originEl?) / toggle(originEl?)
 *   AVApp.motion.reduced() / set(bool) / system()
 *   AVApp.shortcuts.singleKey() -> bool / setSingleKey(bool)  (store key
 *     "shortcuts-single", default true). When false every single-character
 *     shortcut is off ("/", "?", "g" sequences and per-screen keys); screens
 *     check it before acting. Ctrl/Cmd+K always works.
 *   AVApp.shortcuts.pending() -> bool: true while a "g" sequence waits for its
 *     second key, and while that second key is being dispatched. Core reads
 *     sequences in the capture phase, before any screen handler; a completed
 *     sequence ("g s") never reaches the page.
 *   Single-key handlers in screens (j/k/s, moderation a/h/p/x/u, ...) MUST:
 *     1. return without acting when singleKey() is false or pending() is true;
 *     2. listen with ctx.on("shortcuts", fn), which fires on every change of
 *        the setting (Preferences, the "?" dialog, the palette, a reset, another
 *        tab), to show or hide their key hints and add or remove their
 *        aria-keyshortcuts on the open screen.
 *   AVApp.notifications.refresh()  rebuilds the top-bar bell from "notif-read"
 *
 * i18n (no hard-coded user-facing strings anywhere)
 *   AVApp.i18n.add({ vi: {...}, en: {...} })   AVApp.t(key, { name: "x" })
 *   AVApp.locale  AVApp.setLocale("vi"|"en")   AVApp.loc({ vi, en }) -> string
 *   Missing keys render as [[key]] and warn once in the console.
 *
 * Formatting (vi-VN / en-US, timezone Asia/Ho_Chi_Minh, today 2026-11-23)
 *   AVApp.fmt.number(n, intlOpts?) compact(n) percent(p, { digits, signed })
 *     compact writes the scale out: "38,4 nghìn" / "38.4 thousand" (add the unit yourself).
 *     Negative figures come out with the true minus sign U+2212 ("−20", never
 *     the hyphen "-") in both locales; a subtracted figure is fmt.signed(-n).
 *   signed(n) relative(dateLike) minutesAgo(m) date(dateLike, style) unit(n, unit)
 *   styles: short | medium | long | day | month | time | datetime | weekday
 *   AVApp.now() -> Date (anchored at 2026-11-23 08:30, ticking)
 *
 * DOM and UI kit
 *   AVApp.h(tag, attrs?, ...children)   AVApp.s(svgTag, attrs?, ...children)
 *     attrs: class, style (string|object), dataset, text, on<Event>: fn, ref: fn,
 *     aria-* and any attribute. Strings become text nodes (never innerHTML).
 *   AVApp.ui.icon(name, size = 18, { title? })   AVApp.ui.icons (names)
 *   AVApp.ui.toast(message, { tone: neutral|pos|neg|warn|info, action: { label, run }, duration })
 *     (announced through a persistent polite region; "neg" through an assertive one).
 *     While a modal dialog or sheet is open the toasts live inside the topmost
 *     one, so they stay clickable and announced; an action runs without closing
 *     it. Menus, popovers and tooltips opened from a dialog are hosted the same way.
 *   AVApp.ui.keepFocus(fn) -> fn's result. Runs fn (which may rebuild DOM) and
 *     restores focus to the equivalent element: matched by data-focus-key on
 *     the focused element or its keyed ancestors (same position inside them;
 *     the same occurrence when a key repeats), then by id, then by its place in
 *     the tree (same tag, class, href and role), then by the same href or
 *     data-key. Put data-focus-key on controls you rebuild; button, iconButton,
 *     switch, segmented, tabs, select and pagination take { focusKey }, and
 *     segmented, tabs, select and pagination key themselves (option values,
 *     id, page) when you pass none. Closing a menu, popover, dialog, sheet or
 *     the palette restores focus the same way, falling back to the screen h1
 *     (never <body>); a locale change keeps its memo until the re-rendered
 *     screen's first or async load has put the control back.
 *   AVApp.ui.copy(text, sourceEl?) -> Promise<boolean>. Toasts success only
 *     when the clipboard accepted the text; otherwise a warning toast and the
 *     source text (sourceEl, or a matching visible element) is selected. With
 *     nothing on screen to select, the toast shows the text (selectable, also
 *     inside an open dialog) and says "selected" only when the selection exists.
 *     Do not add your own success toast.
 *   AVApp.ui.dialog({ title, body, actions: [{ label, value, variant, autofocus, run }],
 *                     size: sm|md|lg|xl, sheet, dismissible }) -> Promise<value|null>
 *   AVApp.ui.confirm({ title, message, confirmLabel, cancelLabel, tone }) -> Promise<boolean>
 *   AVApp.ui.menu(anchor, items, { placement, label }) items: { label, icon, kbd, run,
 *     tone: "danger", disabled, checked, href } | { separator: true } | { heading } | { node }
 *   AVApp.ui.popover(anchor, node, { placement, label, className, onClose }) -> { el, close }
 *   AVApp.ui.tooltip(el, text, placement?)  (or data-tooltip="..." on any element)
 *   AVApp.ui.skeleton(el, "lines:3"|"text"|"card"|"list:4"|"table:5"|"chart"|"tile"|"grid:3") -> done()
 *   AVApp.ui.countUp(el, to, { from, duration, format })
 *   Builders: button, iconButton, select, switch, segmented, tabs, chip, badge,
 *   avatar, field, empty, stat, delta, banner, kbd, codeBlock, liveIndicator,
 *   breadcrumbs, pagination, heroLight, copy (see the #kit route for usage).
 *   ui.chip({ label, color?, pressed?, onToggle?, onRemove?, size?, icon?, lang? }):
 *     selected (aria-pressed="true") is one style on every chip: the Cyan Wash,
 *     the Cyan Hairline and a check glyph (.chip__check), whatever `color` is;
 *     `color` only paints the small dot. Do not add a check, wash or colour of
 *     your own (detect the built-in one with el.querySelector(".chip__check")).
 *
 * Command palette: AVApp.commands.add({ id, labelKey, keywords, icon, run, access, group })
 *   Opens with Cmd/Ctrl+K or "/". "g" then h/r/f/d/s navigates. "?" lists shortcuts.
 *   Empty query: Recent (last 5 routes or commands used), main pages, core
 *   commands and a Prototype group (#kit). Typed: pages, repos, news, commands.
 *   Flow-internal routes are never listed; guest-only ones only to guests.
 *
 * Charts (SVG, theme-aware, resize to their container, keyboard crosshair)
 *   AVApp.charts.sparkline(values, { width, height, color, fill, label })
 *   AVApp.charts.area([{ name, values, color }], { xLabels, yTicks, height, title,
 *     formatY, formatValue, tooltip(i, rows), crosshair, zeroBased, fill, colors })
 *   AVApp.charts.bars([{ label, value, color }], { orientation, height, format, title, max })
 *   AVApp.charts.donut([{ label, value, color }], { size, thickness, title, centerLabel, format })
 *   AVApp.charts.heatmap(values, { start, title, format, color })
 *   AVApp.charts.meter(value, { max, label, format, thresholds })
 *   AVApp.charts.order = [1, 3, 5, 0]  series colours: cyan, amber, violet, then a
 *     neutral 4th series drawn dashed (series { dash } overrides); lime and rose
 *     mean change and never identify a series.
 *
 * Realtime mock (simulated SSE; paused while the tab is hidden)
 *   AVApp.live.on("rank-change" | "news-new" | "ingestion-tick" | "*", fn) -> off
 *
 * Colour policy (one colour dimension per view; see #kit "Colour policy")
 *   AVApp.colors.language(l) / topic(t) -> 0: neutral (class c-0: text and a
 *     neutral dot, no hue).
 *   AVApp.colors.source(s) -> 1 | 5 | 0: categorical hue, never 2 or 4 (change)
 *     or 3 (warning): hn cyan 1, release and github violet 5, devto, rss and
 *     unknown sources neutral 0. Always show the source name with the colour.
 *     Use it only where source is the view's dimension (feed, moderation).
 *   AVApp.colors.change(delta) -> "up" | "down" | "flat": classes is-up (lime),
 *     is-down (rose), is-flat (neutral) set the text colour and the --cc scope.
 *   ui.avatar(user) is always neutral (c-0): people never take a hue.
 *   Lime (data-2) and rose (data-4) mean increase/decrease and success/danger
 *   only. Classes c-0 ... c-5 set --cc, --cc-text, --cc-soft, --cc-line,
 *   --cc-tint and --cc-fill on any element.
 * Helpers: AVApp.repoSlug(id) -> "owner--name"   AVApp.repoBySlug(slug) -> repo | null
 * =====================================================================
 */
(function () {
  "use strict";

  const AV = window.AV || {};
  const AVX = window.AVX || {};
  const doc = document;
  const html = doc.documentElement;
  const SVG_NS = "http://www.w3.org/2000/svg";
  const PREFIX = "av-v2-";
  const NAME_RE = /^[A-Za-z0-9-]+$/;
  const RESERVED = ["settings", "sidebar", "customize", "upgrade", "downloads"];
  const SIGN_IN = "sign-in";

  const state = {
    locale: "vi",
    theme: "dark",
    role: "guest",
    provider: null,
    motionPref: "auto",
    rail: false,
    protoOpen: false,
    singleKey: true,
    userPatch: {}
  };
  let booted = false;

  /* ================= Store ================= */
  const store = {
    get: function (key, fallback) {
      try {
        const raw = window.localStorage.getItem(PREFIX + key);
        return raw == null ? fallback : JSON.parse(raw);
      } catch (e) { return fallback; }
    },
    set: function (key, value) {
      try { window.localStorage.setItem(PREFIX + key, JSON.stringify(value)); return true; } catch (e) { return false; }
    },
    remove: function (key) {
      try { window.localStorage.removeItem(PREFIX + key); } catch (e) { /* storage blocked */ }
    },
    clearAll: function () {
      try {
        const keys = [];
        for (let i = 0; i < window.localStorage.length; i++) {
          const k = window.localStorage.key(i);
          if (k && k.indexOf(PREFIX) === 0) keys.push(k);
        }
        keys.forEach(function (k) { window.localStorage.removeItem(k); });
      } catch (e) { /* storage blocked */ }
    }
  };

  /* ================= Events ================= */
  const listeners = {};
  function on(type, fn) {
    (listeners[type] = listeners[type] || []).push(fn);
    return function () { off(type, fn); };
  }
  function off(type, fn) {
    const l = listeners[type];
    if (!l) return;
    const i = l.indexOf(fn);
    if (i >= 0) l.splice(i, 1);
  }
  function emit(type, detail) {
    (listeners[type] || []).slice().forEach(function (fn) {
      try { fn(detail); } catch (e) { console.error(e); }
    });
  }

  /* ================= Teardown ownership ================= */
  // Observers, charts and live subscriptions belong to whoever is building:
  // the screen being rendered (its route entry), the app chrome, or, for code
  // that runs later, the current screen. A screen's teardowns run when it is
  // left; chrome teardowns run once their element has left the document.
  let owner = null;
  const CHROME = { chrome: true, items: [] };
  // Returns a function that drops the teardown again (used once it has run on its own).
  function adopt(fn, alive) {
    const o = owner || current;
    if (!o) return function () {};
    const list = o === CHROME ? CHROME.items : o.cleanups;
    const item = o === CHROME ? { fn: fn, alive: alive } : fn;
    list.push(item);
    return function () { const i = list.indexOf(item); if (i >= 0) list.splice(i, 1); };
  }
  function withOwner(o, fn) {
    const prev = owner;
    owner = o;
    try { return fn(); } finally { owner = prev; }
  }
  // Lists are changed in place: release functions hold on to the list they joined.
  function pruneChrome() {
    const dead = CHROME.items.filter(function (it) { return it.alive && !it.alive(); });
    dead.forEach(function (it) {
      const i = CHROME.items.indexOf(it);
      if (i >= 0) CHROME.items.splice(i, 1);
      try { it.fn(); } catch (e) { console.error(e); }
    });
  }
  // Every ResizeObserver, including those screen code creates directly, at any
  // time while a screen is current, is adopted. An observer whose elements were
  // all removed (a chart rebuilt in place) also releases itself after a grace
  // period, so a screen left open all day does not pile them up.
  const NativeResizeObserver = window.ResizeObserver;
  const DETACHED_GRACE = 2000;
  function anyConnected(list) { return list.some(function (el) { return el.isConnected; }); }
  if (NativeResizeObserver) {
    const Tracked = class ResizeObserver extends NativeResizeObserver {
      constructor(cb) {
        let timer = 0;
        // Fires on removal too (the size drops to zero): check again after the grace period.
        super(function (entries, obs) {
          const list = obs.__avTargets;
          if (list && list.length && !anyConnected(list)) {
            clearTimeout(timer);
            timer = setTimeout(function () { if (!obs.__avDone && list.length && !anyConnected(list)) obs.disconnect(); }, DETACHED_GRACE);
          }
          return cb.call(this, entries, obs);
        });
        const self = this;
        this.__avTargets = [];
        this.__avDone = false;
        this.__avRelease = adopt(function () { self.disconnect(); }, function () {
          const list = self.__avTargets;
          return !self.__avDone && (!list.length || anyConnected(list));
        });
      }
      observe(el, opts) { this.__avDone = false; if (this.__avTargets.indexOf(el) < 0) this.__avTargets.push(el); return super.observe(el, opts); }
      unobserve(el) { const i = this.__avTargets.indexOf(el); if (i >= 0) this.__avTargets.splice(i, 1); return super.unobserve(el); }
      disconnect() {
        this.__avTargets.length = 0;
        this.__avDone = true;
        if (this.__avRelease) { this.__avRelease(); this.__avRelease = null; }
        return super.disconnect();
      }
    };
    window.ResizeObserver = Tracked;
  }

  /* ================= DOM builder ================= */
  function applyAttrs(el, attrs, isSvg) {
    if (!attrs) return;
    Object.keys(attrs).forEach(function (k) {
      const v = attrs[k];
      if (v == null || v === false) return;
      if (k === "class" || k === "className") {
        if (isSvg) el.setAttribute("class", v); else el.className = v;
      } else if (k === "style") {
        if (typeof v === "string") el.setAttribute("style", v);
        else Object.keys(v).forEach(function (p) {
          if (v[p] == null) return;
          if (p.indexOf("--") === 0) el.style.setProperty(p, v[p]); else el.style[p] = v[p];
        });
      } else if (k === "dataset") {
        Object.keys(v).forEach(function (d) { if (v[d] != null) el.dataset[d] = v[d]; });
      } else if (k === "text") {
        el.textContent = v;
      } else if (k === "ref" && typeof v === "function") {
        v(el);
      } else if (k.slice(0, 2) === "on" && typeof v === "function") {
        el.addEventListener(k.slice(2).toLowerCase(), v);
      } else if (v === true) {
        el.setAttribute(k, "");
      } else {
        el.setAttribute(k, String(v));
      }
    });
  }
  function appendKids(el, kids) {
    kids.forEach(function add(c) {
      if (c == null || c === false || c === true) return;
      if (Array.isArray(c)) c.forEach(add);
      else if (c instanceof Node) el.appendChild(c);
      else el.appendChild(doc.createTextNode(String(c)));
    });
  }
  function isAttrs(a) {
    return a != null && typeof a === "object" && !(a instanceof Node) && !Array.isArray(a);
  }
  function h(tag, attrs) {
    const kids = Array.prototype.slice.call(arguments, 2);
    const el = doc.createElement(tag);
    if (isAttrs(attrs)) applyAttrs(el, attrs, false); else kids.unshift(attrs);
    appendKids(el, kids);
    return el;
  }
  function s(tag, attrs) {
    const kids = Array.prototype.slice.call(arguments, 2);
    const el = doc.createElementNS(SVG_NS, tag);
    if (isAttrs(attrs)) applyAttrs(el, attrs, true); else kids.unshift(attrs);
    appendKids(el, kids);
    return el;
  }

  /* ================= i18n ================= */
  const catalog = { vi: {}, en: {} };
  const warned = {};
  const i18n = {
    locales: ["vi", "en"],
    add: function (bundle) {
      Object.keys(bundle || {}).forEach(function (loc) {
        catalog[loc] = Object.assign(catalog[loc] || {}, bundle[loc]);
      });
    },
    has: function (key, loc) { return !!(catalog[loc || state.locale] && catalog[loc || state.locale][key] != null); },
    keys: function (loc) { return Object.keys(catalog[loc || "vi"] || {}); }
  };
  function t(key, vars) {
    let str = catalog[state.locale] && catalog[state.locale][key];
    if (str == null) {
      if (!warned[state.locale + key]) {
        warned[state.locale + key] = true;
        console.warn("[i18n] missing key", state.locale, key);
      }
      str = "[[" + key + "]]";
    }
    if (vars) {
      str = str.replace(/\{(\w+)\}/g, function (m, name) { return vars[name] != null ? String(vars[name]) : m; });
    }
    return str;
  }
  function loc(obj) {
    if (obj == null) return "";
    if (typeof obj === "string") return obj;
    return obj[state.locale] != null ? obj[state.locale] : (obj.en != null ? obj.en : obj.vi);
  }

  /* ================= Formatting ================= */
  const TZ = "Asia/Ho_Chi_Minh";
  const NOW_ANCHOR = AVX.now || Date.parse("2026-11-23T08:30:00+07:00");
  const loadedAt = Date.now();
  function now() { return new Date(NOW_ANCHOR + (Date.now() - loadedAt)); }
  function intlLocale() { return state.locale === "vi" ? "vi-VN" : "en-US"; }
  function toDate(x) {
    if (x instanceof Date) return x;
    if (typeof x === "number") return new Date(x);
    if (x && typeof x === "object" && x.minutesAgo != null) return new Date(now().getTime() - x.minutesAgo * 60000);
    return new Date(x);
  }
  const DATE_STYLES = {
    short: { day: "2-digit", month: "2-digit", year: "numeric" },
    medium: { day: "numeric", month: "short", year: "numeric" },
    long: { weekday: "long", day: "numeric", month: "long", year: "numeric" },
    day: { day: "numeric", month: "short" },
    month: { month: "short", year: "numeric" },
    time: { hour: "2-digit", minute: "2-digit", hour12: false },
    datetime: { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false },
    weekday: { weekday: "short" }
  };
  // Intl writes negatives with the hyphen-minus in vi-VN and en-US; figures use the true minus sign.
  function trueMinus(text) { return text.replace(/-/g, "−"); }
  const fmt = {
    number: function (n, opts) { return trueMinus(new Intl.NumberFormat(intlLocale(), opts).format(n)); },
    // The scale is written out ("38,4 nghìn", "38.4 thousand"), never an abbreviation like "N" or "K".
    compact: function (n) {
      return trueMinus(new Intl.NumberFormat(intlLocale(), { notation: "compact", compactDisplay: "long", maximumFractionDigits: Math.abs(n) < 1000 ? 0 : 1 }).format(n));
    },
    percent: function (p, opts) {
      opts = opts || {};
      const d = opts.digits == null ? 1 : opts.digits;
      return trueMinus(new Intl.NumberFormat(intlLocale(), {
        style: "percent", minimumFractionDigits: opts.fixed ? d : 0, maximumFractionDigits: d,
        signDisplay: opts.signed ? "exceptZero" : "auto"
      }).format(p / 100));
    },
    signed: function (n, opts) {
      return trueMinus(new Intl.NumberFormat(intlLocale(), Object.assign({ signDisplay: "exceptZero" }, opts)).format(n));
    },
    unit: function (n, unit, display) {
      return trueMinus(new Intl.NumberFormat(intlLocale(), { style: "unit", unit: unit, unitDisplay: display || "short", maximumFractionDigits: 1 }).format(n));
    },
    relative: function (x) {
      const diff = (toDate(x).getTime() - now().getTime()) / 1000;
      const abs = Math.abs(diff);
      const rtf = new Intl.RelativeTimeFormat(intlLocale(), { numeric: "auto" });
      if (abs < 45) return rtf.format(0, "second");
      if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
      if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
      if (abs < 86400 * 7) return rtf.format(Math.round(diff / 86400), "day");
      if (abs < 86400 * 30) return rtf.format(Math.round(diff / 604800), "week");
      if (abs < 86400 * 365) return rtf.format(Math.round(diff / 2592000), "month");
      return rtf.format(Math.round(diff / 31536000), "year");
    },
    minutesAgo: function (m) { return fmt.relative(new Date(now().getTime() - m * 60000)); },
    date: function (x, style) {
      const o = Object.assign({ timeZone: TZ }, DATE_STYLES[style || "medium"] || DATE_STYLES.medium);
      return new Intl.DateTimeFormat(intlLocale(), o).format(toDate(x));
    }
  };

  /* ================= Tokens and motion ================= */
  function token(name) { return getComputedStyle(html).getPropertyValue(name).trim(); }
  function ms(name) {
    const v = token(name);
    if (!v) return 0;
    return v.indexOf("ms") > -1 ? parseFloat(v) : parseFloat(v) * 1000;
  }
  const mqReduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  const motion = {
    system: function () { return !!(mqReduce && mqReduce.matches); },
    reduced: function () { return motion.system() || state.motionPref === "reduce"; },
    set: function (reduce) {
      state.motionPref = reduce ? "reduce" : "auto";
      store.set("motion", state.motionPref);
      applyMotion();
      emit("motion", motion.reduced());
    },
    animate: function (el, frames, opts) {
      if (!el || !el.animate || motion.reduced()) return null;
      return el.animate(frames, Object.assign({ duration: ms("--dur-2"), easing: token("--ease-out") }, opts));
    }
  };
  function applyMotion() {
    if (state.motionPref === "reduce") html.setAttribute("data-motion", "reduce");
    else html.removeAttribute("data-motion");
  }

  /* ================= Theme ================= */
  const theme = {
    get: function () { return state.theme; },
    set: function (next, origin) {
      if (next !== "light" && next !== "dark") return;
      if (next === state.theme) return;
      const apply = function () {
        state.theme = next;
        html.setAttribute("data-theme", next);
        store.set("theme", next);
        refreshThemeButtons();
        emit("theme", next);
      };
      if (!doc.startViewTransition || motion.reduced() || !origin || !origin.getBoundingClientRect) { apply(); return; }
      const r = origin.getBoundingClientRect();
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      html.classList.add("vt-theme");
      let vt;
      try { vt = doc.startViewTransition(apply); } catch (e) { html.classList.remove("vt-theme"); apply(); return; }
      vt.ready.then(function () {
        html.animate(
          { clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + radius + "px at " + x + "px " + y + "px)"] },
          { duration: ms("--dur-4"), easing: token("--ease-in-out"), pseudoElement: "::view-transition-new(root)" }
        );
      }).catch(function () { /* transition skipped */ });
      vt.finished.catch(function () { /* transition skipped */ }).then(function () { html.classList.remove("vt-theme"); });
    },
    toggle: function (origin) { theme.set(state.theme === "dark" ? "light" : "dark", origin); }
  };

  /* ================= Icons ================= */
  function gearPath() {
    const teeth = 8, rOut = 9.4, rIn = 7.2, cx = 12, cy = 12;
    const w = (Math.PI * 2) / teeth;
    const pts = [];
    for (let i = 0; i < teeth; i++) {
      const a = i * w - Math.PI / 2;
      [[a - w * 0.3, rIn], [a - w * 0.17, rOut], [a + w * 0.17, rOut], [a + w * 0.3, rIn]].forEach(function (p) {
        pts.push((cx + Math.cos(p[0]) * p[1]).toFixed(2) + " " + (cy + Math.sin(p[0]) * p[1]).toFixed(2));
      });
    }
    return "M" + pts.join("L") + "Z";
  }
  const DOT = function (x, y, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + (r || 1.1) + '" fill="currentColor" stroke="none"/>'; };
  const ICONS = {
    "home": '<path d="M3.5 10.5 12 3.5l8.5 7"/><path d="M5.5 9v10.5a1 1 0 0 0 1 1H10v-6h4v6h3.5a1 1 0 0 0 1-1V9"/>',
    "layout-dashboard": '<rect x="3.5" y="3.5" width="7" height="9" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="5" rx="1.5"/><rect x="13.5" y="11.5" width="7" height="9" rx="1.5"/><rect x="3.5" y="15.5" width="7" height="5" rx="1.5"/>',
    "chart": '<path d="M4 20h16"/><path d="M7 16v-5"/><path d="M12 16V6"/><path d="M17 16v-8"/>',
    "trending-up": '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    "trending-down": '<path d="m3 7 6 6 4-4 8 8"/><path d="M15 17h6v-6"/>',
    "star": '<path d="m12 3.5 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
    "git-fork": '<circle cx="6" cy="5" r="2"/><circle cx="18" cy="5" r="2"/><circle cx="12" cy="19" r="2"/><path d="M6 7v1a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3V7"/><path d="M12 11v6"/>',
    "git-branch": '<circle cx="6" cy="6" r="2"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M6 8v8"/><path d="M18 8v1a5 5 0 0 1-5 5H9a3 3 0 0 0-3 3"/>',
    "newspaper": '<path d="M4 5h13v13a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v9a2 2 0 0 1-2 2"/><path d="M8 9h5"/><path d="M8 13h5"/><path d="M8 16h3"/>',
    "rss": '<path d="M5 11a8 8 0 0 1 8 8"/><path d="M5 5a14 14 0 0 1 14 14"/>' + DOT(6, 18, 1.3),
    "calendar": '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17"/><path d="M8 3v4"/><path d="M16 3v4"/>',
    "search": '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
    "bookmark": '<path d="M6.5 4.5h11a.5.5 0 0 1 .5.5v15.5l-6-4-6 4V5a.5.5 0 0 1 .5-.5z"/>',
    "folder": '<path d="M3.5 7a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
    "user": '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',
    "users": '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M15.5 4.6a3.5 3.5 0 0 1 0 6.8"/><path d="M18 14.2a6.5 6.5 0 0 1 3.5 5.8"/>',
    "shield": '<path d="M12 3 19.5 6v5.5c0 4.5-3.2 8.2-7.5 9.5-4.3-1.3-7.5-5-7.5-9.5V6z"/>',
    "key": '<circle cx="8" cy="15" r="4"/><path d="m11 12 8.5-8.5"/><path d="m16.5 6.5 2.5 2.5"/><path d="m14.2 8.8 2 2"/>',
    "sparkles": '<path d="m11 3.5 1.8 4.7 4.7 1.8-4.7 1.8L11 16.5l-1.8-4.7L4.5 10l4.7-1.8z"/><path d="m18.5 14.5.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
    "bell": '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/>',
    "settings": '<path d="' + gearPath() + '"/><circle cx="12" cy="12" r="3"/>',
    "sliders": '<path d="M4 6h9"/><path d="M17 6h3"/><path d="M4 12h3"/><path d="M11 12h9"/><path d="M4 18h11"/><path d="M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
    "log-in": '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="m10 16 4-4-4-4"/><path d="M14 12H4"/>',
    "log-out": '<path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4"/><path d="m16 16 4-4-4-4"/><path d="M20 12H9"/>',
    "github": '<path fill="currentColor" stroke="none" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/>',
    "google": '<path d="M18.1 6.9A8 8 0 1 0 20 12h-7.5"/>',
    "mail": '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/>',
    "lock": '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    "eye": '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    "eye-off": '<path d="m3 3 18 18"/><path d="M10.6 5.6c.5-.1.9-.1 1.4-.1 6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-2.7 3.4"/><path d="M6.6 6.6C3.9 8.3 2.5 12 2.5 12s3.5 6.5 9.5 6.5a9.5 9.5 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    "check": '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    "x": '<path d="M6 6l12 12"/><path d="M18 6 6 18"/>',
    "plus": '<path d="M12 5v14"/><path d="M5 12h14"/>',
    "minus": '<path d="M5 12h14"/>',
    "more": DOT(6, 12, 1.5) + DOT(12, 12, 1.5) + DOT(18, 12, 1.5),
    "more-vertical": DOT(12, 6, 1.5) + DOT(12, 12, 1.5) + DOT(12, 18, 1.5),
    "chevron-down": '<path d="m6 9 6 6 6-6"/>',
    "chevron-up": '<path d="m6 15 6-6 6 6"/>',
    "chevron-left": '<path d="m15 6-6 6 6 6"/>',
    "chevron-right": '<path d="m9 6 6 6-6 6"/>',
    "chevrons-left": '<path d="m11 7-5 5 5 5"/><path d="m18 7-5 5 5 5"/>',
    "chevrons-right": '<path d="m6 7 5 5-5 5"/><path d="m13 7 5 5-5 5"/>',
    "chevrons-up-down": '<path d="m8 9 4-4 4 4"/><path d="m8 15 4 4 4-4"/>',
    "arrow-up": '<path d="M12 19V5"/><path d="m6 11 6-6 6 6"/>',
    "arrow-down": '<path d="M12 5v14"/><path d="m6 13 6 6 6-6"/>',
    "arrow-left": '<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>',
    "arrow-right": '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    "arrow-up-right": '<path d="M7 17 17 7"/><path d="M8 7h9v9"/>',
    "corner-down-left": '<path d="M20 5v7a3 3 0 0 1-3 3H5"/><path d="m9 11-4 4 4 4"/>',
    "external-link": '<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>',
    "filter": '<path d="M4 5h16l-6 7.5V19l-4 1.5v-8z"/>',
    "sort": '<path d="M7 4v16"/><path d="M3.5 16.5 7 20l3.5-3.5"/><path d="M17 20V4"/><path d="M13.5 7.5 17 4l3.5 3.5"/>',
    "grid": '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
    "list": '<path d="M9 6h11"/><path d="M9 12h11"/><path d="M9 18h11"/>' + DOT(4.5, 6, 1.2) + DOT(4.5, 12, 1.2) + DOT(4.5, 18, 1.2),
    "drag": DOT(9, 6, 1.4) + DOT(15, 6, 1.4) + DOT(9, 12, 1.4) + DOT(15, 12, 1.4) + DOT(9, 18, 1.4) + DOT(15, 18, 1.4),
    "resize": '<path d="M14 4h6v6"/><path d="M20 4l-7 7"/><path d="M10 20H4v-6"/><path d="M4 20l7-7"/>',
    "undo": '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    "trash": '<path d="M4 7h16"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="m6 7 1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12"/><path d="M9 7V4.5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1V7"/>',
    "edit": '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    "copy": '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    "refresh": '<path d="M20 11a8 8 0 0 0-14.8-3.5L4 9"/><path d="M4 4v5h5"/><path d="M4 13a8 8 0 0 0 14.8 3.5L20 15"/><path d="M20 20v-5h-5"/>',
    "activity": '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    "database": '<ellipse cx="12" cy="5.5" rx="7.5" ry="2.5"/><path d="M4.5 5.5v13c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5v-13"/><path d="M4.5 12c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5"/>',
    "server": '<rect x="3.5" y="4" width="17" height="7" rx="2"/><rect x="3.5" y="13" width="17" height="7" rx="2"/>' + DOT(7.5, 7.5, 1.1) + DOT(7.5, 16.5, 1.1),
    "alert-triangle": '<path d="M10.3 4.2 2.8 17.5a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z"/><path d="M12 9.5v4"/>' + DOT(12, 17, 1.1),
    "alert-circle": '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5"/>' + DOT(12, 16, 1.1),
    "info": '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/>' + DOT(12, 7.8, 1.1),
    "help-circle": '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.4"/>' + DOT(12, 17, 1.1),
    "check-circle": '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.7 2.7L16 9.5"/>',
    "x-circle": '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6"/><path d="m15 9-6 6"/>',
    "clock": '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    "history": '<path d="M3.5 12a8.5 8.5 0 1 0 2.5-6"/><path d="M3.5 4v4.5H8"/><path d="M12 8v4.5l3 1.8"/>',
    "globe": '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>',
    "language": '<path d="M4 5h8"/><path d="M8 3v2"/><path d="M10.5 5c-1 4-3.5 7-6.5 8.5"/><path d="M6 9c1 2 3 3.5 5 4.5"/><path d="m12.5 20 4-9 4 9"/><path d="M13.8 17.2h5.4"/>',
    "sun": '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2"/><path d="M12 19.5v2"/><path d="m4.6 4.6 1.4 1.4"/><path d="m18 18 1.4 1.4"/><path d="M2.5 12h2"/><path d="M19.5 12h2"/><path d="m4.6 19.4 1.4-1.4"/><path d="m18 6 1.4-1.4"/>',
    "moon": '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    "command": '<path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3"/>',
    "keyboard": '<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6.5 10h.01"/><path d="M10 10h.01"/><path d="M14 10h.01"/><path d="M17.5 10h.01"/><path d="M6.5 14h.01"/><path d="M17.5 14h.01"/><path d="M9.5 14h5"/>',
    "zap": '<path d="M13 2.5 4.5 13.5H12l-1 8 8.5-11H12z"/>',
    "inbox": '<path d="M3.5 13h5l1.5 3h4l1.5-3h5"/><path d="M5.5 5.5h13l2 7.5v5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-5z"/>',
    "flag": '<path d="M5 21V4"/><path d="M5 4.5h11l-2 4 2 4H5"/>',
    "ban": '<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>',
    "upload": '<path d="M12 15V4"/><path d="m7 8.5 5-5 5 5"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
    "download": '<path d="M12 4v11"/><path d="m7 10.5 5 5 5-5"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
    "link": '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
    "menu": '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>',
    "panel-left": '<rect x="3.5" y="4" width="17" height="16" rx="2"/><path d="M9.5 4v16"/>',
    "tag": '<path d="M3.5 4.5v6.3a1.5 1.5 0 0 0 .4 1l8.8 8.8a1.5 1.5 0 0 0 2.1 0l5.6-5.6a1.5 1.5 0 0 0 0-2.1L11.6 4.1a1.5 1.5 0 0 0-1-.4H4.3a.8.8 0 0 0-.8.8z"/>' + DOT(7.8, 8, 1.2),
    "hash": '<path d="M5 9h15"/><path d="M4 15h15"/><path d="M10 3.5 8 20.5"/><path d="m16 3.5-2 17"/>',
    "code": '<path d="M8.5 7 3.5 12l5 5"/><path d="m15.5 7 5 5-5 5"/>',
    "terminal": '<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="m7 9.5 3 2.5-3 2.5"/><path d="M12.5 15H17"/>',
    "cpu": '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5" rx=".5"/><path d="M9.5 2.5V6"/><path d="M14.5 2.5V6"/><path d="M9.5 18v3.5"/><path d="M14.5 18v3.5"/><path d="M2.5 9.5H6"/><path d="M2.5 14.5H6"/><path d="M18 9.5h3.5"/><path d="M18 14.5h3.5"/>',
    "package": '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5"/><path d="M12 12v9"/>',
    "book-open": '<path d="M3 5.5c3-1 6-1 9 1v13c-3-2-6-2-9-1z"/><path d="M21 5.5c-3-1-6-1-9 1v13c3-2 6-2 9-1z"/>',
    "play": '<path d="M7 4.5v15l12-7.5z"/>',
    "pause": '<path d="M8 5v14"/><path d="M16 5v14"/>',
    "monitor": '<rect x="3" y="4" width="18" height="12.5" rx="2"/><path d="M8.5 20.5h7"/><path d="M12 16.5v4"/>',
    "smartphone": '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    "at-sign": '<circle cx="12" cy="12" r="3.5"/><path d="M15.5 8.5v4.8a2.2 2.2 0 0 0 4.5 0V12a8 8 0 1 0-3.2 6.4"/>',
    "bot": '<rect x="4.5" y="8" width="15" height="11" rx="3"/><path d="M12 8V4.5"/>' + DOT(12, 4, 1.2) + '<path d="M9.5 12.5v1.5"/><path d="M14.5 12.5v1.5"/><path d="M2.5 12.5V15"/><path d="M21.5 12.5V15"/>',
    "share": '<path d="M12 3.5v12"/><path d="M7.5 8 12 3.5 16.5 8"/><path d="M5 12v6.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V12"/>',
    "pin": '<path d="M9 4h6l-1 5 3 3v2H7v-2l3-3z"/><path d="M12 14v6.5"/>',
    "radio": '<circle cx="12" cy="12" r="2"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4"/><path d="M16.2 16.2a6 6 0 0 0 0-8.4"/><path d="M5 5a10 10 0 0 0 0 14"/><path d="M19 19a10 10 0 0 0 0-14"/>',
    "dot": DOT(12, 12, 4)
  };
  const ICON_NAMES = Object.keys(ICONS);
  function icon(name, size, opts) {
    const svg = doc.createElementNS(SVG_NS, "svg");
    const n = ICONS[name] ? name : "help-circle";
    const px = size || 18;
    svg.setAttribute("viewBox", n === "github" ? "0 0 16 16" : "0 0 24 24");
    svg.setAttribute("width", px);
    svg.setAttribute("height", px);
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.75");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("class", "icon icon-" + n);
    svg.setAttribute("focusable", "false");
    svg.innerHTML = ICONS[n];
    if (opts && opts.title) {
      svg.setAttribute("role", "img");
      svg.setAttribute("aria-label", opts.title);
    } else {
      svg.setAttribute("aria-hidden", "true");
    }
    return svg;
  }
  function brandMark(size) {
    const px = size || 28;
    return s("svg", { viewBox: "0 0 28 28", width: px, height: px, class: "brand__mark", "aria-hidden": "true", focusable: "false" },
      s("rect", { width: 28, height: 28, rx: 8, fill: "currentColor" }),
      s("path", { d: "M7 18.5 11.6 13.6l3.6 3.3L21 10", fill: "none", style: "stroke: var(--on-brand)", "stroke-width": 2.2, "stroke-linecap": "round", "stroke-linejoin": "round" }),
      s("circle", { cx: 21, cy: 10, r: 2, style: "fill: var(--on-brand)" })
    );
  }

  /* ================= Layers and positioning ================= */
  const supportsPopover = typeof HTMLElement !== "undefined" && Object.prototype.hasOwnProperty.call(HTMLElement.prototype, "popover");
  // Modal dialogs (ui.dialog and the palette) in opening order. A modal makes
  // everything outside its subtree inert and hides it from assistive tech, so
  // layers that must stay usable while one is open (toasts, menus, popovers,
  // tooltips) live inside the topmost open modal and rise above it in the top layer.
  const modalStack = [];
  function topModal() {
    for (let i = modalStack.length - 1; i >= 0; i--) {
      const d = modalStack[i];
      if (d.isConnected && d.open) return d;
    }
    return null;
  }
  function layerHost() { return topModal() || doc.body; }
  function showLayer(el) {
    el.classList.add("layer");
    if (supportsPopover && el.matches(":popover-open")) { try { el.hidePopover(); } catch (e) { /* not open */ } }
    layerHost().appendChild(el);
    if (supportsPopover) {
      el.setAttribute("popover", "manual");
      try { el.showPopover(); } catch (e) { /* already open */ }
    }
  }
  function pushModal(d) { modalStack.push(d); hostToasts(); }
  // Call before the dialog closes: hosted layers leave it first.
  function popModal(d) {
    const i = modalStack.indexOf(d);
    if (i >= 0) modalStack.splice(i, 1);
    if (openMenu && d.contains(openMenu.el)) openMenu.close(false);
    if (openPopover && d.contains(openPopover.el)) openPopover.close(false);
    if (tipEl && d.contains(tipEl)) hideTip();
    hostToasts();
  }
  function hideLayer(el) {
    if (supportsPopover) { try { el.hidePopover(); } catch (e) { /* not open */ } }
    el.remove();
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function place(el, anchor, placement, offset) {
    const a = anchor.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight, m = 8;
    const parts = (placement || "bottom-start").split("-");
    const side = parts[0], align = parts[1] || "center";
    const off = offset == null ? 6 : offset;
    let top, left;
    if (side === "bottom" || side === "top") {
      top = side === "bottom" ? a.bottom + off : a.top - r.height - off;
      if (side === "bottom" && top + r.height > vh - m && a.top - r.height - off > m) top = a.top - r.height - off;
      if (side === "top" && top < m && a.bottom + off + r.height < vh - m) top = a.bottom + off;
      left = align === "start" ? a.left : align === "end" ? a.right - r.width : a.left + a.width / 2 - r.width / 2;
    } else {
      left = side === "right" ? a.right + off : a.left - r.width - off;
      if (side === "right" && left + r.width > vw - m) left = a.left - r.width - off;
      if (side === "left" && left < m) left = a.right + off;
      top = align === "start" ? a.top : align === "end" ? a.bottom - r.height : a.top + a.height / 2 - r.height / 2;
    }
    el.style.left = clamp(left, m, Math.max(m, vw - r.width - m)) + "px";
    el.style.top = clamp(top, m, Math.max(m, vh - r.height - m)) + "px";
  }
  function animateIn(el, dy) {
    motion.animate(el, [
      { opacity: 0, transform: "translateY(" + (dy == null ? -4 : dy) + "px) scale(0.98)" },
      { opacity: 1, transform: "none" }
    ], { duration: ms("--dur-2") });
  }
  function focusables(root) {
    return Array.prototype.slice.call(root.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    ));
  }
  function isEditable(el) {
    if (!el) return false;
    const tag = el.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
  }

  // ----- Focus keeping across rebuilds -----
  // A focus memo finds "the same control" after a rebuild, a locale change or an
  // overlay closing, in this order: the element itself; its data-focus-key (and
  // the keyed ancestors', with the position inside them; the nth match when a key
  // repeats); its id; its place in the tree when the tag, class, href and role
  // still match; or an element with the same href or data-key that moved.
  const FOCUS_ANY = 'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable="true"]';
  const FOCUS_CURRENT = '[aria-current="page"], [aria-selected="true"], [aria-checked="true"], [tabindex="0"]';
  function cssEsc(v) { return window.CSS && CSS.escape ? CSS.escape(v) : String(v).replace(/["\\]/g, "\\$&"); }
  function shown(el) { return !!(el && el.isConnected && el.getClientRects().length); }
  function focusableNow(el) {
    if (!shown(el) || !el.matches || el.closest("[inert]")) return false;
    if (el.matches(":disabled") || el.getAttribute("aria-disabled") === "true") return false;
    if (!el.matches(FOCUS_ANY) && !(el.tagName === "H1" || el === mainEl)) return false;
    const m = topModal();
    return !m || m.contains(el);
  }
  function sigOf(el) {
    const cls = String(el.getAttribute("class") || "").split(/\s+/).filter(function (c) { return c && !/^(is|has)-/.test(c); }).sort().join(".");
    return [el.tagName, cls, el.getAttribute("href") || "", el.getAttribute("role") || "", el.getAttribute("name") || "", el.getAttribute("type") || "", el.getAttribute("data-key") || ""].join("|");
  }
  function pathOf(el) {
    const steps = [];
    let n = el;
    while (n && n.parentElement && n !== doc.body) {
      if (n !== el && n.id) return { root: n.id, steps: steps };
      steps.unshift(Array.prototype.indexOf.call(n.parentElement.children, n));
      n = n.parentElement;
    }
    return { root: null, steps: steps };
  }
  function focusMemo(el) {
    if (!el || el === doc.body || el === html || !el.isConnected || !el.closest) return null;
    const chain = [];
    let k = el.closest("[data-focus-key]");
    while (k && chain.length < 3) {
      const key = k.getAttribute("data-focus-key");
      const same = Array.prototype.filter.call(doc.querySelectorAll('[data-focus-key="' + cssEsc(key) + '"]'), shown);
      chain.push({ key: key, sub: k === el ? -1 : Array.prototype.indexOf.call(k.querySelectorAll(FOCUS_ANY), el), nth: Math.max(0, same.indexOf(k)) });
      k = k.parentElement ? k.parentElement.closest("[data-focus-key]") : null;
    }
    return { el: el, chain: chain, id: el.id || null, path: pathOf(el), sig: sigOf(el), href: el.getAttribute("href"), dataKey: el.getAttribute("data-key") };
  }
  function findFocusTarget(m) {
    if (!m) return null;
    if (focusableNow(m.el)) return m.el;
    for (let i = 0; i < m.chain.length; i++) {
      const c = m.chain[i];
      const same = Array.prototype.filter.call(doc.querySelectorAll('[data-focus-key="' + cssEsc(c.key) + '"]'), shown);
      const keyed = same[c.nth] || same[0];
      if (!keyed) continue;
      if (c.sub < 0) { if (focusableNow(keyed)) return keyed; continue; }
      const subs = Array.prototype.slice.call(keyed.querySelectorAll(FOCUS_ANY));
      const pick = [subs[c.sub], keyed.querySelector(FOCUS_CURRENT)].concat(subs).find(focusableNow);
      if (pick) return pick;
    }
    if (m.id) { const byId = doc.getElementById(m.id); if (focusableNow(byId)) return byId; }
    const root = m.path.root ? doc.getElementById(m.path.root) : doc.body;
    let n = root;
    for (let i = 0; n && i < m.path.steps.length; i++) n = n.children[m.path.steps[i]];
    if (n && sigOf(n) === m.sig && focusableNow(n)) return n;
    const attr = m.href != null ? "href" : m.dataKey != null ? "data-key" : null;
    if (attr) {
      const val = attr === "href" ? m.href : m.dataKey;
      const moved = Array.prototype.find.call(doc.querySelectorAll(m.el.tagName + "[" + attr + '="' + cssEsc(val) + '"]'), function (x) { return sigOf(x) === m.sig && focusableNow(x); });
      if (moved) return moved;
    }
    return null;
  }
  function tryFocus(el) {
    if (!el || !el.focus) return false;
    if ((el.tagName === "H1" || el === mainEl) && !el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
    try { el.focus({ preventScroll: true }); } catch (e) { return false; }
    return doc.activeElement === el;
  }
  function focusLost() { const a = doc.activeElement; return !a || a === doc.body || a === html || !a.isConnected; }
  // Where focus goes when the equivalent control is gone: into the open modal,
  // else the screen's h1 (or the main region), never <body>.
  function focusFallback() {
    const m = topModal();
    if (m) {
      const inside = focusables(m).filter(function (x) { return focusableNow(x) && !(toastStack && toastStack.contains(x)); });
      if (!tryFocus(inside[0])) focusEl(m);
      return;
    }
    const h1 = screenHost && screenHost.querySelector("h1");
    focusEl(h1 && shown(h1) ? h1 : mainEl);
  }
  // The fallback waits until an overlay's promise handlers and their zero-delay
  // timers have run, so screen code that places focus itself after a close wins.
  function fallbackSoon() {
    setTimeout(function () { setTimeout(function () { if (focusLost()) focusFallback(); }, 0); }, 0);
  }
  // Returns true when focus is on the memo's target (or something the caller moved it to).
  // fallback: true = focusFallback() soon if nothing matched; "now" = right away.
  function restoreFocus(m, fallback) {
    if (m && doc.activeElement === m.el && shown(m.el)) return true;
    if (!focusLost()) return true; // moved on purpose
    if (tryFocus(findFocusTarget(m))) return true;
    if (fallback === "now") focusFallback();
    else if (fallback) fallbackSoon();
    return false;
  }
  function keepFocus(fn) {
    const memo = focusMemo(doc.activeElement);
    const out = fn();
    if (memo) restoreFocus(memo, false);
    return out;
  }
  // A whole-screen rebuild on the same address (role change, a module arriving,
  // ctx.rerender): when the equivalent control is gone, focus goes to the h1 (never
  // <body>), and with follow it moves on to the control if a later load brings it back.
  function keepFocusOrHeading(fn, follow) {
    const memo = focusMemo(doc.activeElement);
    const out = fn();
    if (memo && !restoreFocus(memo, false)) {
      focusFallback();
      if (follow) followFocus(memo);
    }
    return out;
  }
  // A locale change can rebuild a screen whose content arrives after a first
  // load (a skeleton, a lazy module, a microtask): keep the memo and restore it
  // when the equivalent control appears, while focus waits on the h1 or main.
  let focusFollow = null;
  function stopFocusFollow() {
    if (!focusFollow) return;
    if (focusFollow.mo) focusFollow.mo.disconnect();
    clearTimeout(focusFollow.timer);
    focusFollow = null;
  }
  function tryFollow() {
    const f = focusFollow;
    if (!f) return false;
    if (location.hash !== f.hash || !focusUnclaimed()) { stopFocusFollow(); return false; }
    if (!tryFocus(findFocusTarget(f.memo))) return false;
    stopFocusFollow();
    return true;
  }
  function followFocus(memo) {
    stopFocusFollow();
    focusFollow = {
      memo: memo, hash: location.hash,
      mo: window.MutationObserver ? new MutationObserver(tryFollow) : null,
      timer: setTimeout(stopFocusFollow, 4000)
    };
    if (focusFollow.mo) focusFollow.mo.observe(appRoot(), { childList: true, subtree: true });
  }

  /* ================= UI kit ================= */
  function kbdNode(keys) {
    const list = Array.isArray(keys) ? keys : String(keys).split(" ");
    return h("span", { class: "kbd-combo" }, list.map(function (k) {
      if (k === "up") return h("kbd", { class: "kbd" }, icon("arrow-up", 11));
      if (k === "down") return h("kbd", { class: "kbd" }, icon("arrow-down", 11));
      if (k === "enter") return h("kbd", { class: "kbd" }, icon("corner-down-left", 11));
      if (k === "mod") return h("kbd", { class: "kbd" }, isMac() ? "⌘" : "Ctrl");
      return h("kbd", { class: "kbd" }, k);
    }));
  }
  function isMac() { return /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || ""); }

  // ----- Menu -----
  let openMenu = null;
  function menu(anchor, items, opts) {
    opts = opts || {};
    if (openMenu && openMenu.anchor === anchor) { openMenu.close(); return null; }
    if (openMenu) openMenu.close(false);
    if (openPopover) openPopover.close(false);
    // Closing returns focus to the opener, or to its re-rendered equivalent.
    const memo = focusMemo(anchor);
    const el = h("div", { class: "menu glass", role: "menu", "aria-label": opts.label || null, tabindex: "-1" });
    const buttons = [];
    (items || []).forEach(function (it) {
      if (!it) return;
      if (it.separator) { el.appendChild(h("div", { class: "menu-sep", role: "separator" })); return; }
      if (it.heading) { el.appendChild(h("div", { class: "menu-heading", role: "presentation" }, it.heading)); return; }
      if (it.node) { el.appendChild(it.node); return; }
      const hasCheck = it.checked != null;
      const b = h(it.href ? "a" : "button", {
        class: "menu-item" + (it.tone === "danger" ? " menu-item--danger" : ""),
        role: hasCheck ? "menuitemcheckbox" : "menuitem",
        tabindex: "-1",
        href: it.href || null,
        type: it.href ? null : "button",
        "aria-checked": hasCheck ? String(!!it.checked) : null,
        "aria-disabled": it.disabled ? "true" : null
      },
        it.icon ? icon(it.icon, 16) : null,
        h("span", { class: "menu-item__label" }, it.label),
        (it.kbd || it.end || hasCheck) ? h("span", { class: "menu-item__end" },
          it.end || null,
          it.kbd ? kbdNode(it.kbd) : null,
          hasCheck ? h("span", { class: "menu-item__check" }, icon("check", 14)) : null) : null
      );
      b.addEventListener("click", function (e) {
        if (it.disabled) { e.preventDefault(); return; }
        // Focus goes back to the opener first, so a dialog the item opens returns there too.
        close(true);
        if (it.run) it.run(e);
      });
      buttons.push(b);
      el.appendChild(b);
    });
    function enabled() { return buttons.filter(function (b) { return b.getAttribute("aria-disabled") !== "true"; }); }
    function move(delta) {
      const list = enabled();
      if (!list.length) return;
      let i = list.indexOf(doc.activeElement);
      i = i < 0 ? (delta > 0 ? 0 : list.length - 1) : (i + delta + list.length) % list.length;
      list[i].focus();
    }
    el.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
      else if (e.key === "Home") { e.preventDefault(); const l = enabled(); if (l[0]) l[0].focus(); }
      else if (e.key === "End") { e.preventDefault(); const l = enabled(); if (l.length) l[l.length - 1].focus(); }
      else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(true); }
      // Back on the opener first, so Tab moves on from there.
      else if (e.key === "Tab") { close(true); }
      else if (e.key.length === 1 && /\S/.test(e.key)) {
        const ch = e.key.toLowerCase();
        const hit = enabled().find(function (b) { return (b.textContent || "").trim().toLowerCase().indexOf(ch) === 0; });
        if (hit) hit.focus();
      }
    });
    function outside(e) { if (!el.contains(e.target) && !anchor.contains(e.target)) close(false); }
    function onScroll(e) { if (!el.contains(e.target)) close(true); }
    let closed = false;
    // restore === false: focus went where the person clicked; otherwise it returns to the opener.
    function close(restore) {
      if (closed) return;
      closed = true;
      doc.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll, true);
      anchor.setAttribute("aria-expanded", "false");
      const hadFocus = el.contains(doc.activeElement);
      hideLayer(el);
      if (openMenu && openMenu.el === el) openMenu = null;
      if (restore !== false || hadFocus) restoreFocus(memo, restore !== false);
      if (opts.onClose) opts.onClose();
    }
    function onResize() { close(true); }
    showLayer(el);
    el.style.zIndex = "var(--z-popover)";
    place(el, anchor, opts.placement || "bottom-start");
    animateIn(el);
    anchor.setAttribute("aria-haspopup", "menu");
    anchor.setAttribute("aria-expanded", "true");
    setTimeout(function () {
      doc.addEventListener("pointerdown", outside, true);
      window.addEventListener("resize", onResize);
      window.addEventListener("scroll", onScroll, true);
    }, 0);
    const first = enabled()[0];
    if (first) first.focus(); else el.focus();
    openMenu = { anchor: anchor, el: el, close: close };
    return openMenu;
  }

  // ----- Popover -----
  let openPopover = null;
  function popover(anchor, node, opts) {
    opts = opts || {};
    if (openPopover && openPopover.anchor === anchor) { openPopover.close(); return null; }
    if (openPopover) openPopover.close(false);
    if (openMenu) openMenu.close(false);
    const memo = focusMemo(anchor);
    const el = h("div", { class: "popover glass " + (opts.className || ""), role: "dialog", "aria-label": opts.label || null, tabindex: "-1" }, node);
    function outside(e) { if (!el.contains(e.target) && !anchor.contains(e.target)) close(false); }
    function onKey(e) { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(true); } }
    function onResize() { if (anchor.isConnected) place(el, anchor, opts.placement || "bottom-end"); }
    let closed = false;
    function close(restore) {
      if (closed) return;
      closed = true;
      doc.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("resize", onResize);
      anchor.setAttribute("aria-expanded", "false");
      const hadFocus = el.contains(doc.activeElement);
      hideLayer(el);
      if (openPopover && openPopover.el === el) openPopover = null;
      if (restore !== false || hadFocus) restoreFocus(memo, restore !== false);
      if (opts.onClose) opts.onClose();
    }
    el.addEventListener("keydown", onKey);
    showLayer(el);
    el.style.zIndex = "var(--z-popover)";
    place(el, anchor, opts.placement || "bottom-end");
    animateIn(el);
    anchor.setAttribute("aria-expanded", "true");
    setTimeout(function () {
      doc.addEventListener("pointerdown", outside, true);
      window.addEventListener("resize", onResize);
    }, 0);
    const f = focusables(el)[0];
    (f || el).focus({ preventScroll: true });
    openPopover = { anchor: anchor, el: el, close: close, update: onResize };
    return openPopover;
  }

  // ----- Tooltip (delegated to [data-tooltip]) -----
  let tipEl = null, tipTarget = null, tipTimer = 0;
  function tooltip(el, text, placement) {
    el.setAttribute("data-tooltip", text);
    if (placement) el.setAttribute("data-tooltip-placement", placement);
    return el;
  }
  function tipAllowed(target) {
    const sel = target.getAttribute("data-tooltip-if-hidden");
    if (!sel) return true;
    const child = target.querySelector(sel);
    if (!child) return true;
    // Hidden labels are either display:none or visually hidden (rail labels stay readable by assistive tech).
    const r = child.getBoundingClientRect();
    return r.width <= 1 || r.height <= 1;
  }
  function showTip(target) {
    const text = target.getAttribute("data-tooltip");
    if (!text || !tipAllowed(target)) return;
    if (!tipEl) tipEl = h("div", { class: "tooltip", role: "tooltip", id: "av-tooltip" });
    tipEl.textContent = text;
    // Re-shown each time: it rises to the top and moves into an open modal.
    showLayer(tipEl);
    tipEl.style.zIndex = "var(--z-tooltip)";
    place(tipEl, target, target.getAttribute("data-tooltip-placement") || "top", 8);
    tipTarget = target;
    if (target.getAttribute("aria-label") !== text) target.setAttribute("aria-describedby", "av-tooltip");
    motion.animate(tipEl, [{ opacity: 0 }, { opacity: 1 }], { duration: ms("--dur-1") });
  }
  function hideTip() {
    clearTimeout(tipTimer);
    if (tipTarget) tipTarget.removeAttribute("aria-describedby");
    tipTarget = null;
    if (tipEl && tipEl.isConnected) hideLayer(tipEl);
  }
  function bindTooltips() {
    doc.addEventListener("pointerover", function (e) {
      if (e.pointerType !== "mouse") return;
      const target = e.target.closest && e.target.closest("[data-tooltip]");
      if (!target || target === tipTarget) return;
      hideTip();
      tipTimer = setTimeout(function () { showTip(target); }, 380);
    });
    doc.addEventListener("pointerout", function (e) {
      const target = e.target.closest && e.target.closest("[data-tooltip]");
      if (target && !target.contains(e.relatedTarget)) hideTip();
    });
    doc.addEventListener("focusin", function (e) {
      const target = e.target.closest && e.target.closest("[data-tooltip]");
      if (target && e.target.matches && e.target.matches(":focus-visible")) { hideTip(); showTip(target); }
    });
    doc.addEventListener("focusout", hideTip);
    doc.addEventListener("pointerdown", hideTip, true);
    window.addEventListener("scroll", hideTip, true);
    doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && tipTarget) hideTip(); });
  }

  // ----- Toasts -----
  // One persistent stack, in the DOM from boot: a polite live list for most
  // toasts and an assertive one for errors, so each is announced once. While a
  // modal dialog or sheet is open the stack is the topmost modal's last child
  // (moved in when it opens, back out when it closes), shown in the top layer
  // above it: inside the modal's subtree it stays clickable, focusable,
  // selectable and in the accessibility tree.
  let toastStack = null, toastPolite = null, toastAssertive = null;
  function ensureToastStack() {
    if (!toastStack || !toastStack.isConnected) {
      toastPolite = h("div", { class: "toast-list", "aria-live": "polite", "aria-relevant": "additions" });
      toastAssertive = h("div", { class: "toast-list", "aria-live": "assertive", "aria-relevant": "additions" });
      toastStack = h("div", { class: "toast-stack", role: "region", "aria-label": t("a11y.toasts") }, toastPolite, toastAssertive);
      if (supportsPopover) toastStack.setAttribute("popover", "manual");
      hostToasts();
      return booted;
    }
    return hostToasts();
  }
  // Puts the stack in the topmost open modal (or the body) and above it. Returns true when it moved.
  function hostToasts() {
    if (!toastStack) return false;
    const host = layerHost();
    if (toastStack.parentNode === host) return false;
    const hadFocus = toastStack.contains(doc.activeElement);
    const memo = hadFocus ? focusMemo(doc.activeElement) : null;
    if (supportsPopover && toastStack.matches(":popover-open")) { try { toastStack.hidePopover(); } catch (e) { /* not open */ } }
    host.appendChild(toastStack);
    if (supportsPopover) { try { toastStack.showPopover(); } catch (e) { /* ignore */ } }
    if (memo) restoreFocus(memo, false);
    placeToastStack();
    return true;
  }
  // With a dialog open, toasts move to the place that covers none of its
  // controls (then the least of the dialog): bottom, top, start, or top and
  // narrowed so the dialog's close button stays free.
  const TOAST_PLACES = ["", "toast-stack--top", "toast-stack--start", "toast-stack--top toast-stack--start", "toast-stack--top toast-stack--narrow"];
  function rectOverlap(a, b) {
    return Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  }
  function placeToastStack() {
    if (!toastStack) return;
    const cls = toastStack.classList;
    TOAST_PLACES.forEach(function (p) { if (p) cls.remove.apply(cls, p.split(" ")); });
    const modal = topModal();
    if (!modal || !toastStack.querySelector(".toast")) return;
    const d = modal.getBoundingClientRect();
    const controls = Array.prototype.filter.call(modal.querySelectorAll(FOCUS_ANY), function (el) { return shown(el) && !toastStack.contains(el); })
      .map(function (el) { return el.getBoundingClientRect(); });
    let best = null;
    for (let i = 0; i < TOAST_PLACES.length; i++) {
      const p = TOAST_PLACES[i];
      if (p) cls.add.apply(cls, p.split(" "));
      const s = toastStack.getBoundingClientRect();
      const hits = controls.reduce(function (n, r) { return n + rectOverlap(s, r); }, 0);
      const area = rectOverlap(s, d);
      if (p) cls.remove.apply(cls, p.split(" "));
      if (!best || hits < best.hits || (hits === best.hits && area < best.area)) best = { p: p, hits: hits, area: area };
      if (!hits && !area) break;
    }
    if (best.p) cls.add.apply(cls, best.p.split(" "));
  }
  function toast(message, opts) {
    opts = opts || {};
    const tone = opts.tone || "neutral";
    const raised = ensureToastStack();
    const list = tone === "neg" ? toastAssertive : toastPolite;
    const iconName = { pos: "check-circle", neg: "alert-circle", warn: "alert-triangle", info: "info", neutral: "info" }[tone] || "info";
    let timer = 0, remaining = opts.duration != null ? opts.duration : (opts.action ? 6500 : 4200), startedAt = 0;
    // Where focus was before it entered the toast: it goes back there when the toast leaves.
    let returnMemo = null, gone = false;
    const el = h("div", { class: "toast toast--" + tone },
      h("span", { class: "toast__icon" }, icon(iconName, 18)),
      h("div", { class: "toast__msg" }, message),
      opts.action ? button({
        label: opts.action.label, variant: "ghost", size: "sm", className: "toast__action",
        onClick: function () { dismiss(); opts.action.run(); }
      }) : null,
      iconButton({ icon: "x", label: t("a11y.dismiss"), size: "sm", variant: "ghost", onClick: function () { dismiss(); } })
    );
    function start() { startedAt = Date.now(); if (remaining > 0) timer = setTimeout(dismiss, remaining); }
    function pause() { clearTimeout(timer); remaining -= Date.now() - startedAt; }
    function dismiss() {
      clearTimeout(timer);
      if (gone || !el.isConnected) return;
      gone = true;
      if (el.contains(doc.activeElement)) {
        const back = returnMemo;
        el.style.pointerEvents = "none";
        doc.activeElement.blur();
        restoreFocus(back, true);
      }
      const a = motion.animate(el, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(6px) scale(0.98)" }], { duration: ms("--dur-2"), easing: token("--ease-in") });
      if (a) setTimeout(function () { el.remove(); }, ms("--dur-2")); else el.remove();
    }
    el.addEventListener("pointerenter", pause);
    el.addEventListener("pointerleave", start);
    el.addEventListener("focusin", function (e) {
      if (!el.contains(e.relatedTarget)) returnMemo = focusMemo(e.relatedTarget);
      pause();
    });
    el.addEventListener("focusout", start);
    function insert() {
      list.prepend(el);
      const all = toastStack.querySelectorAll(".toast");
      for (let i = all.length - 1, extra = all.length - 4; extra > 0 && i >= 0; i--) { if (all[i] !== el) { all[i].remove(); extra--; } }
      placeToastStack();
      motion.animate(el, [{ opacity: 0, transform: "translateY(10px) scale(0.98)" }, { opacity: 1, transform: "none" }], { duration: ms("--dur-3") });
      start();
      // Internal: ui.copy finishes its message once the toast is in the page (same task, before it is announced).
      if (opts.onShow) opts.onShow(el);
    }
    // After the stack was raised, let assistive tech see the region before content arrives.
    if (raised) setTimeout(insert, 60); else insert();
    return { dismiss: dismiss, el: el };
  }

  // ----- Dialogs -----
  let dialogSeq = 0;
  const openDialogs = new Set();
  function dialog(opts) {
    opts = opts || {};
    const id = "av-dlg-" + (++dialogSeq);
    const dismissible = opts.dismissible !== false;
    // Closing returns focus to the opener or its re-rendered equivalent, else the h1.
    const memo = focusMemo(doc.activeElement);
    const openedOn = current;
    let resolveFn;
    const promise = new Promise(function (res) { resolveFn = res; });
    const isPhone = window.matchMedia && window.matchMedia("(max-width: 767px)").matches;
    const cls = "dialog" + (opts.size ? " dialog--" + opts.size : "") + (opts.sheet ? " sheet" : "") + (opts.className ? " " + opts.className : "");
    const body = h("div", { class: "dialog__body" }, typeof opts.body === "string" ? h("p", null, opts.body) : opts.body);
    const footer = (opts.actions && opts.actions.length) ? h("div", { class: "dialog__footer" }) : null;
    const d = h("dialog", { class: cls, "aria-labelledby": id + "-t" },
      h("div", { class: "dialog__header" },
        h("h2", { class: "dialog__title", id: id + "-t" }, opts.title || ""),
        dismissible ? iconButton({ icon: "x", label: t("a11y.close"), variant: "ghost", size: "sm", className: "dialog__close", onClick: function () { close(null); } }) : null
      ),
      body,
      footer
    );
    let autofocusEl = null;
    (opts.actions || []).forEach(function (a, i) {
      const b = button({
        label: a.label, variant: a.variant || (i === opts.actions.length - 1 ? "primary" : "secondary"), icon: a.icon,
        onClick: function () {
          if (a.run) { const r = a.run(d); if (r === false) return; }
          close(a.value !== undefined ? a.value : i);
        }
      });
      if (a.autofocus) autofocusEl = b;
      footer.appendChild(b);
    });
    let closing = false;
    function close(value) {
      if (closing) return;
      closing = true;
      openDialogs.delete(close);
      const frames = opts.sheet
        ? [{ opacity: 1, transform: "none" }, { opacity: 0, transform: isPhone ? "translateY(24px)" : "translateX(24px)" }]
        : [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(4px) scale(0.98)" }];
      const a = motion.animate(d, frames, { duration: ms("--dur-2"), easing: token("--ease-in") });
      const finish = function () {
        popModal(d);
        try { d.close(); } catch (e) { /* already closed */ }
        d.remove();
        // Closed by a navigation: focus belongs to the new screen's heading, which the modal kept inert.
        const navigated = !!(openedOn && current && current.info.name !== openedOn.info.name);
        if (navigated) { if (current.moveFocus) focusHeading(); else if (focusLost()) focusFallback(); }
        else restoreFocus(memo, true);
        resolveFn(value);
        if (opts.onClose) opts.onClose(value);
      };
      if (a) setTimeout(finish, ms("--dur-2")); else finish();
    }
    d.addEventListener("cancel", function (e) { e.preventDefault(); if (dismissible) close(null); });
    d.addEventListener("click", function (e) {
      if (e.target !== d || !dismissible) return;
      const r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close(null);
    });
    doc.body.appendChild(d);
    d.showModal();
    pushModal(d);
    openDialogs.add(close);
    const enter = opts.sheet
      ? [{ opacity: 0, transform: isPhone ? "translateY(40px)" : "translateX(40px)" }, { opacity: 1, transform: "none" }]
      : [{ opacity: 0, transform: "translateY(8px) scale(0.97)" }, { opacity: 1, transform: "none" }];
    motion.animate(d, enter, { duration: ms("--dur-3") });
    const target = autofocusEl || focusables(body)[0] || (footer && footer.lastElementChild);
    if (target) target.focus();
    if (opts.onOpen) opts.onOpen(d);
    promise.close = close;
    promise.el = d;
    return promise;
  }
  function confirm(opts) {
    opts = opts || {};
    const danger = opts.tone === "danger";
    return dialog({
      title: opts.title,
      body: typeof opts.message === "string" ? h("p", null, opts.message) : opts.message,
      size: "sm",
      actions: [
        { label: opts.cancelLabel || t("ui.cancel"), value: false, variant: "secondary", autofocus: danger },
        { label: opts.confirmLabel || t("ui.confirm"), value: true, variant: danger ? "danger" : "primary", autofocus: !danger }
      ]
    }).then(function (v) { return v === true; });
  }

  // ----- Skeleton and count-up -----
  function skeleton(el, shape) {
    const parts = String(shape || "lines:3").split(":");
    const kind = parts[0];
    const n = parseInt(parts[1], 10) || 0;
    const line = function (w) { return h("div", { class: "skeleton sk-line", style: { width: w } }); };
    let nodes = [];
    if (kind === "text") nodes = [line("60%")];
    else if (kind === "lines") for (let i = 0; i < (n || 3); i++) nodes.push(line(i === (n || 3) - 1 ? "55%" : (92 - i * 6) + "%"));
    else if (kind === "card") nodes = [h("div", { class: "skeleton sk-title" }), line("90%"), line("70%"), h("div", { class: "skeleton sk-block" })];
    else if (kind === "list") for (let i = 0; i < (n || 4); i++) nodes.push(h("div", { class: "sk-row" }, h("div", { class: "skeleton sk-circle" }), h("div", { class: "sk-stack", style: { flex: "1" } }, line((70 - i * 7) + "%"), line("38%"))));
    else if (kind === "table") for (let i = 0; i < (n || 5); i++) nodes.push(h("div", { class: "sk-row" }, line("6%"), line("38%"), line("16%"), line("12%"), line("14%")));
    else if (kind === "chart") nodes = [h("div", { class: "skeleton sk-title", style: { width: "28%" } }), h("div", { class: "skeleton sk-block", style: { height: "200px" } })];
    else if (kind === "tile") nodes = [line("40%"), h("div", { class: "skeleton", style: { height: "34px", width: "55%", borderRadius: "var(--r-sm)" } }), line("72%")];
    else if (kind === "grid") nodes = [h("div", { class: "grid-auto" }, Array.from({ length: n || 3 }, function () { return h("div", { class: "card card--pad sk-stack" }, h("div", { class: "skeleton sk-title" }), line("88%"), line("64%")); }))];
    else nodes = [line("80%")];
    el.setAttribute("aria-busy", "true");
    el.replaceChildren(h("div", { class: "sk-stack" }, h("span", { class: "sr-only" }, t("a11y.loading")), nodes));
    return function done() { el.removeAttribute("aria-busy"); el.replaceChildren(); };
  }
  function countUp(el, to, opts) {
    opts = opts || {};
    const from = opts.from != null ? opts.from : 0;
    const format = opts.format || function (v) { return fmt.number(Math.round(v)); };
    const dur = opts.duration != null ? opts.duration : ms("--dur-4") * 1.6;
    if (el.__avCount) cancelAnimationFrame(el.__avCount);
    if (motion.reduced() || dur < 16) { el.textContent = format(to); return; }
    const start = performance.now();
    const ease = function (p) { return 1 - Math.pow(1 - p, 4); };
    function frame(t0) {
      const p = Math.min(1, (t0 - start) / dur);
      el.textContent = format(from + (to - from) * ease(p));
      if (p < 1) el.__avCount = requestAnimationFrame(frame); else el.__avCount = 0;
    }
    el.textContent = format(from);
    el.__avCount = requestAnimationFrame(frame);
  }

  // ----- Builders -----
  function button(o) {
    o = o || {};
    const cls = "btn btn--" + (o.variant || "secondary") + (o.size ? " btn--" + o.size : "") + (o.block ? " btn--block" : "") + (o.className ? " " + o.className : "");
    const b = h(o.href ? "a" : "button", Object.assign({
      class: cls, type: o.href ? null : (o.type || "button"), href: o.href || null,
      disabled: o.disabled || null, "aria-busy": o.loading ? "true" : null, onClick: o.onClick || null,
      "data-focus-key": o.focusKey || null
    }, o.attrs || {}),
      o.icon ? icon(o.icon, o.size === "sm" ? 14 : o.size === "lg" ? 18 : 16) : null,
      o.label != null ? h("span", null, o.label) : null,
      o.iconEnd ? icon(o.iconEnd, o.size === "sm" ? 14 : 16) : null
    );
    return b;
  }
  function iconButton(o) {
    o = o || {};
    // Theme toggles are rebuilt with the chrome or the screen: give them a stable focus key.
    const focusKey = o.focusKey || (/(^|\s)theme-toggle(\s|$)/.test(o.className || "") ? "theme" : null);
    const b = button({ icon: o.icon, variant: o.variant || "ghost", size: o.size, className: "btn--icon" + (o.className ? " " + o.className : ""), onClick: o.onClick, disabled: o.disabled, focusKey: focusKey, attrs: Object.assign({ "aria-label": o.label }, o.attrs || {}) });
    if (o.tooltip !== false) b.setAttribute("data-tooltip", o.label);
    return b;
  }
  // Builders that screens rebuild key themselves from locale-independent values
  // (option values, ids), so focus survives a rebuild or a locale change.
  function valuesKey(prefix, list) { return prefix + ":" + list.slice(0, 8).map(function (x) { return String(x); }).join(","); }
  function select(o) {
    o = o || {};
    const key = o.focusKey || (o.id ? "select:" + o.id : valuesKey("select", (o.options || []).map(function (op) { return op.value; })));
    const sel = h("select", { class: "select" + (o.size === "sm" ? " input--sm" : ""), id: o.id || null, "aria-label": o.label || null, disabled: o.disabled || null, "data-focus-key": key },
      (o.options || []).map(function (op) {
        const opt = h("option", { value: op.value }, op.label);
        if (String(op.value) === String(o.value)) opt.selected = true;
        return opt;
      }));
    if (o.onChange) sel.addEventListener("change", function () { o.onChange(sel.value); });
    return h("span", { class: "select-wrap" }, sel, icon("chevron-down", 16));
  }
  function switchControl(o) {
    o = o || {};
    const input = h("input", { type: "checkbox", class: "switch", role: "switch", id: o.id || null, disabled: o.disabled || null, "data-focus-key": o.focusKey || null });
    input.checked = !!o.checked;
    if (o.onChange) input.addEventListener("change", function () { o.onChange(input.checked); });
    if (!o.label) return input;
    return h("label", { class: "check" }, input, h("span", { class: "check__text" },
      h("span", { class: "check__label" }, o.label),
      o.help ? h("span", { class: "check__help" }, o.help) : null));
  }
  function segmented(o) {
    o = o || {};
    let value = o.value;
    const thumb = h("span", { class: "segmented__thumb", "aria-hidden": "true" });
    // Keyed by the option values (the locale switch as "locale"); each option by its value.
    const focusKey = o.focusKey || (/(^|\s)locale-switch(\s|$)/.test(o.className || "") ? "locale" : valuesKey("seg", (o.options || []).map(function (op) { return op.value; })));
    const group = h("div", { class: "segmented has-thumb" + (o.size === "sm" ? " segmented--sm" : "") + (o.className ? " " + o.className : ""), role: "radiogroup", "aria-label": o.label || null, "data-focus-key": focusKey }, thumb);
    const btns = (o.options || []).map(function (op) {
      const b = h("button", { type: "button", role: "radio", "aria-checked": String(op.value === value), tabindex: op.value === value ? "0" : "-1", "aria-label": op.ariaLabel || null, disabled: op.disabled || null, "data-focus-key": focusKey + ":" + op.value },
        op.icon ? icon(op.icon, 14) : null, op.label != null ? h("span", null, op.label) : null);
      b.addEventListener("click", function () { choose(op.value, true); });
      group.appendChild(b);
      return { b: b, v: op.value };
    });
    function syncThumb(animate) {
      const cur = btns.find(function (x) { return x.v === value; });
      if (!cur || !cur.b.offsetWidth) { thumb.style.opacity = "0"; return; }
      thumb.style.opacity = "1";
      if (!animate) thumb.style.transition = "none";
      thumb.style.width = cur.b.offsetWidth + "px";
      thumb.style.transform = "translateX(" + cur.b.offsetLeft + "px)";
      if (!animate) { void thumb.offsetWidth; thumb.style.transition = ""; }
    }
    function choose(v, fire) {
      value = v;
      btns.forEach(function (x) { x.b.setAttribute("aria-checked", String(x.v === v)); x.b.tabIndex = x.v === v ? 0 : -1; });
      syncThumb(true);
      if (fire && o.onChange) o.onChange(v);
    }
    group.addEventListener("keydown", function (e) {
      const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
      if (!(e.key in keys)) return;
      e.preventDefault();
      const live = btns.filter(function (x) { return !x.b.disabled; });
      let i = live.findIndex(function (x) { return x.v === value; });
      i = (i + keys[e.key] + live.length) % live.length;
      // Focus first, so a handler that rebuilds the group (locale) can keep focus on the new choice.
      choose(live[i].v, false);
      live[i].b.focus();
      if (o.onChange) o.onChange(live[i].v);
    });
    // Adopted by the screen or chrome that builds it, so it is disconnected with them.
    if (window.ResizeObserver) new window.ResizeObserver(function () { syncThumb(false); }).observe(group);
    requestAnimationFrame(function () { syncThumb(false); });
    group.setValue = function (v) { choose(v, false); };
    return group;
  }
  function tabs(o) {
    o = o || {};
    let value = o.value;
    const focusKey = o.focusKey || valuesKey("tabs", (o.items || []).map(function (it) { return it.value; }));
    const list = h("div", { class: "tabs", role: "tablist", "aria-label": o.label || null, "data-focus-key": focusKey });
    const items = (o.items || []).map(function (it) {
      const b = h("button", { type: "button", class: "tab", role: "tab", id: it.id ? "tab-" + it.id : null, "aria-selected": String(it.value === value), tabindex: it.value === value ? "0" : "-1", "aria-controls": it.controls || null, "data-focus-key": focusKey + ":" + it.value },
        it.icon ? icon(it.icon, 16) : null, h("span", null, it.label), it.count != null ? h("span", { class: "count" }, fmt.number(it.count)) : null);
      b.addEventListener("click", function () { choose(it.value, true); });
      list.appendChild(b);
      return { b: b, v: it.value };
    });
    function choose(v, fire) {
      value = v;
      items.forEach(function (x) { x.b.setAttribute("aria-selected", String(x.v === v)); x.b.tabIndex = x.v === v ? 0 : -1; });
      if (fire && o.onChange) o.onChange(v);
    }
    list.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft" && e.key !== "Home" && e.key !== "End") return;
      e.preventDefault();
      let i = items.findIndex(function (x) { return x.v === value; });
      if (e.key === "ArrowRight") i = (i + 1) % items.length;
      else if (e.key === "ArrowLeft") i = (i - 1 + items.length) % items.length;
      else if (e.key === "Home") i = 0;
      else i = items.length - 1;
      choose(items[i].v, true);
      items[i].b.focus();
    });
    list.setValue = function (v) { choose(v, false); };
    return list;
  }
  // Selected is one style on every chip (Cyan Wash, Cyan Hairline and a check, in
  // components.css), whatever its category: `color` paints only the small dot, so a
  // category hue never reads as selection. The check makes the state visible without colour.
  function chip(o) {
    o = o || {};
    const hasColor = o.color != null && o.color !== false && o.color !== "";
    const colorCls = hasColor ? " c-" + o.color : "";
    const selectable = typeof o.onToggle === "function" && !o.onRemove;
    const el = h(selectable ? "button" : "span", {
      class: "chip" + colorCls + (o.size === "sm" ? " chip--sm" : ""),
      type: selectable ? "button" : null,
      "aria-pressed": selectable ? String(!!o.pressed) : null,
      lang: o.lang || null
    },
      selectable ? h("span", { class: "chip__check", "aria-hidden": "true" }, icon("check", 12)) : null,
      hasColor ? h("span", { class: "chip__dot", "aria-hidden": "true" }) : null,
      o.icon ? icon(o.icon, 14) : null,
      h("span", null, o.label),
      o.onRemove ? h("button", { type: "button", class: "chip__remove", "aria-label": t("a11y.removeItem", { label: o.label }), onClick: function (e) { e.stopPropagation(); o.onRemove(e); } }, icon("x", 12)) : null
    );
    if (selectable) el.addEventListener("click", function () {
      const next = el.getAttribute("aria-pressed") !== "true";
      el.setAttribute("aria-pressed", String(next));
      o.onToggle(next);
    });
    return el;
  }
  function badge(text, tone, opts) {
    opts = opts || {};
    const toneCls = (tone == null || tone === "" || tone === false) ? "" : (/^[0-5]$/.test(String(tone)) ? " c-" + tone : " badge--" + tone);
    return h("span", { class: "badge" + toneCls + (opts.dot ? " badge--dot" : "") }, opts.icon ? icon(opts.icon, 12) : null, text);
  }
  // People are neutral (c-0): a hue on an avatar would add a second colour dimension
  // to views that already colour status or change. The sample colour is ignored.
  function avatar(user, size) {
    const cls = "avatar" + (size ? " avatar--" + size : "") + (user ? " c-0" : "");
    return h("span", { class: cls, role: "img", "aria-label": user ? user.name : "" }, user ? (user.initials || String(user.name || "?").slice(0, 2).toUpperCase()) : "?");
  }
  let fieldSeq = 0;
  function field(o) {
    o = o || {};
    const id = o.id || ("av-f-" + (++fieldSeq));
    const control = o.input;
    const inner = control && control.matches && control.matches("input, select, textarea") ? control : (control && control.querySelector ? control.querySelector("input, select, textarea") : null);
    if (inner && !inner.id) inner.id = id;
    const helpId = id + "-help", errId = id + "-err";
    if (inner) {
      const desc = [o.help ? helpId : null, o.error ? errId : null].filter(Boolean).join(" ");
      if (desc) inner.setAttribute("aria-describedby", desc);
      if (o.error) inner.setAttribute("aria-invalid", "true");
      if (o.required) inner.required = true;
    }
    return h("div", { class: "field" },
      o.label ? h("label", { class: "field__label", for: inner ? inner.id : id }, o.label,
        o.optional ? h("span", { class: "field__optional" }, " (" + t("ui.optional") + ")") : null) : null,
      control,
      o.help ? h("div", { class: "field__help", id: helpId }, o.help) : null,
      o.error ? h("div", { class: "field__error", id: errId }, icon("alert-circle", 14), h("span", null, o.error)) : null
    );
  }
  function empty(o) {
    o = o || {};
    return h("div", { class: "empty" },
      o.icon ? h("span", { class: "empty__icon" }, icon(o.icon, 28)) : null,
      h(o.headingLevel || "h3", { class: "empty__title" }, o.title),
      o.text ? h("p", { class: "empty__text" }, o.text) : null,
      o.actions && o.actions.length ? h("div", { class: "empty__actions" }, o.actions) : null
    );
  }
  function delta(n, o) {
    o = o || {};
    const dir = n > 0 ? "pos" : n < 0 ? "neg" : "flat";
    const text = o.format ? o.format(n) : (o.percent ? fmt.percent(n, { signed: true }) : fmt.signed(n));
    return h("span", { class: "delta delta--" + dir },
      dir === "flat" ? icon("minus", 14) : icon(dir === "pos" ? "arrow-up" : "arrow-down", 14),
      h("span", null, text));
  }
  function stat(o) {
    o = o || {};
    const valueEl = h("span", { class: "stat__value" }, o.format ? o.format(o.value) : (typeof o.value === "number" ? fmt.number(o.value) : o.value));
    if (o.countUp && typeof o.value === "number") countUp(valueEl, o.value, { format: o.format });
    return h("div", { class: "stat" + (o.size === "sm" ? " stat--sm" : "") },
      h("span", { class: "stat__label" }, o.label),
      h("div", { class: "stat__row" }, valueEl, o.delta != null ? delta(o.delta, { percent: o.deltaPercent, format: o.deltaFormat }) : null),
      o.meta ? h("span", { class: "stat__meta" }, o.meta) : null
    );
  }
  function banner(o) {
    o = o || {};
    const tone = o.tone || "info";
    const iconName = o.icon || { info: "info", pos: "check-circle", warn: "alert-triangle", neg: "alert-circle", neutral: "info" }[tone];
    const el = h("div", { class: "banner banner--" + tone, role: tone === "neg" ? "alert" : "status" },
      h("span", { class: "banner__icon" }, icon(iconName, 18)),
      h("div", { class: "banner__body" },
        o.title ? h("div", { class: "banner__title" }, o.title) : null,
        o.text ? h("div", { class: "banner__text" }, o.text) : null,
        o.actions && o.actions.length ? h("div", { class: "banner__actions" }, o.actions) : null),
      o.dismissible ? iconButton({ icon: "x", label: t("a11y.dismiss"), size: "sm", className: "banner__close", onClick: function () { el.remove(); if (o.onDismiss) o.onDismiss(); } }) : null
    );
    return el;
  }
  function codeBlock(code, o) {
    o = o || {};
    const codeEl = h("code", null, code);
    const pre = h("pre", { class: "code-block" + (o.copy !== false ? " code-block--copy" : ""), tabindex: "0", "aria-label": o.label || null }, codeEl);
    if (o.copy !== false) pre.appendChild(iconButton({ icon: "copy", label: t("a11y.copy"), size: "sm", variant: "ghost", className: "code-block__copy", onClick: function () { copy(code, codeEl); } }));
    return pre;
  }
  // Finds a visible element that shows exactly this text, so a failed copy can select it.
  function findCopySource(text) {
    const want = String(text).trim();
    if (!want) return null;
    const scope = topModal() || screenHost || doc.body;
    const usable = function (el) { return shown(el) && !(toastStack && toastStack.contains(el)) && !el.closest("[inert]"); };
    const fields = scope.querySelectorAll("input, textarea");
    for (let i = 0; i < fields.length; i++) if (fields[i].value === want && usable(fields[i])) return fields[i];
    let best = null;
    const all = scope.querySelectorAll("code, pre, kbd, samp, span, div, p, td, output");
    for (let i = 0; i < all.length; i++) {
      const el = all[i];
      if ((el.textContent || "").trim() === want && usable(el) && (!best || best.contains(el))) best = el;
    }
    return best;
  }
  // Selects the element's text; true only when a non-empty selection really sits on it.
  function selectText(el) {
    if (!el || !el.isConnected) return false;
    try {
      if (el.matches("input, textarea")) {
        el.focus({ preventScroll: true });
        el.select();
        return doc.activeElement === el && el.selectionEnd - el.selectionStart > 0;
      }
      const range = doc.createRange();
      range.selectNodeContents(el);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      return sel.rangeCount > 0 && el.contains(sel.anchorNode) && sel.toString().trim().length > 0;
    } catch (e) { return false; }
  }
  // Resolves true only when the clipboard accepted the text.
  function copy(text, source) {
    const value = String(text == null ? "" : text);
    const ok = function () { toast(t("a11y.copied"), { tone: "pos" }); return true; };
    const fail = function () {
      const src = (source && source.nodeType === 1 && source.isConnected) ? source : findCopySource(value);
      if (src && selectText(src)) { toast(t("a11y.copyFailed"), { tone: "warn", duration: 8000 }); return false; }
      // Nothing usable shows the text: show it in the toast (inside the open dialog, if any,
      // so it can be selected), try to select it, and say "selected" only when it is.
      const msg = h("span", null, t("a11y.copyFailedManual"));
      const code = h("code", { class: "toast__code", tabindex: "0" }, value);
      toast(h("span", { class: "toast__copy" }, msg, code), {
        tone: "warn", duration: 12000,
        onShow: function () { if (selectText(code)) msg.textContent = t("a11y.copyFailed"); }
      });
      return false;
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(value).then(ok, fail);
    } catch (e) { /* clipboard API threw: report below */ }
    return Promise.resolve(fail());
  }
  function liveIndicator(o) {
    o = o || {};
    const dot = h("span", { class: "live__dot", "aria-hidden": "true" });
    const label = h("span", null, o.label || t("live.on"));
    const el = h("span", { class: "live" }, dot, label);
    const types = o.types || ["*"];
    let offs = types.map(function (ty) {
      return live.on(ty, function () {
        if (!el.isConnected) { release(); return; }
        dot.classList.remove("is-tick");
        void dot.offsetWidth;
        dot.classList.add("is-tick");
      });
    });
    let unadopt = null;
    function release() {
      offs.forEach(function (f) { f(); });
      offs = [];
      if (unadopt) { unadopt(); unadopt = null; }
    }
    function sync() { const p = live.paused(); el.classList.toggle("is-paused", p); label.textContent = p ? t("live.paused") : (o.label || t("live.on")); }
    offs.push(live.on("state", function () { if (el.isConnected) sync(); else release(); }));
    sync();
    // Released with the screen (or chrome) that built it, or by the first event after it was replaced.
    unadopt = adopt(release, function () { return el.isConnected; });
    return el;
  }
  function breadcrumbs(items) {
    return h("nav", { "aria-label": t("a11y.breadcrumbs") },
      h("ol", { class: "breadcrumbs" }, items.map(function (it, i) {
        const last = i === items.length - 1;
        return h("li", null,
          last ? h("span", { "aria-current": "page" }, it.label) : h("a", { href: it.href || href(it.route, it.query) }, it.label),
          last ? null : icon("chevron-right", 14));
      })));
  }
  function pagination(o) {
    o = o || {};
    const page = o.page || 1, pages = Math.max(1, o.pages || 1);
    // Each button is keyed (prev, next, page number); a disabled one hands focus to the current page.
    const key = o.focusKey || "pagination";
    const nav = h("nav", { class: "pagination", "aria-label": t("a11y.pagination"), "data-focus-key": key });
    if (o.info) nav.appendChild(h("span", { class: "pagination__info" }, o.info));
    const go = function (p) { if (o.onChange) o.onChange(p); };
    nav.appendChild(iconButton({ icon: "chevron-left", label: t("a11y.prevPage"), size: "sm", disabled: page <= 1, focusKey: key + ":prev", onClick: function () { go(page - 1); } }));
    const nums = [];
    for (let p = 1; p <= pages; p++) {
      if (p === 1 || p === pages || Math.abs(p - page) <= 1) nums.push(p);
      else if (nums[nums.length - 1] !== "gap") nums.push("gap");
    }
    nums.forEach(function (p) {
      if (p === "gap") { nav.appendChild(h("span", { class: "page-gap", "aria-hidden": "true" }, "…")); return; }
      nav.appendChild(h("button", { type: "button", class: "page-btn", "aria-current": p === page ? "page" : null, "aria-label": t("a11y.page", { page: p }), "data-focus-key": key + ":" + p, onClick: function () { go(p); } }, fmt.number(p)));
    });
    nav.appendChild(iconButton({ icon: "chevron-right", label: t("a11y.nextPage"), size: "sm", disabled: page >= pages, focusKey: key + ":next", onClick: function () { go(page + 1); } }));
    return nav;
  }
  function heroLight(el) {
    el.classList.add("hero-light");
    let raf = 0;
    el.addEventListener("pointermove", function (e) {
      if (motion.reduced() || raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%");
        el.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%");
      });
    });
    return el;
  }

  const ui = {
    icon: icon, icons: ICON_NAMES, brandMark: brandMark, toast: toast, dialog: dialog, confirm: confirm,
    menu: menu, popover: popover, tooltip: tooltip, skeleton: skeleton, countUp: countUp,
    button: button, iconButton: iconButton, select: select, "switch": switchControl, segmented: segmented,
    tabs: tabs, chip: chip, badge: badge, avatar: avatar, field: field, empty: empty, stat: stat,
    delta: delta, banner: banner, kbd: kbdNode, codeBlock: codeBlock, copy: copy,
    liveIndicator: liveIndicator, breadcrumbs: breadcrumbs, pagination: pagination, heroLight: heroLight,
    keepFocus: keepFocus
  };

  /* ================= Colour mapping helpers ================= */
  // One colour dimension per view. Lime (2) and rose (4) are reserved for change
  // and success/danger, so categories never use them. Languages and topics are
  // neutral; sources get a hue only where source is the view's dimension.
  // Amber (3) is the warning hue, so sources take only cyan, violet or neutral;
  // the source name always travels with the colour.
  const SOURCE_COLOR = { hn: 1, release: 5, github: 5, devto: 0, rss: 0 };
  const colors = {
    topic: function () { return 0; },
    language: function () { return 0; },
    source: function (v) { return SOURCE_COLOR[v] != null ? SOURCE_COLOR[v] : 0; },
    change: function (d) { const n = Number(d); return n > 0 ? "up" : n < 0 ? "down" : "flat"; }
  };
  function repoSlug(id) { return String(id).replace("/", "--").replace(/[^A-Za-z0-9-]/g, "-"); }
  function repoBySlug(slug) {
    return (AV.repos || []).find(function (r) { return repoSlug(r.id) === slug; }) || null;
  }

  /* ================= Session ================= */
  const session = {
    get role() { return state.role; },
    get provider() { return state.provider; },
    get user() {
      if (state.role === "guest") return null;
      const base = (AVX.sessionUsers && AVX.sessionUsers[state.role]) || { name: state.role, initials: "?" };
      return Object.assign({}, base, { provider: state.provider || base.provider }, state.userPatch[state.role] || {}, { role: state.role });
    },
    isMember: function () { return state.role !== "guest"; },
    isAdmin: function () { return state.role === "admin"; },
    signIn: function (role, provider, opts) {
      opts = opts || {};
      state.role = role === "admin" ? "admin" : "member";
      const base = AVX.sessionUsers && AVX.sessionUsers[state.role];
      state.provider = provider || (base && base.provider) || "github";
      persistSession();
      seedSamplePrefs();
      loadRoleModules();
      emit("session", session.user);
      rebuildChrome();
      if (!opts.silent) toast(t("user.signedIn", { name: session.user.name }), { tone: "pos" });
      resolve({ keepScroll: true });
      return session.user;
    },
    signOut: function (opts) {
      opts = opts || {};
      state.role = "guest";
      state.provider = null;
      persistSession();
      emit("session", null);
      rebuildChrome();
      if (!opts.silent) toast(t("user.signedOut"));
      if (opts.stay) resolve({ keepScroll: true }); else navigate("welcome");
    },
    setRole: function (role) {
      if (role === "guest") session.signOut({ silent: true, stay: true });
      else session.signIn(role, state.provider, { silent: true });
    },
    // Profile edits for the signed-in sample user; the role cannot be patched.
    updateUser: function (patch) {
      if (state.role === "guest" || !patch || typeof patch !== "object") return session.user;
      const clean = {};
      Object.keys(patch).forEach(function (k) { if (k !== "role") clean[k] = patch[k]; });
      state.userPatch[state.role] = Object.assign({}, state.userPatch[state.role], clean);
      store.set("session-user", state.userPatch);
      keepFocus(function () {
        const top = layoutEl && layoutEl.isConnected ? layoutEl.querySelector(".topbar") : null;
        if (top) top.replaceWith(withOwner(CHROME, buildTopbar));
        pruneChrome();
      });
      emit("user", session.user);
      return session.user;
    }
  };
  function persistSession() { store.set("session", { role: state.role, provider: state.provider }); }
  // The sample member's own feed choices (store key "prefs"), written before the route
  // renders so no screen redraws under the reader. Skipped on the routes where a new
  // member makes these choices, so onboarding starts empty.
  const WAY_IN = ["sign-up", "check-email", "onboarding"];
  const SAMPLE_PREFS = { topics: ["ai", "dotnet", "frontend"], languages: ["vi", "en"], sources: ["hn", "rss", "release"] };
  function seedSamplePrefs() {
    if (state.role === "guest" || store.get("prefs", null) != null) return;
    const p = parseHash();
    // Also when signing in on the way to one of them ("#sign-in?return=onboarding").
    const next = String(p.query["return"] || "").replace(/^#/, "").split("?")[0];
    if (WAY_IN.indexOf(p.name) >= 0 || WAY_IN.indexOf(next) >= 0) return;
    const seed = AVX.samplePrefs || SAMPLE_PREFS;
    const list = function (v) { return Array.isArray(v) ? v.slice() : []; };
    store.set("prefs", { topics: list(seed.topics), languages: list(seed.languages), sources: list(seed.sources) });
  }

  /* ================= Routes ================= */
  // Planned route manifest: [match, layout, access, titleKey, area, navIcon]
  const PLAN = [
    ["welcome", "bare", "any", "route.welcome", "landing", "home"],
    ["sign-in", "bare", "guest-only", "route.sign-in", "auth", "log-in"],
    ["sign-up", "bare", "guest-only", "route.sign-up", "auth", "user"],
    ["check-email", "bare", "guest-only", "route.check-email", "auth", "mail"],
    ["onboarding", "bare", "member", "route.onboarding", "auth", "sparkles"],
    ["home", "app", "member", "route.home", "core", "layout-dashboard"],
    ["rankings", "app", "any", "route.rankings", "core", "trending-up"],
    ["repo-", "app", "any", "route.repo", "core", "git-branch"],
    ["feed", "app", "any", "route.feed", "core", "newspaper"],
    ["digest", "app", "any", "route.digest", "core", "book-open"],
    ["digest-", "app", "any", "route.digest-day", "core", "book-open"],
    ["search", "app", "any", "route.search", "core", "search"],
    ["saved", "app", "member", "route.saved", "core", "bookmark"],
    ["collections", "app", "member", "route.collections", "core", "folder"],
    ["collection-", "app", "member", "route.collection", "core", "folder"],
    ["import-stars", "app", "member", "route.import-stars", "account", "github"],
    ["account", "app", "member", "route.account", "account", "user"],
    ["account-prefs", "app", "member", "route.account-prefs", "account", "sliders"],
    ["account-keys", "app", "member", "route.account-keys", "account", "key"],
    ["account-ai", "app", "member", "route.account-ai", "account", "sparkles"],
    ["account-privacy", "app", "member", "route.account-privacy", "account", "shield"],
    ["notifications", "app", "member", "route.notifications", "account", "bell"],
    ["admin", "admin", "admin", "route.admin", "admin", "shield"],
    ["admin-sources", "admin", "admin", "route.admin-sources", "admin", "rss"],
    ["admin-moderation", "admin", "admin", "route.admin-moderation", "admin", "flag"],
    ["admin-users", "admin", "admin", "route.admin-users", "admin", "users"],
    ["admin-digests", "admin", "admin", "route.admin-digests", "admin", "calendar"],
    ["admin-ingestion", "admin", "admin", "route.admin-ingestion", "admin", "activity"],
    ["admin-api", "admin", "admin", "route.admin-api", "admin", "zap"],
    ["admin-audit", "admin", "admin", "route.admin-audit", "admin", "history"],
    ["kit", "app", "any", "route.kit", "foundation", "grid"]
  ].map(function (r) {
    return { id: r[0].replace(/-$/, ""), match: r[0], prefix: /-$/.test(r[0]), layout: r[1], access: r[2], titleKey: r[3], area: r[4], icon: r[5], planned: true };
  });
  const registry = [];
  const LAYOUTS = ["app", "bare", "admin"];
  const ACCESS = ["any", "guest-only", "member", "admin"];
  function isReserved(name) { return RESERVED.indexOf(name) >= 0 || /^comment-/.test(name); }

  function register(def) {
    if (!def || !def.id || typeof def.render !== "function") { console.error("[AVApp.register] needs id and render", def); return null; }
    const match = def.match || def.id;
    if (!NAME_RE.test(match) || isReserved(match) || isReserved(def.id)) { console.error("[AVApp.register] invalid or reserved route name", match); return null; }
    const plan = PLAN.find(function (p) { return p.match === match; });
    const d = {
      id: def.id,
      match: match,
      prefix: /-$/.test(match),
      layout: LAYOUTS.indexOf(def.layout) >= 0 ? def.layout : (plan ? plan.layout : "app"),
      access: ACCESS.indexOf(def.access) >= 0 ? def.access : (plan ? plan.access : "any"),
      titleKey: def.titleKey || (plan ? plan.titleKey : null),
      render: def.render,
      onLeave: def.onLeave || null,
      area: plan ? plan.area : null,
      icon: def.icon || (plan ? plan.icon : null)
    };
    const i = registry.findIndex(function (r) { return r.id === d.id; });
    if (i >= 0) registry[i] = d; else registry.push(d);
    if (booted && current && current.def.id === d.id) scheduleReresolve(true);
    else scheduleReresolve(false);
    return d;
  }
  // A module registers several routes and adds its strings after them: re-resolve
  // once, after the module script has finished running, and only when the
  // current screen is a stand-in (loading or placeholder) or was replaced.
  let reresolveQueued = false, reresolveForce = false;
  function scheduleReresolve(force) {
    reresolveForce = reresolveForce || !!force;
    if (reresolveQueued) return;
    reresolveQueued = true;
    Promise.resolve().then(function () {
      const f = reresolveForce;
      reresolveQueued = false;
      reresolveForce = false;
      if (!booted || !current) return;
      // Another module arrived while this screen's own module is still loading: keep the skeleton.
      const waiting = current.def.pending && moduleFor(current.info.name);
      if (!f && waiting && waiting.state === "loading") return;
      if (f || current.def.pending || current.def.placeholder) resolve({ keepScroll: true, noTransition: true });
    });
  }

  /* ================= Lazy modules ================= */
  // Area modules a visitor may never reach load on demand, from core.js's own folder.
  const BASE_URL = (function () {
    const src = doc.currentScript && doc.currentScript.src;
    return src ? src.replace(/[^/]*$/, "") : "";
  })();
  const MODULES = {
    account: { src: "screens/account.js", area: "account", test: /^(saved|collections|collection-.+|import-stars|account(-.+)?|notifications)$/, allow: function () { return state.role !== "guest"; }, state: null },
    admin: { src: "screens/admin.js", area: "admin", test: /^admin(-.+)?$/, allow: function () { return state.role === "admin"; }, state: null },
    kit: { src: "kit.js", area: "foundation", test: /^kit$/, allow: function () { return true; }, state: null }
  };
  function moduleFor(name) {
    return Object.keys(MODULES).map(function (k) { return MODULES[k]; }).find(function (m) { return m.test.test(name); }) || null;
  }
  // A failed load drops its script tag, so a retry (the error screen's button, or
  // the next navigation into that area) starts clean.
  function loadModule(m) {
    if (!m || m.state) return; // loading, loaded, or failed until a retry clears it
    const url = BASE_URL + m.src;
    const already = Array.prototype.some.call(doc.scripts, function (sc) { return sc.src === url; });
    if (already) { m.state = "loaded"; return; }
    m.state = "loading";
    const sc = doc.createElement("script");
    sc.src = url;
    sc.onload = function () { m.state = "loaded"; scheduleReresolve(); };
    sc.onerror = function () {
      sc.remove();
      m.state = "failed";
      console.error("[AVApp] could not load module", url);
      scheduleReresolve();
    };
    (doc.head || html).appendChild(sc);
  }
  function retryModule(m) {
    if (!m || m.state === "loading" || m.state === "loaded") return;
    m.state = null;
    loadModule(m);
  }
  function loadRoleModules() {
    if (state.role !== "guest") loadModule(MODULES.account);
    if (state.role === "admin") loadModule(MODULES.admin);
  }
  function lookup(list, name) {
    const exact = list.find(function (d) { return !d.prefix && d.match === name; });
    if (exact) return { def: exact, params: "" };
    let best = null;
    list.forEach(function (d) {
      if (d.prefix && name.indexOf(d.match) === 0 && name.length > d.match.length && (!best || d.match.length > best.match.length)) best = d;
    });
    return best ? { def: best, params: name.slice(best.match.length) } : null;
  }
  // nav: a real navigation (not a re-resolve), which retries a module that failed before.
  function findRoute(name, nav) {
    const reg = lookup(registry, name);
    if (reg) return reg;
    const plan = lookup(PLAN, name);
    if (!plan) return null;
    // A lazy module the role may load: start it and show a skeleton until it registers.
    const mod = moduleFor(name);
    if (mod && mod.state !== "loaded" && mod.allow()) {
      if (mod.state === "failed" && nav) mod.state = null;
      loadModule(mod);
      if (mod.state === "loading") return { def: pendingDef(plan.def), params: plan.params };
      if (mod.state === "failed") return { def: failedDef(plan.def, mod), params: plan.params };
    }
    if (overdue[plan.def.id]) {
      if (nav) delete overdue[plan.def.id];
      else return { def: failedDef(plan.def, mod && mod.allow() ? mod : null), params: plan.params };
    }
    return { def: placeholderDef(plan.def), params: plan.params };
  }
  function defaultRoute() { return state.role === "guest" ? "welcome" : "home"; }
  function parseHash() {
    const raw = location.hash.replace(/^#/, "");
    const qi = raw.indexOf("?");
    const name = qi >= 0 ? raw.slice(0, qi) : raw;
    const query = {};
    if (qi >= 0) new URLSearchParams(raw.slice(qi + 1)).forEach(function (v, k) { query[k] = v; });
    return { name: name, query: query, raw: raw };
  }
  function href(name, query) {
    let out = "#" + name;
    if (query) {
      const usp = new URLSearchParams();
      Object.keys(query).forEach(function (k) { if (query[k] != null && query[k] !== "") usp.set(k, query[k]); });
      const q = usp.toString();
      if (q) out += "?" + q;
    }
    return out;
  }
  let pendingPush = false;
  function navigate(name, query, opts) {
    opts = opts || {};
    const target = href(name, query);
    if (target === location.hash) { if (opts.force) resolve({ keepScroll: false, nav: true }); return; }
    pendingPush = true;
    if (opts.replace) {
      try { history.replaceState(history.state, "", target); } catch (e) { location.replace(target); return; }
      resolve({ nav: true });
    } else {
      location.hash = target;
    }
  }
  function goRaw(raw, replace) {
    const qi = raw.indexOf("?");
    const name = qi >= 0 ? raw.slice(0, qi) : raw;
    if (!NAME_RE.test(name)) { navigate(defaultRoute(), null, { replace: replace }); return; }
    const query = {};
    if (qi >= 0) new URLSearchParams(raw.slice(qi + 1)).forEach(function (v, k) { query[k] = v; });
    navigate(name, query, { replace: replace });
  }

  /* ================= Rendering ================= */
  const appRoot = function () {
    let r = doc.getElementById("av-root");
    if (!r) { r = h("div", { id: "av-root" }); doc.body.appendChild(r); }
    return r;
  };
  let current = null;
  let layoutEl = null, layoutName = null, screenHost = null, mainEl = null;
  const scrollMemory = {};
  const morphEls = [];

  function morph(el, name) {
    if (!el || !name) return;
    el.style.viewTransitionName = name;
    morphEls.push(el);
  }
  function clearMorphs() {
    while (morphEls.length) { const el = morphEls.pop(); if (el && el.style) el.style.viewTransitionName = ""; }
  }

  function runLeave(entry) {
    if (!entry) return;
    // Emptied in place (see pruneChrome); a teardown may remove itself while this runs.
    entry.cleanups.splice(0).forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } });
    if (entry.def.onLeave) { try { entry.def.onLeave(); } catch (e) { console.error(e); } }
  }

  function resolve(opts) {
    opts = opts || {};
    if (current) scrollMemory[current.hash] = window.scrollY;
    const p = parseHash();
    const name = p.name;
    // A dialog belongs to the screen that opened it: close open dialogs when the route name changes.
    if (current && current.info && current.info.name !== name) openDialogs.forEach(function (c) { c(null); });
    if (!name) { navigate(defaultRoute(), null, { replace: true }); return; }
    if (!NAME_RE.test(name) || isReserved(name)) { show(systemDef("not-found"), { name: name, params: "", query: p.query }, opts); return; }
    const found = findRoute(name, !!opts.nav);
    if (!found) { show(systemDef("not-found"), { name: name, params: "", query: p.query }, opts); return; }
    const def = found.def;
    if (def.access === "member" && state.role === "guest") {
      navigate(SIGN_IN, { "return": p.raw }, { replace: true });
      return;
    }
    if (def.access === "admin" && state.role !== "admin") { show(systemDef("forbidden"), { name: name, params: "", query: p.query }, opts); return; }
    if (def.access === "guest-only" && state.role !== "guest") {
      if (p.query["return"]) goRaw(p.query["return"], true); else navigate(defaultRoute(), null, { replace: true });
      return;
    }
    show(def, { name: name, params: found.params, query: p.query }, opts);
  }

  function closeLayers() {
    hideTip();
    if (openMenu) openMenu.close(false);
    if (openPopover) openPopover.close(false);
  }

  // Focus is "unclaimed" while it sits on the page, the main region or the screen heading.
  function focusUnclaimed() {
    const a = doc.activeElement;
    return !a || a === doc.body || a === html || !a.isConnected || a === mainEl ||
      (a.tagName === "H1" && !!screenHost && screenHost.contains(a));
  }

  function show(def, info, opts) {
    closeLayers();
    stopHeadingWatch();
    const prev = current;
    const traversal = !pendingPush;
    pendingPush = false;
    // Re-resolving the same address (role change, a module arriving, retry) is not a navigation.
    const same = !!(prev && prev.hash === location.hash);
    const initial = !prev || (same && prev.initial);
    // A loading stand-in replaced by its real screen continues the same navigation.
    const moveFocus = !initial && (!same || focusUnclaimed() || !!(prev.def.pending && prev.moveFocus));
    const sameLayout = !!(prev && layoutEl && layoutEl.isConnected && layoutName === def.layout);
    if (!same) stopFocusFollow();
    runLeave(prev);
    const entry = current = { def: def, info: info, hash: location.hash, cleanups: [], initial: initial, moveFocus: moveFocus };
    const restoreY = opts.keepScroll ? window.scrollY : (traversal ? (scrollMemory[location.hash] || 0) : 0);
    // A view transition runs its update later; by then a newer route change may
    // have painted already, and painting again would render the screen twice.
    const paint = function () {
      if (current !== entry) return;
      ensureLayout(def.layout);
      renderScreen();
      window.scrollTo(0, restoreY);
    };
    const update = same ? function () { keepFocusOrHeading(paint, !moveFocus); } : paint;
    if (!prev || opts.noTransition || !booted) { update(); afterShow(!moveFocus); }
    else transition(update, sameLayout, !moveFocus, entry);
    rememberRoute(def, info);
    emit("route", api.route);
  }

  function afterShow(keep) {
    const title = current.def.titleKey ? t(current.def.titleKey) : t("app.name");
    doc.title = current.def.id === "welcome" ? t("app.name") + " · " + t("brand.tagline") : title + " · " + t("app.name");
    updateActiveNav();
    if (!keep) focusHeading();
  }

  function focusEl(el) {
    if (!el) return;
    if (!el.hasAttribute("tabindex") && !el.matches(FOCUS_ANY)) el.setAttribute("tabindex", "-1");
    try { el.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  }
  // Skeleton-first screens add their h1 after a first load: follow it for 2 s.
  let headingWatch = null;
  function stopHeadingWatch() {
    if (!headingWatch) return;
    headingWatch.mo.disconnect();
    clearTimeout(headingWatch.timer);
    headingWatch = null;
  }
  function focusHeading() {
    stopHeadingWatch();
    if (!screenHost) return;
    const h1 = screenHost.querySelector("h1");
    focusEl(h1 || mainEl);
    if (h1 || !window.MutationObserver) return;
    const entry = current, host = screenHost;
    const mo = new MutationObserver(function () {
      const found = host.querySelector("h1");
      if (!found) return;
      stopHeadingWatch();
      if (current === entry && focusUnclaimed()) focusEl(found);
    });
    mo.observe(host, { childList: true, subtree: true });
    headingWatch = { mo: mo, timer: setTimeout(stopHeadingWatch, 2000) };
  }

  function transition(update, sameLayout, keep, entry) {
    const done = function () { if (current === entry) afterShow(keep); };
    if (motion.reduced()) { update(); done(); return; }
    if (doc.startViewTransition) {
      if (sameLayout && mainEl) mainEl.style.viewTransitionName = "av-main";
      let vt;
      try { vt = doc.startViewTransition(function () { update(); }); } catch (e) { update(); done(); return; }
      vt.updateCallbackDone.then(done, done);
      vt.ready.catch(function () { /* transition skipped, the update still ran */ });
      vt.finished.catch(function () { /* transition skipped */ }).then(function () { if (mainEl) mainEl.style.viewTransitionName = ""; clearMorphs(); });
      return;
    }
    update();
    done();
    const scr = screenHost && screenHost.firstElementChild;
    motion.animate(scr, [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: ms("--dur-3") });
    clearMorphs();
  }

  function makeCtx(el) {
    const entry = current;
    const ctx = {
      id: entry.def.id,
      name: entry.info.name,
      params: entry.info.params,
      query: entry.info.query,
      el: el,
      locale: state.locale,
      role: state.role,
      user: session.user,
      t: t, h: h, s: s, icon: icon, fmt: fmt, ui: ui, charts: charts, store: store, loc: loc,
      navigate: navigate,
      href: href,
      cleanup: function (fn) { entry.cleanups.push(fn); },
      on: function (type, fn) { entry.cleanups.push(on(type, fn)); },
      liveOn: function (type, fn) { entry.cleanups.push(live.on(type, fn)); },
      // Disconnected when the screen is left (observers created during render already are).
      observe: function (ro) {
        if (ro && typeof ro.disconnect === "function") entry.cleanups.push(function () { ro.disconnect(); });
        return ro;
      },
      // After an async first load (also on the first page load): move focus to the h1 unless focus has moved on.
      focusHeading: function () {
        if (current !== entry) return;
        // A locale change waiting for this load restores its control instead.
        if (tryFollow()) return;
        const h1 = el.querySelector("h1");
        if (!h1 || !focusUnclaimed()) return;
        stopHeadingWatch();
        focusEl(h1);
      },
      rerender: function () { keepFocusOrHeading(rerender, true); },
      setTitle: function (text) { doc.title = text + " · " + t("app.name"); }
    };
    return ctx;
  }

  function renderScreen() {
    const def = current.def;
    const el = h("div", { class: "screen", "data-route": def.id });
    const entry = current;
    let node;
    try {
      node = withOwner(entry, function () { return def.render(makeCtx(el)); });
    } catch (err) {
      console.error("[AVApp] render failed for route", def.id, err);
      if (def.system) throw err;
      runLeave(entry);
      current = { def: systemDef("error", err), info: entry.info, hash: entry.hash, cleanups: [], initial: entry.initial };
      ensureLayout("bare");
      return renderScreen();
    }
    if (node && node !== el) el.appendChild(node);
    screenHost.replaceChildren(el);
  }

  function rerender() {
    if (!current) return;
    const y = window.scrollY;
    stopHeadingWatch();
    runLeave(current);
    ensureLayout(current.def.layout);
    renderScreen();
    window.scrollTo(0, y);
    updateActiveNav();
  }

  /* ================= Layout chrome ================= */
  const NAV_MAIN = [
    { id: "home", route: "home", label: "nav.home", icon: "layout-dashboard", guestRoute: "welcome", guestIcon: "home" },
    { id: "rankings", route: "rankings", label: "nav.rankings", icon: "trending-up" },
    { id: "feed", route: "feed", label: "nav.feed", icon: "newspaper" },
    { id: "digest", route: "digest", label: "nav.digest", icon: "book-open" },
    { id: "search", route: "search", label: "nav.search", icon: "search" },
    { id: "saved", route: "saved", label: "nav.saved", icon: "bookmark", member: true },
    { id: "collections", route: "collections", label: "nav.collections", icon: "folder", member: true }
  ];
  const NAV_ADMIN = [
    { id: "admin", route: "admin", label: "nav.adminOverview", icon: "shield" },
    { id: "admin-sources", route: "admin-sources", label: "nav.adminSources", icon: "rss" },
    { id: "admin-moderation", route: "admin-moderation", label: "nav.adminModeration", icon: "flag" },
    { id: "admin-users", route: "admin-users", label: "nav.adminUsers", icon: "users" },
    { id: "admin-digests", route: "admin-digests", label: "nav.adminDigests", icon: "calendar" },
    { id: "admin-ingestion", route: "admin-ingestion", label: "nav.adminIngestion", icon: "activity" },
    { id: "admin-api", route: "admin-api", label: "nav.adminApi", icon: "zap" },
    { id: "admin-audit", route: "admin-audit", label: "nav.adminAudit", icon: "history" }
  ];
  const NAV_ACCOUNT = [
    { id: "account", route: "account", label: "nav.account", icon: "user" },
    { id: "account-prefs", route: "account-prefs", label: "nav.prefs", icon: "sliders" },
    { id: "account-keys", route: "account-keys", label: "nav.apiKeys", icon: "key" },
    { id: "account-ai", route: "account-ai", label: "nav.ai", icon: "sparkles" },
    { id: "account-privacy", route: "account-privacy", label: "nav.privacy", icon: "shield" },
    { id: "notifications", route: "notifications", label: "nav.notifications", icon: "bell" }
  ];
  function navRoute(item) { return state.role === "guest" && item.guestRoute ? item.guestRoute : item.route; }
  function activeKey(name) {
    if (!name) return "";
    if (/^repo-/.test(name)) return "rankings";
    if (/^digest-/.test(name)) return "digest";
    if (/^collection-/.test(name)) return "collections";
    if (name === "welcome") return "home";
    return name;
  }

  function ensureLayout(name) {
    const root = appRoot();
    html.classList.toggle("has-tabbar", name !== "bare");
    if (layoutEl && layoutEl.isConnected && layoutName === name) return;
    layoutName = name;
    screenHost = h("div", { class: "screen-host" });
    withOwner(CHROME, function () {
      if (name === "bare") {
        mainEl = h("main", { id: "av-main", class: "main main--bare", tabindex: "-1" }, screenHost);
        layoutEl = h("div", { class: "app app--bare" }, mainEl);
      } else {
        mainEl = h("main", { id: "av-main", class: "main", tabindex: "-1" },
          name === "admin" ? buildAdminSubnav() : null,
          screenHost);
        layoutEl = h("div", { class: "app" },
          h("button", { type: "button", class: "skip-link btn btn--primary btn--sm", onClick: function () { mainEl.focus(); } }, t("a11y.skip")),
          buildTopbar(),
          h("div", { class: "shell" + (state.rail ? " is-rail" : "") }, buildSidebar(), mainEl),
          buildTabbar());
      }
    });
    const proto = root.querySelector(".proto");
    root.replaceChildren(layoutEl);
    root.appendChild(proto || withOwner(CHROME, buildProto));
    pruneChrome();
  }

  // Rebuilds the chrome in the current locale and role; focus stays on the equivalent control.
  function rebuildChrome() {
    keepFocus(function () {
      withOwner(CHROME, function () {
        const p = appRoot().querySelector(".proto");
        if (p) p.replaceWith(buildProto());
        if (!layoutEl || !layoutEl.isConnected || layoutName === "bare") return;
        const top = layoutEl.querySelector(".topbar");
        if (top) top.replaceWith(buildTopbar());
        const side = layoutEl.querySelector(".sidebar");
        if (side) side.replaceWith(buildSidebar());
        const tab = layoutEl.querySelector(".tabbar");
        if (tab) tab.replaceWith(buildTabbar());
        const sub = layoutEl.querySelector(".admin-subnav");
        if (sub) sub.replaceWith(buildAdminSubnav());
        const skip = layoutEl.querySelector(".skip-link");
        if (skip) skip.textContent = t("a11y.skip");
      });
      pruneChrome();
      updateActiveNav();
    });
  }

  function updateActiveNav() {
    if (!layoutEl || !current) return;
    const key = activeKey(current.info.name);
    layoutEl.querySelectorAll("[data-nav]").forEach(function (a) {
      if (a.getAttribute("data-nav") === key) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    const sub = layoutEl.querySelector(".admin-subnav");
    if (sub && sub.syncOverflow) requestAnimationFrame(sub.syncOverflow);
  }

  function buildTopbar() {
    const user = session.user;
    const end = h("div", { class: "topbar__end" });
    end.appendChild(iconButton({ icon: "search", label: t("top.searchLabel"), className: "only-sm", focusKey: "search-sm", onClick: function () { openPalette(); } }));
    const locSeg = segmented({
      label: t("locale.label"), size: "sm", className: "locale-switch", value: state.locale,
      options: [
        { value: "vi", label: "VI", ariaLabel: t("locale.vi") },
        { value: "en", label: "EN", ariaLabel: t("locale.en") }
      ],
      onChange: function (v) { setLocale(v); }
    });
    end.appendChild(locSeg);
    const themeBtn = iconButton({
      icon: state.theme === "dark" ? "sun" : "moon",
      label: state.theme === "dark" ? t("theme.toLight") : t("theme.toDark"),
      className: "theme-toggle",
      onClick: function (e) { theme.toggle(e.currentTarget); }
    });
    end.appendChild(themeBtn);
    if (user) {
      const unread = unreadCount();
      const bell = iconButton({
        icon: "bell", label: unread ? t("a11y.notificationsUnread", { count: unread }) : t("a11y.notifications"),
        className: unread ? "icon-dot bell" : "bell", focusKey: "bell",
        onClick: function (e) { openNotifications(e.currentTarget); }
      });
      bell.setAttribute("aria-haspopup", "dialog");
      end.appendChild(bell);
      const trigger = h("button", { type: "button", class: "btn btn--ghost btn--icon user-trigger", "aria-label": t("a11y.userMenu"), "aria-haspopup": "menu", "data-focus-key": "user", onClick: function (e) { openUserMenu(e.currentTarget); } }, avatar(user, "sm"));
      end.appendChild(trigger);
    } else {
      end.appendChild(button({ label: t("top.signIn"), variant: "ghost", size: "sm", className: "hide-sm", href: href(SIGN_IN), focusKey: "sign-in" }));
      end.appendChild(button({ label: t("top.getStarted"), variant: "primary", size: "sm", href: href("sign-up"), focusKey: "get-started" }));
    }
    const brand = h("a", { class: "brand", href: href(defaultRoute()), "aria-label": t("app.name"), "data-focus-key": "brand" }, brandMark(28),
      h("span", { class: "brand__word hide-sm", "aria-hidden": "true" }, "Ariadnev", h("span", null, "Feed")));
    return h("header", { class: "topbar" },
      h("div", { class: "topbar__start" }, brand),
      h("div", { class: "topbar__search hide-sm" },
        h("button", { type: "button", class: "search-trigger", "aria-label": t("top.searchLabel"), "aria-keyshortcuts": shortcutKeys(), "data-focus-key": "search", onClick: function () { openPalette(); } },
          icon("search", 16), h("span", { class: "search-trigger__text" }, t("top.search")), kbdNode(["mod", "K"]))),
      end);
  }
  function shortcutKeys() { return state.singleKey ? "Control+K Meta+K /" : "Control+K Meta+K"; }
  function refreshThemeButtons() {
    doc.querySelectorAll(".theme-toggle").forEach(function (b) {
      b.replaceChildren(icon(state.theme === "dark" ? "sun" : "moon", 16));
      const label = state.theme === "dark" ? t("theme.toLight") : t("theme.toDark");
      b.setAttribute("aria-label", label);
      b.setAttribute("data-tooltip", label);
    });
  }

  function navLink(item, extraClass) {
    const route = navRoute(item);
    const locked = item.member && state.role === "guest";
    const label = t(item.label);
    return h("a", {
      class: "nav-item" + (extraClass || ""), href: href(route), "data-nav": item.id, "data-focus-key": "nav-" + item.id,
      "data-tooltip": label, "data-tooltip-placement": "right", "data-tooltip-if-hidden": ".nav-item__label"
    },
      icon(state.role === "guest" && item.guestIcon ? item.guestIcon : item.icon, 18),
      h("span", { class: "nav-item__label" }, label),
      // The lock is decoration; the link itself says sign-in is required.
      locked ? h("span", { class: "sr-only" }, ", " + t("nav.signInRequired")) : null,
      locked ? h("span", { class: "nav-item__end", "aria-hidden": "true" }, icon("lock", 14)) : null);
  }
  function buildSidebar() {
    const groups = [h("div", { class: "nav-group" }, NAV_MAIN.map(function (it) { return navLink(it); }))];
    if (state.role === "admin") {
      groups.push(h("div", { class: "nav-group" },
        h("div", { class: "nav-group__label", id: "nav-admin-label" }, t("nav.admin")),
        h("div", { class: "nav-group__divider", "aria-hidden": "true" }),
        NAV_ADMIN.map(function (it) { return navLink(it); })));
    }
    const railBtn = h("button", {
      type: "button", class: "nav-item rail-toggle", "aria-pressed": String(state.rail), "data-focus-key": "rail",
      "data-tooltip": state.rail ? t("a11y.expandSidebar") : t("a11y.collapseSidebar"), "data-tooltip-placement": "right", "data-tooltip-if-hidden": ".nav-item__label",
      onClick: function () { toggleRail(); }
    }, icon("panel-left", 18), h("span", { class: "nav-item__label" }, state.rail ? t("a11y.expandSidebar") : t("a11y.collapseSidebar")));
    return h("nav", { class: "sidebar", "aria-label": t("a11y.mainNav") },
      groups,
      h("div", { class: "sidebar__footer" }, navLink({ id: "kit", route: "kit", label: "nav.kit", icon: "grid" }), railBtn));
  }
  function toggleRail() {
    state.rail = !state.rail;
    store.set("rail", state.rail);
    keepFocus(function () {
      const shell = layoutEl && layoutEl.querySelector(".shell");
      if (shell) shell.classList.toggle("is-rail", state.rail);
      const side = layoutEl && layoutEl.querySelector(".sidebar");
      if (side) { side.replaceWith(withOwner(CHROME, buildSidebar)); updateActiveNav(); }
    });
  }
  function buildTabbar() {
    const items = [NAV_MAIN[0], NAV_MAIN[1], NAV_MAIN[2], state.role === "guest" ? NAV_MAIN[4] : NAV_MAIN[5]];
    const bar = h("nav", { class: "tabbar", "aria-label": t("a11y.tabNav") }, items.map(function (it) {
      return h("a", { class: "tabbar__item", href: href(navRoute(it)), "data-nav": it.id, "data-focus-key": "tab-" + it.id },
        icon(state.role === "guest" && it.guestIcon ? it.guestIcon : it.icon, 20), h("span", null, t(it.label)));
    }));
    bar.appendChild(h("button", { type: "button", class: "tabbar__item", "aria-haspopup": "dialog", "data-focus-key": "tab-more", onClick: openMoreSheet }, icon("menu", 20), h("span", null, t("nav.more"))));
    return bar;
  }
  function openMoreSheet() {
    const link = function (it) {
      const locked = it.member && state.role === "guest";
      return h("a", { class: "list-item", href: href(navRoute(it)), onClick: function () { if (sheet.close) sheet.close(null); } },
        icon(state.role === "guest" && it.guestIcon ? it.guestIcon : it.icon, 18),
        h("span", { class: "list-item__main" }, h("span", { class: "list-item__title" }, t(it.label)),
          locked ? h("span", { class: "sr-only" }, ", " + t("nav.signInRequired")) : null),
        locked ? h("span", { class: "list-item__end", "aria-hidden": "true" }, icon("lock", 14)) : null);
    };
    const sections = [];
    if (state.role === "guest") sections.push(h("div", { class: "cluster", style: { marginBottom: "var(--sp-3)" } },
      button({ label: t("top.signIn"), variant: "secondary", href: href(SIGN_IN), onClick: function () { if (sheet.close) sheet.close(null); } }),
      button({ label: t("top.getStarted"), variant: "primary", href: href("sign-up"), onClick: function () { if (sheet.close) sheet.close(null); } })));
    sections.push(h("div", { class: "list" }, NAV_MAIN.map(link)));
    if (state.role !== "guest") sections.push(h("hr", { class: "divider", style: { margin: "var(--sp-2) 0" } }), h("div", { class: "list" }, NAV_ACCOUNT.map(link)));
    if (state.role === "admin") sections.push(h("hr", { class: "divider", style: { margin: "var(--sp-2) 0" } }), h("div", { class: "list" }, NAV_ADMIN.map(link)));
    sections.push(h("hr", { class: "divider", style: { margin: "var(--sp-2) 0" } }), h("div", { class: "list" }, link({ id: "kit", route: "kit", label: "nav.kit", icon: "grid" })));
    const sheet = dialog({ title: t("nav.more"), sheet: true, body: h("div", null, sections) });
  }
  // Shown only below 768px, where the sidebar's admin group is hidden. Overflow
  // shows as faded edges with scroll buttons; keyboard focus scrolls links into view.
  function buildAdminSubnav() {
    const list = h("div", { class: "tabs admin-subnav__list" }, NAV_ADMIN.map(function (it) {
      return h("a", { class: "tab", href: href(it.route), "data-nav": it.id, "data-focus-key": "subnav-" + it.id }, icon(it.icon, 16), h("span", null, t(it.label)));
    }));
    const smooth = function () { return motion.reduced() ? "auto" : "smooth"; };
    const step = function (dir) { list.scrollBy({ left: dir * Math.max(120, list.clientWidth * 0.7), behavior: smooth() }); };
    // Pointer-only helpers: keyboard users reach every link with Tab.
    const prev = h("button", { type: "button", class: "admin-subnav__btn admin-subnav__btn--prev", tabindex: "-1", "aria-hidden": "true", onClick: function () { step(-1); } }, icon("chevron-left", 16));
    const next = h("button", { type: "button", class: "admin-subnav__btn admin-subnav__btn--next", tabindex: "-1", "aria-hidden": "true", onClick: function () { step(1); } }, icon("chevron-right", 16));
    const nav = h("nav", { class: "admin-subnav", "aria-label": t("a11y.adminNav") }, h("div", { class: "admin-subnav__inner" }, prev, list, next));
    function sync() {
      const max = list.scrollWidth - list.clientWidth;
      nav.classList.toggle("has-start", list.scrollLeft > 2);
      nav.classList.toggle("has-end", max - list.scrollLeft > 2);
    }
    list.addEventListener("scroll", sync, { passive: true });
    nav.syncOverflow = function () {
      const cur = list.querySelector('[aria-current="page"]');
      if (cur && list.clientWidth) {
        const l = cur.offsetLeft, r = l + cur.offsetWidth;
        if (l < list.scrollLeft || r > list.scrollLeft + list.clientWidth) list.scrollLeft = Math.max(0, l - 32);
      }
      sync();
    };
    if (window.ResizeObserver) new window.ResizeObserver(function () { nav.syncOverflow(); }).observe(list);
    return nav;
  }

  // ----- Notifications and user menu -----
  function readIds() { return store.get("notif-read", []); }
  function isRead(n) { return n.read || readIds().indexOf(n.id) >= 0; }
  function unreadCount() { return (AVX.notifications || []).filter(function (n) { return !isRead(n); }).length; }
  const NOTIF_ICON = { rank: "trending-up", release: "package", digest: "book-open", key: "key", security: "shield", source: "rss", system: "info" };
  function openNotifications(anchor) {
    const list = h("div", { class: "list" });
    const items = (AVX.notifications || []).slice(0, 6);
    function paint() {
      list.replaceChildren.apply(list, items.map(function (n) {
        const unread = !isRead(n);
        return h("a", { class: "list-item", href: href(n.route), onClick: function () { markRead([n.id]); if (pop) pop.close(false); } },
          h("span", { class: "t-muted" }, icon(NOTIF_ICON[n.type] || "bell", 18)),
          h("span", { class: "list-item__main" },
            h("span", { class: "list-item__title", style: { whiteSpace: "normal" } }, loc(n.title)),
            h("span", { class: "list-item__meta" }, fmt.relative(n.at))),
          unread ? h("span", { class: "list-item__end" }, h("span", { class: "badge badge--brand badge--dot" }, t("notif.new"))) : null);
      }));
    }
    paint();
    const body = h("div", null,
      h("div", { class: "popover__header" },
        h("span", { class: "popover__title", id: "notif-title" }, t("notif.title")),
        button({ label: t("notif.markAll"), variant: "ghost", size: "sm", onClick: function () { markRead((AVX.notifications || []).map(function (n) { return n.id; })); paint(); toast(t("notif.allRead"), { tone: "pos" }); } })),
      items.length ? h("div", { class: "popover__body" }, list) : empty({ icon: "inbox", title: t("notif.empty") }),
      h("div", { class: "popover__footer" }, button({ label: t("notif.viewAll"), variant: "ghost", size: "sm", href: href("notifications"), onClick: function () { if (pop) pop.close(false); } })));
    const pop = popover(anchor, body, { label: t("notif.title"), placement: "bottom-end", onClose: function () { rebuildBell(); } });
  }
  function markRead(ids) {
    const set = readIds();
    ids.forEach(function (id) { if (set.indexOf(id) < 0) set.push(id); });
    store.set("notif-read", set);
  }
  function rebuildBell() {
    const bell = layoutEl && layoutEl.querySelector(".bell");
    if (!bell) return;
    const unread = unreadCount();
    bell.classList.toggle("icon-dot", unread > 0);
    const label = unread ? t("a11y.notificationsUnread", { count: unread }) : t("a11y.notifications");
    bell.setAttribute("aria-label", label);
    bell.setAttribute("data-tooltip", label);
  }
  function openUserMenu(anchor) {
    const user = session.user;
    if (!user) return;
    const header = h("div", { class: "menu-header" },
      h("div", { class: "cluster", style: { "--gap": "10px", flexWrap: "nowrap" } }, avatar(user, "lg"),
        h("div", { style: { minWidth: "0" } },
          h("div", { class: "t-strong t-truncate" }, user.name),
          h("div", { class: "t-caption t-truncate" }, user.email))),
      h("div", { class: "cluster", style: { "--gap": "6px", marginTop: "8px" } },
        badge(t("role." + state.role), state.role === "admin" ? "brand" : null),
        badge(t("user.via", { provider: t("provider." + user.provider) }), null, { icon: user.provider === "github" ? "github" : user.provider === "google" ? "google" : "mail" })));
    const items = [{ node: header }, { separator: true }].concat(NAV_ACCOUNT.map(function (it) {
      return { label: t(it.label), icon: it.icon, run: function () { navigate(it.route); } };
    }));
    if (state.role === "admin") items.push({ separator: true }, { label: t("nav.admin"), icon: "shield", run: function () { navigate("admin"); } });
    items.push({ separator: true }, { label: t("user.signOut"), icon: "log-out", tone: "danger", run: function () { session.signOut(); } });
    menu(anchor, items, { placement: "bottom-end", label: t("a11y.userMenu") });
  }

  // ----- Prototype control -----
  // Below 768px the control lives in its own strip (bottom padding on the page
  // keeps that strip clear of content) and always starts collapsed.
  const mqPhone = window.matchMedia ? window.matchMedia("(max-width: 767px)") : null;
  function isPhone() { return !!(mqPhone && mqPhone.matches); }
  function buildProto() {
    const wrap = h("div", { class: "proto" });
    function setOpen(open) {
      state.protoOpen = open;
      store.set("proto-open", open);
      withOwner(CHROME, paint);
      pruneChrome();
    }
    function paint() {
      wrap.replaceChildren();
      wrap.classList.toggle("is-open", state.protoOpen);
      const pill = h("button", { type: "button", class: "proto__pill", "aria-expanded": String(state.protoOpen), "aria-controls": "proto-panel", "aria-label": state.protoOpen ? t("proto.hide") : t("proto.show"), "data-focus-key": "proto-pill",
        onClick: function () {
          setOpen(!state.protoOpen);
          const f = state.protoOpen ? wrap.querySelector("[role=radio][tabindex='0']") : wrap.querySelector(".proto__pill");
          if (f) f.focus();
        } },
        icon("sliders", 14), h("span", { class: "proto__pill-title" }, t("proto.title")), h("span", { class: "proto__role" }, t("role." + state.role)));
      if (!state.protoOpen) { wrap.appendChild(pill); return; }
      const roleSeg = segmented({
        label: t("proto.role"), value: state.role, focusKey: "proto-role",
        options: [{ value: "guest", label: t("role.guest") }, { value: "member", label: t("role.member") }, { value: "admin", label: t("role.admin") }],
        onChange: function (v) { session.setRole(v); toast(t("proto.roleChanged", { role: t("role." + v) })); }
      });
      const sys = motion.system();
      const motionSwitch = switchControl({
        label: t("proto.motion"), help: sys ? t("proto.motionSystem") : null,
        checked: motion.reduced(), disabled: sys, focusKey: "proto-motion",
        onChange: function (v) { motion.set(v); }
      });
      const panel = h("div", { class: "proto__panel glass", id: "proto-panel", role: "group", "aria-labelledby": "proto-title" },
        h("div", { class: "proto__head" },
          h("span", { class: "proto__title", id: "proto-title" }, t("proto.title")),
          iconButton({ icon: "chevron-down", label: t("proto.hide"), size: "sm", focusKey: "proto-hide", onClick: function () { setOpen(false); const p = wrap.querySelector(".proto__pill"); if (p) p.focus(); } })),
        h("div", { class: "field" }, h("span", { class: "field__label", id: "proto-role-label" }, t("proto.role")), roleSeg),
        motionSwitch,
        h("p", { class: "t-caption" }, t("proto.note")),
        button({ label: t("proto.reset"), variant: "secondary", size: "sm", icon: "refresh", focusKey: "proto-reset", onClick: function () {
          confirm({ title: t("proto.reset"), message: t("proto.resetConfirm"), confirmLabel: t("proto.resetAction"), tone: "danger" }).then(function (ok) {
            if (!ok) return;
            store.clearAll();
            state.role = "guest"; state.provider = null; state.rail = false; state.motionPref = "auto"; state.protoOpen = false;
            state.userPatch = {};
            applySingleKey(true);
            applyMotion();
            rebuildChrome();
            navigate("welcome");
            toast(t("proto.resetDone"), { tone: "pos" });
          });
        } }));
      roleSeg.setAttribute("aria-labelledby", "proto-role-label");
      wrap.appendChild(panel);
      // On phones the pill stays in the strip under the open panel.
      if (isPhone()) wrap.appendChild(pill);
      motion.animate(panel, [{ opacity: 0, transform: "translateY(6px) scale(0.98)" }, { opacity: 1, transform: "none" }], { duration: ms("--dur-2") });
    }
    paint();
    return wrap;
  }

  /* ================= System screens ================= */
  function sysShell(content) {
    return h("div", { class: "sys-screen hero-light" },
      h("div", { class: "spread" },
        h("a", { class: "brand", href: href(defaultRoute()), "aria-label": t("app.name") }, brandMark(28), h("span", { class: "brand__word", "aria-hidden": "true" }, "Ariadnev", h("span", null, "Feed"))),
        h("div", { class: "cluster" },
          segmented({ label: t("locale.label"), size: "sm", className: "locale-switch", value: state.locale, options: [{ value: "vi", label: "VI", ariaLabel: t("locale.vi") }, { value: "en", label: "EN", ariaLabel: t("locale.en") }], onChange: function (v) { setLocale(v); } }),
          iconButton({ icon: state.theme === "dark" ? "sun" : "moon", label: state.theme === "dark" ? t("theme.toLight") : t("theme.toDark"), className: "theme-toggle", onClick: function (e) { theme.toggle(e.currentTarget); } }))),
      h("div", { class: "sys-screen__body" }, content),
      h("p", { class: "sys-screen__foot" }, t("proto.note")));
  }
  function systemDef(kind, err) {
    const defs = {
      "not-found": {
        titleKey: "sys.notFound.title",
        render: function (ctx) {
          return sysShell([
            h("h1", { class: "t-h1" }, t("sys.notFound.title")),
            h("p", { class: "t-lead" }, t("sys.notFound.text", { route: ctx.name || "" })),
            h("p", { class: "sys-screen__code" }, t("sys.code", { code: "404" })),
            h("div", { class: "sys-screen__actions" },
              button({ label: t("sys.goHome"), variant: "primary", icon: "home", href: href(defaultRoute()) }),
              button({ label: t("sys.openPalette"), variant: "secondary", icon: "search", onClick: function () { openPalette(); } }))
          ]);
        }
      },
      "forbidden": {
        titleKey: "sys.forbidden.title",
        render: function (ctx) {
          const guest = state.role === "guest";
          return sysShell([
            h("h1", { class: "t-h1" }, t("sys.forbidden.title")),
            h("p", { class: "t-lead" }, t("sys.forbidden.text")),
            h("p", { class: "sys-screen__code" }, t("sys.code", { code: "403" })),
            h("div", { class: "sys-screen__actions" },
              guest
                ? button({ label: t("top.signIn"), variant: "primary", icon: "log-in", href: href(SIGN_IN, { "return": ctx.name }) })
                : button({ label: t("sys.goHome"), variant: "primary", icon: "home", href: href(defaultRoute()) }),
              button({ label: t("sys.back"), variant: "secondary", icon: "arrow-left", onClick: function () { history.back(); } }))
          ]);
        }
      },
      "error": {
        titleKey: "sys.error.title",
        render: function () {
          const detail = err ? String(err && err.stack ? err.stack : err) : "";
          return sysShell([
            h("h1", { class: "t-h1" }, t("sys.error.title")),
            h("p", { class: "t-lead" }, t("sys.error.text")),
            h("p", { class: "sys-screen__code" }, t("sys.error.code")),
            h("div", { class: "sys-screen__actions" },
              button({ label: t("sys.retry"), variant: "primary", icon: "refresh", onClick: function () { resolve({ noTransition: true }); } }),
              button({ label: t("sys.goHome"), variant: "secondary", icon: "home", href: href(defaultRoute()) })),
            detail ? h("details", { class: "sys-screen__details" }, h("summary", null, t("sys.error.details")), codeBlock(detail, { copy: true })) : null
          ]);
        }
      }
    };
    // A screen module may replace a system screen; its render receives (ctx, err).
    const o = systemOverrides[kind];
    const d = o ? { titleKey: o.titleKey || defs[kind].titleKey, render: function (ctx) { return o.render(ctx, err); } } : defs[kind];
    return { id: "sys-" + kind, match: "sys-" + kind, layout: "bare", access: "any", titleKey: d.titleKey, render: d.render, system: true };
  }
  const systemOverrides = {};
  // Replace the built-in "not-found", "forbidden" or "error" screen. def = { titleKey?, render(ctx, err) -> Node }.
  function systemScreen(kind, def) {
    if (kind !== "not-found" && kind !== "forbidden" && kind !== "error") throw new Error("Unknown system screen: " + kind);
    systemOverrides[kind] = def;
  }
  // A planned route whose screen has not registered yet: the page is opening (its
  // registration re-resolves the route). If it has not arrived within 6 s, the route
  // shows the error screen with Retry instead.
  const OPENING_WAIT = 6000;
  const overdue = {};
  function placeholderDef(plan) {
    return {
      id: plan.id, match: plan.match, prefix: plan.prefix, layout: plan.layout, access: plan.access, titleKey: plan.titleKey,
      placeholder: true,
      render: function (ctx) {
        const entry = current;
        const timer = setTimeout(function () {
          if (current !== entry) return;
          overdue[plan.id] = true;
          resolve({ keepScroll: true, noTransition: true });
        }, OPENING_WAIT);
        ctx.cleanup(function () { clearTimeout(timer); });
        const title = h("h1", { class: "t-h1" }, t(plan.titleKey));
        const status = h("div", { class: "card card--pad sys-opening", role: "status" },
          h("span", { class: "spinner", "aria-hidden": "true" }), h("span", null, t("sys.opening")));
        if (plan.layout === "bare") return sysShell([title, status]);
        return h("div", { class: "page", "aria-busy": "true" }, h("div", { class: "page-header" }, title), status);
      }
    };
  }
  // A lazy module that failed to load, or a screen that never registered: say so,
  // inside the usual layout so navigation stays, with Retry (clears the failure and
  // loads it again). The next navigation into the area retries on its own (findRoute).
  function failedDef(plan, mod) {
    return {
      id: plan.id, match: plan.match, prefix: plan.prefix, layout: plan.layout, access: plan.access, titleKey: plan.titleKey,
      failed: true,
      render: function () {
        const retry = function () {
          if (current) current.initial = false;
          delete overdue[plan.id];
          if (mod) retryModule(mod);
          resolve({ keepScroll: true, noTransition: true });
          if (focusLost()) focusHeading();
        };
        const block = h("div", { class: "card", role: "alert" }, empty({
          icon: "alert-triangle",
          headingLevel: "h2",
          title: t("sys.moduleFailed.title"),
          text: t("sys.moduleFailed.text", { area: t("area." + ((mod && mod.area) || plan.area)) }),
          actions: [
            button({ label: t("sys.retry"), variant: "primary", icon: "refresh", focusKey: "module-retry", onClick: retry }),
            button({ label: t("sys.goHome"), variant: "ghost", icon: "home", href: href(defaultRoute()) })
          ]
        }));
        const title = h("h1", { class: "t-h1" }, t(plan.titleKey));
        if (plan.layout === "bare") return sysShell([title, block]);
        return h("div", { class: "page" }, h("div", { class: "page-header" }, title), block);
      }
    };
  }
  // Stand-in while a lazy module loads: the page title and a skeleton, never the placeholder.
  function pendingDef(plan) {
    return {
      id: plan.id, match: plan.match, prefix: plan.prefix, layout: plan.layout, access: plan.access, titleKey: plan.titleKey,
      pending: true,
      render: function () {
        const body = h("div", { class: "card card--pad" });
        skeleton(body, "lines:6");
        return h("div", { class: "page", "aria-busy": "true" },
          h("div", { class: "page-header" }, h("h1", { class: "t-h1" }, t(plan.titleKey))),
          body);
      }
    };
  }

  /* ================= Command palette ================= */
  const commandList = [];
  const commands = {
    add: function (cmd) {
      if (!cmd || !cmd.id || typeof cmd.run !== "function") return;
      const i = commandList.findIndex(function (c) { return c.id === cmd.id; });
      if (i >= 0) commandList[i] = cmd; else commandList.push(cmd);
    },
    remove: function (id) { const i = commandList.findIndex(function (c) { return c.id === id; }); if (i >= 0) commandList.splice(i, 1); },
    list: function () { return commandList.slice(); }
  };
  function allowed(access) {
    if (!access || access === "any") return true;
    if (access === "member") return state.role !== "guest";
    if (access === "admin") return state.role === "admin";
    if (access === "guest-only") return state.role === "guest";
    return true;
  }
  function norm(str) {
    return String(str || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
  }
  function fuzzy(q, text) {
    if (!q) return { score: 1, hits: [] };
    const tt = norm(text);
    const idx = tt.indexOf(q);
    if (idx >= 0) {
      const boundary = idx === 0 || /[\s/\-_.]/.test(tt[idx - 1]);
      const hits = [];
      for (let i = idx; i < idx + q.length; i++) hits.push(i);
      return { score: 200 - idx + (boundary ? 60 : 0) - tt.length * 0.1, hits: hits };
    }
    if (q.replace(/\s/g, "").length < 3) return null;
    let ti = 0, score = 0, streak = 0;
    const hits = [];
    for (let k = 0; k < q.length; k++) {
      const ch = q[k];
      if (ch === " ") continue;
      const f = tt.indexOf(ch, ti);
      if (f < 0) return null;
      streak = f === ti ? streak + 1 : 0;
      score += 1 + streak * 2 + ((f === 0 || /[\s/\-_.]/.test(tt[f - 1])) ? 4 : 0);
      hits.push(f);
      ti = f + 1;
    }
    return { score: score, hits: hits };
  }
  function highlight(text, hits) {
    if (!hits || !hits.length) return [text];
    // hits index into the normalised string; NFD-stripping keeps one char per base char for Latin text.
    const set = {};
    hits.forEach(function (i) { set[i] = true; });
    const chars = Array.from(text);
    const nodes = [];
    let buf = "", inMark = false;
    chars.forEach(function (c, i) {
      const m = !!set[i];
      if (m !== inMark) { if (buf) nodes.push(inMark ? h("mark", null, buf) : buf); buf = ""; inMark = m; }
      buf += c;
    });
    if (buf) nodes.push(inMark ? h("mark", null, buf) : buf);
    return nodes;
  }
  // Steps inside a flow; reachable from the flow itself, never from the palette.
  const FLOW_INTERNAL = ["check-email", "reset-password", "forgot-password"];
  const PROTOTYPE_PAGES = ["kit"];
  // The empty palette: main pages per role and the core commands.
  const PALETTE_MAIN = {
    guest: ["welcome", "rankings", "feed", "digest", "sign-in"],
    member: ["home", "rankings", "feed", "digest", "saved", "collections"],
    admin: ["home", "rankings", "feed", "digest", "saved", "admin"]
  };
  const PALETTE_COMMANDS = ["theme", "locale", "shortcuts", "motion", "sign-out"];
  function rememberRecent(entry) {
    const list = store.get("palette-recent", []).filter(function (r) {
      const sameRoute = (r.type === "route" || r.type === "page") && entry.type === "route" && r.id === entry.id;
      return !sameRoute && !(r.type === entry.type && r.id === entry.id);
    });
    list.unshift(entry);
    store.set("palette-recent", list.slice(0, 12));
  }
  // Every screen a person opens counts as recent, except stand-ins and flow steps.
  function rememberRoute(def, info) {
    if (!def || def.system || def.placeholder || def.pending || !info || !info.name) return;
    if (FLOW_INTERNAL.indexOf(def.id) >= 0 || def.access === "guest-only") return;
    rememberRecent({ type: "route", id: info.name });
  }
  function listable(d) {
    if (!d || !d.titleKey || FLOW_INTERNAL.indexOf(d.id) >= 0) return false;
    if (d.id === "welcome" && state.role !== "guest") return false;
    if (d.access === "guest-only" && state.role !== "guest") return false;
    return allowed(d.access) && i18n.has(d.titleKey);
  }
  function pageItem(d, name) {
    const id = name || d.id;
    return { type: "page", id: id, label: t(d.titleKey), sub: "#" + id, icon: d.icon || "arrow-right", group: PROTOTYPE_PAGES.indexOf(d.id) >= 0 ? "prototype" : null, run: function () { navigate(id); } };
  }
  function paletteSources() {
    const pages = [];
    const seen = {};
    registry.concat(PLAN).forEach(function (d) {
      if (d.prefix || seen[d.id]) return;
      seen[d.id] = true;
      if (!listable(d)) return;
      pages.push(pageItem(d));
    });
    const repos = (AV.repos || []).map(function (r) {
      return { type: "repo", id: r.id, label: r.id, sub: loc(r.description), icon: "git-branch", mono: true,
        end: t("palette.stars", { n: fmt.compact(r.stars) }), keywords: (r.topics || []).join(" ") + " " + r.language,
        run: function () { navigate("repo-" + repoSlug(r.id)); } };
    });
    const news = (AV.news || []).map(function (n) {
      return { type: "news", id: n.id, label: n.title, lang: n.lang, sub: (n.feed || t("src." + n.source)) + " · " + fmt.minutesAgo(n.minutesAgo), icon: "newspaper",
        keywords: n.topic + " " + (n.domain || ""), run: function () { navigate("feed", { item: n.id }); } };
    });
    const cmds = commandList.filter(function (c) { return allowed(c.access); }).map(function (c) {
      return { type: "command", id: c.id, label: c.labelKey ? t(c.labelKey) : c.label, sub: c.subKey ? t(c.subKey) : null, icon: c.icon || "command", keywords: c.keywords || "", kbd: c.kbd, run: c.run };
    });
    return { pages: pages, repos: repos, news: news, commands: cmds };
  }
  let paletteEl = null;
  function openPalette(initial) {
    if (paletteEl && paletteEl.open) { paletteEl.querySelector("input").focus(); return; }
    hideTip();
    if (openMenu) openMenu.close(false);
    if (openPopover) openPopover.close(false);
    // Closing returns focus to the opener or its re-rendered equivalent (a live update may rebuild it), else the h1.
    const memo = focusMemo(doc.activeElement);
    const src = paletteSources();
    const listId = "av-palette-list";
    const input = h("input", {
      class: "palette__input", type: "text", role: "combobox", "aria-expanded": "true", "aria-controls": listId,
      "aria-autocomplete": "list", "aria-label": t("palette.label"), placeholder: t("palette.placeholder"), autocomplete: "off", spellcheck: "false"
    });
    const results = h("div", { class: "palette__results", id: listId, role: "listbox", "aria-label": t("palette.label") });
    const footer = h("div", { class: "palette__footer", "aria-hidden": "true" },
      h("span", { class: "kbd-combo" }, kbdNode(["up", "down"]), t("palette.navigate")),
      h("span", { class: "kbd-combo" }, kbdNode(["enter"]), t("palette.open")),
      h("span", { class: "kbd-combo" }, kbdNode(["Esc"]), t("palette.close")));
    const d = h("dialog", { class: "palette", "aria-label": t("palette.label") },
      h("div", { class: "palette__search" }, icon("search", 18), input, kbdNode(["Esc"])),
      results, footer);
    let flat = [], active = 0;
    const mainPages = src.pages.filter(function (p) { return p.group !== "prototype"; });
    const protoPages = src.pages.filter(function (p) { return p.group === "prototype"; });
    function recent() {
      const all = { repo: src.repos, news: src.news, command: src.commands };
      const here = current && current.info ? current.info.name : null;
      const seen = {};
      return store.get("palette-recent", []).map(function (r) {
        if (r.type === "route" || r.type === "page") {
          if (r.id === here) return null;
          const page = src.pages.find(function (x) { return x.id === r.id; });
          if (page) return page;
          if (/^repo-/.test(r.id)) {
            const repo = repoBySlug(r.id.slice(5));
            return repo ? src.repos.find(function (x) { return x.id === repo.id; }) : null;
          }
          const found = lookup(registry, r.id);
          return found && listable(found.def) ? pageItem(found.def, r.id) : null;
        }
        return (all[r.type] || []).find(function (x) { return x.id === r.id; }) || null;
      }).filter(function (it) {
        if (!it || seen[it.type + ":" + it.id]) return false;
        seen[it.type + ":" + it.id] = true;
        return true;
      }).slice(0, 5);
    }
    function run(item) {
      // Page picks are recorded by the route change itself.
      if (item.type !== "page") rememberRecent({ type: item.type, id: item.id });
      close();
      setTimeout(function () { item.run(); }, 0);
    }
    function render() {
      const q = norm(input.value.trim());
      const groups = [];
      const plain = function (it) { return { it: it, hits: [] }; };
      function rank(list, limit) {
        return list.map(function (it) {
          const a = fuzzy(q, it.label);
          const b = q ? fuzzy(q, (it.keywords || "") + " " + (it.sub || "")) : null;
          const sc = a ? a.score : (b ? b.score * 0.6 : null);
          return sc == null ? null : { it: it, score: sc, hits: a ? a.hits : [] };
        }).filter(Boolean).sort(function (x, y) { return y.score - x.score; }).slice(0, limit);
      }
      if (!q) {
        // A short start list, not everything: typing searches the rest.
        const rec = recent();
        const inRecent = function (it) { return rec.some(function (r) { return r.type === it.type && r.id === it.id; }); };
        const main = (PALETTE_MAIN[state.role] || []).map(function (id) { return mainPages.find(function (p) { return p.id === id; }); })
          .filter(function (it) { return it && !inRecent(it) && !(current && current.info && current.info.name === it.id); });
        const cmds = PALETTE_COMMANDS.map(function (id) { return src.commands.find(function (c) { return c.id === id; }); })
          .filter(function (it) { return it && !inRecent(it); }).slice(0, 5);
        if (rec.length) groups.push({ key: "palette.recent", items: rec.map(plain) });
        groups.push({ key: "palette.pages", items: main.map(plain) });
        groups.push({ key: "palette.commands", items: cmds.map(plain) });
        groups.push({ key: "palette.prototype", items: protoPages.filter(function (it) { return !inRecent(it); }).map(plain) });
      } else {
        groups.push({ key: "palette.pages", items: rank(mainPages, 5) });
        groups.push({ key: "palette.repos", items: rank(src.repos, 6) });
        groups.push({ key: "palette.news", items: rank(src.news, 5) });
        groups.push({ key: "palette.commands", items: rank(src.commands, 5) });
        groups.sort(function (a, b) { return (b.items[0] ? b.items[0].score : -1) - (a.items[0] ? a.items[0].score : -1); });
        groups.push({ key: "palette.prototype", items: rank(protoPages, 2) });
      }
      flat = [];
      results.replaceChildren();
      groups.filter(function (g) { return g.items.length; }).forEach(function (g, gi) {
        const gid = "pg-" + gi;
        const grp = h("div", { class: "palette__group", role: "group", "aria-labelledby": gid },
          h("div", { class: "palette__group-label", id: gid }, t(g.key)));
        g.items.forEach(function (r) {
          const idx = flat.length;
          const opt = h("div", { class: "palette__item", role: "option", id: "po-" + idx, "aria-selected": "false" },
            icon(r.it.icon, 18),
            h("span", { class: "palette__item-main" },
              h("span", { class: "palette__item-label" + (r.it.mono ? " t-repo" : ""), lang: r.it.lang || null }, highlight(r.it.label, r.hits)),
              r.it.sub ? h("span", { class: "palette__item-sub" }, r.it.sub) : null),
            r.it.end ? h("span", { class: "palette__item-end t-num" }, r.it.end) : null,
            r.it.kbd ? kbdNode(r.it.kbd) : null);
          opt.addEventListener("pointermove", function () { if (active !== idx) setActive(idx, false); });
          opt.addEventListener("click", function () { run(r.it); });
          grp.appendChild(opt);
          flat.push({ el: opt, item: r.it });
        });
        results.appendChild(grp);
      });
      if (!flat.length) {
        results.appendChild(h("div", { class: "palette__empty" },
          h("strong", null, t("palette.empty", { q: input.value.trim() })),
          h("span", { class: "t-sm t-muted" }, t("palette.emptyHint"))));
      }
      setActive(0, true);
    }
    function setActive(i, scroll) {
      if (!flat.length) { input.removeAttribute("aria-activedescendant"); return; }
      active = (i + flat.length) % flat.length;
      flat.forEach(function (f, k) { f.el.setAttribute("aria-selected", String(k === active)); });
      input.setAttribute("aria-activedescendant", flat[active].el.id);
      if (scroll) flat[active].el.scrollIntoView({ block: "nearest" });
    }
    input.addEventListener("input", render);
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); setActive(active + 1, true); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setActive(active - 1, true); }
      else if (e.key === "Enter") { e.preventDefault(); if (flat[active]) run(flat[active].item); }
      else if (e.key === "Home" && e.ctrlKey) { e.preventDefault(); setActive(0, true); }
    });
    function close() {
      if (!d.isConnected) return;
      popModal(d);
      try { d.close(); } catch (e) { /* closed */ }
      d.remove();
      paletteEl = null;
      restoreFocus(memo, true);
    }
    d.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
    d.addEventListener("click", function (e) {
      if (e.target !== d) return;
      const r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
    });
    doc.body.appendChild(d);
    d.showModal();
    pushModal(d);
    paletteEl = d;
    motion.animate(d, [{ opacity: 0, transform: "translateY(-6px) scale(0.98)" }, { opacity: 1, transform: "none" }], { duration: ms("--dur-2") });
    if (initial) input.value = initial;
    render();
    input.focus();
  }

  function shortcutsDialog() {
    const row = function (keys, labelKey) {
      return h("div", { class: "spread", style: { padding: "8px 0", borderBottom: "1px solid var(--line-1)" } },
        h("span", { style: { color: "var(--fg)" } }, t(labelKey)), kbdNode(keys));
    };
    const thenRow = function (key, labelKey) {
      return h("div", { class: "spread", style: { padding: "8px 0", borderBottom: "1px solid var(--line-1)" } },
        h("span", { style: { color: "var(--fg)" } }, t(labelKey)),
        h("span", { class: "kbd-combo" }, h("kbd", { class: "kbd" }, "G"), t("shortcuts.then"), h("kbd", { class: "kbd" }, key)));
    };
    const singleRows = h("div", null,
      h("section", null, h("h3", { class: "t-label t-muted", style: { marginBottom: "4px" } }, t("shortcuts.navigation")),
        thenRow("H", "shortcuts.goHome"), thenRow("R", "shortcuts.goRankings"), thenRow("F", "shortcuts.goFeed"), thenRow("D", "shortcuts.goDigest"), thenRow("S", "shortcuts.goSearch")));
    const singleGeneral = [row(["/"], "shortcuts.search"), row(["?"], "shortcuts.help")];
    function sync() {
      singleRows.hidden = !state.singleKey;
      singleGeneral.forEach(function (r) { r.hidden = !state.singleKey; });
    }
    const toggle = switchControl({ label: t("shortcuts.singleKey"), help: t("shortcuts.singleKeyHelp"), checked: state.singleKey,
      onChange: function (v) { shortcuts.setSingleKey(v); sync(); } });
    sync();
    dialog({
      title: t("shortcuts.title"),
      body: h("div", { class: "stack", style: { "--gap": "var(--sp-5)" } },
        toggle,
        h("section", null, h("h3", { class: "t-label t-muted", style: { marginBottom: "4px" } }, t("shortcuts.general")),
          row(["mod", "K"], "shortcuts.palette"), singleGeneral, row(["Esc"], "shortcuts.close")),
        singleRows),
      actions: [{ label: t("ui.close"), variant: "secondary", value: null, autofocus: true }]
    });
  }

  // Single-character shortcuts can be turned off (WCAG 2.1.4); Ctrl/Cmd+K always works.
  // One dispatcher owns them. "g" sequences are read in the capture phase, before any
  // screen handler: a completed sequence never reaches the page, and pending() tells
  // screen handlers to stand aside while a sequence waits or ends.
  const G_WINDOW = 1200;
  const G_TARGETS = { h: "home", r: "rankings", f: "feed", d: "digest", s: "search" };
  let gPending = 0; // when the "g" of a waiting sequence was pressed
  let gEnded = null; // the key event that ended a sequence, while it is dispatched
  // Every change of the setting goes through here, so the "shortcuts" event always fires.
  function applySingleKey(v) {
    if (v === state.singleKey) return;
    state.singleKey = v;
    gPending = 0;
    doc.querySelectorAll(".search-trigger").forEach(function (b) { b.setAttribute("aria-keyshortcuts", shortcutKeys()); });
    emit("shortcuts", v);
  }
  const shortcuts = {
    singleKey: function () { return state.singleKey; },
    setSingleKey: function (on) {
      const v = !!on;
      if (v === state.singleKey) return;
      store.set("shortcuts-single", v);
      applySingleKey(v);
    },
    pending: function () { return gEnded !== null || (gPending > 0 && Date.now() - gPending < G_WINDOW); }
  };
  function bindShortcuts() {
    window.addEventListener("keydown", function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing || !state.singleKey || typeof e.key !== "string") return;
      if (isEditable(e.target) || doc.querySelector("dialog[open]")) return;
      const waiting = gPending > 0 && Date.now() - gPending < G_WINDOW;
      // Shift (for "G" or "S") and other modifier presses leave a sequence waiting.
      if (e.key.length !== 1) { if (waiting && !/^(Shift|CapsLock)$/.test(e.key)) gPending = 0; return; }
      if (waiting && e.key !== "/" && e.key !== "?") {
        gPending = 0;
        gEnded = e;
        setTimeout(function () { if (gEnded === e) gEnded = null; }, 0);
        const target = G_TARGETS[e.key.toLowerCase()];
        if (target) {
          e.preventDefault();
          e.stopImmediatePropagation();
          navigate(target === "home" ? defaultRoute() : target);
        }
        return;
      }
      gPending = (e.key === "g" || e.key === "G") && !e.repeat ? Date.now() : 0;
    }, true);
    doc.addEventListener("keydown", function (e) {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && (e.key === "k" || e.key === "K")) { e.preventDefault(); openPalette(); return; }
      if (e.defaultPrevented || mod || e.altKey || !state.singleKey) return;
      if (isEditable(e.target) || doc.querySelector("dialog[open]")) return;
      if (e.key === "/") { e.preventDefault(); openPalette(); return; }
      if (e.key === "?") { e.preventDefault(); shortcutsDialog(); }
    });
    // The setting is shared by every open tab of the prototype.
    window.addEventListener("storage", function (e) {
      if (e.key !== PREFIX + "shortcuts-single" && e.key !== null) return;
      applySingleKey(store.get("shortcuts-single", true) !== false);
    });
  }

  function builtinCommands() {
    commands.add({ id: "theme", labelKey: "cmd.toggleTheme", icon: "sun", keywords: "dark light theme toi sang", run: function () { theme.toggle(doc.querySelector(".theme-toggle")); } });
    commands.add({ id: "locale", labelKey: "cmd.switchLocale", icon: "language", keywords: "language vietnamese english ngon ngu", run: function () { setLocale(state.locale === "vi" ? "en" : "vi"); } });
    commands.add({ id: "motion", labelKey: "cmd.reduceMotion", icon: "pause", keywords: "motion animation reduce chuyen dong", run: function () { motion.set(!motion.reduced()); toast(t(motion.reduced() ? "cmd.motionOn" : "cmd.motionOff")); } });
    commands.add({ id: "shortcuts", labelKey: "cmd.shortcuts", icon: "keyboard", keywords: "keyboard help phim tat single key mot phim", run: shortcutsDialog });
    commands.add({ id: "rail", labelKey: "cmd.toggleSidebar", icon: "panel-left", keywords: "sidebar rail collapse thanh ben", run: toggleRail });
    commands.add({ id: "sign-in", labelKey: "cmd.signIn", icon: "log-in", access: "guest-only", keywords: "login dang nhap", run: function () { navigate(SIGN_IN); } });
    commands.add({ id: "sign-out", labelKey: "cmd.signOut", icon: "log-out", access: "member", keywords: "logout dang xuat", run: function () { session.signOut(); } });
  }

  /* ================= Locale ================= */
  // Rebuilds the chrome and the screen in the new language; focus stays on the
  // equivalent control (the locale switch keeps its data-focus-key).
  function setLocale(next) {
    if (next !== "vi" && next !== "en") return;
    if (next === state.locale) return;
    state.locale = next;
    html.setAttribute("lang", next);
    store.set("locale", next);
    if (toastStack) toastStack.setAttribute("aria-label", t("a11y.toasts"));
    const memo = focusMemo(doc.activeElement);
    stopFocusFollow();
    rebuildChrome();
    if (current) {
      rerender();
      afterShow(true);
    }
    emit("locale", next);
    // The equivalent control may only appear after the screen's first or async load:
    // wait on the h1 (never <body>) and restore it when it arrives.
    if (memo && !restoreFocus(memo, false)) {
      focusFallback();
      followFocus(memo);
    }
  }

  /* ================= Charts ================= */
  const charts = (function () {
    // Cyan, amber, violet, then neutral: lime and rose mean change, so they never
    // identify a series. The neutral series is told apart by a dash and its label.
    const ORDER = [1, 3, 5, 0];
    const DASH = "6 6";
    let uid = 0;
    function seriesColor(i) { return "var(--data-" + ORDER[i % ORDER.length] + ")"; }
    function cssColor(c, i) {
      if (c == null) return seriesColor(i);
      if (typeof c === "number" || /^[0-5]$/.test(String(c))) return "var(--data-" + c + ")";
      return c;
    }
    function paletteIndex(c, i) {
      if (c == null) return ORDER[i % ORDER.length];
      return typeof c === "number" || /^[0-5]$/.test(String(c)) ? +c : null;
    }
    function swatchStyle(sr) {
      return { background: sr.dash ? "linear-gradient(90deg, " + sr.color + " 0 36%, transparent 36% 64%, " + sr.color + " 64%)" : sr.color };
    }
    function normalize(list, colors) {
      const many = (list || []).length > 1;
      return (list || []).map(function (sr, i) {
        if (Array.isArray(sr)) sr = { name: String(i + 1), values: sr };
        const c = sr.color != null ? sr.color : (colors && colors[i]);
        return { name: sr.name || String(i + 1), values: sr.values || [], color: cssColor(c, i),
          dash: sr.dash != null ? !!sr.dash : (many && paletteIndex(c, i) === 0) };
      });
    }
    function niceTicks(min, max, count) {
      if (!isFinite(min) || !isFinite(max)) { min = 0; max = 1; }
      if (min === max) { max = min + 1; }
      const raw = (max - min) / Math.max(1, count);
      const mag = Math.pow(10, Math.floor(Math.log10(raw)));
      const nrm = raw / mag;
      const step = (nrm <= 1 ? 1 : nrm <= 2 ? 2 : nrm <= 2.5 ? 2.5 : nrm <= 5 ? 5 : 10) * mag;
      const lo = Math.floor(min / step) * step;
      const hi = Math.ceil(max / step) * step;
      const ticks = [];
      for (let v = lo; v <= hi + step * 0.5; v += step) ticks.push(+v.toFixed(10));
      return { ticks: ticks, lo: lo, hi: hi };
    }
    // The observer is adopted by the screen that builds the chart and disconnected when it is left.
    function observeWidth(el, cb) {
      let last = 0, frame = 0;
      if (!window.ResizeObserver) return;
      // Redraw in the next frame, not inside the observer callback, so a redraw that
      // changes layout never triggers a "ResizeObserver loop" warning.
      const ro = new window.ResizeObserver(function (entries) {
        const w = Math.round(entries[0].contentRect.width);
        if (!(w > 0 && Math.abs(w - last) > 1)) return;
        last = w;
        if (frame) cancelAnimationFrame(frame);
        frame = requestAnimationFrame(function () { frame = 0; if (el.isConnected) cb(w); });
      });
      ro.observe(el);
    }
    function srTable(caption, headers, rows) {
      // Wrapped in a div: tables ignore width:1px, so the clip must sit on a block box.
      return h("div", { class: "sr-only" }, h("table", null,
        h("caption", null, caption),
        h("thead", null, h("tr", null, headers.map(function (x) { return h("th", { scope: "col" }, x); }))),
        h("tbody", null, rows.map(function (r) { return h("tr", null, r.map(function (c, i) { return i === 0 ? h("th", { scope: "row" }, c) : h("td", null, c); })); }))));
    }
    function legend(list) {
      return h("div", { class: "chart__legend" }, list.map(function (sr) {
        return h("span", { class: "chart__legend-item" }, h("span", { class: "swatch swatch--line", style: swatchStyle(sr) }), sr.name);
      }));
    }
    function textW(str) { return String(str).length * 7; }
    function xIndexes(n, plotW, minGap) {
      const maxLabels = Math.max(2, Math.floor(plotW / (minGap || 80)));
      const step = Math.max(1, Math.ceil((n - 1) / (maxLabels - 1)));
      const idx = [];
      for (let i = 0; i < n; i += step) idx.push(i);
      if (idx[idx.length - 1] !== n - 1) {
        if ((n - 1) - idx[idx.length - 1] < step * 0.7) idx.pop();
        idx.push(n - 1);
      }
      return idx;
    }

    function sparkline(values, opts) {
      opts = opts || {};
      const w = opts.width || 120, hh = opts.height || 32, pad = 2;
      const c = cssColor(opts.color, 0);
      const vals = values && values.length ? values : [0, 0];
      const min = Math.min.apply(null, vals), max = Math.max.apply(null, vals), span = max - min || 1;
      const pts = vals.map(function (v, i) { return [pad + (i / Math.max(1, vals.length - 1)) * (w - pad * 2), hh - pad - ((v - min) / span) * (hh - pad * 2)]; });
      const d = pts.map(function (p, i) { return (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" ");
      const svg = s("svg", { viewBox: "0 0 " + w + " " + hh, width: w, height: hh, class: "sparkline", role: opts.label ? "img" : null, "aria-label": opts.label || null, "aria-hidden": opts.label ? null : "true", focusable: "false" });
      if (opts.fill !== false) {
        const gid = "avs" + (++uid);
        svg.appendChild(s("defs", null, s("linearGradient", { id: gid, x1: 0, y1: 0, x2: 0, y2: 1 },
          s("stop", { offset: "0", style: "stop-color:" + c + ";stop-opacity:0.22" }),
          s("stop", { offset: "1", style: "stop-color:" + c + ";stop-opacity:0" }))));
        svg.appendChild(s("path", { d: d + " L" + pts[pts.length - 1][0].toFixed(1) + " " + hh + " L" + pts[0][0].toFixed(1) + " " + hh + " Z", fill: "url(#" + gid + ")" }));
      }
      svg.appendChild(s("path", { d: d, fill: "none", style: "stroke:" + c, "stroke-width": opts.strokeWidth || 1.5, "stroke-linejoin": "round", "stroke-linecap": "round", "vector-effect": "non-scaling-stroke" }));
      if (opts.endDot !== false) svg.appendChild(s("circle", { cx: pts[pts.length - 1][0], cy: pts[pts.length - 1][1], r: 2, style: "fill:" + c }));
      return svg;
    }

    function area(seriesList, opts) {
      opts = Object.assign({ height: 240, yTicks: 4, crosshair: true, zeroBased: true, directLabels: true }, opts || {});
      const list = normalize(seriesList, opts.colors);
      const n = list.length ? list[0].values.length : 0;
      const fmtY = opts.formatY || function (v) { return fmt.compact(v); };
      const fmtV = opts.formatValue || function (v) { return fmt.number(v); };
      const xl = function (i) { return opts.xLabels ? String(opts.xLabels[i]) : fmt.number(i + 1); };
      const title = opts.title || t("a11y.chart");
      const wrap = h("figure", { class: "chart", style: { margin: "0" } });
      if (opts.legend != null ? opts.legend : list.length > 1) wrap.appendChild(legend(list));
      const plot = h("div", { class: "chart__plot", tabindex: opts.crosshair ? "0" : null, role: "group", "aria-label": title + (opts.crosshair ? ". " + t("a11y.chartHint") : "") });
      const tip = h("div", { class: "chart__tip", "aria-hidden": "true" });
      const announcer = h("div", { class: "sr-only", "aria-live": "polite" });
      plot.appendChild(tip);
      wrap.appendChild(plot);
      wrap.appendChild(announcer);
      wrap.appendChild(srTable(title, [t("chart.point")].concat(list.map(function (sr) { return sr.name; })),
        Array.from({ length: n }, function (_, i) { return [xl(i)].concat(list.map(function (sr) { return fmtV(sr.values[i]); })); })));
      let geom = null, active = -1, svgEl = null, cross = null;
      function draw(W) {
        const H = opts.height;
        let min = Infinity, max = -Infinity;
        list.forEach(function (sr) { sr.values.forEach(function (v) { if (v < min) min = v; if (v > max) max = v; }); });
        if (opts.zeroBased) min = Math.min(0, min);
        const nt = niceTicks(min, max, opts.yTicks);
        const yLabels = nt.ticks.map(fmtY);
        const labelW = Math.max.apply(null, yLabels.map(textW)) + 10;
        const direct = opts.directLabels && list.length > 1 && list.length <= 4 && W >= 520;
        // Direct labels get the room their longest name needs (mono repository names run wide), up to a quarter of the chart.
        const directW = direct ? Math.min(Math.max(130, W * 0.25), Math.max.apply(null, list.map(function (sr) { return textW(sr.name); })) + 18) : 0;
        const m = { l: labelW, r: 10 + directW, t: 10, b: 28 };
        const pw = Math.max(20, W - m.l - m.r), ph = Math.max(20, H - m.t - m.b);
        const X = function (i) { return m.l + (n <= 1 ? pw / 2 : (i / (n - 1)) * pw); };
        const Y = function (v) { return m.t + ph - ((v - nt.lo) / (nt.hi - nt.lo)) * ph; };
        const svg = s("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, "aria-hidden": "true", focusable: "false" });
        const defs = s("defs");
        svg.appendChild(defs);
        nt.ticks.forEach(function (v, k) {
          const y = Y(v);
          svg.appendChild(s("line", { class: k === 0 ? "chart__axis" : "chart__grid", x1: m.l, x2: m.l + pw, y1: y, y2: y }));
          svg.appendChild(s("text", { x: m.l - 8, y: y + 4, "text-anchor": "end", class: "chart__num" }, yLabels[k]));
        });
        xIndexes(n, pw, 84).forEach(function (i) {
          const anchor = n > 1 && i === 0 ? "start" : (i === n - 1 && n > 1 ? "end" : "middle");
          svg.appendChild(s("text", { x: X(i), y: H - 8, "text-anchor": anchor }, opts.formatX ? opts.formatX(i) : xl(i)));
        });
        const base = Y(opts.zeroBased ? Math.max(0, nt.lo) : nt.lo);
        const lines = list.map(function (sr) {
          return sr.values.map(function (v, i) { return (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1); }).join(" ");
        });
        if (opts.fill !== false && (opts.zeroBased || opts.fill === true)) {
          list.forEach(function (sr, k) {
            const gid = "ava" + (++uid);
            defs.appendChild(s("linearGradient", { id: gid, x1: 0, y1: 0, x2: 0, y2: 1 },
              s("stop", { offset: "0", style: "stop-color:" + sr.color + ";stop-opacity:" + (list.length > 1 ? 0.12 : 0.22) }),
              s("stop", { offset: "1", style: "stop-color:" + sr.color + ";stop-opacity:0" })));
            svg.appendChild(s("path", { d: lines[k] + " L" + X(n - 1).toFixed(1) + " " + base.toFixed(1) + " L" + X(0).toFixed(1) + " " + base.toFixed(1) + " Z", fill: "url(#" + gid + ")" }));
          });
        }
        list.forEach(function (sr, k) { svg.appendChild(s("path", { class: "chart__line", d: lines[k], style: "stroke:" + sr.color + (sr.dash ? ";stroke-dasharray:" + DASH : "") })); });
        if (direct) {
          const items = list.map(function (sr) { return { sr: sr, y: Y(sr.values[n - 1]) }; }).sort(function (a, b) { return a.y - b.y; });
          for (let i = 1; i < items.length; i++) if (items[i].y - items[i - 1].y < 15) items[i].y = items[i - 1].y + 15;
          items.forEach(function (it) { svg.appendChild(s("text", { x: m.l + pw + 10, y: it.y + 4, class: "chart__direct" }, it.sr.name)); });
        }
        const g = s("g", { style: "opacity:0" });
        const vline = s("line", { class: "chart__cross", y1: m.t, y2: m.t + ph });
        g.appendChild(vline);
        const dots = list.map(function (sr) { const c = s("circle", { r: 4.5, class: "chart__marker", style: "fill:" + sr.color }); g.appendChild(c); return c; });
        svg.appendChild(g);
        geom = { X: X, Y: Y, m: m, pw: pw, W: W };
        cross = { g: g, vline: vline, dots: dots };
        if (svgEl) svgEl.replaceWith(svg); else plot.insertBefore(svg, tip);
        svgEl = svg;
        if (active >= 0) showAt(active);
      }
      function rows(i) { return list.map(function (sr) { return { name: sr.name, color: sr.color, dash: sr.dash, value: sr.values[i], text: fmtV(sr.values[i]) }; }); }
      function showAt(i) {
        if (!geom || !n) return;
        active = clamp(i, 0, n - 1);
        const x = geom.X(active);
        cross.g.style.opacity = "1";
        cross.vline.setAttribute("x1", x); cross.vline.setAttribute("x2", x);
        list.forEach(function (sr, k) { cross.dots[k].setAttribute("cx", x); cross.dots[k].setAttribute("cy", geom.Y(sr.values[active])); });
        const rr = rows(active);
        const custom = opts.tooltip ? opts.tooltip(active, rr) : null;
        tip.replaceChildren(h("div", { class: "chart__tip-title" }, xl(active)),
          custom != null ? (typeof custom === "string" ? h("div", null, custom) : custom) :
            rr.map(function (r) { return h("div", { class: "chart__tip-row" }, h("span", { class: "swatch" + (r.dash ? " swatch--line" : ""), style: swatchStyle(r) }), h("span", null, r.name), h("span", { class: "t-num" }, r.text)); }));
        const tw = tip.offsetWidth || 160;
        let left = x + 14;
        if (left + tw > geom.W) left = x - 14 - tw;
        tip.style.transform = "translate(" + Math.max(0, left) + "px," + geom.m.t + "px)";
        tip.classList.add("is-on");
      }
      function hide() { active = -1; if (cross) cross.g.style.opacity = "0"; tip.classList.remove("is-on"); }
      if (opts.crosshair) {
        const fromEvent = function (e) {
          const r = plot.getBoundingClientRect();
          const x = e.clientX - r.left;
          return Math.round(((x - geom.m.l) / geom.pw) * (n - 1));
        };
        plot.addEventListener("pointermove", function (e) { if (geom) showAt(fromEvent(e)); });
        plot.addEventListener("pointerdown", function (e) { if (geom) showAt(fromEvent(e)); });
        plot.addEventListener("pointerleave", function () { if (doc.activeElement !== plot) hide(); });
        plot.addEventListener("focus", function () { showAt(active >= 0 ? active : n - 1); });
        plot.addEventListener("blur", hide);
        plot.addEventListener("keydown", function (e) {
          let i = active < 0 ? n - 1 : active;
          if (e.key === "ArrowRight") i++;
          else if (e.key === "ArrowLeft") i--;
          else if (e.key === "Home") i = 0;
          else if (e.key === "End") i = n - 1;
          else if (e.key === "Escape") { hide(); return; }
          else return;
          e.preventDefault();
          showAt(i);
          announcer.textContent = xl(active) + ": " + rows(active).map(function (r) { return r.name + " " + r.text; }).join(", ");
        });
      }
      draw(opts.width || 640);
      observeWidth(plot, draw);
      return wrap;
    }

    function bars(data, opts) {
      opts = Object.assign({ orientation: "horizontal", height: 220 }, opts || {});
      const f = opts.format || function (v) { return fmt.number(v); };
      const title = opts.title || t("a11y.chart");
      const max = opts.max || Math.max.apply(null, data.map(function (d) { return d.value; }).concat([1]));
      const wrap = h("figure", { class: "chart", style: { margin: "0" } });
      const table = srTable(title, [t("chart.point"), t("chart.value")], data.map(function (d) { return [d.label, f(d.value)]; }));
      if (opts.orientation === "horizontal") {
        const list = h("div", { class: "hbars", role: "img", "aria-label": title });
        data.forEach(function (d) {
          const col = d.color != null ? " c-" + d.color : "";
          const fill = h("span", { class: "hbar__fill", style: { width: (d.value / max * 100).toFixed(2) + "%" } });
          list.appendChild(h("div", { class: "hbar" + col + (opts.highlight != null && opts.highlight !== d.label ? " is-dim" : ""), "aria-hidden": "true" },
            h("span", { class: "hbar__label", title: d.label }, d.label),
            h("span", { class: "hbar__track" }, fill),
            h("span", { class: "hbar__value" }, f(d.value))));
          motion.animate(fill, [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: ms("--dur-4") });
        });
        wrap.appendChild(list);
        wrap.appendChild(table);
        return wrap;
      }
      const plot = h("div", { class: "chart__plot", role: "img", "aria-label": title });
      const tip = h("div", { class: "chart__tip", "aria-hidden": "true" });
      plot.appendChild(tip);
      wrap.appendChild(plot);
      wrap.appendChild(table);
      let svgEl = null;
      function draw(W) {
        const H = opts.height, n = data.length;
        const nt = niceTicks(0, max, opts.yTicks || 4);
        const yl = nt.ticks.map(function (v) { return fmt.compact(v); });
        const m = { l: Math.max.apply(null, yl.map(textW)) + 10, r: 6, t: 10, b: 28 };
        const pw = Math.max(20, W - m.l - m.r), ph = H - m.t - m.b;
        const band = pw / Math.max(1, n);
        const bw = Math.max(2, Math.min(40, band - Math.max(2, band * 0.28)));
        const Y = function (v) { return m.t + ph - (v / nt.hi) * ph; };
        const svg = s("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, "aria-hidden": "true", focusable: "false" });
        nt.ticks.forEach(function (v, k) {
          const y = Y(v);
          svg.appendChild(s("line", { class: k === 0 ? "chart__axis" : "chart__grid", x1: m.l, x2: m.l + pw, y1: y, y2: y }));
          svg.appendChild(s("text", { x: m.l - 8, y: y + 4, "text-anchor": "end", class: "chart__num" }, yl[k]));
        });
        const shown = xIndexes(n, pw, 56);
        data.forEach(function (d, i) {
          const x = m.l + band * i + (band - bw) / 2;
          const y = Y(d.value), base = Y(0);
          const r = Math.min(4, (base - y) / 2, bw / 2);
          const path = "M" + x + " " + base + "V" + (y + r) + "Q" + x + " " + y + " " + (x + r) + " " + y + "H" + (x + bw - r) + "Q" + (x + bw) + " " + y + " " + (x + bw) + " " + (y + r) + "V" + base + "Z";
          const col = cssColor(d.color != null ? d.color : opts.color, 0);
          const bar = s("path", { d: path, style: "fill:" + col + ";opacity:" + (opts.highlight != null && opts.highlight !== i ? 0.4 : 1) });
          svg.appendChild(bar);
          const hit = s("rect", { x: m.l + band * i, y: m.t, width: band, height: ph, fill: "transparent" });
          hit.addEventListener("pointerenter", function () {
            tip.replaceChildren(h("div", { class: "chart__tip-title" }, d.label), h("div", { class: "chart__tip-row" }, h("span", { class: "t-num" }, f(d.value))));
            const tw = tip.offsetWidth || 100;
            tip.style.transform = "translate(" + clamp(x + bw / 2 - tw / 2, 0, W - tw) + "px," + Math.max(0, y - 52) + "px)";
            tip.classList.add("is-on");
          });
          hit.addEventListener("pointerleave", function () { tip.classList.remove("is-on"); });
          svg.appendChild(hit);
          if (shown.indexOf(i) >= 0) svg.appendChild(s("text", { x: x + bw / 2, y: H - 8, "text-anchor": "middle" }, d.label));
        });
        if (svgEl) svgEl.replaceWith(svg); else plot.insertBefore(svg, tip);
        svgEl = svg;
      }
      draw(opts.width || 560);
      observeWidth(plot, draw);
      return wrap;
    }

    function donut(data, opts) {
      opts = Object.assign({ size: 168, thickness: 20 }, opts || {});
      const f = opts.format || function (v) { return fmt.number(v); };
      const title = opts.title || t("a11y.chart");
      const total = data.reduce(function (a, d) { return a + d.value; }, 0) || 1;
      const S = opts.size, T = opts.thickness, r = (S - T) / 2, C = 2 * Math.PI * r, gap = data.length > 1 ? 2 : 0;
      const svg = s("svg", { viewBox: "0 0 " + S + " " + S, width: S, height: S, "aria-hidden": "true", focusable: "false" });
      const g = s("g", { transform: "rotate(-90 " + S / 2 + " " + S / 2 + ")" });
      g.appendChild(s("circle", { cx: S / 2, cy: S / 2, r: r, fill: "none", style: "stroke:var(--surface-3)", "stroke-width": T }));
      let acc = 0;
      const segs = data.map(function (d, i) {
        const len = (d.value / total) * C;
        const c = cssColor(d.color, i);
        const seg = s("circle", { class: "donut__seg", cx: S / 2, cy: S / 2, r: r, fill: "none", "stroke-width": T, style: "stroke:" + c,
          "stroke-dasharray": Math.max(0, len - gap).toFixed(2) + " " + (C - Math.max(0, len - gap)).toFixed(2), "stroke-dashoffset": (-acc).toFixed(2) });
        acc += len;
        g.appendChild(seg);
        return { seg: seg, color: c, d: d };
      });
      svg.appendChild(g);
      const valueEl = h("span", { class: "donut__value" }, opts.centerValue != null ? opts.centerValue : f(total));
      const labelEl = h("span", { class: "donut__label" }, opts.centerLabel || t("chart.total"));
      const legendEl = h("ul", { class: "donut__legend" });
      function focusSeg(k) {
        segs.forEach(function (x, j) { x.seg.style.opacity = k == null || j === k ? "1" : "0.3"; });
        Array.prototype.forEach.call(legendEl.children, function (li, j) { li.classList.toggle("is-dim", k != null && j !== k); });
        if (k == null) { valueEl.textContent = opts.centerValue != null ? opts.centerValue : f(total); labelEl.textContent = opts.centerLabel || t("chart.total"); }
        else { valueEl.textContent = fmt.percent(segs[k].d.value / total * 100, { digits: 0 }); labelEl.textContent = segs[k].d.label; }
      }
      segs.forEach(function (x, k) {
        const li = h("li", { tabindex: "0" },
          h("span", { class: "swatch", style: { background: x.color } }),
          h("span", { class: "t-truncate" }, x.d.label),
          h("span", { class: "t-num t-secondary" }, f(x.d.value)),
          h("span", { class: "t-num t-muted" }, fmt.percent(x.d.value / total * 100, { digits: 0 })));
        li.addEventListener("pointerenter", function () { focusSeg(k); });
        li.addEventListener("pointerleave", function () { focusSeg(null); });
        li.addEventListener("focus", function () { focusSeg(k); });
        li.addEventListener("blur", function () { focusSeg(null); });
        x.seg.addEventListener("pointerenter", function () { focusSeg(k); });
        x.seg.addEventListener("pointerleave", function () { focusSeg(null); });
        legendEl.appendChild(li);
      });
      return h("figure", { class: "chart donut", style: { margin: "0" } },
        h("div", { class: "donut__figure", role: "img", "aria-label": title }, svg, h("div", { class: "donut__center", "aria-hidden": "true" }, valueEl, labelEl)),
        legendEl,
        srTable(title, [t("chart.point"), t("chart.value")], data.map(function (d) { return [d.label, f(d.value)]; })));
    }

    function heatmap(values, opts) {
      opts = opts || {};
      const f = opts.format || function (v) { return fmt.number(v); };
      const title = opts.title || t("a11y.chart");
      const c = cssColor(opts.color, 0);
      const start = opts.start ? new Date(opts.start) : new Date(now().getTime() - (values.length - 1) * 86400000);
      const startUTC = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate());
      const offset = (new Date(startUTC).getUTCDay() + 6) % 7;
      const n = values.length;
      const weeks = Math.ceil((n + offset) / 7);
      const nz = values.filter(function (v) { return v > 0; }).sort(function (a, b) { return a - b; });
      const q = function (p) { return nz.length ? nz[Math.min(nz.length - 1, Math.floor(p * nz.length))] : 1; };
      const th = [q(0.25), q(0.5), q(0.75)];
      const level = function (v) { return v <= 0 ? 0 : v <= th[0] ? 1 : v <= th[1] ? 2 : v <= th[2] ? 3 : 4; };
      const OP = [0, 0.28, 0.5, 0.75, 1];
      const dayOf = function (i) { return new Date(startUTC + i * 86400000); };
      const plot = h("div", { class: "chart__plot", tabindex: "0", role: "group", "aria-label": title + ". " + t("a11y.chartHint") });
      const tip = h("div", { class: "chart__tip", "aria-hidden": "true" });
      const announcer = h("div", { class: "sr-only", "aria-live": "polite" });
      plot.appendChild(tip);
      let svgEl = null, geom = null, active = -1, marker = null;
      const dateFmt = function (d) { return new Intl.DateTimeFormat(intlLocale(), { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(d); };
      function draw(W) {
        const labelW = 30, top = 20, gapPx = 3;
        const cell = clamp(Math.floor((W - labelW) / weeks) - gapPx, 8, 16);
        const step = cell + gapPx;
        const H = top + 7 * step;
        const svg = s("svg", { viewBox: "0 0 " + Math.max(W, labelW + weeks * step) + " " + H, width: Math.max(W, labelW + weeks * step), height: H, "aria-hidden": "true", focusable: "false" });
        const wdFmt = new Intl.DateTimeFormat(intlLocale(), { weekday: "short", timeZone: "UTC" });
        [0, 2, 4].forEach(function (row) {
          const ref = new Date(Date.UTC(2026, 10, 23 + row));
          svg.appendChild(s("text", { x: 0, y: top + row * step + cell - 1 }, wdFmt.format(ref)));
        });
        const mFmt = new Intl.DateTimeFormat(intlLocale(), { month: "short", timeZone: "UTC" });
        let lastMonth = -1, lastCol = -10;
        for (let col = 0; col < weeks; col++) {
          const firstIdx = Math.max(0, col * 7 - offset);
          const d = dayOf(firstIdx);
          if (d.getUTCMonth() !== lastMonth && col - lastCol >= 3) {
            svg.appendChild(s("text", { x: labelW + col * step, y: 12 }, mFmt.format(d)));
            lastMonth = d.getUTCMonth(); lastCol = col;
          } else if (d.getUTCMonth() !== lastMonth) lastMonth = d.getUTCMonth();
        }
        for (let i = 0; i < n; i++) {
          const pos = i + offset, col = Math.floor(pos / 7), row = pos % 7;
          const lv = level(values[i]);
          svg.appendChild(s("rect", { x: labelW + col * step, y: top + row * step, width: cell, height: cell, rx: 2,
            style: lv ? "fill:" + c + ";fill-opacity:" + OP[lv] : "fill:var(--surface-3)", "data-i": i }));
        }
        marker = s("rect", { width: cell + 2, height: cell + 2, rx: 3, fill: "none", style: "stroke:var(--fg);stroke-width:1.5;opacity:0" });
        svg.appendChild(marker);
        geom = { labelW: labelW, top: top, step: step, cell: cell, W: Math.max(W, labelW + weeks * step) };
        svg.addEventListener("pointermove", function (e) { const i = e.target.getAttribute && e.target.getAttribute("data-i"); if (i != null) showAt(+i); });
        svg.addEventListener("pointerleave", function () { if (doc.activeElement !== plot) hide(); });
        if (svgEl) svgEl.replaceWith(svg); else plot.insertBefore(svg, tip);
        svgEl = svg;
        if (active >= 0) showAt(active);
      }
      function showAt(i) {
        if (!geom) return;
        active = clamp(i, 0, n - 1);
        const pos = active + offset, col = Math.floor(pos / 7), row = pos % 7;
        const x = geom.labelW + col * geom.step, y = geom.top + row * geom.step;
        marker.setAttribute("x", x - 1); marker.setAttribute("y", y - 1); marker.style.opacity = "1";
        const text = dateFmt(dayOf(active)) + ": " + f(values[active]);
        tip.replaceChildren(h("div", { class: "chart__tip-title" }, dateFmt(dayOf(active))), h("div", { class: "chart__tip-row" }, h("span", { class: "t-num" }, f(values[active]))));
        const tw = tip.offsetWidth || 120;
        tip.style.transform = "translate(" + clamp(x - tw / 2, 0, geom.W - tw) + "px," + Math.max(0, y - 56) + "px)";
        tip.classList.add("is-on");
        return text;
      }
      function hide() { active = -1; if (marker) marker.style.opacity = "0"; tip.classList.remove("is-on"); }
      plot.addEventListener("focus", function () { showAt(active >= 0 ? active : n - 1); });
      plot.addEventListener("blur", hide);
      plot.addEventListener("keydown", function (e) {
        let i = active < 0 ? n - 1 : active;
        if (e.key === "ArrowRight") i += 7; else if (e.key === "ArrowLeft") i -= 7;
        else if (e.key === "ArrowDown") i += 1; else if (e.key === "ArrowUp") i -= 1;
        else if (e.key === "Home") i = 0; else if (e.key === "End") i = n - 1;
        else if (e.key === "Escape") { hide(); return; } else return;
        e.preventDefault();
        announcer.textContent = showAt(i);
      });
      const legendRow = h("div", { class: "heatmap__legend", "aria-hidden": "true" }, h("span", null, t("chart.less")),
        OP.map(function (o, k) { return h("i", { style: { background: k ? c : "var(--surface-3)", opacity: k ? String(o) : "1" } }); }),
        h("span", null, t("chart.more")));
      const wrap = h("figure", { class: "chart", style: { margin: "0" } }, plot, legendRow, announcer,
        srTable(title, [t("chart.point"), t("chart.value")], values.map(function (v, i) { return [dateFmt(dayOf(i)), f(v)]; })));
      draw(opts.width || 720);
      observeWidth(plot, draw);
      return wrap;
    }

    function meter(value, opts) {
      opts = Object.assign({ max: 100, thresholds: [0.75, 0.9] }, opts || {});
      const f = opts.format || function (v) { return fmt.number(v); };
      const ratio = opts.max ? clamp(value / opts.max, 0, 1) : 0;
      const tone = ratio >= opts.thresholds[1] ? "neg" : ratio >= opts.thresholds[0] ? "warn" : null;
      const bar = h("div", { class: "progress progress--lg" + (tone ? " progress--" + tone : "") },
        h("div", { class: "progress__bar", style: { "--value": ratio.toFixed(4) } }));
      return h("div", { class: "meter", role: "meter", "aria-valuemin": "0", "aria-valuemax": String(opts.max), "aria-valuenow": String(value), "aria-label": opts.label || null, "aria-valuetext": f(value) + " / " + f(opts.max) },
        h("div", { class: "meter__head" },
          h("span", { class: "meter__label" }, tone ? h("span", { class: tone === "neg" ? "t-neg" : "t-warn" }, icon(tone === "neg" ? "alert-circle" : "alert-triangle", 14)) : null, opts.label || null),
          h("span", { class: "meter__value" }, f(value) + " / " + f(opts.max))),
        bar);
    }

    return { sparkline: sparkline, area: area, bars: bars, donut: donut, heatmap: heatmap, meter: meter, order: ORDER.slice(), color: seriesColor, niceTicks: niceTicks };
  })();

  /* ================= Realtime mock ================= */
  const live = (function () {
    const subs = {};
    let timer = 0, paused = false;
    const rand = (AV.rng || function () { return Math.random; })(20261123);
    let newsIdx = 0;
    const last = Object.assign({}, (AVX.ingestion && AVX.ingestion.current) || { outboxLagSeconds: 1.8, queueDepth: 96, consumerRate: 51.4, errorRatePercent: 0.21 });
    function on(type, fn) { (subs[type] = subs[type] || []).push(fn); return function () { offFn(type, fn); }; }
    function offFn(type, fn) { const l = subs[type]; if (!l) return; const i = l.indexOf(fn); if (i >= 0) l.splice(i, 1); }
    function fire(type, payload) {
      const ev = Object.assign({ type: type, at: now().toISOString() }, payload);
      (subs[type] || []).concat(subs["*"] || []).slice().forEach(function (fn) { try { fn(ev); } catch (e) { console.error(e); } });
    }
    function rankChange() {
      const repos = AV.repos || [];
      if (!repos.length) return;
      const before = repos.slice().sort(function (a, b) { return b.delta.day - a.delta.day; }).map(function (r) { return r.id; });
      const pick = repos[Math.floor(rand() * repos.length)];
      const gained = 1 + Math.floor(rand() * 60);
      pick.delta.day += gained; pick.delta.week += gained; pick.delta.month += gained; pick.stars += gained;
      if (pick.history && pick.history.length) pick.history[pick.history.length - 1] = pick.stars;
      const after = repos.slice().sort(function (a, b) { return b.delta.day - a.delta.day; }).map(function (r) { return r.id; });
      fire("rank-change", { repoId: pick.id, period: "day", gained: gained, stars: pick.stars, from: before.indexOf(pick.id) + 1, to: after.indexOf(pick.id) + 1 });
    }
    function newsNew() {
      const pool = AVX.incomingNews || [];
      if (!pool.length) return;
      const item = Object.assign({}, pool[newsIdx % pool.length], { id: pool[newsIdx % pool.length].id + "-" + newsIdx, minutesAgo: 0 });
      newsIdx++;
      fire("news-new", { item: item });
    }
    function tick() {
      const wobble = function (v, spread, lo) { return Math.max(lo, Math.round((v + (rand() - 0.5) * spread) * 100) / 100); };
      last.outboxLagSeconds = wobble(last.outboxLagSeconds, 0.8, 0.3);
      last.queueDepth = Math.round(wobble(last.queueDepth, 40, 10));
      last.consumerRate = wobble(last.consumerRate, 6, 20);
      last.errorRatePercent = wobble(last.errorRatePercent, 0.1, 0.02);
      fire("ingestion-tick", Object.assign({}, last));
    }
    function loop() {
      clearTimeout(timer);
      timer = setTimeout(function () {
        if (!paused) {
          const r = rand();
          if (r < 0.5) rankChange(); else if (r < 0.85) tick(); else newsNew();
        }
        loop();
      }, 3500 + rand() * 3000);
    }
    function setPaused(p) { if (paused === p) return; paused = p; fire("state", { paused: p }); }
    return {
      on: on,
      off: offFn,
      emit: fire,
      paused: function () { return paused; },
      start: function () {
        doc.addEventListener("visibilitychange", function () { setPaused(doc.hidden); });
        setPaused(doc.hidden);
        loop();
      },
      stop: function () { clearTimeout(timer); }
    };
  })();

  /* ================= Shell strings ================= */
  i18n.add({ vi: AV.messages ? AV.messages.vi : {}, en: AV.messages ? AV.messages.en : {} });
  i18n.add({
    vi: {
      "app.name": "AriadnevFeed",
      "a11y.skip": "Bỏ qua tới nội dung chính",
      "a11y.mainNav": "Điều hướng chính",
      "a11y.tabNav": "Điều hướng nhanh",
      "a11y.adminNav": "Điều hướng quản trị",
      "a11y.loading": "Đang tải",
      "a11y.close": "Đóng",
      "a11y.dismiss": "Bỏ qua",
      "a11y.toasts": "Thông báo nhanh",
      "a11y.userMenu": "Menu tài khoản",
      "a11y.notifications": "Thông báo",
      "a11y.notificationsUnread": "Thông báo, {count} chưa đọc",
      "a11y.collapseSidebar": "Thu gọn thanh bên",
      "a11y.expandSidebar": "Mở rộng thanh bên",
      "a11y.chart": "Biểu đồ",
      "a11y.chartHint": "Dùng phím mũi tên để xem từng điểm dữ liệu",
      "a11y.breadcrumbs": "Đường dẫn",
      "a11y.pagination": "Phân trang",
      "a11y.prevPage": "Trang trước",
      "a11y.nextPage": "Trang sau",
      "a11y.page": "Trang {page}",
      "a11y.removeItem": "Gỡ {label}",
      "a11y.copy": "Sao chép",
      "a11y.copied": "Đã sao chép vào bộ nhớ tạm",
      "a11y.copyFailed": "Trình duyệt không cho sao chép. Văn bản đã được chọn sẵn, hãy sao chép thủ công.",
      "a11y.copyFailedManual": "Trình duyệt không cho sao chép. Hãy chọn văn bản bên dưới và sao chép thủ công.",
      "live.on": "Trực tiếp",
      "live.paused": "Tạm dừng",
      "nav.digest": "Bản tin",
      "nav.search": "Tìm kiếm",
      "nav.saved": "Đã lưu",
      "nav.collections": "Bộ sưu tập",
      "nav.admin": "Quản trị",
      "nav.more": "Thêm",
      "nav.kit": "Bộ giao diện",
      "nav.signInRequired": "Cần đăng nhập",
      "nav.adminOverview": "Tổng quan",
      "nav.adminSources": "Nguồn tin",
      "nav.adminModeration": "Kiểm duyệt",
      "nav.adminUsers": "Người dùng",
      "nav.adminDigests": "Bản tin ngày",
      "nav.adminIngestion": "Thu thập dữ liệu",
      "nav.adminApi": "Sử dụng API",
      "nav.adminAudit": "Nhật ký kiểm toán",
      "nav.account": "Hồ sơ",
      "nav.prefs": "Tuỳ chọn",
      "nav.apiKeys": "Khoá API",
      "nav.ai": "Khoá AI của bạn",
      "nav.privacy": "Quyền riêng tư",
      "nav.notifications": "Thông báo",
      "route.welcome": "Chào mừng",
      "route.sign-in": "Đăng nhập",
      "route.sign-up": "Tạo tài khoản",
      "route.check-email": "Kiểm tra email",
      "route.onboarding": "Thiết lập ban đầu",
      "route.home": "Trang chủ",
      "route.rankings": "Xếp hạng tăng trưởng",
      "route.repo": "Chi tiết repo",
      "route.feed": "Tin công nghệ",
      "route.digest": "Bản tin hằng ngày",
      "route.digest-day": "Bản tin theo ngày",
      "route.search": "Tìm kiếm",
      "route.saved": "Repo đã lưu",
      "route.collections": "Bộ sưu tập",
      "route.collection": "Chi tiết bộ sưu tập",
      "route.import-stars": "Nhập star từ GitHub",
      "route.account": "Hồ sơ của bạn",
      "route.account-prefs": "Tuỳ chọn",
      "route.account-keys": "Khoá API",
      "route.account-ai": "Khoá AI của bạn",
      "route.account-privacy": "Quyền riêng tư và đồng ý",
      "route.notifications": "Thông báo",
      "route.admin": "Tổng quan quản trị",
      "route.admin-sources": "Nguồn tin",
      "route.admin-moderation": "Hàng đợi kiểm duyệt",
      "route.admin-users": "Người dùng và vai trò",
      "route.admin-digests": "Biên tập bản tin",
      "route.admin-ingestion": "Sức khoẻ thu thập dữ liệu",
      "route.admin-api": "Sử dụng API",
      "route.admin-audit": "Nhật ký kiểm toán",
      "route.kit": "Bộ giao diện Depth v2",
      "area.landing": "trang giới thiệu",
      "area.auth": "đăng nhập và đăng ký",
      "area.core": "sản phẩm chính",
      "area.account": "tài khoản",
      "area.admin": "quản trị",
      "area.foundation": "nền tảng",
      "top.search": "Tìm repo, tin tức, lệnh",
      "top.searchLabel": "Mở bảng lệnh để tìm kiếm",
      "top.signIn": "Đăng nhập",
      "top.getStarted": "Bắt đầu",
      "theme.toDark": "Chuyển sang giao diện tối",
      "theme.toLight": "Chuyển sang giao diện sáng",
      "locale.label": "Ngôn ngữ giao diện",
      "locale.vi": "Tiếng Việt",
      "locale.en": "Tiếng Anh",
      "user.signOut": "Đăng xuất",
      "user.signedOut": "Bạn đã đăng xuất",
      "user.signedIn": "Đã đăng nhập: {name}",
      "user.via": "qua {provider}",
      "provider.github": "GitHub",
      "provider.google": "Google",
      "provider.email": "email",
      "role.guest": "Khách",
      "role.member": "Thành viên",
      "role.admin": "Quản trị viên",
      "notif.title": "Thông báo",
      "notif.markAll": "Đánh dấu đã đọc",
      "notif.viewAll": "Xem tất cả thông báo",
      "notif.empty": "Bạn đã xem hết thông báo.",
      "notif.allRead": "Đã đánh dấu tất cả là đã đọc",
      "notif.new": "Mới",
      "sys.notFound.title": "Không tìm thấy trang này",
      "sys.notFound.text": "Địa chỉ #{route} không tồn tại hoặc đã đổi tên. Dùng bảng lệnh để tìm trang bạn cần.",
      "sys.forbidden.title": "Trang này dành cho quản trị viên",
      "sys.forbidden.text": "Tài khoản hiện tại không có quyền quản trị. Nếu bạn là quản trị viên, hãy đăng nhập bằng tài khoản quản trị.",
      "sys.error.code": "Mã lỗi: lỗi hiển thị",
      "sys.code": "Mã lỗi: {code}",
      "sys.error.title": "Màn hình này gặp lỗi",
      "sys.error.text": "Chi tiết lỗi nằm trong console và bên dưới. Thử tải lại màn hình hoặc quay về trang chủ.",
      "sys.error.details": "Chi tiết kỹ thuật",
      "sys.retry": "Thử lại",
      "sys.goHome": "Về trang chủ",
      "sys.back": "Quay lại",
      "sys.openPalette": "Tìm trang",
      "sys.opening": "Đang mở trang…",
      "sys.moduleFailed.title": "Không tải được màn hình này",
      "sys.moduleFailed.text": "Mã của phần {area} không tải được, có thể do mạng. Bấm Thử lại; lần sau bạn mở một trang trong phần này, nó cũng tự tải lại.",
      "palette.label": "Bảng lệnh",
      "palette.placeholder": "Tìm repo, tin tức hoặc lệnh",
      "palette.recent": "Gần đây",
      "palette.pages": "Trang",
      "palette.repos": "Repo",
      "palette.stars": "{n} star",
      "palette.news": "Tin",
      "palette.commands": "Lệnh",
      "palette.prototype": "Bản mẫu",
      "palette.empty": "Không có kết quả cho “{q}”",
      "palette.emptyHint": "Thử tên repo, chủ đề hoặc tên trang.",
      "palette.navigate": "chọn",
      "palette.open": "mở",
      "palette.close": "đóng",
      "cmd.toggleTheme": "Đổi giao diện sáng hoặc tối",
      "cmd.switchLocale": "Đổi ngôn ngữ sang tiếng Anh",
      "cmd.reduceMotion": "Bật hoặc tắt giảm chuyển động",
      "cmd.motionOn": "Đã bật giảm chuyển động",
      "cmd.motionOff": "Đã tắt giảm chuyển động",
      "cmd.shortcuts": "Xem phím tắt",
      "cmd.toggleSidebar": "Thu gọn hoặc mở rộng thanh bên",
      "cmd.signIn": "Đăng nhập",
      "cmd.signOut": "Đăng xuất",
      "shortcuts.title": "Phím tắt",
      "shortcuts.general": "Chung",
      "shortcuts.navigation": "Điều hướng",
      "shortcuts.palette": "Mở bảng lệnh",
      "shortcuts.search": "Tìm nhanh",
      "shortcuts.help": "Hiện danh sách phím tắt",
      "shortcuts.close": "Đóng hộp thoại hoặc menu",
      "shortcuts.goHome": "Tới Trang chủ",
      "shortcuts.goRankings": "Tới Xếp hạng",
      "shortcuts.goFeed": "Tới Tin",
      "shortcuts.goDigest": "Tới Bản tin",
      "shortcuts.goSearch": "Tới Tìm kiếm",
      "shortcuts.then": "rồi",
      "shortcuts.singleKey": "Phím tắt một phím",
      "shortcuts.singleKeyHelp": "Bật thì /, ?, G rồi một chữ cái và phím tắt riêng của từng màn hình hoạt động. Tắt nếu bạn dùng nhập liệu bằng giọng nói hoặc hay bấm nhầm. Ctrl hoặc ⌘ + K luôn hoạt động.",
      "proto.title": "Bản mẫu",
      "proto.show": "Mở bảng điều khiển bản mẫu",
      "proto.hide": "Thu gọn bảng điều khiển",
      "proto.role": "Xem với vai trò",
      "proto.motion": "Giảm chuyển động",
      "proto.motionSystem": "Hệ điều hành đang yêu cầu giảm chuyển động.",
      "proto.note": "Mọi số liệu trong bản mẫu này đều là dữ liệu mẫu.",
      "proto.reset": "Đặt lại bản mẫu",
      "proto.resetConfirm": "Xoá vai trò, bố cục, lựa chọn và lịch sử đã lưu trong trình duyệt này cho bản mẫu.",
      "proto.resetAction": "Đặt lại",
      "proto.resetDone": "Đã đặt lại bản mẫu",
      "proto.roleChanged": "Đang xem với vai trò {role}",
      "ui.cancel": "Huỷ",
      "ui.confirm": "Xác nhận",
      "ui.close": "Đóng",
      "ui.undo": "Hoàn tác",
      "ui.optional": "không bắt buộc",
      "chart.point": "Điểm",
      "chart.value": "Giá trị",
      "chart.total": "Tổng",
      "chart.less": "Ít",
      "chart.more": "Nhiều"
    },
    en: {
      "app.name": "AriadnevFeed",
      "a11y.skip": "Skip to main content",
      "a11y.mainNav": "Main navigation",
      "a11y.tabNav": "Quick navigation",
      "a11y.adminNav": "Admin navigation",
      "a11y.loading": "Loading",
      "a11y.close": "Close",
      "a11y.dismiss": "Dismiss",
      "a11y.toasts": "Notifications",
      "a11y.userMenu": "Account menu",
      "a11y.notifications": "Notifications",
      "a11y.notificationsUnread": "Notifications, {count} unread",
      "a11y.collapseSidebar": "Collapse sidebar",
      "a11y.expandSidebar": "Expand sidebar",
      "a11y.chart": "Chart",
      "a11y.chartHint": "Use the arrow keys to step through data points",
      "a11y.breadcrumbs": "Breadcrumbs",
      "a11y.pagination": "Pagination",
      "a11y.prevPage": "Previous page",
      "a11y.nextPage": "Next page",
      "a11y.page": "Page {page}",
      "a11y.removeItem": "Remove {label}",
      "a11y.copy": "Copy",
      "a11y.copied": "Copied to the clipboard",
      "a11y.copyFailed": "The browser blocked copying. The text is selected; copy it by hand.",
      "a11y.copyFailedManual": "The browser blocked copying. Select the text below and copy it by hand.",
      "live.on": "Live",
      "live.paused": "Paused",
      "nav.digest": "Digest",
      "nav.search": "Search",
      "nav.saved": "Saved",
      "nav.collections": "Collections",
      "nav.admin": "Admin",
      "nav.more": "More",
      "nav.kit": "UI kit",
      "nav.signInRequired": "Sign-in required",
      "nav.adminOverview": "Overview",
      "nav.adminSources": "Sources",
      "nav.adminModeration": "Moderation",
      "nav.adminUsers": "Users",
      "nav.adminDigests": "Digests",
      "nav.adminIngestion": "Ingestion",
      "nav.adminApi": "API usage",
      "nav.adminAudit": "Audit log",
      "nav.account": "Profile",
      "nav.prefs": "Preferences",
      "nav.apiKeys": "API keys",
      "nav.ai": "Your AI keys",
      "nav.privacy": "Privacy",
      "nav.notifications": "Notifications",
      "route.welcome": "Welcome",
      "route.sign-in": "Sign in",
      "route.sign-up": "Create an account",
      "route.check-email": "Check your email",
      "route.onboarding": "Get set up",
      "route.home": "Home",
      "route.rankings": "Growth rankings",
      "route.repo": "Repository",
      "route.feed": "Tech news",
      "route.digest": "Daily digest",
      "route.digest-day": "Digest by day",
      "route.search": "Search",
      "route.saved": "Saved repositories",
      "route.collections": "Collections",
      "route.collection": "Collection",
      "route.import-stars": "Import GitHub stars",
      "route.account": "Your profile",
      "route.account-prefs": "Preferences",
      "route.account-keys": "API keys",
      "route.account-ai": "Your AI keys",
      "route.account-privacy": "Privacy and consent",
      "route.notifications": "Notifications",
      "route.admin": "Admin overview",
      "route.admin-sources": "Sources",
      "route.admin-moderation": "Moderation queue",
      "route.admin-users": "Users and roles",
      "route.admin-digests": "Digest editing",
      "route.admin-ingestion": "Ingestion health",
      "route.admin-api": "API usage",
      "route.admin-audit": "Audit log",
      "route.kit": "Depth v2 UI kit",
      "area.landing": "landing",
      "area.auth": "sign-in and sign-up",
      "area.core": "core product",
      "area.account": "account",
      "area.admin": "admin",
      "area.foundation": "foundation",
      "top.search": "Search repositories, news, commands",
      "top.searchLabel": "Open the command palette to search",
      "top.signIn": "Sign in",
      "top.getStarted": "Get started",
      "theme.toDark": "Switch to the dark theme",
      "theme.toLight": "Switch to the light theme",
      "locale.label": "Interface language",
      "locale.vi": "Vietnamese",
      "locale.en": "English",
      "user.signOut": "Sign out",
      "user.signedOut": "You signed out",
      "user.signedIn": "Signed in as {name}",
      "user.via": "via {provider}",
      "provider.github": "GitHub",
      "provider.google": "Google",
      "provider.email": "email",
      "role.guest": "Guest",
      "role.member": "Member",
      "role.admin": "Admin",
      "notif.title": "Notifications",
      "notif.markAll": "Mark all read",
      "notif.viewAll": "View all notifications",
      "notif.empty": "You are all caught up.",
      "notif.allRead": "Marked everything as read",
      "notif.new": "New",
      "sys.notFound.title": "This page does not exist",
      "sys.notFound.text": "The address #{route} does not exist or has moved. Use the command palette to find the page you need.",
      "sys.forbidden.title": "This page is for admins",
      "sys.forbidden.text": "The current account has no admin rights. If you are an admin, sign in with your admin account.",
      "sys.error.code": "Error code: render error",
      "sys.code": "Error code: {code}",
      "sys.error.title": "This screen hit an error",
      "sys.error.text": "The details are in the console and below. Try the screen again or go back home.",
      "sys.error.details": "Technical details",
      "sys.retry": "Try again",
      "sys.goHome": "Go home",
      "sys.back": "Go back",
      "sys.openPalette": "Find a page",
      "sys.opening": "Opening the page…",
      "sys.moduleFailed.title": "This screen could not load",
      "sys.moduleFailed.text": "The code for the {area} area did not load, possibly because of the network. Select Try again; it also loads again the next time you open a page in this area.",
      "palette.label": "Command palette",
      "palette.placeholder": "Search repositories, news or commands",
      "palette.recent": "Recent",
      "palette.pages": "Pages",
      "palette.repos": "Repositories",
      "palette.stars": "{n} stars",
      "palette.news": "News",
      "palette.commands": "Commands",
      "palette.prototype": "Prototype",
      "palette.empty": "No results for “{q}”",
      "palette.emptyHint": "Try a repository name, a topic or a page name.",
      "palette.navigate": "to move",
      "palette.open": "to open",
      "palette.close": "to close",
      "cmd.toggleTheme": "Switch between light and dark",
      "cmd.switchLocale": "Switch the language to Vietnamese",
      "cmd.reduceMotion": "Turn reduced motion on or off",
      "cmd.motionOn": "Reduced motion is on",
      "cmd.motionOff": "Reduced motion is off",
      "cmd.shortcuts": "Show keyboard shortcuts",
      "cmd.toggleSidebar": "Collapse or expand the sidebar",
      "cmd.signIn": "Sign in",
      "cmd.signOut": "Sign out",
      "shortcuts.title": "Keyboard shortcuts",
      "shortcuts.general": "General",
      "shortcuts.navigation": "Navigation",
      "shortcuts.palette": "Open the command palette",
      "shortcuts.search": "Quick search",
      "shortcuts.help": "Show this list",
      "shortcuts.close": "Close a dialog or menu",
      "shortcuts.goHome": "Go to Home",
      "shortcuts.goRankings": "Go to Rankings",
      "shortcuts.goFeed": "Go to Feed",
      "shortcuts.goDigest": "Go to Digest",
      "shortcuts.goSearch": "Go to Search",
      "shortcuts.then": "then",
      "shortcuts.singleKey": "Single-key shortcuts",
      "shortcuts.singleKeyHelp": "When on, /, ?, G plus a letter and each screen's own keys work. Turn them off if you use speech input or press keys by accident. Ctrl or ⌘ + K always works.",
      "proto.title": "Prototype",
      "proto.show": "Open the prototype controls",
      "proto.hide": "Collapse the controls",
      "proto.role": "View as",
      "proto.motion": "Reduce motion",
      "proto.motionSystem": "Your system asks for reduced motion.",
      "proto.note": "Every figure in this prototype is sample data.",
      "proto.reset": "Reset the prototype",
      "proto.resetConfirm": "Clears the role, layouts, choices and history this prototype saved in this browser.",
      "proto.resetAction": "Reset",
      "proto.resetDone": "Prototype reset",
      "proto.roleChanged": "Now viewing as {role}",
      "ui.cancel": "Cancel",
      "ui.confirm": "Confirm",
      "ui.close": "Close",
      "ui.undo": "Undo",
      "ui.optional": "optional",
      "chart.point": "Point",
      "chart.value": "Value",
      "chart.total": "Total",
      "chart.less": "Less",
      "chart.more": "More"
    }
  });

  /* ================= Boot ================= */
  function boot() {
    if (booted) return;
    const sess = store.get("session", null);
    if (sess && (sess.role === "member" || sess.role === "admin")) { state.role = sess.role; state.provider = sess.provider || null; }
    state.locale = store.get("locale", "vi") === "en" ? "en" : "vi";
    html.setAttribute("lang", state.locale);
    const attr = html.getAttribute("data-theme");
    state.theme = (attr === "light" || attr === "dark") ? attr : (store.get("theme", "dark") === "light" ? "light" : "dark");
    html.setAttribute("data-theme", state.theme);
    state.motionPref = store.get("motion", "auto") === "reduce" ? "reduce" : "auto";
    applyMotion();
    state.rail = !!store.get("rail", false);
    // Phones always start with the prototype control collapsed.
    state.protoOpen = !isPhone() && !!store.get("proto-open", false);
    state.singleKey = store.get("shortcuts-single", true) !== false;
    const patches = store.get("session-user", {});
    state.userPatch = patches && typeof patches === "object" ? patches : {};
    if ("scrollRestoration" in history) { try { history.scrollRestoration = "manual"; } catch (e) { /* ignore */ } }
    builtinCommands();
    bindTooltips();
    bindShortcuts();
    ensureToastStack();
    seedSamplePrefs();
    loadRoleModules();
    if (mqReduce && mqReduce.addEventListener) mqReduce.addEventListener("change", function () { emit("motion", motion.reduced()); });
    window.addEventListener("hashchange", function () { resolve({ nav: true }); });
    resolve({});
    booted = true;
    live.start();
  }

  const api = {
    version: "2.0.0",
    register: register,
    systemScreen: systemScreen,
    navigate: navigate,
    href: href,
    morph: morph,
    get route() {
      return current ? { id: current.def.id, name: current.info.name, params: current.info.params, query: current.info.query, layout: current.def.layout, placeholder: !!current.def.placeholder, pending: !!current.def.pending, failed: !!current.def.failed } : null;
    },
    routes: PLAN.map(function (p) { return { id: p.id, match: p.match, layout: p.layout, access: p.access, titleKey: p.titleKey, area: p.area }; }),
    session: session,
    on: on,
    off: off,
    store: store,
    theme: theme,
    motion: motion,
    i18n: i18n,
    t: t,
    loc: loc,
    get locale() { return state.locale; },
    setLocale: setLocale,
    fmt: fmt,
    now: now,
    h: h,
    s: s,
    ui: ui,
    commands: commands,
    openPalette: openPalette,
    shortcuts: shortcuts,
    notifications: { refresh: rebuildBell },
    charts: charts,
    live: live,
    colors: colors,
    repoSlug: repoSlug,
    repoBySlug: repoBySlug,
    token: token
  };
  window.AVApp = api;

  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", boot);
  else setTimeout(boot, 0);
})();
