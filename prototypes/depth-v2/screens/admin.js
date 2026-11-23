/*
 * Admin area: #admin, #admin-sources, #admin-moderation, #admin-digests,
 * #admin-users, #admin-ingestion, #admin-api, #admin-audit.
 * Layout "admin", access "admin" (the foundation shows 403 to everyone else).
 *
 * Everything here runs on SAMPLE DATA: AVX (data-extra.js) is cloned into an
 * in-memory admin state when this file loads, and the extra sample records
 * below (dead letters, licence notes, fetch attempts and responses of failing
 * sources, duplicate originals, test-fetch titles, digest draft) are invented
 * for the prototype. Every destructive or permission-changing action appends
 * an entry to the in-memory audit log that #admin-audit shows.
 *
 * The foundation may load this file late (only for the admin role), after the
 * first route has rendered. Strings are added before routes register, and a
 * second load of the file is ignored.
 *
 * Colour: admin views colour status only (critical, warning, ok, neutral),
 * always paired with an icon shape and a word. The moderation queue is the one
 * exception: its dimension is the source, so sources carry their hue there.
 *
 * Review states: add ?state=loading, ?state=error or ?state=empty to any admin
 * route to force that state (for example #admin-sources?state=error).
 */
(function () {
  "use strict";
  const A = window.AVApp;
  if (!A) return;
  if (window.__avAdminModule) return;
  window.__avAdminModule = true;
  const AV = window.AV || {};
  const AVX = window.AVX || {};
  const h = A.h, ui = A.ui, fmt = A.fmt, charts = A.charts, t = A.t;
  const doc = document;
  function T(key, vars) { return t("adm." + key, vars); }
  // Count messages: picks key.one or key.other with the locale's plural rules.
  const pluralRules = {};
  function TN(key, n, vars) {
    const loc = A.locale === "en" ? "en" : "vi";
    const pr = pluralRules[loc] || (pluralRules[loc] = new Intl.PluralRules(loc === "vi" ? "vi-VN" : "en-US"));
    return T(key + (pr.select(n) === "one" ? ".one" : ".other"), Object.assign({}, vars, { n: fmt.number(n) }));
  }
  function clone(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }
  function now() { return A.now(); }
  function me() { return A.session.user || (AVX.sessionUsers && AVX.sessionUsers.admin) || { id: "u-02" }; }
  function userById(id) { return AVX.userById ? AVX.userById(id) : null; }
  function findUser(id) { return S.users.find(function (u) { return u.id === id; }) || userById(id); }
  function minutesAgoIso(m) { return new Date(now().getTime() - m * 60000).toISOString(); }
  // Feature-detected foundation APIs: the module works before and after they exist.
  function singleKeys() {
    const sc = A.shortcuts;
    return !(sc && typeof sc.singleKey === "function") || sc.singleKey() !== false;
  }
  // True while a "g" sequence waits for its second key or that key is being dispatched: the
  // key belongs to the sequence, so screen keys stand aside.
  function sequencePending() {
    const sc = A.shortcuts;
    return !!(sc && typeof sc.pending === "function" && sc.pending());
  }
  const SAMPLE_IP = "203.0.113.7"; // documentation range, sample only
  const LOAD_MS = 420;

  /* ================= In-memory admin state (sample) ================= */
  // Licence notes for sources that are already approved (sample text).
  const LICENCE_NOTES = {
    "src-viblo": "Điều khoản cho phép trích tiêu đề và đoạn mở đầu, kèm liên kết gốc. Kiểm tra 02/2026.",
    "src-tapchi": "Tác giả đồng ý qua email cho trích đoạn ngắn và ảnh xem trước. Kiểm tra 03/2026.",
    "src-devopsvn": "Giấy phép CC BY 4.0 trên trang giới thiệu. Kiểm tra 04/2026.",
    "src-gocdotnet": "Điều khoản cho phép trích tiêu đề và liên kết. Kiểm tra 05/2026.",
    "src-systems": "Terms allow headline and summary syndication with a link back. Checked 06/2026.",
    "src-fenotes": "Author permits excerpts up to 300 characters with attribution. Checked 06/2026.",
    "src-cnj": "Published under CC BY 4.0. Checked 07/2026.",
    "src-dataeng": "Terms allow titles and links only, no images. Checked 07/2026.",
    "src-secbulletin": "Feed licence permits redistribution of summaries. Checked 08/2026."
  };
  // Fetch history of the failing sources (sample). lastFetch in AVX is the last SUCCESSFUL fetch;
  // these add the last attempt, the first failure of the current run, the next scheduled retry
  // and the start of the last response. A transient failure recovers on the next retry.
  const FETCH_SAMPLES = {
    "src-gocdotnet": { firstFailedMin: 520, lastAttemptMin: 7, nextRetryMin: 23, backoffMin: 30, transient: true,
      response: "HTTP/1.1 503 Service Unavailable\nRetry-After: 1800\nContent-Type: text/html; charset=utf-8\n\n<html><head><title>503 Service Temporarily Unavailable</title></head>" },
    "src-dataeng": { firstFailedMin: 1780, lastAttemptMin: 18, nextRetryMin: 42, backoffMin: 60, transient: false,
      response: "HTTP/1.1 200 OK\nContent-Type: application/rss+xml\n\nline 214: <title>Kafka & Flink: Q&A with the maintainers</title>\nerror: unescaped \"&\" in element text" }
  };
  // Flagged duplicates and the feed item each one repeats (sample). A copy always arrives after
  // its original: afterMin fixes the gap, and the note (in the item's language) names that gap.
  const DUPLICATES = {
    "mod-01": { of: "n1" },
    "mod-10": { of: "n2", afterMin: 17, note: "Đăng lại bài đã có trong luồng tin, {n} phút sau bản gốc, từ một địa chỉ khác." }
  };
  // In the sample data's own form (Vietnam time, +07:00), so string order stays time order.
  function localIso(ms) { return new Date(ms + 7 * 3600000).toISOString().replace(/\.\d{3}Z$/, "+07:00"); }
  function duplicateFields(m) {
    const d = DUPLICATES[m.id];
    const n = d ? newsById(d.of) : null;
    if (!n) return { originalId: null, originalAt: null };
    // The original's time is fixed when the module loads, so the gap holds however long the page stays open.
    const origMs = now().getTime() - (n.minutesAgo || 0) * 60000;
    const out = { originalId: n.id, originalAt: localIso(origMs) };
    if (d.afterMin != null || new Date(m.flaggedAt).getTime() <= origMs) {
      out.flaggedAt = localIso(origMs + (d.afterMin != null ? d.afterMin : 1) * 60000);
    }
    if (d.note) out.excerpt = d.note.replace("{n}", String(d.afterMin));
    return out;
  }
  function minutesAheadIso(m) { return new Date(now().getTime() + m * 60000).toISOString(); }
  const S = {
    sources: clone(AVX.sources || []).map(function (s) {
      const f = FETCH_SAMPLES[s.id];
      return Object.assign(s, {
        licence: LICENCE_NOTES[s.id] || "",
        lastAttempt: f ? minutesAgoIso(f.lastAttemptMin) : s.lastFetch,
        firstFailedAt: f ? minutesAgoIso(f.firstFailedMin) : null,
        nextRetryAt: f ? minutesAheadIso(f.nextRetryMin) : null,
        backoffMin: f ? f.backoffMin : 30,
        transient: f ? f.transient : null,
        response: f ? f.response : null
      });
    }),
    moderation: clone(AVX.moderation || []).map(function (m) { return Object.assign(m, { state: "open", hideReason: m.reason }, duplicateFields(m)); }),
    users: clone(AVX.users || []),
    keys: clone((AVX.quota && AVX.quota.byKey) || []).map(function (k) { return Object.assign(k, { baseLimit: k.limitPerDay }); }),
    audit: clone(AVX.audit || []),
    deadLetters: [
      { id: "dl-01", msgId: "0193e2a1-7c4f-7b10-9a2e-4f1c8d2b6a01", type: "ingestion.v1.NewsItemFetched", source: "Data Engineering Digest", error: "Feed XML could not be parsed at line 214", attempts: 5, firstFailed: minutesAgoIso(60 * 30), retry: "fail" },
      { id: "dl-02", msgId: "0193e3c8-11d2-7a44-8b0e-6c2f9e1a7d02", type: "ingestion.v1.StarSnapshotTaken", source: "GitHub daily", error: "Consumer timed out after 30 s", attempts: 3, firstFailed: minutesAgoIso(60 * 9), retry: "ok" },
      { id: "dl-03", msgId: "0193e3c8-5f90-7c18-a3d1-0b7e4c2f9a03", type: "ingestion.v1.ReleasePublished", source: "GitHub Releases", error: "Field published_at is not a valid timestamp", attempts: 5, firstFailed: minutesAgoIso(60 * 8 + 40), retry: "fail" },
      { id: "dl-04", msgId: "0193e4a0-2b6e-7f03-9c55-8d1a3e6b0c04", type: "ingestion.v1.NewsItemFetched", source: "Góc .NET", error: "Source returned HTTP 503", attempts: 4, firstFailed: minutesAgoIso(60 * 6), retry: "ok" },
      { id: "dl-05", msgId: "0193e3c9-9a17-7e62-b4f8-2c5d0a9e1f05", type: "ingestion.v1.StarSnapshotTaken", source: "GitHub hourly", error: "Connection to RabbitMQ was closed by the broker", attempts: 2, firstFailed: minutesAgoIso(60 * 8 + 55), retry: "ok" }
    ],
    live: Object.assign({ outboxLagSeconds: 1.8, queueDepth: 96, consumerRate: 51.4, errorRatePercent: 0.21 }, AVX.ingestion && AVX.ingestion.current),
    ticks: { outboxLagSeconds: [], queueDepth: [], consumerRate: [], errorRatePercent: [] },
    digest: null,
    pastDigests: clone(AVX.digests || []),
    jobs: clone((AVX.ingestion && AVX.ingestion.jobs) || [])
  };

  // Keep the live readings current while the app is open, on any route.
  if (A.live && A.live.on) {
    A.live.on("ingestion-tick", function (ev) {
      Object.keys(S.ticks).forEach(function (k) {
        if (ev[k] == null) return;
        S.live[k] = ev[k];
        S.ticks[k].push(ev[k]);
        if (S.ticks[k].length > 24) S.ticks[k].shift();
      });
    });
  }

  /* ================= Status vocabulary: icon shape plus a word, never colour alone ================= */
  // Four colours of status: critical (neg), warning (warn), ok (pos) and neutral (no tone).
  const TONES = {
    ok: { tone: "pos", icon: "check-circle" },
    recovered: { tone: null, icon: "history" },
    pending: { tone: null, icon: "clock" },
    warn: { tone: "warn", icon: "alert-triangle" },
    fail: { tone: "neg", icon: "alert-circle" },
    blocked: { tone: "neg", icon: "ban" },
    off: { tone: null, icon: "minus" },
    revoked: { tone: null, icon: "x-circle" }
  };
  function statusBadge(kind, label) {
    const s = TONES[kind] || TONES.off;
    const b = ui.badge(label, s.tone, { icon: s.icon });
    b.classList.add("adm-status");
    return b;
  }
  const SOURCE_STATUS = { approved: "ok", pending: "pending", failing: "fail", disabled: "off" };
  function sourceBadge(s) { return statusBadge(SOURCE_STATUS[s.status] || "off", T("src.status." + s.status)); }

  // Health thresholds for the pipeline readings. "low" metrics are worse when they fall.
  // Chart and sparkline colours follow these levels, never the series index.
  const METRICS = [
    { key: "outboxLagSeconds", series: "outboxLagSeconds", warn: 5, alert: 15, low: false, unit: "second" },
    { key: "queueDepth", series: "queueDepth", warn: 500, alert: 1500, low: false, unit: null },
    { key: "consumerRate", series: "consumerRate", warn: 25, alert: 12, low: true, unit: null },
    { key: "errorRatePercent", series: "errorRatePercent", warn: 1, alert: 3, low: false, unit: "percent" }
  ];
  function metricLevel(m, v) {
    if (m.low) return v <= m.alert ? "fail" : v <= m.warn ? "warn" : "ok";
    return v >= m.alert ? "fail" : v >= m.warn ? "warn" : "ok";
  }
  // "recovered" is ok now after a breach in the last 24 hours; it ranks with ok for the verdict.
  const LEVEL_RANK = { ok: 0, recovered: 0, warn: 1, fail: 2 };
  function worstLevel(levels) {
    let worst = "ok";
    levels.forEach(function (l) { if (LEVEL_RANK[l] > LEVEL_RANK[worst] || (l === "recovered" && worst === "ok")) worst = l; });
    return worst;
  }
  function levelColor(level) { return level === "fail" ? "var(--neg)" : level === "warn" ? "var(--warn)" : "var(--fg-3)"; }
  function ingestionTime(i) { const hrs = (AVX.ingestion && AVX.ingestion.hours) || []; return hrs[i] ? fmt.date(hrs[i], "time") : ""; }
  // One reading of a metric: the live value, its level now, and the worst point of the last 24 hours.
  function metricState(m) {
    const v = S.live[m.key];
    const level = metricLevel(m, v);
    const series = (AVX.ingestion && AVX.ingestion[m.series]) || [];
    let peakIdx = -1;
    series.forEach(function (x, i) { if (peakIdx < 0 || (m.low ? x < series[peakIdx] : x > series[peakIdx])) peakIdx = i; });
    const peak = peakIdx >= 0 ? series[peakIdx] : v;
    const peakLevel = peakIdx >= 0 ? metricLevel(m, peak) : "ok";
    return { m: m, value: v, level: level === "ok" && peakLevel !== "ok" ? "recovered" : level, peak: peak, peakIdx: peakIdx, peakLevel: peakLevel };
  }
  /* The ONE health model. The overview verdict, its attention list and its health panel, and the
     ingestion pipeline all read from it, so they cannot disagree. */
  function health() {
    const failing = S.sources.filter(function (s) { return s.status === "failing"; });
    const fetching = S.sources.filter(function (s) { return s.status === "failing" || s.status === "approved"; });
    const badJobs = S.jobs.filter(function (j) { return j.status !== "ok"; });
    const metrics = METRICS.map(metricState);
    const byKey = {};
    metrics.forEach(function (x) { byKey[x.m.key] = x; });
    const checks = {
      sources: { key: "sources", level: failing.length ? "fail" : "ok", failing: failing, fetching: fetching,
        lastOk: failing.map(function (s) { return s.lastFetch; }).filter(Boolean).sort()[0] || null,
        lastTry: failing.map(function (s) { return s.lastAttempt; }).filter(Boolean).sort().pop() || null },
      jobs: { key: "jobs", level: badJobs.length ? "warn" : "ok", bad: badJobs, total: S.jobs.length },
      dead: { key: "dead", level: S.deadLetters.length ? "warn" : "ok", n: S.deadLetters.length,
        oldest: S.deadLetters.map(function (d) { return d.firstFailed; }).sort()[0] || null }
    };
    const levels = [checks.sources.level, checks.jobs.level, checks.dead.level].concat(metrics.map(function (x) { return x.level; }));
    return { checks: checks, metrics: metrics, byKey: byKey, level: worstLevel(levels),
      recovered: metrics.filter(function (x) { return x.level === "recovered"; }) };
  }
  function metricValue(m, v) {
    if (m.key === "outboxLagSeconds") return fmt.unit(v, "second");
    if (m.key === "errorRatePercent") return fmt.percent(v, { digits: 2 });
    if (m.key === "consumerRate") return T("metric.rateValue", { n: fmt.number(v, { maximumFractionDigits: 1 }) });
    return fmt.number(Math.round(v));
  }
  function levelBadge(level) { return statusBadge(level, T("level." + level)); }

  /* ================= Audit log writer ================= */
  let auditSeq = 0;
  function logAudit(e) {
    const entry = {
      id: "au-s" + String(++auditSeq).padStart(3, "0"),
      at: now().toISOString(),
      actorId: me().id,
      action: e.action,
      target: e.target,
      result: e.result || "success",
      ip: SAMPLE_IP,
      before: e.before || null,
      after: e.after || null,
      reason: e.reason || null,
      fresh: true
    };
    S.audit.unshift(entry);
    return entry;
  }

  /* ================= Small DOM helpers ================= */
  function page(o) {
    return h("div", { class: "page adm" + (o.cls ? " " + o.cls : "") },
      h("header", { class: "page-header adm-head" },
        h("div", { class: "page-header__text" },
          h("h1", { class: "t-h1" }, o.title),
          o.lead || null),
        o.actions && o.actions.length ? h("div", { class: "page-header__actions" }, o.actions) : null),
      o.body);
  }
  function section(o) {
    const id = "adm-s-" + o.id;
    return h("section", { class: "adm-section" + (o.cls ? " " + o.cls : ""), "aria-labelledby": id, id: o.anchor || null },
      h("div", { class: "adm-section__head" },
        h("div", { class: "adm-section__titles" },
          h("h2", { class: "t-h4", id: id }, o.title),
          o.sub ? h("p", { class: "t-sm t-muted" }, o.sub) : null),
        o.end || null),
      o.body);
  }
  function panel(o) {
    const id = "adm-p-" + o.id;
    return h("section", { class: "card adm-panel" + (o.cls ? " " + o.cls : ""), "aria-labelledby": id },
      h("div", { class: "card__header" },
        h("div", { class: "adm-panel__titles" },
          h("h2", { class: "card__title", id: id }, o.title),
          o.sub ? h("p", { class: "card__subtitle" }, o.sub) : null),
        o.end || null),
      h("div", { class: "card__body" + (o.flush ? " adm-flush" : "") }, o.body));
  }
  function announcer() { return h("div", { class: "sr-only", "aria-live": "polite", "aria-atomic": "true" }); }
  function say(el, text) {
    if (!el) return;
    el.textContent = "";
    setTimeout(function () { el.textContent = text; }, 40);
  }
  function searchInput(o) {
    const input = h("input", { class: "input", type: "search", placeholder: o.placeholder, "aria-label": o.label, value: o.value || "", autocomplete: "off", spellcheck: "false" });
    input.addEventListener("input", function () { o.onInput(input.value); });
    return h("span", { class: "input-wrap adm-search" }, ui.icon("search", 16), input);
  }
  function labelled(labelText, control) {
    return h("label", { class: "adm-filter" }, h("span", { class: "adm-filter__label" }, labelText), control);
  }
  function checkbox(o) {
    const c = h("input", { type: "checkbox", class: "checkbox", "aria-label": o.text ? null : o.label, "data-focus-key": o.fk || null });
    c.checked = !!o.checked;
    if (o.indeterminate) c.indeterminate = true;
    c.addEventListener("change", function () { o.onChange(c.checked); });
    // With visible text the whole label row is the target.
    if (o.text) return h("label", { class: "check adm-check" }, c, h("span", { class: "check__label" }, o.text));
    // The label widens the hit area to the 40px touch minimum without growing the box.
    return h("label", { class: "adm-hit" }, c);
  }
  function esc(v) { return window.CSS && CSS.escape ? CSS.escape(v) : v; }
  function refocus(fk) {
    if (!fk) return;
    requestAnimationFrame(function () {
      const el = doc.querySelector('[data-focus-key="' + esc(fk) + '"]');
      if (el && el.focus && !el.disabled) el.focus({ preventScroll: true });
    });
  }
  function firstFocusable(root) {
    return root ? root.querySelector("button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex='0']") : null;
  }
  // Rebuild a region without dropping focus to <body>. Uses the foundation's AVApp.ui.keepFocus
  // (matched by data-focus-key) when present. If the focused control no longer exists, focus
  // goes to the fallback, or to the first control in the region.
  function keepFocus(root, fn, fallback) {
    const a = doc.activeElement;
    const inside = !!(a && a !== doc.body && root && root.contains(a));
    if (A.ui && typeof A.ui.keepFocus === "function") A.ui.keepFocus(fn);
    else {
      const holder = inside && a.closest ? a.closest("[data-focus-key]") : null;
      const key = holder ? holder.getAttribute("data-focus-key") : null;
      fn();
      if (key) {
        const el = root.querySelector('[data-focus-key="' + esc(key) + '"]');
        if (el && !el.disabled) el.focus({ preventScroll: true });
      }
    }
    const cur = doc.activeElement;
    if (inside && (!cur || cur === doc.body || !cur.isConnected)) {
      const f = (typeof fallback === "function" ? fallback() : fallback) || firstFocusable(root);
      if (f && f.focus) f.focus({ preventScroll: true });
    }
  }
  function sortHeader(o) {
    const dir = o.state.sort === o.key ? o.state.dir : null;
    return h("th", { scope: "col", class: o.num ? "num" : null, "aria-sort": dir || "none" },
      h("button", { type: "button", class: "th-sort", "data-focus-key": "sort-" + o.key, onClick: function () {
        if (o.state.sort === o.key) o.state.dir = o.state.dir === "ascending" ? "descending" : "ascending";
        else { o.state.sort = o.key; o.state.dir = o.firstDir || "ascending"; }
        o.onSort();
      } }, o.label, ui.icon(dir === "ascending" ? "arrow-up" : dir === "descending" ? "arrow-down" : "chevrons-up-down", 13)));
  }
  function setFieldError(fieldEl, input, msg) {
    let err = fieldEl.querySelector(".field__error");
    const errId = input.id + "-err";
    const ids = (input.getAttribute("aria-describedby") || "").split(" ").filter(function (x) { return x && x !== errId; });
    if (!msg) {
      if (err) err.remove();
      input.removeAttribute("aria-invalid");
      if (ids.length) input.setAttribute("aria-describedby", ids.join(" ")); else input.removeAttribute("aria-describedby");
      return;
    }
    if (!err) {
      err = h("div", { class: "field__error", id: errId, role: "alert" }, ui.icon("alert-circle", 14), h("span"));
      fieldEl.appendChild(err);
    }
    err.lastChild.textContent = msg;
    input.setAttribute("aria-invalid", "true");
    ids.push(errId);
    input.setAttribute("aria-describedby", ids.join(" "));
  }
  // A confirm dialog that records a required reason. Resolves to the reason or null.
  function confirmWithReason(o) {
    const ta = h("textarea", { class: "textarea", rows: "3", maxlength: "300", placeholder: o.placeholder || T("reason.placeholder") });
    const fieldEl = ui.field({ label: T("reason.label"), input: ta, help: T("reason.help"), required: true });
    let reason = null;
    const body = h("div", { class: "stack", style: { "--gap": "var(--sp-4)" } },
      typeof o.message === "string" ? h("p", null, o.message) : o.message, fieldEl);
    ta.addEventListener("input", function () { if (ta.value.trim().length >= 4) setFieldError(fieldEl, ta, null); });
    return ui.dialog({
      title: o.title,
      body: body,
      actions: [
        { label: t("ui.cancel"), value: null, variant: "secondary" },
        { label: o.confirmLabel, value: "ok", variant: o.tone === "danger" ? "danger" : "primary", run: function () {
          const v = ta.value.trim();
          if (v.length < 4) { setFieldError(fieldEl, ta, T("reason.required")); ta.focus(); return false; }
          reason = v;
          return true;
        } }
      ]
    }).then(function (v) { return v === "ok" ? reason : null; });
  }
  function emptyCard(o) {
    return h("div", { class: "adm-empty" }, ui.empty(Object.assign({ headingLevel: "h3" }, o)));
  }

  /* Admin tables never hide a row's status or its action off to the side. Phones (below 640px)
     always show a list of cards; wider screens show the table, and fall back to cards wherever
     the table would not fit its column (a narrow window beside the full sidebar, a longer
     translation, enlarged text or text spacing). The table returns once the column is wide enough
     again. A card and its table row share data-focus-key values, so focus survives a switch. */
  const PHONE_MQ = "(max-width: 639px)";
  function isPhone() { return !!(window.matchMedia && window.matchMedia(PHONE_MQ).matches); }
  function tableLayout(ctx, host, repaint) {
    let need = 0, cards = false, probeW = 0, frame = 0;
    // A hidden sample of text beside the host. Its width follows the text size and any text
    // spacing, so enlarging text without a width change still re-measures the fit.
    const probe = h("span", { class: "adm-fit-probe", "aria-hidden": "true" }, "Mm Mm Mm");
    function overflowing() {
      const wrap = host.querySelector(".table-wrap");
      return !!wrap && wrap.scrollWidth > wrap.clientWidth + 1;
    }
    // Runs a frame after a resize, so a repaint never happens inside the observer's own callback.
    function check() {
      frame = 0;
      if (!host.isConnected) return;
      if (!probe.isConnected && host.parentNode) host.after(probe);
      const w = host.clientWidth;
      if (!w) return;
      const pw = probe.isConnected ? probe.getBoundingClientRect().width : 0;
      // The width the table needed was measured with other text metrics: measure again.
      if (pw && probeW && Math.abs(pw - probeW) > 0.5) need = 0;
      if (pw) probeW = pw;
      const want = isPhone() || (need > 0 && w < need);
      if (want !== cards || (!cards && overflowing())) repaint();
    }
    const layout = {
      // Decide before painting: cards on phones and below the width the table last needed.
      useCards: function () { cards = isPhone() || (need > 0 && host.clientWidth < need); return cards; },
      // Check after painting the table: if it overflows, note the width it needs; the caller paints cards.
      overflows: function () {
        if (!overflowing()) return false;
        const wrap = host.querySelector(".table-wrap");
        need = host.clientWidth + (wrap.scrollWidth - wrap.clientWidth);
        cards = true;
        return true;
      },
      isCards: function () { return cards; }
    };
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(function () {
        if (!frame) frame = requestAnimationFrame(check);
      });
      ro.observe(host);
      ro.observe(probe);
      if (ctx.observe) ctx.observe(ro);
      ctx.cleanup(function () { ro.disconnect(); cancelAnimationFrame(frame); probe.remove(); });
    }
    return layout;
  }
  // One row as a card. Header: selection, the identity and the row menu, then the status word and
  // the primary action. Body: anything the identity needs (a URL, chips), the remaining columns
  // as labelled facts, and a footer (a failing source's diagnostics).
  function rowCard(o) {
    return h("li", { class: "adm-card" + (o.selected ? " is-selected" : "") + (o.cls ? " " + o.cls : ""), "data-id": o.id },
      h("div", { class: "adm-card__head" + (o.check ? " has-check" : "") },
        o.check ? h("div", { class: "adm-card__check" }, o.check) : null,
        h("div", { class: "adm-card__title" }, o.title),
        o.menu ? h("div", { class: "adm-card__menu" }, o.menu) : null,
        o.status || o.action ? h("div", { class: "adm-card__state" }, o.status || null, o.action ? h("div", { class: "adm-card__action" }, o.action) : null) : null),
      o.body || null,
      o.facts && o.facts.length ? h("dl", { class: "adm-card__facts" }, o.facts.map(function (f) {
        return h("div", { class: f.wide ? "adm-card__wide" : null }, h("dt", null, f.label), h("dd", null, f.value));
      })) : null,
      o.foot || null);
  }
  function cardList(label, cards) { return h("ul", { class: "adm-cards", role: "list", "aria-label": label }, cards); }
  // Cards have no sortable column headers: the same sort state is offered as one select.
  function sortSelect(o) {
    const wrap = ui.select({ size: "sm", label: T("sort.label"), value: o.state.sort + ":" + o.state.dir,
      options: o.options.map(function (op) { return { value: op[0] + ":" + op[1], label: T(o.prefix + op[0] + "." + op[1]) }; }),
      onChange: function (v) { const p = v.split(":"); o.state.sort = p[0]; o.state.dir = p[1]; o.onSort(); } });
    wrap.querySelector("select").setAttribute("data-focus-key", o.fk);
    wrap.classList.add("adm-sort");
    return wrap;
  }

  // First visit to a route shows a short skeleton (simulated fetch); later visits use the cached state.
  const visited = {};
  function gate(ctx, host, shape, build) {
    const forced = ctx.query.state;
    let timer = 0;
    // A reload started from inside the host (the error state's retry button) must not leave
    // focus on <body>: it returns to the page heading once the content is back.
    // ctx.focusHeading only moves focus while nothing else holds it, also on the first page load.
    function restoreFocus(hadFocus) {
      if (hadFocus) ctx.focusHeading();
    }
    function load(force) {
      clearTimeout(timer);
      const hadFocus = host.contains(doc.activeElement);
      if (forced === "loading") { ui.skeleton(host, shape); return; }
      if (visited[ctx.id] && !force && forced !== "error") { host.replaceChildren(); build(host, { empty: forced === "empty" }); return; }
      const done = ui.skeleton(host, shape);
      restoreFocus(hadFocus);
      timer = setTimeout(function () {
        visited[ctx.id] = true;
        done();
        if (forced === "error" && !force) {
          host.appendChild(h("div", { class: "card", role: "alert" }, ui.empty({
            icon: "alert-circle", headingLevel: "h2", title: T("state.errorTitle"), text: T("state.errorText"),
            actions: [ui.button({ label: T("state.retry"), icon: "refresh", variant: "primary", onClick: function () { load(true); } })]
          })));
          return;
        }
        build(host, { empty: forced === "empty" });
      }, LOAD_MS);
    }
    ctx.cleanup(function () { clearTimeout(timer); });
    load(false);
    return { reload: function () { load(true); } };
  }
  function liveFlash(el) {
    if (!el) return;
    el.classList.remove("adm-tick");
    void el.offsetWidth;
    el.classList.add("adm-tick");
  }
  function isDesktopSplit() { return window.matchMedia && window.matchMedia("(min-width: 1024px)").matches; }
  function actorName(id) { const u = findUser(id); return u ? u.name : T("audit.system"); }
  function userChip(id, size) {
    const u = findUser(id);
    if (!u) return h("span", { class: "adm-user" }, h("span", { class: "t-secondary" }, T("audit.system")));
    return h("span", { class: "adm-user" }, ui.avatar(u, size || "xs"), h("span", { class: "t-truncate" }, u.name));
  }
  function langBadge(lang) {
    return h("span", { class: "badge badge--outline adm-lang", title: t("lang." + lang) }, h("span", { "aria-hidden": "true" }, lang.toUpperCase()), h("span", { class: "sr-only" }, t("lang." + lang)));
  }
  // Topics are neutral in admin: text and a neutral dot, no hue.
  function topicChip(topic) {
    return h("span", { class: "chip chip--sm adm-topic" }, h("span", { class: "chip__dot", "aria-hidden": "true" }), h("span", null, t("topic." + topic)));
  }
  // Source hue: only in the moderation queue, where the source is the view's dimension.
  // Lime (2) and rose (4) mean change and success/danger, so they never mark a source.
  function sourceDot(source) {
    const c = A.colors && A.colors.source ? A.colors.source(source) : 0;
    return h("span", { class: "adm-src-dot" + (c && c !== 2 && c !== 4 ? " c-" + c : ""), "aria-hidden": "true" });
  }
  // Motion durations come from the tokens (they collapse under reduced motion).
  function dur(name, k) {
    const v = A.token(name) || "";
    const n = v.indexOf("ms") > -1 ? parseFloat(v) : parseFloat(v) * 1000;
    return (n || 0) * (k == null ? 1 : k);
  }
  function relMid(x) {
    const r = fmt.relative(x);
    return A.locale === "vi" ? r.charAt(0).toLocaleLowerCase("vi") + r.slice(1) : r;
  }
  function hostOf(url) { try { return new URL(url).host; } catch (e) { return url; } }

  /* ================= Overview: is anything wrong, and what needs me? ================= */
  // Attention severity. "info" items are decisions waiting for the admin and are shown neutral.
  const SEV = {
    fail: { icon: "alert-circle", rank: 0 },
    warn: { icon: "alert-triangle", rank: 1 },
    info: { icon: "info", rank: 2 }
  };
  function actionLabel(a) { return A.i18n.has("adm.act." + a) ? t("adm.act." + a) : a; }
  function ageMinutes(iso) { return Math.max(0, Math.round((now().getTime() - new Date(iso).getTime()) / 60000)); }
  // Review target for the moderation queue: an item older than this turns the backlog into a warning.
  const MOD_TARGET_HOURS = 24;
  function incidentTime(hm) {
    const inc = AVX.ingestion && AVX.ingestion.incident;
    return ingestionTime(inc ? inc.hourIndex : (hm.recovered[0] ? hm.recovered[0].peakIdx : -1));
  }
  // The review state ?state=empty shows a calm system: nothing failing and no incident in the window.
  function calmHealth() {
    const hm = health();
    hm.checks.sources = Object.assign({}, hm.checks.sources, { level: "ok", failing: [], lastOk: null, lastTry: null });
    hm.checks.jobs = Object.assign({}, hm.checks.jobs, { level: "ok", bad: [] });
    hm.checks.dead = Object.assign({}, hm.checks.dead, { level: "ok", n: 0, oldest: null });
    hm.metrics = hm.metrics.map(function (x) { return Object.assign({}, x, { level: metricLevel(x.m, x.value), peakLevel: "ok" }); });
    hm.byKey = {};
    hm.metrics.forEach(function (x) { hm.byKey[x.m.key] = x; });
    hm.recovered = [];
    hm.level = worstLevel(hm.metrics.map(function (x) { return x.level; }));
    return hm;
  }

  // Every health check that is not ok becomes an attention item with the same severity, so the
  // verdict, the attention list and the health panel always agree.
  function attentionItems() {
    const items = [];
    const hm = health();
    const src = hm.checks.sources;
    if (src.level !== "ok") {
      items.push({
        key: "failing", sev: "fail",
        title: TN("attn.failing.title", src.failing.length),
        detail: src.failing.map(function (s) { return T("attn.failing.item", { name: s.name, error: s.lastError || "", n: fmt.number(s.failures) }); }).join(" · "),
        meta: [src.lastOk ? T("attn.lastOk", { time: relMid(src.lastOk) }) : null, src.lastTry ? T("attn.lastTry", { time: relMid(src.lastTry) }) : null].filter(Boolean).join(" · ") || null,
        action: { label: T("attn.failing.action"), route: "admin-sources", query: { status: "failing" } }
      });
    }
    const jobs = hm.checks.jobs;
    if (jobs.level !== "ok") {
      items.push({
        key: "jobs", sev: jobs.level,
        title: TN("attn.jobs.title", jobs.bad.length),
        detail: jobs.bad.map(function (j) { return A.loc(j.name); }).join(", "),
        meta: T("attn.jobs.meta", { ok: jobs.total - jobs.bad.length, n: jobs.total }),
        action: { label: T("attn.metric.action"), route: "admin-ingestion" }
      });
    }
    hm.metrics.forEach(function (x) {
      if (x.level !== "warn" && x.level !== "fail") return;
      const m = x.m;
      items.push({
        key: "metric-" + m.key + "-" + x.level, sev: x.level,
        title: T("attn.metric.title", { metric: T("metric." + m.key), value: metricValue(m, x.value) }),
        detail: T("attn.metric.detail", { threshold: metricValue(m, x.level === "fail" ? m.alert : m.warn) }),
        meta: T("attn.liveNow"),
        action: { label: T("attn.metric.action"), route: "admin-ingestion" }
      });
    });
    const dead = hm.checks.dead;
    if (dead.level !== "ok") {
      items.push({
        key: "dead", sev: dead.level,
        title: TN("attn.dead.title", dead.n),
        detail: T("attn.dead.detail"),
        meta: dead.oldest ? T("attn.dead.oldest", { time: relMid(dead.oldest) }) : null,
        action: { label: T("attn.dead.action"), route: "admin-ingestion", query: { focus: "dead-letters" } }
      });
    }
    if (hm.recovered.length) {
      const inc = AVX.ingestion && AVX.ingestion.incident;
      items.push({
        key: "recovered", sev: "info",
        title: T("ing.incident.title", { time: incidentTime(hm) }),
        detail: inc ? A.loc(inc.summary) : null,
        meta: TN("attn.recovered.meta", hm.recovered.length),
        action: { label: T("attn.spike.action"), route: "admin-ingestion" }
      });
    }
    // A queue of waiting decisions is neutral, however long. It becomes a warning only when its
    // oldest item has waited past the review target, and the row names that target either way.
    const open = S.moderation.filter(function (m) { return m.state === "open"; });
    if (open.length) {
      const oldest = open.map(function (m) { return m.flaggedAt; }).sort()[0];
      const late = ageMinutes(oldest) > MOD_TARGET_HOURS * 60;
      items.push({
        key: "moderation", sev: late ? "warn" : "info",
        title: TN("attn.mod.title", open.length),
        detail: T("attn.mod.detail", { flagged: open.filter(function (m) { return m.status === "flagged"; }).length, proposals: open.filter(function (m) { return m.kind === "source"; }).length }),
        meta: T(late ? "attn.mod.oldestLate" : "attn.mod.oldest", { time: relMid(oldest), hours: fmt.number(MOD_TARGET_HOURS) }),
        action: { label: T("attn.mod.action"), route: "admin-moderation" }
      });
    }
    const pending = S.sources.filter(function (s) { return s.status === "pending"; });
    if (pending.length) {
      items.push({
        key: "pending", sev: "info",
        title: TN("attn.pending.title", pending.length),
        detail: pending.map(function (s) { return s.name; }).join(", "),
        meta: null,
        action: { label: T("attn.pending.action"), route: "admin-sources", query: { status: "pending" } }
      });
    }
    const d = digestState();
    if (d.status === "draft") {
      items.push({
        key: "digest", sev: "info",
        title: T("attn.digest.title", { date: fmt.date(d.day + "T12:00:00+07:00", "day") }),
        detail: TN("attn.digest.detail", d.stories.length),
        meta: null,
        action: { label: T("attn.digest.action"), route: "admin-digests" }
      });
    }
    const hot = S.keys.filter(function (k) { return k.status === "active" && k.used24h / k.limitPerDay >= 0.9; });
    if (hot.length) {
      items.push({
        key: "keys", sev: "info",
        title: TN("attn.keys.title", hot.length),
        detail: hot.map(function (k) { return T("attn.keys.item", { name: k.name, pct: fmt.percent(k.used24h / k.limitPerDay * 100, { digits: 0 }) }); }).join(" · "),
        meta: null,
        action: { label: T("attn.keys.action"), route: "admin-api" }
      });
    }
    return items.sort(function (a, b) { return SEV[a.sev].rank - SEV[b.sev].rank; });
  }
  function attentionSummary(items) {
    const c = { fail: 0, warn: 0, info: 0 };
    items.forEach(function (i) { c[i.sev]++; });
    if (c.fail) return TN("ov.lead.fail", c.fail);
    if (c.warn) return TN("ov.lead.warn", c.warn);
    if (c.info) return TN("ov.lead.info", c.info);
    return T("ov.lead.clear");
  }
  function attentionRow(it) {
    const sev = SEV[it.sev];
    return h("li", { class: "adm-attn__item adm-sev--" + it.sev, "data-key": it.key },
      h("span", { class: "adm-attn__glyph", "aria-hidden": "true" }, ui.icon(sev.icon, 18)),
      h("div", { class: "adm-attn__main" },
        h("h3", { class: "adm-attn__title" }, it.title),
        it.detail ? h("p", { class: "adm-attn__detail" }, it.detail) : null,
        h("p", { class: "adm-attn__meta" },
          h("span", { class: "adm-attn__sev" }, T("sev." + it.sev)),
          it.meta ? h("span", null, it.meta) : null)),
      h("div", { class: "adm-attn__action" },
        ui.button({ label: it.action.label, size: "sm", variant: it.sev === "fail" ? "primary" : "secondary", iconEnd: "arrow-right", href: A.href(it.action.route, it.action.query), attrs: { "data-focus-key": "attn-" + it.key } })));
  }

  // The overview's health panel: a verdict, the three checks, then the four live metrics with
  // their thresholds and their worst point of the last 24 hours.
  function healthPanel(calm) {
    const read = function () { return calm ? calmHealth() : health(); };
    const verdict = h("p", { class: "adm-health__verdict" });
    const checksList = h("ul", { class: "adm-health", role: "list", "aria-label": T("ov.health.checks") });
    const rows = {};
    const table = h("table", { class: "table table--compact adm-readouts" },
      h("caption", { class: "sr-only" }, T("ov.glance.caption")),
      h("thead", null, h("tr", null,
        h("th", { scope: "col" }, T("ov.glance.metric")),
        h("th", { scope: "col", class: "num" }, T("ov.glance.now")),
        h("th", { scope: "col", class: "adm-hide-xs" }, T("ov.glance.trend")))),
      h("tbody", null, METRICS.map(function (m) {
        const val = h("span", { class: "adm-readout__value" });
        const lvl = h("span");
        const spark = h("span", { class: "adm-readout__spark" });
        const peak = h("span", { class: "adm-readout__sub" });
        rows[m.key] = { val: val, lvl: lvl, spark: spark, peak: peak, last: null };
        return h("tr", { "data-metric": m.key },
          h("th", { scope: "row" }, h("div", { class: "adm-readout__name" }, h("span", null, T("metric." + m.key)), lvl)),
          h("td", { class: "num" }, h("div", { class: "adm-readout__now" }, val,
            h("span", { class: "adm-readout__sub" }, T(m.low ? "ing.chart.thresholdLow" : "ing.chart.threshold", { value: metricValue(m, m.warn) })))),
          h("td", { class: "adm-hide-xs adm-readout__trend" }, h("div", { class: "adm-readout__trendbox" }, spark, peak)));
      })));
    function check(key, level, name, detail) {
      return h("li", { class: "adm-health__row", "data-check": key },
        h("div", { class: "adm-health__main" },
          h("span", { class: "adm-health__name" }, name),
          h("span", { class: "adm-health__detail" }, detail)),
        levelBadge(level));
    }
    function paint(hm, first) {
      const c = hm.checks;
      const issues = [];
      if (c.sources.level !== "ok") issues.push(TN("ov.health.sources", c.sources.failing.length));
      if (c.jobs.level !== "ok") issues.push(TN("ov.health.jobs", c.jobs.bad.length));
      // Metric names sit mid-sentence in the verdict: lower-case their first letter.
      hm.metrics.forEach(function (x) { if (x.level === "warn" || x.level === "fail") { const n = T("metric." + x.m.key); issues.push(n.charAt(0).toLocaleLowerCase(A.locale === "en" ? "en" : "vi") + n.slice(1)); } });
      if (c.dead.level !== "ok") issues.push(TN("ov.health.dead", c.dead.n));
      const text = hm.level === "fail" || hm.level === "warn" ? T("ov.health.verdict." + hm.level, { issues: issues.join(", ") })
        : hm.level === "recovered" ? T("ov.health.verdict.recovered", { time: incidentTime(hm) }) : T("ov.health.verdict.ok");
      verdict.className = "adm-health__verdict adm-sev--" + (hm.level === "recovered" ? "info" : hm.level);
      verdict.replaceChildren(levelBadge(hm.level), h("span", null, text));
      const srcDetail = c.sources.failing.length
        ? [T("ov.health.sourcesCount", { n: c.sources.failing.length, total: c.sources.fetching.length }),
          c.sources.lastOk ? T("attn.lastOk", { time: relMid(c.sources.lastOk) }) : null,
          c.sources.lastTry ? T("attn.lastTry", { time: relMid(c.sources.lastTry) }) : null].filter(Boolean).join(" · ")
        : T("ov.health.sourcesOk", { total: c.sources.fetching.length });
      checksList.replaceChildren(
        check("sources", c.sources.level, T("ov.health.sourcesName"), srcDetail),
        check("jobs", c.jobs.level, T("ov.health.jobsName"), c.jobs.bad.length
          ? T("ov.glance.jobsDegraded", { ok: c.jobs.total - c.jobs.bad.length, bad: c.jobs.bad.length, names: c.jobs.bad.map(function (j) { return A.loc(j.name); }).join(", ") })
          : T("ov.glance.jobsOk", { n: c.jobs.total })),
        check("dead", c.dead.level, T("ov.health.deadName"), c.dead.n ? TN("ov.health.deadBad", c.dead.n, { time: relMid(c.dead.oldest) }) : T("ov.health.deadOk")));
      hm.metrics.forEach(function (x) {
        const r = rows[x.m.key];
        const valText = metricValue(x.m, x.value);
        if (r.val.textContent !== valText) { r.val.textContent = valText; if (!first) liveFlash(r.val); }
        if (r.last !== x.level) { r.lvl.replaceChildren(levelBadge(x.level)); r.last = x.level; }
        // The line takes the colour of the metric's state now, never the series index.
        const series = ((AVX.ingestion && AVX.ingestion[x.m.series]) || []).slice(1).concat([x.value]);
        r.spark.replaceChildren(charts.sparkline(series, { width: 92, height: 24, color: levelColor(x.level), label: T("ov.glance.trendLabel", { metric: T("metric." + x.m.key) }) }));
        r.peak.textContent = x.peakIdx >= 0 && !calm ? T(x.m.low ? "ov.glance.low" : "ov.glance.peak", { value: metricValue(x.m, x.peak), time: ingestionTime(x.peakIdx) }) : "";
      });
    }
    paint(read(), true);
    return {
      el: h("div", { class: "stack adm-health-panel", style: { "--gap": "var(--sp-4)" } }, verdict, checksList, h("div", { class: "table-wrap adm-readouts-wrap" }, table)),
      update: function () { paint(read(), false); }
    };
  }

  // The informational disclosure keeps the state the admin gave it, across live updates and visits.
  const ovView = { infoOpen: null };
  function renderOverview(ctx) {
    const leadText = h("p", { class: "t-lead adm-lead" });
    const live = ui.liveIndicator({ types: ["ingestion-tick"] });
    const host = h("div", { class: "adm-host" });
    const g = gate(ctx, host, "list:5", build);
    return page({
      title: t("route.admin"),
      lead: h("div", { class: "adm-lead-row" }, leadText, live),
      actions: [ui.button({ label: T("ov.refresh"), icon: "refresh", onClick: function () { g.reload(); } })],
      body: host
    });

    function build(el, opt) {
      let items = opt.empty ? [] : attentionItems();
      leadText.textContent = attentionSummary(items);
      const attnHost = h("div");
      // Critical and warning items lead; decisions that are only waiting ("info") fold under one
      // disclosure, open by default only when nothing is critical or a warning.
      function paintAttention() {
        if (!items.length) {
          attnHost.replaceChildren(emptyCard({ icon: "check-circle", title: T("ov.attn.emptyTitle"), text: T("ov.attn.emptyText") }));
          return;
        }
        const urgent = items.filter(function (it) { return it.sev !== "info"; });
        const info = items.filter(function (it) { return it.sev === "info"; });
        let more = null;
        if (info.length) {
          const summary = h("summary", { class: "adm-attn__summary", "data-focus-key": "attn-info" },
            ui.icon("chevron-right", 16),
            h("span", { class: "adm-attn__summary-label" }, T("ov.attn.info", { n: fmt.number(info.length) })),
            h("span", { class: "adm-attn__summary-hint" }, T("ov.attn.infoHint")));
          more = h("details", { class: "adm-attn__more", "data-sev-group": "info" }, summary,
            h("ul", { class: "adm-attn", role: "list" }, info.map(attentionRow)));
          more.open = ovView.infoOpen != null ? ovView.infoOpen : !urgent.length;
          // Remember only what the admin chose (a click or Enter/Space on the summary), not the default.
          summary.addEventListener("click", function () { ovView.infoOpen = !more.open; });
        }
        attnHost.replaceChildren(
          urgent.length ? h("ul", { class: "adm-attn", role: "list", "data-sev-group": "urgent" }, urgent.map(attentionRow)) : null,
          more);
      }
      paintAttention();
      const hp = healthPanel(!!opt.empty);
      const cur = (AVX.ingestion && AVX.ingestion.current) || {};
      const coverage = cur.reposTracked ? cur.snapshotsToday / cur.reposTracked : 0;
      const glanceBody = h("div", { class: "stack", style: { "--gap": "var(--sp-5)" } },
        hp.el,
        h("div", { class: "stack", style: { "--gap": "6px" } },
          h("div", { class: "spread t-sm" },
            h("span", { class: "t-secondary", id: "adm-cov-label" }, T("ov.glance.snapshots")),
            h("span", { class: "t-num" }, T("ov.glance.snapshotsValue", { done: fmt.number(cur.snapshotsToday || 0), total: fmt.number(cur.reposTracked || 0) }))),
          h("div", { class: "progress adm-progress-neutral", role: "progressbar", "aria-labelledby": "adm-cov-label", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(Math.round(coverage * 1000) / 10) },
            h("div", { class: "progress__bar", style: { "--value": coverage.toFixed(4) } }))));

      const recent = opt.empty ? [] : S.audit.slice(0, 6);
      const recentBody = recent.length ? h("ul", { class: "list list--divided adm-recent" }, recent.map(function (e) {
        return h("li", null, h("div", { class: "list-item" },
          userChip(e.actorId, "sm"),
          h("span", { class: "list-item__main" },
            h("span", { class: "adm-recent__line" }, h("span", { class: "t-strong" }, actionLabel(e.action)), " ", h("span", { class: "t-mono t-secondary" }, e.target)),
            h("span", { class: "list-item__meta" }, actorName(e.actorId) + " · " + fmt.relative(e.at))),
          e.result !== "success" ? h("span", { class: "list-item__end" }, statusBadge(e.result === "denied" ? "blocked" : "fail", T("result." + e.result))) : null));
      })) : emptyCard({ icon: "history", title: T("audit.emptyTitle"), text: T("audit.emptyText") });

      const openMod = S.moderation.filter(function (m) { return m.state === "open"; }).length;
      const d = digestState();
      const admins = S.users.filter(function (u) { return u.role === "admin"; }).length;
      const suspended = S.users.filter(function (u) { return u.status === "suspended"; }).length;
      const hotKeys = S.keys.filter(function (k) { return k.status === "active" && k.used24h / k.limitPerDay >= 0.9; }).length;
      const shortcut = function (route, query, icon, title, meta) {
        return h("li", null, h("a", { class: "list-item", href: A.href(route, query) },
          h("span", { class: "adm-shortcut__icon", "aria-hidden": "true" }, ui.icon(icon, 18)),
          h("span", { class: "list-item__main" }, h("span", { class: "list-item__title" }, title), h("span", { class: "list-item__meta" }, meta)),
          h("span", { class: "list-item__end" }, ui.icon("chevron-right", 16))));
      };
      const shortcuts = h("ul", { class: "list adm-shortcuts" },
        shortcut("admin-moderation", null, "flag", T("ov.short.mod"), T("ov.short.modMeta", { n: openMod })),
        shortcut("admin-sources", { add: "1" }, "plus", T("ov.short.add"), T("ov.short.addMeta")),
        shortcut("admin-digests", null, "calendar", T("ov.short.digest", { date: fmt.date(d.day + "T12:00:00+07:00", "day") }), T("digest.status." + d.status)),
        shortcut("admin-users", null, "users", T("ov.short.users"), T("ov.short.usersMeta", { admins: admins, suspended: suspended })),
        shortcut("admin-api", null, "zap", T("ov.short.api"), T("ov.short.apiMeta", { n: hotKeys })));

      el.replaceChildren(h("div", { class: "adm-overview" },
        panel({ id: "attn", title: T("ov.attn.title"), sub: T("ov.attn.sub"), body: attnHost, flush: true }),
        h("div", { class: "adm-overview__row" },
          panel({ id: "glance", title: T("ov.glance.title"), sub: T("ov.glance.sub"), body: glanceBody,
            end: ui.button({ label: T("ov.glance.open"), variant: "ghost", size: "sm", iconEnd: "arrow-right", href: A.href("admin-ingestion") }) }),
          panel({ id: "shortcuts", title: T("ov.short.title"), flush: true, body: h("div", null, shortcuts,
            h("p", { class: "adm-palette-hint t-caption" }, T("ov.short.palette"), " ", ui.kbd(["mod", "K"])) ) })),
        panel({ id: "recent", title: T("ov.recent.title"), flush: true, body: recentBody,
          end: ui.button({ label: T("ov.recent.all"), variant: "ghost", size: "sm", iconEnd: "arrow-right", href: A.href("admin-audit") }) })));

      ctx.liveOn("ingestion-tick", function () {
        if (!attnHost.isConnected) return;
        hp.update();
        if (opt.empty) return;
        const next = attentionItems();
        const sig = function (list) { return list.map(function (i) { return i.key + ":" + i.sev; }).join("|"); };
        if (sig(next) !== sig(items)) {
          items = next;
          keepFocus(attnHost, paintAttention);
          leadText.textContent = attentionSummary(items);
        }
      });
    }
  }

  /* ================= Sources: RSS registry ================= */
  const RESTRICTED = [
    { name: "Reddit", hosts: ["reddit.com", "redd.it"] },
    { name: "Product Hunt", hosts: ["producthunt.com"] },
    { name: "Lobsters", hosts: ["lobste.rs"] }
  ];
  // Sample titles the simulated test fetch returns, by detected language.
  const TEST_TITLES = {
    vi: [
      "Tối ưu truy vấn PostgreSQL bằng chỉ mục BRIN cho bảng log lớn",
      "Ghi chép triển khai .NET Aspire lên máy chủ riêng",
      "Dựng hàng đợi công việc bằng RabbitMQ: bài học sau sáu tháng",
      "Kiểm thử giao diện tiếng Việt: dấu thanh, ngắt dòng và font dự phòng",
      "Đo độ trễ outbox bằng OpenTelemetry từ giao dịch tới consumer"
    ],
    en: [
      "Profiling a Rust service under real production traffic",
      "What we learned moving CI to ephemeral runners",
      "A practical guide to idempotent message consumers",
      "Reading flame graphs without guessing",
      "Designing feeds that degrade gracefully when a source goes quiet"
    ]
  };
  function norm(str) {
    return String(str || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
  }
  function hashStr(str) { let x = 0; for (let i = 0; i < str.length; i++) x = (x * 31 + str.charCodeAt(i)) >>> 0; return x; }
  function restrictedPlatform(host) {
    const hs = String(host || "").toLowerCase();
    return RESTRICTED.find(function (p) { return p.hosts.some(function (x) { return hs === x || hs.slice(-(x.length + 1)) === "." + x; }); }) || null;
  }
  function normUrl(u) { return String(u || "").trim().toLowerCase().replace(/\/+$/, ""); }
  function simulateFetch(url) {
    const u = new URL(url);
    const path = u.pathname.toLowerCase();
    if (/404/.test(path) || /broken/.test(u.host)) return { ok: false, error: T("src.test.err404") };
    if (/\.html?$/.test(path)) return { ok: false, error: T("src.test.errHtml") };
    const lang = /\.vn$/.test(u.host) || /\/vi(\/|$)/.test(path) ? "vi" : "en";
    const pool = TEST_TITLES[lang];
    const start = hashStr(u.host) % pool.length;
    const titles = [0, 1, 2, 3].map(function (i) { return pool[(start + i) % pool.length]; });
    return { ok: true, lang: lang, titles: titles, perDay: 2 + (hashStr(u.host + path) % 9), format: /atom/.test(path) ? "Atom" : "RSS 2.0" };
  }
  // A transient failure (HTTP 503, time-outs) reads again on the next try; a broken feed does not.
  function recovers(s) { return s.transient != null ? !!s.transient : /503|timeout|time.?out/i.test(s.lastError || ""); }
  // Test fetch of a registered source: it tells the admin what a retry would get, and saves nothing.
  function simulateSourceFetch(s) {
    if (s.status === "failing" && !recovers(s)) return { ok: false, error: s.lastError || T("src.test.failTitle") };
    return simulateFetch(s.url);
  }
  function clearFailure(s) {
    s.failures = 0;
    s.firstFailedAt = null;
    s.nextRetryAt = null;
    s.response = null;
  }
  function sourceForModeration(m) {
    return S.sources.find(function (s) { return norm(s.name) === norm(m.title); }) || null;
  }
  function resolveProposal(src) {
    S.moderation.forEach(function (m) {
      if (m.kind === "source" && m.state === "open" && norm(m.title) === norm(src.name)) { m.state = "approved"; m.resolvedAt = now().toISOString(); }
    });
  }

  // Add, edit or approve a source. Resolves to { action, source } or null.
  let srcSeq = 0;
  function openSourceDialog(src, opts) {
    opts = opts || {};
    const editing = !!src;
    const approveMode = !!opts.approve;
    const nameIn = h("input", { class: "input", type: "text", maxlength: "80", autocomplete: "off" });
    nameIn.value = src ? src.name : "";
    const urlIn = h("input", { class: "input input--mono", type: "url", inputmode: "url", placeholder: "https://example.vn/rss.xml", autocomplete: "off", spellcheck: "false" });
    urlIn.value = src ? src.url : "";
    const langWrap = ui.select({ label: null, value: src ? src.lang : "auto", options: [
      { value: "auto", label: T("src.dlg.langAuto") }, { value: "vi", label: t("lang.vi") }, { value: "en", label: t("lang.en") }] });
    const langSel = langWrap.querySelector("select");
    const topics = AV.topics || ["ai", "dotnet", "frontend", "database", "tooling", "infra", "security"];
    const topicWrap = ui.select({ value: src ? src.topic : topics[0], options: topics.map(function (tp) { return { value: tp, label: t("topic." + tp) }; }) });
    const topicSel = topicWrap.querySelector("select");
    const licIn = h("textarea", { class: "textarea", rows: "3", maxlength: "400", placeholder: T("src.dlg.licencePh") });
    licIn.value = src ? (src.licence || "") : "";
    const fName = ui.field({ label: T("src.dlg.name"), input: nameIn, required: true });
    const fUrl = ui.field({ label: T("src.dlg.url"), input: urlIn, help: T("src.dlg.urlHelp"), required: true });
    const fLang = ui.field({ label: T("src.dlg.lang"), input: langWrap });
    const fTopic = ui.field({ label: T("src.dlg.topic"), input: topicWrap });
    const fLic = ui.field({ label: T("src.dlg.licence"), input: licIn, help: T("src.dlg.licenceHelp"), optional: !approveMode && !editing });
    const testHost = h("div", { class: "adm-test", "aria-live": "polite" });
    let testTimer = 0, testResult = editing && !opts.autoTest ? null : null, testing = false;
    const testBtn = ui.button({ label: T("src.dlg.test"), icon: "play", size: "sm", onClick: runTest });

    function validUrl(showErrors) {
      const raw = urlIn.value.trim();
      let msg = null, parsed = null;
      if (!raw) msg = T("src.err.urlRequired");
      else {
        try { parsed = new URL(raw); } catch (e) { msg = T("src.err.urlInvalid"); }
        if (parsed && parsed.protocol !== "https:" && parsed.protocol !== "http:") msg = T("src.err.urlScheme");
        const platform = parsed && restrictedPlatform(parsed.host);
        if (!msg && platform) msg = T("src.err.restricted", { platform: platform.name });
        if (!msg && S.sources.some(function (s) { return s !== src && normUrl(s.url) === normUrl(raw); })) msg = T("src.err.duplicate");
      }
      if (showErrors) setFieldError(fUrl, urlIn, msg);
      return msg ? null : parsed;
    }
    function validate(requireLicence) {
      let first = null;
      const name = nameIn.value.trim();
      const nameMsg = name.length < 2 ? T("src.err.name") : null;
      setFieldError(fName, nameIn, nameMsg);
      if (nameMsg) first = first || nameIn;
      if (!validUrl(true)) first = first || urlIn;
      const licMsg = requireLicence && licIn.value.trim().length < 8 ? T("src.err.licence") : null;
      setFieldError(fLic, licIn, licMsg);
      if (licMsg) first = first || licIn;
      if (first) { first.focus(); return false; }
      return true;
    }
    function runTest() {
      if (testing) return;
      const parsed = validUrl(true);
      if (!parsed) { urlIn.focus(); return; }
      testing = true;
      testBtn.setAttribute("aria-busy", "true");
      testHost.replaceChildren(h("div", { class: "adm-test__busy" }, h("span", { class: "spinner", "aria-hidden": "true" }), h("span", null, T("src.test.busy", { host: parsed.host }))));
      clearTimeout(testTimer);
      testTimer = setTimeout(function () {
        testing = false;
        testBtn.removeAttribute("aria-busy");
        const r = simulateFetch(parsed.href);
        testResult = r;
        if (!r.ok) {
          testHost.replaceChildren(ui.banner({ tone: "neg", title: T("src.test.failTitle"), text: r.error }));
          return;
        }
        let langNote = null;
        if (langSel.value === "auto") { langSel.value = r.lang; langNote = T("src.test.langSet"); }
        const list = h("ol", { class: "adm-test__titles", lang: r.lang }, r.titles.map(function (x) { return h("li", null, x); }));
        testHost.replaceChildren(h("div", { class: "adm-test__result" },
          h("div", { class: "adm-test__head" }, statusBadge("ok", T("src.test.ok")),
            h("span", { class: "t-sm t-secondary" }, T("src.test.summary", { format: r.format, lang: t("lang." + r.lang), n: r.perDay }))),
          list,
          h("p", { class: "t-caption" }, langNote ? langNote + " " : "", T("src.test.nothingSaved"))));
        // The one authored moment on this screen: fetched titles arrive in order.
        Array.prototype.forEach.call(list.children, function (li, i) {
          A.motion.animate(li, [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: dur("--dur-3"), delay: i * dur("--dur-1", 0.5), fill: "backwards" });
        });
      }, 900);
    }
    urlIn.addEventListener("input", function () { testResult = null; if (urlIn.getAttribute("aria-invalid")) validUrl(true); });
    urlIn.addEventListener("blur", function () { if (urlIn.value.trim()) validUrl(true); });

    function collect() {
      let lang = langSel.value;
      if (lang === "auto") lang = /\.vn$/.test(hostOf(urlIn.value.trim())) ? "vi" : "en";
      return { name: nameIn.value.trim(), url: urlIn.value.trim(), lang: lang, topic: topicSel.value, licence: licIn.value.trim() };
    }
    function diff(before, after) {
      const b = {}, a = {};
      Object.keys(after).forEach(function (k) { if (before[k] !== after[k]) { b[k] = before[k]; a[k] = after[k]; } });
      return Object.keys(a).length ? { before: b, after: a } : null;
    }
    let outcome = null;
    function needTest() {
      if (testResult && testResult.ok) return false;
      testHost.replaceChildren(ui.banner({ tone: "warn", title: T("src.err.testFirst"), text: T("src.err.testFirstText") }));
      testBtn.focus();
      return true;
    }
    function create(status) {
      const v = collect();
      const s = Object.assign({ id: "src-new-" + (++srcSeq), status: status, lastFetch: null, lastAttempt: null, itemsPerDay: 0, failures: 0, addedBy: me().id }, v);
      S.sources.unshift(s);
      logAudit({ action: "source.create", target: s.id, after: { name: s.name, url: s.url, lang: s.lang, status: "pending" } });
      if (status === "approved") logAudit({ action: "source.approve", target: s.id, before: { status: "pending" }, after: { status: "approved" } });
      outcome = { action: "created", source: s };
    }
    function save(approve) {
      const v = collect();
      const before = { name: src.name, url: src.url, lang: src.lang, topic: src.topic, licence: src.licence };
      const d = diff(before, v);
      Object.assign(src, v);
      if (d) logAudit({ action: "source.update", target: src.id, before: d.before, after: d.after });
      if (approve) {
        const prev = src.status;
        src.status = "approved";
        clearFailure(src);
        logAudit({ action: prev === "disabled" ? "source.enable" : "source.approve", target: src.id, before: { status: prev }, after: { status: "approved" } });
        resolveProposal(src);
      }
      outcome = { action: approve ? "approved" : "saved", source: src };
    }
    const actions = [{ label: t("ui.cancel"), value: null, variant: "secondary" }];
    if (approveMode) actions.push({ label: T("src.dlg.approve"), value: "ok", variant: "primary", icon: "check", run: function () { if (!validate(true)) return false; save(true); } });
    else if (editing) actions.push({ label: T("src.dlg.save"), value: "ok", variant: "primary", run: function () { if (!validate(src.status === "approved")) return false; save(false); } });
    else {
      actions.push({ label: T("src.dlg.savePending"), value: "ok", variant: "secondary", run: function () { if (!validate(false)) return false; create("pending"); } });
      actions.push({ label: T("src.dlg.saveApprove"), value: "ok", variant: "primary", run: function () { if (!validate(true) || needTest()) return false; create("approved"); } });
    }
    const body = h("div", { class: "stack adm-src-form", style: { "--gap": "var(--sp-5)" } },
      approveMode ? ui.banner({ tone: "neutral", title: T("src.dlg.approveNoteTitle"), text: T("src.dlg.approveNote") }) : null,
      h("div", { class: "form-grid" }, fName, fUrl),
      h("div", { class: "form-grid" }, fLang, fTopic),
      fLic,
      h("div", { class: "adm-test-row" }, testBtn, h("span", { class: "t-caption" }, T("src.dlg.testHelp"))),
      testHost);
    const dlg = ui.dialog({
      title: approveMode ? T("src.dlg.approveTitle", { name: src.name }) : editing ? T("src.dlg.editTitle", { name: src.name }) : T("src.dlg.addTitle"),
      body: body, size: "lg", actions: actions,
      onClose: function () { clearTimeout(testTimer); }
    });
    if (opts.autoTest) setTimeout(runTest, 60);
    if (approveMode && !licIn.value.trim()) setTimeout(function () { licIn.focus(); }, 60);
    return dlg.then(function (v) { return v === "ok" ? outcome : null; });
  }

  // respOpen: the admin's own choice to show or hide a failing source's last response, by source id.
  const srcView = { status: "all", lang: "all", q: "", selected: new Set(), respOpen: new Map() };

  function renderSources(ctx) {
    const STATUSES = ["all", "approved", "pending", "failing", "disabled"];
    if (STATUSES.indexOf(ctx.query.status) >= 0) srcView.status = ctx.query.status;
    const live = announcer();
    const host = h("div", { class: "adm-host" });
    let repaint = function () {};
    const layout = tableLayout(ctx, host, function () { repaint(); });
    function afterDialog(p) {
      return p.then(function (res) {
        if (!res) return;
        const key = { created: "src.toast.created", saved: "src.toast.saved", approved: "src.toast.approvedOne" }[res.action];
        ui.toast(T(key, { name: res.source.name }), { tone: "pos" });
        repaint();
      });
    }
    function openAdd() { afterDialog(openSourceDialog(null)); }
    gate(ctx, host, "table:6", function (el, opt) {
      build(el, opt);
      if (ctx.query.add === "1") {
        try { history.replaceState(history.state, "", A.href("admin-sources", srcView.status !== "all" ? { status: srcView.status } : null)); } catch (e) { /* ignore */ }
        setTimeout(openAdd, 0);
      }
    });
    return page({
      title: t("route.admin-sources"),
      lead: h("p", { class: "t-lead" }, T("src.lead")),
      actions: [ui.button({ label: T("src.add"), icon: "plus", variant: "primary", onClick: openAdd })],
      body: h("div", null, host, live)
    });

    function build(el, opt) {
      const data = function () { return opt.empty ? [] : S.sources; };
      const tabsHost = h("div", { class: "adm-toolbar__tabs" });
      const langWrap = ui.select({ size: "sm", value: srcView.lang, label: T("src.filter.lang"), options: [
        { value: "all", label: T("filter.allLangs") }, { value: "vi", label: t("lang.vi") }, { value: "en", label: t("lang.en") }],
        onChange: function (v) { srcView.lang = v; srcView.selected.clear(); paint(); } });
      const search = searchInput({ label: T("src.filter.search"), placeholder: T("src.filter.searchPh"), value: srcView.q, onInput: function (v) { srcView.q = v; paint(); } });
      const searchIn = search.querySelector("input");
      searchIn.classList.add("input--sm");
      searchIn.setAttribute("data-focus-key", "src-search");
      const bulkHost = h("div");
      const tableHost = h("div");
      // The status tabs control this panel (bulk bar and table).
      const tabPanel = h("div", { class: "adm-tabpanel", id: "adm-src-panel", role: "tabpanel" }, bulkHost, tableHost);
      el.replaceChildren(
        ui.banner({ tone: "neutral", icon: "lock", title: T("src.restricted.title"), text: T("src.restricted.text", { names: RESTRICTED.map(function (p) { return p.name; }).join(", ") }) }),
        h("div", { class: "adm-toolbar" }, tabsHost, h("div", { class: "adm-toolbar__filters" }, search, langWrap)),
        tabPanel);
      repaint = paint;
      paint();
      function clearFilters() {
        srcView.status = "all"; srcView.lang = "all"; srcView.q = "";
        build(el, opt);
        const s = el.querySelector('[data-focus-key="src-search"]');
        if (s) s.focus({ preventScroll: true });
      }

      function filtered() {
        const q = norm(srcView.q.trim());
        return data().filter(function (s) {
          return (srcView.status === "all" || s.status === srcView.status) &&
            (srcView.lang === "all" || s.lang === srcView.lang) &&
            (!q || norm(s.name + " " + s.url).indexOf(q) >= 0);
        });
      }
      function paintTabs() {
        const hadFocus = tabsHost.contains(doc.activeElement);
        const count = function (st) { return data().filter(function (s) { return st === "all" || s.status === st; }).length; };
        const tabs = ui.tabs({ label: T("src.filter.status"), value: srcView.status,
          items: STATUSES.map(function (st) { return { value: st, label: T("src.tab." + st), count: count(st), id: "adm-src-" + st, controls: "adm-src-panel" }; }),
          onChange: function (v) { srcView.status = v; srcView.selected.clear(); paint(); } });
        tabsHost.replaceChildren(tabs);
        tabPanel.setAttribute("aria-labelledby", "tab-adm-src-" + srcView.status);
        if (hadFocus) { const sel = tabs.querySelector('[aria-selected="true"]'); if (sel) sel.focus({ preventScroll: true }); }
      }
      function paint() {
        paintTabs();
        const rows = filtered();
        Array.from(srcView.selected).forEach(function (id) { if (!S.sources.some(function (s) { return s.id === id; })) srcView.selected.delete(id); });
        keepFocus(bulkHost, function () { paintBulk(); });
        keepFocus(tableHost, function () { paintTable(rows); });
      }
      function selectedSources() { return S.sources.filter(function (s) { return srcView.selected.has(s.id); }); }
      function paintBulk() {
        const sel = selectedSources();
        if (!sel.length) { bulkHost.replaceChildren(); return; }
        const approvable = sel.filter(function (s) { return s.status === "pending" || s.status === "disabled"; });
        const disableable = sel.filter(function (s) { return s.status !== "disabled"; });
        bulkHost.replaceChildren(h("div", { class: "adm-bulk", role: "region", "aria-label": T("bulk.label") },
          h("span", { class: "adm-bulk__count", "aria-live": "polite" }, T("bulk.selected", { n: sel.length })),
          h("div", { class: "adm-bulk__actions" },
            ui.button({ label: T("src.bulk.approve", { n: approvable.length }), icon: "check", size: "sm", disabled: !approvable.length, attrs: { "data-focus-key": "bulk-approve" }, onClick: function () { approve(approvable); } }),
            ui.button({ label: T("src.bulk.disable", { n: disableable.length }), icon: "pause", size: "sm", disabled: !disableable.length, attrs: { "data-focus-key": "bulk-disable" }, onClick: function () { disable(disableable); } }),
            ui.button({ label: T("src.bulk.delete", { n: sel.length }), icon: "trash", size: "sm", variant: "ghost", className: "btn--danger", attrs: { "data-focus-key": "bulk-delete" }, onClick: function () { remove(sel); } }),
            ui.button({ label: T("bulk.clear"), size: "sm", variant: "ghost", attrs: { "data-focus-key": "bulk-clear" }, onClick: function () { srcView.selected.clear(); paint(); refocus("src-all"); } }))));
      }
      function paintTable(rows) {
        if (!data().length) {
          tableHost.replaceChildren(h("div", { class: "card" }, emptyCard({ icon: "rss", title: T("src.emptyTitle"), text: T("src.emptyText"),
            actions: [ui.button({ label: T("src.add"), icon: "plus", variant: "primary", onClick: openAdd })] })));
          return;
        }
        if (!rows.length) {
          tableHost.replaceChildren(h("div", { class: "card" }, emptyCard({ icon: "filter", title: T("filter.noneTitle"), text: T("src.noneText"),
            actions: [ui.button({ label: T("filter.clear"), attrs: { "data-focus-key": "src-clear" }, onClick: clearFilters })] })));
          return;
        }
        const allSel = rows.every(function (s) { return srcView.selected.has(s.id); });
        const someSel = !allSel && rows.some(function (s) { return srcView.selected.has(s.id); });
        const toggleAll = function (on) {
          rows.forEach(function (s) { if (on) srcView.selected.add(s.id); else srcView.selected.delete(s.id); });
          paint();
        };
        // Cards: one per source, with select-all (and so the bulk bar) above the list.
        const paintCards = function () {
          tableHost.replaceChildren(h("div", { class: "adm-cards-wrap" },
            h("div", { class: "adm-cards-bar" }, checkbox({ text: T("src.selectAllN", { n: fmt.number(rows.length) }), checked: allSel, indeterminate: someSel, fk: "src-all", onChange: toggleAll })),
            cardList(TN("src.cards", rows.length), rows.map(sourceCard))));
        };
        if (layout.useCards()) { paintCards(); return; }
        const head = h("tr", null,
          h("th", { scope: "col", class: "col-shrink" }, checkbox({ label: T("src.selectAll"), checked: allSel, indeterminate: someSel, fk: "src-all", onChange: toggleAll })),
          h("th", { scope: "col" }, T("src.col.source")),
          h("th", { scope: "col", class: "adm-th-wrap adm-th-narrow" }, T("src.col.lang")),
          h("th", { scope: "col" }, T("src.col.status")),
          h("th", { scope: "col", class: "adm-th-wrap" }, T("src.col.lastAttempt")),
          h("th", { scope: "col", class: "adm-th-wrap" }, T("src.col.lastSuccess")),
          h("th", { scope: "col", class: "num adm-th-wrap" }, T("src.col.perDay")),
          h("th", { scope: "col", class: "col-shrink" }, h("span", { class: "sr-only" }, T("col.actions"))));
        tableHost.replaceChildren(h("div", { class: "table-wrap" }, h("table", { class: "table table--compact adm-table adm-src-table" },
          h("caption", { class: "sr-only" }, T("src.caption", { n: rows.length })),
          h("thead", null, head),
          h("tbody", null, rows.map(sourceRow)))));
        if (layout.overflows()) paintCards();
      }
      function timeCell(iso, never) {
        return iso ? h("time", { datetime: iso, title: fmt.date(iso, "datetime") }, fmt.relative(iso)) : h("span", { class: "t-muted adm-never" }, never);
      }
      function timeAbsRel(iso) { return h("time", { datetime: iso }, fmt.date(iso, "datetime") + " · " + fmt.relative(iso)); }
      // The feed URL in full: it wraps instead of truncating, and only after a "/", "?", "&" or "."
      // so a host never splits inside a label. One click selects all of it, the title carries it
      // too, copy sits on the value, and a test fetch's result shows under it.
      function urlField(s) {
        const m = /^([a-z][a-z0-9+.-]*:\/\/)?([\s\S]*)$/i.exec(s.url);
        const parts = [m[1] || ""];
        m[2].split(/(?<=[/?&.])/).forEach(function (part, i) { if (i || m[1]) parts.push(h("wbr")); parts.push(part); });
        const text = h("span", { class: "adm-url__text", translate: "no" }, parts);
        return h("div", { class: "adm-url" },
          h("div", { class: "adm-url__field" },
            h("span", { class: "sr-only" }, T("src.url.label", { name: s.name }) + ": "),
            h("p", { class: "adm-url__box", title: s.url }, text),
            ui.iconButton({ icon: "copy", label: T("src.url.copy", { name: s.name }), size: "sm", attrs: { "data-focus-key": "src-copy-" + s.id }, onClick: function () { ui.copy(s.url, text); } })),
          testResult(s));
      }
      function testResult(s) {
        const st = s.test;
        if (!st) return null;
        if (st.state === "busy") return h("p", { class: "adm-url__result adm-test__busy" }, h("span", { class: "spinner", "aria-hidden": "true" }), h("span", null, T("src.test.busy", { host: hostOf(s.url) })));
        const r = st.result;
        if (r.ok) {
          return h("div", { class: "adm-url__result" }, statusBadge("ok", T("src.test.ok")),
            h("span", { class: "t-caption" }, T("src.test.summary", { format: r.format, lang: t("lang." + r.lang), n: r.perDay }) + ". " + T("src.test.nothingSaved")),
            s.status === "failing" ? h("span", { class: "t-caption" }, T("src.test.retryHint")) : null);
        }
        return h("div", { class: "adm-url__result" }, statusBadge("fail", T("src.test.failBadge")),
          h("span", { class: "t-caption" }, r.error + ". " + T("src.test.nothingSaved")));
      }
      // The one action a source's state calls for: retry a failing source, approve a proposal,
      // enable a disabled source, test-fetch a healthy one (it saves nothing). Disabling a healthy
      // source is in its row menu, never its one visible action.
      function primaryAction(s) {
        const fk = "src-inline-" + s.id;
        if (s.status === "failing") return ui.button({ label: T("src.act.retry"), icon: "refresh", size: "sm", loading: !!s.busy,
          attrs: { "aria-label": T("src.act.retryLabel", { name: s.name }), "data-focus-key": fk }, onClick: function () { retry(s); } });
        if (s.status === "pending") return ui.button({ label: T("src.act.approve"), icon: "check", size: "sm",
          attrs: { "aria-label": T("src.act.approveLabel", { name: s.name }), "data-focus-key": fk }, onClick: function () { approve([s], fk); } });
        if (s.status === "disabled") return ui.button({ label: T("src.act.enable"), icon: "play", size: "sm",
          attrs: { "aria-label": T("src.act.enableLabel", { name: s.name }), "data-focus-key": fk }, onClick: function () { approve([s], fk); } });
        return ui.button({ label: T("src.act.test"), icon: "activity", size: "sm", loading: !!(s.test && s.test.state === "busy"),
          attrs: { "aria-label": T("src.act.testLabel", { name: s.name }), "data-focus-key": fk }, onClick: function () { testSource(s); } });
      }
      // Why a failing source fails: when the run started, when it tries again and what came back.
      // In the table, Retry and Disable sit with the diagnosis; on a card Retry is in the header.
      function failureBlock(s, inCard) {
        const actions = h("div", { class: "adm-fail__actions" },
          inCard ? null : primaryAction(s),
          ui.button({ label: T("src.act.disable"), icon: "pause", size: "sm",
            attrs: { "aria-label": T("src.act.disableLabel", { name: s.name }), "data-focus-key": "src-disable-" + s.id }, onClick: function () { disable([s], "src-inline-" + s.id); } }));
        return h("div", { class: "adm-fail" },
          inCard ? null : h("span", { class: "sr-only" }, T("src.fail.for", { name: s.name })),
          h("div", { class: "adm-err-line" }, ui.icon("alert-circle", 14), h("span", null, T("src.errorLine", { error: s.lastError || "", n: fmt.number(s.failures) }))),
          h("dl", { class: "adm-fail__dl" },
            h("div", null, h("dt", null, T("src.fail.first")), h("dd", null, s.firstFailedAt ? timeAbsRel(s.firstFailedAt) : T("src.fail.unknown"))),
            h("div", null, h("dt", null, T("src.fail.next")), h("dd", null, s.nextRetryAt ? timeAbsRel(s.nextRetryAt) : T("src.fail.unknown")))),
          actions,
          responseBlock(s));
      }
      // The start of the last response folds away in the mixed list, so its rows stay compact, and
      // is open in the failing tab, where the admin goes to diagnose. A toggle is remembered.
      function responseBlock(s) {
        if (!s.response) return null;
        const summary = h("summary", { class: "adm-fail__label", "data-focus-key": "src-resp-" + s.id }, ui.icon("chevron-right", 14), h("span", null, T("src.fail.response")));
        const d = h("details", { class: "adm-fail__resp" }, summary, h("pre", { class: "adm-fail__pre" }, h("code", null, s.response)));
        d.open = srcView.respOpen.has(s.id) ? srcView.respOpen.get(s.id) : srcView.status === "failing";
        summary.addEventListener("click", function () { srcView.respOpen.set(s.id, !d.open); });
        return d;
      }
      // Pieces a source's table row and its card share (same focus keys in both).
      function selectBox(s) {
        return checkbox({ label: T("src.select", { name: s.name }), checked: srcView.selected.has(s.id), fk: "src-check-" + s.id, onChange: function (on) {
          if (on) srcView.selected.add(s.id); else srcView.selected.delete(s.id);
          paint();
        } });
      }
      function menuButton(s) {
        const menuBtn = ui.iconButton({ icon: "more-vertical", label: T("src.menu", { name: s.name }), size: "sm", attrs: { "data-focus-key": "src-menu-" + s.id } });
        menuBtn.addEventListener("click", function () { rowMenu(menuBtn, s); });
        return menuBtn;
      }
      // The topic and who proposed the source. A missing licence note (it blocks approval) goes
      // with the status in the table and with these facts on a card.
      function sourceMeta(s, withLicence) {
        const proposer = s.status === "pending" ? findUser(s.addedBy) : null;
        return h("div", { class: "adm-src-meta" },
          topicChip(s.topic),
          proposer ? h("span", { class: "t-caption" }, T("src.proposedBy", { name: proposer.name })) : null,
          withLicence ? licenceFlag(s) : null);
      }
      function licenceFlag(s) { return s.licence ? null : h("span", { class: "adm-flag" }, ui.icon("alert-triangle", 14), T("src.noLicence")); }
      function perDay(s) { return fmt.number(s.itemsPerDay, { maximumFractionDigits: 1 }); }
      // One compact row per source: the name and topic, then the feed URL. A failing source's
      // diagnosis fills the row beneath it from the source column on, with its Retry and Disable.
      function sourceRow(s) {
        const failing = s.status === "failing";
        const selected = srcView.selected.has(s.id);
        const row = h("tr", { class: failing ? "adm-src-row--fail" : null, "aria-selected": selected ? "true" : null, "data-id": s.id },
          h("td", { class: "col-shrink" }, selectBox(s)),
          h("td", { class: "adm-src-cell" },
            h("div", { class: "adm-src-head" }, h("span", { class: "adm-src-name" }, s.name), sourceMeta(s, false)),
            urlField(s)),
          h("td", null, langBadge(s.lang)),
          h("td", null, h("div", { class: "adm-src-state" }, sourceBadge(s), licenceFlag(s))),
          h("td", { class: "adm-nowrap t-secondary" }, timeCell(s.lastAttempt, T("src.neverTried"))),
          h("td", { class: "adm-nowrap" + (failing ? " adm-stale" : " t-secondary") }, timeCell(s.lastFetch, T("src.never"))),
          h("td", { class: "num" }, perDay(s)),
          h("td", { class: "col-shrink" }, h("div", { class: "adm-row-actions" }, failing ? null : primaryAction(s), menuButton(s))));
        if (!failing) return row;
        return [row, h("tr", { class: "adm-fail-row" + (selected ? " is-selected" : "") },
          h("td", { class: "col-shrink" }),
          h("td", { colspan: "7" }, failureBlock(s, false)))];
      }
      // A source as a card: name, status word and the one action in the header, then the URL,
      // the facts the table shows as columns, and a failing source's diagnostics.
      function sourceCard(s) {
        const failing = s.status === "failing";
        return rowCard({
          id: s.id, selected: srcView.selected.has(s.id),
          check: selectBox(s),
          title: h("h2", { class: "adm-src-name adm-card__name" }, s.name),
          menu: menuButton(s),
          status: sourceBadge(s),
          action: primaryAction(s),
          body: h("div", { class: "adm-card__body" }, urlField(s), sourceMeta(s, true)),
          facts: [
            { label: T("src.col.lang"), value: langBadge(s.lang) },
            { label: T("src.col.lastAttempt"), value: timeCell(s.lastAttempt, T("src.neverTried")) },
            { label: T("src.col.lastSuccess"), value: h("span", { class: failing ? "adm-stale" : null }, timeCell(s.lastFetch, T("src.never"))) },
            { label: T("src.col.perDay"), value: h("span", { class: "t-num" }, perDay(s)) }],
          foot: failing ? failureBlock(s, true) : null
        });
      }
      function rowMenu(anchor, s) {
        const fk = "src-menu-" + s.id;
        const items = [];
        if (s.status === "pending") items.push({ label: T("src.act.approve"), icon: "check", run: function () { approve([s], fk); } });
        if (s.status === "disabled") items.push({ label: T("src.act.enable"), icon: "play", run: function () { approve([s], fk); } });
        // A healthy source's test fetch is its visible action; every other source keeps it here.
        if (s.status !== "approved") items.push({ label: T("src.act.test"), icon: "activity", run: function () { testSource(s); } });
        items.push({ label: T("src.act.edit"), icon: "edit", run: function () { afterDialog(openSourceDialog(s)).then(function () { refocus(fk); }); } });
        if (s.status === "approved" || s.status === "pending") items.push({ label: T("src.act.disable"), icon: "pause", run: function () { disable([s], fk); } });
        items.push({ separator: true });
        items.push({ label: T("src.act.delete"), icon: "trash", tone: "danger", run: function () { remove([s], fk); } });
        ui.menu(anchor, items, { placement: "bottom-end", label: T("src.menu", { name: s.name }) });
      }
      function rowIds() { return Array.prototype.map.call(tableHost.querySelectorAll("tbody tr[data-id], .adm-card[data-id]"), function (row) { return row.getAttribute("data-id"); }); }
      // After an action, focus its control; if the row left the current tab, focus the row that
      // took its place (or the one before it), so focus stays in the table.
      function focusNear(fk, beforeIds, goneId) {
        if (doc.querySelector('[data-focus-key="' + esc(fk) + '"]')) { refocus(fk); return; }
        const after = rowIds();
        const i = beforeIds.indexOf(goneId);
        const next = beforeIds.slice(i + 1).find(function (id) { return after.indexOf(id) >= 0; }) ||
          beforeIds.slice(0, Math.max(0, i)).reverse().find(function (id) { return after.indexOf(id) >= 0; });
        if (next) refocus("src-check-" + next);
      }
      // Move focus back into the table only if it has not gone somewhere else meanwhile.
      function refocusRow(fk) {
        const a = doc.activeElement;
        if (!a || a === doc.body || tableHost.contains(a)) refocus(fk);
      }
      function testSource(s) {
        if (s.test && s.test.state === "busy") return;
        s.test = { state: "busy" };
        paint();
        say(live, T("src.test.busy", { host: hostOf(s.url) }));
        setTimeout(function () {
          const r = simulateSourceFetch(s);
          s.test = { state: r.ok ? "ok" : "fail", result: r };
          if (tableHost.isConnected) paint();
          say(live, r.ok ? T("src.test.okLine", { name: s.name }) : T("src.test.failLine", { name: s.name, error: r.error }));
        }, 900);
      }
      function approve(list, fk) {
        const ready = list.filter(function (s) { return (s.licence || "").trim().length >= 8; });
        const missing = list.filter(function (s) { return ready.indexOf(s) < 0; });
        if (list.length === 1 && missing.length === 1) {
          afterDialog(openSourceDialog(missing[0], { approve: true })).then(function () { refocus(fk); });
          return;
        }
        ready.forEach(function (s) {
          const prev = s.status;
          s.status = "approved";
          clearFailure(s);
          logAudit({ action: prev === "disabled" ? "source.enable" : "source.approve", target: s.id, before: { status: prev }, after: { status: "approved" } });
          resolveProposal(s);
        });
        ready.forEach(function (s) { srcView.selected.delete(s.id); });
        paint();
        if (ready.length) ui.toast(TN("src.toast.approved", ready.length), { tone: "pos" });
        if (missing.length) ui.toast(TN("src.toast.missingLicence", missing.length, { names: missing.map(function (s) { return s.name; }).join(", ") }), { tone: "warn" });
        say(live, TN("src.toast.approved", ready.length));
        refocus(fk);
      }
      function disable(list, fk) {
        const beforeIds = rowIds();
        const prev = list.map(function (s) { return { s: s, status: s.status }; });
        list.forEach(function (s) {
          logAudit({ action: "source.disable", target: s.id, before: { status: s.status }, after: { status: "disabled" } });
          s.status = "disabled";
        });
        paint();
        ui.toast(TN("src.toast.disabled", list.length), { tone: "neutral", action: { label: t("ui.undo"), run: function () {
          prev.forEach(function (p) {
            if (S.sources.indexOf(p.s) < 0) return;
            logAudit({ action: "source.enable", target: p.s.id, before: { status: "disabled" }, after: { status: p.status }, reason: T("audit.undoReason") });
            p.s.status = p.status;
          });
          repaint();
          ui.toast(T("toast.undone"), { tone: "pos" });
        } } });
        if (fk) focusNear(fk, beforeIds, list[0].id);
      }
      function remove(list, fk) {
        const single = list.length === 1;
        ui.confirm({
          title: single ? T("src.del.titleOne", { name: list[0].name }) : TN("src.del.titleMany", list.length),
          message: T("src.del.text"),
          confirmLabel: single ? T("src.del.confirmOne") : TN("src.del.confirmMany", list.length),
          tone: "danger"
        }).then(function (ok) {
          if (!ok) { refocus(fk); return; }
          list.forEach(function (s) {
            logAudit({ action: "source.delete", target: s.id, before: { name: s.name, url: s.url, status: s.status }, after: null });
            S.sources.splice(S.sources.indexOf(s), 1);
            srcView.selected.delete(s.id);
          });
          paint();
          ui.toast(TN("src.toast.deleted", list.length), { tone: "pos" });
          say(live, TN("src.toast.deleted", list.length));
          refocus("src-all");
        });
      }
      function retry(s) {
        if (s.busy) return;
        s.busy = true;
        paint();
        setTimeout(function () {
          s.busy = false;
          const at = now().toISOString();
          s.lastAttempt = at;
          s.test = null;
          if (recovers(s) && S.sources.indexOf(s) >= 0) {
            logAudit({ action: "source.retry", target: s.id, before: { status: "failing", failures: s.failures }, after: { status: "approved", failures: 0 } });
            s.status = "approved";
            s.lastFetch = at;
            clearFailure(s);
            s.itemsPerDay = s.itemsPerDay || 2;
            ui.toast(T("src.toast.retryOk", { name: s.name }), { tone: "pos" });
          } else {
            logAudit({ action: "source.retry", target: s.id, result: "failure", before: { failures: s.failures }, after: { failures: s.failures + 1 } });
            s.failures += 1;
            s.nextRetryAt = minutesAheadIso(s.backoffMin || 30);
            ui.toast(T("src.toast.retryFail", { name: s.name, error: s.lastError || "" }), { tone: "neg", action: { label: T("src.act.edit"), run: function () { afterDialog(openSourceDialog(s)); } } });
          }
          if (tableHost.isConnected) {
            paint();
            refocusRow("src-inline-" + s.id);
          }
        }, 1200);
      }
    }
  }

  /* ================= Moderation queue ================= */
  const HIDE_REASONS = ["duplicate", "spam", "off-topic", "paywalled", "broken-link", "licence", "star-anomaly", "other"];
  const KIND_ICON = { news: "newspaper", source: "rss", repo: "git-branch" };
  const modView = { tab: "open", kind: "all", selectedId: null, checked: new Set(), history: [] };
  function modById(id) { return S.moderation.find(function (m) { return m.id === id; }) || null; }
  function originName(m) { return A.i18n.has("src." + m.source) ? t("src." + m.source) : T("platform." + m.source); }
  // In the queue the colour dimension is the source, so reasons and outcomes are neutral:
  // each one is told apart by its icon shape and its word.
  const REASON_ICON = { duplicate: "copy", spam: "ban", "off-topic": "filter", paywalled: "lock", "broken-link": "link",
    licence: "shield", "star-anomaly": "star", "new-source": "plus", other: "flag" };
  // Flags whose reason already decides the outcome: hiding is the expected action.
  const PRESELECT_HIDE = ["duplicate", "spam"];
  function neutralBadge(text, icon) {
    const b = ui.badge(text, "outline", { icon: icon });
    b.classList.add("adm-status");
    return b;
  }
  function reasonBadge(m) { return neutralBadge(T("reason." + m.reason), REASON_ICON[m.reason] || "flag"); }
  function modStateBadge(m) {
    if (m.state === "approved") return neutralBadge(T("mod.state.approved"), "check-circle");
    if (m.state === "hidden") return neutralBadge(T("mod.state.hidden"), "eye-off");
    if (m.state === "pinned") return neutralBadge(T("mod.state.pinned"), "pin");
    return null;
  }
  function newsById(id) { return (AV.news || []).find(function (n) { return n.id === id; }) || null; }
  function isTyping(el) {
    if (!el) return false;
    if (el.isContentEditable) return true;
    if (el.tagName === "TEXTAREA" || el.tagName === "SELECT") return true;
    return el.tagName === "INPUT" && !/^(checkbox|radio|button|submit)$/i.test(el.type);
  }
  function modAuditAction(m, action) {
    if (m.kind === "repo") return action === "approve" ? "repo.clear" : action === "hide" ? "repo.exclude" : "item.pin";
    return "item." + action;
  }

  function renderModeration(ctx) {
    const live = announcer();
    const host = h("div", { class: "adm-host" });
    const leadEl = h("p", { class: "t-lead" });
    const undoBtn = ui.button({ label: T("mod.undo"), icon: "undo", disabled: !modView.history.length, attrs: { "data-focus-key": "mod-undo", "aria-keyshortcuts": singleKeys() ? "U" : null }, onClick: function () { api.undo(); } });
    const api = { undo: function () {} };
    gate(ctx, host, "list:6", build);
    return page({ title: t("route.admin-moderation"), lead: leadEl, actions: [undoBtn], body: h("div", null, host, live) });

    function build(el, opt) {
      const data = function () { return opt.empty ? [] : S.moderation; };
      const toolbar = h("div", { class: "adm-toolbar" });
      const keysStrip = h("div", { class: "adm-keys" });
      const bulkHost = h("div");
      const listHost = h("div", { class: "adm-q-wrap" });
      const previewHost = h("aside", { class: "card adm-preview-pane", "aria-labelledby": "adm-preview-title" });
      // The single-key shortcuts live on this region only: they act while focus is inside the
      // queue or the preview, never from the sidebar, the top bar or another control (WCAG 2.1.4).
      const region = h("div", { class: "adm-split" }, listHost, previewHost);
      // The open/done tabs control this panel.
      const tabPanel = h("div", { class: "adm-tabpanel", id: "adm-mod-panel", role: "tabpanel" }, bulkHost, region);
      el.replaceChildren(toolbar, keysStrip, tabPanel);
      api.undo = undo;
      paintKeys();
      paint();

      function currentItem() { return listHost.querySelector('.adm-q__main[aria-current="true"]') || firstFocusable(listHost); }
      // The visible key legend. When the single-key shortcuts are off (AVApp.shortcuts), it says so
      // and offers to turn them back on; the arrow keys keep moving through the queue either way.
      function paintKeys() {
        const on = singleKeys();
        const item = function (keys, label) { return h("span", { class: "adm-keys__item" }, keys.map(function (k) { return ui.kbd(k); }), label); };
        if (on) {
          keysStrip.replaceChildren(h("p", { class: "adm-keys__line" },
            h("span", { class: "adm-keys__scope" }, T("mod.keys.scope")),
            item(["J", "K"], T("mod.keys.move")), item(["A"], T("mod.keys.approve")), item(["H"], T("mod.keys.hide")),
            item(["P"], T("mod.keys.pin")), item(["X"], T("mod.keys.select")), item(["U"], T("mod.keys.undo"))));
          return;
        }
        const sc = A.shortcuts;
        keysStrip.replaceChildren(h("p", { class: "adm-keys__line" },
          h("span", null, T("mod.keys.off")),
          sc && typeof sc.setSingleKey === "function" ? ui.button({ label: T("mod.keys.turnOn"), size: "sm", variant: "ghost", attrs: { "data-focus-key": "mod-keys-on" }, onClick: function () {
            sc.setSingleKey(true);
            keepFocus(keysStrip, paintKeys, currentItem);
            undoBtn.setAttribute("aria-keyshortcuts", "U");
            paintPreview();
          } }) : null));
      }

      function onKey(e) {
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.repeat || sequencePending()) return;
        if (!region.isConnected || !region.contains(e.target) || isTyping(e.target) || doc.querySelector("dialog[open]")) return;
        const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        const onItem = !!(e.target.classList && e.target.classList.contains("adm-q__main"));
        if (k === "ArrowDown" && onItem) move(1);
        else if (k === "ArrowUp" && onItem) move(-1);
        else if (e.key.length !== 1 || !singleKeys()) return;
        else {
          const cur = modById(modView.selectedId);
          if (k === "j") move(1);
          else if (k === "k") move(-1);
          else if (k === "a" && cur) act([cur.id], "approve");
          else if (k === "h" && cur) act([cur.id], "hide", currentReason(cur));
          else if (k === "p" && cur) act([cur.id], "pin");
          else if (k === "x" && cur) toggleCheck(cur.id);
          else if (k === "u") undo();
          else return;
        }
        e.preventDefault();
      }
      region.addEventListener("keydown", onKey);
      // The single-key setting can change from the palette or Preferences while this screen is open.
      if (typeof ctx.on === "function") ctx.on("shortcuts", function () {
        if (!keysStrip.isConnected) return;
        keepFocus(keysStrip, paintKeys, currentItem);
        if (singleKeys()) undoBtn.setAttribute("aria-keyshortcuts", "U"); else undoBtn.removeAttribute("aria-keyshortcuts");
        paintPreview();
      });

      function visible() {
        return data().filter(function (m) {
          return (modView.tab === "open" ? m.state === "open" : m.state !== "open") && (modView.kind === "all" || m.kind === modView.kind);
        }).sort(function (a, b) {
          return modView.tab === "open" ? (a.flaggedAt < b.flaggedAt ? -1 : 1) : ((b.resolvedAt || "") < (a.resolvedAt || "") ? -1 : 1);
        });
      }
      function paint() {
        const open = data().filter(function (m) { return m.state === "open"; });
        const oldest = open.map(function (m) { return m.flaggedAt; }).sort()[0];
        leadEl.textContent = open.length ? TN("mod.lead", open.length, { time: relMid(oldest) }) : T("mod.leadEmpty");
        undoBtn.disabled = !modView.history.length;
        const list = visible();
        if (!list.some(function (m) { return m.id === modView.selectedId; })) modView.selectedId = list[0] ? list[0].id : null;
        Array.from(modView.checked).forEach(function (id) { if (!list.some(function (m) { return m.id === id; })) modView.checked.delete(id); });
        paintToolbar(open.length);
        keepFocus(bulkHost, paintBulk);
        keepFocus(listHost, function () { paintList(list); }, currentItem);
        paintPreview();
      }
      function paintToolbar(openCount) {
        const hadFocus = toolbar.contains(doc.activeElement) ? doc.activeElement.closest("[role=tablist]") ? "tabs" : "kind" : null;
        const tabs = ui.tabs({ label: T("mod.tabs"), value: modView.tab, items: [
          { value: "open", label: T("mod.tab.open"), count: openCount, id: "adm-mod-open", controls: "adm-mod-panel" },
          { value: "done", label: T("mod.tab.done"), count: data().length - openCount, id: "adm-mod-done", controls: "adm-mod-panel" }],
          onChange: function (v) { modView.tab = v; modView.selectedId = null; modView.checked.clear(); paint(); } });
        const kinds = ui.segmented({ label: T("mod.kindFilter"), size: "sm", value: modView.kind, options: ["all", "news", "source", "repo"].map(function (k) { return { value: k, label: T("mod.kindAll." + k) }; }),
          onChange: function (v) { modView.kind = v; modView.selectedId = null; modView.checked.clear(); paint(); } });
        toolbar.replaceChildren(h("div", { class: "adm-toolbar__tabs" }, tabs), h("div", { class: "adm-toolbar__filters" }, kinds));
        tabPanel.setAttribute("aria-labelledby", "tab-adm-mod-" + modView.tab);
        if (hadFocus === "tabs") { const x = tabs.querySelector('[aria-selected="true"]'); if (x) x.focus({ preventScroll: true }); }
        if (hadFocus === "kind") { const x = kinds.querySelector('[aria-checked="true"]'); if (x) x.focus({ preventScroll: true }); }
      }
      function paintBulk() {
        const ids = Array.from(modView.checked);
        if (!ids.length) { bulkHost.replaceChildren(); return; }
        const items = ids.map(modById).filter(Boolean);
        const pinnable = items.filter(function (m) { return m.kind === "news" && m.state === "open"; });
        const open = items.filter(function (m) { return m.state === "open"; });
        const hideBtn = ui.button({ label: T("mod.bulk.hide", { n: open.length }), icon: "eye-off", iconEnd: "chevron-down", size: "sm", disabled: !open.length, attrs: { "data-focus-key": "mod-bulk-hide" } });
        hideBtn.addEventListener("click", function () {
          ui.menu(hideBtn, [{ heading: T("mod.hideReason") }].concat(HIDE_REASONS.map(function (r) {
            return { label: T("reason." + r), run: function () { act(open.map(function (m) { return m.id; }), "hide", r); } };
          })), { label: T("mod.hideReason") });
        });
        bulkHost.replaceChildren(h("div", { class: "adm-bulk", role: "region", "aria-label": T("bulk.label") },
          h("span", { class: "adm-bulk__count", "aria-live": "polite" }, T("bulk.selected", { n: ids.length })),
          h("div", { class: "adm-bulk__actions" },
            ui.button({ label: T("mod.bulk.approve", { n: open.length }), icon: "check", size: "sm", disabled: !open.length, attrs: { "data-focus-key": "mod-bulk-approve" }, onClick: function () { act(open.map(function (m) { return m.id; }), "approve"); } }),
            hideBtn,
            ui.button({ label: T("mod.bulk.pin", { n: pinnable.length }), icon: "pin", size: "sm", disabled: !pinnable.length, attrs: { "data-focus-key": "mod-bulk-pin" }, onClick: function () { act(pinnable.map(function (m) { return m.id; }), "pin"); } }),
            ui.button({ label: T("bulk.clear"), size: "sm", variant: "ghost", attrs: { "data-focus-key": "mod-bulk-clear" }, onClick: function () { modView.checked.clear(); paint(); } }))));
      }
      function paintList(list) {
        if (!list.length) {
          const all = data();
          const emptyNode = !all.length || (modView.tab === "open" && !all.some(function (m) { return m.state === "open"; }))
            ? emptyCard({ icon: "inbox", title: T("mod.emptyTitle"), text: T("mod.emptyText"),
              actions: all.length ? [ui.button({ label: T("mod.showDone"), attrs: { "data-focus-key": "mod-show-done" }, onClick: function () { modView.tab = "done"; paint(); } })] : [] })
            : modView.tab === "done" && !all.some(function (m) { return m.state !== "open"; })
              ? emptyCard({ icon: "history", title: T("mod.doneEmptyTitle"), text: T("mod.doneEmptyText") })
              : emptyCard({ icon: "filter", title: T("filter.noneTitle"), text: T("mod.kindNone"),
                actions: [ui.button({ label: T("filter.clear"), attrs: { "data-focus-key": "mod-clear" }, onClick: function () { modView.kind = "all"; paint(); } })] });
          listHost.replaceChildren(h("div", { class: "card" }, emptyNode));
          return;
        }
        listHost.replaceChildren(h("ul", { class: "adm-q", role: "list", "aria-label": T("mod.listLabel") }, list.map(function (m) {
          const sel = m.id === modView.selectedId;
          return h("li", { class: "adm-q__item" + (sel ? " is-selected" : ""), "data-id": m.id },
            checkbox({ label: T("mod.select", { title: m.title }), checked: modView.checked.has(m.id), fk: "mod-check-" + m.id, onChange: function () { toggleCheck(m.id); } }),
            h("button", { type: "button", class: "adm-q__main", "aria-current": sel ? "true" : null, "data-focus-key": "mod-item-" + m.id, onClick: function () { select(m.id, true); } },
              h("span", { class: "adm-q__title", lang: m.lang }, m.title),
              h("span", { class: "adm-q__meta" }, ui.icon(KIND_ICON[m.kind] || "flag", 14), h("span", null, T("mod.kind." + m.kind) + " ·"),
                h("span", { class: "adm-origin" }, sourceDot(m.source), originName(m)), langBadge(m.lang)),
              h("span", { class: "adm-q__foot" }, m.state === "open" ? reasonBadge(m) : modStateBadge(m),
                h("time", { class: "t-caption", datetime: m.flaggedAt }, fmt.relative(m.state === "open" ? m.flaggedAt : m.resolvedAt || m.flaggedAt)))));
        })));
      }
      function currentReason(m) {
        const sel = previewHost.querySelector("select[data-reason]");
        return sel && previewHost.contains(sel) && sel.getAttribute("data-reason") === m.id ? sel.value : (HIDE_REASONS.indexOf(m.reason) >= 0 ? m.reason : "other");
      }
      // A flagged duplicate shows the feed item it repeats, with a link to it.
      function originalBlock(m, onDone) {
        const n = m.originalId ? newsById(m.originalId) : null;
        if (!n) return null;
        const id = "adm-orig-" + m.id;
        const at = m.originalAt || new Date(now().getTime() - (n.minutesAgo || 0) * 60000).toISOString();
        return h("section", { class: "adm-orig", "aria-labelledby": id },
          h("h3", { class: "adm-orig__label", id: id }, ui.icon("copy", 14), h("span", null, T("mod.dup.title"))),
          h("p", { class: "adm-orig__title", lang: n.lang }, n.title),
          h("p", { class: "adm-orig__meta" },
            h("span", { class: "adm-origin" }, sourceDot(n.source), n.feed || originName(n)), langBadge(n.lang),
            h("time", { datetime: at, title: fmt.date(at, "datetime") }, fmt.relative(at))),
          n.excerpt ? h("p", { class: "adm-orig__excerpt", lang: n.lang }, n.excerpt) : null,
          ui.button({ label: T("mod.dup.open"), variant: "link", iconEnd: "arrow-right", href: A.href("feed", { item: n.id }),
            attrs: { "data-focus-key": "mod-orig" }, onClick: onDone ? function () { onDone(); } : null }));
      }
      function previewNode(m, onDone) {
        const reasonWrap = ui.select({ label: T("mod.hideReason"), value: HIDE_REASONS.indexOf(m.hideReason) >= 0 ? m.hideReason : "other",
          options: HIDE_REASONS.map(function (r) { return { value: r, label: T("reason." + r) }; }) });
        const reasonSel = reasonWrap.querySelector("select");
        reasonSel.setAttribute("data-reason", m.id);
        reasonSel.setAttribute("data-focus-key", "mod-reason");
        const flagger = m.flaggedBy === "system" ? T("mod.bySystem") : actorName(m.flaggedBy);
        const approveLabel = m.kind === "source" ? T("mod.act.approveSource") : m.kind === "repo" ? T("mod.act.keepRepo") : T("mod.act.approve");
        const hideLabel = m.kind === "repo" ? T("mod.act.excludeRepo") : T("mod.act.hide");
        const done = function (fn) { return function () { if (onDone) onDone(); fn(); }; };
        const keys = singleKeys();
        // A duplicate or spam flag already names the outcome: "Hide" with that reason leads, "Approve" follows.
        const preHide = m.kind !== "repo" && PRESELECT_HIDE.indexOf(m.reason) >= 0;
        let actions;
        if (m.state === "open") {
          const approveBtn = ui.button({ label: approveLabel, icon: "check", variant: preHide ? "secondary" : "primary", attrs: { "aria-keyshortcuts": keys ? "A" : null, "data-focus-key": "mod-approve" }, onClick: done(function () { act([m.id], "approve"); }) });
          const hideBtn = ui.button({ label: preHide ? T("mod.act.hideAs." + reasonSel.value) : hideLabel, icon: "eye-off", variant: preHide ? "primary" : "secondary", attrs: { "aria-keyshortcuts": keys ? "H" : null, "data-focus-key": "mod-hide" }, onClick: done(function () { act([m.id], "hide", reasonSel.value); }) });
          if (preHide) reasonSel.addEventListener("change", function () { hideBtn.querySelector("span").textContent = T("mod.act.hideAs." + reasonSel.value); });
          const pinBtn = ui.button({ label: T("mod.act.pin"), icon: "pin", disabled: m.kind !== "news", attrs: { "aria-keyshortcuts": keys ? "P" : null, "aria-describedby": m.kind !== "news" ? "adm-pin-note-" + m.id : null, "data-focus-key": "mod-pin" }, onClick: done(function () { act([m.id], "pin"); }) });
          actions = h("div", { class: "adm-preview__actions" },
            h("div", { class: "field adm-preview__reason" }, h("label", { class: "field__label", for: reasonSel.id || (reasonSel.id = "adm-reason-" + m.id) }, T("mod.hideReason")), reasonWrap),
            h("div", { class: "adm-preview__buttons" }, preHide ? [hideBtn, approveBtn, pinBtn] : [approveBtn, hideBtn, pinBtn]),
            preHide ? h("p", { class: "t-caption" }, T("mod.preHideNote", { reason: T("reason." + m.reason) })) : null,
            m.kind !== "news" ? h("p", { class: "t-caption", id: "adm-pin-note-" + m.id }, T("mod.pinOnlyNews")) : null);
        } else {
          actions = h("div", { class: "adm-preview__actions" },
            h("div", { class: "cluster" }, modStateBadge(m), m.state === "hidden" ? h("span", { class: "t-sm t-secondary" }, T("mod.hiddenFor", { reason: T("reason." + m.hideReason) })) : null),
            ui.button({ label: T("mod.reopen"), icon: "undo", attrs: { "data-focus-key": "mod-reopen" }, onClick: done(function () { reopen(m); }) }));
        }
        return h("div", { class: "adm-preview" },
          onDone ? null : h("h2", { class: "adm-preview__title", lang: m.lang, id: "adm-preview-title" }, m.title),
          h("div", { class: "adm-preview__meta" }, neutralBadge(T("mod.kind." + m.kind), KIND_ICON[m.kind] || "flag"), reasonBadge(m)),
          h("p", { class: "adm-preview__excerpt", lang: m.lang }, m.excerpt),
          originalBlock(m, onDone),
          h("dl", { class: "adm-dl" },
            h("div", null, h("dt", null, T("mod.origin")), h("dd", null, h("span", { class: "adm-origin" }, sourceDot(m.source), originName(m)))),
            h("div", null, h("dt", null, T("mod.originalLang")), h("dd", null, t("lang." + m.lang))),
            h("div", null, h("dt", null, T("mod.flaggedBy")), h("dd", null, flagger)),
            h("div", null, h("dt", null, T("mod.flaggedAt")), h("dd", null, h("time", { datetime: m.flaggedAt }, fmt.date(m.flaggedAt, "datetime") + " · " + fmt.relative(m.flaggedAt)))),
            h("div", null, h("dt", null, T("mod.itemId")), h("dd", { class: "t-mono" }, m.id))),
          ui.button({ label: m.kind === "source" ? T("mod.openSources") : T("mod.openOriginal"), variant: "link", iconEnd: m.kind === "source" ? "arrow-right" : "external-link",
            href: m.kind === "source" ? A.href("admin-sources", { status: "pending" }) : null,
            onClick: m.kind === "source" ? null : function () { ui.toast(T("mod.originalToast"), { tone: "info" }); } }),
          actions);
      }
      function paintPreview() {
        const m = modById(modView.selectedId);
        keepFocus(previewHost, function () {
          if (!m) {
            previewHost.replaceChildren(h("h2", { class: "sr-only", id: "adm-preview-title" }, T("mod.previewEmpty")),
              emptyCard({ icon: "eye", title: T("mod.previewEmpty"), text: T(singleKeys() ? "mod.previewEmptyText" : "mod.previewEmptyTextArrows") }));
            return;
          }
          previewHost.replaceChildren(previewNode(m));
        }, function () { return listHost.querySelector('.adm-q__main[aria-current="true"]') || firstFocusable(listHost); });
      }
      function select(id, fromClick) {
        modView.selectedId = id;
        keepFocus(listHost, function () { paintList(visible()); });
        paintPreview();
        const btn = listHost.querySelector('[data-focus-key="mod-item-' + id + '"]');
        if (btn && !fromClick) { btn.focus({ preventScroll: true }); btn.scrollIntoView({ block: "nearest" }); }
        if (fromClick && !isDesktopSplit()) {
          const m = modById(id);
          const holder = {};
          holder.dlg = ui.dialog({ title: m.title, sheet: true, body: previewNode(m, function () { if (holder.dlg && holder.dlg.close) holder.dlg.close(null); }) });
          const titleEl = holder.dlg.el && holder.dlg.el.querySelector(".dialog__title");
          if (titleEl) titleEl.setAttribute("lang", m.lang);
        }
      }
      function move(delta) {
        const list = visible();
        if (!list.length) return;
        let i = list.findIndex(function (m) { return m.id === modView.selectedId; });
        i = Math.max(0, Math.min(list.length - 1, (i < 0 ? 0 : i + delta)));
        select(list[i].id, false);
      }
      function toggleCheck(id) {
        if (modView.checked.has(id)) modView.checked.delete(id); else modView.checked.add(id);
        keepFocus(bulkHost, paintBulk);
        keepFocus(listHost, function () { paintList(visible()); });
      }
      function act(ids, action, reason) {
        let items = ids.map(modById).filter(function (m) { return m && m.state === "open"; });
        if (!items.length) return;
        if (action === "approve") {
          const proposals = items.filter(function (m) { return m.kind === "source"; });
          if (proposals.length && items.length === 1) {
            const src = sourceForModeration(proposals[0]);
            if (!src) { ui.toast(T("mod.sourceMissing"), { tone: "warn" }); return; }
            openSourceDialog(src, { approve: true }).then(function (res) {
              if (!res) { refocus("mod-item-" + proposals[0].id); return; }
              modView.history.push({ action: "approve", prev: [{ id: proposals[0].id, state: "open", hideReason: proposals[0].hideReason }], viaSource: true });
              ui.toast(T("src.toast.approvedOne", { name: src.name }), { tone: "pos" });
              afterAct(items, "approve");
            });
            return;
          }
          if (proposals.length) ui.toast(TN("mod.toast.proposalsSkipped", proposals.length), { tone: "warn" });
          items = items.filter(function (m) { return m.kind !== "source"; });
        }
        if (action === "pin") {
          const skipped = items.filter(function (m) { return m.kind !== "news"; });
          if (skipped.length) ui.toast(T("mod.pinOnlyNews"), { tone: "warn" });
          items = items.filter(function (m) { return m.kind === "news"; });
        }
        if (!items.length) return;
        const prev = items.map(function (m) { return { id: m.id, state: m.state, hideReason: m.hideReason }; });
        items.forEach(function (m) {
          m.state = action === "approve" ? "approved" : action === "hide" ? "hidden" : "pinned";
          m.resolvedAt = now().toISOString();
          if (action === "hide") m.hideReason = reason || "other";
          if (action === "hide" && m.kind === "source") rejectProposalSource(m);
          logAudit({ action: modAuditAction(m, action), target: m.kind === "repo" ? m.title : m.id, before: { state: "open" },
            after: action === "hide" ? { state: m.state, reason: m.hideReason } : { state: m.state },
            reason: action === "hide" ? T("reason." + m.hideReason) : null });
          if (action === "pin") addStory(storyFromModeration(m));
        });
        modView.history.push({ action: action, prev: prev });
        const n = items.length;
        const msg = TN("mod.toast." + action, n);
        ui.toast(msg, { tone: action === "hide" ? "neutral" : "pos", action: { label: t("ui.undo"), run: undo } });
        afterAct(items, action);
      }
      function afterAct(items, action) {
        const before = data().filter(function (m) { return m.state === "open" || items.indexOf(m) >= 0; })
          .filter(function (m) { return modView.kind === "all" || m.kind === modView.kind; })
          .sort(function (a, b) { return a.flaggedAt < b.flaggedAt ? -1 : 1; });
        const idx = before.findIndex(function (m) { return m.id === items[0].id; });
        const nextOpen = before.filter(function (m) { return items.indexOf(m) < 0; });
        const next = nextOpen[Math.min(idx, nextOpen.length - 1)] || null;
        items.forEach(function (m) { modView.checked.delete(m.id); });
        const dx = action === "approve" ? 24 : action === "hide" ? -24 : 0;
        const rows = items.map(function (m) { return listHost.querySelector('[data-id="' + m.id + '"]'); }).filter(Boolean);
        let anim = null;
        rows.forEach(function (row) {
          // The authored moment on this screen: a decided item leaves in the direction of the decision.
          anim = A.motion.animate(row, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: dx ? "translateX(" + dx + "px)" : "translateY(-8px)" }], { duration: dur("--dur-2"), easing: A.token("--ease-in"), fill: "forwards" }) || anim;
        });
        const finish = function () {
          if (modView.tab === "open") modView.selectedId = next ? next.id : null;
          paint();
          const target = modView.selectedId ? listHost.querySelector('[data-focus-key="mod-item-' + modView.selectedId + '"]') : null;
          if (target) target.focus({ preventScroll: true }); else refocus("mod-undo");
          say(live, T("mod.announce", { action: TN("mod.toast." + action, items.length), next: next ? next.title : T("mod.announceEmpty") }));
        };
        if (anim) anim.finished.then(finish, finish); else finish();
      }
      function rejectProposalSource(m) {
        const src = sourceForModeration(m);
        if (!src || src.status !== "pending") return;
        logAudit({ action: "source.reject", target: src.id, before: { status: "pending" }, after: { status: "disabled" }, reason: T("reason." + m.hideReason) });
        src.status = "disabled";
        m.rejectedSource = src.id;
      }
      function restoreProposalSource(m) {
        const src = m.rejectedSource && S.sources.find(function (x) { return x.id === m.rejectedSource; });
        delete m.rejectedSource;
        if (!src || src.status !== "disabled") return;
        logAudit({ action: "source.update", target: src.id, before: { status: "disabled" }, after: { status: "pending" }, reason: T("audit.undoReason") });
        src.status = "pending";
      }
      function reopen(m) {
        const from = m.state;
        restoreProposalSource(m);
        if (from === "pinned") removeStory(m.id);
        logAudit({ action: "item.restore", target: m.kind === "repo" ? m.title : m.id, before: { state: from }, after: { state: "open" } });
        m.state = "open";
        delete m.resolvedAt;
        paint();
        ui.toast(T("mod.toast.reopened"), { tone: "pos" });
        say(live, T("mod.toast.reopened"));
      }
      function undo() {
        const last = modView.history.pop();
        if (!last) { ui.toast(T("mod.nothingToUndo")); return; }
        last.prev.forEach(function (p) {
          const m = modById(p.id);
          if (!m) return;
          const from = m.state;
          if (from === "pinned") removeStory(m.id);
          if (last.viaSource) {
            const src = sourceForModeration(m);
            if (src) { logAudit({ action: "source.update", target: src.id, before: { status: src.status }, after: { status: "pending" }, reason: T("audit.undoReason") }); src.status = "pending"; }
          }
          restoreProposalSource(m);
          logAudit({ action: "item.restore", target: m.kind === "repo" ? m.title : m.id, before: { state: from }, after: { state: "open" }, reason: T("audit.undoReason") });
          m.state = p.state;
          m.hideReason = p.hideReason;
          delete m.resolvedAt;
        });
        if (modView.tab === "open") modView.selectedId = last.prev[0].id;
        paint();
        const target = listHost.querySelector('[data-focus-key="mod-item-' + modView.selectedId + '"]');
        if (target) target.focus({ preventScroll: true });
        ui.toast(T("toast.undone"), { tone: "pos" });
        say(live, T("toast.undone"));
      }
    }
  }

  /* ================= Digest editor ================= */
  // The issue being edited is the next one to go out (24 Nov): the sample data shows the 23 Nov issue already published.
  function storyFromNews(n) { return { id: n.id, title: n.title, lang: n.lang, source: n.source, feed: n.feed || null, topic: n.topic || null }; }
  function storyFromModeration(m) { return { id: m.id, title: m.title, lang: m.lang, source: m.source, feed: null, topic: null, pinned: true }; }
  function digestState() {
    if (S.digest) return S.digest;
    const news = AV.news || [];
    const pick = ["n1", "n3", "n5", "n8", "n2", "n11", "n7", "n6"];
    S.digest = {
      day: "2026-11-24",
      date: "2026-11-24",
      time: "07:00",
      status: "draft",
      scheduledAt: null,
      publishedAt: null,
      stories: pick.map(function (id) { return news.find(function (n) { return n.id === id; }); }).filter(Boolean).map(storyFromNews),
      // Sample editorial copy for the prototype.
      note: {
        vi: "Sáng nay có hai tin đáng đọc kỹ: mô hình 70B chạy trên một GPU phổ thông, và uv 0.9 chia sẻ lockfile giữa các nền tảng. Cuối bản tin là vụ tấn công chuỗi cung ứng ẩn trong test fixture suốt tám tháng.",
        en: ""
      }
    };
    return S.digest;
  }
  function addStory(st) {
    const d = digestState();
    if (d.status === "published" || d.stories.some(function (s) { return s.id === st.id; })) return false;
    d.stories.push(st);
    return true;
  }
  function removeStory(id) { const d = digestState(); d.stories = d.stories.filter(function (s) { return s.id !== id; }); }
  function storyOrigin(st) { return st.feed || originName(st); }
  function PV(key, lang, vars) { return t("adm.dg.pv." + key + "." + lang, vars); }
  function issueDate(d) { return new Date(d.day + "T12:00:00+07:00"); }
  function publishAt(date, time) { return new Date(date + "T" + time + ":00+07:00"); }
  const NOTE_MAX = 320;

  function renderDigests(ctx) {
    const live = announcer();
    const host = h("div", { class: "adm-host" });
    let d = digestState();
    const leadEl = h("div", { class: "adm-lead-row" });
    gate(ctx, host, "list:6", build);
    return page({ title: t("route.admin-digests"), lead: leadEl, body: h("div", null, host, live) });

    function build(el, opt) {
      // Review state: show the editor with nothing in it, without touching the shared draft.
      if (opt.empty) d = Object.assign({}, d, { stories: [], note: { vi: "", en: "" } });
      let pvLang = A.locale;
      const todayPub = S.audit.find(function (e) { return e.action === "digest.publish" && e.target === "2026-11-23"; });
      const storiesHost = h("div");
      const pvHost = h("div", { class: "adm-pv-host" });
      const checkHost = h("div");
      const statusHost = h("div");
      const pastHost = h("div");
      const pastLayout = tableLayout(ctx, pastHost, function () { paintPast(); });

      // Editor's note fields, one per language; the text keeps its own language.
      const noteField = function (lang) {
        const ta = h("textarea", { class: "textarea adm-note", rows: "4", maxlength: String(NOTE_MAX), lang: lang });
        ta.value = d.note[lang] || "";
        const f = ui.field({ label: T("dg.note." + lang), input: ta, help: T("dg.noteCount", { n: ta.value.length, max: NOTE_MAX }) });
        const help = f.querySelector(".field__help");
        ta.addEventListener("input", function () {
          d.note[lang] = ta.value;
          help.textContent = T("dg.noteCount", { n: ta.value.length, max: NOTE_MAX });
          paintPreview();
          paintChecks();
        });
        return { field: f, input: ta };
      };
      const noteVi = noteField("vi");
      const noteEn = noteField("en");

      const dateIn = h("input", { class: "input", type: "date", min: "2026-11-23", value: d.date });
      const timeIn = h("input", { class: "input input--mono", type: "time", step: "300", value: d.time });
      const fDate = ui.field({ label: T("dg.date"), input: dateIn });
      const fTime = ui.field({ label: T("dg.time"), input: timeIn, help: T("dg.tz") });
      dateIn.addEventListener("change", function () { d.date = dateIn.value || d.date; paintChecks(); });
      timeIn.addEventListener("change", function () { d.time = timeIn.value || d.time; paintChecks(); });

      const pvSeg = ui.segmented({ label: T("dg.preview.lang"), size: "sm", value: pvLang, options: [
        { value: "vi", label: t("lang.vi") }, { value: "en", label: t("lang.en") }], onChange: function (v) { pvLang = v; paintPreview(); } });

      el.replaceChildren(
        todayPub ? h("p", { class: "adm-note-line t-sm t-secondary" }, ui.icon("check-circle", 16),
          h("span", null, T("dg.todayPublished", { date: fmt.date("2026-11-23T12:00:00+07:00", "day"), time: fmt.date(todayPub.at, "time") }), " "),
          h("a", { href: A.href("digest") }, T("dg.todayOpen"))) : null,
        h("div", { class: "adm-digest" },
          panel({ id: "stories", title: T("dg.stories.title"), sub: T("dg.stories.sub"), body: storiesHost }),
          panel({ id: "publish", title: T("dg.publish.panel"), cls: "adm-digest__publish", body: h("div", { class: "stack", style: { "--gap": "var(--sp-4)" } },
            statusHost, h("div", { class: "form-grid adm-when" }, fDate, fTime), checkHost) })),
        h("div", { class: "adm-digest adm-digest--compose" },
          panel({ id: "note", title: T("dg.note.title"), sub: T("dg.note.sub"), body: h("div", { class: "stack", style: { "--gap": "var(--sp-4)" } }, noteVi.field, noteEn.field) }),
          panel({ id: "preview", title: T("dg.preview.title"), end: pvSeg, body: pvHost })),
        section({ id: "past", title: T("dg.past.title"), sub: T("dg.past.sub"), body: pastHost }));
      const locked = function () { return d.status === "published"; };
      paintAll();

      function paintAll() {
        paintLead();
        keepFocus(storiesHost, paintStories);
        paintPreview();
        paintChecks();
        paintPast();
      }
      function paintLead() {
        leadEl.replaceChildren(
          h("p", { class: "t-lead" }, T("dg.lead", { date: fmt.date(issueDate(d), "long") })),
          d.status === "published" ? statusBadge("ok", T("digest.status.published"))
            : d.status === "scheduled" ? statusBadge("pending", T("digest.status.scheduled")) : statusBadge("off", T("digest.status.draft")));
      }
      function paintStories() {
        if (!d.stories.length) {
          storiesHost.replaceChildren(emptyCard({ icon: "book-open", title: T("dg.stories.emptyTitle"), text: T("dg.stories.emptyText"), actions: locked() ? [] : [addButton()] }));
          return;
        }
        const helpId = "adm-story-help";
        const list = h("ol", { class: "adm-stories", "aria-describedby": helpId }, d.stories.map(function (st, i) {
          const first = i === 0, last = i === d.stories.length - 1;
          const handle = h("button", { type: "button", class: "adm-story__handle", "data-focus-key": "story-handle-" + st.id,
            "aria-label": T("dg.handle", { title: st.title, pos: i + 1, n: d.stories.length }), "aria-describedby": helpId, disabled: locked() || null }, ui.icon("drag", 18));
          handle.addEventListener("keydown", function (e) {
            const map = { ArrowUp: -1, ArrowDown: 1, Home: -999, End: 999 };
            if (!(e.key in map)) return;
            e.preventDefault();
            moveStory(st.id, map[e.key], "story-handle-" + st.id);
          });
          handle.addEventListener("pointerdown", function (e) { startDrag(e, handle); });
          return h("li", { class: "adm-story", "data-id": st.id },
            handle,
            h("span", { class: "adm-story__pos t-num", "aria-hidden": "true" }, String(i + 1)),
            h("div", { class: "adm-story__main" },
              h("span", { class: "adm-story__title", lang: st.lang }, st.title),
              h("span", { class: "adm-story__meta" }, h("span", null, storyOrigin(st)), langBadge(st.lang),
                st.pinned ? neutralBadge(T("dg.pinned"), "pin") : null)),
            locked() ? null : h("div", { class: "adm-story__btns" },
              ui.iconButton({ icon: "arrow-up", label: T("dg.up", { title: st.title }), size: "sm", disabled: first, attrs: { "data-focus-key": "story-up-" + st.id }, onClick: function () { moveStory(st.id, -1, first ? null : (i - 1 === 0 ? "story-down-" + st.id : "story-up-" + st.id)); } }),
              ui.iconButton({ icon: "arrow-down", label: T("dg.down", { title: st.title }), size: "sm", disabled: last, attrs: { "data-focus-key": "story-down-" + st.id }, onClick: function () { moveStory(st.id, 1, i + 1 === d.stories.length - 1 ? "story-up-" + st.id : "story-down-" + st.id); } }),
              ui.iconButton({ icon: "x", label: T("dg.remove", { title: st.title }), size: "sm", attrs: { "data-focus-key": "story-rm-" + st.id }, onClick: function () { dropStory(st, i); } })));
        }));
        storiesHost.replaceChildren(list,
          h("p", { class: "t-caption", id: helpId }, locked() ? T("dg.lockedHelp") : T("dg.reorderHelp")),
          h("div", { class: "adm-stories__foot" },
            locked() ? null : addButton(),
            h("span", { class: "t-caption" }, T("dg.reposAuto"))));
      }
      function addButton() {
        const btn = ui.button({ label: T("dg.add"), icon: "plus", size: "sm", attrs: { "data-focus-key": "story-add" } });
        btn.addEventListener("click", function () {
          const used = d.stories.map(function (s) { return s.id; });
          const pool = (AV.news || []).filter(function (n) { return used.indexOf(n.id) < 0; });
          if (!pool.length) { ui.toast(T("dg.addNone")); return; }
          ui.menu(btn, [{ heading: T("dg.addHeading") }].concat(pool.map(function (n) {
            return { node: h("button", { type: "button", class: "menu-item adm-add-item", role: "menuitem", tabindex: "-1", onClick: function () {
              if (!locked() && !d.stories.some(function (s) { return s.id === n.id; })) {
                d.stories.push(storyFromNews(n));
                paintAll();
                ui.toast(T("dg.added", { title: n.title }), { tone: "pos" });
                refocus("story-handle-" + n.id);
              }
            } }, h("span", { class: "menu-item__label", lang: n.lang }, n.title), h("span", { class: "menu-item__end t-caption" }, (n.feed || t("src." + n.source)))) };
          })), { label: T("dg.addHeading") });
        });
        return btn;
      }
      function flip(fn) {
        const list = storiesHost.querySelector(".adm-stories");
        const before = {};
        if (list) Array.prototype.forEach.call(list.children, function (r) { before[r.getAttribute("data-id")] = r.getBoundingClientRect().top; });
        fn();
        const after = storiesHost.querySelector(".adm-stories");
        if (!after) return;
        // The authored moment on this screen: rows glide to their new positions.
        Array.prototype.forEach.call(after.children, function (r) {
          const b = before[r.getAttribute("data-id")];
          if (b == null) return;
          const dy = b - r.getBoundingClientRect().top;
          if (Math.abs(dy) > 1) A.motion.animate(r, [{ transform: "translateY(" + dy + "px)" }, { transform: "none" }], { duration: dur("--dur-3") });
        });
      }
      function moveStory(id, delta, focusKey) {
        if (locked()) return;
        const i = d.stories.findIndex(function (s) { return s.id === id; });
        const j = Math.max(0, Math.min(d.stories.length - 1, i + delta));
        if (i < 0 || i === j) return;
        const st = d.stories.splice(i, 1)[0];
        d.stories.splice(j, 0, st);
        flip(function () { keepFocus(storiesHost, paintStories); });
        if (focusKey) refocus(focusKey);
        paintPreview();
        say(live, T("dg.moved", { title: st.title, pos: j + 1, n: d.stories.length }));
      }
      function dropStory(st, i) {
        d.stories = d.stories.filter(function (s) { return s.id !== st.id; });
        flip(paintStories);
        paintPreview();
        paintChecks();
        const next = d.stories[Math.min(i, d.stories.length - 1)];
        refocus(next ? "story-rm-" + next.id : "story-add");
        ui.toast(T("dg.removed", { title: st.title }), { action: { label: t("ui.undo"), run: function () {
          d.stories.splice(Math.min(i, d.stories.length), 0, st);
          flip(paintStories);
          paintPreview();
          paintChecks();
          refocus("story-handle-" + st.id);
        } } });
      }
      function startDrag(e, handle) {
        if (locked() || (e.pointerType === "mouse" && e.button !== 0)) return;
        const row = handle.closest(".adm-story");
        const list = row && row.parentElement;
        if (!row || !list) return;
        e.preventDefault();
        const pid = e.pointerId;
        try { handle.setPointerCapture(pid); } catch (err) { /* capture not available */ }
        let originY = e.clientY, ended = false;
        const startOrder = d.stories.map(function (s) { return s.id; }).join("|");
        row.classList.add("is-dragging");
        list.classList.add("is-sorting");
        function shift(sibling, before) {
          const oldTop = row.offsetTop;
          const sibTop = sibling.getBoundingClientRect().top;
          list.insertBefore(row, before ? sibling : sibling.nextSibling);
          originY += row.offsetTop - oldTop;
          const dy = sibTop - sibling.getBoundingClientRect().top;
          A.motion.animate(sibling, [{ transform: "translateY(" + dy + "px)" }, { transform: "none" }], { duration: dur("--dur-2") });
        }
        function onMove(ev) {
          if (ev.pointerId !== pid) return;
          let off = ev.clientY - originY;
          const prev = row.previousElementSibling, next = row.nextElementSibling;
          if (next && off > next.offsetHeight / 2) { shift(next, false); off = ev.clientY - originY; }
          else if (prev && off < -prev.offsetHeight / 2) { shift(prev, true); off = ev.clientY - originY; }
          row.style.transform = "translateY(" + off + "px)";
        }
        function end(ev) {
          if (ended || (ev && ev.pointerId != null && ev.pointerId !== pid)) return;
          ended = true;
          handle.removeEventListener("pointermove", onMove);
          handle.removeEventListener("pointerup", end);
          handle.removeEventListener("pointercancel", end);
          handle.removeEventListener("lostpointercapture", end);
          window.removeEventListener("blur", end);
          try { handle.releasePointerCapture(pid); } catch (err) { /* already released */ }
          const from = row.style.transform;
          row.style.transform = "";
          row.classList.remove("is-dragging");
          list.classList.remove("is-sorting");
          if (from) A.motion.animate(row, [{ transform: from }, { transform: "none" }], { duration: dur("--dur-2") });
          const ids = Array.prototype.map.call(list.children, function (r) { return r.getAttribute("data-id"); });
          d.stories.sort(function (a, b) { return ids.indexOf(a.id) - ids.indexOf(b.id); });
          if (ids.join("|") !== startOrder) {
            const st = d.stories.find(function (s) { return s.id === row.getAttribute("data-id"); });
            keepFocus(storiesHost, paintStories);
            paintPreview();
            say(live, T("dg.moved", { title: st.title, pos: ids.indexOf(st.id) + 1, n: ids.length }));
          }
        }
        handle.addEventListener("pointermove", onMove);
        handle.addEventListener("pointerup", end);
        handle.addEventListener("pointercancel", end);
        handle.addEventListener("lostpointercapture", end);
        window.addEventListener("blur", end);
        // Leaving the route mid-drag must not leave the window listener behind.
        ctx.cleanup(function () { end(); });
      }

      function paintPreview() {
        const dateText = new Intl.DateTimeFormat(pvLang === "vi" ? "vi-VN" : "en-US", { timeZone: "Asia/Ho_Chi_Minh", weekday: "long", day: "numeric", month: "long" }).format(issueDate(d));
        const note = (d.note[pvLang] || "").trim();
        pvHost.replaceChildren(h("article", { class: "adm-pv", lang: pvLang, "aria-label": T("dg.preview.label", { lang: t("lang." + pvLang) }) },
          h("h3", { class: "adm-pv__title" }, PV("issue", pvLang, { date: dateText })),
          note ? h("p", { class: "adm-pv__note" }, note)
            : h("p", { class: "adm-pv__missing" }, ui.icon("alert-triangle", 16), h("span", null, PV("noNote", pvLang))),
          d.stories.length ? h("ol", { class: "adm-pv__list" }, d.stories.slice(0, 4).map(function (st) {
            return h("li", null, h("span", { class: "adm-pv__story", lang: st.lang }, st.title), h("span", { class: "adm-pv__src" }, storyOrigin(st)));
          })) : h("p", { class: "adm-pv__missing" }, ui.icon("alert-triangle", 16), h("span", null, PV("noStories", pvLang))),
          h("p", { class: "adm-pv__foot" }, PV("count", pvLang, { n: d.stories.length }))));
      }

      function checks() {
        const at = publishAt(d.date, d.time);
        const minAt = new Date(now().getTime() + 10 * 60000);
        return [
          { key: "stories", ok: d.stories.length >= 5, text: T("dg.check.stories", { n: d.stories.length }) },
          { key: "vi", ok: (d.note.vi || "").trim().length >= 20, text: T("dg.check.noteVi") },
          { key: "en", ok: (d.note.en || "").trim().length >= 20, text: T("dg.check.noteEn") },
          { key: "time", ok: !isNaN(at.getTime()) && at > minAt, text: T("dg.check.time") }
        ];
      }
      function paintChecks() {
        const list = checks();
        const bad = list.filter(function (c) { return !c.ok; });
        const timeBad = bad.some(function (c) { return c.key === "time"; });
        setFieldError(fTime, timeIn, d.status === "draft" && timeBad ? T("dg.err.time") : null);
        const isDraft = d.status === "draft";
        dateIn.disabled = !isDraft;
        timeIn.disabled = !isDraft;
        noteVi.input.readOnly = locked();
        noteEn.input.readOnly = locked();
        const listEl = locked() ? null : h("ul", { class: "adm-checks", "aria-label": T("dg.checks") }, list.map(function (c) {
          return h("li", { class: c.ok ? "is-ok" : "is-bad" }, ui.icon(c.ok ? "check-circle" : "alert-circle", 16, { title: c.ok ? T("dg.check.okWord") : T("dg.check.badWord") }), h("span", null, c.text));
        }));
        const at = publishAt(d.date, d.time);
        let buttons = null, statusLine;
        if (d.status === "published") {
          statusLine = ui.banner({ tone: "pos", title: T("dg.published", { time: fmt.date(d.publishedAt, "datetime") }), text: T("dg.publishedText"),
            actions: [ui.button({ label: T("dg.openDigest"), size: "sm", href: A.href("digest"), iconEnd: "arrow-right" })] });
        } else if (d.status === "scheduled") {
          statusLine = h("div", { class: "adm-when-line" }, ui.icon("clock", 16), h("span", null, T("dg.scheduledFor", { when: fmt.date(d.scheduledAt, "datetime") })));
          buttons = h("div", { class: "adm-publish-btns" },
            ui.button({ label: T("dg.unschedule"), variant: "ghost", attrs: { "data-focus-key": "dg-unschedule" }, onClick: unschedule }),
            ui.button({ label: T("dg.publishNow"), icon: "upload", disabled: !!bad.filter(function (c) { return c.key !== "time"; }).length, attrs: { "data-focus-key": "dg-now" }, onClick: publishNow }));
        } else {
          statusLine = h("p", { class: "t-sm t-secondary" }, bad.length ? TN("dg.blocked", bad.length) : T("dg.ready", { when: isNaN(at.getTime()) ? "" : fmt.date(at, "datetime") }));
          buttons = h("div", { class: "adm-publish-btns" },
            ui.button({ label: T("dg.publishNow"), icon: "upload", disabled: !!bad.filter(function (c) { return c.key !== "time"; }).length, attrs: { "data-focus-key": "dg-now" }, onClick: publishNow }),
            ui.button({ label: T("dg.schedule"), icon: "calendar", variant: "primary", disabled: !!bad.length, attrs: { "data-focus-key": "dg-schedule" }, onClick: schedule }));
        }
        keepFocus(statusHost, function () { statusHost.replaceChildren(statusLine); });
        keepFocus(checkHost, function () { checkHost.replaceChildren(h("div", { class: "stack", style: { "--gap": "var(--sp-3)" } }, listEl, buttons)); });
        const hp = fTime.querySelector(".field__help");
        if (hp) hp.textContent = d.status === "scheduled" ? T("dg.unscheduleToEdit") : T("dg.tz");
      }
      function schedule() {
        const at = publishAt(d.date, d.time);
        ui.confirm({ title: T("dg.scheduleConfirm.title", { date: fmt.date(issueDate(d), "day") }),
          message: TN("dg.scheduleConfirm.text", d.stories.length, { when: fmt.date(at, "datetime") }),
          confirmLabel: T("dg.schedule") }).then(function (ok) {
          if (!ok) return;
          d.status = "scheduled";
          d.scheduledAt = at.toISOString();
          logAudit({ action: "digest.schedule", target: d.day, before: { status: "draft" }, after: { status: "scheduled", publishAt: d.scheduledAt } });
          paintAll();
          ui.toast(T("dg.toast.scheduled", { when: fmt.date(at, "datetime") }), { tone: "pos" });
          refocus("dg-unschedule");
        });
      }
      function unschedule() {
        logAudit({ action: "digest.unschedule", target: d.day, before: { status: "scheduled", publishAt: d.scheduledAt }, after: { status: "draft" } });
        d.status = "draft";
        d.scheduledAt = null;
        paintAll();
        ui.toast(T("dg.toast.unscheduled"));
        refocus("dg-schedule");
      }
      function publishNow() {
        ui.confirm({ title: T("dg.publishConfirm.title", { date: fmt.date(issueDate(d), "day") }),
          message: TN("dg.publishConfirm.text", d.stories.length),
          confirmLabel: T("dg.publishNow") }).then(function (ok) {
          if (!ok) return;
          const prev = d.status;
          d.status = "published";
          d.publishedAt = now().toISOString();
          logAudit({ action: "digest.publish", target: d.day, before: { status: prev }, after: { status: "published", stories: d.stories.length } });
          S.pastDigests.unshift({ id: d.day, date: d.day, status: "published", stories: d.stories.length, repos: 5,
            releases: d.stories.filter(function (s) { return s.source === "release"; }).length,
            headline: { vi: d.stories[0] ? d.stories[0].title : "", en: d.stories[0] ? d.stories[0].title : "" }, headlineLang: d.stories[0] ? d.stories[0].lang : null, fresh: true });
          paintAll();
          ui.toast(T("dg.toast.published"), { tone: "pos" });
          say(live, T("dg.toast.published"));
        });
      }
      function paintPast() {
        const rows = opt.empty ? [] : S.pastDigests;
        if (!rows.length) { pastHost.replaceChildren(h("div", { class: "card" }, emptyCard({ icon: "calendar", title: T("dg.past.emptyTitle"), text: T("dg.past.emptyText") }))); return; }
        const day = function (p) { return h("time", { datetime: p.date }, fmt.date(p.date + "T12:00:00+07:00", "medium")); };
        const headline = function (p) { return h("span", { lang: p.headlineLang || null }, p.headlineLang ? p.headline.vi : A.loc(p.headline)); };
        const openBtn = function (p) {
          return ui.button({ label: T("dg.past.open"), size: "sm", variant: "ghost", iconEnd: "arrow-right", href: A.href("digest-" + p.date),
            attrs: { "aria-label": T("dg.past.openLabel", { date: fmt.date(p.date + "T12:00:00+07:00", "medium") }), "data-focus-key": "past-" + p.date } });
        };
        // Cards: the issue (day and headline), its status and Open lead; the counts follow.
        const paintCards = function () {
          pastHost.replaceChildren(cardList(T("dg.past.title"), rows.map(function (p) {
            return rowCard({
              id: p.date, cls: p.fresh ? "adm-fresh" : null,
              title: h("div", { class: "adm-card__lines" }, h("span", { class: "t-strong" }, day(p)), headline(p)),
              status: statusBadge("ok", T("digest.status.published")),
              action: openBtn(p),
              facts: [
                { label: T("dg.past.stories"), value: h("span", { class: "t-num" }, fmt.number(p.stories)) },
                { label: T("dg.past.repos"), value: h("span", { class: "t-num" }, fmt.number(p.repos)) },
                { label: T("dg.past.releases"), value: h("span", { class: "t-num" }, fmt.number(p.releases)) }]
            });
          })));
        };
        if (pastLayout.useCards()) { paintCards(); return; }
        pastHost.replaceChildren(h("div", { class: "table-wrap" }, h("table", { class: "table adm-table" },
          h("caption", { class: "sr-only" }, T("dg.past.title")),
          h("thead", null, h("tr", null,
            h("th", { scope: "col" }, T("dg.past.date")),
            h("th", { scope: "col" }, T("dg.past.headline")),
            h("th", { scope: "col", class: "num" }, T("dg.past.stories")),
            h("th", { scope: "col", class: "num" }, T("dg.past.repos")),
            h("th", { scope: "col", class: "num" }, T("dg.past.releases")),
            h("th", { scope: "col" }, T("col.status")),
            h("th", { scope: "col", class: "col-shrink" }, h("span", { class: "sr-only" }, T("col.actions"))))),
          h("tbody", null, rows.map(function (p) {
            return h("tr", { class: p.fresh ? "adm-fresh" : null },
              h("td", { class: "adm-nowrap" }, day(p)),
              h("td", { class: "adm-headline-cell" }, headline(p)),
              h("td", { class: "num" }, fmt.number(p.stories)),
              h("td", { class: "num" }, fmt.number(p.repos)),
              h("td", { class: "num" }, fmt.number(p.releases)),
              h("td", null, statusBadge("ok", T("digest.status.published"))),
              h("td", { class: "col-shrink" }, openBtn(p)));
          })))));
        if (pastLayout.overflows()) paintCards();
      }
    }
  }

  /* ================= Users and roles ================= */
  const userView = { q: "", role: "all", status: "all", sort: "name", dir: "ascending", page: 1 };
  const USER_PAGE = 10;
  function activeAdmins() { return S.users.filter(function (u) { return u.role === "admin" && u.status === "active"; }); }
  function roleBlockers(u) {
    const r = [];
    if (u.role === "admin") {
      if (u.id === me().id) r.push(T("users.guard.self"));
      if (u.status === "active" && activeAdmins().length <= 1) r.push(T("users.guard.lastAdmin"));
    } else if (u.status === "suspended") r.push(T("users.guard.suspended"));
    return r;
  }
  function suspendBlockers(u) {
    const r = [];
    if (u.status !== "active") return r;
    if (u.id === me().id) r.push(T("users.guard.selfSuspend"));
    if (u.role === "admin" && activeAdmins().length <= 1) r.push(T("users.guard.lastAdmin"));
    return r;
  }
  // Role is not a status: neutral, told apart by the shield or person icon and the word.
  function roleBadge(u) { return ui.badge(t("role." + u.role), null, { icon: u.role === "admin" ? "shield" : "user" }); }
  function userStatusBadge(u) { return u.status === "active" ? statusBadge("ok", T("users.status.active")) : statusBadge("blocked", T("users.status.suspended")); }
  function guardNote(id, reasons) {
    if (!reasons.length) return null;
    return h("div", { class: "adm-guard", id: id }, ui.icon("lock", 16), h("div", { class: "adm-guard__text" }, reasons.map(function (r) { return h("p", null, r); })));
  }

  const USER_SORTS = [["name", "ascending"], ["name", "descending"], ["joined", "descending"], ["joined", "ascending"], ["lastSeen", "descending"], ["lastSeen", "ascending"]];
  function renderUsers(ctx) {
    const live = announcer();
    const host = h("div", { class: "adm-host" });
    let repaint = function () {};
    const layout = tableLayout(ctx, host, function () { repaint(); });
    gate(ctx, host, "table:8", build);
    return page({ title: t("route.admin-users"), lead: h("p", { class: "t-lead" }, T("users.lead")), body: h("div", null, host, live) });

    function build(el, opt) {
      const data = function () { return opt.empty ? [] : S.users; };
      const search = searchInput({ label: T("users.search"), placeholder: T("users.searchPh"), value: userView.q, onInput: function (v) { userView.q = v; userView.page = 1; paint(); } });
      search.querySelector("input").classList.add("input--sm");
      search.querySelector("input").setAttribute("data-focus-key", "users-search");
      const roleSel = ui.select({ size: "sm", label: T("users.filter.role"), value: userView.role, options: [
        { value: "all", label: T("users.filter.allRoles") }, { value: "member", label: t("role.member") }, { value: "admin", label: t("role.admin") }],
        onChange: function (v) { userView.role = v; userView.page = 1; paint(); } });
      const statusSel = ui.select({ size: "sm", label: T("users.filter.status"), value: userView.status, options: [
        { value: "all", label: T("users.filter.allStatuses") }, { value: "active", label: T("users.status.active") }, { value: "suspended", label: T("users.status.suspended") }],
        onChange: function (v) { userView.status = v; userView.page = 1; paint(); } });
      const countEl = h("p", { class: "t-sm t-secondary", "aria-live": "polite" });
      const sortHost = h("span", { class: "adm-sort-host" });
      const tableHost = h("div");
      const pagerHost = h("div");
      el.replaceChildren(
        h("div", { class: "adm-toolbar" }, h("div", { class: "adm-toolbar__filters adm-toolbar__filters--start" }, search, roleSel, statusSel, sortHost), countEl),
        tableHost, pagerHost);
      let sortShown = null;
      repaint = paint;
      paint();

      function filtered() {
        const q = norm(userView.q.trim());
        const list = data().filter(function (u) {
          return (userView.role === "all" || u.role === userView.role) && (userView.status === "all" || u.status === userView.status) &&
            (!q || norm(u.name + " " + u.email + " " + u.handle).indexOf(q) >= 0);
        });
        const dir = userView.dir === "ascending" ? 1 : -1;
        return list.sort(function (a, b) {
          if (userView.sort === "name") return a.name.localeCompare(b.name, A.locale === "vi" ? "vi" : "en") * dir;
          const k = userView.sort === "joined" ? "joined" : "lastSeen";
          return (a[k] < b[k] ? -1 : a[k] > b[k] ? 1 : 0) * dir;
        });
      }
      function paint() {
        const list = filtered();
        const pages = Math.max(1, Math.ceil(list.length / USER_PAGE));
        userView.page = Math.min(userView.page, pages);
        const from = (userView.page - 1) * USER_PAGE;
        const rows = list.slice(from, from + USER_PAGE);
        countEl.textContent = list.length ? T("users.count", { from: from + 1, to: from + rows.length, n: list.length }) : "";
        keepFocus(tableHost, function () { paintTable(rows, list.length); });
        // Cards have no sortable headers: the sort select shows with them, rebuilt only when the layout flips.
        const cards = layout.isCards();
        if (cards !== sortShown) {
          sortShown = cards;
          keepFocus(sortHost, function () {
            if (!cards) { sortHost.replaceChildren(); return; }
            sortHost.replaceChildren(sortSelect({ state: userView, fk: "users-sort", prefix: "users.sort.", options: USER_SORTS, onSort: paint }));
          });
        }
        pagerHost.replaceChildren(pages > 1 ? h("div", { class: "adm-pager" }, ui.pagination({ page: userView.page, pages: pages, onChange: function (p) {
          userView.page = p;
          paint();
          const first = tableHost.querySelector(".adm-linkbtn");
          if (first) first.focus({ preventScroll: true });
        } })) : null);
      }
      function paintTable(rows, total) {
        if (!total) {
          tableHost.replaceChildren(h("div", { class: "card" }, emptyCard({ icon: "users", title: T("filter.noneTitle"), text: T("users.none"),
            actions: [ui.button({ label: T("filter.clear"), attrs: { "data-focus-key": "users-clear" }, onClick: function () {
              // Rebuild the filters in place (not the whole screen) and land on the search field.
              userView.q = ""; userView.role = "all"; userView.status = "all"; userView.page = 1;
              build(el, opt);
              const s = el.querySelector('[data-focus-key="users-search"]');
              if (s) s.focus({ preventScroll: true });
            } })] })));
          return;
        }
        const nameButton = function (u) {
          return h("button", { type: "button", class: "adm-linkbtn", "data-focus-key": "user-" + u.id, "aria-haspopup": "dialog", onClick: function () { openDrawer(u); } }, u.name);
        };
        const provider = function (u) {
          return h("span", { class: "adm-provider" }, ui.icon(u.provider === "github" ? "github" : u.provider === "google" ? "google" : "mail", 14), t("provider." + u.provider));
        };
        const joined = function (u) { return h("time", { datetime: u.joined }, fmt.date(u.joined + "T12:00:00+07:00", "medium")); };
        const lastSeen = function (u) { return h("time", { datetime: u.lastSeen, title: fmt.date(u.lastSeen, "datetime") }, fmt.relative(u.lastSeen)); };
        // Cards: the person, their role and status in the header; the name opens the same drawer.
        const paintCards = function () {
          tableHost.replaceChildren(cardList(T("users.caption"), rows.map(function (u) {
            return rowCard({
              id: u.id,
              title: h("div", { class: "adm-usercell" }, ui.avatar(u, "sm"),
                h("div", { class: "adm-usercell__text" }, nameButton(u), h("span", { class: "adm-usercell__email" }, u.email)),
                u.id === me().id ? ui.badge(T("users.you"), "outline") : null),
              status: h("div", { class: "adm-card__badges" }, roleBadge(u), userStatusBadge(u)),
              facts: [
                { label: T("users.col.provider"), value: provider(u) },
                { label: T("users.col.joined"), value: joined(u) },
                { label: T("users.col.lastSeen"), value: lastSeen(u) }]
            });
          })));
        };
        if (layout.useCards()) { paintCards(); return; }
        const sortCol = function (key, label, firstDir) {
          return sortHeader({ key: key, label: label, state: userView, firstDir: firstDir, onSort: paint });
        };
        tableHost.replaceChildren(h("div", { class: "table-wrap" }, h("table", { class: "table adm-table adm-users-table" },
          h("caption", { class: "sr-only" }, T("users.caption")),
          h("thead", null, h("tr", null,
            sortCol("name", T("users.col.user"), "ascending"),
            h("th", { scope: "col" }, T("users.col.role")),
            h("th", { scope: "col" }, T("col.status")),
            h("th", { scope: "col" }, T("users.col.provider")),
            sortCol("joined", T("users.col.joined"), "descending"),
            sortCol("lastSeen", T("users.col.lastSeen"), "descending"))),
          h("tbody", null, rows.map(function (u) {
            const self = u.id === me().id;
            return h("tr", null,
              h("td", null, h("div", { class: "adm-usercell" }, ui.avatar(u, "sm"),
                h("div", { class: "adm-usercell__text" }, nameButton(u), h("span", { class: "adm-usercell__email" }, u.email)),
                self ? ui.badge(T("users.you"), "outline") : null)),
              h("td", null, roleBadge(u)),
              h("td", null, userStatusBadge(u)),
              h("td", { class: "adm-nowrap" }, provider(u)),
              h("td", { class: "adm-nowrap" }, joined(u)),
              h("td", { class: "adm-nowrap t-secondary" }, lastSeen(u)));
          })))));
        if (layout.overflows()) paintCards();
      }

      function openDrawer(u) {
        const body = h("div", { class: "adm-drawer" });
        const dlg = ui.dialog({ title: u.name, sheet: true, body: body, onClose: function () { refocus("user-" + u.id); } });
        function fill() { body.replaceChildren(drawerContent(u, dlg)); }
        fill();
        function drawerContent(user) {
          const self = user.id === me().id;
          const keys = S.keys.filter(function (k) { return k.owner === user.id; });
          const history = S.audit.filter(function (e) { return e.target === user.id || e.actorId === user.id; }).slice(0, 5);
          const roleBlock = roleBlockers(user);
          const suspBlock = suspendBlockers(user);
          const toAdmin = user.role !== "admin";
          const roleBtn = ui.button({
            label: toAdmin ? T("users.makeAdmin") : T("users.makeMember"), icon: toAdmin ? "shield" : "user",
            disabled: !!roleBlock.length, attrs: { "aria-describedby": roleBlock.length ? "adm-role-guard" : null, "data-focus-key": "drawer-role" },
            onClick: function () { changeRole(user, fill); }
          });
          const suspendBtn = user.status === "active"
            ? ui.button({ label: T("users.suspend"), icon: "ban", variant: "ghost", className: "btn--danger", disabled: !!suspBlock.length, attrs: { "aria-describedby": suspBlock.length ? "adm-susp-guard" : null, "data-focus-key": "drawer-suspend" }, onClick: function () { changeStatus(user, fill); } })
            : ui.button({ label: T("users.reactivate"), icon: "check-circle", attrs: { "data-focus-key": "drawer-suspend" }, onClick: function () { changeStatus(user, fill); } });
          return h("div", { class: "stack", style: { "--gap": "var(--sp-6)" } },
            h("div", { class: "adm-drawer__id" }, ui.avatar(user, "xl"),
              h("div", { class: "stack", style: { "--gap": "6px" } },
                h("span", { class: "t-secondary adm-break" }, user.email),
                h("div", { class: "cluster", style: { "--gap": "6px" } }, roleBadge(user), userStatusBadge(user), self ? ui.badge(T("users.you"), "outline") : null))),
            h("dl", { class: "adm-dl" },
              h("div", null, h("dt", null, T("users.handle")), h("dd", { class: "t-mono" }, "@" + user.handle)),
              h("div", null, h("dt", null, T("users.col.provider")), h("dd", null, t("provider." + user.provider))),
              h("div", null, h("dt", null, T("users.col.joined")), h("dd", null, fmt.date(user.joined + "T12:00:00+07:00", "long"))),
              h("div", null, h("dt", null, T("users.col.lastSeen")), h("dd", null, fmt.date(user.lastSeen, "datetime") + " · " + fmt.relative(user.lastSeen))),
              h("div", null, h("dt", null, T("users.keys")), h("dd", null, keys.length ? T("users.keysValue", { n: keys.length, active: keys.filter(function (k) { return k.status === "active"; }).length }) : T("users.keysNone"))),
              h("div", null, h("dt", null, T("users.id")), h("dd", { class: "t-mono" }, user.id))),
            h("section", { class: "adm-drawer__block", "aria-labelledby": "adm-d-role" },
              h("h3", { class: "t-label", id: "adm-d-role" }, T("users.roleTitle")),
              h("p", { class: "t-sm t-secondary" }, T(toAdmin ? "users.roleHelpMember" : "users.roleHelpAdmin")),
              h("div", null, roleBtn),
              guardNote("adm-role-guard", roleBlock)),
            h("section", { class: "adm-drawer__block", "aria-labelledby": "adm-d-status" },
              h("h3", { class: "t-label", id: "adm-d-status" }, T("users.statusTitle")),
              h("p", { class: "t-sm t-secondary" }, user.status === "active" ? T("users.suspendHelp") : T("users.reactivateHelp")),
              h("div", null, suspendBtn),
              guardNote("adm-susp-guard", suspBlock)),
            h("section", { class: "adm-drawer__block", "aria-labelledby": "adm-d-hist" },
              h("h3", { class: "t-label", id: "adm-d-hist" }, T("users.history")),
              history.length ? h("ul", { class: "list list--divided adm-mini-log" }, history.map(function (e) {
                return h("li", null, h("div", { class: "list-item" },
                  h("span", { class: "list-item__main" },
                    h("span", { class: "list-item__title" }, actionLabel(e.action)),
                    h("span", { class: "list-item__meta" }, actorName(e.actorId) + " · " + fmt.relative(e.at))),
                  e.result !== "success" ? h("span", { class: "list-item__end" }, statusBadge("blocked", T("result." + e.result))) : null));
              })) : h("p", { class: "t-sm t-muted" }, T("users.historyNone")),
              ui.button({ label: T("users.historyAll"), variant: "link", iconEnd: "arrow-right", href: A.href("admin-audit", { target: user.id }), onClick: function () { if (dlg.close) dlg.close(null); } })));
        }
      }
      function changeRole(u, after) {
        const toAdmin = u.role !== "admin";
        confirmWithReason({
          title: T(toAdmin ? "users.promote.title" : "users.demote.title", { name: u.name }),
          message: T(toAdmin ? "users.promote.text" : "users.demote.text", { name: u.name }),
          confirmLabel: T(toAdmin ? "users.promote.confirm" : "users.demote.confirm"),
          tone: toAdmin ? null : "danger"
        }).then(function (reason) {
          if (!reason) { refocus("drawer-role"); return; }
          if (roleBlockers(u).length) { ui.toast(T("users.guard.changed"), { tone: "warn" }); after(); return; }
          const before = u.role;
          u.role = toAdmin ? "admin" : "member";
          logAudit({ action: toAdmin ? "role.grant" : "role.revoke", target: u.id, before: { role: before }, after: { role: u.role }, reason: reason });
          paint();
          after();
          ui.toast(T(toAdmin ? "users.toast.promoted" : "users.toast.demoted", { name: u.name }), { tone: "pos" });
          say(live, T(toAdmin ? "users.toast.promoted" : "users.toast.demoted", { name: u.name }));
          refocus("drawer-role");
        });
      }
      function changeStatus(u, after) {
        const suspend = u.status === "active";
        confirmWithReason({
          title: T(suspend ? "users.suspendConfirm.title" : "users.reactivateConfirm.title", { name: u.name }),
          message: T(suspend ? "users.suspendConfirm.text" : "users.reactivateConfirm.text", { name: u.name }),
          confirmLabel: suspend ? T("users.suspend") : T("users.reactivate"),
          tone: suspend ? "danger" : null
        }).then(function (reason) {
          if (!reason) { refocus("drawer-suspend"); return; }
          if (suspend && suspendBlockers(u).length) { ui.toast(T("users.guard.changed"), { tone: "warn" }); after(); return; }
          const before = u.status;
          u.status = suspend ? "suspended" : "active";
          logAudit({ action: suspend ? "user.suspend" : "user.unsuspend", target: u.id, before: { status: before }, after: { status: u.status }, reason: reason });
          paint();
          after();
          ui.toast(T(suspend ? "users.toast.suspended" : "users.toast.reactivated", { name: u.name }), { tone: suspend ? "neutral" : "pos" });
          say(live, T(suspend ? "users.toast.suspended" : "users.toast.reactivated", { name: u.name }));
          refocus("drawer-suspend");
        });
      }
    }
  }

  /* ================= Ingestion health ================= */
  function metricFormatY(m) {
    if (m.key === "outboxLagSeconds") return function (v) { return fmt.unit(v, "second"); };
    if (m.key === "errorRatePercent") return function (v) { return fmt.percent(v, { digits: 1 }); };
    return function (v) { return fmt.compact(v); };
  }

  function renderIngestion(ctx) {
    const live = announcer();
    const leadEl = h("p", { class: "t-lead" });
    const host = h("div", { class: "adm-host" });
    gate(ctx, host, "chart", build);
    return page({
      title: t("route.admin-ingestion"),
      lead: h("div", { class: "adm-lead-row" }, leadEl, ui.liveIndicator({ types: ["ingestion-tick"] })),
      body: h("div", null, host, live)
    });

    function build(el, opt) {
      const ing = AVX.ingestion || { hours: [], jobs: [] };
      const read = function () { return opt.empty ? calmHealth() : health(); };
      const failingSources = function () { return S.sources.filter(function (s) { return s.status === "failing"; }); };
      // Stage levels come from the same health model as the overview, so both pages agree.
      const STAGES = [
        { key: "worker", icon: "cpu", level: function (hm) { return worstLevel([hm.checks.jobs.level, hm.checks.sources.level]); },
          metric: function (hm) {
            const c = hm.checks;
            const parts = [c.jobs.bad.length ? T("ing.stage.workerBad", { n: c.jobs.total, bad: c.jobs.bad.length }) : T("ing.stage.workerOk", { n: c.jobs.total })];
            if (c.sources.failing.length) parts.push(TN("ov.health.sources", c.sources.failing.length));
            return parts.join(" · ");
          } },
        { key: "outbox", icon: "database", level: function (hm) { return hm.byKey.outboxLagSeconds.level; },
          metric: function (hm) { return T("ing.stage.outboxMetric", { lag: metricValue(hm.byKey.outboxLagSeconds.m, hm.byKey.outboxLagSeconds.value) }); } },
        { key: "broker", icon: "server", level: function (hm) { return worstLevel([hm.byKey.queueDepth.level, hm.checks.dead.level]); },
          metric: function (hm) { return T("ing.stage.brokerMetric", { depth: metricValue(hm.byKey.queueDepth.m, hm.byKey.queueDepth.value), dead: hm.checks.dead.n }); } },
        { key: "consumers", icon: "activity", level: function (hm) { return worstLevel([hm.byKey.consumerRate.level, hm.byKey.errorRatePercent.level]); },
          metric: function (hm) { return T("ing.stage.consumersMetric", { rate: metricValue(hm.byKey.consumerRate.m, hm.byKey.consumerRate.value), err: metricValue(hm.byKey.errorRatePercent.m, hm.byKey.errorRatePercent.value) }); } }
      ];
      const stageEls = {};
      const pipeline = h("ol", { class: "adm-pipeline", "aria-label": T("ing.pipeline.label") }, STAGES.map(function (st, i) {
        const metric = h("span", { class: "adm-stage__metric t-num" });
        const level = h("span", { class: "adm-stage__level" });
        stageEls[st.key] = { metric: metric, level: level, last: null };
        return h("li", { class: "adm-stage" },
          h("div", { class: "adm-stage__head" }, h("span", { class: "adm-stage__icon", "aria-hidden": "true" }, ui.icon(st.icon, 18)), h("h3", { class: "adm-stage__name" }, T("ing.stage." + st.key))),
          h("p", { class: "adm-stage__role" }, T("ing.stage." + st.key + "Role")),
          metric, level,
          i < STAGES.length - 1 ? h("span", { class: "adm-stage__arrow", "aria-hidden": "true" }, ui.icon("arrow-right", 16)) : null);
      }));
      // Each chart takes the colour of its metric's state now (neutral when healthy or recovered),
      // and the panel header names that state with an icon and a word.
      const chartEls = {};
      const xLabels = (ing.hours || []).map(function (x) { return fmt.date(x, "time"); });
      function chartFor(m, level) {
        return charts.area([{ name: T("metric." + m.key), values: (ing[m.series] || []).slice(), color: levelColor(level) }], {
          xLabels: xLabels, height: 180, yTicks: 3, title: T("ing.chart.title", { metric: T("metric." + m.key) }),
          formatY: metricFormatY(m), formatValue: function (v) { return metricValue(m, v); }
        });
      }
      const first = read();
      const chartPanels = METRICS.map(function (m) {
        const x = first.byKey[m.key];
        const now = h("span", { class: "t-num" });
        const badge = h("span");
        const body = h("div");
        chartEls[m.key] = { now: now, badge: badge, body: body, level: null };
        const peak = x.peakIdx >= 0 && !opt.empty ? [" · ", T(m.low ? "ov.glance.low" : "ov.glance.peak", { value: metricValue(m, x.peak), time: ingestionTime(x.peakIdx) })] : [];
        return panel({ id: "chart-" + m.key, title: T("metric." + m.key), end: badge,
          sub: [T(m.low ? "ing.chart.thresholdLow" : "ing.chart.threshold", { value: metricValue(m, m.warn) }), " · ", T("ing.chart.now"), " ", now].concat(peak),
          body: body });
      });
      const jobsHost = h("div");
      const deadHost = h("div");
      const jobsLayout = tableLayout(ctx, jobsHost, function () { paintJobs(); });
      const deadLayout = tableLayout(ctx, deadHost, function () { paintDead(); });
      const retryAllBtn = ui.button({ label: T("ing.dead.retryAll"), icon: "refresh", size: "sm", attrs: { "data-focus-key": "dead-all" }, onClick: retryAll });
      const incident = ing.incident;
      el.replaceChildren(
        section({ id: "pipeline", title: T("ing.pipeline.title"), sub: T("ing.pipeline.sub"), body: pipeline }),
        section({ id: "charts", title: T("ing.charts.title"), sub: T("ing.charts.sub"), body: h("div", { class: "stack", style: { "--gap": "var(--sp-4)" } },
          incident && !opt.empty ? ui.banner({ tone: "neutral", icon: "history", title: T("ing.incident.title", { time: ingestionTime(incident.hourIndex) }), text: A.loc(incident.summary) }) : null,
          h("div", { class: "adm-charts" }, chartPanels)) }),
        section({ id: "jobs", title: T("ing.jobs.title"), sub: T("ing.jobs.sub"), body: jobsHost }),
        section({ id: "dead", anchor: "dead-letters", title: T("ing.dead.title"), sub: T("ing.dead.sub"), end: retryAllBtn, body: deadHost }));
      update(true);
      paintJobs();
      paintDead();
      if (ctx.query.focus === "dead-letters") {
        const target = el.querySelector("#dead-letters h2");
        if (target) setTimeout(function () { target.setAttribute("tabindex", "-1"); target.focus({ preventScroll: true }); target.scrollIntoView({ block: "start", behavior: A.motion.reduced() ? "auto" : "smooth" }); }, 60);
      }
      ctx.liveOn("ingestion-tick", function () { update(false); });

      function update(isFirst) {
        const hm = read();
        const levels = [];
        STAGES.forEach(function (st) {
          const r = stageEls[st.key];
          const text = st.metric(hm);
          if (r.metric.textContent !== text) { r.metric.textContent = text; if (!isFirst) liveFlash(r.metric); }
          const lvl = st.level(hm);
          levels.push(lvl);
          if (r.last !== lvl) { r.level.replaceChildren(levelBadge(lvl)); r.last = lvl; }
        });
        METRICS.forEach(function (m) {
          const c = chartEls[m.key];
          const x = hm.byKey[m.key];
          c.now.textContent = metricValue(m, x.value);
          if (c.level !== x.level) {
            c.badge.replaceChildren(levelBadge(x.level));
            c.body.replaceChildren(chartFor(m, x.level));
            c.level = x.level;
          }
        });
        const worst = worstLevel(levels);
        const issues = levels.filter(function (l) { return l === "warn" || l === "fail"; }).length;
        leadEl.textContent = worst === "fail" || worst === "warn" ? TN("ing.lead." + worst, issues)
          : worst === "recovered" ? T("ov.health.verdict.recovered", { time: ingestionTime(incident ? incident.hourIndex : -1) }) : T("ing.lead.ok");
        retryAllBtn.disabled = !S.deadLetters.length || S.deadLetters.some(function (d) { return d.busy; });
      }
      function fmtDuration(sec) { return sec >= 90 ? fmt.unit(Math.round(sec / 60), "minute") : fmt.unit(sec, "second"); }
      function paintJobs() {
        const failing = failingSources();
        const jobName = function (j) {
          return [A.loc(j.name), j.id === "rss-poll" && failing.length ? h("a", { class: "adm-job-note", href: A.href("admin-sources", { status: "failing" }) }, TN("ing.jobs.failingSources", failing.length)) : null];
        };
        const jobStatus = function (j) { return j.status === "ok" ? statusBadge("ok", T("ing.jobs.ok")) : statusBadge("warn", T("ing.jobs.degraded")); };
        const lastRun = function (j) { return h("time", { datetime: j.lastRun, title: fmt.date(j.lastRun, "datetime") }, fmt.relative(j.lastRun)); };
        const runBtn = function (j) {
          return ui.button({ label: T("ing.jobs.run"), icon: "play", size: "sm", variant: "ghost", loading: !!j.busy, disabled: !!j.busy,
            attrs: { "aria-label": T("ing.jobs.runLabel", { name: A.loc(j.name) }), "data-focus-key": "job-" + j.id }, onClick: function () { runJob(j); } });
        };
        // Cards: the job, its status and Run lead; timing and volume follow.
        const paintCards = function () {
          jobsHost.replaceChildren(cardList(T("ing.jobs.title"), S.jobs.map(function (j) {
            return rowCard({
              id: j.id,
              title: h("div", { class: "adm-card__lines adm-job-name" }, jobName(j)),
              status: jobStatus(j),
              action: runBtn(j),
              facts: [
                { label: T("ing.jobs.col.lastRun"), value: lastRun(j) },
                { label: T("ing.jobs.col.duration"), value: h("span", { class: "t-num" }, fmtDuration(j.durationSec)) },
                { label: T("ing.jobs.col.processed"), value: h("span", { class: "t-num" }, fmt.number(j.processed)) }]
            });
          })));
        };
        keepFocus(jobsHost, function () {
          if (jobsLayout.useCards()) { paintCards(); return; }
          jobsHost.replaceChildren(h("div", { class: "table-wrap" }, h("table", { class: "table adm-table" },
            h("caption", { class: "sr-only" }, T("ing.jobs.title")),
            h("thead", null, h("tr", null,
              h("th", { scope: "col" }, T("ing.jobs.col.job")),
              h("th", { scope: "col" }, T("col.status")),
              h("th", { scope: "col" }, T("ing.jobs.col.lastRun")),
              h("th", { scope: "col", class: "num" }, T("ing.jobs.col.duration")),
              h("th", { scope: "col", class: "num" }, T("ing.jobs.col.processed")),
              h("th", { scope: "col", class: "col-shrink" }, h("span", { class: "sr-only" }, T("col.actions"))))),
            h("tbody", null, S.jobs.map(function (j) {
              return h("tr", null,
                h("th", { scope: "row", class: "adm-job-name" }, jobName(j)),
                h("td", null, jobStatus(j)),
                h("td", { class: "adm-nowrap t-secondary" }, lastRun(j)),
                h("td", { class: "num" }, fmtDuration(j.durationSec)),
                h("td", { class: "num" }, fmt.number(j.processed)),
                h("td", { class: "col-shrink" }, runBtn(j)));
            })))));
          if (jobsLayout.overflows()) paintCards();
        });
      }
      function runJob(j) {
        j.busy = true;
        paintJobs();
        setTimeout(function () {
          j.busy = false;
          j.lastRun = now().toISOString();
          const failing = failingSources();
          if (j.id === "rss-poll") j.status = failing.length ? "degraded" : "ok";
          if (jobsHost.isConnected) { paintJobs(); update(false); }
          refocus("job-" + j.id);
          if (j.id === "rss-poll" && failing.length) {
            ui.toast(TN("ing.jobs.ranDegraded", failing.length), { tone: "warn", action: { label: T("ing.jobs.openSources"), run: function () { A.navigate("admin-sources", { status: "failing" }); } } });
          } else ui.toast(T("ing.jobs.ran", { name: A.loc(j.name) }), { tone: "pos" });
        }, 900);
      }
      function paintDead() {
        const rows = opt.empty ? [] : S.deadLetters;
        update(false);
        if (!rows.length) {
          deadHost.replaceChildren(h("div", { class: "card" }, emptyCard({ icon: "check-circle", title: T("ing.dead.emptyTitle"), text: T("ing.dead.emptyText") })));
          return;
        }
        const message = function (d) { return h("div", { class: "adm-dead-msg" }, h("span", { class: "t-mono adm-dead-type" }, d.type), h("span", { class: "t-mono t-caption adm-dead-id", title: d.msgId }, d.msgId)); };
        const firstFailed = function (d) { return h("time", { datetime: d.firstFailed, title: fmt.date(d.firstFailed, "datetime") }, fmt.relative(d.firstFailed)); };
        const deadActions = function (d) {
          return h("div", { class: "adm-row-actions" },
            ui.button({ label: T("ing.dead.retry"), icon: "refresh", size: "sm", loading: !!d.busy, disabled: !!d.busy, attrs: { "aria-label": T("ing.dead.retryLabel", { id: d.msgId }), "data-focus-key": "dead-retry-" + d.id }, onClick: function () { retry([d]); } }),
            ui.button({ label: T("ing.dead.discard"), icon: "trash", size: "sm", variant: "ghost", className: "btn--danger", disabled: !!d.busy, attrs: { "aria-label": T("ing.dead.discardLabel", { id: d.msgId }), "data-focus-key": "dead-discard-" + d.id }, onClick: function () { discard(d); } }));
        };
        // Cards: the message and its two actions lead; where it came from and why it failed follow.
        const paintCards = function () {
          deadHost.replaceChildren(cardList(T("ing.dead.title"), rows.map(function (d) {
            const card = rowCard({
              id: d.id,
              title: message(d),
              action: deadActions(d),
              facts: [
                { label: T("ing.dead.col.source"), value: d.source },
                { label: T("ing.dead.col.attempts"), value: h("span", { class: "t-num" }, fmt.number(d.attempts)) },
                { label: T("ing.dead.col.first"), value: firstFailed(d) },
                { label: T("ing.dead.col.error"), value: h("span", { class: "t-mono adm-dead-errtext" }, d.error), wide: true }]
            });
            if (d.busy) card.setAttribute("aria-busy", "true");
            return card;
          })));
        };
        keepFocus(deadHost, function () {
          if (deadLayout.useCards()) { paintCards(); return; }
          deadHost.replaceChildren(h("div", { class: "table-wrap" }, h("table", { class: "table adm-table adm-dead-table" },
            h("caption", { class: "sr-only" }, T("ing.dead.title")),
            h("thead", null, h("tr", null,
              h("th", { scope: "col" }, T("ing.dead.col.message")),
              h("th", { scope: "col" }, T("ing.dead.col.source")),
              h("th", { scope: "col" }, T("ing.dead.col.error")),
              h("th", { scope: "col", class: "num" }, T("ing.dead.col.attempts")),
              h("th", { scope: "col" }, T("ing.dead.col.first")),
              h("th", { scope: "col", class: "col-shrink" }, h("span", { class: "sr-only" }, T("col.actions"))))),
            h("tbody", null, rows.map(function (d) {
              return h("tr", { "data-id": d.id, "aria-busy": d.busy ? "true" : null },
                h("td", null, message(d)),
                h("td", null, d.source),
                h("td", { class: "adm-dead-error" }, h("span", { class: "t-mono" }, d.error)),
                h("td", { class: "num" }, fmt.number(d.attempts)),
                h("td", { class: "adm-nowrap t-secondary" }, firstFailed(d)),
                h("td", { class: "col-shrink" }, deadActions(d)));
            })))));
          if (deadLayout.overflows()) paintCards();
        });
      }
      function retry(list) {
        list = list.filter(function (d) { return !d.busy; });
        if (!list.length) return;
        list.forEach(function (d) { d.busy = true; });
        paintDead();
        setTimeout(function () {
          let ok = 0, bad = 0;
          const leaving = [];
          list.forEach(function (d) {
            d.busy = false;
            if (d.retry === "ok") {
              ok++;
              logAudit({ action: "deadletter.retry", target: d.msgId, before: { queue: "dead-letter", attempts: d.attempts }, after: { queue: "delivered", attempts: d.attempts + 1 } });
              leaving.push(d);
            } else {
              bad++;
              logAudit({ action: "deadletter.retry", target: d.msgId, result: "failure", before: { attempts: d.attempts }, after: { attempts: d.attempts + 1 } });
              d.attempts += 1;
            }
          });
          const finish = function () {
            leaving.forEach(function (d) { const i = S.deadLetters.indexOf(d); if (i >= 0) S.deadLetters.splice(i, 1); });
            if (deadHost.isConnected) paintDead();
            const nextBtn = deadHost.querySelector("button[data-focus-key^='dead-retry-']:not([disabled])");
            if (nextBtn) nextBtn.focus({ preventScroll: true }); else refocus("dead-all");
          };
          // The authored moment on this screen: delivered messages fold out of the dead-letter list.
          let anim = null;
          leaving.forEach(function (d) {
            const row = deadHost.querySelector('[data-id="' + d.id + '"]');
            if (row) anim = A.motion.animate(row, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(16px)" }], { duration: dur("--dur-3"), fill: "forwards" }) || anim;
          });
          if (anim) anim.finished.then(finish, finish); else finish();
          const msg = list.length === 1
            ? (ok ? T("ing.dead.toastOk") : T("ing.dead.toastFail", { error: list[0].error }))
            : T("ing.dead.toastMany", { ok: ok, bad: bad });
          ui.toast(msg, { tone: bad ? (ok ? "warn" : "neg") : "pos" });
          say(live, msg);
        }, 1000);
      }
      function retryAll() { retry(S.deadLetters.slice()); }
      function discard(d) {
        ui.confirm({ title: T("ing.dead.discardTitle"), message: T("ing.dead.discardText", { type: d.type, source: d.source }), confirmLabel: T("ing.dead.discard"), tone: "danger" }).then(function (ok) {
          if (!ok) { refocus("dead-discard-" + d.id); return; }
          logAudit({ action: "deadletter.discard", target: d.msgId, before: { type: d.type, source: d.source, error: d.error, attempts: d.attempts }, after: null });
          const i = S.deadLetters.indexOf(d);
          if (i >= 0) S.deadLetters.splice(i, 1);
          paintDead();
          ui.toast(T("ing.dead.discarded"), { tone: "pos" });
          say(live, T("ing.dead.discarded"));
          const nextBtn = deadHost.querySelector("button[data-focus-key^='dead-retry-']");
          if (nextBtn) nextBtn.focus({ preventScroll: true }); else refocus("dead-all");
        });
      }
    }
  }

  /* ================= API usage and quotas ================= */
  const apiView = { sort: "used", dir: "descending", editing: null };
  const LIMIT_MIN = 100, LIMIT_MAX = 100000;
  function keyHits(k) { return (k.usage30d || []).reduce(function (sum, v) { return sum + Math.max(0, v - k.baseLimit); }, 0); }
  function keyStatusBadge(k) {
    if (k.status === "active") return statusBadge("ok", T("api.status.active"));
    if (k.status === "blocked") return statusBadge("blocked", T("api.status.blocked"));
    return statusBadge("revoked", T("api.status.revoked"));
  }

  const API_SORTS = [["used", "descending"], ["used", "ascending"], ["hits", "descending"], ["hits", "ascending"], ["name", "ascending"], ["name", "descending"]];
  function renderApi(ctx) {
    apiView.editing = null;
    const live = announcer();
    const leadEl = h("p", { class: "t-lead" });
    const host = h("div", { class: "adm-host" });
    let repaint = function () {};
    const layout = tableLayout(ctx, host, function () { repaint(); });
    gate(ctx, host, "chart", build);
    return page({ title: t("route.admin-api"), lead: leadEl, body: h("div", null, host, live) });

    function build(el, opt) {
      const keys = function () { return opt.empty ? [] : S.keys; };
      const days = 30;
      const xLabels = Array.from({ length: days }, function (_, i) { return fmt.date(new Date(now().getTime() - (days - 1 - i) * 86400000), "day"); });
      const totals = xLabels.map(function (_, i) { return keys().reduce(function (s, k) { return s + ((k.usage30d || [])[i] || 0); }, 0); });
      const hits = xLabels.map(function (_, i) { return keys().reduce(function (s, k) { return s + Math.max(0, ((k.usage30d || [])[i] || 0) - k.baseLimit); }, 0); });
      const tableHost = h("div");
      const endpoints = (AVX.quota && AVX.quota.topEndpoints) || [];
      const chartsRow = keys().length ? h("div", { class: "adm-api-charts" },
        panel({ id: "requests", title: T("api.requests.title"), sub: T("api.requests.sub"), cls: "adm-api-charts__wide",
          body: charts.area([{ name: T("api.requests.series"), values: totals, color: "var(--fg-3)" }], { xLabels: xLabels, height: 220, yTicks: 4, title: T("api.requests.title"), formatY: function (v) { return fmt.compact(v); } }) }),
        panel({ id: "hits", title: T("api.hits.title"), sub: T("api.hits.sub"),
          body: charts.bars(hits.map(function (v, i) { return { label: xLabels[i], value: v, color: "var(--fg-3)" }; }), { orientation: "vertical", height: 220, title: T("api.hits.title") }) }),
        panel({ id: "endpoints", title: T("api.endpoints.title"), sub: T("api.endpoints.sub"), cls: "adm-endpoints",
          body: charts.bars(endpoints.map(function (e) { return { label: e.path, value: e.calls24h }; }), { title: T("api.endpoints.title") }) }))
        : h("div", { class: "card" }, emptyCard({ icon: "key", title: T("api.emptyTitle"), text: T("api.emptyText") }));
      const sortHost = h("span", { class: "adm-sort-host" });
      el.replaceChildren(
        chartsRow,
        section({ id: "keys", title: T("api.keys.title"), sub: T("api.keys.sub"), end: sortHost, body: h("div", { class: "stack", style: { "--gap": "var(--sp-3)" } },
          tableHost,
          h("p", { class: "adm-note-line t-caption" }, ui.icon("lock", 14), h("span", null, T("api.maskedNote")))) }));
      let sortShown = null;
      repaint = paint;
      paint();

      function paint() {
        const active = keys().filter(function (k) { return k.status === "active"; });
        const used = active.reduce(function (s, k) { return s + k.used24h; }, 0);
        leadEl.textContent = TN("api.lead", active.length, { calls: fmt.number(used) });
        if (!keys().length) { tableHost.replaceChildren(); return; }
        const dir = apiView.dir === "ascending" ? 1 : -1;
        const rows = keys().slice().sort(function (a, b) {
          if (apiView.sort === "name") return a.name.localeCompare(b.name) * dir;
          if (apiView.sort === "hits") return (keyHits(a) - keyHits(b)) * dir;
          return (a.used24h / a.limitPerDay - b.used24h / b.limitPerDay) * dir;
        });
        const paintCards = function () {
          tableHost.replaceChildren(cardList(T("api.keys.title"), rows.map(function (k) {
            return rowCard({
              id: k.id,
              title: keyName(k),
              status: keyStatusBadge(k),
              action: keyAction(k),
              facts: [
                { label: T("api.col.owner"), value: keyOwner(k) },
                { label: T("api.col.hits"), value: keyHitsCell(k) },
                { label: T("api.col.usage"), value: usageCell(k), wide: true }]
            });
          })));
        };
        keepFocus(tableHost, function () {
          if (layout.useCards()) { paintCards(); return; }
          tableHost.replaceChildren(h("div", { class: "table-wrap" }, h("table", { class: "table adm-table adm-keys-table" },
            h("caption", { class: "sr-only" }, T("api.keys.title")),
            h("thead", null, h("tr", null,
              sortHeader({ key: "name", label: T("api.col.key"), state: apiView, firstDir: "ascending", onSort: paint }),
              h("th", { scope: "col" }, T("api.col.owner")),
              sortHeader({ key: "used", label: T("api.col.usage"), state: apiView, firstDir: "descending", onSort: paint }),
              sortHeader({ key: "hits", label: T("api.col.hits"), state: apiView, firstDir: "descending", num: true, onSort: paint }),
              h("th", { scope: "col" }, T("col.status")),
              h("th", { scope: "col", class: "col-shrink" }, h("span", { class: "sr-only" }, T("col.actions"))))),
            h("tbody", null, rows.map(keyRow)))));
          if (layout.overflows()) paintCards();
        });
        // Cards have no sortable headers: the sort select sits beside the section title while they show.
        const cards = layout.isCards();
        if (cards !== sortShown) {
          sortShown = cards;
          keepFocus(sortHost, function () {
            if (!cards) { sortHost.replaceChildren(); return; }
            sortHost.replaceChildren(sortSelect({ state: apiView, fk: "api-sort", prefix: "api.sort.", options: API_SORTS, onSort: paint }));
          });
        }
      }
      function usageCell(k) {
        const pct = k.limitPerDay ? k.used24h / k.limitPerDay : 0;
        const tone = pct >= 0.9 ? "neg" : pct >= 0.75 ? "warn" : null;
        const labelId = "adm-usage-" + k.id;
        if (apiView.editing === k.id) {
          const input = h("input", { class: "input input--sm input--mono adm-limit-input", type: "number", inputmode: "numeric", min: String(LIMIT_MIN), max: String(LIMIT_MAX), step: "100", "aria-label": T("api.limitLabel", { name: k.name }), "data-focus-key": "limit-input-" + k.id });
          input.value = String(k.limitPerDay);
          const err = h("div", { class: "field__error", id: "adm-limit-err-" + k.id, hidden: true }, ui.icon("alert-circle", 14), h("span"));
          const save = function () {
            const v = Number(input.value);
            if (!Number.isInteger(v) || v < LIMIT_MIN || v > LIMIT_MAX) {
              err.hidden = false;
              err.lastChild.textContent = T("api.limitError", { min: fmt.number(LIMIT_MIN), max: fmt.number(LIMIT_MAX) });
              input.setAttribute("aria-invalid", "true");
              input.setAttribute("aria-describedby", err.id);
              input.focus();
              return;
            }
            const before = k.limitPerDay;
            apiView.editing = null;
            if (v !== before) {
              k.limitPerDay = v;
              logAudit({ action: "key.limit", target: k.id, before: { limitPerDay: before }, after: { limitPerDay: v } });
              ui.toast(T("api.toast.limit", { name: k.name, value: fmt.number(v) }), { tone: "pos" });
              say(live, T("api.toast.limit", { name: k.name, value: fmt.number(v) }));
            }
            paint();
            refocus("limit-edit-" + k.id);
          };
          const cancel = function () { apiView.editing = null; paint(); refocus("limit-edit-" + k.id); };
          input.addEventListener("keydown", function (e) {
            if (e.key === "Enter") { e.preventDefault(); save(); }
            else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cancel(); }
          });
          setTimeout(function () { input.focus(); input.select(); }, 0);
          return h("div", { class: "adm-limit-edit" },
            h("div", { class: "adm-limit-edit__row" },
              h("span", { class: "t-num t-sm" }, fmt.number(k.used24h) + " / "),
              input,
              ui.iconButton({ icon: "check", label: T("api.limitSave"), size: "sm", variant: "secondary", onClick: save }),
              ui.iconButton({ icon: "x", label: t("ui.cancel"), size: "sm", onClick: cancel })),
            err);
        }
        return h("div", { class: "adm-usage" },
          h("div", { class: "adm-usage__top" },
            h("span", { class: "t-num t-sm", id: labelId }, T("api.usageValue", { used: fmt.number(k.used24h), limit: fmt.number(k.limitPerDay) })),
            h("span", { class: "adm-usage__pct t-num" + (tone ? " t-" + tone : "") }, tone ? ui.icon(tone === "neg" ? "alert-circle" : "alert-triangle", 13) : null, fmt.percent(pct * 100, { digits: 0 })),
            k.status !== "revoked" ? ui.iconButton({ icon: "edit", label: T("api.limitEdit", { name: k.name }), size: "sm", attrs: { "data-focus-key": "limit-edit-" + k.id }, onClick: function () { apiView.editing = k.id; paint(); } }) : null),
          h("div", { class: "progress" + (tone ? " progress--" + tone : ""), role: "progressbar", "aria-labelledby": labelId, "aria-valuemin": "0", "aria-valuemax": String(k.limitPerDay), "aria-valuenow": String(Math.min(k.used24h, k.limitPerDay)) },
            h("div", { class: "progress__bar", style: { "--value": Math.min(1, pct).toFixed(4) } })));
      }
      // Pieces a key's table row and its card share (same focus keys in both).
      function keyName(k) { return h("div", { class: "adm-keycell" }, h("span", { class: "t-strong" }, k.name), h("span", { class: "t-mono t-caption" }, k.masked)); }
      function keyOwner(k) { const owner = findUser(k.owner); return owner ? userChip(owner.id, "xs") : h("span", { class: "t-muted" }, T("audit.system")); }
      function keyHitsCell(k) { const n = keyHits(k); return n ? h("span", { class: "t-num" }, fmt.number(n)) : h("span", { class: "t-muted t-num" }, "0"); }
      function keyAction(k) {
        if (k.status === "active") return ui.button({ label: T("api.block"), icon: "ban", size: "sm", variant: "ghost", className: "btn--danger", attrs: { "aria-label": T("api.blockLabel", { name: k.name }), "data-focus-key": "key-act-" + k.id }, onClick: function () { block(k); } });
        if (k.status === "blocked") return ui.button({ label: T("api.unblock"), icon: "check-circle", size: "sm", attrs: { "aria-label": T("api.unblockLabel", { name: k.name }), "data-focus-key": "key-act-" + k.id }, onClick: function () { unblock(k); } });
        return h("span", { class: "t-caption adm-nowrap" }, T("api.revokedNote"));
      }
      function keyRow(k) {
        return h("tr", null,
          h("td", null, keyName(k)),
          h("td", null, keyOwner(k)),
          h("td", { class: "adm-usage-cell" }, usageCell(k)),
          h("td", { class: "num" }, keyHitsCell(k)),
          h("td", null, keyStatusBadge(k)),
          h("td", { class: "col-shrink" }, keyAction(k)));
      }
      function block(k) {
        confirmWithReason({
          title: T("api.blockTitle", { name: k.name }),
          message: T("api.blockText", { owner: actorName(k.owner) }),
          confirmLabel: T("api.block"), tone: "danger"
        }).then(function (reason) {
          if (!reason) { refocus("key-act-" + k.id); return; }
          logAudit({ action: "key.block", target: k.id, before: { status: k.status }, after: { status: "blocked" }, reason: reason });
          k.status = "blocked";
          paint();
          ui.toast(T("api.toast.blocked", { name: k.name }), { tone: "neutral" });
          say(live, T("api.toast.blocked", { name: k.name }));
          refocus("key-act-" + k.id);
        });
      }
      function unblock(k) {
        ui.confirm({ title: T("api.unblockTitle", { name: k.name }), message: T("api.unblockText"), confirmLabel: T("api.unblock") }).then(function (ok) {
          if (!ok) { refocus("key-act-" + k.id); return; }
          logAudit({ action: "key.unblock", target: k.id, before: { status: "blocked" }, after: { status: "active" } });
          k.status = "active";
          paint();
          ui.toast(T("api.toast.unblocked", { name: k.name }), { tone: "pos" });
          refocus("key-act-" + k.id);
        });
      }
    }
  }

  /* ================= Audit log ================= */
  const auditView = { actor: "all", action: "all", target: "", from: "", to: "", result: "all", page: 1 };
  const AUDIT_PAGE = 15;
  const dayKeyFmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit" });
  function dayKey(iso) { return dayKeyFmt.format(new Date(iso)); }
  // Seed entries carry no stored diff; derive the sample before/after from the action.
  function auditDiff(e) {
    if (e.before || e.after) return { before: e.before, after: e.after };
    const map = {
      "source.approve": [{ status: "pending" }, { status: "approved" }],
      "source.reject": [{ status: "pending" }, { status: "rejected" }],
      "source.pause": [{ status: "approved" }, { status: "disabled" }],
      "source.retry": [{ status: "failing" }, { status: "failing", retryQueued: true }],
      "item.hide": [{ state: "open" }, { state: "hidden" }],
      "item.restore": [{ state: "hidden" }, { state: "open" }],
      "digest.publish": [{ status: "scheduled" }, { status: "published" }],
      "digest.edit": [{ stories: 11 }, { stories: 12 }],
      "user.suspend": [{ status: "active" }, { status: "suspended" }],
      "user.unsuspend": [{ status: "suspended" }, { status: "active" }],
      "role.grant": [{ role: "member" }, { role: "admin" }],
      "role.revoke": [{ role: "admin" }, { role: "member" }],
      "key.revoke": [{ status: "active" }, { status: "revoked" }],
      "repo.flag": [{ flagged: false }, { flagged: true }]
    };
    if (e.action === "settings.update") {
      return e.target === "ranking.minStars" ? { before: { value: 50 }, after: { value: 100 } } : { before: { value: ["en"] }, after: { value: ["vi", "en"] } };
    }
    const pair = map[e.action];
    return pair ? { before: pair[0], after: pair[1] } : { before: null, after: null };
  }
  function auditResultBadge(e) {
    if (e.result === "success") return statusBadge("ok", T("result.success"));
    if (e.result === "denied") return statusBadge("blocked", T("result.denied"));
    return statusBadge("fail", T("result.failure"));
  }
  function showValue(v) {
    if (v === undefined || v === null) return h("span", { class: "t-muted" }, h("span", { "aria-hidden": "true" }, "—"), h("span", { class: "sr-only" }, T("audit.noValue")));
    return h("code", { class: "adm-val" }, typeof v === "string" ? v : JSON.stringify(v));
  }
  function diffTable(e) {
    const d = auditDiff(e);
    const keys = Object.keys(Object.assign({}, d.before || {}, d.after || {}));
    if (!keys.length) return h("p", { class: "t-sm t-secondary" }, T("audit.noChange"));
    return h("div", { class: "table-wrap" }, h("table", { class: "table table--compact adm-diff" },
      h("caption", { class: "sr-only" }, T("audit.diff")),
      h("thead", null, h("tr", null,
        h("th", { scope: "col" }, T("audit.field")),
        h("th", { scope: "col" }, T("audit.before")),
        h("th", { scope: "col" }, T("audit.after")))),
      h("tbody", null, keys.map(function (k) {
        const b = d.before ? d.before[k] : undefined;
        const a = d.after ? d.after[k] : undefined;
        const changed = JSON.stringify(b) !== JSON.stringify(a);
        return h("tr", { class: changed ? "is-changed" : null },
          h("th", { scope: "row" }, h("span", { class: "t-mono" }, k), changed ? h("span", { class: "adm-changed" }, T("audit.changed")) : null),
          h("td", null, showValue(b)),
          h("td", null, showValue(a)));
      }))));
  }
  function openAuditDetail(e) {
    const u = findUser(e.actorId);
    ui.dialog({
      title: actionLabel(e.action), size: "lg",
      body: h("div", { class: "stack", style: { "--gap": "var(--sp-5)" } },
        h("dl", { class: "adm-dl adm-dl--2" },
          h("div", null, h("dt", null, T("audit.col.time")), h("dd", null, h("time", { datetime: e.at }, fmt.date(e.at, "long") + ", " + fmt.date(e.at, "time")))),
          h("div", null, h("dt", null, T("audit.col.actor")), h("dd", null, u ? userChip(u.id, "xs") : T("audit.system"))),
          h("div", null, h("dt", null, T("audit.col.action")), h("dd", null, h("span", { class: "t-mono" }, e.action))),
          h("div", null, h("dt", null, T("audit.col.target")), h("dd", { class: "t-mono adm-break" }, e.target)),
          h("div", null, h("dt", null, T("audit.col.result")), h("dd", null, auditResultBadge(e))),
          h("div", null, h("dt", null, T("audit.col.ip")), h("dd", { class: "t-mono" }, e.ip)),
          h("div", { class: "adm-dl__wide" }, h("dt", null, T("audit.reason")), h("dd", null, e.reason || h("span", { class: "t-muted" }, T("audit.noReason")))),
          h("div", { class: "adm-dl__wide" }, h("dt", null, T("audit.id")), h("dd", { class: "t-mono" }, e.id))),
        h("section", { "aria-labelledby": "adm-diff-title", class: "stack", style: { "--gap": "var(--sp-2)" } },
          h("h3", { class: "t-label", id: "adm-diff-title" }, T("audit.diff")),
          diffTable(e))),
      actions: [{ label: t("ui.close"), value: null, variant: "secondary", autofocus: true }]
    });
  }

  function renderAudit(ctx) {
    if (ctx.query.target) { auditView.target = ctx.query.target; auditView.page = 1; }
    const live = announcer();
    const host = h("div", { class: "adm-host" });
    let currentRows = [];
    const exportBtn = ui.button({ label: T("audit.export"), icon: "download", iconEnd: "chevron-down" });
    exportBtn.addEventListener("click", function () {
      ui.menu(exportBtn, ["csv", "json"].map(function (f) {
        return { label: T("audit.export." + f, { n: currentRows.length }), icon: "download", run: function () {
          ui.toast(T("audit.exportToast", { n: currentRows.length, format: f.toUpperCase() }), { tone: "info" });
          exportBtn.focus();
        } };
      }), { label: T("audit.export"), placement: "bottom-end" });
    });
    let repaint = function () {};
    const layout = tableLayout(ctx, host, function () { repaint(); });
    gate(ctx, host, "table:8", build);
    return page({ title: t("route.admin-audit"), lead: h("p", { class: "t-lead" }, T("audit.lead")), actions: [exportBtn], body: h("div", null, host, live) });

    function build(el, opt) {
      const data = function () { return opt.empty ? [] : S.audit; };
      repaint = function () { paint(); };
      const actors = Array.from(new Set(S.audit.map(function (e) { return e.actorId; })));
      const actions = Array.from(new Set(S.audit.map(function (e) { return e.action; }))).sort();
      const actorSel = ui.select({ size: "sm", label: T("audit.filter.actor"), value: auditView.actor, options: [{ value: "all", label: T("audit.filter.anyone") }].concat(actors.map(function (id) { return { value: id, label: actorName(id) }; })),
        onChange: function (v) { auditView.actor = v; auditView.page = 1; paint(); } });
      const actionSel = ui.select({ size: "sm", label: T("audit.filter.action"), value: auditView.action, options: [{ value: "all", label: T("audit.filter.anyAction") }].concat(actions.map(function (a) { return { value: a, label: actionLabel(a) }; })),
        onChange: function (v) { auditView.action = v; auditView.page = 1; paint(); } });
      const resultSel = ui.select({ size: "sm", label: T("audit.filter.result"), value: auditView.result, options: [
        { value: "all", label: T("audit.filter.anyResult") }, { value: "success", label: T("result.success") }, { value: "denied", label: T("result.denied") }, { value: "failure", label: T("result.failure") }],
        onChange: function (v) { auditView.result = v; auditView.page = 1; paint(); } });
      const target = searchInput({ label: T("audit.filter.target"), placeholder: T("audit.filter.targetPh"), value: auditView.target, onInput: function (v) { auditView.target = v; auditView.page = 1; paint(); } });
      target.querySelector("input").classList.add("input--sm");
      const fromIn = h("input", { class: "input input--sm", type: "date", value: auditView.from, min: "2026-11-01", max: "2026-11-30" });
      const toIn = h("input", { class: "input input--sm", type: "date", value: auditView.to, min: "2026-11-01", max: "2026-11-30" });
      const fFrom = ui.field({ label: T("audit.filter.from"), input: fromIn });
      const fTo = ui.field({ label: T("audit.filter.to"), input: toIn });
      fromIn.addEventListener("change", function () { auditView.from = fromIn.value; auditView.page = 1; paint(); });
      toIn.addEventListener("change", function () { auditView.to = toIn.value; auditView.page = 1; paint(); });
      const clearBtn = ui.button({ label: T("filter.clear"), size: "sm", variant: "ghost", icon: "x", attrs: { "data-focus-key": "audit-clear" }, onClick: function () {
        auditView.actor = "all"; auditView.action = "all"; auditView.target = ""; auditView.from = ""; auditView.to = ""; auditView.result = "all"; auditView.page = 1;
        try { history.replaceState(history.state, "", A.href("admin-audit")); } catch (e) { /* ignore */ }
        ctx.query.target = null;
        keepFocus(el, function () { build(el, opt); });
      } });
      const countEl = h("p", { class: "t-sm t-secondary", "aria-live": "polite" });
      const tableHost = h("div");
      const pagerHost = h("div");
      el.replaceChildren(
        h("div", { class: "adm-audit-filters", role: "search", "aria-label": T("audit.filtersLabel") },
          labelled(T("audit.filter.actor"), actorSel),
          labelled(T("audit.filter.action"), actionSel),
          h("div", { class: "adm-filter" }, h("span", { class: "adm-filter__label", "aria-hidden": "true" }, T("audit.filter.target")), target),
          fFrom, fTo,
          labelled(T("audit.filter.result"), resultSel),
          h("div", { class: "adm-audit-filters__end" }, clearBtn)),
        countEl, tableHost, pagerHost);
      paint();

      function filtered() {
        const q = norm(auditView.target.trim());
        const from = auditView.from, to = auditView.to;
        const rangeOk = !(from && to && from > to);
        setFieldError(fTo, toIn, rangeOk ? null : T("audit.err.range"));
        return data().filter(function (e) {
          const dk = dayKey(e.at);
          return (auditView.actor === "all" || e.actorId === auditView.actor) &&
            (auditView.action === "all" || e.action === auditView.action) &&
            (auditView.result === "all" || e.result === auditView.result) &&
            (!q || norm(e.target).indexOf(q) >= 0) &&
            (!rangeOk || ((!from || dk >= from) && (!to || dk <= to)));
        });
      }
      function paint() {
        const list = filtered();
        currentRows = list;
        const pages = Math.max(1, Math.ceil(list.length / AUDIT_PAGE));
        auditView.page = Math.min(auditView.page, pages);
        const start = (auditView.page - 1) * AUDIT_PAGE;
        const rows = list.slice(start, start + AUDIT_PAGE);
        countEl.textContent = list.length ? T("audit.count", { from: start + 1, to: start + rows.length, n: list.length, total: data().length }) : "";
        keepFocus(tableHost, function () {
          if (!data().length) { tableHost.replaceChildren(h("div", { class: "card" }, emptyCard({ icon: "history", title: T("audit.emptyTitle"), text: T("audit.emptyText") }))); return; }
          if (!list.length) {
            tableHost.replaceChildren(h("div", { class: "card" }, emptyCard({ icon: "filter", title: T("filter.noneTitle"), text: T("audit.none"),
              actions: [ui.button({ label: T("filter.clear"), onClick: function () { clearBtn.click(); } })] })));
            return;
          }
          const time = function (e) {
            return h("div", { class: "adm-time" }, h("time", { datetime: e.at }, fmt.date(e.at, "datetime")), h("span", { class: "t-caption" }, fmt.relative(e.at)));
          };
          const action = function (e) {
            return h("div", { class: "adm-actioncell" },
              h("span", null, actionLabel(e.action), e.fresh ? h("span", { class: "adm-new" }, ui.badge(T("audit.new"), "outline")) : null),
              h("span", { class: "t-mono t-caption" }, e.action));
          };
          const target = function (e) { return h("span", { class: "t-mono", title: e.target }, e.target); };
          const details = function (e) {
            return ui.button({ label: T("audit.details"), size: "sm", variant: "ghost", attrs: { "aria-label": T("audit.detailsLabel", { action: actionLabel(e.action), target: e.target }), "aria-haspopup": "dialog", "data-focus-key": "audit-" + e.id }, onClick: function () { openAuditDetail(e); } });
          };
          // Cards: what happened and its result lead each card, with Details beside the result.
          const paintCards = function () {
            tableHost.replaceChildren(cardList(T("audit.caption"), rows.map(function (e) {
              return rowCard({
                id: e.id, cls: e.fresh ? "adm-fresh" : null,
                title: action(e),
                status: auditResultBadge(e),
                action: details(e),
                facts: [
                  { label: T("audit.col.time"), value: time(e) },
                  { label: T("audit.col.actor"), value: userChip(e.actorId, "xs") },
                  { label: T("audit.col.target"), value: h("span", { class: "adm-target" }, target(e)), wide: true }]
              });
            })));
          };
          if (layout.useCards()) { paintCards(); return; }
          tableHost.replaceChildren(h("div", { class: "table-wrap adm-audit-wrap" }, h("table", { class: "table adm-table adm-audit-table" },
            h("caption", { class: "sr-only" }, T("audit.caption")),
            h("thead", null, h("tr", null,
              h("th", { scope: "col" }, T("audit.col.time")),
              h("th", { scope: "col" }, T("audit.col.actor")),
              h("th", { scope: "col" }, T("audit.col.action")),
              h("th", { scope: "col" }, T("audit.col.target")),
              h("th", { scope: "col" }, T("audit.col.result")),
              h("th", { scope: "col", class: "adm-audit-ip" }, T("audit.col.ip")),
              h("th", { scope: "col", class: "col-shrink" }, h("span", { class: "sr-only" }, T("col.actions"))))),
            h("tbody", null, rows.map(function (e) {
              return h("tr", { class: e.fresh ? "adm-fresh" : null },
                h("td", { class: "adm-nowrap" }, time(e)),
                h("td", null, userChip(e.actorId, "xs")),
                h("td", null, action(e)),
                h("td", { class: "adm-target" }, target(e)),
                h("td", null, auditResultBadge(e)),
                h("td", { class: "t-mono t-sm t-secondary adm-audit-ip" }, e.ip),
                h("td", { class: "col-shrink" }, details(e)));
            })))));
          if (layout.overflows()) paintCards();
        });
        pagerHost.replaceChildren(pages > 1 ? h("div", { class: "adm-pager" }, ui.pagination({ page: auditView.page, pages: pages, onChange: function (p) {
          auditView.page = p;
          paint();
          const first = tableHost.querySelector("tbody button, .adm-card button");
          if (first) first.focus({ preventScroll: true });
        } })) : null);
      }
    }
  }

  /* ================= Strings ================= */
  A.i18n.add({
    vi: {
      "adm.cmd.admin": "Quản trị: xem việc cần xử lý",
      "adm.cmd.admin-sources": "Quản trị: duyệt và sửa nguồn RSS",
      "adm.cmd.admin-moderation": "Quản trị: kiểm duyệt hàng đợi",
      "adm.cmd.admin-digests": "Quản trị: biên tập bản tin ngày",
      "adm.cmd.admin-users": "Quản trị: người dùng và vai trò",
      "adm.cmd.admin-ingestion": "Quản trị: sức khoẻ thu thập dữ liệu",
      "adm.cmd.admin-api": "Quản trị: mức dùng và hạn mức API",
      "adm.cmd.admin-audit": "Quản trị: tra nhật ký kiểm toán",

      "adm.metric.outboxLagSeconds": "Độ trễ outbox",
      "adm.metric.queueDepth": "Độ sâu hàng đợi",
      "adm.metric.consumerRate": "Tốc độ consumer",
      "adm.metric.errorRatePercent": "Tỉ lệ lỗi",
      "adm.metric.rateValue": "{n} tin/giây",
      "adm.level.ok": "Ổn định",
      "adm.level.recovered": "Đã phục hồi",
      "adm.level.warn": "Cần theo dõi",
      "adm.level.fail": "Báo động",
      "adm.sev.fail": "Nghiêm trọng",
      "adm.sev.warn": "Cảnh báo",
      "adm.sev.info": "Thông tin",
      "adm.reason.label": "Lý do",
      "adm.reason.help": "Lý do được lưu vào nhật ký kiểm toán cùng thao tác này.",
      "adm.reason.placeholder": "Ví dụ: theo yêu cầu của nhóm vận hành ngày 23/11",
      "adm.reason.required": "Hãy ghi lý do, ít nhất 4 ký tự.",
      "adm.state.errorTitle": "Không tải được dữ liệu quản trị",
      "adm.state.errorText": "Máy chủ quản trị không phản hồi (mô phỏng). Chưa có thay đổi nào bị mất. Hãy thử tải lại.",
      "adm.state.retry": "Tải lại",
      "adm.audit.system": "Hệ thống",
      "adm.audit.undoReason": "Hoàn tác ngay sau thao tác",
      "adm.bulk.label": "Thao tác hàng loạt",
      "adm.bulk.selected": "Đã chọn {n}",
      "adm.bulk.clear": "Bỏ chọn",
      "adm.filter.allLangs": "Mọi ngôn ngữ",
      "adm.filter.noneTitle": "Không có kết quả khớp bộ lọc",
      "adm.filter.clear": "Xoá bộ lọc",
      "adm.col.actions": "Thao tác",
      "adm.col.status": "Trạng thái",
      "adm.toast.undone": "Đã hoàn tác",
      "adm.platform.github": "GitHub",
      "adm.result.success": "Thành công",
      "adm.result.denied": "Bị từ chối",
      "adm.result.failure": "Thất bại",
      "adm.digest.status.draft": "Bản nháp",
      "adm.digest.status.scheduled": "Đã lên lịch",
      "adm.digest.status.published": "Đã xuất bản",

      "adm.ov.refresh": "Làm mới",
      "adm.ov.lead.fail.one": "{n} việc nghiêm trọng cần bạn xử lý ngay.",
      "adm.ov.lead.fail.other": "{n} việc nghiêm trọng cần bạn xử lý ngay.",
      "adm.ov.lead.warn.one": "Không có việc nghiêm trọng. {n} cảnh báo cần xem.",
      "adm.ov.lead.warn.other": "Không có việc nghiêm trọng. {n} cảnh báo cần xem.",
      "adm.ov.lead.info.one": "Mọi thứ đang ổn. {n} việc đang chờ bạn quyết định.",
      "adm.ov.lead.info.other": "Mọi thứ đang ổn. {n} việc đang chờ bạn quyết định.",
      "adm.ov.lead.clear": "Mọi thứ đang ổn và không có việc nào chờ bạn.",
      "adm.ov.attn.title": "Cần bạn xử lý",
      "adm.ov.attn.sub": "Sắp theo mức độ, nghiêm trọng nhất lên đầu",
      "adm.ov.attn.emptyTitle": "Không có việc nào chờ bạn",
      "adm.ov.attn.emptyText": "Nguồn tin, hàng đợi kiểm duyệt và đường ống thu thập đều ổn. Màn hình tự cập nhật khi có thay đổi.",
      "adm.attn.failing.title.one": "{n} nguồn RSS đang lỗi",
      "adm.attn.failing.title.other": "{n} nguồn RSS đang lỗi",
      "adm.attn.failing.item": "{name}: {error} ({n} lần liên tiếp)",
      "adm.attn.lastOk": "Lần lấy được gần nhất {time}",
      "adm.attn.lastTry": "Lần thử gần nhất {time}",
      "adm.attn.failing.action": "Xem nguồn lỗi",
      "adm.attn.metric.title": "{metric} đang ở mức {value}",
      "adm.attn.metric.detail": "Vượt ngưỡng {threshold}. Mở đường ống để tìm khâu đang chậm.",
      "adm.attn.liveNow": "Đo trực tiếp",
      "adm.attn.metric.action": "Mở sức khoẻ thu thập",
      "adm.attn.mod.title.one": "{n} mục chờ kiểm duyệt",
      "adm.attn.mod.title.other": "{n} mục chờ kiểm duyệt",
      "adm.attn.mod.detail": "{flagged} mục bị gắn cờ, {proposals} đề xuất nguồn mới",
      "adm.attn.mod.oldest": "Cũ nhất {time} · mục tiêu: duyệt trong {hours} giờ",
      "adm.attn.mod.oldestLate": "Cũ nhất {time}, quá mục tiêu duyệt trong {hours} giờ",
      "adm.attn.mod.action": "Mở hàng đợi",
      "adm.attn.dead.title.one": "{n} thư chết trong RabbitMQ",
      "adm.attn.dead.title.other": "{n} thư chết trong RabbitMQ",
      "adm.attn.dead.detail": "Sự kiện không xử lý được sau nhiều lần thử. Đọc lỗi rồi gửi lại hoặc loại bỏ.",
      "adm.attn.dead.oldest": "Cũ nhất {time}",
      "adm.attn.dead.action": "Xem thư chết",
      "adm.attn.spike.action": "Xem 24 giờ qua",
      "adm.attn.jobs.title.one": "{n} tác vụ thu thập suy giảm",
      "adm.attn.jobs.title.other": "{n} tác vụ thu thập suy giảm",
      "adm.attn.jobs.meta": "{ok}/{n} tác vụ ổn định",
      "adm.attn.recovered.meta.one": "{n} chỉ số từng vượt ngưỡng, nay đã ổn định",
      "adm.attn.recovered.meta.other": "{n} chỉ số từng vượt ngưỡng, nay đã ổn định",
      "adm.attn.pending.title.one": "{n} nguồn mới chờ duyệt",
      "adm.attn.pending.title.other": "{n} nguồn mới chờ duyệt",
      "adm.attn.pending.action": "Duyệt nguồn",
      "adm.attn.digest.title": "Bản tin {date} chưa lên lịch",
      "adm.attn.digest.detail.one": "Bản nháp đang có {n} tin.",
      "adm.attn.digest.detail.other": "Bản nháp đang có {n} tin.",
      "adm.attn.digest.action": "Biên tập bản tin",
      "adm.attn.keys.title.one": "{n} khoá API gần chạm hạn mức ngày",
      "adm.attn.keys.title.other": "{n} khoá API gần chạm hạn mức ngày",
      "adm.attn.keys.item": "{name} đã dùng {pct}",
      "adm.attn.keys.action": "Xem hạn mức",
      "adm.ov.glance.title": "Sức khoẻ thu thập",
      "adm.ov.glance.sub": "Kiểm tra trực tiếp, kèm điểm xấu nhất của 24 giờ qua",
      "adm.ov.glance.open": "Chi tiết",
      "adm.ov.glance.caption": "Chỉ số đường ống thu thập, đo trực tiếp",
      "adm.ov.glance.metric": "Chỉ số",
      "adm.ov.glance.now": "Hiện tại",
      "adm.ov.glance.trend": "24 giờ",
      "adm.ov.glance.trendLabel": "{metric} trong 24 giờ qua",
      "adm.ov.glance.peak": "Đỉnh {value} lúc {time}",
      "adm.ov.glance.low": "Thấp nhất {value} lúc {time}",
      "adm.ov.health.checks": "Kiểm tra sức khoẻ",
      "adm.ov.health.verdict.fail": "Có khâu đang báo động: {issues}.",
      "adm.ov.health.verdict.warn": "Có khâu cần theo dõi: {issues}.",
      "adm.ov.health.verdict.recovered": "Mọi khâu đang ổn định. Sự cố quanh {time} đã phục hồi.",
      "adm.ov.health.verdict.ok": "Mọi khâu đang ổn định.",
      "adm.ov.health.sources.one": "{n} nguồn RSS lỗi",
      "adm.ov.health.sources.other": "{n} nguồn RSS lỗi",
      "adm.ov.health.jobs.one": "{n} tác vụ suy giảm",
      "adm.ov.health.jobs.other": "{n} tác vụ suy giảm",
      "adm.ov.health.dead.one": "{n} thư chết",
      "adm.ov.health.dead.other": "{n} thư chết",
      "adm.ov.health.sourcesName": "Nguồn RSS",
      "adm.ov.health.sourcesCount": "{n}/{total} nguồn đang lỗi",
      "adm.ov.health.sourcesOk": "Cả {total} nguồn đang lấy được tin",
      "adm.ov.health.jobsName": "Tác vụ thu thập",
      "adm.ov.health.deadName": "Thư chết",
      "adm.ov.health.deadBad.one": "{n} thư chết, cũ nhất {time}",
      "adm.ov.health.deadBad.other": "{n} thư chết, cũ nhất {time}",
      "adm.ov.health.deadOk": "Không có thư chết",
      "adm.ov.glance.jobsOk": "Cả {n} tác vụ thu thập đang chạy ổn định.",
      "adm.ov.glance.jobsDegraded": "{ok} tác vụ ổn định, {bad} suy giảm: {names}.",
      "adm.ov.glance.snapshots": "Ảnh chụp star hôm nay",
      "adm.ov.glance.snapshotsValue": "{done} / {total} repo",
      "adm.ov.recent.title": "Hoạt động gần đây",
      "adm.ov.recent.all": "Mở nhật ký",
      "adm.ov.short.title": "Lối tắt",
      "adm.ov.short.mod": "Kiểm duyệt",
      "adm.ov.short.modMeta": "{n} mục đang chờ",
      "adm.ov.short.add": "Thêm nguồn RSS",
      "adm.ov.short.addMeta": "Kèm lấy thử và ghi chú giấy phép",
      "adm.ov.short.digest": "Biên tập bản tin {date}",
      "adm.ov.short.users": "Người dùng và vai trò",
      "adm.ov.short.usersMeta": "{admins} quản trị viên · {suspended} tài khoản tạm khoá",
      "adm.ov.short.api": "Hạn mức API",
      "adm.ov.short.apiMeta": "{n} khoá trên 90% hạn mức ngày",
      "adm.ov.short.palette": "Mọi trang quản trị đều mở được từ bảng lệnh",

      "adm.src.lead": "Nguồn RSS tiếng Việt và tiếng Anh do quản trị viên duyệt. Mỗi nguồn cần ghi chú giấy phép trước khi được lấy tin.",
      "adm.src.add": "Thêm nguồn",
      "adm.src.status.approved": "Đã duyệt",
      "adm.src.status.pending": "Chờ duyệt",
      "adm.src.status.failing": "Đang lỗi",
      "adm.src.status.disabled": "Đã tắt",
      "adm.src.tab.all": "Tất cả",
      "adm.src.tab.approved": "Đã duyệt",
      "adm.src.tab.pending": "Chờ duyệt",
      "adm.src.tab.failing": "Đang lỗi",
      "adm.src.tab.disabled": "Đã tắt",
      "adm.src.restricted.title": "Reddit, Product Hunt và Lobsters luôn tắt",
      "adm.src.restricted.text": "Ba nền tảng này chỉ được bật khi có văn bản cho phép từ chủ nền tảng, nên không thể thêm địa chỉ của chúng ở đây.",
      "adm.src.filter.lang": "Ngôn ngữ",
      "adm.src.filter.search": "Tìm nguồn theo tên hoặc URL",
      "adm.src.filter.searchPh": "Tìm theo tên hoặc URL",
      "adm.src.filter.status": "Lọc theo trạng thái",
      "adm.src.bulk.approve": "Duyệt ({n})",
      "adm.src.bulk.disable": "Tắt ({n})",
      "adm.src.bulk.delete": "Xoá ({n})",
      "adm.src.emptyTitle": "Chưa có nguồn RSS nào",
      "adm.src.emptyText": "Thêm nguồn đầu tiên: dán URL feed, lấy thử để xem tiêu đề, rồi ghi lại điều khoản trích dẫn.",
      "adm.src.noneText": "Thử bỏ bớt bộ lọc trạng thái, ngôn ngữ hoặc từ khoá.",
      "adm.src.selectAll": "Chọn mọi nguồn đang hiển thị",
      "adm.src.col.source": "Nguồn",
      "adm.src.col.lang": "Ngôn ngữ",
      "adm.src.col.status": "Trạng thái",
      "adm.src.col.lastAttempt": "Lần thử gần nhất",
      "adm.src.col.lastSuccess": "Lần lấy được gần nhất",
      "adm.src.col.perDay": "Mục mỗi ngày",
      "adm.src.caption": "Nguồn RSS, {n} dòng",
      "adm.src.act.approve": "Duyệt",
      "adm.src.act.retry": "Thử lại",
      "adm.src.act.enable": "Bật lại",
      "adm.src.act.test": "Lấy thử",
      "adm.src.act.testLabel": "Lấy thử {name}",
      "adm.src.act.retryLabel": "Thử lại {name}",
      "adm.src.act.disableLabel": "Tắt nguồn {name}",
      "adm.src.act.edit": "Sửa",
      "adm.src.act.disable": "Tắt nguồn",
      "adm.src.act.delete": "Xoá nguồn",
      "adm.src.menu": "Thao tác khác cho {name}",
      "adm.src.select": "Chọn nguồn {name}",
      "adm.src.proposedBy": "Đề xuất bởi {name}",
      "adm.src.noLicence": "Thiếu ghi chú giấy phép",
      "adm.src.errorLine": "{error} · lỗi {n} lần liên tiếp",
      "adm.src.never": "Chưa lấy được lần nào",
      "adm.src.neverTried": "Chưa thử lần nào",
      "adm.src.url.label": "URL feed của {name}",
      "adm.src.url.copy": "Sao chép URL feed của {name}",
      "adm.src.fail.first": "Lỗi đầu tiên",
      "adm.src.fail.next": "Lần thử lại tiếp theo",
      "adm.src.fail.response": "Đầu phản hồi gần nhất",
      "adm.src.fail.for": "Vì sao {name} lỗi:",
      "adm.src.fail.unknown": "Chưa rõ",
      "adm.src.toast.approved.one": "Đã duyệt {n} nguồn",
      "adm.src.toast.approved.other": "Đã duyệt {n} nguồn",
      "adm.src.toast.approvedOne": "Đã duyệt nguồn {name}",
      "adm.src.toast.created": "Đã thêm nguồn {name}",
      "adm.src.toast.saved": "Đã lưu thay đổi cho {name}",
      "adm.src.toast.missingLicence.one": "{n} nguồn chưa được duyệt vì thiếu ghi chú giấy phép: {names}",
      "adm.src.toast.missingLicence.other": "{n} nguồn chưa được duyệt vì thiếu ghi chú giấy phép: {names}",
      "adm.src.toast.disabled.one": "Đã tắt {n} nguồn",
      "adm.src.toast.disabled.other": "Đã tắt {n} nguồn",
      "adm.src.toast.deleted.one": "Đã xoá {n} nguồn",
      "adm.src.toast.deleted.other": "Đã xoá {n} nguồn",
      "adm.src.toast.retryOk": "Đã lấy lại được {name}. Nguồn trở về trạng thái đã duyệt.",
      "adm.src.toast.retryFail": "{name} vẫn lỗi: {error}. Kiểm tra URL feed hoặc tạm tắt nguồn.",
      "adm.src.del.titleOne": "Xoá nguồn {name}?",
      "adm.src.del.titleMany.one": "Xoá {n} nguồn?",
      "adm.src.del.titleMany.other": "Xoá {n} nguồn?",
      "adm.src.del.text": "Nguồn sẽ ngừng được lấy và biến khỏi danh sách. Tin đã thu thập vẫn giữ nguyên và vẫn dẫn về bài gốc. Không thể hoàn tác.",
      "adm.src.del.confirmOne": "Xoá nguồn",
      "adm.src.del.confirmMany.one": "Xoá {n} nguồn",
      "adm.src.del.confirmMany.other": "Xoá {n} nguồn",
      "adm.src.dlg.addTitle": "Thêm nguồn RSS",
      "adm.src.dlg.editTitle": "Sửa nguồn {name}",
      "adm.src.dlg.approveTitle": "Duyệt nguồn {name}",
      "adm.src.dlg.approveNoteTitle": "Cần ghi chú giấy phép trước khi duyệt",
      "adm.src.dlg.approveNote": "Ghi lại điều khoản cho phép hiển thị tiêu đề, đoạn mở đầu và ảnh xem trước của nguồn này.",
      "adm.src.dlg.name": "Tên nguồn",
      "adm.src.dlg.url": "URL feed",
      "adm.src.dlg.urlHelp": "RSS hoặc Atom, bắt đầu bằng https://",
      "adm.src.dlg.lang": "Ngôn ngữ bài viết",
      "adm.src.dlg.langAuto": "Tự nhận diện khi lấy thử",
      "adm.src.dlg.topic": "Chủ đề chính",
      "adm.src.dlg.licence": "Ghi chú giấy phép và điều khoản",
      "adm.src.dlg.licencePh": "Ví dụ: CC BY 4.0, cho phép trích đoạn kèm liên kết. Kiểm tra 11/2026.",
      "adm.src.dlg.licenceHelp": "Bắt buộc để duyệt. Ghi rõ điều khoản, nơi bạn đọc được và ngày kiểm tra.",
      "adm.src.dlg.test": "Lấy thử",
      "adm.src.dlg.testHelp": "Đọc feed một lần để xem tiêu đề và ngôn ngữ. Không lưu gì.",
      "adm.src.dlg.approve": "Duyệt nguồn",
      "adm.src.dlg.save": "Lưu thay đổi",
      "adm.src.dlg.savePending": "Lưu, chờ duyệt",
      "adm.src.dlg.saveApprove": "Lưu và duyệt",
      "adm.src.err.name": "Nhập tên nguồn, ít nhất 2 ký tự.",
      "adm.src.err.urlRequired": "Nhập URL feed.",
      "adm.src.err.urlInvalid": "URL chưa đúng định dạng. Ví dụ: https://example.vn/rss.xml",
      "adm.src.err.urlScheme": "Chỉ nhận địa chỉ http:// hoặc https://.",
      "adm.src.err.restricted": "{platform} luôn tắt cho tới khi có văn bản cho phép. Không thể thêm nguồn này.",
      "adm.src.err.duplicate": "URL này đã có trong danh sách nguồn.",
      "adm.src.err.licence": "Cần ghi chú giấy phép hoặc điều khoản trước khi duyệt, ít nhất 8 ký tự.",
      "adm.src.err.testFirst": "Hãy lấy thử thành công trước khi duyệt",
      "adm.src.err.testFirstText": "Nguồn mới chỉ được duyệt sau khi feed đọc được. Bạn vẫn có thể lưu ở trạng thái chờ duyệt.",
      "adm.src.test.busy": "Đang lấy {host}…",
      "adm.src.test.ok": "Đọc được",
      "adm.src.test.summary": "{format} · {lang} · khoảng {n} mục mỗi ngày",
      "adm.src.test.langSet": "Đã đặt ngôn ngữ theo kết quả nhận diện.",
      "adm.src.test.nothingSaved": "Lấy thử không lưu gì.",
      "adm.src.test.failBadge": "Không đọc được",
      "adm.src.test.retryHint": "Feed đọc được lúc này: bấm Thử lại để đưa nguồn về trạng thái đã duyệt.",
      "adm.src.test.okLine": "Lấy thử {name}: đọc được.",
      "adm.src.test.failLine": "Lấy thử {name}: không đọc được. {error}",
      "adm.src.test.failTitle": "Không đọc được feed",
      "adm.src.test.err404": "Máy chủ trả về HTTP 404. Kiểm tra lại đường dẫn feed.",
      "adm.src.test.errHtml": "Địa chỉ trả về trang HTML, không phải RSS hay Atom. Tìm liên kết feed trên trang đó.",

      "adm.mod.undo": "Hoàn tác",
      "adm.mod.lead.one": "{n} mục đang chờ, cũ nhất {time}.",
      "adm.mod.lead.other": "{n} mục đang chờ, cũ nhất {time}.",
      "adm.mod.leadEmpty": "Hàng đợi trống.",
      "adm.mod.keys.move": "di chuyển",
      "adm.mod.keys.approve": "duyệt",
      "adm.mod.keys.hide": "ẩn",
      "adm.mod.keys.pin": "ghim vào bản tin",
      "adm.mod.keys.select": "chọn",
      "adm.mod.keys.undo": "hoàn tác",
      "adm.mod.keys.scope": "Trong hàng đợi:",
      "adm.mod.keys.off": "Phím tắt một phím đang tắt. Phím mũi tên lên và xuống vẫn di chuyển trong hàng đợi.",
      "adm.mod.keys.turnOn": "Bật phím tắt một phím",
      "adm.mod.tabs": "Xem hàng đợi",
      "adm.mod.tab.open": "Đang chờ",
      "adm.mod.tab.done": "Đã xử lý",
      "adm.mod.kindFilter": "Loại mục",
      "adm.mod.kindAll.all": "Tất cả",
      "adm.mod.kindAll.news": "Tin",
      "adm.mod.kindAll.source": "Nguồn",
      "adm.mod.kindAll.repo": "Repo",
      "adm.mod.kind.news": "Tin",
      "adm.mod.kind.source": "Đề xuất nguồn",
      "adm.mod.kind.repo": "Repo",
      "adm.mod.hideReason": "Lý do ẩn",
      "adm.mod.bulk.approve": "Duyệt ({n})",
      "adm.mod.bulk.hide": "Ẩn ({n})",
      "adm.mod.bulk.pin": "Ghim ({n})",
      "adm.mod.emptyTitle": "Hàng đợi trống",
      "adm.mod.emptyText": "Bạn đã quyết định hết các mục bị gắn cờ. Mục mới sẽ xuất hiện ở đây khi hệ thống hoặc thành viên gắn cờ.",
      "adm.mod.showDone": "Xem mục đã xử lý",
      "adm.mod.doneEmptyTitle": "Chưa xử lý mục nào",
      "adm.mod.doneEmptyText": "Mục bạn duyệt, ẩn hoặc ghim sẽ nằm ở đây và có thể đưa lại vào hàng đợi.",
      "adm.mod.kindNone": "Không có mục thuộc loại này trong danh sách hiện tại.",
      "adm.mod.listLabel": "Mục kiểm duyệt",
      "adm.mod.select": "Chọn: {title}",
      "adm.mod.state.approved": "Đã duyệt",
      "adm.mod.state.hidden": "Đã ẩn",
      "adm.mod.state.pinned": "Đã ghim",
      "adm.mod.bySystem": "Hệ thống tự gắn cờ",
      "adm.mod.act.approve": "Duyệt",
      "adm.mod.act.approveSource": "Duyệt nguồn…",
      "adm.mod.act.keepRepo": "Giữ trong xếp hạng",
      "adm.mod.act.excludeRepo": "Loại khỏi xếp hạng",
      "adm.mod.act.hide": "Ẩn",
      "adm.mod.act.hideAs.duplicate": "Ẩn vì trùng lặp",
      "adm.mod.act.hideAs.spam": "Ẩn vì là spam",
      "adm.mod.act.hideAs.off-topic": "Ẩn vì lạc đề",
      "adm.mod.act.hideAs.paywalled": "Ẩn vì cần trả phí",
      "adm.mod.act.hideAs.broken-link": "Ẩn vì liên kết hỏng",
      "adm.mod.act.hideAs.licence": "Ẩn vì vấn đề giấy phép",
      "adm.mod.act.hideAs.star-anomaly": "Ẩn vì star bất thường",
      "adm.mod.act.hideAs.other": "Ẩn vì lý do khác",
      "adm.mod.preHideNote": "Cờ đã nêu lý do “{reason}”, nên Ẩn là thao tác chính. Chọn Duyệt nếu cờ gắn nhầm.",
      "adm.mod.dup.title": "Trùng với mục đã có trong Tin",
      "adm.mod.dup.open": "Mở mục gốc trong Tin",
      "adm.mod.act.pin": "Ghim vào bản tin",
      "adm.mod.pinOnlyNews": "Chỉ tin mới ghim được vào bản tin.",
      "adm.mod.hiddenFor": "Lý do: {reason}",
      "adm.mod.reopen": "Đưa lại vào hàng đợi",
      "adm.mod.origin": "Nguồn",
      "adm.mod.originalLang": "Ngôn ngữ gốc",
      "adm.mod.flaggedBy": "Gắn cờ bởi",
      "adm.mod.flaggedAt": "Thời điểm",
      "adm.mod.itemId": "Mã mục",
      "adm.mod.openSources": "Mở trong Nguồn tin",
      "adm.mod.openOriginal": "Mở liên kết của mục",
      "adm.mod.originalToast": "Bản mẫu không mở liên kết ngoài. Sản phẩm thật mở liên kết của mục trong thẻ mới.",
      "adm.mod.previewEmpty": "Chưa chọn mục nào",
      "adm.mod.previewEmptyText": "Chọn một mục trong hàng đợi, hoặc dùng J và K để di chuyển.",
      "adm.mod.previewEmptyTextArrows": "Chọn một mục trong hàng đợi, hoặc dùng phím mũi tên lên và xuống.",
      "adm.mod.sourceMissing": "Không còn nguồn tương ứng trong danh sách nguồn.",
      "adm.mod.toast.approve.one": "Đã duyệt {n} mục",
      "adm.mod.toast.approve.other": "Đã duyệt {n} mục",
      "adm.mod.toast.hide.one": "Đã ẩn {n} mục",
      "adm.mod.toast.hide.other": "Đã ẩn {n} mục",
      "adm.mod.toast.pin.one": "Đã ghim {n} tin vào bản tin",
      "adm.mod.toast.pin.other": "Đã ghim {n} tin vào bản tin",
      "adm.mod.toast.proposalsSkipped.one": "{n} đề xuất nguồn cần duyệt riêng để ghi chú giấy phép.",
      "adm.mod.toast.proposalsSkipped.other": "{n} đề xuất nguồn cần duyệt riêng để ghi chú giấy phép.",
      "adm.mod.toast.reopened": "Đã đưa mục trở lại hàng đợi",
      "adm.mod.nothingToUndo": "Không có thao tác nào để hoàn tác",
      "adm.mod.announce": "{action}. Mục tiếp theo: {next}",
      "adm.mod.announceEmpty": "hàng đợi trống",
      "adm.reason.duplicate": "Trùng lặp",
      "adm.reason.paywalled": "Cần trả phí",
      "adm.reason.off-topic": "Lạc đề",
      "adm.reason.new-source": "Nguồn mới",
      "adm.reason.broken-link": "Liên kết hỏng",
      "adm.reason.spam": "Spam",
      "adm.reason.star-anomaly": "Star bất thường",
      "adm.reason.licence": "Vấn đề giấy phép",
      "adm.reason.other": "Lý do khác",

      "adm.dg.lead": "Bản tin ngày {date}",
      "adm.dg.todayPublished": "Bản tin hôm nay ({date}) đã xuất bản lúc {time}.",
      "adm.dg.todayOpen": "Xem bản tin",
      "adm.dg.stories.title": "Thứ tự tin",
      "adm.dg.stories.sub": "Tin đầu tiên là tiêu đề chính của bản tin",
      "adm.dg.stories.emptyTitle": "Bản tin chưa có tin nào",
      "adm.dg.stories.emptyText": "Thêm tin từ luồng tin, hoặc ghim tin từ hàng đợi kiểm duyệt.",
      "adm.dg.handle": "Đổi vị trí {title}, đang ở {pos} trên {n}",
      "adm.dg.up": "Đưa lên: {title}",
      "adm.dg.down": "Đưa xuống: {title}",
      "adm.dg.remove": "Bỏ khỏi bản tin: {title}",
      "adm.dg.pinned": "Ghim từ kiểm duyệt",
      "adm.dg.reorderHelp": "Kéo tay nắm để đổi thứ tự, hoặc chọn tay nắm rồi dùng phím mũi tên lên, xuống, Home và End.",
      "adm.dg.lockedHelp": "Bản tin đã xuất bản nên không đổi được thứ tự.",
      "adm.dg.reposAuto": "5 repo nổi bật được thêm tự động từ xếp hạng tuần.",
      "adm.dg.add": "Thêm tin",
      "adm.dg.addHeading": "Tin từ luồng tin",
      "adm.dg.addNone": "Mọi tin trong luồng tin đã có trong bản tin.",
      "adm.dg.added": "Đã thêm: {title}",
      "adm.dg.removed": "Đã bỏ: {title}",
      "adm.dg.moved": "{title}: vị trí {pos} trên {n}",
      "adm.dg.note.title": "Lời biên tập",
      "adm.dg.note.sub": "Viết riêng cho từng ngôn ngữ, không dịch máy",
      "adm.dg.note.vi": "Lời biên tập tiếng Việt",
      "adm.dg.note.en": "Lời biên tập tiếng Anh",
      "adm.dg.noteCount": "{n}/{max} ký tự",
      "adm.dg.preview.title": "Xem trước",
      "adm.dg.preview.lang": "Ngôn ngữ xem trước",
      "adm.dg.preview.label": "Xem trước bản tin bằng {lang}",
      "adm.dg.pv.issue.vi": "Bản tin {date}",
      "adm.dg.pv.issue.en": "Daily digest, {date}",
      "adm.dg.pv.noStories.vi": "Chưa có tin",
      "adm.dg.pv.noStories.en": "No stories yet",
      "adm.dg.pv.noNote.vi": "Chưa có lời biên tập tiếng Việt. Người đọc tiếng Việt sẽ thấy bản tin không có lời mở đầu.",
      "adm.dg.pv.noNote.en": "No English note yet. English readers will see the digest without an introduction.",
      "adm.dg.pv.count.vi": "{n} tin · 5 repo nổi bật",
      "adm.dg.pv.count.en": "Stories: {n} · five standout repositories",
      "adm.dg.publish.panel": "Lên lịch và xuất bản",
      "adm.dg.date": "Ngày xuất bản",
      "adm.dg.time": "Giờ xuất bản",
      "adm.dg.tz": "Giờ Việt Nam (Asia/Saigon, UTC+7)",
      "adm.dg.unscheduleToEdit": "Huỷ lịch để đổi ngày giờ.",
      "adm.dg.err.time": "Chọn thời điểm sau bây giờ ít nhất 10 phút.",
      "adm.dg.checks": "Điều kiện xuất bản",
      "adm.dg.check.stories": "Ít nhất 5 tin (đang có {n})",
      "adm.dg.check.noteVi": "Có lời biên tập tiếng Việt",
      "adm.dg.check.noteEn": "Có lời biên tập tiếng Anh",
      "adm.dg.check.time": "Giờ xuất bản ở tương lai",
      "adm.dg.check.okWord": "Đạt",
      "adm.dg.check.badWord": "Chưa đạt",
      "adm.dg.blocked.one": "Còn {n} điều kiện chưa đạt.",
      "adm.dg.blocked.other": "Còn {n} điều kiện chưa đạt.",
      "adm.dg.ready": "Sẵn sàng. Bản tin sẽ xuất bản lúc {when}.",
      "adm.dg.scheduledFor": "Đã lên lịch xuất bản lúc {when} (giờ Việt Nam).",
      "adm.dg.unschedule": "Huỷ lịch",
      "adm.dg.publishNow": "Xuất bản ngay",
      "adm.dg.schedule": "Lên lịch",
      "adm.dg.scheduleConfirm.title": "Lên lịch bản tin {date}?",
      "adm.dg.scheduleConfirm.text.one": "Bản tin {n} tin sẽ tự xuất bản lúc {when} (giờ Việt Nam). Bạn vẫn sửa được nội dung hoặc huỷ lịch trước giờ đó.",
      "adm.dg.scheduleConfirm.text.other": "Bản tin {n} tin sẽ tự xuất bản lúc {when} (giờ Việt Nam). Bạn vẫn sửa được nội dung hoặc huỷ lịch trước giờ đó.",
      "adm.dg.publishConfirm.title": "Xuất bản bản tin {date} ngay?",
      "adm.dg.publishConfirm.text.one": "{n} tin sẽ hiện ngay ở trang Bản tin và trong bản đọc ngoại tuyến. Sau khi xuất bản, bản mẫu này không cho sửa nữa.",
      "adm.dg.publishConfirm.text.other": "{n} tin sẽ hiện ngay ở trang Bản tin và trong bản đọc ngoại tuyến. Sau khi xuất bản, bản mẫu này không cho sửa nữa.",
      "adm.dg.published": "Đã xuất bản lúc {time}",
      "adm.dg.publishedText": "Bản tin đang hiện ở trang Bản tin và trong bản đọc ngoại tuyến.",
      "adm.dg.openDigest": "Xem bản tin",
      "adm.dg.toast.scheduled": "Đã lên lịch lúc {when}",
      "adm.dg.toast.unscheduled": "Đã huỷ lịch. Bản tin trở về bản nháp.",
      "adm.dg.toast.published": "Đã xuất bản bản tin",
      "adm.dg.past.title": "Bản tin đã xuất bản",
      "adm.dg.past.sub": "Các số gần nhất",
      "adm.dg.past.date": "Ngày",
      "adm.dg.past.headline": "Tiêu đề",
      "adm.dg.past.stories": "Tin",
      "adm.dg.past.repos": "Repo",
      "adm.dg.past.releases": "Bản phát hành",
      "adm.dg.past.open": "Xem",
      "adm.dg.past.openLabel": "Xem bản tin {date}",
      "adm.dg.past.emptyTitle": "Chưa có bản tin nào",
      "adm.dg.past.emptyText": "Bản tin đầu tiên sẽ xuất hiện ở đây sau khi xuất bản.",

      "adm.users.lead": "Thành viên và quản trị viên. Mọi thay đổi vai trò hoặc trạng thái cần lý do và được ghi vào nhật ký.",
      "adm.users.search": "Tìm người dùng",
      "adm.users.searchPh": "Tên, email hoặc tên người dùng",
      "adm.users.filter.role": "Vai trò",
      "adm.users.filter.allRoles": "Mọi vai trò",
      "adm.users.filter.status": "Trạng thái",
      "adm.users.filter.allStatuses": "Mọi trạng thái",
      "adm.users.status.active": "Đang hoạt động",
      "adm.users.status.suspended": "Tạm khoá",
      "adm.users.count": "{from}–{to} trên {n} người dùng",
      "adm.users.none": "Không có người dùng khớp. Thử tên khác hoặc bỏ bớt bộ lọc.",
      "adm.users.caption": "Danh sách người dùng",
      "adm.users.col.user": "Người dùng",
      "adm.users.col.role": "Vai trò",
      "adm.users.col.provider": "Đăng nhập qua",
      "adm.users.col.joined": "Tham gia",
      "adm.users.col.lastSeen": "Hoạt động gần nhất",
      "adm.users.you": "Bạn",
      "adm.users.handle": "Tên người dùng",
      "adm.users.keys": "Khoá API",
      "adm.users.keysValue": "{active} đang dùng trên {n} khoá",
      "adm.users.keysNone": "Chưa tạo khoá",
      "adm.users.id": "Mã người dùng",
      "adm.users.roleTitle": "Vai trò",
      "adm.users.roleHelpMember": "Thành viên đọc tin, lưu repo, tạo bộ sưu tập và khoá API. Quản trị viên có thêm toàn bộ khu quản trị.",
      "adm.users.roleHelpAdmin": "Quản trị viên duyệt nguồn, kiểm duyệt, biên tập bản tin và quản lý người dùng.",
      "adm.users.makeAdmin": "Cấp quyền quản trị viên",
      "adm.users.makeMember": "Chuyển về thành viên",
      "adm.users.statusTitle": "Trạng thái tài khoản",
      "adm.users.suspendHelp": "Tài khoản tạm khoá không đăng nhập được và khoá API ngừng hoạt động. Dữ liệu vẫn giữ nguyên.",
      "adm.users.reactivateHelp": "Mở khoá để người dùng đăng nhập lại được.",
      "adm.users.suspend": "Tạm khoá tài khoản",
      "adm.users.reactivate": "Mở khoá tài khoản",
      "adm.users.history": "Hoạt động liên quan",
      "adm.users.historyNone": "Chưa có sự kiện nào trong nhật ký.",
      "adm.users.historyAll": "Xem tất cả trong nhật ký",
      "adm.users.guard.self": "Bạn không thể tự hạ quyền của chính mình. Nhờ một quản trị viên khác làm việc này.",
      "adm.users.guard.lastAdmin": "Đây là quản trị viên đang hoạt động cuối cùng. Cấp quyền cho người khác trước, nếu không sẽ không còn ai quản trị được hệ thống.",
      "adm.users.guard.suspended": "Tài khoản đang tạm khoá. Mở khoá trước khi cấp quyền quản trị.",
      "adm.users.guard.selfSuspend": "Bạn không thể tự khoá tài khoản của mình.",
      "adm.users.guard.changed": "Chưa thay đổi: điều kiện đã khác đi trong lúc bạn xác nhận.",
      "adm.users.promote.title": "Cấp quyền quản trị cho {name}?",
      "adm.users.promote.text": "{name} sẽ vào được toàn bộ khu quản trị: nguồn tin, kiểm duyệt, bản tin, người dùng và nhật ký.",
      "adm.users.promote.confirm": "Cấp quyền",
      "adm.users.demote.title": "Chuyển {name} về thành viên?",
      "adm.users.demote.text": "{name} mất quyền vào khu quản trị ngay lập tức. Thao tác đã làm trước đó vẫn nằm trong nhật ký.",
      "adm.users.demote.confirm": "Chuyển về thành viên",
      "adm.users.suspendConfirm.title": "Tạm khoá {name}?",
      "adm.users.suspendConfirm.text": "{name} bị đăng xuất khỏi mọi thiết bị và không đăng nhập lại được cho tới khi được mở khoá.",
      "adm.users.reactivateConfirm.title": "Mở khoá {name}?",
      "adm.users.reactivateConfirm.text": "{name} sẽ đăng nhập lại được với vai trò hiện tại.",
      "adm.users.toast.promoted": "{name} giờ là quản trị viên",
      "adm.users.toast.demoted": "{name} giờ là thành viên",
      "adm.users.toast.suspended": "Đã tạm khoá {name}",
      "adm.users.toast.reactivated": "Đã mở khoá {name}",

      "adm.ing.lead.ok": "Đường ống đang chạy ổn định.",
      "adm.ing.lead.warn.one": "{n} khâu cần theo dõi.",
      "adm.ing.lead.warn.other": "{n} khâu cần theo dõi.",
      "adm.ing.lead.fail.one": "{n} khâu cần xử lý, có khâu đang báo động.",
      "adm.ing.lead.fail.other": "{n} khâu cần xử lý, có khâu đang báo động.",
      "adm.ing.pipeline.title": "Đường ống thu thập",
      "adm.ing.pipeline.sub": "Từ lúc lấy dữ liệu tới lúc consumer xử lý xong, đo trực tiếp",
      "adm.ing.pipeline.label": "Các khâu của đường ống thu thập, theo thứ tự",
      "adm.ing.stage.worker": "Ingestion worker",
      "adm.ing.stage.workerRole": "Lấy star GitHub, Hacker News, RSS, GitHub Releases và dev.to theo lịch",
      "adm.ing.stage.outbox": "PostgreSQL · transactional outbox",
      "adm.ing.stage.outboxRole": "Ghi dữ liệu và sự kiện outbox trong cùng một giao dịch",
      "adm.ing.stage.broker": "RabbitMQ",
      "adm.ing.stage.brokerRole": "Nhận sự kiện từ outbox và chuyển tới consumer",
      "adm.ing.stage.consumers": "Consumer · inbox",
      "adm.ing.stage.consumersRole": "Xử lý mỗi sự kiện đúng một lần nhờ bảng inbox",
      "adm.ing.stage.workerOk": "{n} tác vụ ổn định",
      "adm.ing.stage.workerBad": "{bad}/{n} tác vụ suy giảm",
      "adm.ing.stage.outboxMetric": "Độ trễ {lag}",
      "adm.ing.stage.brokerMetric": "{depth} tin chờ · {dead} thư chết",
      "adm.ing.stage.consumersMetric": "{rate} · lỗi {err}",
      "adm.ing.charts.title": "24 giờ qua",
      "adm.ing.charts.sub": "Theo giờ, giờ Việt Nam. Di chuột hoặc dùng phím mũi tên trên biểu đồ để xem từng giờ.",
      "adm.ing.incident.title": "Sự cố quanh {time}, đã phục hồi",
      "adm.ing.chart.threshold": "Cảnh báo từ {value}",
      "adm.ing.chart.thresholdLow": "Cảnh báo khi dưới {value}",
      "adm.ing.chart.now": "Hiện tại",
      "adm.ing.chart.title": "{metric} theo giờ trong 24 giờ qua",
      "adm.ing.jobs.title": "Trạng thái lấy dữ liệu theo nguồn",
      "adm.ing.jobs.sub": "Từng tác vụ của Ingestion worker",
      "adm.ing.jobs.col.job": "Tác vụ",
      "adm.ing.jobs.col.lastRun": "Lần chạy gần nhất",
      "adm.ing.jobs.col.duration": "Thời lượng",
      "adm.ing.jobs.col.processed": "Đã xử lý",
      "adm.ing.jobs.ok": "Ổn định",
      "adm.ing.jobs.degraded": "Suy giảm",
      "adm.ing.jobs.failingSources.one": "{n} nguồn đang lỗi",
      "adm.ing.jobs.failingSources.other": "{n} nguồn đang lỗi",
      "adm.ing.jobs.run": "Chạy lại",
      "adm.ing.jobs.runLabel": "Chạy lại tác vụ {name}",
      "adm.ing.jobs.ran": "Đã chạy lại {name}",
      "adm.ing.jobs.ranDegraded.one": "Đã chạy lại. {n} nguồn RSS vẫn lỗi nên tác vụ vẫn suy giảm.",
      "adm.ing.jobs.ranDegraded.other": "Đã chạy lại. {n} nguồn RSS vẫn lỗi nên tác vụ vẫn suy giảm.",
      "adm.ing.jobs.openSources": "Xem nguồn lỗi",
      "adm.ing.dead.title": "Thư chết (dead-letter)",
      "adm.ing.dead.sub": "Sự kiện RabbitMQ không xử lý được sau nhiều lần thử",
      "adm.ing.dead.retryAll": "Gửi lại tất cả",
      "adm.ing.dead.col.message": "Sự kiện",
      "adm.ing.dead.col.source": "Nguồn",
      "adm.ing.dead.col.error": "Lỗi gốc",
      "adm.ing.dead.col.attempts": "Số lần thử",
      "adm.ing.dead.col.first": "Lỗi lần đầu",
      "adm.ing.dead.retry": "Gửi lại",
      "adm.ing.dead.retryLabel": "Gửi lại sự kiện {id}",
      "adm.ing.dead.discard": "Loại bỏ",
      "adm.ing.dead.discardLabel": "Loại bỏ sự kiện {id}",
      "adm.ing.dead.discardTitle": "Loại bỏ thư chết này?",
      "adm.ing.dead.discardText": "Sự kiện {type} từ {source} sẽ bị xoá vĩnh viễn và không được xử lý. Không thể hoàn tác.",
      "adm.ing.dead.discarded": "Đã loại bỏ thư chết",
      "adm.ing.dead.toastOk": "Đã gửi lại. Consumer xử lý thành công.",
      "adm.ing.dead.toastFail": "Vẫn lỗi: {error}. Cần sửa dữ liệu nguồn trước khi gửi lại.",
      "adm.ing.dead.toastMany": "Đã gửi lại: {ok} thành công, {bad} vẫn lỗi.",
      "adm.ing.dead.emptyTitle": "Không có thư chết",
      "adm.ing.dead.emptyText": "Consumer đã xử lý mọi sự kiện.",

      "adm.api.lead.one": "{calls} yêu cầu trong 24 giờ qua từ {n} khoá đang hoạt động.",
      "adm.api.lead.other": "{calls} yêu cầu trong 24 giờ qua từ {n} khoá đang hoạt động.",
      "adm.api.requests.title": "Yêu cầu mỗi ngày",
      "adm.api.requests.sub": "30 ngày qua, mọi khoá",
      "adm.api.requests.series": "Yêu cầu",
      "adm.api.hits.title": "Bị chặn do vượt hạn mức (429)",
      "adm.api.hits.sub": "Yêu cầu vượt hạn mức ngày, 30 ngày qua",
      "adm.api.endpoints.title": "Endpoint dùng nhiều nhất",
      "adm.api.endpoints.sub": "Số lần gọi trong 24 giờ qua",
      "adm.api.emptyTitle": "Chưa có khoá API nào",
      "adm.api.emptyText": "Khi thành viên tạo khoá API, mức dùng và hạn mức sẽ hiện ở đây.",
      "adm.api.keys.title": "Khoá API và hạn mức",
      "adm.api.keys.sub": "Sắp theo mức dùng so với hạn mức ngày",
      "adm.api.maskedNote": "Quản trị viên chỉ thấy khoá ở dạng che. Giá trị đầy đủ không bao giờ được trả về.",
      "adm.api.col.key": "Khoá",
      "adm.api.col.owner": "Chủ khoá",
      "adm.api.col.usage": "Dùng 24 giờ / hạn mức ngày",
      "adm.api.col.hits": "429 trong 30 ngày",
      "adm.api.status.active": "Đang dùng",
      "adm.api.status.blocked": "Đã chặn",
      "adm.api.status.revoked": "Đã thu hồi",
      "adm.api.revokedNote": "Chủ khoá đã thu hồi",
      "adm.api.usageValue": "{used} / {limit}",
      "adm.api.limitEdit": "Sửa hạn mức ngày của {name}",
      "adm.api.limitLabel": "Hạn mức ngày mới cho {name}",
      "adm.api.limitSave": "Lưu hạn mức",
      "adm.api.limitError": "Nhập số nguyên từ {min} đến {max}.",
      "adm.api.toast.limit": "Hạn mức ngày của {name} giờ là {value}",
      "adm.api.block": "Chặn khoá",
      "adm.api.blockLabel": "Chặn khoá {name}",
      "adm.api.unblock": "Bỏ chặn",
      "adm.api.unblockLabel": "Bỏ chặn khoá {name}",
      "adm.api.blockTitle": "Chặn khoá {name}?",
      "adm.api.blockText": "Mọi yêu cầu dùng khoá này sẽ nhận lỗi 403 ngay lập tức cho tới khi bạn bỏ chặn. Chủ khoá: {owner}.",
      "adm.api.unblockTitle": "Bỏ chặn {name}?",
      "adm.api.unblockText": "Khoá dùng được trở lại ngay, trong hạn mức ngày hiện tại.",
      "adm.api.toast.blocked": "Đã chặn {name}",
      "adm.api.toast.unblocked": "Đã bỏ chặn {name}",

      "adm.audit.lead": "Mọi thao tác thay đổi dữ liệu hoặc quyền, kể cả các lần truy cập bị từ chối.",
      "adm.audit.export": "Xuất",
      "adm.audit.export.csv": "CSV, {n} sự kiện đang lọc",
      "adm.audit.export.json": "JSON, {n} sự kiện đang lọc",
      "adm.audit.exportToast": "Bản mẫu không tạo tệp. Sản phẩm thật sẽ xuất {n} sự kiện đang lọc dưới dạng {format}.",
      "adm.audit.filtersLabel": "Lọc nhật ký",
      "adm.audit.filter.actor": "Người thực hiện",
      "adm.audit.filter.anyone": "Bất kỳ ai",
      "adm.audit.filter.action": "Hành động",
      "adm.audit.filter.anyAction": "Mọi hành động",
      "adm.audit.filter.result": "Kết quả",
      "adm.audit.filter.anyResult": "Mọi kết quả",
      "adm.audit.filter.target": "Đối tượng",
      "adm.audit.filter.targetPh": "Mã nguồn, người dùng, khoá…",
      "adm.audit.filter.from": "Từ ngày",
      "adm.audit.filter.to": "Đến ngày",
      "adm.audit.err.range": "Ngày kết thúc phải sau ngày bắt đầu.",
      "adm.audit.count": "{from}–{to} trên {n} sự kiện khớp ({total} tổng)",
      "adm.audit.none": "Không có sự kiện khớp. Thử nới khoảng ngày hoặc bỏ bớt điều kiện.",
      "adm.audit.caption": "Nhật ký kiểm toán",
      "adm.audit.emptyTitle": "Nhật ký chưa có sự kiện",
      "adm.audit.emptyText": "Mọi thao tác thay đổi dữ liệu hoặc quyền sẽ xuất hiện ở đây.",
      "adm.audit.col.time": "Thời gian",
      "adm.audit.col.actor": "Người thực hiện",
      "adm.audit.col.action": "Hành động",
      "adm.audit.col.target": "Đối tượng",
      "adm.audit.col.result": "Kết quả",
      "adm.audit.col.ip": "IP",
      "adm.audit.new": "Mới",
      "adm.audit.details": "Chi tiết",
      "adm.audit.detailsLabel": "Chi tiết: {action} {target}",
      "adm.audit.reason": "Lý do",
      "adm.audit.noReason": "Không ghi lý do",
      "adm.audit.id": "Mã sự kiện",
      "adm.audit.diff": "Trước và sau",
      "adm.audit.field": "Trường",
      "adm.audit.before": "Trước",
      "adm.audit.after": "Sau",
      "adm.audit.changed": "đã đổi",
      "adm.audit.noChange": "Hành động này không thay đổi dữ liệu, ví dụ một lần truy cập bị từ chối.",
      "adm.audit.noValue": "không có giá trị",

      "adm.act.source.approve": "Duyệt nguồn",
      "adm.act.source.reject": "Từ chối nguồn",
      "adm.act.source.retry": "Thử lấy lại nguồn",
      "adm.act.source.pause": "Tạm dừng nguồn",
      "adm.act.source.create": "Thêm nguồn",
      "adm.act.source.update": "Sửa nguồn",
      "adm.act.source.delete": "Xoá nguồn",
      "adm.act.source.disable": "Tắt nguồn",
      "adm.act.source.enable": "Bật lại nguồn",
      "adm.act.item.hide": "Ẩn mục",
      "adm.act.item.restore": "Khôi phục mục",
      "adm.act.item.approve": "Duyệt mục",
      "adm.act.item.pin": "Ghim vào bản tin",
      "adm.act.repo.flag": "Gắn cờ repo",
      "adm.act.repo.clear": "Giữ repo trong xếp hạng",
      "adm.act.repo.exclude": "Loại repo khỏi xếp hạng",
      "adm.act.digest.publish": "Xuất bản bản tin",
      "adm.act.digest.edit": "Sửa bản tin",
      "adm.act.digest.schedule": "Lên lịch bản tin",
      "adm.act.digest.unschedule": "Huỷ lịch bản tin",
      "adm.act.user.suspend": "Tạm khoá tài khoản",
      "adm.act.user.unsuspend": "Mở khoá tài khoản",
      "adm.act.role.grant": "Cấp quyền quản trị",
      "adm.act.role.revoke": "Thu hồi quyền quản trị",
      "adm.act.admin.access": "Truy cập khu quản trị",
      "adm.act.key.revoke": "Thu hồi khoá API",
      "adm.act.key.block": "Chặn khoá API",
      "adm.act.key.unblock": "Bỏ chặn khoá API",
      "adm.act.key.limit": "Đổi hạn mức khoá API",
      "adm.act.settings.update": "Đổi cài đặt",
      "adm.act.deadletter.retry": "Gửi lại thư chết",
      "adm.act.deadletter.discard": "Loại bỏ thư chết",

      "adm.ov.attn.info": "Thông tin ({n})",
      "adm.ov.attn.infoHint": "Việc chờ quyết định, không khẩn cấp",
      "adm.src.selectAllN": "Chọn cả {n} nguồn đang hiển thị",
      "adm.src.cards.one": "{n} nguồn RSS",
      "adm.src.cards.other": "{n} nguồn RSS",
      "adm.src.act.approveLabel": "Duyệt {name}",
      "adm.src.act.enableLabel": "Bật lại {name}",
      "adm.sort.label": "Sắp xếp",
      "adm.users.sort.name.ascending": "Tên A–Z",
      "adm.users.sort.name.descending": "Tên Z–A",
      "adm.users.sort.joined.descending": "Tham gia gần đây nhất",
      "adm.users.sort.joined.ascending": "Tham gia lâu nhất",
      "adm.users.sort.lastSeen.descending": "Hoạt động gần đây nhất",
      "adm.users.sort.lastSeen.ascending": "Lâu không hoạt động nhất",
      "adm.api.sort.used.descending": "Dùng nhiều nhất so với hạn mức",
      "adm.api.sort.used.ascending": "Dùng ít nhất so với hạn mức",
      "adm.api.sort.hits.descending": "Nhiều lỗi 429 nhất",
      "adm.api.sort.hits.ascending": "Ít lỗi 429 nhất",
      "adm.api.sort.name.ascending": "Tên A–Z",
      "adm.api.sort.name.descending": "Tên Z–A"
    },
    en: {
      "adm.cmd.admin": "Admin: see what needs you",
      "adm.cmd.admin-sources": "Admin: review and edit RSS sources",
      "adm.cmd.admin-moderation": "Admin: work the moderation queue",
      "adm.cmd.admin-digests": "Admin: edit the daily digest",
      "adm.cmd.admin-users": "Admin: manage users and roles",
      "adm.cmd.admin-ingestion": "Admin: check ingestion health",
      "adm.cmd.admin-api": "Admin: API usage and limits",
      "adm.cmd.admin-audit": "Admin: search the audit log",

      "adm.metric.outboxLagSeconds": "Outbox lag",
      "adm.metric.queueDepth": "Queue depth",
      "adm.metric.consumerRate": "Consumer rate",
      "adm.metric.errorRatePercent": "Error rate",
      "adm.metric.rateValue": "{n} msg/s",
      "adm.level.ok": "Healthy",
      "adm.level.recovered": "Recovered",
      "adm.level.warn": "Watch",
      "adm.level.fail": "Alert",
      "adm.sev.fail": "Critical",
      "adm.sev.warn": "Warning",
      "adm.sev.info": "Info",
      "adm.reason.label": "Reason",
      "adm.reason.help": "The reason is stored in the audit log with this action.",
      "adm.reason.placeholder": "For example: requested by the operations team on 23 Nov",
      "adm.reason.required": "Add a reason of at least 4 characters.",
      "adm.state.errorTitle": "Admin data did not load",
      "adm.state.errorText": "The admin service did not respond (simulated). No changes were lost. Try loading again.",
      "adm.state.retry": "Load again",
      "adm.audit.system": "System",
      "adm.audit.undoReason": "Undone right after the action",
      "adm.bulk.label": "Bulk actions",
      "adm.bulk.selected": "{n} selected",
      "adm.bulk.clear": "Clear selection",
      "adm.filter.allLangs": "All languages",
      "adm.filter.noneTitle": "Nothing matches these filters",
      "adm.filter.clear": "Clear filters",
      "adm.col.actions": "Actions",
      "adm.col.status": "Status",
      "adm.toast.undone": "Undone",
      "adm.platform.github": "GitHub",
      "adm.result.success": "Succeeded",
      "adm.result.denied": "Denied",
      "adm.result.failure": "Failed",
      "adm.digest.status.draft": "Draft",
      "adm.digest.status.scheduled": "Scheduled",
      "adm.digest.status.published": "Published",

      "adm.ov.refresh": "Refresh",
      "adm.ov.lead.fail.one": "One critical issue needs you now.",
      "adm.ov.lead.fail.other": "{n} critical issues need you now.",
      "adm.ov.lead.warn.one": "Nothing critical. One warning to look at.",
      "adm.ov.lead.warn.other": "Nothing critical. {n} warnings to look at.",
      "adm.ov.lead.info.one": "All systems healthy. One item is waiting for your decision.",
      "adm.ov.lead.info.other": "All systems healthy. {n} items are waiting for your decision.",
      "adm.ov.lead.clear": "All systems healthy, and nothing is waiting for you.",
      "adm.ov.attn.title": "Needs you",
      "adm.ov.attn.sub": "Ordered by severity, most serious first",
      "adm.ov.attn.emptyTitle": "Nothing is waiting for you",
      "adm.ov.attn.emptyText": "Sources, the moderation queue and the ingestion pipeline are all healthy. This screen updates itself when something changes.",
      "adm.attn.failing.title.one": "1 RSS source is failing",
      "adm.attn.failing.title.other": "{n} RSS sources are failing",
      "adm.attn.failing.item": "{name}: {error} ({n} in a row)",
      "adm.attn.lastOk": "Last successful fetch {time}",
      "adm.attn.lastTry": "Last attempt {time}",
      "adm.attn.failing.action": "Review failing sources",
      "adm.attn.metric.title": "{metric} is at {value}",
      "adm.attn.metric.detail": "Past the {threshold} threshold. Open the pipeline to find the slow stage.",
      "adm.attn.liveNow": "Live reading",
      "adm.attn.metric.action": "Open ingestion health",
      "adm.attn.mod.title.one": "1 item is waiting for moderation",
      "adm.attn.mod.title.other": "{n} items are waiting for moderation",
      "adm.attn.mod.detail": "Flagged: {flagged} · new source proposals: {proposals}",
      "adm.attn.mod.oldest": "Oldest {time} · target: reviewed within {hours} hours",
      "adm.attn.mod.oldestLate": "Oldest {time}, past the {hours}-hour review target",
      "adm.attn.mod.action": "Open the queue",
      "adm.attn.dead.title.one": "1 dead letter in RabbitMQ",
      "adm.attn.dead.title.other": "{n} dead letters in RabbitMQ",
      "adm.attn.dead.detail": "Events that failed after several attempts. Read the error, then retry or discard.",
      "adm.attn.dead.oldest": "Oldest {time}",
      "adm.attn.dead.action": "Review dead letters",
      "adm.attn.spike.action": "See the last 24 hours",
      "adm.attn.jobs.title.one": "{n} ingestion job degraded",
      "adm.attn.jobs.title.other": "{n} ingestion jobs degraded",
      "adm.attn.jobs.meta": "{ok} of {n} jobs healthy",
      "adm.attn.recovered.meta.one": "{n} metric crossed its threshold and is healthy again",
      "adm.attn.recovered.meta.other": "{n} metrics crossed their thresholds and are healthy again",
      "adm.attn.pending.title.one": "1 new source awaits approval",
      "adm.attn.pending.title.other": "{n} new sources await approval",
      "adm.attn.pending.action": "Review sources",
      "adm.attn.digest.title": "The {date} digest is not scheduled yet",
      "adm.attn.digest.detail.one": "The draft has 1 story.",
      "adm.attn.digest.detail.other": "The draft has {n} stories.",
      "adm.attn.digest.action": "Edit the digest",
      "adm.attn.keys.title.one": "1 API key is close to its daily limit",
      "adm.attn.keys.title.other": "{n} API keys are close to their daily limit",
      "adm.attn.keys.item": "{name} at {pct}",
      "adm.attn.keys.action": "Review quotas",
      "adm.ov.glance.title": "Ingestion health",
      "adm.ov.glance.sub": "Live checks, with the worst point of the last 24 hours",
      "adm.ov.glance.open": "Details",
      "adm.ov.glance.caption": "Ingestion pipeline readings, live",
      "adm.ov.glance.metric": "Reading",
      "adm.ov.glance.now": "Now",
      "adm.ov.glance.trend": "24 hours",
      "adm.ov.glance.trendLabel": "{metric} over the last 24 hours",
      "adm.ov.glance.peak": "Peak {value} at {time}",
      "adm.ov.glance.low": "Low {value} at {time}",
      "adm.ov.health.checks": "Health checks",
      "adm.ov.health.verdict.fail": "In alert: {issues}.",
      "adm.ov.health.verdict.warn": "Needs watching: {issues}.",
      "adm.ov.health.verdict.recovered": "Everything is healthy. The incident around {time} has recovered.",
      "adm.ov.health.verdict.ok": "Everything is healthy.",
      "adm.ov.health.sources.one": "{n} RSS source failing",
      "adm.ov.health.sources.other": "{n} RSS sources failing",
      "adm.ov.health.jobs.one": "{n} job degraded",
      "adm.ov.health.jobs.other": "{n} jobs degraded",
      "adm.ov.health.dead.one": "{n} dead letter",
      "adm.ov.health.dead.other": "{n} dead letters",
      "adm.ov.health.sourcesName": "RSS sources",
      "adm.ov.health.sourcesCount": "{n} of {total} failing",
      "adm.ov.health.sourcesOk": "All {total} sources are fetching",
      "adm.ov.health.jobsName": "Ingestion jobs",
      "adm.ov.health.deadName": "Dead letters",
      "adm.ov.health.deadBad.one": "{n} dead letter, oldest {time}",
      "adm.ov.health.deadBad.other": "{n} dead letters, oldest {time}",
      "adm.ov.health.deadOk": "No dead letters",
      "adm.ov.glance.jobsOk": "All {n} ingestion jobs are healthy.",
      "adm.ov.glance.jobsDegraded": "Jobs healthy: {ok}, degraded: {bad} ({names}).",
      "adm.ov.glance.snapshots": "Star snapshots today",
      "adm.ov.glance.snapshotsValue": "{done} of {total} repositories",
      "adm.ov.recent.title": "Recent activity",
      "adm.ov.recent.all": "Open the audit log",
      "adm.ov.short.title": "Shortcuts",
      "adm.ov.short.mod": "Moderate",
      "adm.ov.short.modMeta": "Waiting: {n}",
      "adm.ov.short.add": "Add an RSS source",
      "adm.ov.short.addMeta": "With a test fetch and a licence note",
      "adm.ov.short.digest": "Edit the {date} digest",
      "adm.ov.short.users": "Users and roles",
      "adm.ov.short.usersMeta": "Admins: {admins} · suspended: {suspended}",
      "adm.ov.short.api": "API quotas",
      "adm.ov.short.apiMeta": "Keys above 90% of their daily limit: {n}",
      "adm.ov.short.palette": "Every admin page opens from the command palette",

      "adm.src.lead": "English and Vietnamese RSS sources approved by admins. Every source needs a licence note before it is fetched.",
      "adm.src.add": "Add source",
      "adm.src.status.approved": "Approved",
      "adm.src.status.pending": "Pending",
      "adm.src.status.failing": "Failing",
      "adm.src.status.disabled": "Disabled",
      "adm.src.tab.all": "All",
      "adm.src.tab.approved": "Approved",
      "adm.src.tab.pending": "Pending",
      "adm.src.tab.failing": "Failing",
      "adm.src.tab.disabled": "Disabled",
      "adm.src.restricted.title": "Reddit, Product Hunt and Lobsters stay off",
      "adm.src.restricted.text": "These three platforms are switched on only with written permission from their owners, so their addresses cannot be added here.",
      "adm.src.filter.lang": "Language",
      "adm.src.filter.search": "Search sources by name or URL",
      "adm.src.filter.searchPh": "Search name or URL",
      "adm.src.filter.status": "Filter by status",
      "adm.src.bulk.approve": "Approve ({n})",
      "adm.src.bulk.disable": "Disable ({n})",
      "adm.src.bulk.delete": "Delete ({n})",
      "adm.src.emptyTitle": "No RSS sources yet",
      "adm.src.emptyText": "Add the first source: paste a feed URL, run a test fetch to see its titles, then record its terms.",
      "adm.src.noneText": "Try removing the status, language or search filter.",
      "adm.src.selectAll": "Select all visible sources",
      "adm.src.col.source": "Source",
      "adm.src.col.lang": "Language",
      "adm.src.col.status": "Status",
      "adm.src.col.lastAttempt": "Last attempt",
      "adm.src.col.lastSuccess": "Last successful fetch",
      "adm.src.col.perDay": "Items a day",
      "adm.src.caption": "RSS sources, {n} rows",
      "adm.src.act.approve": "Approve",
      "adm.src.act.retry": "Retry",
      "adm.src.act.enable": "Enable",
      "adm.src.act.test": "Test fetch",
      "adm.src.act.testLabel": "Test fetch {name}",
      "adm.src.act.retryLabel": "Retry {name}",
      "adm.src.act.disableLabel": "Disable {name}",
      "adm.src.act.edit": "Edit",
      "adm.src.act.disable": "Disable",
      "adm.src.act.delete": "Delete source",
      "adm.src.menu": "More actions for {name}",
      "adm.src.select": "Select {name}",
      "adm.src.proposedBy": "Proposed by {name}",
      "adm.src.noLicence": "No licence note",
      "adm.src.errorLine": "{error} · failed {n} times in a row",
      "adm.src.never": "No successful fetch yet",
      "adm.src.neverTried": "Not tried yet",
      "adm.src.url.label": "Feed URL of {name}",
      "adm.src.url.copy": "Copy the feed URL of {name}",
      "adm.src.fail.first": "First failure",
      "adm.src.fail.next": "Next retry",
      "adm.src.fail.response": "Start of the last response",
      "adm.src.fail.for": "Why {name} is failing:",
      "adm.src.fail.unknown": "Unknown",
      "adm.src.toast.approved.one": "Approved 1 source",
      "adm.src.toast.approved.other": "Approved {n} sources",
      "adm.src.toast.approvedOne": "Approved {name}",
      "adm.src.toast.created": "Added {name}",
      "adm.src.toast.saved": "Saved changes to {name}",
      "adm.src.toast.missingLicence.one": "1 source was not approved because it has no licence note: {names}",
      "adm.src.toast.missingLicence.other": "{n} sources were not approved because they have no licence note: {names}",
      "adm.src.toast.disabled.one": "Disabled 1 source",
      "adm.src.toast.disabled.other": "Disabled {n} sources",
      "adm.src.toast.deleted.one": "Deleted 1 source",
      "adm.src.toast.deleted.other": "Deleted {n} sources",
      "adm.src.toast.retryOk": "{name} fetched again and is back to approved.",
      "adm.src.toast.retryFail": "{name} still fails: {error}. Check the feed URL or disable the source for now.",
      "adm.src.del.titleOne": "Delete {name}?",
      "adm.src.del.titleMany.one": "Delete 1 source?",
      "adm.src.del.titleMany.other": "Delete {n} sources?",
      "adm.src.del.text": "Fetching stops and the source leaves this list. Items already collected stay and still link to their originals. This cannot be undone.",
      "adm.src.del.confirmOne": "Delete source",
      "adm.src.del.confirmMany.one": "Delete 1 source",
      "adm.src.del.confirmMany.other": "Delete {n} sources",
      "adm.src.dlg.addTitle": "Add an RSS source",
      "adm.src.dlg.editTitle": "Edit {name}",
      "adm.src.dlg.approveTitle": "Approve {name}",
      "adm.src.dlg.approveNoteTitle": "A licence note is required before approval",
      "adm.src.dlg.approveNote": "Record the terms that let us show this source's titles, opening excerpt and preview image.",
      "adm.src.dlg.name": "Source name",
      "adm.src.dlg.url": "Feed URL",
      "adm.src.dlg.urlHelp": "RSS or Atom, starting with https://",
      "adm.src.dlg.lang": "Article language",
      "adm.src.dlg.langAuto": "Detect with the test fetch",
      "adm.src.dlg.topic": "Main topic",
      "adm.src.dlg.licence": "Licence and terms note",
      "adm.src.dlg.licencePh": "For example: CC BY 4.0, excerpts allowed with a link. Checked 11/2026.",
      "adm.src.dlg.licenceHelp": "Required for approval. Name the terms, where you read them and when.",
      "adm.src.dlg.test": "Test fetch",
      "adm.src.dlg.testHelp": "Reads the feed once to show titles and language. Saves nothing.",
      "adm.src.dlg.approve": "Approve source",
      "adm.src.dlg.save": "Save changes",
      "adm.src.dlg.savePending": "Save as pending",
      "adm.src.dlg.saveApprove": "Save and approve",
      "adm.src.err.name": "Enter a source name of at least 2 characters.",
      "adm.src.err.urlRequired": "Enter the feed URL.",
      "adm.src.err.urlInvalid": "This is not a valid URL. For example: https://example.com/rss.xml",
      "adm.src.err.urlScheme": "Only http:// and https:// addresses are accepted.",
      "adm.src.err.restricted": "{platform} stays off until written permission exists. This source cannot be added.",
      "adm.src.err.duplicate": "This URL is already in the source list.",
      "adm.src.err.licence": "Add a licence or terms note of at least 8 characters before approving.",
      "adm.src.err.testFirst": "Run a successful test fetch before approving",
      "adm.src.err.testFirstText": "A new source is approved only after its feed reads cleanly. You can still save it as pending.",
      "adm.src.test.busy": "Fetching {host}…",
      "adm.src.test.ok": "Readable",
      "adm.src.test.summary": "{format} · {lang} · about {n} items a day",
      "adm.src.test.langSet": "Language set from the detection result.",
      "adm.src.test.nothingSaved": "The test fetch saved nothing.",
      "adm.src.test.failBadge": "Unreadable",
      "adm.src.test.retryHint": "The feed reads now: press Retry to return the source to approved.",
      "adm.src.test.okLine": "Test fetch of {name}: readable.",
      "adm.src.test.failLine": "Test fetch of {name}: unreadable. {error}",
      "adm.src.test.failTitle": "The feed could not be read",
      "adm.src.test.err404": "The server returned HTTP 404. Check the feed path.",
      "adm.src.test.errHtml": "The address returns an HTML page, not RSS or Atom. Look for the feed link on that page.",

      "adm.mod.undo": "Undo",
      "adm.mod.lead.one": "1 item waiting, the oldest flagged {time}.",
      "adm.mod.lead.other": "{n} items waiting, the oldest flagged {time}.",
      "adm.mod.leadEmpty": "The queue is empty.",
      "adm.mod.keys.move": "move",
      "adm.mod.keys.approve": "approve",
      "adm.mod.keys.hide": "hide",
      "adm.mod.keys.pin": "pin to digest",
      "adm.mod.keys.select": "select",
      "adm.mod.keys.undo": "undo",
      "adm.mod.keys.scope": "In the queue:",
      "adm.mod.keys.off": "Single-key shortcuts are off. The up and down arrow keys still move through the queue.",
      "adm.mod.keys.turnOn": "Turn on single-key shortcuts",
      "adm.mod.tabs": "Queue view",
      "adm.mod.tab.open": "Waiting",
      "adm.mod.tab.done": "Decided",
      "adm.mod.kindFilter": "Item type",
      "adm.mod.kindAll.all": "All",
      "adm.mod.kindAll.news": "News",
      "adm.mod.kindAll.source": "Sources",
      "adm.mod.kindAll.repo": "Repos",
      "adm.mod.kind.news": "News item",
      "adm.mod.kind.source": "Source proposal",
      "adm.mod.kind.repo": "Repository",
      "adm.mod.hideReason": "Reason for hiding",
      "adm.mod.bulk.approve": "Approve ({n})",
      "adm.mod.bulk.hide": "Hide ({n})",
      "adm.mod.bulk.pin": "Pin ({n})",
      "adm.mod.emptyTitle": "The queue is empty",
      "adm.mod.emptyText": "Every flagged item has a decision. New items appear here when the system or a member flags them.",
      "adm.mod.showDone": "See decided items",
      "adm.mod.doneEmptyTitle": "No decisions yet",
      "adm.mod.doneEmptyText": "Items you approve, hide or pin land here, and can go back to the queue.",
      "adm.mod.kindNone": "No items of this type in the current view.",
      "adm.mod.listLabel": "Moderation items",
      "adm.mod.select": "Select: {title}",
      "adm.mod.state.approved": "Approved",
      "adm.mod.state.hidden": "Hidden",
      "adm.mod.state.pinned": "Pinned",
      "adm.mod.bySystem": "Flagged automatically",
      "adm.mod.act.approve": "Approve",
      "adm.mod.act.approveSource": "Approve source…",
      "adm.mod.act.keepRepo": "Keep in rankings",
      "adm.mod.act.excludeRepo": "Exclude from rankings",
      "adm.mod.act.hide": "Hide",
      "adm.mod.act.hideAs.duplicate": "Hide as duplicate",
      "adm.mod.act.hideAs.spam": "Hide as spam",
      "adm.mod.act.hideAs.off-topic": "Hide as off-topic",
      "adm.mod.act.hideAs.paywalled": "Hide as paywalled",
      "adm.mod.act.hideAs.broken-link": "Hide: broken link",
      "adm.mod.act.hideAs.licence": "Hide: licence issue",
      "adm.mod.act.hideAs.star-anomaly": "Hide: star anomaly",
      "adm.mod.act.hideAs.other": "Hide for another reason",
      "adm.mod.preHideNote": "The flag already names a reason ({reason}), so hiding comes first. Approve if the flag is wrong.",
      "adm.mod.dup.title": "Duplicates this item in the feed",
      "adm.mod.dup.open": "Open the original in the feed",
      "adm.mod.act.pin": "Pin to digest",
      "adm.mod.pinOnlyNews": "Only news items can be pinned to the digest.",
      "adm.mod.hiddenFor": "Reason: {reason}",
      "adm.mod.reopen": "Return to the queue",
      "adm.mod.origin": "Origin",
      "adm.mod.originalLang": "Original language",
      "adm.mod.flaggedBy": "Flagged by",
      "adm.mod.flaggedAt": "Flagged at",
      "adm.mod.itemId": "Item ID",
      "adm.mod.openSources": "Open in Sources",
      "adm.mod.openOriginal": "Open the item's link",
      "adm.mod.originalToast": "The prototype does not open external links. The product opens the item's link in a new tab.",
      "adm.mod.previewEmpty": "No item selected",
      "adm.mod.previewEmptyText": "Choose an item in the queue, or move with J and K.",
      "adm.mod.previewEmptyTextArrows": "Choose an item in the queue, or move with the up and down arrow keys.",
      "adm.mod.sourceMissing": "The matching source is no longer in the source list.",
      "adm.mod.toast.approve.one": "Approved 1 item",
      "adm.mod.toast.approve.other": "Approved {n} items",
      "adm.mod.toast.hide.one": "Hid 1 item",
      "adm.mod.toast.hide.other": "Hid {n} items",
      "adm.mod.toast.pin.one": "Pinned 1 story to the digest",
      "adm.mod.toast.pin.other": "Pinned {n} stories to the digest",
      "adm.mod.toast.proposalsSkipped.one": "1 source proposal needs its own approval with a licence note.",
      "adm.mod.toast.proposalsSkipped.other": "{n} source proposals need their own approval with a licence note.",
      "adm.mod.toast.reopened": "Returned the item to the queue",
      "adm.mod.nothingToUndo": "Nothing to undo",
      "adm.mod.announce": "{action}. Next: {next}",
      "adm.mod.announceEmpty": "the queue is empty",
      "adm.reason.duplicate": "Duplicate",
      "adm.reason.paywalled": "Paywalled",
      "adm.reason.off-topic": "Off-topic",
      "adm.reason.new-source": "New source",
      "adm.reason.broken-link": "Broken link",
      "adm.reason.spam": "Spam",
      "adm.reason.star-anomaly": "Star anomaly",
      "adm.reason.licence": "Licence issue",
      "adm.reason.other": "Other reason",

      "adm.dg.lead": "Digest for {date}",
      "adm.dg.todayPublished": "Today's digest ({date}) went out at {time}.",
      "adm.dg.todayOpen": "Read it",
      "adm.dg.stories.title": "Story order",
      "adm.dg.stories.sub": "The first story becomes the headline",
      "adm.dg.stories.emptyTitle": "No stories in this issue",
      "adm.dg.stories.emptyText": "Add stories from the feed, or pin them from the moderation queue.",
      "adm.dg.handle": "Reorder {title}, position {pos} of {n}",
      "adm.dg.up": "Move up: {title}",
      "adm.dg.down": "Move down: {title}",
      "adm.dg.remove": "Remove from digest: {title}",
      "adm.dg.pinned": "Pinned from moderation",
      "adm.dg.reorderHelp": "Drag a handle to reorder, or focus a handle and use the Up, Down, Home and End keys.",
      "adm.dg.lockedHelp": "This issue is published, so its order is locked.",
      "adm.dg.reposAuto": "Five standout repositories are added automatically from the weekly rankings.",
      "adm.dg.add": "Add story",
      "adm.dg.addHeading": "Stories from the feed",
      "adm.dg.addNone": "Every feed story is already in this issue.",
      "adm.dg.added": "Added: {title}",
      "adm.dg.removed": "Removed: {title}",
      "adm.dg.moved": "{title}: position {pos} of {n}",
      "adm.dg.note.title": "Editor's note",
      "adm.dg.note.sub": "Written for each language, never machine-translated",
      "adm.dg.note.vi": "Vietnamese note",
      "adm.dg.note.en": "English note",
      "adm.dg.noteCount": "{n} of {max} characters",
      "adm.dg.preview.title": "Preview",
      "adm.dg.preview.lang": "Preview language",
      "adm.dg.preview.label": "Digest preview in {lang}",
      "adm.dg.pv.issue.vi": "Bản tin {date}",
      "adm.dg.pv.issue.en": "Daily digest, {date}",
      "adm.dg.pv.noStories.vi": "Chưa có tin",
      "adm.dg.pv.noStories.en": "No stories yet",
      "adm.dg.pv.noNote.vi": "Chưa có lời biên tập tiếng Việt. Người đọc tiếng Việt sẽ thấy bản tin không có lời mở đầu.",
      "adm.dg.pv.noNote.en": "No English note yet. English readers will see the digest without an introduction.",
      "adm.dg.pv.count.vi": "{n} tin · 5 repo nổi bật",
      "adm.dg.pv.count.en": "Stories: {n} · five standout repositories",
      "adm.dg.publish.panel": "Schedule and publish",
      "adm.dg.date": "Publish date",
      "adm.dg.time": "Publish time",
      "adm.dg.tz": "Vietnam time (Asia/Saigon, UTC+7)",
      "adm.dg.unscheduleToEdit": "Unschedule to change the date or time.",
      "adm.dg.err.time": "Pick a time at least 10 minutes from now.",
      "adm.dg.checks": "Publishing checks",
      "adm.dg.check.stories": "At least 5 stories (now {n})",
      "adm.dg.check.noteVi": "Vietnamese note written",
      "adm.dg.check.noteEn": "English note written",
      "adm.dg.check.time": "Publish time is in the future",
      "adm.dg.check.okWord": "Done",
      "adm.dg.check.badWord": "Not yet",
      "adm.dg.blocked.one": "1 check is still open.",
      "adm.dg.blocked.other": "{n} checks are still open.",
      "adm.dg.ready": "Ready. The issue will go out at {when}.",
      "adm.dg.scheduledFor": "Scheduled for {when} (Vietnam time).",
      "adm.dg.unschedule": "Unschedule",
      "adm.dg.publishNow": "Publish now",
      "adm.dg.schedule": "Schedule",
      "adm.dg.scheduleConfirm.title": "Schedule the {date} digest?",
      "adm.dg.scheduleConfirm.text.one": "The issue with 1 story goes out automatically at {when} (Vietnam time). You can still edit it or unschedule before then.",
      "adm.dg.scheduleConfirm.text.other": "The issue with {n} stories goes out automatically at {when} (Vietnam time). You can still edit it or unschedule before then.",
      "adm.dg.publishConfirm.title": "Publish the {date} digest now?",
      "adm.dg.publishConfirm.text.one": "1 story appears right away on the Digest page and in the offline copy. Once published, this prototype locks the issue.",
      "adm.dg.publishConfirm.text.other": "{n} stories appear right away on the Digest page and in the offline copy. Once published, this prototype locks the issue.",
      "adm.dg.published": "Published at {time}",
      "adm.dg.publishedText": "The issue is live on the Digest page and in the offline copy.",
      "adm.dg.openDigest": "Open the digest",
      "adm.dg.toast.scheduled": "Scheduled for {when}",
      "adm.dg.toast.unscheduled": "Unscheduled. The issue is a draft again.",
      "adm.dg.toast.published": "The digest is published",
      "adm.dg.past.title": "Published digests",
      "adm.dg.past.sub": "Most recent issues",
      "adm.dg.past.date": "Date",
      "adm.dg.past.headline": "Headline",
      "adm.dg.past.stories": "Stories",
      "adm.dg.past.repos": "Repos",
      "adm.dg.past.releases": "Releases",
      "adm.dg.past.open": "Open",
      "adm.dg.past.openLabel": "Open the {date} digest",
      "adm.dg.past.emptyTitle": "No digests yet",
      "adm.dg.past.emptyText": "The first issue appears here once it is published.",

      "adm.users.lead": "Members and admins. Every role or status change needs a reason and goes into the audit log.",
      "adm.users.search": "Search users",
      "adm.users.searchPh": "Name, email or handle",
      "adm.users.filter.role": "Role",
      "adm.users.filter.allRoles": "All roles",
      "adm.users.filter.status": "Status",
      "adm.users.filter.allStatuses": "All statuses",
      "adm.users.status.active": "Active",
      "adm.users.status.suspended": "Suspended",
      "adm.users.count": "{from}–{to} of {n} users",
      "adm.users.none": "No user matches. Try another name or remove a filter.",
      "adm.users.caption": "Users",
      "adm.users.col.user": "User",
      "adm.users.col.role": "Role",
      "adm.users.col.provider": "Signs in with",
      "adm.users.col.joined": "Joined",
      "adm.users.col.lastSeen": "Last active",
      "adm.users.you": "You",
      "adm.users.handle": "Handle",
      "adm.users.keys": "API keys",
      "adm.users.keysValue": "Active {active} of {n}",
      "adm.users.keysNone": "No keys",
      "adm.users.id": "User ID",
      "adm.users.roleTitle": "Role",
      "adm.users.roleHelpMember": "Members read, save repositories, build collections and issue API keys. Admins also get the whole admin area.",
      "adm.users.roleHelpAdmin": "Admins approve sources, moderate, edit digests and manage users.",
      "adm.users.makeAdmin": "Make admin",
      "adm.users.makeMember": "Change to member",
      "adm.users.statusTitle": "Account status",
      "adm.users.suspendHelp": "A suspended account cannot sign in and its API keys stop working. Its data stays.",
      "adm.users.reactivateHelp": "Reactivate to let this user sign in again.",
      "adm.users.suspend": "Suspend account",
      "adm.users.reactivate": "Reactivate account",
      "adm.users.history": "Related activity",
      "adm.users.historyNone": "No audit events yet.",
      "adm.users.historyAll": "See everything in the audit log",
      "adm.users.guard.self": "You cannot remove your own admin role. Ask another admin to do it.",
      "adm.users.guard.lastAdmin": "This is the last active admin. Make someone else an admin first, or nobody could run the product.",
      "adm.users.guard.suspended": "This account is suspended. Reactivate it before making it an admin.",
      "adm.users.guard.selfSuspend": "You cannot suspend your own account.",
      "adm.users.guard.changed": "Not changed: the conditions changed while you were confirming.",
      "adm.users.promote.title": "Make {name} an admin?",
      "adm.users.promote.text": "{name} gets the whole admin area: sources, moderation, digests, users and the audit log.",
      "adm.users.promote.confirm": "Make admin",
      "adm.users.demote.title": "Change {name} to member?",
      "adm.users.demote.text": "{name} loses the admin area immediately. Their earlier actions stay in the audit log.",
      "adm.users.demote.confirm": "Change to member",
      "adm.users.suspendConfirm.title": "Suspend {name}?",
      "adm.users.suspendConfirm.text": "{name} is signed out everywhere and cannot sign in again until reactivated.",
      "adm.users.reactivateConfirm.title": "Reactivate {name}?",
      "adm.users.reactivateConfirm.text": "{name} can sign in again with their current role.",
      "adm.users.toast.promoted": "{name} is now an admin",
      "adm.users.toast.demoted": "{name} is now a member",
      "adm.users.toast.suspended": "Suspended {name}",
      "adm.users.toast.reactivated": "Reactivated {name}",

      "adm.ing.lead.ok": "The pipeline is healthy.",
      "adm.ing.lead.warn.one": "1 stage needs watching.",
      "adm.ing.lead.warn.other": "{n} stages need watching.",
      "adm.ing.lead.fail.one": "1 stage needs action, and it is in alert.",
      "adm.ing.lead.fail.other": "{n} stages need action, at least one in alert.",
      "adm.ing.pipeline.title": "Ingestion pipeline",
      "adm.ing.pipeline.sub": "From fetch to processed by consumers, measured live",
      "adm.ing.pipeline.label": "Ingestion pipeline stages, in order",
      "adm.ing.stage.worker": "Ingestion worker",
      "adm.ing.stage.workerRole": "Fetches GitHub stars, Hacker News, RSS, GitHub Releases and dev.to on schedule",
      "adm.ing.stage.outbox": "PostgreSQL · transactional outbox",
      "adm.ing.stage.outboxRole": "Writes data and its outbox events in one transaction",
      "adm.ing.stage.broker": "RabbitMQ",
      "adm.ing.stage.brokerRole": "Receives outbox events and delivers them to consumers",
      "adm.ing.stage.consumers": "Consumer · inbox",
      "adm.ing.stage.consumersRole": "Process each event once, using the inbox table",
      "adm.ing.stage.workerOk": "All {n} jobs healthy",
      "adm.ing.stage.workerBad": "{bad} of {n} jobs degraded",
      "adm.ing.stage.outboxMetric": "Lag {lag}",
      "adm.ing.stage.brokerMetric": "{depth} queued · dead letters: {dead}",
      "adm.ing.stage.consumersMetric": "{rate} · errors {err}",
      "adm.ing.charts.title": "Last 24 hours",
      "adm.ing.charts.sub": "Hourly, Vietnam time. Hover, or use the arrow keys on a chart, to read each hour.",
      "adm.ing.incident.title": "Incident around {time}, recovered",
      "adm.ing.chart.threshold": "Warns at {value}",
      "adm.ing.chart.thresholdLow": "Warns below {value}",
      "adm.ing.chart.now": "Now",
      "adm.ing.chart.title": "{metric} by hour over the last 24 hours",
      "adm.ing.jobs.title": "Fetch status by source",
      "adm.ing.jobs.sub": "Each Ingestion worker job",
      "adm.ing.jobs.col.job": "Job",
      "adm.ing.jobs.col.lastRun": "Last run",
      "adm.ing.jobs.col.duration": "Duration",
      "adm.ing.jobs.col.processed": "Processed",
      "adm.ing.jobs.ok": "Healthy",
      "adm.ing.jobs.degraded": "Degraded",
      "adm.ing.jobs.failingSources.one": "1 source failing",
      "adm.ing.jobs.failingSources.other": "{n} sources failing",
      "adm.ing.jobs.run": "Run now",
      "adm.ing.jobs.runLabel": "Run {name} now",
      "adm.ing.jobs.ran": "Ran {name}",
      "adm.ing.jobs.ranDegraded.one": "Ran it. 1 RSS source still fails, so the job stays degraded.",
      "adm.ing.jobs.ranDegraded.other": "Ran it. {n} RSS sources still fail, so the job stays degraded.",
      "adm.ing.jobs.openSources": "Review sources",
      "adm.ing.dead.title": "Dead letters",
      "adm.ing.dead.sub": "RabbitMQ events that failed after several attempts",
      "adm.ing.dead.retryAll": "Retry all",
      "adm.ing.dead.col.message": "Event",
      "adm.ing.dead.col.source": "Source",
      "adm.ing.dead.col.error": "Raw error",
      "adm.ing.dead.col.attempts": "Attempts",
      "adm.ing.dead.col.first": "First failed",
      "adm.ing.dead.retry": "Retry",
      "adm.ing.dead.retryLabel": "Retry event {id}",
      "adm.ing.dead.discard": "Discard",
      "adm.ing.dead.discardLabel": "Discard event {id}",
      "adm.ing.dead.discardTitle": "Discard this dead letter?",
      "adm.ing.dead.discardText": "The {type} event from {source} is deleted for good and never processed. This cannot be undone.",
      "adm.ing.dead.discarded": "Dead letter discarded",
      "adm.ing.dead.toastOk": "Retried. A consumer processed it.",
      "adm.ing.dead.toastFail": "Still failing: {error}. Fix the source data before retrying.",
      "adm.ing.dead.toastMany": "Retried: {ok} delivered, {bad} still failing.",
      "adm.ing.dead.emptyTitle": "No dead letters",
      "adm.ing.dead.emptyText": "Consumers processed every event.",

      "adm.api.lead.one": "{calls} requests in the last 24 hours from 1 active key.",
      "adm.api.lead.other": "{calls} requests in the last 24 hours from {n} active keys.",
      "adm.api.requests.title": "Requests per day",
      "adm.api.requests.sub": "Last 30 days, all keys",
      "adm.api.requests.series": "Requests",
      "adm.api.hits.title": "Rate-limited (429)",
      "adm.api.hits.sub": "Requests over the daily limit, last 30 days",
      "adm.api.endpoints.title": "Busiest endpoints",
      "adm.api.endpoints.sub": "Calls in the last 24 hours",
      "adm.api.emptyTitle": "No API keys yet",
      "adm.api.emptyText": "When members issue API keys, their usage and limits appear here.",
      "adm.api.keys.title": "API keys and limits",
      "adm.api.keys.sub": "Sorted by usage against the daily limit",
      "adm.api.maskedNote": "Admins only see masked keys. The full value is never returned.",
      "adm.api.col.key": "Key",
      "adm.api.col.owner": "Owner",
      "adm.api.col.usage": "Used in 24 hours / daily limit",
      "adm.api.col.hits": "429s in 30 days",
      "adm.api.status.active": "Active",
      "adm.api.status.blocked": "Blocked",
      "adm.api.status.revoked": "Revoked",
      "adm.api.revokedNote": "Revoked by its owner",
      "adm.api.usageValue": "{used} / {limit}",
      "adm.api.limitEdit": "Edit the daily limit for {name}",
      "adm.api.limitLabel": "New daily limit for {name}",
      "adm.api.limitSave": "Save limit",
      "adm.api.limitError": "Enter a whole number from {min} to {max}.",
      "adm.api.toast.limit": "{name} now has a daily limit of {value}",
      "adm.api.block": "Block key",
      "adm.api.blockLabel": "Block {name}",
      "adm.api.unblock": "Unblock",
      "adm.api.unblockLabel": "Unblock {name}",
      "adm.api.blockTitle": "Block {name}?",
      "adm.api.blockText": "Every request with this key gets a 403 immediately until you unblock it. Owner: {owner}.",
      "adm.api.unblockTitle": "Unblock {name}?",
      "adm.api.unblockText": "The key works again right away, within its current daily limit.",
      "adm.api.toast.blocked": "Blocked {name}",
      "adm.api.toast.unblocked": "Unblocked {name}",

      "adm.audit.lead": "Every action that changes data or permissions, including denied access.",
      "adm.audit.export": "Export",
      "adm.audit.export.csv": "CSV, {n} filtered events",
      "adm.audit.export.json": "JSON, {n} filtered events",
      "adm.audit.exportToast": "The prototype creates no file. The product exports the {n} filtered events as {format}.",
      "adm.audit.filtersLabel": "Filter the log",
      "adm.audit.filter.actor": "Actor",
      "adm.audit.filter.anyone": "Anyone",
      "adm.audit.filter.action": "Action",
      "adm.audit.filter.anyAction": "Any action",
      "adm.audit.filter.result": "Result",
      "adm.audit.filter.anyResult": "Any result",
      "adm.audit.filter.target": "Target",
      "adm.audit.filter.targetPh": "Source, user or key ID",
      "adm.audit.filter.from": "From",
      "adm.audit.filter.to": "To",
      "adm.audit.err.range": "The end date must come after the start date.",
      "adm.audit.count": "{from}–{to} of {n} matching events ({total} in total)",
      "adm.audit.none": "No event matches. Widen the date range or remove a condition.",
      "adm.audit.caption": "Audit log",
      "adm.audit.emptyTitle": "The audit log is empty",
      "adm.audit.emptyText": "Every action that changes data or permissions appears here.",
      "adm.audit.col.time": "Time",
      "adm.audit.col.actor": "Actor",
      "adm.audit.col.action": "Action",
      "adm.audit.col.target": "Target",
      "adm.audit.col.result": "Result",
      "adm.audit.col.ip": "IP",
      "adm.audit.new": "New",
      "adm.audit.details": "Details",
      "adm.audit.detailsLabel": "Details: {action} {target}",
      "adm.audit.reason": "Reason",
      "adm.audit.noReason": "No reason recorded",
      "adm.audit.id": "Event ID",
      "adm.audit.diff": "Before and after",
      "adm.audit.field": "Field",
      "adm.audit.before": "Before",
      "adm.audit.after": "After",
      "adm.audit.changed": "changed",
      "adm.audit.noChange": "This action changed no data, for example a denied access attempt.",
      "adm.audit.noValue": "no value",

      "adm.act.source.approve": "Source approved",
      "adm.act.source.reject": "Source rejected",
      "adm.act.source.retry": "Source fetch retried",
      "adm.act.source.pause": "Source paused",
      "adm.act.source.create": "Source added",
      "adm.act.source.update": "Source edited",
      "adm.act.source.delete": "Source deleted",
      "adm.act.source.disable": "Source disabled",
      "adm.act.source.enable": "Source enabled",
      "adm.act.item.hide": "Item hidden",
      "adm.act.item.restore": "Item restored",
      "adm.act.item.approve": "Item approved",
      "adm.act.item.pin": "Pinned to digest",
      "adm.act.repo.flag": "Repository flagged",
      "adm.act.repo.clear": "Repository kept in rankings",
      "adm.act.repo.exclude": "Repository excluded from rankings",
      "adm.act.digest.publish": "Digest published",
      "adm.act.digest.edit": "Digest edited",
      "adm.act.digest.schedule": "Digest scheduled",
      "adm.act.digest.unschedule": "Digest unscheduled",
      "adm.act.user.suspend": "Account suspended",
      "adm.act.user.unsuspend": "Account reactivated",
      "adm.act.role.grant": "Admin role granted",
      "adm.act.role.revoke": "Admin role revoked",
      "adm.act.admin.access": "Admin area access",
      "adm.act.key.revoke": "API key revoked",
      "adm.act.key.block": "API key blocked",
      "adm.act.key.unblock": "API key unblocked",
      "adm.act.key.limit": "API key limit changed",
      "adm.act.settings.update": "Setting changed",
      "adm.act.deadletter.retry": "Dead letter retried",
      "adm.act.deadletter.discard": "Dead letter discarded",

      "adm.ov.attn.info": "Info ({n})",
      "adm.ov.attn.infoHint": "Waiting for a decision, not urgent",
      "adm.src.selectAllN": "Select all {n} visible sources",
      "adm.src.cards.one": "{n} RSS source",
      "adm.src.cards.other": "{n} RSS sources",
      "adm.src.act.approveLabel": "Approve {name}",
      "adm.src.act.enableLabel": "Enable {name}",
      "adm.sort.label": "Sort",
      "adm.users.sort.name.ascending": "Name A–Z",
      "adm.users.sort.name.descending": "Name Z–A",
      "adm.users.sort.joined.descending": "Joined most recently",
      "adm.users.sort.joined.ascending": "Joined longest ago",
      "adm.users.sort.lastSeen.descending": "Active most recently",
      "adm.users.sort.lastSeen.ascending": "Inactive the longest",
      "adm.api.sort.used.descending": "Highest share of limit",
      "adm.api.sort.used.ascending": "Lowest share of limit",
      "adm.api.sort.hits.descending": "Most 429s",
      "adm.api.sort.hits.ascending": "Fewest 429s",
      "adm.api.sort.name.ascending": "Name A–Z",
      "adm.api.sort.name.descending": "Name Z–A"
    }
  });

  /* ================= Routes and palette commands ================= */
  // Registered after the strings: when this module loads late, register() re-renders the current
  // placeholder route at once, and that render must find every adm.* string. The current route
  // registers first, so the placeholder is replaced by one render instead of eight.
  const ROUTES = [
    ["admin", renderOverview, "shield", "admin overview attention tong quan viec can xu ly"],
    ["admin-sources", renderSources, "rss", "rss sources feeds nguon tin duyet"],
    ["admin-moderation", renderModeration, "flag", "moderation queue flagged kiem duyet hang doi"],
    ["admin-digests", renderDigests, "calendar", "digest editor schedule publish ban tin bien tap"],
    ["admin-users", renderUsers, "users", "users roles suspend nguoi dung vai tro"],
    ["admin-ingestion", renderIngestion, "activity", "ingestion outbox rabbitmq dead letter thu thap"],
    ["admin-api", renderApi, "zap", "api quota rate limit keys han muc"],
    ["admin-audit", renderAudit, "history", "audit log nhat ky kiem toan"]
  ];
  const currentId = A.route && A.route.id;
  ROUTES.slice().sort(function (a, b) { return (b[0] === currentId) - (a[0] === currentId); }).forEach(function (r) {
    A.register({ id: r[0], match: r[0], layout: "admin", access: "admin", titleKey: "route." + r[0], icon: r[2], render: r[1] });
    A.commands.add({ id: "adm-" + r[0], labelKey: "adm.cmd." + r[0], icon: r[2], keywords: r[3], access: "admin", group: "admin", run: function () { A.navigate(r[0]); } });
  });
})();
