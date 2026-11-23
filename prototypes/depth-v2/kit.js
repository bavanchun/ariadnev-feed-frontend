/*
 * AriadnevFeed "Depth v2" living UI kit: route #kit (layout app, access any).
 * The design-system deliverable and the reference screen agents copy from.
 * Everything renders through AVApp builders and tokens; all figures are sample data.
 */
(function () {
  "use strict";
  const A = window.AVApp;
  const AV = window.AV;
  const AVX = window.AVX;
  if (!A) return;
  const h = A.h, t = A.t, ui = A.ui, fmt = A.fmt, charts = A.charts;
  const K = function (key, vars) { return t("kit." + key, vars); };

  /* ---------- Colour maths for the contrast table ---------- */
  function parseColor(str) {
    if (!str) return null;
    str = str.trim();
    let m = str.match(/^#([0-9a-f]{6})$/i);
    if (m) return { r: parseInt(m[1].slice(0, 2), 16), g: parseInt(m[1].slice(2, 4), 16), b: parseInt(m[1].slice(4, 6), 16), a: 1 };
    m = str.match(/^rgba?\(([^)]+)\)$/i);
    if (m) {
      const p = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat);
      return { r: p[0], g: p[1], b: p[2], a: p[3] == null ? 1 : p[3] };
    }
    return null;
  }
  function lum(c) {
    const f = function (v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  }
  function ratio(a, b) {
    const l1 = lum(a), l2 = lum(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }
  function hex(c) {
    if (!c) return "";
    const x = function (v) { return Math.round(v).toString(16).padStart(2, "0"); };
    return ("#" + x(c.r) + x(c.g) + x(c.b)).toUpperCase() + (c.a < 1 ? " / " + Math.round(c.a * 100) + "%" : "");
  }

  /* ---------- Small layout helpers ---------- */
  function section(id, titleKey, descKey, body) {
    return h("section", { class: "kit-section", id: "kit-" + id, "aria-labelledby": "kit-h-" + id },
      h("div", { class: "kit-section__head" },
        h("h2", { class: "t-h2", id: "kit-h-" + id }, K(titleKey)),
        descKey ? h("p", { class: "t-secondary kit-measure" }, K(descKey)) : null),
      body);
  }
  function sub(titleKey, body, noteKey) {
    return h("div", { class: "kit-sub" },
      h("div", { class: "kit-sub__head" },
        h("h3", { class: "t-h4" }, K(titleKey)),
        noteKey ? h("p", { class: "t-sm t-muted kit-measure" }, K(noteKey)) : null),
      body);
  }
  function demo() { return h("div", { class: "kit-demo" }, Array.prototype.slice.call(arguments)); }
  function row() { return h("div", { class: "kit-row" }, Array.prototype.slice.call(arguments)); }
  function labelled(labelText, node) {
    return h("div", { class: "kit-state" }, node, h("span", { class: "kit-state__label" }, labelText));
  }

  /* ---------- Sections ---------- */
  function themesSection() {
    function panel(themeName) {
      const repo = AV.repos[3];
      return h("div", { class: "kit-theme theme-scope", "data-theme": themeName },
        h("div", { class: "spread" },
          h("span", { class: "t-label" }, themeName === "dark" ? K("theme.dark") : K("theme.light")),
          ui.badge("data-theme=“" + themeName + "”", null)),
        h("div", { class: "kit-theme__summary" },
          h("div", { class: "spread" },
            h("span", { class: "t-repo t-truncate" }, repo.id),
            ui.badge(repo.language, A.colors.language(repo.language), { dot: true })),
          h("div", { class: "spread", style: { alignItems: "flex-end" } },
            ui.stat({ label: K("sample.starsToday"), value: repo.delta.day, delta: repo.growth.day, deltaPercent: true }),
            charts.sparkline(repo.history.slice(-30), { width: 120, height: 36, label: K("sample.trend30") }))),
        h("div", { class: "cluster" },
          ui.button({ label: K("btn.primary"), variant: "primary", icon: "bookmark" }),
          ui.button({ label: K("btn.secondary") }),
          ui.iconButton({ icon: "more", label: K("btn.more") })),
        ui.field({ label: K("form.search"), input: h("span", { class: "input-wrap" }, ui.icon("search", 16), h("input", { class: "input", type: "search", placeholder: K("form.searchPlaceholder") })) }),
        h("div", { class: "cluster" },
          ["ai", "dotnet", "frontend"].map(function (tp, i) { return ui.chip({ label: t("topic." + tp), color: A.colors.topic(tp), pressed: i === 0, onToggle: function () {} }); })),
        h("div", { class: "cluster" }, ui.badge(K("badge.new"), "brand"), ui.badge(fmt.percent(12.4, { signed: true }), "pos"), ui.badge(fmt.percent(-2.1, { signed: true }), "neg"), ui.badge(K("badge.pending"), null, { dot: true })));
    }
    return section("themes", "themes.title", "themes.desc", h("div", { class: "kit-themes" }, panel("dark"), panel("light")));
  }

  const TOKEN_ROWS = [
    ["neutrals", [["--bg", "page"], ["--surface-1", "surface1"], ["--surface-2", "surface2"], ["--surface-3", "surface3"], ["--surface-4", "surface4"], ["--line-1", "line1"], ["--line-2", "line2"], ["--line-3", "line3"]]],
    ["text", [["--fg", "fg", "text"], ["--fg-2", "fg2", "text"], ["--fg-3", "fg3", "text"], ["--fg-disabled", "fgDisabled", "exempt"]]],
    ["brand", [["--brand", "brand", "graphic"], ["--brand-text", "brandText", "text"], ["--focus", "focus", "graphic"]]],
    ["data", [["--data-1", "data1", "graphic"], ["--data-2", "data2", "graphic"], ["--data-3", "data3", "graphic"], ["--data-4", "data4", "graphic"], ["--data-5", "data5", "graphic"],
      ["--data-1-text", "data1t", "text"], ["--data-2-text", "data2t", "text"], ["--data-3-text", "data3t", "text"], ["--data-4-text", "data4t", "text"], ["--data-5-text", "data5t", "text"]]],
    ["semantic", [["--pos-text", "pos", "text"], ["--neg-text", "neg", "text"], ["--warn-text", "warn", "text"], ["--info-text", "info", "text"]]]
  ];
  const PAIRS = [["--on-brand", "--brand", "pairBrand"], ["--on-danger", "--danger", "pairDanger"], ["--inverse-fg", "--inverse-bg", "pairInverse"],
    ["--on-fill", "--fill-1", "pairFill1"], ["--on-fill", "--fill-2", "pairFill2"], ["--on-fill", "--fill-3", "pairFill3"], ["--on-fill", "--fill-4", "pairFill4"], ["--on-fill", "--fill-5", "pairFill5"]];
  const SURFACES = ["--bg", "--surface-1", "--surface-2", "--surface-3", "--surface-4"];

  // The colour policy, each rule with the helper that implements it.
  function policySpecimen() {
    function rule(n, body, code) {
      return h("li", { class: "kit-rule" },
        h("span", { class: "kit-rule__n t-num", "aria-hidden": "true" }, fmt.number(n)),
        h("div", { class: "kit-rule__body" },
          h("p", { class: "t-strong" }, K("policy.r" + n + ".title")),
          h("p", { class: "t-sm t-secondary kit-measure" }, K("policy.r" + n + ".text")),
          body ? h("div", { class: "kit-row" }, body) : null,
          code ? h("code", null, code) : null));
    }
    const changes = [903, -41, 0].map(function (d) {
      const dir = A.colors.change(d);
      return h("span", { class: "kit-change t-num t-strong is-" + dir },
        ui.icon(dir === "up" ? "arrow-up" : dir === "down" ? "arrow-down" : "minus", 14),
        h("span", null, d === 0 ? fmt.number(0) : fmt.signed(d)), h("span", { class: "sr-only" }, " " + K("policy.dir." + dir)));
    });
    const langs = ["Rust", "Go", "TypeScript"].map(function (l) { return ui.chip({ label: l, color: A.colors.language(l) }); })
      .concat(["ai", "dotnet"].map(function (tp) { return ui.chip({ label: t("topic." + tp), color: A.colors.topic(tp) }); }))
      .concat((AVX.users || []).slice(0, 3).map(function (u) { return ui.avatar(u, "sm"); }));
    const sources = ["hn", "devto", "release", "rss"].map(function (sId) { return ui.badge(t("src." + sId), A.colors.source(sId), { dot: true }); });
    return h("ol", { class: "kit-rules" },
      rule(1, null, null),
      rule(2, changes, "AVApp.colors.change(delta) → \"up\" | \"down\" | \"flat\" · .is-up .is-down .is-flat"),
      rule(3, langs, "AVApp.colors.language(x) / topic(x) → 0 · ui.avatar(user) → .c-0"),
      rule(4, sources, "AVApp.colors.source(x) → 1 | 5 | 0"),
      rule(5, null, null));
  }

  function colourSection(ctx) {
    const tbody = h("tbody");
    const pairBody = h("tbody");
    const table = h("div", { class: "table-wrap" },
      h("table", { class: "table table--compact kit-token-table" },
        h("thead", null, h("tr", null, h("th", null, K("color.token")), h("th", null, K("color.role")), h("th", null, K("theme.dark")), h("th", null, K("theme.light")))),
        tbody));
    const pairTable = h("div", { class: "table-wrap" },
      h("table", { class: "table table--compact kit-token-table" },
        h("thead", null, h("tr", null, h("th", null, K("color.pair")), h("th", null, K("color.role")), h("th", null, K("theme.dark")), h("th", null, K("theme.light")))),
        pairBody));
    const probes = h("div", { class: "kit-probes", "aria-hidden": "true" },
      h("div", { "data-theme": "dark" }), h("div", { "data-theme": "light" }));
    function read(el, name) { return parseColor(getComputedStyle(el).getPropertyValue(name)); }
    function verdict(r, kind) {
      if (kind === "exempt") return ui.badge(K("color.exempt"), null);
      const need = kind === "text" ? 4.5 : 3;
      return ui.badge(fmt.number(r, { maximumFractionDigits: 1 }) + ":1", r >= need ? "pos" : "neg", { icon: r >= need ? "check" : "alert-triangle" });
    }
    function cell(el, name, kind) {
      const c = read(el, name);
      const parts = [h("span", { class: "kit-chip-swatch", style: { background: "var(" + name + ")" } }), h("span", { class: "t-num t-sm" }, hex(c))];
      if (kind && c) {
        let worst = Infinity;
        SURFACES.forEach(function (sname) { const sc = read(el, sname); if (sc) worst = Math.min(worst, ratio(c, sc)); });
        parts.push(verdict(worst, kind));
      }
      return h("td", null, h("div", { class: "kit-token-cell", "data-theme": el.getAttribute("data-theme") }, parts));
    }
    function fill() {
      const dark = probes.children[0], light = probes.children[1];
      TOKEN_ROWS.forEach(function (grp) {
        tbody.appendChild(h("tr", { class: "kit-group-row" }, h("th", { colspan: "4", scope: "colgroup" }, K("color.group." + grp[0]))));
        grp[1].forEach(function (r) {
          tbody.appendChild(h("tr", null, h("td", null, h("code", null, r[0])), h("td", { class: "t-secondary" }, K("color.r." + r[1])), cell(dark, r[0], r[2]), cell(light, r[0], r[2])));
        });
      });
      PAIRS.forEach(function (p) {
        const pc = function (el) {
          const fg = read(el, p[0]), bg = read(el, p[1]);
          return h("td", null, h("div", { class: "kit-token-cell", "data-theme": el.getAttribute("data-theme") },
            h("span", { class: "kit-pair", style: { background: "var(" + p[1] + ")", color: "var(" + p[0] + ")" } }, "Aa"),
            fg && bg ? verdict(ratio(fg, bg), "text") : null));
        };
        pairBody.appendChild(h("tr", null, h("td", null, h("code", null, p[0] + " / " + p[1])), h("td", { class: "t-secondary" }, K("color.r." + p[2])), pc(dark), pc(light)));
      });
    }
    requestAnimationFrame(function () { if (probes.isConnected) fill(); });
    const names = ["cyan", "lime", "amber", "rose", "violet"];
    const palette = h("div", { class: "kit-palette" }, names.map(function (n, i) {
      return h("div", { class: "kit-palette__item c-" + (i + 1) },
        h("div", { class: "kit-palette__fill" }),
        h("div", { class: "kit-palette__meta" },
          h("span", { class: "t-strong" }, K("color.name." + n)),
          h("code", null, "--data-" + (i + 1)),
          h("span", { class: "t-caption" }, K("color.use." + n))));
    }));
    const order = h("div", { class: "cluster" }, h("span", { class: "t-sm t-secondary" }, K("color.order")),
      charts.order.map(function (n, i) { return h("span", { class: "chip chip--sm c-" + n }, h("span", { class: "chip__dot" }), fmt.number(i + 1)); }));
    const semantic = h("div", { class: "cluster", style: { "--gap": "var(--sp-3)" } },
      ui.delta(903), ui.delta(-41), ui.badge(K("semantic.increase"), "pos", { icon: "trending-up" }), ui.badge(K("semantic.decrease"), "neg", { icon: "trending-down" }),
      ui.badge(K("semantic.warning"), "warn", { icon: "alert-triangle" }), ui.badge(K("semantic.info"), "info", { icon: "info" }));
    return section("colour", "color.title", "color.desc", h("div", { class: "stack", style: { "--gap": "var(--sp-7)" } },
      sub("policy.title", policySpecimen(), "policy.note"),
      sub("color.paletteTitle", h("div", { class: "stack" }, palette, order), "color.paletteNote"),
      sub("color.semanticTitle", semantic, "color.semanticNote"),
      sub("color.tokensTitle", table, "color.tokensNote"),
      sub("color.pairsTitle", pairTable),
      probes));
  }

  function typeSection() {
    const viLong = K("type.viLong"), enLong = K("type.enLong");
    const viShort = K("type.viShort"), enShort = K("type.enShort");
    const rows = [
      ["t-display", "--fs-5xl", 48, "1.2", viShort, enShort],
      ["t-h1", "--fs-3xl", 30, "1.3", K("type.viH1"), K("type.enH1")],
      ["t-h2", "--fs-2xl", 24, "1.3", K("type.viH2"), K("type.enH2")],
      ["t-h3", "--fs-xl", 20, "1.3", K("type.viH3"), K("type.enH3")],
      ["t-h4", "--fs-lg", 17, "1.4", K("type.viH3"), K("type.enH3")],
      ["t-lead", "--fs-lg", 17, "1.6", viLong, enLong],
      ["t-body", "--fs-base", 15, "1.6", viLong, enLong],
      ["t-ui", "--fs-md", 14, "1.45", viLong, enLong],
      ["t-sm", "--fs-sm", 13, "1.45", viLong, enLong],
      ["t-caption", "--fs-xs", 12, "1.4", viLong, enLong],
      ["t-num", "--fs-md", 14, "1.45", "38.412 repo · +903 · 2,35%", "38,412 repos · +903 · 2.35%"],
      ["t-repo", "--fs-md", 14, "1.45", "astral-sh/uv · dotnet/aspire", "astral-sh/uv · dotnet/aspire"]
    ];
    const list = h("div", { class: "kit-type" }, rows.map(function (r) {
      return h("div", { class: "kit-type__row" },
        h("div", { class: "kit-type__meta" },
          h("code", null, "." + r[0]),
          h("span", { class: "t-caption t-num" }, r[1] + " · " + r[2] + "px / " + r[3])),
        h("p", { class: r[0] + " kit-type__sample", lang: "vi" }, r[4]),
        h("p", { class: r[0] + " kit-type__sample", lang: "en" }, r[5]));
    }));
    const families = h("div", { class: "kit-families" },
      h("div", { class: "card card--pad stack", style: { "--gap": "var(--sp-2)" } },
        h("span", { class: "t-caption" }, "--font-sans"),
        h("span", { class: "kit-family-sample" }, "Plus Jakarta Sans"),
        h("span", { class: "t-secondary", lang: "vi" }, "Ắ Ặ Ẩ Ễ Ộ Ở Ữ Ỹ đ ơ ư · 400 500 600 700 800")),
      h("div", { class: "card card--pad stack", style: { "--gap": "var(--sp-2)" } },
        h("span", { class: "t-caption" }, "--font-mono"),
        h("span", { class: "kit-family-sample t-repo" }, "JetBrains Mono"),
        h("span", { class: "t-secondary t-num" }, "0123456789 +−% · avf_3kQ9")),
      h("div", { class: "card card--pad stack", style: { "--gap": "var(--sp-2)" } },
        h("span", { class: "t-caption" }, "--font-display"),
        h("span", { class: "kit-family-sample kit-family-sample--display" }, "Big Shoulders"),
        h("span", { class: "kit-display-sample", lang: A.locale }, K("type.displaySample")),
        h("span", { class: "t-sm t-secondary" }, K("type.displayUse"))));
    return section("type", "type.title", "type.desc", h("div", { class: "stack", style: { "--gap": "var(--sp-6)" } }, families, list));
  }

  function spaceSection() {
    const sp = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    const px = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 7: 32, 8: 40, 9: 48, 10: 64, 11: 80, 12: 96 };
    const spacing = h("div", { class: "kit-space" }, sp.map(function (n) {
      return h("div", { class: "kit-space__row" }, h("code", null, "--sp-" + n), h("span", { class: "t-num t-caption" }, px[n] + "px"),
        h("span", { class: "kit-space__bar", style: { width: "var(--sp-" + n + ")" } }));
    }));
    const TINY = ["hair", "mark", "xs", "check"];
    const radii = h("div", { class: "kit-radii" }, TINY.concat(["sm", "md", "lg", "xl", "2xl", "full"]).map(function (r) {
      const tiny = TINY.indexOf(r) >= 0;
      return h("div", { class: "kit-radius" },
        h("span", { class: "kit-radius__box" + (tiny ? " kit-radius__box--tiny" : ""), style: { borderRadius: "var(--r-" + r + ")" } }),
        h("code", null, "--r-" + r),
        h("span", { class: "t-num t-caption" }, A.token("--r-" + r)));
    }));
    const tiers = h("div", { class: "kit-tiers" }, ["bg", "surface-1", "surface-2", "surface-3", "surface-4"].map(function (n) {
      return h("div", { class: "kit-tier", style: { background: "var(--" + n + ")" } }, h("code", null, "--" + n), h("span", { class: "t-caption" }, K("space.tier." + n)));
    }));
    const shadows = h("div", { class: "kit-shadows" }, [1, 2, 3, 4].map(function (n) {
      return h("div", { class: "kit-shadow", style: { boxShadow: "var(--shadow-" + n + ")" } }, h("code", null, "--shadow-" + n), h("span", { class: "t-caption" }, K("space.shadow." + n)));
    }));
    const light = ui.heroLight(h("div", { class: "kit-light" },
      h("h3", { class: "t-h3" }, K("space.lightTitle")),
      h("p", { class: "t-secondary kit-measure" }, K("space.lightText"))));
    return section("space", "space.title", "space.desc", h("div", { class: "stack", style: { "--gap": "var(--sp-7)" } },
      sub("space.spacingTitle", spacing),
      sub("space.radiusTitle", radii, "space.radiusNote"),
      sub("space.tiersTitle", tiers, "space.tiersNote"),
      sub("space.shadowTitle", shadows, "space.shadowNote"),
      sub("space.lightSub", light, "space.lightNote")));
  }

  function motionSection(ctx) {
    const rows = [
      ["--dur-1", 120, "--ease-out", "motion.d1"],
      ["--dur-2", 200, "--ease-out", "motion.d2"],
      ["--dur-3", 320, "--ease-out", "motion.d3"],
      ["--dur-4", 520, "--ease-out", "motion.d4"],
      ["--dur-4", 520, "--ease-in-out", "motion.inOut"],
      ["--dur-4", 520, "--ease-spring", "motion.spring"]
    ];
    const dots = [];
    const list = h("div", { class: "kit-motion" }, rows.map(function (r) {
      const dot = h("span", { class: "kit-motion__dot" });
      dots.push({ dot: dot, dur: r[0], ease: r[2] });
      return h("div", { class: "kit-motion__row" },
        h("div", { class: "kit-motion__meta" }, h("code", null, r[0] + " · " + r[2]), h("span", { class: "t-caption" }, K(r[3], { ms: r[1] }))),
        h("div", { class: "kit-motion__track" }, dot));
    }));
    function replay() {
      dots.forEach(function (d) {
        const track = d.dot.parentElement;
        const dist = Math.max(0, track.clientWidth - d.dot.offsetWidth);
        d.dot.getAnimations().forEach(function (a) { a.cancel(); });
        if (A.motion.reduced()) { d.dot.style.transform = "translateX(" + dist + "px)"; return; }
        d.dot.style.transform = "";
        d.dot.animate([{ transform: "translateX(0)" }, { transform: "translateX(" + dist + "px)" }],
          { duration: parseFloat(A.token(d.dur)) || 0, easing: A.token(d.ease), fill: "forwards" });
      });
    }
    const note = h("div", null);
    function paintNote() {
      note.replaceChildren.apply(note, A.motion.reduced() ? [ui.banner({ tone: "info", title: K("motion.reducedTitle"), text: K("motion.reducedText") })] : []);
    }
    paintNote();
    ctx.on("motion", paintNote);
    return section("motion", "motion.title", "motion.desc", h("div", { class: "stack" },
      h("div", { class: "cluster" }, ui.button({ label: K("motion.replay"), icon: "play", variant: "secondary", onClick: replay }),
        h("span", { class: "t-sm t-muted" }, K("motion.rule"))),
      note, list));
  }

  function iconsSection() {
    const grid = h("div", { class: "kit-icons" }, ui.icons.map(function (n) {
      return h("div", { class: "kit-icon" }, ui.icon(n, 20), h("code", null, n));
    }));
    return section("icons", "icons.title", null, h("div", { class: "stack" },
      h("p", { class: "t-secondary kit-measure" }, K("icons.desc", { count: ui.icons.length })), grid));
  }

  function componentsSection(ctx) {
    // Buttons
    const buttons = h("div", { class: "stack" },
      demo(row(
        ui.button({ label: K("btn.primary"), variant: "primary" }),
        ui.button({ label: K("btn.secondary"), variant: "secondary" }),
        ui.button({ label: K("btn.ghost"), variant: "ghost" }),
        ui.button({ label: K("btn.danger"), variant: "danger" }),
        ui.button({ label: K("btn.dangerGhost"), variant: "ghost", className: "btn--danger" }),
        ui.button({ label: K("btn.link"), variant: "link" }))),
      demo(row(
        ui.button({ label: K("state.default"), variant: "primary", icon: "bookmark" }),
        ui.button({ label: K("state.hover"), variant: "primary", icon: "bookmark", className: "is-hover" }),
        ui.button({ label: K("state.focus"), variant: "primary", icon: "bookmark", className: "is-focus" }),
        ui.button({ label: K("state.disabled"), variant: "primary", icon: "bookmark", disabled: true }),
        labelled(K("state.loading"), ui.button({ label: K("state.loading"), variant: "primary", icon: "bookmark", loading: true })),
        ui.button({ label: K("state.hoverSecondary"), className: "is-hover" }),
        ui.button({ label: K("state.disabledSecondary"), disabled: true }))),
      demo(row(
        ui.button({ label: K("btn.small"), size: "sm", variant: "primary" }),
        ui.button({ label: K("btn.medium"), variant: "primary" }),
        ui.button({ label: K("btn.large"), size: "lg", variant: "primary", iconEnd: "arrow-right" }),
        ui.iconButton({ icon: "refresh", label: K("btn.refresh"), size: "sm", variant: "secondary" }),
        ui.iconButton({ icon: "bookmark", label: K("btn.save"), variant: "secondary" }),
        ui.iconButton({ icon: "more", label: K("btn.more"), size: "lg", variant: "secondary" }),
        h("div", { class: "btn-group" }, ui.button({ label: K("period.day"), size: "sm" }), ui.button({ label: K("period.week"), size: "sm" }), ui.button({ label: K("period.month"), size: "sm" })),
        ui.button({ label: K("btn.github"), icon: "github", variant: "secondary" }),
        ui.button({ label: K("btn.google"), icon: "google", variant: "secondary" }))));

    // Form fields
    const keyInput = h("span", { class: "input-wrap input-wrap--end" },
      h("input", { class: "input input--mono", readonly: true, value: "avf_3kQ9••••••••••••7Xa2" }),
      h("span", { class: "input-wrap__end" }, ui.button({ label: K("btn.copy"), size: "sm", variant: "ghost", icon: "copy", onClick: function () { ui.copy("avf_3kQ9-sample"); } })));
    const forms = demo(h("div", { class: "form-grid" },
      ui.field({ label: K("form.name"), input: h("input", { class: "input", type: "text", value: "Nguyễn Minh Anh" }), help: K("form.nameHelp") }),
      ui.field({ label: K("form.search"), input: h("span", { class: "input-wrap" }, ui.icon("search", 16), h("input", { class: "input", type: "search", placeholder: K("form.searchPlaceholder") })) }),
      ui.field({ label: K("form.feedUrl"), input: h("input", { class: "input", type: "url", value: "http://localhost:8080/rss" }), error: K("form.feedError") }),
      ui.field({ label: K("form.email"), input: h("input", { class: "input", type: "email", value: "minhanh@example.vn", disabled: true }), help: K("form.emailHelp") }),
      ui.field({ label: K("form.language"), input: ui.select({ value: "vi", options: [{ value: "vi", label: t("lang.vi") }, { value: "en", label: t("lang.en") }] }) }),
      ui.field({ label: K("form.focused"), input: h("input", { class: "input is-focus", type: "text", value: "ollama" }) }),
      ui.field({ label: K("form.apiKey"), input: keyInput, help: K("form.apiKeyHelp") }),
      ui.field({ label: K("form.note"), optional: true, input: h("textarea", { class: "textarea", placeholder: K("form.notePlaceholder") }) })));

    // Selection controls
    const indeterminate = h("input", { type: "checkbox", class: "checkbox", "aria-label": K("state.mixed") });
    indeterminate.indeterminate = true;
    const checks = demo(h("div", { class: "kit-grid-2" },
      h("div", { class: "stack", style: { "--gap": "var(--sp-3)" } },
        h("label", { class: "check" }, h("input", { type: "checkbox", class: "checkbox" }), h("span", { class: "check__text" }, h("span", { class: "check__label" }, K("check.releases")))),
        h("label", { class: "check" }, h("input", { type: "checkbox", class: "checkbox", checked: true }), h("span", { class: "check__text" }, h("span", { class: "check__label" }, K("check.digest")), h("span", { class: "check__help" }, K("check.digestHelp")))),
        h("label", { class: "check" }, indeterminate, h("span", { class: "check__text" }, h("span", { class: "check__label" }, K("state.mixed")))),
        h("label", { class: "check" }, h("input", { type: "checkbox", class: "checkbox", disabled: true }), h("span", { class: "check__text" }, h("span", { class: "check__label" }, K("state.disabled")))),
        h("div", { class: "cluster", role: "radiogroup", "aria-label": K("check.period") },
          ["day", "week", "month"].map(function (p, i) { return h("label", { class: "check" }, h("input", { type: "radio", name: "kit-period", class: "radio", checked: i === 1 }), h("span", { class: "check__label" }, t("period." + p))); }),
          h("label", { class: "check" }, h("input", { type: "radio", name: "kit-period-x", class: "radio", disabled: true }), h("span", { class: "check__label" }, K("state.disabled"))))),
      h("div", { class: "stack", style: { "--gap": "var(--sp-4)" } },
        ui.switch({ label: K("switch.personal"), help: K("switch.personalHelp"), checked: true }),
        ui.switch({ label: K("switch.email"), checked: false }),
        ui.switch({ label: K("state.disabled"), checked: true, disabled: true }))));

    const segs = demo(h("div", { class: "stack", style: { "--gap": "var(--sp-4)" } },
      row(
        ui.segmented({ label: K("check.period"), value: "week", options: ["day", "week", "month"].map(function (p) { return { value: p, label: t("period." + p) }; }) }),
        ui.segmented({ label: K("seg.view"), size: "sm", value: "grid", options: [{ value: "grid", icon: "grid", label: K("seg.grid") }, { value: "list", icon: "list", label: K("seg.list") }] })),
      ui.tabs({ label: K("tabs.label"), value: "all", items: [
        { value: "all", label: K("tabs.all"), count: 128 }, { value: "hn", label: t("src.hn"), count: 42 },
        { value: "rss", label: t("src.rss"), count: 51 }, { value: "release", label: t("src.release"), count: 27 }, { value: "devto", label: t("src.devto"), count: 8 }] })));

    const filters = h("div", { class: "cluster" });
    ["Rust", "Go", "TypeScript"].forEach(function (l) {
      const c = ui.chip({ label: l, color: A.colors.language(l), onRemove: function () {
        c.remove();
        ui.toast(K("chip.removed", { label: l }), { action: { label: t("ui.undo"), run: function () { filters.appendChild(c); } } });
      } });
      filters.appendChild(c);
    });
    const chips = demo(h("div", { class: "stack", style: { "--gap": "var(--sp-4)" } },
      row(AV.topics.map(function (tp, i) { return ui.chip({ label: t("topic." + tp), color: A.colors.topic(tp), pressed: i < 2, onToggle: function () {} }); })),
      row(ui.chip({ label: K("chip.plain"), onToggle: function () {} }), ui.chip({ label: K("chip.selected"), pressed: true, onToggle: function () {} }),
        labelled(K("state.hover"), h("button", { type: "button", class: "chip is-hover" }, K("chip.plain"))),
        ui.chip({ label: K("chip.small"), size: "sm" }), ui.chip({ label: "dev.to", icon: "rss" })),
      // A source keeps its hue only in the dot; selected is the same cyan wash and check.
      labelled(K("chip.sourceSelected"), h("div", { class: "kit-row" }, ["hn", "release"].map(function (sId, i) {
        return ui.chip({ label: t("src." + sId), color: A.colors.source(sId), pressed: i === 0, onToggle: function () {} });
      }))),
      row(labelled(K("chip.hitArea"), h("span", { class: "kit-hit" }, ui.chip({ label: K("chip.plain"), onToggle: function () {} }))),
        labelled(K("chip.hitAreaSmall"), h("span", { class: "kit-hit" }, ui.chip({ label: K("chip.small"), size: "sm", onToggle: function () {} })))),
      filters));

    const avatars = AVX.users.slice(0, 6);
    const badges = demo(h("div", { class: "stack", style: { "--gap": "var(--sp-4)" } },
      row(ui.badge(K("badge.neutral")), ui.badge(K("badge.new"), "brand"), ui.badge(K("badge.approved"), "pos", { dot: true }),
        ui.badge(K("badge.failing"), "neg", { dot: true }), ui.badge(K("semantic.warning"), "warn", { dot: true }), ui.badge(K("badge.pending"), null, { dot: true }), ui.badge(K("badge.info"), "info"),
        h("span", { class: "badge badge--outline" }, K("badge.outline")), h("span", { class: "count" }, "8")),
      row([1, 2, 3, 4, 5].map(function (c) { return ui.badge(K("color.name." + ["cyan", "lime", "amber", "rose", "violet"][c - 1]), c); })),
      row(ui.avatar(AVX.users[0], "xs"), ui.avatar(AVX.users[1], "sm"), ui.avatar(AVX.users[2]), ui.avatar(AVX.users[3], "lg"), ui.avatar(AVX.users[4], "xl"),
        h("span", { class: "avatar-stack" }, avatars.map(function (u) { return ui.avatar(u, "sm"); }), h("span", { class: "avatar avatar--sm avatar-stack__more" }, fmt.signed(24))))));

    // Cards and bento tiles
    const repo = AV.repos[3];
    function tile(cls, colorIdx, titleKey) {
      return h("div", { class: "card card--pad " + cls + (colorIdx ? " c-" + colorIdx : ""), style: { minHeight: "132px" } },
        h("div", { class: "stack", style: { "--gap": "var(--sp-2)" } },
          h("span", { class: "card__title" }, K(titleKey)),
          h("span", { class: "stat__value is-" + A.colors.change(repo.delta.week), style: { fontSize: "var(--fs-2xl)" } }, (repo.delta.week > 0 ? "+" : "") + fmt.compact(repo.delta.week)),
          h("span", { class: "t-sm t-secondary" }, K("card.caption"))));
    }
    const cards = h("div", { class: "stack" },
      demo(h("div", { class: "kit-bento" },
        tile("", null, "card.tier1"), tile("card--2", null, "card.tier2"), tile("card--3", null, "card.tier3"),
        tile("card--interactive", null, "card.interactive"), tile("card--selected", null, "card.selected"),
        tile("card--interactive is-hover", null, "card.hover"))),
      demo(h("div", { class: "kit-bento" }, [1, 2, 3, 4, 5].map(function (c) { return tile("card--tint", c, "card.tint"); }))),
      demo(h("div", { class: "kit-bento" }, [1, 2, 3, 4, 5].map(function (c) { return tile("card--fill", c, "card.fill"); }))));

    // Table
    let sortKey = "week", sortDir = "descending";
    const tableHost = h("div");
    function paintTable() {
      const data = AV.repos.slice(0, 10).sort(function (a, b) {
        const d = sortKey === "name" ? a.id.localeCompare(b.id) : (a.delta[sortKey] - b.delta[sortKey]);
        return sortDir === "ascending" ? d : -d;
      });
      const th = function (key, label, num) {
        const dir = sortKey === key ? sortDir : null;
        return h("th", { class: num ? "num" : null, "aria-sort": dir || "none", scope: "col" },
          h("button", { type: "button", class: "th-sort", onClick: function () {
            if (sortKey === key) sortDir = sortDir === "ascending" ? "descending" : "ascending"; else { sortKey = key; sortDir = key === "name" ? "ascending" : "descending"; }
            paintTable();
          } }, label, ui.icon(dir === "ascending" ? "arrow-up" : dir === "descending" ? "arrow-down" : "chevrons-up-down", 13)));
      };
      tableHost.replaceChildren(h("div", { class: "table-wrap table-wrap--scroll", style: { maxHeight: "320px" } },
        h("table", { class: "table" },
          h("caption", { class: "sr-only" }, K("table.caption")),
          h("thead", null, h("tr", null, h("th", { scope: "col", class: "col-shrink" }, t("rank.col.rank")), th("name", t("rank.col.repo")), h("th", { scope: "col" }, t("rank.col.lang")),
            th("day", t("period.day"), true), th("week", t("period.week"), true), h("th", { scope: "col" }, t("rank.col.trend")))),
          h("tbody", null, data.map(function (r, i) {
            return h("tr", { "aria-selected": i === 1 ? "true" : null },
              h("td", { class: "num col-shrink" }, fmt.number(i + 1)),
              h("td", null, h("span", { class: "t-repo" }, r.id)),
              h("td", null, h("span", { class: "cluster", style: { "--gap": "6px", flexWrap: "nowrap" } }, h("span", { class: "swatch c-" + A.colors.language(r.language) }), r.language)),
              h("td", { class: "num" }, fmt.signed(r.delta.day)),
              h("td", { class: "num" }, fmt.signed(r.delta.week)),
              h("td", null, charts.sparkline(r.history.slice(-30), { width: 96, height: 24, label: K("sample.trend30") })));
          })))));
    }
    paintTable();

    const list = demo(h("ul", { class: "list list--divided", style: { maxWidth: "560px" } }, AVX.users.slice(0, 4).map(function (u) {
      return h("li", null, h("a", { class: "list-item", href: A.href("kit") },
        ui.avatar(u, "sm"),
        h("span", { class: "list-item__main" }, h("span", { class: "list-item__title" }, u.name), h("span", { class: "list-item__meta" }, u.email)),
        h("span", { class: "list-item__end" }, ui.badge(t("role." + u.role), u.role === "admin" ? "brand" : null), ui.icon("chevron-right", 16))));
    })));

    // Layers
    const menuBtn = ui.button({ label: K("layer.menu"), iconEnd: "chevron-down", onClick: function (e) {
      ui.menu(e.currentTarget, [
        { heading: K("layer.menuHeading") },
        { label: K("layer.openRepo"), icon: "external-link", kbd: ["enter"], run: function () { ui.toast(K("layer.picked")); } },
        { label: K("layer.save"), icon: "bookmark", kbd: ["S"], run: function () { ui.toast(K("layer.picked"), { tone: "pos" }); } },
        { label: K("layer.addCollection"), icon: "folder", run: function () {} },
        { label: K("layer.watch"), icon: "bell", checked: true, run: function () {} },
        { label: K("layer.disabled"), icon: "lock", disabled: true },
        { separator: true },
        { label: K("layer.hide"), icon: "eye-off", tone: "danger", run: function () {} }
      ], { label: K("layer.menu") });
    } });
    const popBtn = ui.button({ label: K("layer.popover"), iconEnd: "chevron-down", onClick: function (e) {
      ui.popover(e.currentTarget, h("div", { class: "stack", style: { padding: "var(--sp-4)", "--gap": "var(--sp-3)" } },
        h("span", { class: "t-strong" }, K("layer.popTitle")),
        h("p", { class: "t-sm t-secondary" }, K("layer.popText")),
        ui.switch({ label: K("switch.email"), checked: true })), { label: K("layer.popTitle"), placement: "bottom-start" });
    } });
    const staticMenu = h("div", { class: "menu glass kit-static-menu", role: "presentation" },
      h("div", { class: "menu-heading" }, K("layer.menuHeading")),
      h("div", { class: "menu-item is-active" }, ui.icon("external-link", 16), h("span", { class: "menu-item__label" }, K("layer.openRepo")), h("span", { class: "menu-item__end" }, ui.kbd(["enter"]))),
      h("div", { class: "menu-item" }, ui.icon("bookmark", 16), h("span", { class: "menu-item__label" }, K("layer.save"))),
      h("div", { class: "menu-item", "aria-checked": "true" }, ui.icon("bell", 16), h("span", { class: "menu-item__label" }, K("layer.watch")), h("span", { class: "menu-item__end" }, h("span", { class: "menu-item__check" }, ui.icon("check", 14)))),
      h("div", { class: "menu-sep" }),
      h("div", { class: "menu-item menu-item--danger" }, ui.icon("eye-off", 16), h("span", { class: "menu-item__label" }, K("layer.hide"))));
    const layers = demo(h("div", { class: "kit-grid-2" },
      h("div", { class: "stack", style: { "--gap": "var(--sp-4)" } },
        row(menuBtn, popBtn,
          ui.iconButton({ icon: "info", label: K("layer.tooltipText"), variant: "secondary" }),
          h("span", { class: "t-sm t-secondary", tabindex: "0", "data-tooltip": K("layer.tooltipText") }, K("layer.tooltipTarget"))),
        row(
          ui.button({ label: K("layer.dialog"), onClick: function () {
            ui.dialog({
              title: K("layer.dialogTitle"),
              body: h("div", { class: "stack" }, h("p", null, K("layer.dialogText")),
                ui.field({ label: K("form.collectionName"), input: h("input", { class: "input", type: "text", value: "AI chạy cục bộ" }) })),
              actions: [{ label: t("ui.cancel"), value: false, variant: "secondary" }, { label: K("btn.save"), value: true, variant: "primary" }]
            }).then(function (v) { if (v) ui.toast(K("layer.saved"), { tone: "pos" }); });
          } }),
          ui.button({ label: K("layer.confirm"), variant: "ghost", className: "btn--danger", icon: "trash", onClick: function () {
            ui.confirm({ title: K("layer.confirmTitle"), message: K("layer.confirmText"), confirmLabel: K("layer.confirmAction"), tone: "danger" })
              .then(function (ok) { if (ok) ui.toast(K("layer.revoked"), { tone: "neg", action: { label: t("ui.undo"), run: function () { ui.toast(K("layer.restored"), { tone: "pos" }); } } }); });
          } }),
          ui.button({ label: K("layer.sheet"), icon: "panel-left", onClick: function () {
            ui.dialog({ title: K("layer.sheetTitle"), sheet: true, body: h("div", { class: "stack" },
              h("p", null, K("layer.sheetText")),
              h("div", { class: "cluster" }, AV.topics.map(function (tp) { return ui.chip({ label: t("topic." + tp), color: A.colors.topic(tp), onToggle: function () {} }); }))),
              actions: [{ label: K("layer.clear"), value: null, variant: "ghost" }, { label: K("layer.apply"), value: true, variant: "primary" }] });
          } })),
        row(
          ui.button({ label: K("toast.neutral"), size: "sm", onClick: function () { ui.toast(K("toast.neutralText")); } }),
          ui.button({ label: K("toast.pos"), size: "sm", onClick: function () { ui.toast(K("toast.posText"), { tone: "pos" }); } }),
          ui.button({ label: K("toast.warn"), size: "sm", onClick: function () { ui.toast(K("toast.warnText"), { tone: "warn" }); } }),
          ui.button({ label: K("toast.neg"), size: "sm", onClick: function () { ui.toast(K("toast.negText"), { tone: "neg" }); } }),
          ui.button({ label: K("toast.undo"), size: "sm", onClick: function () { ui.toast(K("toast.undoText"), { action: { label: t("ui.undo"), run: function () { ui.toast(K("layer.restored"), { tone: "pos" }); } } }); } }))),
      staticMenu));

    // Feedback
    const sk1 = h("div"), sk2 = h("div"), sk3 = h("div"), sk4 = h("div");
    ui.skeleton(sk1, "lines:3"); ui.skeleton(sk2, "list:3"); ui.skeleton(sk3, "tile"); ui.skeleton(sk4, "chart");
    const feedback = h("div", { class: "stack" },
      demo(h("div", { class: "stack", style: { "--gap": "var(--sp-3)" } },
        ui.banner({ tone: "info", title: K("banner.infoTitle"), text: K("banner.infoText"), actions: [ui.button({ label: K("banner.infoAction"), size: "sm" })] }),
        ui.banner({ tone: "pos", title: K("banner.posTitle"), text: K("banner.posText"), dismissible: true }),
        ui.banner({ tone: "warn", title: K("banner.warnTitle"), text: K("banner.warnText"), actions: [ui.button({ label: K("banner.warnAction"), size: "sm", variant: "primary" }), ui.button({ label: K("banner.later"), size: "sm", variant: "ghost" })] }),
        ui.banner({ tone: "neg", title: K("banner.negTitle"), text: K("banner.negText") }),
        ui.banner({ tone: "neutral", text: K("banner.neutralText") }))),
      demo(h("div", { class: "kit-grid-2" },
        h("div", { class: "card" }, ui.empty({ icon: "bookmark", title: K("empty.title"), text: K("empty.text"),
          actions: [ui.button({ label: K("empty.action"), variant: "primary", icon: "trending-up" }), ui.button({ label: K("empty.secondary"), variant: "ghost" })] })),
        h("div", { class: "stack" },
          h("div", { class: "kit-grid-2" }, h("div", { class: "card card--pad" }, sk1), h("div", { class: "card card--pad" }, sk3)),
          h("div", { class: "card card--pad" }, sk2),
          h("div", { class: "card card--pad" }, sk4)))),
      demo(h("div", { class: "kit-grid-2" },
        h("div", { class: "stack", style: { "--gap": "var(--sp-4)" } },
          labelled("25%", h("div", { class: "progress", role: "progressbar", "aria-valuenow": "25", "aria-valuemin": "0", "aria-valuemax": "100", "aria-label": K("progress.label") }, h("div", { class: "progress__bar", style: { "--value": "0.25" } }))),
          labelled("68%", h("div", { class: "progress progress--pos", role: "progressbar", "aria-valuenow": "68", "aria-valuemin": "0", "aria-valuemax": "100", "aria-label": K("progress.label") }, h("div", { class: "progress__bar", style: { "--value": "0.68" } }))),
          labelled(K("progress.indeterminate"), h("div", { class: "progress progress--indeterminate", role: "progressbar", "aria-label": K("progress.label") }, h("div", { class: "progress__bar" }))),
          h("div", { class: "cluster" }, h("span", { class: "spinner", role: "status", "aria-label": t("a11y.loading") }), h("span", { class: "t-sm t-secondary" }, K("progress.spinner")))),
        h("div", { class: "stack", style: { "--gap": "var(--sp-4)" } },
          AVX.quota.byKey.filter(function (k) { return k.status === "active"; }).slice(0, 4).map(function (k) {
            return charts.meter(k.used24h, { max: k.limitPerDay, label: k.name });
          })))));

    // Data display
    const data = demo(h("div", { class: "stack", style: { "--gap": "var(--sp-5)" } },
      h("div", { class: "kit-stats" },
        ui.stat({ label: K("stat.tracked"), value: AVX.ingestion.current.reposTracked, countUp: true, meta: K("stat.trackedMeta") }),
        ui.stat({ label: K("stat.stars"), value: AV.repos.reduce(function (a, r) { return a + r.delta.day; }, 0), delta: 12.4, deltaPercent: true, meta: K("stat.vsYesterday") }),
        ui.stat({ label: K("stat.errors"), value: AVX.ingestion.current.errorRatePercent, format: function (v) { return fmt.percent(v, { digits: 2 }); }, delta: -0.6, deltaFormat: function (v) { return fmt.percent(v, { digits: 1, signed: true }); }, meta: K("stat.last24h") }),
        ui.stat({ label: K("stat.lag"), value: AVX.ingestion.current.outboxLagSeconds, format: function (v) { return fmt.unit(v, "second"); }, delta: 0, meta: K("stat.now") })),
      row(ui.kbd(["mod", "K"]), ui.kbd(["/"]), ui.kbd(["?"]), h("span", { class: "kbd-combo" }, h("kbd", { class: "kbd" }, "G"), t("shortcuts.then"), h("kbd", { class: "kbd" }, "R")), ui.liveIndicator(),
        h("span", { class: "t-sm" }, K("code.inline"), " ", h("code", null, "GET /v1/rankings?period=week"))),
      ui.codeBlock('curl -H "Authorization: Bearer avf_3kQ9…" \\\n  "https://feed.ariadnev.com/v1/rankings?period=week&limit=5"\n\n{\n  "period": "week",\n  "items": [\n    { "repo": "browser-use/browser-use", "gained": 7480 },\n    { "repo": "ollama/ollama", "gained": 6120 }\n  ]\n}', { label: K("code.label") })));

    // Navigation
    let page = 3;
    const pagHost = h("div");
    function paintPag() { pagHost.replaceChildren(ui.pagination({ page: page, pages: 12, info: K("nav.pageInfo", { from: (page - 1) * 20 + 1, to: page * 20, total: 236 }), onChange: function (p) { page = p; paintPag(); } })); }
    paintPag();
    const nav = demo(h("div", { class: "stack", style: { "--gap": "var(--sp-4)" } },
      ui.breadcrumbs([{ label: t("nav.rankings"), route: "rankings" }, { label: "Rust", route: "rankings", query: { lang: "Rust" } }, { label: "astral-sh/uv" }]),
      pagHost));

    return section("components", "comp.title", "comp.desc", h("div", { class: "stack", style: { "--gap": "var(--sp-9)" } },
      sub("comp.buttons", buttons, "comp.buttonsNote"),
      sub("comp.forms", forms, "comp.formsNote"),
      sub("comp.selection", checks),
      sub("comp.segments", segs),
      sub("comp.chips", chips, "comp.chipsNote"),
      sub("comp.badges", badges, "comp.badgesNote"),
      sub("comp.cards", cards, "comp.cardsNote"),
      sub("comp.table", tableHost, "comp.tableNote"),
      sub("comp.list", list),
      sub("comp.layers", layers, "comp.layersNote"),
      sub("comp.feedback", feedback),
      sub("comp.data", data, "comp.dataNote"),
      sub("comp.nav", nav)));
  }

  function chartsSection() {
    const top3 = AV.ranked("week").slice(0, 3);
    const diffs = function (hist) { const out = []; for (let i = hist.length - 30; i < hist.length; i++) out.push(Math.max(0, hist[i] - hist[i - 1])); return out; };
    const labels30 = Array.from({ length: 30 }, function (_, i) { return fmt.date(A.now().getTime() - (29 - i) * 86400000, "day"); });
    const area = charts.area(top3.map(function (r) { return { name: r.id, values: diffs(r.history) }; }), {
      xLabels: labels30, height: 260, title: K("charts.areaTitle"), formatValue: function (v) { return fmt.signed(v); }
    });
    const hours = AVX.ingestion.hours.map(function (x) { return fmt.date(x, "time"); });
    const lag = charts.area([{ name: K("charts.lagSeries"), values: AVX.ingestion.outboxLagSeconds }], {
      xLabels: hours, height: 200, title: K("charts.lagTitle"), formatY: function (v) { return fmt.number(v) + "s"; }, formatValue: function (v) { return fmt.unit(v, "second"); }
    });
    const byLang = {};
    AV.repos.forEach(function (r) { byLang[r.language] = (byLang[r.language] || 0) + r.delta.week; });
    const langBars = charts.bars(Object.keys(byLang).sort(function (a, b) { return byLang[b] - byLang[a]; }).map(function (l) { return { label: l, value: byLang[l], color: A.colors.language(l) }; }), { title: K("charts.barsTitle"), format: function (v) { return fmt.compact(v); } });
    const digestBars = charts.bars(AVX.digests.slice().reverse().map(function (d) { return { label: fmt.date(d.date + "T08:00:00+07:00", "day"), value: d.stories }; }), { orientation: "vertical", height: 200, title: K("charts.vbarsTitle") });
    const bySource = {};
    AV.news.forEach(function (n) { bySource[n.source] = (bySource[n.source] || 0) + 1; });
    const donut = charts.donut(Object.keys(bySource).map(function (k) { return { label: t("src." + k), value: bySource[k] }; }), { title: K("charts.donutTitle"), centerLabel: K("charts.donutCenter") });
    const ol = AV.repos.find(function (r) { return r.id === "ollama/ollama"; });
    const heat = charts.heatmap(ol.history.slice(1).map(function (v, i) { return Math.max(0, v - ol.history[i]); }), {
      start: "2026-08-26", title: K("charts.heatTitle"), format: function (v) { return fmt.signed(v); }
    });
    const sparks = h("div", { class: "kit-sparks" }, top3.map(function (r, i) {
      return h("div", { class: "card card--pad stack", style: { "--gap": "var(--sp-2)" } },
        h("span", { class: "t-repo t-truncate" }, r.id),
        h("div", { class: "spread" }, h("span", { class: "t-num t-h4" }, K("unit.stars", { n: fmt.compact(r.stars) })), ui.delta(r.delta.week)),
        charts.sparkline(r.history, { width: 220, height: 44, color: charts.order[i], label: K("sample.trend90") }));
    }));
    return section("charts", "charts.title", "charts.desc", h("div", { class: "stack", style: { "--gap": "var(--sp-7)" } },
      sub("charts.sparkSub", sparks, "charts.sparkNote"),
      sub("charts.areaSub", h("div", { class: "card card--pad" }, area), "charts.areaNote"),
      sub("charts.lagSub", h("div", { class: "card card--pad" }, lag)),
      h("div", { class: "kit-grid-2" },
        sub("charts.barsSub", h("div", { class: "card card--pad" }, langBars)),
        sub("charts.vbarsSub", h("div", { class: "card card--pad" }, digestBars))),
      h("div", { class: "kit-grid-2" },
        sub("charts.donutSub", h("div", { class: "card card--pad" }, donut)),
        sub("charts.heatSub", h("div", { class: "card card--pad" }, heat), "charts.heatNote"))));
  }

  const SECTIONS = [["themes", "themes.title"], ["colour", "color.title"], ["type", "type.title"], ["space", "space.title"],
    ["motion", "motion.title"], ["icons", "icons.title"], ["components", "comp.title"], ["charts", "charts.title"]];

  A.register({
    id: "kit",
    match: "kit",
    layout: "app",
    access: "any",
    titleKey: "route.kit",
    icon: "grid",
    render: function (ctx) {
      const jump = h("nav", { class: "kit-nav", "aria-label": K("navLabel") },
        h("div", { class: "kit-nav__inner" }, SECTIONS.map(function (sct) {
          return h("button", { type: "button", class: "chip", onClick: function () {
            const el = document.getElementById("kit-" + sct[0]);
            if (el) el.scrollIntoView({ behavior: A.motion.reduced() ? "auto" : "smooth", block: "start" });
          } }, K(sct[1]));
        })));
      return h("div", { class: "page page--wide kit" },
        h("header", { class: "page-header" },
          h("div", { class: "page-header__text" },
            h("h1", { class: "t-h1" }, t("route.kit")),
            h("p", { class: "t-lead" }, K("lead"))),
          h("div", { class: "page-header__actions" },
            ui.button({ label: K("toggleTheme"), icon: "sun", onClick: function (e) { A.theme.toggle(e.currentTarget); } }))),
        jump,
        themesSection(),
        colourSection(ctx),
        typeSection(),
        spaceSection(),
        motionSection(ctx),
        iconsSection(),
        componentsSection(ctx),
        chartsSection());
    }
  });

  A.i18n.add({
    vi: {
      "kit.lead": "Token, thành phần và trạng thái của hướng Depth v2, hiển thị trên dữ liệu mẫu. Các màn hình dựng từ đúng những lớp và hàm có ở trang này.",
      "kit.navLabel": "Các phần của bộ giao diện",
      "kit.toggleTheme": "Đổi giao diện",
      "kit.themes.title": "Hai giao diện",
      "kit.themes.desc": "Tối là mặc định trên nền đen thật cho màn OLED; giao diện sáng được làm kỹ như nhau. Đặt data-theme lên bất kỳ phần tử bọc nào để xem hai giao diện cạnh nhau.",
      "kit.theme.dark": "Tối",
      "kit.theme.light": "Sáng",
      "kit.sample.starsToday": "Star hôm nay",
      "kit.sample.trend30": "Xu hướng star 30 ngày",
      "kit.sample.trend90": "Xu hướng star 90 ngày",
      "kit.color.title": "Màu",
      "kit.color.desc": "Bề mặt phẳng, đục, trung tính, tách nhau bằng bậc tông và đường kẻ mảnh. Cyan dành cho hành động, tiêu điểm và trạng thái trực tiếp. Màu chỉ dùng khi mang dữ liệu, và mỗi màn hình chỉ tô màu theo một chiều.",
      "kit.color.paletteTitle": "Bảng màu dữ liệu",
      "kit.color.paletteNote": "Năm màu có độ sáng tương đương. Lime và rose chỉ dành cho thay đổi và thành công/nguy hiểm; amber đánh dấu cảnh báo. Danh mục chỉ dùng cyan, violet hoặc trung tính. Chuỗi trong biểu đồ dùng cyan, amber, violet rồi một đường trung tính nét đứt, không bao giờ lime hay rose. Ở giao diện sáng, màu được làm đậm hơn để đạt AA.",
      "kit.color.order": "Thứ tự màu chuỗi trong biểu đồ (đã kiểm tra mù màu; chuỗi thứ tư trung tính, nét đứt):",
      "kit.color.semanticTitle": "Ngữ nghĩa",
      "kit.color.semanticNote": "Tăng là lime, giảm là rose, cảnh báo là amber. Luôn kèm biểu tượng hoặc dấu, không chỉ dựa vào màu.",
      "kit.color.tokensTitle": "Token và độ tương phản",
      "kit.color.tokensNote": "Tỉ lệ là trường hợp xấu nhất trên mọi bậc bề mặt, tính trực tiếp từ token. Chữ cần 4,5:1; đồ hoạ cần 3:1.",
      "kit.color.pairsTitle": "Cặp chữ trên nền màu",
      "kit.color.token": "Token",
      "kit.color.pair": "Cặp",
      "kit.color.role": "Vai trò",
      "kit.color.exempt": "Miễn (vô hiệu)",
      "kit.color.group.neutrals": "Nền, bề mặt và đường kẻ",
      "kit.color.group.text": "Chữ",
      "kit.color.group.brand": "Thương hiệu",
      "kit.color.group.data": "Dữ liệu",
      "kit.color.group.semantic": "Ngữ nghĩa",
      "kit.color.r.page": "Nền trang",
      "kit.color.r.surface1": "Thẻ, thanh bên",
      "kit.color.r.surface2": "Ô nhập, đầu bảng",
      "kit.color.r.surface3": "Điều khiển, chip",
      "kit.color.r.surface4": "Nhấn, toast",
      "kit.color.r.line1": "Đường kẻ mặc định",
      "kit.color.r.line2": "Viền điều khiển",
      "kit.color.r.line3": "Viền khi di chuột",
      "kit.color.r.fg": "Chữ chính",
      "kit.color.r.fg2": "Chữ phụ",
      "kit.color.r.fg3": "Chữ mờ, placeholder",
      "kit.color.r.fgDisabled": "Chữ vô hiệu",
      "kit.color.r.brand": "Nút chính, công tắc",
      "kit.color.r.brandText": "Liên kết, chữ nhấn",
      "kit.color.r.focus": "Vòng tiêu điểm",
      "kit.color.r.data1": "Cyan, đồ hoạ",
      "kit.color.r.data2": "Lime, đồ hoạ",
      "kit.color.r.data3": "Amber, đồ hoạ",
      "kit.color.r.data4": "Rose, đồ hoạ",
      "kit.color.r.data5": "Violet, đồ hoạ",
      "kit.color.r.data1t": "Cyan, chữ",
      "kit.color.r.data2t": "Lime, chữ",
      "kit.color.r.data3t": "Amber, chữ",
      "kit.color.r.data4t": "Rose, chữ",
      "kit.color.r.data5t": "Violet, chữ",
      "kit.color.r.pos": "Tăng, thành công",
      "kit.color.r.neg": "Giảm, lỗi",
      "kit.color.r.warn": "Cảnh báo",
      "kit.color.r.info": "Thông tin",
      "kit.color.r.pairBrand": "Chữ trên nút chính",
      "kit.color.r.pairDanger": "Chữ trên nút nguy hiểm",
      "kit.color.r.pairInverse": "Tooltip",
      "kit.color.r.pairFill1": "Ô bento cyan",
      "kit.color.r.pairFill2": "Ô bento lime",
      "kit.color.r.pairFill3": "Ô bento amber",
      "kit.color.r.pairFill4": "Ô bento rose",
      "kit.color.r.pairFill5": "Ô bento violet",
      "kit.color.name.cyan": "Cyan",
      "kit.color.name.lime": "Lime",
      "kit.color.name.amber": "Amber",
      "kit.color.name.rose": "Rose",
      "kit.color.name.violet": "Violet",
      "kit.color.use.cyan": "Thương hiệu, hành động, trạng thái trực tiếp; nguồn Hacker News",
      "kit.color.use.lime": "Chỉ cho tăng và thành công",
      "kit.color.use.amber": "Chỉ cho cảnh báo",
      "kit.color.use.rose": "Chỉ cho giảm và nguy hiểm",
      "kit.color.use.violet": "Nguồn GitHub Releases",
      "kit.semantic.increase": "Tăng",
      "kit.semantic.decrease": "Giảm",
      "kit.semantic.warning": "Cảnh báo",
      "kit.semantic.info": "Thông tin",
      "kit.type.title": "Kiểu chữ",
      "kit.type.desc": "Plus Jakarta Sans cho giao diện, tiêu đề và nội dung; JetBrains Mono chỉ cho số, tên repo và code; Big Shoulders chỉ cho tiêu đề trang giới thiệu và màn hình 403, 404, lỗi. Thang cố định theo rem, mỗi bậc khoảng 1,2 lần, khoảng dòng rộng để dấu tiếng Việt không bị cắt.",
      "kit.type.displaySample": "Hôm nay, mã nguồn mở nào đang lên?",
      "kit.type.displayUse": "Chỉ cho tiêu đề trang giới thiệu và màn hình 403, 404, lỗi. Token --font-display giữ chữ hẹp dự phòng để tiêu đề không đổi bề rộng khi phông chưa tải.",
      "kit.policy.title": "Quy tắc màu",
      "kit.policy.note": "Một màn hình chỉ tô màu theo một chiều dữ liệu. Có chú giải ở nơi người đọc cần.",
      "kit.policy.r1.title": "Một chiều màu cho mỗi màn hình",
      "kit.policy.r1.text": "Xếp hạng, trang repo và biến động ở trang chủ tô màu theo thay đổi; tin tức và hàng đợi kiểm duyệt theo nguồn; quản trị theo trạng thái. Không dùng dải màu trang trí tràn ngang: màu phải mang dữ liệu.",
      "kit.policy.r2.title": "Thay đổi: lime tăng, rose giảm, trung tính khi đứng yên",
      "kit.policy.r2.text": "Lime và rose chỉ có nghĩa tăng/giảm và thành công/nguy hiểm. Luôn kèm mũi tên hoặc dấu.",
      "kit.policy.r3.title": "Ngôn ngữ, chủ đề và con người là trung tính",
      "kit.policy.r3.text": "Chữ cùng một chấm trung tính, không có màu sắc. Nhãn đã đủ để phân biệt. Ảnh đại diện là chữ viết tắt trên nền trung tính, vì màu ở màn hình quản trị đã dành cho trạng thái.",
      "kit.policy.r4.title": "Nguồn tin có màu danh mục khi nguồn là chiều của màn hình",
      "kit.policy.r4.text": "Hacker News cyan, GitHub Releases violet; dev.to, RSS và nguồn khác trung tính. Danh mục không bao giờ dùng lime, rose (thay đổi) hay amber (cảnh báo); tên nguồn luôn đi kèm màu.",
      "kit.policy.r5.title": "Chú giải ở nơi cần",
      "kit.policy.r5.text": "Khi màu mã hoá nguồn hay trạng thái, hiển thị chú giải gần dữ liệu; tên luôn đi kèm màu.",
      "kit.policy.dir.up": "tăng",
      "kit.policy.dir.down": "giảm",
      "kit.policy.dir.flat": "không đổi",
      "kit.type.viShort": "Nhịp đập mỗi ngày",
      "kit.type.enShort": "The daily pulse",
      "kit.type.viH1": "Xếp hạng tăng trưởng",
      "kit.type.enH1": "Growth rankings",
      "kit.type.viH2": "Repo tăng nhanh nhất tuần này",
      "kit.type.enH2": "Fastest-growing repositories this week",
      "kit.type.viH3": "Nguồn tiếng Việt được duyệt",
      "kit.type.enH3": "Approved Vietnamese sources",
      "kit.type.viLong": "Ông Đặng Quốc Hưng ở Đà Nẵng nghiên cứu thuật toán xếp hạng repo tăng trưởng nhanh, dựa trên ảnh chụp star hằng ngày.",
      "kit.type.enLong": "Đặng Quốc Hưng in Da Nang studies how to rank fast-growing repositories from daily star snapshots.",
      "kit.space.title": "Khoảng cách, bo góc và độ sâu",
      "kit.space.desc": "Lưới 4px. Độ sâu đến từ bậc tông, đường kẻ mảnh, ánh sáng mảnh ở mép trên và bóng trung tính có độ lệch.",
      "kit.space.spacingTitle": "Khoảng cách",
      "kit.space.radiusTitle": "Bo góc",
      "kit.space.radiusNote": "Bốn bậc nhỏ nhất dành cho dấu rất nhỏ: hair cho vạch mảnh, mark cho ô chú giải, xs cho mẫu màu và dấu trong dòng, check cho ô chọn và phím bàn phím. Thẻ, nút và lớp nổi dùng sm trở lên.",
      "kit.space.tiersTitle": "Bậc bề mặt",
      "kit.space.tiersNote": "Mỗi bậc sáng hơn một chút; không có ánh xanh phủ toàn bộ.",
      "kit.space.tier.bg": "Nền trang",
      "kit.space.tier.surface-1": "Thẻ",
      "kit.space.tier.surface-2": "Lồng bên trong",
      "kit.space.tier.surface-3": "Điều khiển",
      "kit.space.tier.surface-4": "Nhấn",
      "kit.space.shadowTitle": "Bóng",
      "kit.space.shadowNote": "Chỉ dùng cho lớp nổi: menu, popover, hộp thoại, toast. Thẻ trong trang phẳng.",
      "kit.space.shadow.1": "Nút nhỏ, núm công tắc",
      "kit.space.shadow.2": "Tooltip, chú giải",
      "kit.space.shadow.3": "Menu, popover, toast",
      "kit.space.shadow.4": "Hộp thoại, bảng lệnh",
      "kit.space.lightSub": "Nguồn sáng",
      "kit.space.lightNote": "Một nguồn sáng cyan rất nhẹ, lớn, đi theo con trỏ ở khu vực hero. Không dùng quầng sáng quanh phần tử.",
      "kit.space.lightTitle": "Di chuột qua vùng này",
      "kit.space.lightText": "Ánh sáng đi theo con trỏ và đứng yên khi giảm chuyển động.",
      "kit.motion.title": "Chuyển động",
      "kit.motion.desc": "Bốn mức thời gian và ba đường cong. Chỉ chuyển động transform và opacity; chuyển trang dùng View Transitions, có phương án dự phòng.",
      "kit.motion.replay": "Chạy lại",
      "kit.motion.rule": "Chuyển động thể hiện trạng thái, không trang trí.",
      "kit.motion.d1": "{ms} ms: di chuột, nhấn",
      "kit.motion.d2": "{ms} ms: menu, công tắc, tooltip",
      "kit.motion.d3": "{ms} ms: chuyển trang, hộp thoại",
      "kit.motion.d4": "{ms} ms: đổi giao diện, đếm số",
      "kit.motion.inOut": "{ms} ms: vào ra, cho hiệu ứng mở vòng",
      "kit.motion.spring": "{ms} ms: lò xo, chỉ cho điều khiển nhỏ",
      "kit.motion.reducedTitle": "Đang giảm chuyển động",
      "kit.motion.reducedText": "Mọi thời gian thu về gần 0; chấm sẽ nhảy thẳng tới đích.",
      "kit.icons.title": "Biểu tượng",
      "kit.icons.desc": "{count} biểu tượng vẽ tay, nét 1,75, đầu nét tròn, khung 24. Gọi bằng AVApp.ui.icon(tên, cỡ).",
      "kit.comp.title": "Thành phần",
      "kit.comp.desc": "Mọi thành phần dùng chung ở mọi trạng thái. Trạng thái di chuột và tiêu điểm được ép bằng lớp is-hover và is-focus để xem tĩnh.",
      "kit.comp.buttons": "Nút",
      "kit.comp.buttonsNote": "Một nút chính cho mỗi vùng. Nút chỉ có biểu tượng luôn có nhãn và tooltip.",
      "kit.comp.forms": "Trường nhập",
      "kit.comp.formsNote": "Nhãn luôn hiển thị phía trên; lỗi nói rõ vấn đề và cách sửa.",
      "kit.comp.selection": "Hộp chọn, nút radio, công tắc",
      "kit.comp.segments": "Điều khiển phân đoạn và thẻ",
      "kit.comp.chips": "Chip",
      "kit.comp.chipsNote": "Chip chọn được dùng cho bộ lọc; chip gỡ được hỗ trợ hoàn tác. Mọi chip đã chọn có cùng một kiểu: nền cyan nhạt, viền cyan và dấu tích, nên trạng thái đọc được cả khi không phân biệt màu; màu danh mục chỉ nằm ở chấm nhỏ. Trên màn hình cảm ứng, chip và nút gỡ nhận chạm trong một vùng 40px vô hình, còn kích thước hiển thị và hàng chip giữ nguyên.",
      "kit.comp.dataNote": "Chấm trực tiếp dùng cyan thương hiệu vì đó là trạng thái trực tiếp; lime chỉ dành cho tăng.",
      "kit.comp.badges": "Nhãn và ảnh đại diện",
      "kit.comp.badgesNote": "Việc đang chờ một người quyết định (như Chờ duyệt) là trung tính; amber chỉ dành cho cảnh báo.",
      "kit.comp.cards": "Thẻ và ô bento",
      "kit.comp.cardsNote": "Ba bậc phẳng, thẻ tương tác, ô phủ màu nhẹ và ô màu đặc cho bento nổi bật.",
      "kit.comp.table": "Bảng",
      "kit.comp.tableNote": "Đầu bảng dính, nhấn đầu cột để sắp xếp, số căn phải bằng font mono.",
      "kit.comp.list": "Danh sách",
      "kit.comp.layers": "Menu, popover, tooltip, hộp thoại, toast",
      "kit.comp.layersNote": "Lớp nổi dùng kính mờ. Bảng bên phải là menu hiển thị tĩnh để xem kiểu.",
      "kit.comp.feedback": "Phản hồi",
      "kit.comp.data": "Hiển thị dữ liệu",
      "kit.comp.nav": "Điều hướng",
      "kit.btn.primary": "Chính",
      "kit.btn.secondary": "Phụ",
      "kit.btn.ghost": "Trong suốt",
      "kit.btn.danger": "Nguy hiểm",
      "kit.btn.dangerGhost": "Thu hồi khoá",
      "kit.btn.link": "Dạng liên kết",
      "kit.btn.save": "Lưu repo",
      "kit.btn.small": "Nhỏ",
      "kit.btn.medium": "Vừa",
      "kit.btn.large": "Lớn",
      "kit.btn.refresh": "Làm mới",
      "kit.btn.more": "Thêm thao tác",
      "kit.btn.copy": "Chép",
      "kit.btn.github": "Tiếp tục với GitHub",
      "kit.btn.google": "Tiếp tục với Google",
      "kit.period.day": "Ngày",
      "kit.period.week": "Tuần",
      "kit.period.month": "Tháng",
      "kit.state.default": "Mặc định",
      "kit.state.hover": "Di chuột",
      "kit.state.focus": "Tiêu điểm",
      "kit.state.disabled": "Vô hiệu",
      "kit.state.loading": "Đang tải",
      "kit.state.mixed": "Chọn một phần",
      "kit.state.hoverSecondary": "Phụ, di chuột",
      "kit.state.disabledSecondary": "Phụ, vô hiệu",
      "kit.form.name": "Tên hiển thị",
      "kit.form.nameHelp": "Hiện trên bộ sưu tập công khai của bạn.",
      "kit.form.search": "Tìm repo",
      "kit.form.searchPlaceholder": "Ví dụ: ollama, uv, aspire",
      "kit.form.feedUrl": "Địa chỉ RSS",
      "kit.form.feedError": "Không nhận địa chỉ nội bộ hoặc localhost. Dùng một URL https công khai.",
      "kit.form.email": "Email",
      "kit.form.emailHelp": "Đổi email trong phần cài đặt nhà cung cấp đăng nhập.",
      "kit.form.language": "Ngôn ngữ giao diện",
      "kit.form.focused": "Đang nhập",
      "kit.form.apiKey": "Khoá API",
      "kit.form.apiKeyHelp": "Khoá đầy đủ chỉ hiện một lần khi tạo.",
      "kit.form.note": "Ghi chú",
      "kit.form.notePlaceholder": "Vì sao bạn theo dõi repo này?",
      "kit.form.collectionName": "Tên bộ sưu tập",
      "kit.check.releases": "Báo khi repo đã lưu có bản phát hành",
      "kit.check.digest": "Nhận bản tin hằng ngày",
      "kit.check.digestHelp": "Gửi lúc 07:00 theo giờ Việt Nam.",
      "kit.check.period": "Khoảng thời gian",
      "kit.switch.personal": "Cá nhân hoá xếp hạng",
      "kit.switch.personalHelp": "Cần đồng ý riêng; có thể rút lại và dữ liệu sẽ bị xoá.",
      "kit.switch.email": "Thông báo qua email",
      "kit.seg.view": "Kiểu hiển thị",
      "kit.seg.grid": "Lưới",
      "kit.seg.list": "Danh sách",
      "kit.tabs.label": "Nguồn tin",
      "kit.tabs.all": "Tất cả",
      "kit.chip.plain": "Chưa chọn",
      "kit.chip.selected": "Đã chọn",
      "kit.chip.small": "Nhỏ",
      "kit.chip.removed": "Đã gỡ bộ lọc {label}",
      "kit.chip.hitArea": "Vùng chạm 40px (nét đứt, chỉ để minh hoạ)",
      "kit.chip.hitAreaSmall": "Chip nhỏ, cùng vùng chạm",
      "kit.chip.sourceSelected": "Chip có màu danh mục: màu chỉ nằm ở chấm, khi chọn vẫn là nền cyan, viền cyan và dấu tích",
      "kit.badge.neutral": "Trung tính",
      "kit.badge.new": "Mới",
      "kit.badge.approved": "Đã duyệt",
      "kit.badge.failing": "Đang lỗi",
      "kit.badge.pending": "Chờ duyệt",
      "kit.badge.info": "Bản beta",
      "kit.badge.outline": "Viền",
      "kit.card.tier1": "Bề mặt 1",
      "kit.card.tier2": "Bề mặt 2",
      "kit.card.tier3": "Bề mặt 3",
      "kit.card.interactive": "Tương tác",
      "kit.card.selected": "Đang chọn",
      "kit.card.hover": "Di chuột",
      "kit.card.tint": "Phủ màu nhẹ",
      "kit.card.fill": "Màu đặc",
      "kit.card.caption": "star trong 7 ngày",
      "kit.unit.stars": "{n} star",
      "kit.table.caption": "Repo tăng nhanh nhất, dữ liệu mẫu",
      "kit.layer.menu": "Mở menu",
      "kit.layer.menuHeading": "Repo",
      "kit.layer.openRepo": "Mở repo",
      "kit.layer.save": "Lưu repo",
      "kit.layer.addCollection": "Thêm vào bộ sưu tập",
      "kit.layer.watch": "Theo dõi bản phát hành",
      "kit.layer.disabled": "Chỉ cho quản trị viên",
      "kit.layer.hide": "Ẩn khỏi bảng tin",
      "kit.layer.picked": "Đã chọn một mục trong menu",
      "kit.layer.popover": "Mở popover",
      "kit.layer.popTitle": "Thông báo cho repo này",
      "kit.layer.popText": "Nhận tin khi repo vào top 10 hoặc có bản phát hành mới.",
      "kit.layer.tooltipText": "Tooltip hiện khi di chuột hoặc khi tiêu điểm bằng bàn phím",
      "kit.layer.tooltipTarget": "Di chuột vào đây",
      "kit.layer.dialog": "Mở hộp thoại",
      "kit.layer.dialogTitle": "Đổi tên bộ sưu tập",
      "kit.layer.dialogText": "Tên mới hiện ngay trên mọi thiết bị của bạn.",
      "kit.layer.saved": "Đã lưu bộ sưu tập",
      "kit.layer.confirm": "Thu hồi khoá",
      "kit.layer.confirmTitle": "Thu hồi khoá “Homelab dashboard”?",
      "kit.layer.confirmText": "Mọi yêu cầu dùng khoá này sẽ bị từ chối ngay. Bạn có thể tạo khoá mới bất cứ lúc nào.",
      "kit.layer.confirmAction": "Thu hồi",
      "kit.layer.revoked": "Đã thu hồi khoá",
      "kit.layer.restored": "Đã khôi phục",
      "kit.layer.sheet": "Mở bảng bên",
      "kit.layer.sheetTitle": "Bộ lọc",
      "kit.layer.sheetText": "Trên điện thoại, bảng trượt lên từ cạnh dưới; trên máy tính, trượt vào từ bên phải.",
      "kit.layer.clear": "Xoá lọc",
      "kit.layer.apply": "Áp dụng",
      "kit.toast.neutral": "Toast",
      "kit.toast.pos": "Thành công",
      "kit.toast.warn": "Cảnh báo",
      "kit.toast.neg": "Lỗi",
      "kit.toast.undo": "Có hoàn tác",
      "kit.toast.neutralText": "Đã sao chép liên kết",
      "kit.toast.posText": "Đã lưu repo vào danh sách",
      "kit.toast.warnText": "Khoá API đã dùng 92% hạn mức ngày",
      "kit.toast.negText": "Không tải được nguồn RSS. Thử lại sau vài phút.",
      "kit.toast.undoText": "Đã gỡ repo khỏi bộ sưu tập",
      "kit.banner.infoTitle": "Bản tin ngày 23/11 đã sẵn sàng",
      "kit.banner.infoText": "12 tin, 5 repo nổi bật và 3 bản phát hành.",
      "kit.banner.infoAction": "Đọc bản tin",
      "kit.banner.posTitle": "Đã bật cá nhân hoá",
      "kit.banner.posText": "Bạn có thể rút lại trong phần Quyền riêng tư bất cứ lúc nào.",
      "kit.banner.warnTitle": "Khoá OpenAI bị từ chối",
      "kit.banner.warnText": "Nhà cung cấp trả về 401. Các tính năng AI tạm tắt cho tới khi bạn cập nhật khoá.",
      "kit.banner.warnAction": "Cập nhật khoá",
      "kit.banner.later": "Để sau",
      "kit.banner.negTitle": "Nguồn “Góc .NET” lỗi 14 lần liên tiếp",
      "kit.banner.negText": "Lần thử cuối trả về HTTP 503. Nguồn tạm ngừng thu thập.",
      "kit.banner.neutralText": "Mọi số liệu trên trang này là dữ liệu mẫu.",
      "kit.empty.title": "Chưa có repo nào được lưu",
      "kit.empty.text": "Lưu repo từ trang xếp hạng để theo dõi tốc độ tăng star và bản phát hành của chúng ở đây.",
      "kit.empty.action": "Xem xếp hạng",
      "kit.empty.secondary": "Tìm repo",
      "kit.progress.label": "Tiến độ thu thập",
      "kit.progress.indeterminate": "Không xác định",
      "kit.progress.spinner": "Vòng xoay chỉ dùng trong nút hoặc chỗ rất nhỏ; nội dung dùng skeleton.",
      "kit.stat.tracked": "Repo đang theo dõi",
      "kit.stat.trackedMeta": "Ảnh chụp lúc 06:00",
      "kit.stat.stars": "Star tăng hôm nay",
      "kit.stat.vsYesterday": "So với hôm qua",
      "kit.stat.errors": "Tỉ lệ lỗi thu thập",
      "kit.stat.last24h": "24 giờ qua",
      "kit.stat.lag": "Độ trễ outbox",
      "kit.stat.now": "Hiện tại",
      "kit.code.inline": "Mã trong dòng:",
      "kit.code.label": "Ví dụ gọi API",
      "kit.nav.pageInfo": "{from}–{to} trên {total} repo",
      "kit.charts.title": "Biểu đồ",
      "kit.charts.desc": "SVG theo token, tự co theo khung chứa, có crosshair cho chuột, cảm ứng và bàn phím, kèm bảng dữ liệu ẩn cho trình đọc màn hình.",
      "kit.charts.sparkSub": "Sparkline",
      "kit.charts.sparkNote": "Chỉ dùng bên cạnh con số thật, không thay cho nội dung.",
      "kit.charts.areaSub": "Vùng nhiều chuỗi",
      "kit.charts.areaNote": "Nhãn trực tiếp ở cuối đường khi đủ chỗ; trên điện thoại dùng chú giải.",
      "kit.charts.areaTitle": "Star tăng mỗi ngày, top 3 repo trong tuần",
      "kit.charts.lagSub": "Một chuỗi theo giờ",
      "kit.charts.lagTitle": "Độ trễ outbox trong 24 giờ",
      "kit.charts.lagSeries": "Độ trễ outbox",
      "kit.charts.barsSub": "Cột ngang",
      "kit.charts.barsTitle": "Star tăng trong tuần theo ngôn ngữ",
      "kit.charts.vbarsSub": "Cột dọc",
      "kit.charts.vbarsTitle": "Số tin trong 7 bản tin gần nhất",
      "kit.charts.donutSub": "Vành khuyên",
      "kit.charts.donutTitle": "Tin hôm nay theo nguồn",
      "kit.charts.donutCenter": "tin",
      "kit.charts.heatSub": "Lịch nhiệt",
      "kit.charts.heatTitle": "Star tăng mỗi ngày của ollama/ollama, 90 ngày",
      "kit.charts.heatNote": "Mũi tên trái phải đi theo tuần, lên xuống đi theo ngày."
    },
    en: {
      "kit.lead": "Tokens, components and states of the Depth v2 direction, rendered on sample data. Screens are built from exactly the classes and functions on this page.",
      "kit.navLabel": "UI kit sections",
      "kit.toggleTheme": "Switch theme",
      "kit.themes.title": "Two themes",
      "kit.themes.desc": "Dark is the default, on true black for OLED screens; light gets the same care. Put data-theme on any wrapper to show both themes side by side.",
      "kit.theme.dark": "Dark",
      "kit.theme.light": "Light",
      "kit.sample.starsToday": "Stars today",
      "kit.sample.trend30": "30-day star trend",
      "kit.sample.trend90": "90-day star trend",
      "kit.color.title": "Colour",
      "kit.color.desc": "Flat, opaque, neutral surfaces separated by tone steps and hairlines. Cyan is for actions, focus and live state. Colour appears only when it carries data, and each view colours one dimension.",
      "kit.color.paletteTitle": "Data palette",
      "kit.color.paletteNote": "Five colours with one lightness. Lime and rose are reserved for change and success/danger; amber marks warnings. Categories use cyan, violet or neutral only. Chart series use cyan, amber, violet, then a neutral dashed line, never lime or rose. The light theme uses deeper steps to reach AA.",
      "kit.color.order": "Chart series colour order (colour-blind checked; the fourth series is neutral and dashed):",
      "kit.color.semanticTitle": "Semantic",
      "kit.color.semanticNote": "Increase is lime, decrease is rose, warning is amber. Always paired with an icon or a sign, never colour alone.",
      "kit.color.tokensTitle": "Tokens and contrast",
      "kit.color.tokensNote": "Ratios are the worst case across every surface tier, computed live from the tokens. Text needs 4.5:1; graphics need 3:1.",
      "kit.color.pairsTitle": "Text on coloured fills",
      "kit.color.token": "Token",
      "kit.color.pair": "Pair",
      "kit.color.role": "Role",
      "kit.color.exempt": "Exempt (disabled)",
      "kit.color.group.neutrals": "Page, surfaces and lines",
      "kit.color.group.text": "Text",
      "kit.color.group.brand": "Brand",
      "kit.color.group.data": "Data",
      "kit.color.group.semantic": "Semantic",
      "kit.color.r.page": "Page background",
      "kit.color.r.surface1": "Cards, sidebar",
      "kit.color.r.surface2": "Inputs, table headers",
      "kit.color.r.surface3": "Controls, chips",
      "kit.color.r.surface4": "Pressed, toasts",
      "kit.color.r.line1": "Default hairline",
      "kit.color.r.line2": "Control border",
      "kit.color.r.line3": "Hover border",
      "kit.color.r.fg": "Primary text",
      "kit.color.r.fg2": "Secondary text",
      "kit.color.r.fg3": "Muted text, placeholders",
      "kit.color.r.fgDisabled": "Disabled text",
      "kit.color.r.brand": "Primary buttons, switches",
      "kit.color.r.brandText": "Links, accent text",
      "kit.color.r.focus": "Focus ring",
      "kit.color.r.data1": "Cyan, graphics",
      "kit.color.r.data2": "Lime, graphics",
      "kit.color.r.data3": "Amber, graphics",
      "kit.color.r.data4": "Rose, graphics",
      "kit.color.r.data5": "Violet, graphics",
      "kit.color.r.data1t": "Cyan, text",
      "kit.color.r.data2t": "Lime, text",
      "kit.color.r.data3t": "Amber, text",
      "kit.color.r.data4t": "Rose, text",
      "kit.color.r.data5t": "Violet, text",
      "kit.color.r.pos": "Increase, success",
      "kit.color.r.neg": "Decrease, error",
      "kit.color.r.warn": "Warning",
      "kit.color.r.info": "Information",
      "kit.color.r.pairBrand": "Text on primary buttons",
      "kit.color.r.pairDanger": "Text on danger buttons",
      "kit.color.r.pairInverse": "Tooltips",
      "kit.color.r.pairFill1": "Cyan bento tile",
      "kit.color.r.pairFill2": "Lime bento tile",
      "kit.color.r.pairFill3": "Amber bento tile",
      "kit.color.r.pairFill4": "Rose bento tile",
      "kit.color.r.pairFill5": "Violet bento tile",
      "kit.color.name.cyan": "Cyan",
      "kit.color.name.lime": "Lime",
      "kit.color.name.amber": "Amber",
      "kit.color.name.rose": "Rose",
      "kit.color.name.violet": "Violet",
      "kit.color.use.cyan": "Brand, actions, live state; Hacker News source",
      "kit.color.use.lime": "Increase and success only",
      "kit.color.use.amber": "Warnings only",
      "kit.color.use.rose": "Decrease and danger only",
      "kit.color.use.violet": "GitHub Releases source",
      "kit.semantic.increase": "Increase",
      "kit.semantic.decrease": "Decrease",
      "kit.semantic.warning": "Warning",
      "kit.semantic.info": "Information",
      "kit.type.title": "Typography",
      "kit.type.desc": "Plus Jakarta Sans for interface, headings and reading; JetBrains Mono only for numbers, repository names and code; Big Shoulders only for landing headlines and the 403, 404 and error screens. A fixed rem scale of about 1.2 per step, with generous leading so Vietnamese diacritics never clip.",
      "kit.type.displaySample": "Which open source is rising today?",
      "kit.type.displayUse": "Landing headlines and the 403, 404 and error screens only. The --font-display token keeps condensed fallbacks so headlines hold their width before the face loads.",
      "kit.policy.title": "Colour policy",
      "kit.policy.note": "A view colours one data dimension. A legend sits wherever a reader needs one.",
      "kit.policy.r1.title": "One colour dimension per view",
      "kit.policy.r1.text": "Rankings, the repository page and home movers colour change; the feed and the moderation queue colour source; admin colours status. No decorative full-width colour bands: colour must carry data.",
      "kit.policy.r2.title": "Change: lime up, rose down, neutral when flat",
      "kit.policy.r2.text": "Lime and rose mean increase/decrease and success/danger only. Always paired with an arrow or a sign.",
      "kit.policy.r3.title": "Languages, topics and people are neutral",
      "kit.policy.r3.text": "Text with a neutral dot, no hue. The label is enough to tell them apart. Avatars are initials on the neutral category, because on admin views colour already carries status.",
      "kit.policy.r4.title": "Sources take a categorical hue where source is the view's dimension",
      "kit.policy.r4.text": "Hacker News cyan, GitHub Releases violet; dev.to, RSS and other sources neutral. Categories never use lime or rose (change) or amber (warning); the source name always travels with the colour.",
      "kit.policy.r5.title": "A legend where it is needed",
      "kit.policy.r5.text": "When colour encodes source or status, show a legend next to the data; a name always travels with the colour.",
      "kit.policy.dir.up": "up",
      "kit.policy.dir.down": "down",
      "kit.policy.dir.flat": "unchanged",
      "kit.type.viShort": "Nhịp đập mỗi ngày",
      "kit.type.enShort": "The daily pulse",
      "kit.type.viH1": "Xếp hạng tăng trưởng",
      "kit.type.enH1": "Growth rankings",
      "kit.type.viH2": "Repo tăng nhanh nhất tuần này",
      "kit.type.enH2": "Fastest-growing repositories this week",
      "kit.type.viH3": "Nguồn tiếng Việt được duyệt",
      "kit.type.enH3": "Approved Vietnamese sources",
      "kit.type.viLong": "Ông Đặng Quốc Hưng ở Đà Nẵng nghiên cứu thuật toán xếp hạng repo tăng trưởng nhanh, dựa trên ảnh chụp star hằng ngày.",
      "kit.type.enLong": "Đặng Quốc Hưng in Da Nang studies how to rank fast-growing repositories from daily star snapshots.",
      "kit.space.title": "Spacing, radius and depth",
      "kit.space.desc": "A 4px grid. Depth comes from tone steps, hairlines, a faint top highlight and neutral offset shadows.",
      "kit.space.spacingTitle": "Spacing",
      "kit.space.radiusTitle": "Radius",
      "kit.space.radiusNote": "The four smallest steps are for tiny marks: hair for hairline rules, mark for legend keys, xs for swatches and inline marks, check for checkboxes and keyboard keys. Cards, buttons and layers use sm and up.",
      "kit.space.tiersTitle": "Surface tiers",
      "kit.space.tiersNote": "Each tier is a little lighter; there is no all-over colour wash.",
      "kit.space.tier.bg": "Page",
      "kit.space.tier.surface-1": "Cards",
      "kit.space.tier.surface-2": "Nested",
      "kit.space.tier.surface-3": "Controls",
      "kit.space.tier.surface-4": "Pressed",
      "kit.space.shadowTitle": "Shadows",
      "kit.space.shadowNote": "Only for floating layers: menus, popovers, dialogs, toasts. In-page cards stay flat.",
      "kit.space.shadow.1": "Small controls, switch knobs",
      "kit.space.shadow.2": "Tooltips, chart callouts",
      "kit.space.shadow.3": "Menus, popovers, toasts",
      "kit.space.shadow.4": "Dialogs, command palette",
      "kit.space.lightSub": "Light source",
      "kit.space.lightNote": "One large, very faint cyan light that follows the pointer on hero areas. Never a halo around elements.",
      "kit.space.lightTitle": "Move the pointer over this area",
      "kit.space.lightText": "The light follows the pointer and stays still with reduced motion.",
      "kit.motion.title": "Motion",
      "kit.motion.desc": "Four durations and three curves. Animate transform and opacity only; route changes use View Transitions with a fallback.",
      "kit.motion.replay": "Replay",
      "kit.motion.rule": "Motion shows state; it never decorates.",
      "kit.motion.d1": "{ms} ms: hover, press",
      "kit.motion.d2": "{ms} ms: menus, switches, tooltips",
      "kit.motion.d3": "{ms} ms: route changes, dialogs",
      "kit.motion.d4": "{ms} ms: theme reveal, count-up",
      "kit.motion.inOut": "{ms} ms: in-out, for the circular reveal",
      "kit.motion.spring": "{ms} ms: spring, small controls only",
      "kit.motion.reducedTitle": "Reduced motion is on",
      "kit.motion.reducedText": "Every duration collapses to near zero; the dots jump to the end.",
      "kit.icons.title": "Icons",
      "kit.icons.desc": "{count} hand-built icons with a 1.75 stroke, round caps and a 24 grid. Call AVApp.ui.icon(name, size).",
      "kit.comp.title": "Components",
      "kit.comp.desc": "Every shared component in every state. Hover and focus are forced with the is-hover and is-focus classes so they can be seen at rest.",
      "kit.comp.buttons": "Buttons",
      "kit.comp.buttonsNote": "One primary button per region. Icon-only buttons always carry a label and a tooltip.",
      "kit.comp.forms": "Form fields",
      "kit.comp.formsNote": "Labels always sit above the control; errors name the problem and the fix.",
      "kit.comp.selection": "Checkboxes, radios, switches",
      "kit.comp.segments": "Segmented controls and tabs",
      "kit.comp.chips": "Chips",
      "kit.comp.chipsNote": "Selectable chips are filters; removable chips support undo. Every selected chip has one style: the cyan wash, the cyan hairline and a check, so the state reads without telling colours apart; a category colour stays in the small dot. On touch screens a chip and its remove button take the tap in an invisible 40px box, while the visual size and the chip rows stay as they are.",
      "kit.comp.dataNote": "The live dot is brand cyan because it shows live state; lime is reserved for increase.",
      "kit.comp.badges": "Badges and avatars",
      "kit.comp.badgesNote": "A decision waiting on a person (such as Pending) is neutral; amber is for warnings only.",
      "kit.comp.cards": "Cards and bento tiles",
      "kit.comp.cardsNote": "Three flat tiers, interactive cards, softly tinted tiles and solid fills for highlighted bento tiles.",
      "kit.comp.table": "Table",
      "kit.comp.tableNote": "Sticky header, click a column heading to sort, numbers right-aligned in mono.",
      "kit.comp.list": "List",
      "kit.comp.layers": "Menus, popovers, tooltips, dialogs, toasts",
      "kit.comp.layersNote": "Floating layers use glass. The panel on the right is a static menu, shown for its styling.",
      "kit.comp.feedback": "Feedback",
      "kit.comp.data": "Data display",
      "kit.comp.nav": "Navigation",
      "kit.btn.primary": "Primary",
      "kit.btn.secondary": "Secondary",
      "kit.btn.ghost": "Ghost",
      "kit.btn.danger": "Danger",
      "kit.btn.dangerGhost": "Revoke key",
      "kit.btn.link": "Link style",
      "kit.btn.save": "Save repository",
      "kit.btn.small": "Small",
      "kit.btn.medium": "Medium",
      "kit.btn.large": "Large",
      "kit.btn.refresh": "Refresh",
      "kit.btn.more": "More actions",
      "kit.btn.copy": "Copy",
      "kit.btn.github": "Continue with GitHub",
      "kit.btn.google": "Continue with Google",
      "kit.period.day": "Day",
      "kit.period.week": "Week",
      "kit.period.month": "Month",
      "kit.state.default": "Default",
      "kit.state.hover": "Hover",
      "kit.state.focus": "Focus",
      "kit.state.disabled": "Disabled",
      "kit.state.loading": "Loading",
      "kit.state.mixed": "Partly selected",
      "kit.state.hoverSecondary": "Secondary, hover",
      "kit.state.disabledSecondary": "Secondary, disabled",
      "kit.form.name": "Display name",
      "kit.form.nameHelp": "Shown on your public collections.",
      "kit.form.search": "Find a repository",
      "kit.form.searchPlaceholder": "For example: ollama, uv, aspire",
      "kit.form.feedUrl": "RSS address",
      "kit.form.feedError": "Private and localhost addresses are not accepted. Use a public https URL.",
      "kit.form.email": "Email",
      "kit.form.emailHelp": "Change your email with your sign-in provider.",
      "kit.form.language": "Interface language",
      "kit.form.focused": "Typing",
      "kit.form.apiKey": "API key",
      "kit.form.apiKeyHelp": "The full key is shown once, when it is created.",
      "kit.form.note": "Note",
      "kit.form.notePlaceholder": "Why do you follow this repository?",
      "kit.form.collectionName": "Collection name",
      "kit.check.releases": "Tell me when a saved repository ships a release",
      "kit.check.digest": "Receive the daily digest",
      "kit.check.digestHelp": "Sent at 07:00 Vietnam time.",
      "kit.check.period": "Period",
      "kit.switch.personal": "Personalise rankings",
      "kit.switch.personalHelp": "Needs separate consent; withdraw any time and the data is deleted.",
      "kit.switch.email": "Email notifications",
      "kit.seg.view": "View",
      "kit.seg.grid": "Grid",
      "kit.seg.list": "List",
      "kit.tabs.label": "News sources",
      "kit.tabs.all": "All",
      "kit.chip.plain": "Not selected",
      "kit.chip.selected": "Selected",
      "kit.chip.small": "Small",
      "kit.chip.removed": "Removed the {label} filter",
      "kit.chip.hitArea": "40px touch box (dashed here for illustration only)",
      "kit.chip.hitAreaSmall": "Small chip, same touch box",
      "kit.chip.sourceSelected": "Chip with a category colour: the colour stays in the dot; selected is still the cyan wash, cyan hairline and check",
      "kit.badge.neutral": "Neutral",
      "kit.badge.new": "New",
      "kit.badge.approved": "Approved",
      "kit.badge.failing": "Failing",
      "kit.badge.pending": "Pending",
      "kit.badge.info": "Beta",
      "kit.badge.outline": "Outline",
      "kit.card.tier1": "Surface 1",
      "kit.card.tier2": "Surface 2",
      "kit.card.tier3": "Surface 3",
      "kit.card.interactive": "Interactive",
      "kit.card.selected": "Selected",
      "kit.card.hover": "Hover",
      "kit.card.tint": "Soft tint",
      "kit.card.fill": "Solid fill",
      "kit.card.caption": "stars in 7 days",
      "kit.unit.stars": "{n} stars",
      "kit.table.caption": "Fastest-growing repositories, sample data",
      "kit.layer.menu": "Open menu",
      "kit.layer.menuHeading": "Repository",
      "kit.layer.openRepo": "Open repository",
      "kit.layer.save": "Save repository",
      "kit.layer.addCollection": "Add to a collection",
      "kit.layer.watch": "Watch releases",
      "kit.layer.disabled": "Admins only",
      "kit.layer.hide": "Hide from my feed",
      "kit.layer.picked": "Picked a menu item",
      "kit.layer.popover": "Open popover",
      "kit.layer.popTitle": "Alerts for this repository",
      "kit.layer.popText": "Hear about it when it enters the top 10 or ships a release.",
      "kit.layer.tooltipText": "Tooltips show on hover or keyboard focus",
      "kit.layer.tooltipTarget": "Hover here",
      "kit.layer.dialog": "Open dialog",
      "kit.layer.dialogTitle": "Rename collection",
      "kit.layer.dialogText": "The new name shows on all your devices right away.",
      "kit.layer.saved": "Collection saved",
      "kit.layer.confirm": "Revoke key",
      "kit.layer.confirmTitle": "Revoke the “Homelab dashboard” key?",
      "kit.layer.confirmText": "Every request with this key is refused from now on. You can create a new key at any time.",
      "kit.layer.confirmAction": "Revoke",
      "kit.layer.revoked": "Key revoked",
      "kit.layer.restored": "Restored",
      "kit.layer.sheet": "Open sheet",
      "kit.layer.sheetTitle": "Filters",
      "kit.layer.sheetText": "On phones the sheet rises from the bottom edge; on desktop it slides in from the right.",
      "kit.layer.clear": "Clear filters",
      "kit.layer.apply": "Apply",
      "kit.toast.neutral": "Toast",
      "kit.toast.pos": "Success",
      "kit.toast.warn": "Warning",
      "kit.toast.neg": "Error",
      "kit.toast.undo": "With undo",
      "kit.toast.neutralText": "Link copied",
      "kit.toast.posText": "Repository saved to your list",
      "kit.toast.warnText": "API key used 92% of its daily quota",
      "kit.toast.negText": "Could not load the RSS source. Try again in a few minutes.",
      "kit.toast.undoText": "Removed the repository from the collection",
      "kit.banner.infoTitle": "Your 23 Nov digest is ready",
      "kit.banner.infoText": "12 stories, 5 standout repositories and 3 releases.",
      "kit.banner.infoAction": "Read the digest",
      "kit.banner.posTitle": "Personalisation is on",
      "kit.banner.posText": "You can withdraw it under Privacy at any time.",
      "kit.banner.warnTitle": "Your OpenAI key was rejected",
      "kit.banner.warnText": "The provider returned 401. AI features are off until you update the key.",
      "kit.banner.warnAction": "Update the key",
      "kit.banner.later": "Later",
      "kit.banner.negTitle": "The “Góc .NET” source failed 14 times in a row",
      "kit.banner.negText": "The last attempt returned HTTP 503. Fetching is paused.",
      "kit.banner.neutralText": "Every figure on this page is sample data.",
      "kit.empty.title": "No saved repositories yet",
      "kit.empty.text": "Save repositories from the rankings to follow their star growth and releases here.",
      "kit.empty.action": "Browse rankings",
      "kit.empty.secondary": "Find a repository",
      "kit.progress.label": "Ingestion progress",
      "kit.progress.indeterminate": "Indeterminate",
      "kit.progress.spinner": "Spinners only inside buttons or very small spots; content uses skeletons.",
      "kit.stat.tracked": "Tracked repositories",
      "kit.stat.trackedMeta": "Snapshot at 06:00",
      "kit.stat.stars": "Stars gained today",
      "kit.stat.vsYesterday": "Against yesterday",
      "kit.stat.errors": "Ingestion error rate",
      "kit.stat.last24h": "Last 24 hours",
      "kit.stat.lag": "Outbox lag",
      "kit.stat.now": "Right now",
      "kit.code.inline": "Inline code:",
      "kit.code.label": "API call example",
      "kit.nav.pageInfo": "{from}–{to} of {total} repositories",
      "kit.charts.title": "Charts",
      "kit.charts.desc": "Token-driven SVG that resizes to its container, with a crosshair for pointer, touch and keyboard, plus a hidden data table for screen readers.",
      "kit.charts.sparkSub": "Sparklines",
      "kit.charts.sparkNote": "Only beside a real number, never in place of content.",
      "kit.charts.areaSub": "Multi-series area",
      "kit.charts.areaNote": "Direct labels at the line ends when there is room; phones use the legend.",
      "kit.charts.areaTitle": "Stars gained per day, this week's top 3 repositories",
      "kit.charts.lagSub": "One hourly series",
      "kit.charts.lagTitle": "Outbox lag over 24 hours",
      "kit.charts.lagSeries": "Outbox lag",
      "kit.charts.barsSub": "Horizontal bars",
      "kit.charts.barsTitle": "Stars gained this week by language",
      "kit.charts.vbarsSub": "Vertical bars",
      "kit.charts.vbarsTitle": "Stories in the last 7 digests",
      "kit.charts.donutSub": "Donut",
      "kit.charts.donutTitle": "Today's stories by source",
      "kit.charts.donutCenter": "stories",
      "kit.charts.heatSub": "Calendar heatmap",
      "kit.charts.heatTitle": "Stars gained per day for ollama/ollama, 90 days",
      "kit.charts.heatNote": "Left and right arrows move by week, up and down by day."
    }
  });
})();
