/*
 * Landing area: route #welcome (bare layout, its own header) and the three
 * system screens (not-found, forbidden, error) set through AVApp.systemScreen.
 * Owned by the landing screen agent. See the contract at the top of core.js.
 *
 * window.AVWayIn is a small helper shared with screens/auth.js (both files form
 * the "way in": landing, auth, onboarding and system screens):
 *   AVWayIn.header({ actions, nav })   bare-layout header: brand, nav, VI/EN, theme
 *   AVWayIn.board({ limit, period, liveOn, entrance, compact, idPrefix })
 *                                       live ranking board whose rows are bars;
 *                                       a bar's length is the net gain, its hue the change
 *   AVWayIn.homePresets                 bento presets onboarding offers; the
 *                                       chosen id is stored as store key "home-preset"
 *   AVWayIn.routeTitle(name)            localised title of a planned route, or "#name"
 *   AVWayIn.anim(el, frames, opts)      Web Animations helper that honours reduced motion
 *   AVWayIn.relocale(value, key)        switch locale and put focus back on the control
 *                                       marked data-focus-key=key in the rebuilt screen
 *   AVWayIn.nearRepos(slug, max = 3)    [{ id, slug }] tracked repositories whose
 *                                       owner/name is close to "owner--name" (with or
 *                                       without "repo-"), closest first; the 404
 *                                       screen's threshold, for "did you mean"
 *
 * Display face: var(--font-display) from tokens.css (loaded by the host page),
 * used for landing headlines and the system screens only.
 * Every figure on these screens is SAMPLE DATA from data.js and data-extra.js.
 */
(function () {
  "use strict";

  const A = window.AVApp;
  if (!A) return;
  const AV = window.AV || {};
  const AVX = window.AVX || {};
  const h = A.h, s = A.s, t = A.t, ui = A.ui, fmt = A.fmt;

  /* ---------- Motion helpers ---------- */
  function reduced() { return A.motion.reduced(); }
  function dur(name) {
    const v = A.token(name);
    if (!v) return 0;
    return v.indexOf("ms") > -1 ? parseFloat(v) : parseFloat(v) * 1000;
  }
  function anim(el, frames, opts) {
    if (!el || !el.animate || reduced()) return null;
    return el.animate(frames, Object.assign({ duration: dur("--dur-3"), easing: A.token("--ease-out") }, opts || {}));
  }
  function afterPaint(fn) { requestAnimationFrame(function () { requestAnimationFrame(fn); }); }

  /* ---------- Locale switch that keeps focus ---------- */
  // Changing the locale rebuilds the whole screen, so the focused control is
  // replaced. Run the switch after the control has settled its own focus, then
  // land on the control carrying the same data-focus-key in the new screen
  // (AVApp.ui.keepFocus when the core provides it, this lookup otherwise).
  function relocale(value, key) {
    const before = document.activeElement;
    const hadFocus = !!(before && before !== document.body && before.closest && before.closest("[data-focus-key]"));
    setTimeout(function () {
      const run = function () { A.setLocale(value); };
      if (hadFocus && A.ui && typeof A.ui.keepFocus === "function") A.ui.keepFocus(run); else run();
      if (!hadFocus) return;
      // Land on the control for the new value, also when focus was restored to a
      // sibling of the same switch (a scripted click leaves focus on the old option).
      const target = document.querySelector('[data-focus-key="' + key + '"]');
      const now = document.activeElement;
      const family = key.replace(/[^-]+$/, "");
      const lost = !now || now === document.body || !now.isConnected || !now.closest("[data-focus-key]");
      const sibling = now && now.getAttribute && (now.getAttribute("data-focus-key") || "").indexOf(family) === 0;
      if (target && now !== target && (lost || sibling)) target.focus();
    }, 0);
  }
  function keyRadios(group, prefix) {
    group.querySelectorAll('[role="radio"]').forEach(function (b, i) { b.setAttribute("data-focus-key", prefix + (i ? "en" : "vi")); });
    return group;
  }

  /* ---------- Shared header ---------- */
  function header(opts) {
    opts = opts || {};
    const home = A.session.isMember() ? "home" : "welcome";
    const locSeg = keyRadios(ui.segmented({
      label: t("locale.label"), size: "sm", className: "locale-switch", value: A.locale,
      options: [
        { value: "vi", label: "VI", ariaLabel: t("locale.vi") },
        { value: "en", label: "EN", ariaLabel: t("locale.en") }
      ],
      onChange: function (v) { relocale(v, "wi-locale-" + v); }
    }), "wi-locale-");
    const dark = A.theme.get() === "dark";
    const themeBtn = ui.iconButton({
      icon: dark ? "sun" : "moon", label: dark ? t("theme.toLight") : t("theme.toDark"),
      className: "theme-toggle", onClick: function (e) { A.theme.toggle(e.currentTarget); }
    });
    return h("header", { class: "wi-head" + (opts.sticky === false ? "" : " wi-head--sticky") },
      h("a", { class: "brand wi-head__brand", href: A.href(home), "aria-label": t("app.name") },
        ui.brandMark(28),
        h("span", { class: "brand__word", "aria-hidden": "true" }, "Ariadnev", h("span", null, "Feed"))),
      opts.nav ? opts.nav : h("span", { class: "wi-head__spacer" }),
      h("div", { class: "wi-head__end" }, locSeg, themeBtn, opts.actions || null));
  }

  /* ---------- Ranking board (rows are bars) ---------- */
  function growthOf(repo, period) {
    const base = repo.stars - repo.delta[period];
    return base > 0 ? repo.delta[period] / base * 100 : 0;
  }
  function snapshotTime() { return fmt.date(AVX.now || A.now(), "time"); }
  // A negative or subtracted figure takes the true minus sign (U+2212) in vi and en.
  function minus(text) { return String(text).replace(/-(?=\d)/g, "−"); }
  function signed(n) { return minus(fmt.signed(n)); }
  // Percentages read the same everywhere: signed, one decimal ("+1,8%").
  function pct(v) { return minus(fmt.percent(v, { signed: true, digits: 1, fixed: true })); }
  // Ranks on these screens are relative to the sample, so its size is stated.
  function sampleSize() { return (AV.repos || []).length; }
  // "up" | "down" | "flat": lime for a gain, rose for a loss, neutral otherwise.
  function changeOf(delta) {
    if (A.colors && typeof A.colors.change === "function") return A.colors.change(delta);
    return delta > 0 ? "up" : delta < 0 ? "down" : "flat";
  }
  // The figures as loaded are the 06:00 snapshot's: live updates raise today's
  // numbers afterwards, but a snapshot never changes. The equation and the digest
  // card read this copy, as the digest page reads its own.
  const SNAP = {};
  (AV.repos || []).forEach(function (r) { SNAP[r.id] = { stars: r.stars, day: r.delta.day, week: r.delta.week }; });
  // "2026-11-23": the calendar day in Saigon, where the snapshots are taken.
  function dayKey(d) { return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(d); }

  function board(opts) {
    opts = opts || {};
    const limit = opts.limit || 5;
    const prefix = opts.idPrefix || "wb";
    let period = opts.period || "day";
    let entrance = !!opts.entrance && !reduced();
    const rows = {};
    const titleEl = h("h2", { class: "wl-board__title", id: prefix + "-title" });
    const list = h("ol", { class: "wl-rows", "aria-labelledby": prefix + "-title", "aria-describedby": prefix + "-note" });
    const announcer = h("div", { class: "sr-only", "aria-live": "polite" });
    const cols = h("div", { class: "wl-cols", "aria-hidden": "true" },
      h("span", null, t("rank.col.rank")), h("span", null, t("rank.col.repo")),
      h("span", { class: "wl-cols__lang" }, t("rank.col.lang")),
      h("span", { class: "wl-cols__num" }, t("rank.col.gain")),
      h("span", { class: "wl-cols__num wl-cols__pct" }, t("rank.col.growth")));

    // The bar is the row's one colour: its length is the net gain (the leader
    // owns the whole row) and its hue the direction of change. A row sets its
    // text twice, in fill ink and in page ink. The fill-ink copy lives inside
    // the bar, which clips it; the page-ink copy lives in the box after the bar,
    // which clips it from the other side. The two boxes meet at the bar's end
    // and never overlap, so every character is on screen once, in the ink of
    // the surface under it, also while a bar grows or shrinks.
    function layer() {
      const c = {
        rank: h("span", { class: "wl-row__rank" }),
        owner: h("span", { class: "wl-row__owner" }),
        nameText: document.createTextNode(""),
        desc: opts.compact ? null : h("span", { class: "wl-row__desc" }),
        lang: h("span", { class: "wl-row__lang" }),
        gain: h("span", { class: "wl-row__gain t-num" }),
        pct: h("span", { class: "wl-row__pct t-num" })
      };
      c.name = h("span", { class: "wl-row__name t-repo" }, c.owner, c.nameText);
      c.el = h("span", { class: "wl-row__cells" },
        c.rank, h("span", { class: "wl-row__repo" }, c.name, c.desc), c.lang, c.gain, c.pct);
      return c;
    }
    function fillLayer(c, repo, rank) {
      c.rank.textContent = fmt.number(rank);
      c.owner.textContent = repo.owner + "/";
      c.nameText.textContent = repo.name;
      if (c.desc) c.desc.textContent = A.loc(repo.description);
      c.lang.textContent = repo.language;
      c.gain.textContent = signed(repo.delta[period]);
      c.pct.textContent = pct(growthOf(repo, period));
    }
    function makeRow(repo) {
      const ink = layer(), page = layer();
      const link = h("a", { class: "wl-row__link", href: A.href("repo-" + A.repoSlug(repo.id)) },
        h("span", { class: "wl-row__bar", "aria-hidden": "true" }, ink.el),
        h("span", { class: "wl-row__rest", "aria-hidden": "true" }, page.el));
      const li = h("li", { class: "wl-row", dataset: { repo: repo.id } }, link);
      return {
        li: li,
        rank: 0,
        update: function (r, rank, w) {
          this.rank = rank;
          fillLayer(ink, r, rank);
          fillLayer(page, r, rank);
          li.className = "wl-row is-" + changeOf(r.delta[period]);
          link.setAttribute("aria-label", t("wel.board.row", { rank: fmt.number(rank), repo: r.id, gain: signed(r.delta[period]), lang: r.language }));
          li.style.setProperty("--wn", String(w));
        }
      };
    }
    // The leader owns its whole row; every other bar is its share of the leader.
    function widthFor(v, max) { return Math.max(9, Math.round(v / max * 100)); }

    function paint() {
      const top = (AV.ranked ? AV.ranked(period) : []).slice(0, limit);
      titleEl.textContent = t("wel.board.title." + period);
      if (!top.length) {
        list.replaceChildren(h("li", { class: "wl-rows__empty" }, ui.empty({ icon: "clock", title: t("wel.board.empty.title"), text: t("wel.board.empty.text"), headingLevel: "h3" })));
        return;
      }
      const max = Math.max(1, top[0].delta[period]);
      const before = {};
      Object.keys(rows).forEach(function (id) { if (rows[id].li.isConnected) before[id] = rows[id].li.getBoundingClientRect().top; });
      const keep = {};
      const moved = [];
      const empty = list.querySelector(".wl-rows__empty");
      if (empty) empty.remove();
      top.forEach(function (repo, i) {
        let r = rows[repo.id];
        const fresh = !r;
        if (fresh) { r = makeRow(repo); rows[repo.id] = r; }
        if (!fresh && r.rank && r.rank > i + 1) moved.push({ repo: repo.id, rank: i + 1 });
        keep[repo.id] = true;
        r.fresh = fresh;
        r.update(repo, i + 1, entrance ? 0 : widthFor(repo.delta[period], max));
        // Move a row only when it changed place: a re-inserted node restarts its
        // style, so rows that stay keep their bar transition.
        if (list.children[i] !== r.li) list.insertBefore(r.li, list.children[i] || null);
      });
      Object.keys(rows).forEach(function (id) { if (!keep[id]) { rows[id].li.remove(); delete rows[id]; } });
      top.forEach(function (repo) {
        const r = rows[repo.id];
        if (r.fresh) {
          if (before[repo.id] == null && Object.keys(before).length) anim(r.li, [{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: dur("--dur-4") });
          return;
        }
        if (before[repo.id] == null) return;
        const dy = before[repo.id] - r.li.getBoundingClientRect().top;
        if (Math.abs(dy) > 1) anim(r.li, [{ transform: "translateY(" + dy + "px)" }, { transform: "none" }], { duration: dur("--dur-4") });
      });
      if (moved.length) announcer.textContent = moved.map(function (m) { return t("wel.board.moved", { repo: m.repo, rank: fmt.number(m.rank) }); }).join(". ");
      if (entrance) {
        entrance = false;
        // The one authored moment: the bars develop like a snapshot, staggered by rank.
        afterPaint(function () {
          top.forEach(function (repo, i) {
            const r = rows[repo.id];
            if (!r) return;
            r.li.style.setProperty("--delay", (i * 90) + "ms");
            r.li.style.setProperty("--wn", String(widthFor(repo.delta[period], max)));
          });
          setTimeout(function () { Object.keys(rows).forEach(function (id) { rows[id].li.style.removeProperty("--delay"); }); }, dur("--dur-4") * 1.5 + limit * 90 + 60);
        });
      }
    }

    function bump(repoId) {
      const r = rows[repoId];
      if (!r || reduced()) return;
      r.li.classList.remove("is-bumped");
      void r.li.offsetWidth;
      r.li.classList.add("is-bumped");
      setTimeout(function () { r.li.classList.remove("is-bumped"); }, dur("--dur-4") * 2);
    }

    const periodSeg = ui.segmented({
      label: t("wel.board.period"), size: "sm", value: period,
      options: ["day", "week", "month"].map(function (p) { return { value: p, label: t("period." + p) }; }),
      onChange: function (v) { period = v; paint(); if (opts.onPeriod) opts.onPeriod(v); }
    });
    // The board is live ("Trực tiếp, cập nhật 08:30"); only the snapshots are 06:00.
    const head = h("div", { class: "wl-board__head" },
      h("div", { class: "wl-board__heading" }, titleEl,
        h("p", { class: "wl-board__meta" },
          ui.liveIndicator({ types: ["rank-change"], label: t("wel.board.live", { time: snapshotTime() }) }),
          h("span", null, t("wel.board.meta", { n: fmt.number(sampleSize()) })))),
      opts.compact ? null : periodSeg);
    const foot = h("div", { class: "wl-board__foot" },
      h("div", { class: "wl-board__key" },
        h("p", { class: "wl-board__legend" }, h("span", { class: "wl-board__swatch", "aria-hidden": "true" }), h("span", null, t("wel.board.legend"))),
        h("p", { id: prefix + "-note", class: "wl-board__note" }, t("wel.board.note"))),
      h("a", { class: "wl-board__all", href: A.href("rankings"), onClick: function (e) { e.preventDefault(); A.navigate("rankings", { period: period }); } },
        t("wel.board.all"), ui.icon("arrow-right", 16)));
    const root = h("div", { class: "wl-board" + (opts.compact ? " wl-board--compact" : "") }, head, opts.compact ? null : cols, list, foot, announcer);
    paint();
    if (opts.liveOn) {
      opts.liveOn("rank-change", function (ev) {
        if (!root.isConnected) return;
        paint();
        bump(ev.repoId);
      });
    }
    return root;
  }

  /* ---------- Bento presets (read by onboarding; the core home reads "home-preset") ---------- */
  const homePresets = [
    { id: "balanced", labelKey: "preset.balanced", textKey: "preset.balanced.text",
      tiles: [{ id: "pulse", w: 4, h: 2 }, { id: "top-repos", w: 8, h: 4 }, { id: "rising", w: 4, h: 2 }, { id: "latest-news", w: 6, h: 4 }, { id: "releases", w: 6, h: 2 }, { id: "digest", w: 6, h: 2 }] },
    { id: "repos-first", labelKey: "preset.repos", textKey: "preset.repos.text",
      tiles: [{ id: "top-repos", w: 8, h: 4 }, { id: "rising", w: 4, h: 2 }, { id: "languages", w: 4, h: 2 }, { id: "releases", w: 6, h: 2 }, { id: "pulse", w: 6, h: 2 }] },
    { id: "news-first", labelKey: "preset.news", textKey: "preset.news.text",
      tiles: [{ id: "latest-news", w: 8, h: 4 }, { id: "digest", w: 4, h: 2 }, { id: "vietnamese", w: 4, h: 2 }, { id: "releases", w: 6, h: 3 }, { id: "top-repos", w: 6, h: 3 }] },
    { id: "minimal", labelKey: "preset.minimal", textKey: "preset.minimal.text",
      tiles: [{ id: "pulse", w: 4, h: 3 }, { id: "top-repos", w: 8, h: 3 }, { id: "latest-news", w: 12, h: 3 }] }
  ];
  window.AVWayIn = { header: header, board: board, homePresets: homePresets, routeTitle: routeTitle, anim: anim, reduced: reduced, dur: dur, relocale: relocale, nearRepos: nearRepos };

  /* ---------- Landing sections ---------- */
  function scrollToSection(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
    const hd = el.querySelector("h2");
    if (hd) { hd.setAttribute("tabindex", "-1"); hd.focus({ preventScroll: true }); }
  }

  function landingHeader() {
    const member = A.session.isMember();
    const nav = h("nav", { class: "wi-head__nav", "aria-label": t("wel.nav.label") },
      [["wl-how", "wel.nav.how"], ["wl-feed", "wel.nav.feed"], ["wl-agents", "wel.nav.agents"], ["wl-privacy", "wel.nav.privacy"]].map(function (n) {
        return h("button", { type: "button", class: "wi-head__link", onClick: function () { scrollToSection(n[0]); } }, t(n[1]));
      }));
    const actions = member
      ? [ui.button({ label: t("wel.openHome"), variant: "primary", size: "sm", icon: "layout-dashboard", href: A.href("home") })]
      : [ui.button({ label: t("top.signIn"), variant: "ghost", size: "sm", className: "wi-head__signin", href: A.href("sign-in") }),
         ui.button({ label: t("wel.cta.start"), variant: "primary", size: "sm", href: A.href("sign-up") })];
    return header({ nav: nav, actions: actions });
  }

  function hero(ctx) {
    const member = A.session.isMember();
    const cta = member
      ? [ui.button({ label: t("wel.openHome"), variant: "primary", size: "lg", icon: "layout-dashboard", href: A.href("home") }),
         ui.button({ label: t("wel.cta.rankings"), variant: "secondary", size: "lg", href: A.href("rankings") })]
      : [ui.button({ label: t("wel.cta.start"), variant: "primary", size: "lg", href: A.href("sign-up") }),
         ui.button({ label: t("wel.cta.rankings"), variant: "secondary", size: "lg", href: A.href("rankings") })];
    return h("section", { class: "wl-hero", "aria-labelledby": "wl-h1" },
      h("div", { class: "wl-wrap wl-hero__top" },
        h("h1", { class: "wl-h1", id: "wl-h1" }, t("wel.h1")),
        h("p", { class: "wl-lead wl-hero__lead" }, t("wel.lead")),
        h("div", { class: "wl-hero__act" },
          h("div", { class: "wl-cta" }, cta),
          member ? null : h("p", { class: "wl-cta__alt" },
            t("wel.cta.noAccount"), " ", t("wel.cta.have"), " ", h("a", { href: A.href("sign-in") }, t("wel.cta.signIn"))))),
      board({ limit: 5, entrance: !landingPlayed, liveOn: ctx.liveOn, idPrefix: "wl-board" }));
  }

  // Sample split of each day's net gain into new stars and unstars (unstars are
  // invented): the one split in data.js that the repository page shows too.
  function splitDays(repo, days) {
    return AV.starSplit(repo.id, days).map(function (d) { return { gained: d.added, lost: d.removed, net: d.net, date: d.date }; });
  }

  function flowChart(repo) {
    const days = 30;
    const data = splitDays(repo, days);
    const maxUp = Math.max.apply(null, data.map(function (d) { return d.gained; }).concat([1]));
    const maxDown = Math.max.apply(null, data.map(function (d) { return d.lost; }).concat([1]));
    const W = days * 10, H = 100;
    // One scale for both directions, matching the repository page: small unstar bars are the true proportion.
    const span = maxUp + maxDown;
    const base = H * (maxUp / span);
    const sc = H / span;
    const svg = s("svg", { class: "wl-flow__svg", viewBox: "0 0 " + W + " " + H, preserveAspectRatio: "none", "aria-hidden": "true", focusable: "false" });
    svg.appendChild(s("line", { class: "wl-flow__base", x1: 0, x2: W, y1: base, y2: base }));
    data.forEach(function (d, k) {
      const x = k * 10 + 2;
      const today = k === days - 1;
      svg.appendChild(s("rect", { class: "wl-flow__up" + (today ? " is-today" : ""), x: x, width: 6, y: base - d.gained * sc, height: Math.max(0.5, d.gained * sc) }));
      svg.appendChild(s("rect", { class: "wl-flow__down" + (today ? " is-today" : ""), x: x, width: 6, y: base + 0.6, height: Math.max(1, d.lost * sc) }));
    });
    const title = t("wel.how.chartTitle", { repo: repo.id });
    const table = h("div", { class: "sr-only" }, h("table", null,
      h("caption", null, title + " (" + t("sample") + ")"),
      h("thead", null, h("tr", null, h("th", { scope: "col" }, t("wel.how.day")), h("th", { scope: "col" }, t("wel.how.gained")), h("th", { scope: "col" }, t("wel.how.lost")))),
      h("tbody", null, data.map(function (d) {
        return h("tr", null, h("th", { scope: "row" }, fmt.date(d.date, "day")), h("td", null, signed(d.gained)), h("td", null, minus(fmt.number(-d.lost))));
      }))));
    return h("figure", { class: "wl-flow" },
      h("figcaption", { class: "wl-flow__cap" },
        h("span", { class: "wl-flow__title" }, title),
        h("span", { class: "wl-flow__legend" },
          h("span", { class: "wl-key wl-key--up" }, t("wel.how.gained")),
          h("span", { class: "wl-key wl-key--down" }, t("wel.how.lost")),
          ui.badge(t("sample"), null, { icon: "info" }))),
      h("div", { class: "wl-flow__plot" }, svg),
      h("div", { class: "wl-flow__axis", "aria-hidden": "true" }, h("span", null, fmt.date(data[0].date, "day")), h("span", null, t("wel.how.chartToday"))),
      table);
  }

  // This morning's snapshot jobs, from the same sample the admin ingestion page reads.
  function snapshotJobs() {
    const ing = AVX.ingestion || {};
    const jobs = ing.jobs || [];
    const find = function (id) { return jobs.find(function (j) { return j.id === id; }) || null; };
    return { daily: find("github-daily"), hourly: find("github-hourly"), tracked: ing.current ? ing.current.reposTracked : null };
  }

  // The run that produced the board, as a timeline of today's jobs. It shows the
  // product's mechanics with the sample's own times and counts.
  function runLog() {
    const jobs = snapshotJobs();
    const row = function (time, name, detail, figure) {
      return h("li", { class: "wl-run__row" },
        h("span", { class: "wl-run__time" }, time),
        h("span", { class: "wl-run__what" }, h("span", { class: "wl-run__name" }, name), h("span", { class: "wl-run__detail" }, detail)),
        figure ? h("span", { class: "wl-run__figure t-num" }, figure) : null);
    };
    const items = [row(t("wel.run.ongoing"), t("wel.run.discover"), t("wel.run.discoverD"), null)];
    if (jobs.daily) {
      items.push(row(h("time", { datetime: jobs.daily.lastRun }, fmt.date(jobs.daily.lastRun, "time")), t("wel.run.daily"),
        t("wel.run.dailyD", { min: fmt.number(Math.round(jobs.daily.durationSec / 60)) }),
        jobs.tracked ? t("wel.run.dailyN", { n: fmt.number(jobs.daily.processed), total: fmt.number(jobs.tracked) }) : t("wel.run.repos", { n: fmt.number(jobs.daily.processed) })));
    }
    if (jobs.hourly) {
      items.push(row(h("time", { datetime: jobs.hourly.lastRun }, fmt.date(jobs.hourly.lastRun, "time")), t("wel.run.hourly"),
        t("wel.run.hourlyD"), t("wel.run.repos", { n: fmt.number(jobs.hourly.processed) })));
    }
    items.push(row(ui.liveIndicator({ types: ["rank-change"] }), t("wel.run.live"), t("wel.run.liveD"), null));
    return h("section", { class: "wl-run", "aria-labelledby": "wl-run-h" },
      h("div", { class: "wl-run__head" },
        h("h3", { class: "wl-run__h", id: "wl-run-h" }, t("wel.run.h")),
        ui.badge(t("sample"), null, { icon: "info" })),
      h("ol", { class: "wl-run__list" }, items),
      // The run counts the whole tracked set; the board ranks the sample's repositories.
      jobs.tracked ? h("p", { class: "wl-run__note" }, t("wel.run.sampleNote", { n: fmt.number(sampleSize()), total: fmt.number(jobs.tracked) })) : null);
  }

  function howSection() {
    const repo = (AV.repos || []).find(function (r) { return r.id === "astral-sh/uv"; }) || (AV.repos || [])[0];
    if (!repo) return null;
    // Today's 06:00 snapshot minus yesterday's. A day's unstars never change, so
    // today's new stars are the snapshot's net gain plus them.
    const snap = SNAP[repo.id] || { stars: repo.stars, day: repo.delta.day };
    const lost = splitDays(repo, 1)[0].lost;
    const daily = snapshotJobs().daily;
    const snapAt = daily ? new Date(daily.lastRun) : new Date(dayKey(A.now()) + "T06:00:00+07:00");
    const yday = new Date(snapAt.getTime() - 86400000);
    const snapTime = fmt.date(snapAt, "time");
    const term = function (num, cap, cls) {
      return h("div", { class: "wl-eq__term" + (cls ? " " + cls : "") },
        h("span", { class: "wl-eq__num" }, num), h("span", { class: "wl-eq__cap" }, cap));
    };
    return h("section", { class: "wl-sec wl-how", id: "wl-how", "aria-labelledby": "wl-how-h" },
      h("div", { class: "wl-wrap" },
        h("div", { class: "wl-sec__intro" },
          h("h2", { class: "wl-h2", id: "wl-how-h" }, t("wel.how.h2")),
          h("p", { class: "wl-lead" }, t("wel.how.lead"))),
        h("div", { class: "wl-eq", role: "group", "aria-label": t("wel.how.eqLabel", { repo: repo.id }) },
          term(fmt.number(snap.stars), t("wel.how.snapToday", { date: fmt.date(snapAt, "day"), time: snapTime })),
          h("span", { class: "wl-eq__op", "aria-hidden": "true" }, "−"),
          term(fmt.number(snap.stars - snap.day), t("wel.how.snapYesterday", { date: fmt.date(yday, "day"), time: snapTime })),
          h("span", { class: "wl-eq__op", "aria-hidden": "true" }, "="),
          term(signed(snap.day), t("wel.how.result", { repo: repo.id }), "wl-eq__result is-" + changeOf(snap.day))),
        h("p", { class: "wl-eq__split" },
          h("span", { class: "t-pos" }, t("wel.how.gainedN", { n: signed(snap.day + lost) })), " ",
          h("span", { class: "t-neg" }, t("wel.how.lostN", { n: signed(-lost) })), " ",
          h("span", null, t("wel.how.splitTail", { net: signed(snap.day) })),
          h("span", { class: "wl-eq__sample" }, " · " + t("sample"))),
        flowChart(repo),
        runLog()));
  }

  function feedSection() {
    const pick = ["n2", "n1", "n3", "n6", "n8"];
    const items = pick.map(function (id) { return (AV.news || []).find(function (n) { return n.id === id; }); }).filter(Boolean);
    const otherLocale = A.locale === "vi" ? "en" : "vi";
    return h("section", { class: "wl-sec wl-feed", id: "wl-feed", "aria-labelledby": "wl-feed-h" },
      h("div", { class: "wl-wrap wl-split" },
        h("div", { class: "wl-split__text" },
          h("h2", { class: "wl-h2", id: "wl-feed-h" }, t("wel.feed.h2")),
          h("p", { class: "wl-lead" }, t("wel.feed.lead")),
          h("p", { class: "wl-body" }, t("wel.feed.ui")),
          h("div", { class: "wl-cta" },
            ui.button({ label: t("wel.feed.open"), variant: "secondary", icon: "newspaper", href: A.href("feed") }),
            ui.button({ label: t("wel.feed.switch"), variant: "ghost", icon: "language", attrs: { lang: otherLocale, "data-focus-key": "wl-feed-locale" }, onClick: function () { relocale(otherLocale, "wl-feed-locale"); } }))),
        items.length
          ? h("ol", { class: "wl-items", "aria-label": t("wel.feed.listLabel") }, items.map(function (n) {
            const srcName = n.feed || t("src." + n.source);
            // The landing's one colour dimension is change, so the source stays neutral here.
            return h("li", { class: "wl-item" },
              h("div", { class: "wl-item__meta" },
                ui.badge(srcName, null),
                ui.badge(t("lang." + n.lang), null, { icon: "globe" }),
                h("span", { class: "wl-item__time" }, fmt.minutesAgo(n.minutesAgo)),
                n.score != null ? h("span", { class: "wl-item__score t-num" }, t("wel.feed.points", { n: fmt.number(n.score) })) : null),
              h("a", { class: "wl-item__title", lang: n.lang, href: A.href("feed", { item: n.id }) }, n.title),
              h("p", { class: "wl-item__excerpt", lang: n.lang }, n.excerpt),
              h("p", { class: "wl-item__src" }, ui.icon("link", 14), h("span", null, t("wel.feed.source", { domain: n.domain }))));
          }))
          : ui.empty({ icon: "inbox", title: t("wel.feed.empty"), headingLevel: "h3" })));
  }

  // The preview reads the same data the home tiles read, so a repository shows
  // the same figure here and in the app: "Rising" is the 7-day growth leader,
  // and every gain carries its sign, the change hue and its period.
  // Tiles are neutral; only a change (a signed gain) takes the change hue.
  function chg(v) { return "wl-chg is-" + changeOf(v); }

  // The latest digest edition as the digest page composes it, so the card shows
  // what the edition holds: its stories (the sample pool has fewer than the
  // edition's nominal count, and only the ones it has are listed), its releases,
  // and its repositories sorted by stars gained in the 7 days to its snapshot.
  // Prefer the core screens' edition builder (the one #digest and the home tile use) so the
  // landing card can never drift from the digest page; fall back to the local copy below.
  function latestEdition() {
    const core = window.AVCore && window.AVCore.digestEdition;
    const ed = core ? core() : null;
    if (ed && ed.digest && ed.counts) {
      return {
        d: ed.digest,
        repos: (ed.repos || []).map(function (x) { return { r: x.r, week: x.week }; }),
        counts: { stories: ed.counts.stories, repos: ed.counts.repos != null ? ed.counts.repos : (ed.repos || []).length, releases: ed.counts.releases }
      };
    }
    return localEdition();
  }
  function localEdition() {
    const d = (AVX.digests || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; })[0];
    if (!d) return null;
    const pool = AV.news || [];
    const releases = pool.filter(function (n) { return n.source === "release"; }).length;
    const age = Math.max(0, Math.round((Date.parse(dayKey(A.now())) - Date.parse(d.date)) / 86400000));
    // Today's edition quotes the snapshot as loaded; an older one reads the daily series.
    const weekGain = function (r) {
      if (!age) return (SNAP[r.id] || { week: r.delta.week }).week;
      const g = AV.dailyGains(r), n = g.length;
      let sum = 0;
      for (let i = n - 7 - age; i < n - age; i++) sum += g[i];
      return sum;
    };
    const all = AV.repos || [];
    const ids = d.topRepoIds.slice();
    all.slice().sort(function (a, b) { return weekGain(b) - weekGain(a); })
      .forEach(function (r) { if (ids.length < d.repos && ids.indexOf(r.id) < 0) ids.push(r.id); });
    const repos = ids.map(function (id) { return all.find(function (r) { return r.id === id; }); }).filter(Boolean)
      .map(function (r) { return { r: r, week: weekGain(r) }; })
      .sort(function (a, b) { return b.week - a.week; });
    return {
      d: d, repos: repos,
      counts: { stories: Math.min(d.stories, pool.length - releases), repos: repos.length, releases: Math.min(d.releases, releases) }
    };
  }

  function tileContent(id, ed) {
    const repos = AV.ranked ? AV.ranked("day") : [];
    const news = (AV.news || []).slice().sort(function (a, b) { return a.minutesAgo - b.minutesAgo; });
    const d = ed && ed.d;
    if (id === "pulse") {
      const total = repos.reduce(function (sum, r) { return sum + r.delta.day; }, 0);
      return [h("span", { class: "wl-tile__big t-num " + chg(total) }, signed(total)), h("span", { class: "wl-tile__line" }, t("pulse.stars"))];
    }
    if (id === "top-repos") return [h("ol", { class: "wl-tile__list" }, repos.slice(0, 3).map(function (r) {
      return h("li", null, h("span", { class: "t-repo wl-tile__repo" }, r.id), h("span", { class: "t-num " + chg(r.delta.day) }, signed(r.delta.day)));
    })), h("span", { class: "wl-tile__line" }, t("pulse.stars"))];
    if (id === "rising") {
      const r = (AV.repos || []).slice().sort(function (a, b) { return growthOf(b, "week") - growthOf(a, "week"); })[0];
      if (!r) return null;
      const g = growthOf(r, "week");
      return [h("span", { class: "t-repo wl-tile__repo" }, r.id),
        h("span", { class: "wl-tile__rate" }, h("span", { class: "t-num " + chg(g) }, pct(g)), " ", h("span", { class: "wl-tile__line" }, t("wel.tile.risingPeriod")))];
    }
    if (id === "latest-news") return h("ul", { class: "wl-tile__list wl-tile__list--news" }, news.slice(0, 3).map(function (n) {
      return h("li", { lang: n.lang }, h("span", { class: "wl-tile__headline" }, n.title));
    }));
    if (id === "releases") {
      const rel = news.find(function (n) { return n.source === "release"; });
      return rel ? [h("span", { class: "t-repo wl-tile__repo" }, rel.repo + " " + rel.version), h("span", { class: "wl-tile__line" }, fmt.minutesAgo(rel.minutesAgo))] : null;
    }
    if (id === "digest" && d) return [h("span", { class: "wl-tile__line" }, fmt.date(d.date + "T08:00:00+07:00", "day")), h("span", { class: "wl-tile__headline" }, A.loc(d.headline))];
    return null;
  }

  function homeSection() {
    const preset = homePresets[0];
    const ed = latestEdition();
    const d = ed && ed.d;
    const previewLabel = t("wel.home.preview", { name: t(preset.labelKey) });
    return h("section", { class: "wl-sec wl-home", "aria-labelledby": "wl-home-h" },
      h("div", { class: "wl-wrap wl-home__grid" },
        h("div", { class: "wl-home__bento" },
          h("h2", { class: "wl-h2", id: "wl-home-h" }, t("wel.home.h2")),
          h("p", { class: "wl-body" }, t("wel.home.text")),
          h("div", { class: "wl-mini", role: "img", "aria-label": previewLabel },
            preset.tiles.map(function (tile) {
              return h("div", { class: "wl-tile" + (tile.w >= 8 ? " is-wide" : ""), style: { "--tw": tile.w, "--th": tile.h } },
                h("span", { class: "wl-tile__name" }, t("w." + tile.id)),
                h("div", { class: "wl-tile__body" }, tileContent(tile.id, ed)));
            })),
          h("p", { class: "wl-caption" }, previewLabel)),
        d ? h("section", { class: "wl-digest", "aria-labelledby": "wl-digest-h" },
          h("h2", { class: "wl-h2 wl-digest__h", id: "wl-digest-h" }, t("wel.digest.h2")),
          h("p", { class: "wl-digest__date" }, fmt.date(d.date + "T08:00:00+07:00", "long")),
          h("p", { class: "wl-digest__headline" }, A.loc(d.headline)),
          h("p", { class: "wl-digest__counts" }, t("wel.digest.counts", { stories: fmt.number(ed.counts.stories), repos: fmt.number(ed.counts.repos), releases: fmt.number(ed.counts.releases) })),
          ed.repos.length ? h("div", { class: "wl-digest__ed" },
            h("p", { class: "wl-digest__repos-h", id: "wl-digest-repos-h" }, t("wel.digest.reposH")),
            h("ol", { class: "wl-digest__repos", "aria-labelledby": "wl-digest-repos-h" }, ed.repos.slice(0, 3).map(function (x) {
              return h("li", null, h("span", { class: "t-repo wl-digest__repo" }, x.r.id), h("span", { class: "t-num wl-digest__gain " + chg(x.week) }, signed(x.week)));
            }))) : null,
          ui.button({ label: t("wel.digest.read"), variant: "primary", size: "lg", icon: "book-open", className: "wl-digest__read", href: A.href("digest") }),
          h("p", { class: "wl-digest__note" }, t("wel.digest.offline"), " · ", t("sample"))) : null));
  }

  function agentSnippets() {
    const top = (AV.ranked ? AV.ranked("day") : []).slice(0, 3);
    const items = top.map(function (r, i) {
      return '    { "rank": ' + (i + 1) + ', "repo": "' + r.id + '", "netStars": ' + r.delta.day + ' }';
    }).join(",\n");
    return {
      rest: "curl \"https://feed.ariadnev.com/v1/rankings?period=day&limit=3\" \\\n  -H \"Authorization: Bearer $AVF_API_KEY\"\n\n{\n  \"period\": \"day\",\n  \"snapshotAt\": \"2026-11-23T06:00:00+07:00\",\n  \"updatedAt\": \"2026-11-23T08:30:00+07:00\",\n  \"items\": [\n" + items + "\n  ],\n  \"_links\": { \"self\": { \"href\": \"/v1/rankings?period=day&limit=3\" } }\n}",
      mcp: "{\n  \"mcpServers\": {\n    \"ariadnevfeed\": {\n      \"url\": \"https://feed.ariadnev.com/mcp\",\n      \"headers\": { \"Authorization\": \"Bearer $AVF_API_KEY\" }\n    }\n  }\n}",
      llms: "# AriadnevFeed\n\n> Repository growth rankings from daily star snapshots\n> (unstars included) and a Vietnamese and English tech feed.\n\n## Rankings\n- [Today](https://feed.ariadnev.com/rankings.md?period=day)\n- [This week](https://feed.ariadnev.com/rankings.md?period=week)\n\n## Digest\n- [Latest](https://feed.ariadnev.com/digest/latest.md)"
    };
  }

  function agentsSection() {
    const code = agentSnippets();
    const tabsDef = [
      { id: "rest", label: "REST API", note: "wel.agents.restNote" },
      { id: "mcp", label: "MCP", note: "wel.agents.mcpNote" },
      { id: "llms", label: "llms.txt", note: "wel.agents.llmsNote" }
    ];
    let current = "rest";
    const panel = h("div", { class: "wl-agents__panel", role: "tabpanel", id: "wl-agents-panel", tabindex: "-1" });
    const tabEls = [];
    // The copy button sits in a header row above the code, never on top of it:
    // the first line (the curl URL) is the longest and would run under it.
    function paintPanel() {
      const def = tabsDef.find(function (d) { return d.id === current; });
      const text = code[current];
      const pre = ui.codeBlock(text, { label: def.label, copy: false });
      const codeEl = pre.querySelector("code") || pre;
      panel.setAttribute("aria-labelledby", "wl-agents-tab-" + current);
      panel.replaceChildren(
        h("p", { class: "wl-agents__note" }, t(def.note), " ", h("span", { class: "wl-agents__sample" }, t("wel.agents.example"))),
        h("div", { class: "wl-code" },
          h("div", { class: "wl-code__head" },
            h("span", { class: "wl-code__label" }, def.label),
            ui.iconButton({ icon: "copy", label: t("a11y.copy"), size: "sm", variant: "ghost", onClick: function () { ui.copy(text, codeEl); } })),
          pre));
    }
    function select(id, focus) {
      current = id;
      tabEls.forEach(function (b) {
        const on = b.dataset.id === id;
        b.setAttribute("aria-selected", String(on));
        b.tabIndex = on ? 0 : -1;
        if (on && focus) b.focus();
      });
      paintPanel();
    }
    const tablist = h("div", { class: "wl-agents__tabs", role: "tablist", "aria-label": t("wel.agents.tabs") },
      tabsDef.map(function (d) {
        const b = h("button", { type: "button", role: "tab", class: "wl-pill", id: "wl-agents-tab-" + d.id, "aria-controls": "wl-agents-panel", dataset: { id: d.id }, onClick: function () { select(d.id, false); } }, d.label);
        tabEls.push(b);
        return b;
      }));
    tablist.addEventListener("keydown", function (e) {
      const keys = { ArrowRight: 1, ArrowLeft: -1 };
      let i = tabsDef.findIndex(function (d) { return d.id === current; });
      if (e.key in keys) i = (i + keys[e.key] + tabsDef.length) % tabsDef.length;
      else if (e.key === "Home") i = 0;
      else if (e.key === "End") i = tabsDef.length - 1;
      else return;
      e.preventDefault();
      select(tabsDef[i].id, true);
    });
    select("rest", false);
    return h("section", { class: "wl-sec wl-agents-sec", id: "wl-agents", "aria-labelledby": "wl-agents-h" },
      h("div", { class: "wl-wrap wl-agents" },
        h("div", { class: "wl-agents__text" },
          h("h2", { class: "wl-h2", id: "wl-agents-h" }, t("wel.agents.h2")),
          h("p", { class: "wl-lead" }, t("wel.agents.text")),
          tablist),
        panel));
  }

  // Every consent fact on the landing (the two outcomes, the choices that are
  // always kept, the one kind of data recorded, the purposes, what is never
  // affected and how to withdraw) comes from the one definition in
  // data-extra.js, so this section reads like onboarding and the account page.
  function consentTerms() {
    const c = AVX.consentTerms || {};
    return {
      version: c.version || "", purposes: c.purposes || [], dataCollected: c.dataCollected || [],
      choicesKept: c.choicesKept || [], choicesNote: c.choicesNote || null,
      withoutConsent: c.withoutConsent || null, withConsent: c.withConsent || null,
      notAffected: c.notAffected || [], withdraw: c.withdraw || null
    };
  }
  // "Without consent: your home ..." becomes "Your home ...": the column (or the
  // label in front of it on phones) already says which side a cell is on.
  function outcome(text) {
    const s = text ? A.loc(text) : "";
    const i = s.indexOf(": ");
    if (i < 1 || i > 40) return s;
    const rest = s.slice(i + 2);
    return rest.charAt(0).toLocaleUpperCase(A.locale) + rest.slice(1);
  }
  // The terms version ("2026-09") stays on one line: it never breaks at its hyphen.
  function withVersion(text, version) {
    const i = version ? text.indexOf(version) : -1;
    if (i < 0) return text;
    return [text.slice(0, i), h("span", { class: "wl-version" }, version), text.slice(i + version.length)];
  }
  // One row per fact: what it is, the default (no consent) and the opt-in side.
  // Called once per layout, because a DOM node can only live in one place.
  function privacyRows(terms) {
    // One item reads as plain text; two or more as a list.
    const list = function (items) {
      return items.length === 1 ? A.loc(items[0].label) : h("ul", { class: "wl-privacy__list" }, items.map(function (x) { return h("li", null, A.loc(x.label)); }));
    };
    const rows = [];
    if (terms.withoutConsent && terms.withConsent) rows.push({ what: t("wel.privacy.sum"), off: outcome(terms.withoutConsent), on: outcome(terms.withConsent) });
    if (terms.choicesKept.length) rows.push({ what: t("wel.privacy.choices"), sub: list(terms.choicesKept), off: t("wel.privacy.kept"), on: t("wel.privacy.kept") });
    if (terms.dataCollected.length) rows.push({ what: t("wel.privacy.data"), off: t("wel.privacy.dataOff"), on: list(terms.dataCollected) });
    terms.purposes.forEach(function (p) { rows.push({ what: A.loc(p.label), off: t("wel.privacy.own"), on: A.loc(p.detail) }); });
    return rows;
  }
  function privacySection() {
    const terms = consentTerms();
    // Wide: a three-column table. Narrow (the side column under 520px, so every
    // phone): one block per row, "Default: … → When you opt in: …", nothing
    // off-screen. CSS shows exactly one of the two, so only one is announced.
    const table = h("div", { class: "table-wrap wl-privacy__table" },
      h("table", { class: "table" },
        h("caption", { id: "wl-privacy-cap", class: "wl-privacy__cap" }, t("wel.privacy.cap")),
        h("thead", null, h("tr", null,
          h("th", { scope: "col" }, h("span", { class: "sr-only" }, t("wel.privacy.col.what"))),
          h("th", { scope: "col" }, t("wel.privacy.col.off")),
          h("th", { scope: "col" }, t("wel.privacy.col.on")))),
        h("tbody", null, privacyRows(terms).map(function (r) {
          return h("tr", null,
            h("th", { scope: "row" }, h("span", { class: "wl-privacy__what" }, r.what), r.sub || null),
            h("td", null, r.off),
            h("td", null, r.on));
        }))));
    const blocks = h("div", { class: "wl-pv" },
      h("h3", { class: "wl-privacy__cap", id: "wl-pv-h" }, t("wel.privacy.cap")),
      h("ul", { class: "wl-pv__rows", "aria-labelledby": "wl-pv-h" }, privacyRows(terms).map(function (r) {
        return h("li", { class: "wl-pv__row" },
          h("div", { class: "wl-pv__what" }, r.what),
          r.sub || null,
          h("div", { class: "wl-pv__side" }, h("span", { class: "wl-pv__k" }, t("wel.privacy.col.off") + ":"), " ", r.off),
          h("div", { class: "wl-pv__side wl-pv__side--on" },
            ui.icon("arrow-right", 14),
            h("span", null, h("span", { class: "wl-pv__k" }, t("wel.privacy.col.on") + ":"), " ", r.on)));
      })));
    return h("section", { class: "wl-sec wl-privacy", id: "wl-privacy", "aria-labelledby": "wl-privacy-h" },
      h("div", { class: "wl-wrap wl-split" },
        h("div", { class: "wl-split__text" },
          h("h2", { class: "wl-h2", id: "wl-privacy-h" }, t("wel.privacy.h2")),
          h("p", { class: "wl-lead" }, withVersion(t("wel.privacy.text", { version: terms.version }), terms.version)),
          h("p", { class: "wl-body" }, t("wel.privacy.ai"))),
        h("div", { class: "wl-privacy__side" },
          table,
          blocks,
          terms.choicesNote ? h("p", { class: "wl-privacy__note" }, A.loc(terms.choicesNote)) : null,
          h("div", { class: "wl-privacy__after" },
            h("h3", { class: "wl-privacy__h" }, t("wel.privacy.unaffected")),
            h("ul", { class: "wl-privacy__list" }, terms.notAffected.map(function (n) { return h("li", null, A.loc(n.label)); })),
            terms.withdraw ? h("p", { class: "wl-privacy__withdraw" }, A.loc(terms.withdraw)) : null))));
  }

  // The page's one brand moment: a cyan field around the closing call to action.
  function closeSection() {
    const member = A.session.isMember();
    return h("section", { class: "wl-sec wl-field wl-field--close", "aria-labelledby": "wl-close-h" },
      h("div", { class: "wl-wrap wl-close" },
        h("h2", { class: "wl-close__h", id: "wl-close-h" }, t("wel.close.h2")),
        h("p", { class: "wl-field__lead" }, member ? t("wel.close.member") : t("wel.close.text")),
        h("div", { class: "wl-close__actions" },
          member
            ? h("a", { class: "wl-btn-ink", href: A.href("home") }, ui.icon("layout-dashboard", 18), h("span", null, t("wel.openHome")))
            : [h("a", { class: "wl-btn-ink", href: A.href("sign-up") }, ui.icon("user", 18), h("span", null, t("wel.cta.start"))),
               h("a", { class: "wl-close__link", href: A.href("sign-in") }, t("wel.close.signIn"))])));
  }

  function footer() {
    const link = function (route, key) { return h("li", null, h("a", { href: A.href(route) }, t(key))); };
    const member = A.session.isMember();
    return h("footer", { class: "wl-foot" },
      h("div", { class: "wl-wrap wl-foot__grid" },
        h("div", { class: "wl-foot__brand" },
          h("a", { class: "brand", href: A.href("welcome"), "aria-label": t("app.name") }, ui.brandMark(24),
            h("span", { class: "brand__word", "aria-hidden": "true" }, "Ariadnev", h("span", null, "Feed"))),
          h("p", { class: "wl-caption" }, t("brand.tagline")),
          h("p", { class: "wl-caption" }, t("wel.foot.family"))),
        h("nav", { class: "wl-foot__col", "aria-labelledby": "wl-foot-product" },
          h("h2", { class: "wl-foot__h", id: "wl-foot-product" }, t("wel.foot.product")),
          h("ul", null, link("rankings", "nav.rankings"), link("feed", "nav.feed"), link("digest", "nav.digest"), link("search", "nav.search"))),
        h("nav", { class: "wl-foot__col", "aria-labelledby": "wl-foot-account" },
          h("h2", { class: "wl-foot__h", id: "wl-foot-account" }, t("wel.foot.account")),
          h("ul", null, member
            ? [link("home", "nav.home"), link("account", "nav.account"), link("account-privacy", "nav.privacy")]
            : [link("sign-in", "top.signIn"), link("sign-up", "route.sign-up")])),
        h("nav", { class: "wl-foot__col", "aria-labelledby": "wl-foot-proto" },
          h("h2", { class: "wl-foot__h", id: "wl-foot-proto" }, t("proto.title")),
          h("ul", null, link("kit", "nav.kit")))),
      h("div", { class: "wl-wrap wl-foot__base" },
        h("p", { class: "wl-caption" }, t("proto.note")),
        h("p", { class: "wl-caption" }, "© 2026 Ariadnev")));
  }

  let landingPlayed = false;

  A.register({
    id: "welcome",
    match: "welcome",
    layout: "bare",
    access: "any",
    titleKey: "route.welcome",
    render: function (ctx) {
      const page = h("div", { class: "wl" },
        landingHeader(),
        h("div", { class: "wl-main" },
          hero(ctx),
          howSection(),
          feedSection(),
          homeSection(),
          agentsSection(),
          privacySection(),
          closeSection()),
        footer());
      landingPlayed = true;
      return page;
    }
  });

  /* ---------- System screens ---------- */
  function sysPage(opts) {
    return h("div", { class: "sx sx--" + opts.kind },
      header({ sticky: false }),
      h("div", { class: "sx-body" },
        h("div", { class: "sx-copy" },
          h("h1", { class: "sx-h1" }, opts.title),
          opts.text ? h("p", { class: "sx-lead" }, opts.text) : null,
          opts.actions ? h("div", { class: "sx-actions" }, opts.actions) : null,
          opts.extra || null),
        opts.art ? h("div", { class: "sx-art" }, opts.art) : null),
      h("p", { class: "sx-foot" }, t("proto.note")));
  }

  function routeTitle(name) {
    const r = (A.routes || []).find(function (p) { return p.match === name || (/-$/.test(p.match) && name.indexOf(p.match) === 0); });
    return r && r.titleKey ? t(r.titleKey) : "#" + name;
  }

  // Edit distance for "did you mean" on the 404 screen.
  function distance(a, b) {
    const m = a.length, n = b.length;
    if (!m) return n;
    if (!n) return m;
    let prev = [];
    for (let j = 0; j <= n; j++) prev[j] = j;
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[n];
  }
  function allowedFor(access) {
    const role = A.session.role;
    if (access === "admin") return role === "admin";
    if (access === "member") return role !== "guest";
    if (access === "guest-only") return role === "guest";
    return true;
  }
  // How far a typed word is from a candidate, 0 (same) to 1 (unrelated). A word
  // that starts the candidate, or holds it, only counts when it covers most of
  // it, so a short word such as "not" never matches "notifications".
  function closeness(w, key) {
    if (w === key) return 0;
    const shorter = Math.min(w.length, key.length), longer = Math.max(w.length, key.length);
    if (shorter >= 4 && shorter / longer >= 0.6 && (key.indexOf(w) === 0 || w.indexOf(key) === 0)) return 0.1;
    return distance(w, key) / longer;
  }
  const SUGGEST_MAX = 0.3;
  // A repository-shaped address ("repo-ollama--olama", "ollama--olama") is
  // compared as owner/name with every repository the sample tracks, under the
  // same threshold as routes. Returns [{ id, slug }], closest first.
  function repoQuery(name) {
    const parts = String(name || "").toLowerCase().replace(/^repo-/, "").split("--");
    return parts.length === 2 && parts[0] && parts[1] ? { owner: parts[0], name: parts[1], full: parts[0] + "/" + parts[1] } : null;
  }
  function nearRepos(name, max) {
    const rq = repoQuery(name);
    if (!rq) return [];
    return (AV.repos || []).map(function (r) {
      return { id: r.id, slug: A.repoSlug(r.id), score: closeness(rq.full, r.id.toLowerCase()) };
    }).filter(function (x) { return x.score <= SUGGEST_MAX; })
      .sort(function (a, b) { return a.score - b.score; })
      .slice(0, max || 3)
      .map(function (x) { return { id: x.id, slug: x.slug }; });
  }
  // What to search for when nothing matches: the words of the address, without
  // the route prefix ("repo-ollama--olama" searches "ollama olama").
  function searchText(name) {
    const rq = repoQuery(name);
    return rq ? rq.owner + " " + rq.name : String(name || "").replace(/[-_]+/g, " ").trim();
  }
  function suggestions(name) {
    const q = String(name || "").toLowerCase();
    if (!q) return [];
    const repos = nearRepos(name, 3);
    if (repos.length) return repos.map(function (r) { return { route: "repo-" + r.slug, label: r.id, repo: true }; });
    const cands = [];
    (A.routes || []).forEach(function (r) {
      if (/-$/.test(r.match) || !allowedFor(r.access) || r.match === "kit" || r.system) return;
      // "account-privacy" is also found as "privacy".
      [r.match].concat(r.match.split("-").filter(function (p) { return p.length >= 4 && p !== r.match; })).forEach(function (key) {
        cands.push({ route: r.match, label: t(r.titleKey), key: key });
      });
    });
    (AV.repos || []).forEach(function (r) {
      const slug = A.repoSlug(r.id);
      cands.push({ route: "repo-" + slug, label: r.id, key: slug.toLowerCase(), repo: true });
      cands.push({ route: "repo-" + slug, label: r.id, key: r.name.toLowerCase(), repo: true });
    });
    // Compare the whole name and each hyphen-separated word of four or more
    // letters, so "#nope-rankng" still finds "rankings".
    const words = [q].concat(q.split(/[-_]+/).filter(function (w) { return w.length >= 4 && w !== q; }));
    const scored = cands.filter(function (c) { return c.key.length >= 3 || words.indexOf(c.key) >= 0; }).map(function (c) {
      let best = 1;
      words.forEach(function (w) { best = Math.min(best, closeness(w, c.key)); });
      return { c: c, score: best };
    }).filter(function (x) { return x.score <= SUGGEST_MAX; }).sort(function (a, b) { return a.score - b.score; });
    const seen = {};
    const out = [];
    scored.forEach(function (x) { if (!seen[x.c.route] && out.length < 3) { seen[x.c.route] = true; out.push(x.c); } });
    return out;
  }
  // When nothing is close: the three places most visits start from.
  function destinations() {
    return ["rankings", "feed", "digest"].map(function (id) {
      const r = (A.routes || []).find(function (p) { return p.match === id; });
      return r && allowedFor(r.access) ? { route: id, label: t(r.titleKey) } : null;
    }).filter(Boolean);
  }

  function cliffArt(name) {
    const W = 640, H = 300, L = 24, R = 600, T = 24, B = 236;
    const n = 60;
    const r = AV.rng ? AV.rng(404) : Math.random;
    const raw = [];
    let v = 0;
    for (let i = 0; i < n; i++) {
      v += 0.4 + Math.pow(i / n, 1.6) * 2.2 + (r() - 0.35) * 0.5;
      raw.push(v);
    }
    const lo = raw[0], hi = raw[n - 1];
    const pts = raw.map(function (x, i) { return [L + (i / (n - 1)) * (R - L), B - (0.16 + 0.7 * (x - lo) / (hi - lo)) * (B - T)]; });
    const d = pts.map(function (p, i) { return (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" ");
    const last = pts[pts.length - 1];
    const drop = "M" + last[0].toFixed(1) + " " + last[1].toFixed(1) + " L" + (last[0] + 6).toFixed(1) + " " + (last[1] + 14).toFixed(1) + " L" + (last[0] + 10).toFixed(1) + " " + (H + 40);
    const svg = s("svg", { class: "sx-cliff", viewBox: "0 0 " + W + " " + H, "aria-hidden": "true", focusable: "false" });
    [0, 1, 2, 3].forEach(function (k) {
      const y = T + k * (B - T) / 3;
      svg.appendChild(s("line", { class: k === 3 ? "sx-cliff__axis" : "sx-cliff__grid", x1: L, x2: R + 30, y1: y, y2: y }));
    });
    const line = s("path", { class: "sx-cliff__line", d: d });
    const fall = s("path", { class: "sx-cliff__fall", d: drop });
    const dots = s("g", { class: "sx-cliff__dots" });
    pts.forEach(function (p, i) { if (i % 6 === 0) dots.appendChild(s("circle", { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: 2.6 })); });
    const mark = s("g", { class: "sx-cliff__mark" },
      s("line", { x1: R + 10, x2: R + 10, y1: T - 6, y2: B, class: "sx-cliff__today" }),
      s("circle", { cx: R + 10, cy: B, r: 4.5, class: "sx-cliff__zero" }));
    svg.appendChild(line);
    svg.appendChild(dots);
    svg.appendChild(fall);
    svg.appendChild(mark);
    const wrap = h("figure", { class: "sx-figure", role: "img", "aria-label": t("sx.nf.chart", { route: name }) },
      h("figcaption", { class: "sx-figure__head", "aria-hidden": "true" },
        h("span", { class: "t-repo" }, "#" + name),
        h("span", { class: "sx-figure__zero" }, t("sx.nf.zero"))),
      h("div", { class: "sx-figure__plot" }, svg),
      h("div", { class: "sx-figure__axis", "aria-hidden": "true" }, h("span", null, t("sx.nf.ago")), h("span", null, t("wel.how.chartToday"))));
    afterPaint(function () {
      if (!svg.isConnected || reduced()) return;
      const len = line.getTotalLength ? line.getTotalLength() : 1000;
      const flen = fall.getTotalLength ? fall.getTotalLength() : 200;
      const draw = dur("--dur-4") * 2;
      line.style.strokeDasharray = len; fall.style.strokeDasharray = flen;
      anim(line, [{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: draw, easing: A.token("--ease-out"), fill: "backwards" });
      anim(dots, [{ opacity: 0 }, { opacity: 1 }], { duration: dur("--dur-3"), delay: draw * 0.6, fill: "backwards" });
      anim(fall, [{ strokeDashoffset: flen }, { strokeDashoffset: 0 }], { duration: dur("--dur-4"), delay: draw, easing: A.token("--ease-in"), fill: "backwards" });
      anim(mark, [{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], { duration: dur("--dur-3"), delay: draw + dur("--dur-4"), fill: "backwards" });
    });
    return wrap;
  }

  A.systemScreen("not-found", {
    titleKey: "sx.nf.title",
    render: function (ctx) {
      const name = ctx.name || "";
      const sugg = suggestions(name);
      const q = searchText(name);
      const actions = [
        ui.button({ label: t("sys.goHome"), variant: "primary", icon: "home", href: A.href(A.session.isMember() ? "home" : "welcome") }),
        ui.button({ label: q ? t("sx.nf.search", { q: q }) : t("sys.openPalette"), variant: "secondary", icon: "search", onClick: function () { A.openPalette(q); } })
      ];
      // Close matches when there are any; otherwise the usual places to start.
      const list = sugg.length ? sugg : destinations();
      const extra = list.length ? h("nav", { class: "sx-suggest", "aria-labelledby": "sx-suggest-h" },
        h("h2", { class: "sx-suggest__h", id: "sx-suggest-h" }, t(sugg.length ? "sx.nf.suggest" : "sx.nf.instead")),
        h("ul", null, list.map(function (c) {
          return h("li", null, h("a", { href: A.href(c.route) }, ui.icon(c.repo ? "git-branch" : "arrow-right", 16),
            h("span", { class: c.repo ? "t-repo" : null }, c.label), h("span", { class: "sx-suggest__route" }, "#" + c.route)));
        }))) : null;
      return sysPage({ kind: "nf", title: t("sx.nf.h1"), text: t("sx.nf.text", { route: name }), actions: actions, extra: extra, art: cliffArt(name) });
    }
  });

  function lockedArt(area) {
    const widths = [78, 64, 52, 40, 31];
    const rowsEl = h("ol", { class: "sx-locked__rows", "aria-hidden": "true" }, widths.map(function (w, i) {
      return h("li", { class: "sx-locked__row", style: { "--w": w + "%", "--delay": (i * 80) + "ms" } },
        h("span", { class: "sx-locked__rank" }, fmt.number(i + 1)),
        h("span", { class: "sx-locked__bar" }),
        h("span", { class: "sx-locked__num" }, ui.icon("lock", 14)));
    }));
    const fig = h("figure", { class: "sx-figure sx-locked", role: "img", "aria-label": t("sx.fb.art", { area: area }) },
      h("figcaption", { class: "sx-figure__head", "aria-hidden": "true" },
        h("span", { class: "sx-locked__title" }, area),
        h("span", { class: "sx-locked__badge" }, ui.icon("lock", 12), t("sx.fb.locked"))),
      rowsEl,
      h("p", { class: "sx-locked__cap", "aria-hidden": "true" }, t("sx.fb.caption")));
    if (!reduced()) {
      rowsEl.querySelectorAll(".sx-locked__row").forEach(function (li) { li.classList.add("is-pending"); });
      afterPaint(function () { rowsEl.querySelectorAll(".sx-locked__row").forEach(function (li) { li.classList.remove("is-pending"); }); });
    }
    return fig;
  }

  A.systemScreen("forbidden", {
    titleKey: "sx.fb.title",
    render: function (ctx) {
      const role = A.session.role;
      const area = routeTitle(ctx.name || "admin");
      const text = role === "guest" ? t("sx.fb.guest", { area: area }) : t("sx.fb.member", { role: t("role." + role), area: area });
      const actions = [];
      if (role === "guest") {
        actions.push(ui.button({ label: t("sx.fb.signIn"), variant: "primary", icon: "log-in", href: A.href("sign-in", { "return": ctx.name }) }));
      } else {
        actions.push(ui.button({ label: t("sys.goHome"), variant: "primary", icon: "home", href: A.href("home") }));
      }
      actions.push(ui.button({ label: t("sys.back"), variant: "secondary", icon: "arrow-left", onClick: function () { history.back(); } }));
      const proto = h("div", { class: "sx-proto", role: "group", "aria-labelledby": "sx-proto-h" },
        h("p", { class: "sx-proto__h", id: "sx-proto-h" }, ui.badge(t("proto.title"), "warn"), h("span", null, t("sx.fb.protoNote"))),
        ui.button({ label: t("sx.fb.asAdmin"), variant: "secondary", size: "sm", icon: "shield", onClick: function () { A.session.signIn("admin", A.session.provider || "github"); } }));
      return sysPage({ kind: "fb", title: t("sx.fb.h1"), text: text, actions: actions, extra: proto, art: lockedArt(area) });
    }
  });

  const retries = {};
  A.systemScreen("error", {
    titleKey: "sx.err.title",
    render: function (ctx, err) {
      const name = ctx.name || "";
      const message = err ? (err.message || String(err)) : t("sx.err.unknown");
      const detail = err ? String(err.stack || err) : "";
      const tries = retries[name] || 0;
      const at = fmt.date(A.now(), "time");
      const art = h("figure", { class: "sx-figure sx-broken", role: "img", "aria-label": t("sx.err.snap", { route: name, time: at }) + ". " + message },
        h("figcaption", { class: "sx-figure__head", "aria-hidden": "true" },
          h("span", null, t("sx.err.snap", { route: name, time: at })),
          h("span", { class: "sx-broken__status" }, ui.icon("x-circle", 14), t("sx.err.status"))),
        h("div", { class: "sx-broken__frame", "aria-hidden": "true" },
          h("span", { class: "sx-broken__line" }), h("span", { class: "sx-broken__line" }), h("span", { class: "sx-broken__line sx-broken__line--short" }),
          h("code", { class: "sx-broken__msg" }, message)));
      const actions = [
        ui.button({ label: t("sys.retry"), variant: "primary", icon: "refresh", onClick: function () {
          retries[name] = (retries[name] || 0) + 1;
          A.navigate(name || (A.session.isMember() ? "home" : "welcome"), ctx.query, { force: true });
        } }),
        ui.button({ label: t("sys.goHome"), variant: "secondary", icon: "home", href: A.href(A.session.isMember() ? "home" : "welcome") }),
        detail ? ui.button({ label: t("sx.err.copy"), variant: "ghost", icon: "copy", onClick: function () { ui.copy(detail); } }) : null
      ];
      const extra = [
        tries ? ui.banner({ tone: "warn", text: t("sx.err.again", { n: fmt.number(tries + 1) }) }) : null,
        detail ? h("details", { class: "sx-details" }, h("summary", null, ui.icon("chevron-right", 16), h("span", null, t("sys.error.details"))), ui.codeBlock(detail, { copy: false, label: t("sys.error.details") })) : null
      ];
      return sysPage({ kind: "err", title: t("sx.err.h1"), text: t("sx.err.text", { route: name }), actions: actions, extra: extra, art: art });
    }
  });

  /* ---------- Strings ---------- */
  A.i18n.add({
    vi: {
      "wel.nav.label": "Mục trên trang",
      "wel.nav.how": "Cách xếp hạng",
      "wel.nav.feed": "Tin",
      "wel.nav.agents": "Cho agent",
      "wel.nav.privacy": "Quyền riêng tư",
      "wel.openHome": "Mở trang chủ",
      "wel.h1": "Hôm nay, mã nguồn mở nào đang lên?",
      "wel.lead": "Bảng xếp hạng tính từ ảnh chụp star hằng ngày của chính chúng tôi, đã trừ lượt bỏ star, đặt cạnh tin công nghệ tiếng Việt và tiếng Anh, giữ nguyên ngôn ngữ gốc.",
      "wel.cta.start": "Tạo tài khoản",
      "wel.cta.rankings": "Xem xếp hạng hôm nay",
      "wel.cta.noAccount": "Đọc xếp hạng và tin không cần tài khoản.",
      "wel.cta.have": "Đã có tài khoản?",
      "wel.cta.signIn": "Đăng nhập",
      "wel.board.title.day": "Star tăng ròng trong 24 giờ",
      "wel.board.title.week": "Star tăng ròng trong 7 ngày",
      "wel.board.title.month": "Star tăng ròng trong 30 ngày",
      "wel.board.live": "Trực tiếp, cập nhật {time}",
      "wel.board.meta": "Xếp hạng trong {n} repo mẫu",
      "wel.board.legend": "Độ dài thanh: star tăng ròng so với hạng 1",
      "wel.board.period": "Khoảng thời gian",
      "wel.board.row": "Hạng {rank}: {repo}, {gain} star, viết bằng {lang}",
      "wel.board.moved": "{repo} lên hạng {rank}",
      "wel.board.note": "Tăng ròng = star mới − lượt bỏ star, giữa hai ảnh chụp.",
      "wel.board.all": "Toàn bộ bảng xếp hạng",
      "wel.board.empty.title": "Chưa có ảnh chụp hôm nay",
      "wel.board.empty.text": "Lượt chụp hằng ngày chưa xong. Bảng sẽ hiện khi có số liệu.",
      "wel.how.h2": "Không phải trang trending. Là một phép trừ.",
      "wel.how.lead": "Mỗi sáng chúng tôi ghi lại số star của từng repo đang theo dõi. Thứ hạng là chênh lệch giữa hai ảnh chụp, nên lượt bỏ star cũng được tính.",
      "wel.how.eqLabel": "Phép tính tăng ròng của {repo}",
      "wel.how.snapToday": "Ảnh chụp {time} hôm nay, {date}",
      "wel.how.snapYesterday": "Ảnh chụp {time} hôm qua, {date}",
      "wel.how.result": "Tăng ròng của {repo}",
      "wel.how.gainedN": "{n} star mới,",
      "wel.how.lostN": "{n} lượt bỏ star,",
      "wel.how.splitTail": "còn lại {net}.",
      "wel.how.chartTitle": "30 ngày của {repo}: star mới và lượt bỏ star mỗi ngày",
      "wel.how.gained": "Star mới",
      "wel.how.lost": "Lượt bỏ star",
      "wel.how.day": "Ngày",
      "wel.how.chartToday": "Hôm nay",
      "wel.run.h": "Lượt chạy sáng nay",
      "wel.run.ongoing": "Liên tục",
      "wel.run.discover": "Tìm repo mới để theo dõi",
      "wel.run.discoverD": "GitHub Search API và GH Archive gợi ý ứng viên. Gợi ý không bao giờ vào thứ hạng.",
      "wel.run.daily": "Ảnh chụp star hằng ngày",
      "wel.run.dailyD": "Ghi số star của mọi repo đang theo dõi, xong sau {min} phút. Thứ hạng ngày so ảnh chụp này với ảnh chụp hôm qua.",
      "wel.run.dailyN": "{n} / {total} repo",
      "wel.run.hourly": "Chụp lại repo đang nóng",
      "wel.run.hourlyD": "Repo tăng nhanh được chụp thêm mỗi giờ, nên bảng không phải đợi tới sáng mai.",
      "wel.run.repos": "{n} repo",
      "wel.run.live": "Thứ hạng thay đổi",
      "wel.run.liveD": "Bảng trên trang này tự cập nhật, không cần tải lại.",
      "wel.run.sampleNote": "Bảng ở đầu trang chỉ xếp hạng một mẫu {n} repo lấy từ {total} repo đang theo dõi.",
      "wel.feed.h2": "Tin giữ nguyên tiếng gốc, luôn dẫn về nguồn.",
      "wel.feed.lead": "Hacker News, GitHub Releases, dev.to và các nguồn RSS tiếng Việt, tiếng Anh do quản trị viên duyệt. Mỗi tin có tiêu đề, đoạn trích được phép và đường dẫn tới bài gốc, không chép toàn văn.",
      "wel.feed.ui": "Giao diện có tiếng Việt và tiếng Anh. Tin thì giữ nguyên ngôn ngữ người viết chọn.",
      "wel.feed.open": "Mở luồng tin",
      "wel.feed.switch": "Switch to English",
      "wel.feed.listLabel": "Tin mẫu",
      "wel.feed.points": "{n} điểm",
      "wel.feed.source": "Nguồn: {domain}",
      "wel.feed.empty": "Chưa có tin nào",
      "wel.home.h2": "Trang chủ dạng bento, do bạn sắp.",
      "wel.home.text": "Kéo ô để đổi chỗ, kéo góc để đổi cỡ, bỏ ô không cần. Bắt đầu từ một bố cục có sẵn khi tạo tài khoản.",
      "wel.home.preview": "Xem trước bố cục “{name}” với dữ liệu mẫu",
      "wel.tile.risingPeriod": "trong 7 ngày",
      "wel.digest.h2": "Mỗi sáng một bản tin.",
      "wel.digest.counts": "{stories} tin · {repos} repo · {releases} bản phát hành",
      "wel.digest.reposH": "Repo nổi bật theo star tăng 7 ngày",
      "wel.digest.read": "Đọc bản tin hôm nay",
      "wel.digest.offline": "Cài ứng dụng để đọc bản tin đã lưu cả khi mất mạng",
      "wel.agents.h2": "Cho agent: API, MCP và llms.txt.",
      "wel.agents.text": "Cùng bảng xếp hạng và luồng tin, ở dạng máy đọc được. Khoá API tạo trong trang tài khoản.",
      "wel.agents.tabs": "Giao diện cho agent",
      "wel.agents.example": "Ví dụ với dữ liệu mẫu.",
      "wel.agents.restNote": "Phản hồi JSON kèm liên kết HAL-FORMS.",
      "wel.agents.mcpNote": "Kết nối agent qua MCP để hỏi xếp hạng, tin và bản tin.",
      "wel.agents.llmsNote": "Bản tóm tắt cho mô hình ngôn ngữ, cập nhật mỗi ngày.",
      "wel.privacy.h2": "Cá nhân hoá là một lựa chọn, không phải mặc định.",
      "wel.privacy.text": "Bạn đồng ý riêng theo một phiên bản điều khoản rõ ràng (hiện là {version}) và rút lại bất cứ lúc nào.",
      "wel.privacy.ai": "AI là tuỳ chọn và chạy bằng khoá của chính bạn: mã hoá phía máy chủ, không ghi log, không bao giờ trả lại qua API. Nội dung công khai không dùng AI trả phí của nền tảng.",
      "wel.privacy.cap": "Điều gì thay đổi khi bạn đồng ý",
      "wel.privacy.col.what": "Mục",
      "wel.privacy.sum": "Tóm lại",
      "wel.privacy.choices": "Lựa chọn của bạn",
      "wel.privacy.kept": "Lưu và áp dụng",
      "wel.privacy.data": "Dữ liệu ghi lại",
      "wel.privacy.dataOff": "Không ghi lại gì bạn mở",
      "wel.privacy.own": "Chỉ theo lựa chọn của bạn",
      "wel.privacy.unaffected": "Không bị ảnh hưởng, dù bạn chọn gì",
      "wel.privacy.col.off": "Mặc định",
      "wel.privacy.col.on": "Khi bạn đồng ý",
      "wel.close.h2": "Mỗi sáng, bắt đầu từ đây.",
      "wel.close.text": "Tạo tài khoản để lưu repo, gom bộ sưu tập và sắp trang chủ của riêng bạn.",
      "wel.close.member": "Trang chủ của bạn đã sẵn sàng.",
      "wel.close.signIn": "Tôi đã có tài khoản",
      "wel.foot.product": "Sản phẩm",
      "wel.foot.account": "Tài khoản",
      "wel.foot.family": "AriadnevFeed thuộc họ sản phẩm Ariadnev.",
      "preset.balanced": "Cân bằng",
      "preset.balanced.text": "Repo và tin chia đều, có nhịp hôm nay và bản tin.",
      "preset.repos": "Repo trước",
      "preset.repos.text": "Bảng repo tăng nhanh chiếm chỗ lớn nhất, kèm ngôn ngữ và bản phát hành.",
      "preset.news": "Tin trước",
      "preset.news.text": "Tin mới chiếm chỗ lớn nhất, kèm bản tin và nguồn tiếng Việt.",
      "preset.minimal": "Tối giản",
      "preset.minimal.text": "Ba ô: nhịp hôm nay, repo tăng nhanh và tin mới.",
      "sx.nf.title": "Không tìm thấy trang",
      "sx.nf.h1": "Trang này rơi khỏi bảng xếp hạng.",
      "sx.nf.text": "Chúng tôi chụp hàng chục nghìn repo mỗi ngày, nhưng không có ảnh chụp nào cho #{route}. Địa chỉ có thể đã đổi, bị gõ nhầm hoặc chưa từng tồn tại.",
      "sx.nf.chart": "Hình minh hoạ: đường star của #{route} rơi khỏi đáy biểu đồ hôm nay.",
      "sx.nf.zero": "hôm nay: 0 ảnh chụp",
      "sx.nf.ago": "90 ngày trước",
      "sx.nf.suggest": "Có phải bạn tìm",
      "sx.nf.instead": "Nơi nên bắt đầu",
      "sx.nf.search": "Tìm “{q}”",
      "sx.fb.title": "Cần quyền quản trị",
      "sx.fb.h1": "Bảng này chỉ mở cho quản trị viên.",
      "sx.fb.member": "Bạn đang đăng nhập với vai trò {role}. {area} cần quyền quản trị viên.",
      "sx.fb.guest": "Bạn đang xem với tư cách khách. Đăng nhập bằng tài khoản quản trị viên để mở {area}.",
      "sx.fb.caption": "Hàng thì thấy, số thì không.",
      "sx.fb.art": "Bảng {area} đã khoá, các con số bị che.",
      "sx.fb.locked": "Đã khoá",
      "sx.fb.signIn": "Đăng nhập bằng tài khoản quản trị",
      "sx.fb.asAdmin": "Vào với vai trò Quản trị viên",
      "sx.fb.protoNote": "Lối tắt chỉ có trong bản mẫu.",
      "sx.err.title": "Lỗi hiển thị",
      "sx.err.h1": "Màn hình này không dựng được.",
      "sx.err.text": "Lỗi xảy ra khi hiển thị #{route}, không phải do thao tác của bạn. Hãy thử lại; nếu vẫn lỗi, sao chép chi tiết kỹ thuật rồi quay về trang chủ.",
      "sx.err.snap": "Ảnh chụp #{route} lúc {time}",
      "sx.err.status": "Không dựng được",
      "sx.err.copy": "Sao chép chi tiết",
      "sx.err.again": "Vẫn lỗi sau {n} lần thử. Sao chép chi tiết kỹ thuật để báo lỗi.",
      "sx.err.unknown": "Không có thông báo lỗi."
    },
    en: {
      "wel.nav.label": "On this page",
      "wel.nav.how": "How ranking works",
      "wel.nav.feed": "News",
      "wel.nav.agents": "For agents",
      "wel.nav.privacy": "Privacy",
      "wel.openHome": "Open your home",
      "wel.h1": "What's rising in open source today?",
      "wel.lead": "Rankings computed from our own daily star snapshots, unstars subtracted, beside tech news in Vietnamese and English, each item kept in its original language.",
      "wel.cta.start": "Create an account",
      "wel.cta.rankings": "See today's rankings",
      "wel.cta.noAccount": "Rankings and news need no account.",
      "wel.cta.have": "Already have one?",
      "wel.cta.signIn": "Sign in",
      "wel.board.title.day": "Net stars gained in 24 hours",
      "wel.board.title.week": "Net stars gained in 7 days",
      "wel.board.title.month": "Net stars gained in 30 days",
      "wel.board.live": "Live, updated {time}",
      "wel.board.meta": "Ranked among {n} sample repositories",
      "wel.board.legend": "Bar length: net stars gained, relative to #1",
      "wel.board.period": "Period",
      "wel.board.row": "Rank {rank}: {repo}, {gain} stars, written in {lang}",
      "wel.board.moved": "{repo} moved up to rank {rank}",
      "wel.board.note": "Net gain = new stars − unstars, between two snapshots.",
      "wel.board.all": "Full rankings",
      "wel.board.empty.title": "No snapshot yet today",
      "wel.board.empty.text": "The daily snapshot run has not finished. The board appears once the numbers are in.",
      "wel.how.h2": "Not a trending page. A subtraction.",
      "wel.how.lead": "Every morning we record the star count of every repository we track. A rank is the difference between two snapshots, so unstars count too.",
      "wel.how.eqLabel": "Net gain calculation for {repo}",
      "wel.how.snapToday": "Today's {time} snapshot, {date}",
      "wel.how.snapYesterday": "Yesterday's {time} snapshot, {date}",
      "wel.how.result": "Net gain for {repo}",
      "wel.how.gainedN": "{n} new stars,",
      "wel.how.lostN": "{n} unstars,",
      "wel.how.splitTail": "{net} net.",
      "wel.how.chartTitle": "30 days of {repo}: new stars and unstars per day",
      "wel.how.gained": "New stars",
      "wel.how.lost": "Unstars",
      "wel.how.day": "Day",
      "wel.how.chartToday": "Today",
      "wel.run.h": "This morning's run",
      "wel.run.ongoing": "Ongoing",
      "wel.run.discover": "Finding repositories to track",
      "wel.run.discoverD": "The GitHub Search API and GH Archive suggest candidates. A suggestion never enters the ranking.",
      "wel.run.daily": "Daily star snapshot",
      "wel.run.dailyD": "Records the star count of every tracked repository, done in {min} minutes. Daily ranks compare it with yesterday's snapshot.",
      "wel.run.dailyN": "{n} / {total} repositories",
      "wel.run.hourly": "Hot repositories, again",
      "wel.run.hourlyD": "Fast movers are snapshotted again every hour, so the board doesn't wait for tomorrow.",
      "wel.run.repos": "{n} repositories",
      "wel.run.live": "A rank changes",
      "wel.run.liveD": "The board on this page updates itself, no reload needed.",
      "wel.run.sampleNote": "The board at the top ranks only a sample of {n} of the {total} tracked repositories.",
      "wel.feed.h2": "News stays in its own language and always links to the source.",
      "wel.feed.lead": "Hacker News, GitHub Releases, dev.to and admin-approved RSS in Vietnamese and English. Each item keeps a title, a permitted excerpt and a link to the original, never the full text.",
      "wel.feed.ui": "The interface speaks Vietnamese and English. The news keeps the language its author chose.",
      "wel.feed.open": "Open the feed",
      "wel.feed.switch": "Chuyển sang tiếng Việt",
      "wel.feed.listLabel": "Sample news items",
      "wel.feed.points": "{n} points",
      "wel.feed.source": "Source: {domain}",
      "wel.feed.empty": "No news yet",
      "wel.home.h2": "A bento home you arrange yourself.",
      "wel.home.text": "Drag tiles to move them, drag a corner to resize, remove what you don't need. Start from a ready-made layout when you sign up.",
      "wel.home.preview": "Preview of the “{name}” layout with sample data",
      "wel.tile.risingPeriod": "in 7 days",
      "wel.digest.h2": "One digest every morning.",
      "wel.digest.counts": "{stories} stories · {repos} repositories · {releases} releases",
      "wel.digest.reposH": "Standout repositories by stars gained in 7 days",
      "wel.digest.read": "Read today's digest",
      "wel.digest.offline": "Install the app to read the cached digest offline",
      "wel.agents.h2": "For agents: API, MCP and llms.txt.",
      "wel.agents.text": "The same rankings and feed, machine-readable. Create API keys from your account page.",
      "wel.agents.tabs": "Agent interfaces",
      "wel.agents.example": "Example with sample data.",
      "wel.agents.restNote": "JSON responses with HAL-FORMS links.",
      "wel.agents.mcpNote": "Connect an agent over MCP to query rankings, news and digests.",
      "wel.agents.llmsNote": "A summary for language models, refreshed daily.",
      "wel.privacy.h2": "Personalisation is a choice, not a default.",
      "wel.privacy.text": "You opt in separately, under a versioned set of terms (currently {version}), and can withdraw at any time.",
      "wel.privacy.ai": "AI is optional and runs on your own key: encrypted server-side, never logged, never returned by the API. Public content uses no platform-paid AI.",
      "wel.privacy.cap": "What changes when you opt in",
      "wel.privacy.col.what": "Item",
      "wel.privacy.sum": "In short",
      "wel.privacy.choices": "Your choices",
      "wel.privacy.kept": "Stored and applied",
      "wel.privacy.data": "Data recorded",
      "wel.privacy.dataOff": "Nothing you open is recorded",
      "wel.privacy.own": "From your own choices only",
      "wel.privacy.unaffected": "Not affected, whatever you choose",
      "wel.privacy.col.off": "Default",
      "wel.privacy.col.on": "When you opt in",
      "wel.close.h2": "Start every morning here.",
      "wel.close.text": "Create an account to save repositories, build collections and arrange a home of your own.",
      "wel.close.member": "Your home is ready.",
      "wel.close.signIn": "I already have an account",
      "wel.foot.product": "Product",
      "wel.foot.account": "Account",
      "wel.foot.family": "AriadnevFeed is part of the Ariadnev family.",
      "preset.balanced": "Balanced",
      "preset.balanced.text": "Repositories and news side by side, with today's pulse and the digest.",
      "preset.repos": "Repositories first",
      "preset.repos.text": "The fastest-growing board takes the most room, with languages and releases.",
      "preset.news": "News first",
      "preset.news.text": "Latest news takes the most room, with the digest and Vietnamese sources.",
      "preset.minimal": "Minimal",
      "preset.minimal.text": "Three tiles: today's pulse, fastest-growing repositories and latest news.",
      "sx.nf.title": "Page not found",
      "sx.nf.h1": "This page fell off the rankings.",
      "sx.nf.text": "We snapshot tens of thousands of repositories every day, but there is no snapshot for #{route}. The address may have changed, been mistyped or never existed.",
      "sx.nf.chart": "Illustration: the star line for #{route} drops off the bottom of the chart today.",
      "sx.nf.zero": "today: 0 snapshots",
      "sx.nf.ago": "90 days ago",
      "sx.nf.suggest": "Did you mean",
      "sx.nf.instead": "Good places to start",
      "sx.nf.search": "Search for “{q}”",
      "sx.fb.title": "Admin role needed",
      "sx.fb.h1": "This board is for admins only.",
      "sx.fb.member": "You are signed in as {role}. {area} needs the admin role.",
      "sx.fb.guest": "You are browsing as a guest. Sign in with an admin account to open {area}.",
      "sx.fb.caption": "You can see the rows, not the numbers.",
      "sx.fb.art": "The {area} board is locked and its numbers are hidden.",
      "sx.fb.locked": "Locked",
      "sx.fb.signIn": "Sign in with an admin account",
      "sx.fb.asAdmin": "Continue as Admin",
      "sx.fb.protoNote": "A shortcut that exists only in the prototype.",
      "sx.err.title": "Render error",
      "sx.err.h1": "This screen failed to render.",
      "sx.err.text": "Something broke while drawing #{route}, not because of anything you did. Try again; if it keeps failing, copy the technical details and head home.",
      "sx.err.snap": "Snapshot of #{route} at {time}",
      "sx.err.status": "Failed to render",
      "sx.err.copy": "Copy details",
      "sx.err.again": "Still failing after {n} tries. Copy the technical details to report it.",
      "sx.err.unknown": "No error message."
    }
  });
})();
