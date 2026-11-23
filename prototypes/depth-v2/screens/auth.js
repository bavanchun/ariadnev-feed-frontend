/*
 * Auth area: routes #sign-in, #sign-up, #check-email, #forgot-password,
 * #reset-password and #onboarding (bare layout). Owned by the auth screen agent.
 * See the contract at the top of core.js; shared "way in" helpers come from
 * window.AVWayIn (screens/landing.js).
 *
 * Sign-in is simulated: providers run an honest, labelled handoff state and
 * then call AVApp.session.signIn(). Email addresses typed here stay in memory
 * and sessionStorage for the current tab only; they never go into the URL.
 *
 * Onboarding writes three store keys other areas read:
 *   "prefs"       { topics: [], languages: [], sources: [] }
 *   "consent"     { granted: boolean, version, at: ISO string, purposes: [ids] }
 *                 purposes are AVX.consentTerms purpose ids, empty when not granted
 *                 (account area)
 *   "home-preset" preset id from AVWayIn.homePresets            (core home)
 */
(function () {
  "use strict";

  const A = window.AVApp;
  if (!A) return;
  const AV = window.AV || {};
  const AVX = window.AVX || {};
  const W = window.AVWayIn || {};
  const h = A.h, t = A.t, ui = A.ui, fmt = A.fmt;

  /* ---------- Session-scoped draft state ---------- */
  const draft = { email: "" };
  let simulateFailure = false;
  const PENDING_KEY = "av-v2-wayin-pending";
  let memPending = null;
  function pendingGet() {
    try { const raw = window.sessionStorage.getItem(PENDING_KEY); return raw ? JSON.parse(raw) : memPending; } catch (e) { return memPending; }
  }
  function pendingSet(v) {
    memPending = v;
    try { if (v) window.sessionStorage.setItem(PENDING_KEY, JSON.stringify(v)); else window.sessionStorage.removeItem(PENDING_KEY); } catch (e) { /* storage blocked: memory copy remains */ }
  }

  // Replace the current history entry with the destination, then sign in, so the
  // router renders the destination (onboarding, a return route) without a detour.
  function enterAs(role, provider, raw) {
    if (raw) { try { history.replaceState(history.state, "", "#" + raw); } catch (e) { /* the router falls back to home */ } }
    A.session.signIn(role, provider);
  }

  function titleFor(raw) {
    const name = String(raw || "").split("?")[0];
    return W.routeTitle ? W.routeTitle(name) : "#" + name;
  }

  /* ---------- Validation ---------- */
  const EMAIL_RE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/;
  function emailError(v) {
    v = String(v || "").trim();
    if (!v) return t("auth.err.emailEmpty");
    if (!EMAIL_RE.test(v)) return t("auth.err.emailFormat");
    return null;
  }
  const COMMON = ["password", "matkhau", "123456", "12345678", "qwerty", "abc123", "111111", "iloveyou", "admin", "ariadnev", "letmein", "welcome", "abcdef"];
  function strength(pw, email) {
    pw = pw || "";
    const local = String(email || "").split("@")[0].toLowerCase();
    const lower = pw.toLowerCase();
    const len = Array.from(pw).length;
    const rules = {
      length: len >= 10,
      email: !(local.length >= 3 && lower.indexOf(local) >= 0),
      common: !!pw && !COMMON.some(function (c) { return lower.indexOf(c) >= 0; }) && !/^(.)\1+$/.test(pw)
    };
    if (!pw) return { level: 0, rules: rules, ok: false };
    const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter(function (r) { return r.test(pw); }).length;
    let level = 1;
    if (len >= 10 && classes >= 2) level = 2;
    if ((len >= 12 && classes >= 3) || len >= 16) level = 3;
    if ((len >= 14 && classes >= 3) || len >= 20) level = 4;
    if (!rules.email || !rules.common) level = 1;
    return { level: level, rules: rules, ok: rules.length && rules.email && rules.common && level >= 2 };
  }
  function strengthError(res) {
    if (res.level === 0) return t("auth.err.pwEmpty");
    if (!res.rules.length) return t("auth.err.pwLength");
    if (!res.rules.email) return t("auth.err.pwEmail");
    if (!res.rules.common) return t("auth.err.pwCommon");
    if (res.level < 2) return t("auth.err.pwWeak");
    return null;
  }

  /* ---------- Form building blocks ---------- */
  let seq = 0;
  function makeField(o) {
    const id = o.id || ("au-f-" + (++seq));
    const input = o.input;
    input.id = id;
    const helpId = id + "-help", errId = id + "-err";
    const errText = h("span");
    const err = h("div", { class: "field__error", id: errId, hidden: true }, ui.icon("alert-circle", 14), errText);
    const help = o.help ? h("div", { class: "field__help", id: helpId }, o.help) : null;
    function describe(withErr) {
      const ids = [help ? helpId : null, withErr ? errId : null].concat(o.describedBy || []).filter(Boolean);
      if (ids.length) input.setAttribute("aria-describedby", ids.join(" ")); else input.removeAttribute("aria-describedby");
    }
    describe(false);
    const el = h("div", { class: "field" },
      h("div", { class: "au-label-row" }, h("label", { class: "field__label", for: id }, o.label), o.labelEnd || null),
      o.control || input, o.below || null, help, err);
    return {
      el: el,
      input: input,
      error: function (msg) {
        if (msg) { errText.textContent = msg; err.hidden = false; input.setAttribute("aria-invalid", "true"); describe(true); }
        else { err.hidden = true; input.removeAttribute("aria-invalid"); describe(false); }
        return !msg;
      }
    };
  }

  function emailField(o) {
    o = o || {};
    const input = h("input", { class: "input input--lg", type: "email", name: "email", autocomplete: o.autocomplete || "email", inputmode: "email", autocapitalize: "none", spellcheck: "false", placeholder: t("auth.email.placeholder") });
    input.value = draft.email || "";
    const f = makeField({ label: t("auth.email.label"), input: input });
    input.addEventListener("input", function () {
      draft.email = input.value.trim();
      if (input.getAttribute("aria-invalid") === "true") f.error(emailError(input.value));
      if (o.onInput) o.onInput(input.value);
    });
    input.addEventListener("blur", function () { if (input.value.trim()) f.error(emailError(input.value)); });
    f.validate = function () { return f.error(emailError(input.value)); };
    return f;
  }

  function passwordField(o) {
    const input = h("input", { class: "input input--lg", type: "password", name: o.name || "password", autocomplete: o.autocomplete, autocapitalize: "none", spellcheck: "false" });
    const toggle = ui.iconButton({ icon: "eye", label: t("auth.pw.show"), size: "sm", variant: "ghost", className: "au-pw__toggle" });
    toggle.setAttribute("aria-pressed", "false");
    toggle.addEventListener("click", function () {
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      toggle.setAttribute("aria-pressed", String(show));
      const label = show ? t("auth.pw.hide") : t("auth.pw.show");
      toggle.setAttribute("aria-label", label);
      toggle.setAttribute("data-tooltip", label);
      toggle.replaceChildren(ui.icon(show ? "eye-off" : "eye", 14));
      input.focus();
    });
    const control = h("span", { class: "input-wrap au-pw" }, input, h("span", { class: "input-wrap__end" }, toggle));
    return makeField({ label: o.label, input: input, control: control, labelEnd: o.labelEnd, below: o.below, describedBy: o.describedBy, help: o.help });
  }

  function strengthMeter(withEmailRule) {
    const id = "au-strength-" + (++seq);
    const label = h("span", { class: "au-meter__label" });
    const meterEl = h("div", { class: "au-meter", dataset: { level: "0" } },
      h("span", { class: "au-meter__bars", "aria-hidden": "true" }, h("span"), h("span"), h("span"), h("span")), label);
    const defs = [["length", "auth.rule.length"]].concat(withEmailRule ? [["email", "auth.rule.email"]] : [], [["common", "auth.rule.common"]]);
    const list = h("ul", { class: "au-rules" }, defs.map(function (d) {
      return h("li", { dataset: { rule: d[0] } }, ui.icon("dot", 14), h("span", null, t(d[1])));
    }));
    const live = h("span", { class: "sr-only", "aria-live": "polite" });
    let last = -1;
    function update(res) {
      meterEl.dataset.level = String(res.level);
      label.textContent = t("auth.meter." + res.level);
      list.querySelectorAll("li").forEach(function (li) {
        const ok = !!res.rules[li.dataset.rule] && res.level > 0;
        li.classList.toggle("is-ok", ok);
        li.replaceChild(ui.icon(ok ? "check" : "dot", 14), li.firstChild);
      });
      if (res.level !== last && res.level > 0) live.textContent = t("auth.meter.sr", { level: t("auth.meter." + res.level) });
      last = res.level;
    }
    update({ level: 0, rules: {} });
    return { el: h("div", { class: "au-strength", id: id }, meterEl, list, live), id: id, update: update };
  }

  // The terms version ("2026-09") stays on one line: it never breaks at its hyphen.
  function withVersion(text, version) {
    const i = version ? text.indexOf(version) : -1;
    if (i < 0) return text;
    return [text.slice(0, i), h("span", { class: "au-version" }, version), text.slice(i + version.length)];
  }
  function linkButton(label, run) {
    return h("button", { type: "button", class: "au-linkbtn", onClick: run }, label);
  }

  function sampleDialog(titleKey, keys) {
    ui.dialog({
      title: t(titleKey),
      size: "md",
      body: h("div", { class: "au-doc" },
        h("p", { class: "au-doc__note" }, ui.badge(t("proto.title"), "warn"), h("span", null, t("auth.doc.sample"))),
        h("ul", { class: "au-doc__list" }, keys.map(function (k) { return h("li", null, t(k)); }))),
      actions: [{ label: t("ui.close"), variant: "secondary", value: null, autofocus: true }]
    });
  }
  function showTerms() { sampleDialog("auth.terms.tos", ["auth.tos.1", "auth.tos.2", "auth.tos.3", "auth.tos.4"]); }
  function showPrivacy() { sampleDialog("auth.terms.privacy", ["auth.pp.1", "auth.pp.2", "auth.pp.3", "auth.pp.4"]); }

  function termsField() {
    const input = h("input", { type: "checkbox", class: "checkbox", id: "au-terms", name: "terms" });
    const errText = h("span");
    const err = h("div", { class: "field__error", id: "au-terms-err", hidden: true }, ui.icon("alert-circle", 14), errText);
    input.setAttribute("aria-describedby", "au-terms-help");
    input.addEventListener("change", function () { if (input.checked) setError(null); });
    function setError(msg) {
      if (msg) { errText.textContent = msg; err.hidden = false; input.setAttribute("aria-invalid", "true"); input.setAttribute("aria-describedby", "au-terms-help au-terms-err"); }
      else { err.hidden = true; input.removeAttribute("aria-invalid"); input.setAttribute("aria-describedby", "au-terms-help"); }
    }
    const el = h("div", { class: "au-terms" },
      h("label", { class: "check" }, input,
        h("span", { class: "check__text" },
          h("span", { class: "check__label" }, t("auth.terms.label")),
          h("span", { class: "check__help", id: "au-terms-help" }, t("auth.terms.help")))),
      h("p", { class: "au-terms__read" }, h("span", null, t("auth.terms.read")),
        linkButton(t("auth.terms.tos"), showTerms), linkButton(t("auth.terms.privacy"), showPrivacy)),
      err);
    return { el: el, input: input, error: setError };
  }

  function providerButtons(onPick) {
    return h("div", { class: "au-providers" }, ["github", "google"].map(function (p) {
      return ui.button({ label: t("auth.continueWith", { provider: t("provider." + p) }), icon: p, variant: "secondary", size: "lg", block: true, className: "au-provider", onClick: function () { onPick(p); } });
    }));
  }

  // replaceChildren() turns null into the text "null", so drop empty slots first.
  function fill(el, list) { el.replaceChildren.apply(el, list.filter(function (n) { return n != null && n !== false; })); }

  function busy(btn, on) {
    if (on) btn.setAttribute("aria-busy", "true"); else btn.removeAttribute("aria-busy");
  }

  /* ---------- Simulated OAuth handoff ---------- */
  function handoff(ctx, slot, provider, opts) {
    const prev = Array.from(slot.childNodes);
    const P = t("provider." + provider);
    let t1 = 0, t2 = 0;
    const title = h("h2", { class: "au-handoff__title", tabindex: "-1" });
    const text = h("p", { class: "au-handoff__text" });
    const actions = h("div", { class: "au-handoff__actions" });
    const node = h("div", { class: "au-handoff", role: "status" },
      h("div", { class: "au-handoff__path", "aria-hidden": "true" },
        h("span", { class: "au-handoff__node" }, ui.brandMark(26)),
        h("span", { class: "au-handoff__track" }, h("span", { class: "au-handoff__dot" })),
        h("span", { class: "au-handoff__node au-handoff__node--provider" }, ui.icon(provider, 24))),
      title, text,
      h("p", { class: "au-handoff__proto" }, ui.badge(t("proto.title"), "warn"), h("span", null, t("auth.handoff.proto"))),
      actions);
    function clear() { clearTimeout(t1); clearTimeout(t2); }
    ctx.cleanup(clear);
    function restore() { clear(); slot.replaceChildren.apply(slot, prev); }
    function setState(cls, titleText, bodyText, acts) {
      node.className = "au-handoff " + cls;
      title.textContent = titleText;
      text.textContent = bodyText;
      fill(actions, acts || []);
    }
    function go() {
      setState("is-going", t("auth.handoff.going", { provider: P }), t("auth.handoff.goingText", { provider: P }),
        [ui.button({ label: t("ui.cancel"), variant: "ghost", onClick: function () { restore(); if (opts.onCancel) opts.onCancel(); } })]);
      title.focus();
      t1 = setTimeout(function () {
        if (!node.isConnected) return;
        if (simulateFailure) {
          setState("is-failed", t("auth.handoff.failed", { provider: P }), t("auth.handoff.failedText", { provider: P }), [
            ui.button({ label: t("auth.handoff.retry"), variant: "primary", icon: "refresh", onClick: go }),
            ui.button({ label: t("auth.handoff.useEmail"), variant: "secondary", icon: "mail", onClick: function () { restore(); if (opts.onEmail) opts.onEmail(); } })
          ]);
          title.focus();
          return;
        }
        setState("is-back", t("auth.handoff.back", { provider: P }), t("auth.handoff.backText"), []);
        t2 = setTimeout(function () { if (node.isConnected) opts.onSuccess(); }, 800);
      }, 1300);
    }
    slot.replaceChildren(node);
    go();
  }

  /* ---------- Shell ---------- */
  function digestLine() {
    const d = (AVX.digests || [])[0];
    if (!d) return null;
    return h("p", { class: "au-aside__digest" },
      ui.icon("book-open", 16),
      h("span", null, t("auth.aside.digest", { date: fmt.date(d.date + "T08:00:00+07:00", "day"), headline: A.loc(d.headline) })));
  }
  function shell(ctx, o) {
    const aside = o.aside && W.board ? h("aside", { class: "au-aside", "aria-label": t("auth.aside.label") },
      W.board({ limit: 3, compact: true, liveOn: ctx.liveOn, idPrefix: "au-board" }), digestLine()) : null;
    return h("div", { class: "au" },
      W.header ? W.header({ actions: o.actions, sticky: false }) : null,
      h("div", { class: "au-body" + (aside ? " au-body--aside" : "") },
        h("div", { class: "au-main" }, h("div", { class: "au-col" }, o.content)),
        aside),
      h("p", { class: "au-foot" }, t("proto.note")));
  }
  function head(title, sub) {
    return h("div", { class: "au-head" }, h("h1", { class: "au-h1" }, title), sub ? h("p", { class: "au-sub" }, sub) : null);
  }
  function protoBlock(o) {
    o = o || {};
    return h("section", { class: "au-proto", "aria-labelledby": "au-proto-h" },
      h("h2", { class: "au-proto__h", id: "au-proto-h" }, ui.badge(t("proto.title"), "warn"), h("span", null, t("auth.proto.h"))),
      h("p", { class: "au-proto__text" }, o.text || t("auth.proto.text")),
      o.enter ? h("div", { class: "au-proto__row" },
        ui.button({ label: t("auth.proto.member"), size: "sm", variant: "secondary", icon: "user", onClick: function () { o.enter("member"); } }),
        ui.button({ label: t("auth.proto.admin"), size: "sm", variant: "secondary", icon: "shield", onClick: function () { o.enter("admin"); } })) : null,
      o.failSwitch ? ui["switch"]({ label: t("auth.proto.fail"), help: t("auth.proto.failHelp"), checked: simulateFailure, onChange: function (v) { simulateFailure = v; } }) : null,
      o.extra || null);
  }
  function orRule() { return h("p", { class: "au-or" }, h("span", null, t("auth.or"))); }

  /* ---------- Sign in ---------- */
  function renderSignIn(ctx) {
    const ret = ctx.query["return"] || "";
    const retQuery = ret ? { "return": ret } : null;
    let method = "password";
    const slot = h("div", { class: "au-card" });
    const formError = h("div", { class: "au-form-error" });
    const email = emailField({ autocomplete: "username" });
    const methodSlot = h("div", { class: "au-method-slot" });
    const submit = ui.button({ label: t("auth.signIn.submit"), variant: "primary", size: "lg", block: true, type: "submit" });
    let pw = null;
    function paintMethod() {
      formError.replaceChildren();
      if (method === "password") {
        pw = passwordField({ label: t("auth.pw.label"), autocomplete: "current-password",
          labelEnd: h("a", { class: "au-link-sm", href: A.href("forgot-password", retQuery) }, t("auth.pw.forgot")) });
        pw.input.addEventListener("input", function () { if (pw.input.getAttribute("aria-invalid") === "true" && pw.input.value) pw.error(null); });
        methodSlot.replaceChildren(pw.el);
        submit.querySelector("span").textContent = t("auth.signIn.submit");
      } else {
        pw = null;
        methodSlot.replaceChildren(h("p", { class: "au-hint" }, ui.icon("mail", 16), h("span", null, t("auth.magic.hint"))));
        submit.querySelector("span").textContent = t("auth.magic.submit");
      }
    }
    const methodSeg = ui.segmented({
      label: t("auth.method.label"), value: method, className: "au-method",
      options: [{ value: "password", label: t("auth.method.password") }, { value: "magic", label: t("auth.method.magic") }],
      onChange: function (v) { method = v; paintMethod(); }
    });
    paintMethod();
    const form = h("form", { class: "au-form", novalidate: true, "aria-label": t("auth.signIn.emailForm") },
      email.el,
      h("div", { class: "field" }, h("span", { class: "field__label", id: "au-method-l" }, t("auth.method.label")), methodSeg),
      methodSlot, formError, submit);
    methodSeg.setAttribute("aria-labelledby", "au-method-l");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (submit.getAttribute("aria-busy") === "true") return;
      formError.replaceChildren();
      const okEmail = email.validate();
      const okPw = pw ? pw.error(pw.input.value ? null : t("auth.err.pwEmpty")) : true;
      if (!okEmail) { email.input.focus(); return; }
      if (!okPw) { pw.input.focus(); return; }
      const value = email.input.value.trim();
      busy(submit, true);
      const timer = setTimeout(function () {
        if (!form.isConnected) return;
        busy(submit, false);
        if (method === "magic") {
          pendingSet({ email: value, mode: "magic", sentAt: Date.now(), resends: 0, "return": ret || null });
          A.navigate("check-email");
          return;
        }
        if (simulateFailure) {
          formError.replaceChildren(ui.banner({ tone: "neg", title: t("auth.err.credTitle"), text: t("auth.err.credText"),
            actions: [ui.button({ label: t("auth.pw.forgot"), size: "sm", variant: "secondary", href: A.href("forgot-password", retQuery) })] }));
          pw.input.focus();
          pw.input.select();
          return;
        }
        A.session.signIn("member", "email");
      }, 800);
      ctx.cleanup(function () { clearTimeout(timer); });
    });
    function paintCard() {
      slot.replaceChildren(
        providerButtons(function (p) {
          handoff(ctx, slot, p, { onSuccess: function () { A.session.signIn("member", p); }, onEmail: function () { email.input.focus(); } });
        }),
        orRule(),
        form);
    }
    paintCard();
    return shell(ctx, {
      aside: true,
      actions: [ui.button({ label: t("route.sign-up"), variant: "ghost", size: "sm", href: A.href("sign-up", retQuery) })],
      content: [
        head(t("auth.signIn.h1"), ret ? t("auth.signIn.toReturn", { page: titleFor(ret) }) : t("auth.signIn.sub")),
        slot,
        h("p", { class: "au-alt" }, h("span", null, t("auth.signIn.noAccount")), h("a", { href: A.href("sign-up", retQuery) }, t("auth.signIn.create"))),
        protoBlock({ enter: function (role) { A.session.signIn(role, "github"); }, failSwitch: true })
      ]
    });
  }

  /* ---------- Sign up ---------- */
  function renderSignUp(ctx) {
    const ret = ctx.query["return"] || "";
    const retQuery = ret ? { "return": ret } : null;
    const slot = h("div", { class: "au-card" });
    const terms = termsField();
    const meter = strengthMeter(true);
    const email = emailField({ onInput: function () { if (pw.input.value) meter.update(strength(pw.input.value, email.input.value)); } });
    const pw = passwordField({ label: t("auth.pw.newLabel"), name: "new-password", autocomplete: "new-password", below: meter.el, describedBy: [meter.id] });
    pw.input.addEventListener("input", function () {
      const res = strength(pw.input.value, email.input.value);
      meter.update(res);
      if (pw.input.getAttribute("aria-invalid") === "true" && res.ok) pw.error(null);
    });
    pw.input.addEventListener("blur", function () {
      if (pw.input.value) pw.error(strengthError(strength(pw.input.value, email.input.value)));
    });
    const submit = ui.button({ label: t("auth.signUp.submit"), variant: "primary", size: "lg", block: true, type: "submit" });
    function requireTerms() {
      if (terms.input.checked) { terms.error(null); return true; }
      terms.error(t("auth.terms.err"));
      terms.input.focus();
      return false;
    }
    const form = h("form", { class: "au-form", novalidate: true, "aria-label": t("auth.signUp.emailForm") }, email.el, pw.el, submit);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (submit.getAttribute("aria-busy") === "true") return;
      const okEmail = email.validate();
      const okPw = pw.error(strengthError(strength(pw.input.value, email.input.value)));
      const okTerms = terms.input.checked;
      if (!okTerms) terms.error(t("auth.terms.err"));
      if (!okTerms) { terms.input.focus(); return; }
      if (!okEmail) { email.input.focus(); return; }
      if (!okPw) { pw.input.focus(); return; }
      const value = email.input.value.trim();
      busy(submit, true);
      const timer = setTimeout(function () {
        if (!form.isConnected) return;
        busy(submit, false);
        pendingSet({ email: value, mode: "verify", sentAt: Date.now(), resends: 0, "return": ret || null });
        A.navigate("check-email");
      }, 900);
      ctx.cleanup(function () { clearTimeout(timer); });
    });
    slot.replaceChildren(
      terms.el,
      providerButtons(function (p) {
        if (!requireTerms()) return;
        handoff(ctx, slot, p, { onSuccess: function () { enterAs("member", p, "onboarding"); }, onEmail: function () { email.input.focus(); } });
      }),
      orRule(),
      form);
    return shell(ctx, {
      actions: [ui.button({ label: t("top.signIn"), variant: "ghost", size: "sm", href: A.href("sign-in", retQuery) })],
      content: [
        head(t("auth.signUp.h1"), t("auth.signUp.sub")),
        slot,
        h("p", { class: "au-alt" }, h("span", null, t("auth.signUp.have")), h("a", { href: A.href("sign-in", retQuery) }, t("auth.signUp.signIn"))),
        protoBlock({ enter: function (role) { enterAs(role, "github", "onboarding"); }, failSwitch: true })
      ]
    });
  }

  /* ---------- Mail preview and resend ---------- */
  function mailPreview(o) {
    return h("figure", { class: "au-mail", "aria-labelledby": "au-mail-cap" },
      h("figcaption", { class: "au-mail__cap", id: "au-mail-cap" }, ui.badge(t("proto.title"), "warn"), h("span", null, t("auth.mail.previewNote"))),
      h("div", { class: "au-mail__msg" },
        h("div", { class: "au-mail__from" }, ui.brandMark(22),
          h("span", { class: "au-mail__sender" }, h("strong", null, "AriadnevFeed"), h("span", { class: "au-mail__addr" }, "no-reply@feed.ariadnev.com"))),
        h("p", { class: "au-mail__subject" }, o.subject),
        h("p", { class: "au-mail__text" }, o.text),
        ui.button({ label: o.cta, variant: "primary", iconEnd: "arrow-right", onClick: o.onOpen })));
  }

  const COOLDOWN = 30, MAX_RESENDS = 3;
  function resendControl(ctx, getState, setState) {
    const btn = ui.button({ label: "", variant: "secondary", icon: "refresh" });
    const note = h("p", { class: "au-resend__note" });
    let timer = 0;
    function paint() {
      const st = getState();
      if (!st) return;
      const left = Math.max(0, COOLDOWN - Math.floor((Date.now() - st.sentAt) / 1000));
      const label = btn.querySelector("span");
      if (st.resends >= MAX_RESENDS) {
        btn.disabled = true;
        label.textContent = t("auth.resend.label");
        note.textContent = t("auth.resend.max", { n: fmt.number(MAX_RESENDS) });
        clearInterval(timer);
        return;
      }
      btn.disabled = left > 0;
      label.textContent = left > 0 ? t("auth.resend.wait", { s: "0:" + String(left).padStart(2, "0") }) : t("auth.resend.label");
      note.textContent = st.resends ? t("auth.resend.count", { n: fmt.number(st.resends), max: fmt.number(MAX_RESENDS) }) : "";
    }
    btn.addEventListener("click", function () {
      const st = getState();
      if (!st || btn.disabled || btn.getAttribute("aria-busy") === "true") return;
      busy(btn, true);
      const tm = setTimeout(function () {
        busy(btn, false);
        st.sentAt = Date.now();
        st.resends = (st.resends || 0) + 1;
        setState(st);
        paint();
        ui.toast(t("auth.resend.done", { email: st.email }), { tone: "pos" });
      }, 700);
      ctx.cleanup(function () { clearTimeout(tm); });
    });
    timer = setInterval(paint, 1000);
    ctx.cleanup(function () { clearInterval(timer); });
    paint();
    return h("div", { class: "au-resend" }, btn, note);
  }

  /* ---------- Check email ---------- */
  function renderCheckEmail(ctx) {
    const p = pendingGet();
    const member = A.session.isMember();
    if (!p || !p.email) {
      return shell(ctx, {
        content: [
          head(t("auth.check.h1"), null),
          ui.empty({ icon: "mail", headingLevel: "h2", title: t("auth.check.noneTitle"), text: t("auth.check.noneText"),
            actions: [ui.button({ label: t("top.signIn"), variant: "primary", href: A.href("sign-in") }), ui.button({ label: t("route.sign-up"), variant: "secondary", href: A.href("sign-up") })] })
        ]
      });
    }
    const verify = p.mode === "verify";
    const back = verify ? "sign-up" : "sign-in";
    const open = function () {
      pendingSet(null);
      if (verify) enterAs("member", "email", "onboarding");
      else enterAs("member", "email", p["return"] || "home");
    };
    const useOther = function () {
      pendingSet(null);
      draft.email = "";
      A.navigate(back, p["return"] ? { "return": p["return"] } : null);
    };
    return shell(ctx, {
      content: [
        head(t("auth.check.h1"), verify ? t("auth.check.verifyText") : t("auth.check.magicText")),
        member ? ui.banner({ tone: "info", title: t("auth.check.signedIn"), actions: [ui.button({ label: t("sys.goHome"), size: "sm", variant: "secondary", href: A.href("home") })] }) : null,
        h("div", { class: "au-sentto" }, ui.icon("mail", 18),
          h("span", { class: "au-sentto__main" }, h("span", { class: "au-sentto__label" }, t("auth.check.sentTo")), h("strong", { class: "au-sentto__email" }, p.email)),
          linkButton(t("auth.check.other"), useOther)),
        mailPreview({
          subject: verify ? t("auth.mail.verifySubject") : t("auth.mail.magicSubject"),
          text: verify ? t("auth.mail.verifyText") : t("auth.mail.magicText"),
          cta: verify ? t("auth.mail.verifyCta") : t("auth.mail.magicCta"),
          onOpen: open
        }),
        resendControl(ctx, pendingGet, pendingSet),
        h("p", { class: "au-tip" }, ui.icon("info", 16), h("span", null, t("auth.check.tip")))
      ]
    });
  }

  /* ---------- Forgot and reset password ---------- */
  function renderForgot(ctx) {
    const ret = ctx.query["return"] || "";
    const retQuery = ret ? { "return": ret } : null;
    const body = h("div", { class: "au-stack" });
    let sent = null;
    function getSent() { return sent; }
    function setSent(v) { sent = v; }
    function paintForm() {
      const email = emailField({ autocomplete: "username" });
      const submit = ui.button({ label: t("auth.forgot.submit"), variant: "primary", size: "lg", block: true, type: "submit" });
      const form = h("form", { class: "au-form au-card", novalidate: true, "aria-label": t("route.forgot-password") }, email.el, submit);
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (submit.getAttribute("aria-busy") === "true") return;
        if (!email.validate()) { email.input.focus(); return; }
        busy(submit, true);
        const tm = setTimeout(function () {
          if (!form.isConnected) return;
          sent = { email: email.input.value.trim(), sentAt: Date.now(), resends: 0 };
          paintSent();
        }, 800);
        ctx.cleanup(function () { clearTimeout(tm); });
      });
      body.replaceChildren(form);
    }
    function paintSent() {
      const status = h("div", { class: "au-status", role: "status", tabindex: "-1" }, ui.icon("check-circle", 20), h("p", null, t("auth.forgot.sent", { email: sent.email })));
      body.replaceChildren(
        status,
        mailPreview({ subject: t("auth.mail.resetSubject"), text: t("auth.mail.resetText"), cta: t("auth.mail.resetCta"),
          onOpen: function () { A.navigate("reset-password", { token: "sample-reset" }); } }),
        resendControl(ctx, getSent, setSent),
        h("p", { class: "au-alt" }, linkButton(t("auth.check.other"), function () { sent = null; draft.email = ""; paintForm(); const i = body.querySelector("input"); if (i) i.focus(); })));
      status.focus();
    }
    paintForm();
    return shell(ctx, {
      actions: [ui.button({ label: t("top.signIn"), variant: "ghost", size: "sm", href: A.href("sign-in", retQuery) })],
      content: [
        head(t("auth.forgot.h1"), t("auth.forgot.sub")),
        body,
        h("p", { class: "au-alt" }, h("a", { href: A.href("sign-in", retQuery) }, ui.icon("arrow-left", 16), h("span", null, t("auth.forgot.back"))))
      ]
    });
  }

  function renderReset(ctx) {
    const token = ctx.query.token || "";
    const member = A.session.isMember();
    if (!token || token === "expired") {
      return shell(ctx, {
        content: [
          head(t("auth.reset.expiredH1"), t("auth.reset.expiredText")),
          h("div", { class: "au-cta" },
            member
              ? ui.button({ label: t("sys.goHome"), variant: "primary", icon: "home", href: A.href("home") })
              : ui.button({ label: t("auth.reset.newLink"), variant: "primary", icon: "mail", href: A.href("forgot-password") }),
            member ? null : ui.button({ label: t("top.signIn"), variant: "secondary", href: A.href("sign-in") }))
        ]
      });
    }
    const body = h("div", { class: "au-stack" });
    const meter = strengthMeter(false);
    const pw = passwordField({ label: t("auth.pw.newLabel"), name: "new-password", autocomplete: "new-password", below: meter.el, describedBy: [meter.id] });
    const confirmF = passwordField({ label: t("auth.reset.confirm"), name: "confirm-password", autocomplete: "new-password" });
    pw.input.addEventListener("input", function () {
      const res = strength(pw.input.value, "");
      meter.update(res);
      if (pw.input.getAttribute("aria-invalid") === "true" && res.ok) pw.error(null);
      if (confirmF.input.getAttribute("aria-invalid") === "true" && confirmF.input.value === pw.input.value) confirmF.error(null);
    });
    confirmF.input.addEventListener("input", function () {
      if (confirmF.input.getAttribute("aria-invalid") === "true" && confirmF.input.value === pw.input.value) confirmF.error(null);
    });
    confirmF.input.addEventListener("blur", function () {
      if (confirmF.input.value && confirmF.input.value !== pw.input.value) confirmF.error(t("auth.err.mismatch"));
    });
    const submit = ui.button({ label: t("auth.reset.submit"), variant: "primary", size: "lg", block: true, type: "submit" });
    const form = h("form", { class: "au-form au-card", novalidate: true, "aria-label": t("route.reset-password") }, pw.el, confirmF.el, submit);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (submit.getAttribute("aria-busy") === "true") return;
      const okPw = pw.error(strengthError(strength(pw.input.value, "")));
      const okConfirm = confirmF.error(!confirmF.input.value ? t("auth.err.confirmEmpty") : (confirmF.input.value !== pw.input.value ? t("auth.err.mismatch") : null));
      if (!okPw) { pw.input.focus(); return; }
      if (!okConfirm) { confirmF.input.focus(); return; }
      busy(submit, true);
      const tm = setTimeout(function () {
        if (!form.isConnected) return;
        const done = h("div", { class: "au-status au-status--done", role: "status", tabindex: "-1" }, ui.icon("check-circle", 20),
          h("div", null, h("p", { class: "au-status__title" }, t("auth.reset.doneTitle")), h("p", null, t("auth.reset.doneText"))));
        body.replaceChildren(done,
          h("div", { class: "au-cta" }, member
            ? ui.button({ label: t("sys.goHome"), variant: "primary", icon: "home", href: A.href("home") })
            : ui.button({ label: t("top.signIn"), variant: "primary", icon: "log-in", href: A.href("sign-in") })));
        done.focus();
      }, 900);
      ctx.cleanup(function () { clearTimeout(tm); });
    });
    body.appendChild(form);
    return shell(ctx, {
      content: [
        head(t("auth.reset.h1"), t("auth.reset.sub")),
        body,
        protoBlock({ text: t("auth.proto.textReset"), extra: h("a", { class: "au-link-sm", href: A.href("reset-password", { token: "expired" }) }, t("auth.reset.protoExpired")) })
      ]
    });
  }

  /* ---------- Onboarding ---------- */
  const STEPS = ["interests", "sources", "layout", "consent"];
  const BUILTIN_SOURCES = [
    { id: "hn", lang: "en", nameKey: "src.hn" },
    { id: "release", lang: "en", nameKey: "src.release" },
    { id: "devto", lang: "en", nameKey: "src.devto" }
  ];
  function sourceList() {
    return BUILTIN_SOURCES.map(function (s) { return { id: s.id, lang: s.lang, name: t(s.nameKey) }; })
      .concat((AVX.sources || []).filter(function (s) { return s.status === "approved"; }).map(function (s) {
        return { id: s.id, lang: s.lang, name: s.name };
      }));
  }
  function languageList() {
    const counts = {};
    (AV.repos || []).forEach(function (r) { counts[r.language] = (counts[r.language] || 0) + 1; });
    return Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a] || a.localeCompare(b); }).map(function (l) { return { id: l, count: counts[l] }; });
  }
  // Every consent fact comes from the one definition in data-extra.js
  // (AVX.consentTerms); nothing is listed here.
  function consentTerms() {
    const c = AVX.consentTerms || {};
    return {
      version: c.version || (AVX.consent && AVX.consent.currentTermsVersion) || "",
      purposes: c.purposes || [],
      dataCollected: c.dataCollected || [],
      choicesKept: c.choicesKept || [],
      choicesNote: c.choicesNote || null,
      withoutConsent: c.withoutConsent || null,
      withConsent: c.withConsent || null,
      notAffected: c.notAffected || [],
      withdraw: c.withdraw || null
    };
  }
  // "Without consent: your home ..." -> { lead: "Without consent", body: "Your home ..." },
  // so an option or a column that already names its side shows only the body.
  function outcome(text) {
    const s = text ? A.loc(text) : "";
    const i = s.indexOf(": ");
    if (i < 1 || i > 40) return { lead: null, body: s };
    const rest = s.slice(i + 2);
    return { lead: s.slice(0, i), body: rest.charAt(0).toLocaleUpperCase(A.locale) + rest.slice(1) };
  }
  // The same answers for the step and the terms dialog: what is always kept,
  // what consent records, what for, withdrawing, and what is never personalised.
  function consentParts(terms) {
    const list = function (items, withDetail) {
      return h("ul", { class: "au-doc__list" }, items.map(function (x) {
        return h("li", null, A.loc(x.label), withDetail && x.detail ? h("span", { class: "au-doc__detail" }, A.loc(x.detail)) : null);
      }));
    };
    return [
      terms.choicesKept.length ? { h: t("ob.consent.keptH"), body: [list(terms.choicesKept, false), terms.choicesNote ? h("p", { class: "au-doc__para" }, A.loc(terms.choicesNote)) : null] } : null,
      { h: t("ob.consent.what"), body: list(terms.dataCollected, false) },
      { h: t("ob.consent.why"), body: list(terms.purposes, true) },
      { h: t("ob.consent.withdrawH"), body: terms.withdraw ? h("p", null, A.loc(terms.withdraw)) : null },
      { h: t("ob.consent.unaffectedH"), body: list(terms.notAffected, false) }
    ].filter(Boolean);
  }
  function showConsentTerms() {
    const terms = consentTerms();
    // The two outcomes first, each with its own lead ("Without consent:", "With consent:").
    const sides = [terms.withoutConsent, terms.withConsent].filter(Boolean).map(outcome);
    ui.dialog({
      title: withVersion(t("ob.consent.termsTitle", { version: terms.version }), terms.version),
      size: "md",
      body: h("div", { class: "au-doc" },
        h("p", { class: "au-doc__note" }, ui.badge(t("proto.title"), "warn"), h("span", null, t("auth.doc.sample"))),
        sides.length ? h("dl", { class: "au-doc__sides" }, sides.map(function (o) {
          return h("div", null, h("dt", null, o.lead || ""), h("dd", null, o.body));
        })) : null,
        consentParts(terms).map(function (part) { return [h("h3", { class: "au-doc__h" }, part.h), part.body]; })),
      actions: [{ label: t("ui.close"), variant: "secondary", value: null, autofocus: true }]
    });
  }

  // Tiles are drawn neutral: a tile's kind is not a data dimension.
  function presetMini(preset) {
    return h("span", { class: "ob-mini", "aria-hidden": "true" }, preset.tiles.map(function (tile) {
      return h("span", { class: "ob-mini__tile", style: { "--tw": tile.w, "--th": tile.h } },
        h("span", { class: "ob-mini__name" }, t("w." + tile.id)));
    }));
  }

  let obDraft = null;
  function renderOnboarding(ctx) {
    const presets = W.homePresets || [{ id: "balanced", labelKey: "preset.balanced", textKey: "preset.balanced.text", tiles: [] }];
    const savedPrefs = A.store.get("prefs", null);
    const savedConsent = A.store.get("consent", null);
    const sources = sourceList();
    // A locale switch re-renders the screen; the draft keeps the step and the
    // picks so the member lands where they were, on the same control.
    const who = A.session.role + ":" + ((A.session.user && (A.session.user.id || A.session.user.name)) || "");
    const state = obDraft && obDraft.who === who ? obDraft : {
      who: who,
      step: 0,
      topics: new Set(savedPrefs && savedPrefs.topics ? savedPrefs.topics : []),
      languages: new Set(savedPrefs && savedPrefs.languages ? savedPrefs.languages : []),
      sources: new Set(savedPrefs && savedPrefs.sources ? savedPrefs.sources : sources.map(function (s) { return s.id; })),
      preset: A.store.get("home-preset", presets[0].id),
      consent: savedConsent && savedConsent.granted ? "on" : "off"
    };
    if (!presets.some(function (p) { return p.id === state.preset; })) state.preset = presets[0].id;
    obDraft = state;

    const progress = h("ol", { class: "ob-steps" });
    const stepCount = h("p", { class: "ob-count" });
    const main = h("div", { class: "ob-main" });

    function paintProgress() {
      stepCount.textContent = t("ob.stepOf", { n: fmt.number(state.step + 1), total: fmt.number(STEPS.length) });
      progress.replaceChildren.apply(progress, STEPS.map(function (s, i) {
        const cls = "ob-step" + (i < state.step ? " is-done" : "") + (i === state.step ? " is-current" : "");
        return h("li", { class: cls, "aria-current": i === state.step ? "step" : null },
          h("span", { class: "ob-step__bar", "aria-hidden": "true" }),
          h("span", { class: "ob-step__label" }, i < state.step ? h("span", { class: "sr-only" }, t("ob.done") + ": ") : null, t("ob.step." + s)));
      }));
    }

    function persist(final) {
      A.store.set("prefs", { topics: Array.from(state.topics), languages: Array.from(state.languages), sources: Array.from(state.sources) });
      A.store.set("home-preset", state.preset);
      if (final) {
        const terms = consentTerms();
        const granted = state.consent === "on";
        A.store.set("consent", { granted: granted, version: terms.version, at: A.now().toISOString(),
          purposes: granted ? terms.purposes.map(function (p) { return p.id; }) : [] });
      }
    }
    function finish(skipped) {
      obDraft = null;
      persist(true);
      ui.toast(skipped ? t("ob.skippedToast") : (state.consent === "on" ? t("ob.doneToastOn") : t("ob.doneToastOff")), { tone: "pos" });
      A.navigate("home");
    }
    function go(step) {
      state.step = Math.max(0, Math.min(STEPS.length - 1, step));
      paint(true);
    }

    function chipGroup(o) {
      return h("div", { class: "ob-group", role: "group", "aria-labelledby": o.id },
        h("div", { class: "ob-group__head" },
          h("h2", { class: "ob-group__h", id: o.id }, o.title),
          o.tools || null),
        o.help ? h("p", { class: "ob-group__help" }, o.help) : null,
        h("div", { class: "ob-chips" }, o.items.map(function (it) {
          // Topics, languages and sources are neutral chips (no category colour), so
          // selected is only the shared chip's one style: cyan wash, hairline, check.
          const chip = ui.chip({ label: it.label, pressed: o.set.has(it.id), lang: it.lang || null, onToggle: function (on) {
            if (on) o.set.add(it.id); else o.set.delete(it.id);
            if (o.onChange) o.onChange();
          } });
          chip.setAttribute("data-focus-key", o.id + ":" + it.id);
          return chip;
        })));
    }

    function stepInterests() {
      const preview = h("div", { class: "ob-preview", "aria-live": "polite" });
      function paintPreview() {
        const topics = state.topics, langs = state.languages;
        const news = (AV.news || []).filter(function (n) { return topics.has(n.topic); });
        const repos = (AV.repos || []).filter(function (r) {
          return langs.has(r.language) || (r.topics || []).some(function (tp) { return topics.has(tp); });
        });
        if (!topics.size && !langs.size) {
          preview.replaceChildren(
            h("h2", { class: "ob-preview__h" }, t("ob.preview.h")),
            h("p", { class: "ob-preview__empty" }, t("ob.preview.none")));
          return;
        }
        fill(preview, [
          h("h2", { class: "ob-preview__h" }, t("ob.preview.h")),
          h("p", { class: "ob-preview__count" }, t("ob.preview.count", { news: fmt.number(news.length), repos: fmt.number(repos.length) })),
          news.length ? h("ul", { class: "ob-preview__list" }, news.slice(0, 3).map(function (n) {
            return h("li", { lang: n.lang }, n.title);
          })) : null,
          repos.length ? h("ul", { class: "ob-preview__repos" }, repos.slice(0, 4).map(function (r) {
            return h("li", { class: "t-repo" }, r.id);
          })) : null,
          h("p", { class: "ob-preview__note" }, t("sample"))]);
      }
      paintPreview();
      return h("div", { class: "ob-grid" },
        h("div", { class: "ob-stack" },
          chipGroup({ id: "ob-topics-h", title: t("ob.topics.h"), help: t("ob.topics.help"), set: state.topics, onChange: paintPreview,
            items: (AV.topics || []).map(function (tp) { return { id: tp, label: t("topic." + tp) }; }) }),
          chipGroup({ id: "ob-langs-h", title: t("ob.langs.h"), help: t("ob.langs.help"), set: state.languages, onChange: paintPreview,
            items: languageList().map(function (l) { return { id: l.id, label: l.id }; }) })),
        preview);
    }

    function stepSources() {
      // Vietnamese sources first, then English, here and in the "turned off" line.
      const langs = ["vi", "en"];
      const byLang = langs.map(function (lang) { return sources.filter(function (s) { return s.lang === lang; }); });
      const groups = langs.map(function (lang, i) {
        const items = byLang[i];
        const allOn = function () { return items.every(function (s) { return state.sources.has(s.id); }); };
        // The step is rebuilt, so focus comes back to this group's button by its key.
        const toggleAll = h("button", { type: "button", class: "au-linkbtn", "data-focus-key": "ob-src-" + lang + ":all", onClick: function () {
          const on = !allOn();
          items.forEach(function (s) { if (on) state.sources.add(s.id); else state.sources.delete(s.id); });
          const run = function () { paint(false); };
          if (A.ui && typeof A.ui.keepFocus === "function") A.ui.keepFocus(run); else run();
        } }, allOn() ? t("ob.sources.none") : t("ob.sources.all"));
        return chipGroup({ id: "ob-src-" + lang, title: t("ob.sources." + lang), set: state.sources, tools: toggleAll,
          onChange: function () { toggleAll.textContent = allOn() ? t("ob.sources.none") : t("ob.sources.all"); paintCount(); },
          items: items.map(function (s) { return { id: s.id, label: s.name }; }) });
      });
      // The count, then the sources turned off by name, so nobody has to remember them.
      const count = h("div", { class: "ob-sel", "aria-live": "polite" });
      function paintCount() {
        if (!state.sources.size) { fill(count, [ui.banner({ tone: "warn", text: t("ob.sources.empty") })]); return; }
        const off = [].concat.apply([], byLang).filter(function (s) { return !state.sources.has(s.id); }).map(function (s) { return s.name; });
        fill(count, [
          h("p", { class: "ob-note" }, t("ob.sources.count", { n: fmt.number(state.sources.size), total: fmt.number(sources.length) })),
          off.length ? h("p", { class: "ob-note ob-sel__off" }, t("ob.sources.off", { names: off.join(", ") })) : null]);
      }
      paintCount();
      return h("div", { class: "ob-stack" }, groups, count);
    }

    function stepLayout() {
      const group = h("div", { class: "ob-presets", role: "radiogroup", "aria-labelledby": "ob-h1" });
      presets.forEach(function (p) {
        const input = h("input", { type: "radio", name: "ob-preset", value: p.id, class: "ob-choice__input" });
        input.checked = state.preset === p.id;
        const card = h("label", { class: "ob-preset ob-choice" + (input.checked ? " is-checked" : "") },
          input,
          presetMini(p),
          h("span", { class: "ob-choice__text" },
            h("span", { class: "ob-choice__name" }, t(p.labelKey)),
            h("span", { class: "ob-choice__desc" }, t(p.textKey))),
          h("span", { class: "ob-choice__mark", "aria-hidden": "true" }, ui.icon("check", 14)));
        input.addEventListener("change", function () {
          state.preset = p.id;
          group.querySelectorAll(".ob-choice").forEach(function (c) { c.classList.toggle("is-checked", c.contains(input)); });
        });
        group.appendChild(card);
      });
      return h("div", { class: "ob-stack" }, group, h("p", { class: "ob-note" }, t("ob.layout.note")));
    }

    function stepConsent() {
      const terms = consentTerms();
      const group = h("div", { class: "ob-consent", role: "radiogroup", "aria-labelledby": "ob-h1" });
      // Each option says what it does in the terms' own words: without consent your
      // own choices steer everything and nothing you open is recorded; with it,
      // the stories and repositories you open are recorded too.
      [["off", "ob.consent.off", outcome(terms.withoutConsent).body, t("ob.consent.offTail")],
       ["on", "ob.consent.on", outcome(terms.withConsent).body, null]].forEach(function (o) {
        const input = h("input", { type: "radio", name: "ob-consent", value: o[0], class: "ob-choice__input" });
        input.checked = state.consent === o[0];
        const card = h("label", { class: "ob-choice ob-choice--row" + (input.checked ? " is-checked" : "") },
          input,
          h("span", { class: "ob-choice__radio", "aria-hidden": "true" }),
          h("span", { class: "ob-choice__text" },
            h("span", { class: "ob-choice__name" }, t(o[1])),
            h("span", { class: "ob-choice__desc" }, o[2], o[3] ? " " + o[3] : null)));
        input.addEventListener("change", function () {
          state.consent = o[0];
          group.querySelectorAll(".ob-choice").forEach(function (c) { c.classList.toggle("is-checked", c.contains(input)); });
          paintActions();
        });
        group.appendChild(card);
      });
      const details = h("dl", { class: "ob-details" }, consentParts(terms).map(function (part) {
        return h("div", null, h("dt", null, part.h), h("dd", null, part.body));
      }));
      return h("div", { class: "ob-grid ob-grid--consent" },
        h("div", { class: "ob-stack" }, group,
          h("p", { class: "ob-note" }, h("span", null, withVersion(t("ob.consent.version", { version: terms.version }), terms.version)), " ", linkButton(t("ob.consent.read"), showConsentTerms))),
        h("section", { class: "ob-preview", "aria-labelledby": "ob-details-h" }, h("h2", { class: "ob-preview__h", id: "ob-details-h" }, t("ob.consent.detailsH")), details));
    }

    let actionsEl = null;
    function paintActions() {
      if (!actionsEl) return;
      const last = state.step === STEPS.length - 1;
      const next = ui.button({
        label: last ? (state.consent === "on" ? t("ob.finishOn") : t("ob.finishOff")) : t("ob.next"),
        variant: "primary", size: "lg", iconEnd: last ? "check" : "arrow-right", className: "ob-next",
        onClick: function () { if (last) finish(false); else go(state.step + 1); }
      });
      // Back, skip, next: the same order on screen and for Tab. On phones the row
      // is a bar pinned to the bottom, and Back shows its arrow only.
      fill(actionsEl, [
        state.step > 0 ? ui.button({ label: t("ob.back"), variant: "ghost", size: "lg", icon: "arrow-left", className: "ob-back", onClick: function () { go(state.step - 1); } }) : null,
        h("span", { class: "ob-actions__spacer" }),
        last ? null : ui.button({ label: t("ob.skipStep"), variant: "ghost", size: "lg", className: "ob-skip", onClick: function () { go(state.step + 1); } }),
        next]);
    }

    function paint(focus) {
      paintProgress();
      const s = STEPS[state.step];
      const body = s === "interests" ? stepInterests() : s === "sources" ? stepSources() : s === "layout" ? stepLayout() : stepConsent();
      actionsEl = h("div", { class: "ob-actions" });
      const title = h("h1", { class: "ob-h1", id: "ob-h1", tabindex: "-1" }, t("ob." + s + ".h1"));
      main.replaceChildren(
        h("div", { class: "ob-head" }, stepCount, title, h("p", { class: "ob-sub" }, t("ob." + s + ".sub"))),
        body,
        actionsEl);
      paintActions();
      if (focus) {
        window.scrollTo(0, 0);
        title.focus({ preventScroll: true });
        if (W.anim) W.anim(main, [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: W.dur ? W.dur("--dur-3") : 300 });
      }
    }
    paint(false);

    return h("div", { class: "ob" },
      W.header ? W.header({ sticky: false, actions: [ui.button({ label: t("ob.skipAll"), variant: "ghost", size: "sm", onClick: function () { finish(true); } })] }) : null,
      h("nav", { class: "ob-progress", "aria-label": t("ob.progress") }, progress),
      main);
  }

  /* ---------- Routes and commands ---------- */
  A.register({ id: "sign-in", match: "sign-in", layout: "bare", access: "guest-only", titleKey: "route.sign-in", render: renderSignIn });
  A.register({ id: "sign-up", match: "sign-up", layout: "bare", access: "guest-only", titleKey: "route.sign-up", render: renderSignUp });
  A.register({ id: "check-email", match: "check-email", layout: "bare", access: "any", titleKey: "route.check-email", render: renderCheckEmail });
  A.register({ id: "forgot-password", match: "forgot-password", layout: "bare", access: "guest-only", titleKey: "route.forgot-password", render: renderForgot });
  A.register({ id: "reset-password", match: "reset-password", layout: "bare", access: "any", titleKey: "route.reset-password", render: renderReset });
  A.register({ id: "onboarding", match: "onboarding", layout: "bare", access: "member", titleKey: "route.onboarding", render: renderOnboarding });

  A.commands.add({ id: "sign-in", labelKey: "cmd.signIn", icon: "log-in", access: "guest-only", keywords: "login sign in dang nhap", run: function () { A.navigate("sign-in"); } });
  A.commands.add({ id: "sign-up", labelKey: "cmd.signUp", icon: "user", access: "guest-only", keywords: "register sign up create account tao tai khoan dang ky", run: function () { A.navigate("sign-up"); } });
  A.commands.add({ id: "sign-out", labelKey: "cmd.signOut", icon: "log-out", access: "member", keywords: "logout sign out dang xuat", run: function () { A.session.signOut(); } });

  /* ---------- Strings ---------- */
  A.i18n.add({
    vi: {
      "route.forgot-password": "Quên mật khẩu",
      "route.reset-password": "Đặt mật khẩu mới",
      "cmd.signUp": "Đăng ký tài khoản",
      "auth.aside.label": "Sáng nay trên AriadnevFeed",
      "auth.aside.digest": "Bản tin {date}: {headline}",
      "auth.or": "hoặc dùng email",
      "auth.continueWith": "Tiếp tục với {provider}",
      "auth.email.label": "Email",
      "auth.email.placeholder": "ten@example.vn",
      "auth.pw.label": "Mật khẩu",
      "auth.pw.newLabel": "Mật khẩu mới",
      "auth.pw.show": "Hiện mật khẩu",
      "auth.pw.hide": "Ẩn mật khẩu",
      "auth.pw.forgot": "Quên mật khẩu?",
      "auth.method.label": "Cách đăng nhập",
      "auth.method.password": "Mật khẩu",
      "auth.method.magic": "Liên kết qua email",
      "auth.magic.hint": "Chúng tôi gửi một liên kết đăng nhập dùng một lần tới email này. Không cần mật khẩu.",
      "auth.magic.submit": "Gửi liên kết đăng nhập",
      "auth.signIn.h1": "Đăng nhập",
      "auth.signIn.sub": "Tiếp tục với repo đã lưu, bộ sưu tập và trang chủ của bạn.",
      "auth.signIn.toReturn": "Đăng nhập để mở {page}.",
      "auth.signIn.emailForm": "Đăng nhập bằng email",
      "auth.signIn.submit": "Đăng nhập",
      "auth.signIn.noAccount": "Chưa có tài khoản?",
      "auth.signIn.create": "Tạo tài khoản",
      "auth.signUp.h1": "Tạo tài khoản",
      "auth.signUp.sub": "Lưu repo, gom bộ sưu tập, sắp trang chủ bento của riêng bạn. Đọc xếp hạng và tin thì không cần tài khoản.",
      "auth.signUp.emailForm": "Tạo tài khoản bằng email",
      "auth.signUp.submit": "Tạo tài khoản",
      "auth.signUp.have": "Đã có tài khoản?",
      "auth.signUp.signIn": "Đăng nhập",
      "auth.terms.label": "Tôi đồng ý với Điều khoản sử dụng và Chính sách quyền riêng tư của tài khoản.",
      "auth.terms.help": "Cá nhân hoá theo hành vi là một lựa chọn riêng, được hỏi sau và mặc định tắt.",
      "auth.terms.read": "Đọc:",
      "auth.terms.tos": "Điều khoản sử dụng",
      "auth.terms.privacy": "Chính sách quyền riêng tư",
      "auth.terms.err": "Hãy đồng ý điều khoản của tài khoản để tiếp tục.",
      "auth.doc.sample": "Bản tóm tắt mẫu cho bản mẫu thiết kế, không phải văn bản pháp lý.",
      "auth.tos.1": "Một người một tài khoản; bạn giữ an toàn cho mật khẩu và khoá API của mình.",
      "auth.tos.2": "Mỗi tin dẫn về bài gốc; quyền với nội dung thuộc về tác giả và nguồn.",
      "auth.tos.3": "Khoá API có hạn mức theo ngày; không dùng để chép lại toàn bộ dữ liệu.",
      "auth.tos.4": "Bạn có thể xoá tài khoản bất cứ lúc nào trong trang Hồ sơ.",
      "auth.pp.1": "Tài khoản lưu email, tên hiển thị, cách bạn đăng nhập và những gì bạn tự chọn: chủ đề, nguồn, repo đã lưu và bộ sưu tập.",
      "auth.pp.2": "Những gì bạn mở chỉ được ghi lại khi bạn đồng ý cá nhân hoá riêng.",
      "auth.pp.3": "Khoá AI của bạn được mã hoá phía máy chủ, không ghi log, không trả lại qua API.",
      "auth.pp.4": "Trình duyệt không bao giờ nhận token đăng nhập; phiên được giữ phía máy chủ.",
      "auth.err.emailEmpty": "Nhập email của bạn.",
      "auth.err.emailFormat": "Email chưa đúng định dạng, ví dụ ten@example.vn.",
      "auth.err.pwEmpty": "Nhập mật khẩu.",
      "auth.err.pwLength": "Mật khẩu cần ít nhất 10 ký tự.",
      "auth.err.pwEmail": "Mật khẩu không được chứa phần trước @ của email.",
      "auth.err.pwCommon": "Mật khẩu này quá phổ biến. Thử một cụm từ dài hơn.",
      "auth.err.pwWeak": "Mật khẩu còn yếu. Thêm chữ hoa, số hoặc ký hiệu, hoặc dùng cụm từ dài hơn.",
      "auth.err.confirmEmpty": "Nhập lại mật khẩu mới.",
      "auth.err.mismatch": "Hai mật khẩu chưa khớp.",
      "auth.err.credTitle": "Email hoặc mật khẩu không đúng",
      "auth.err.credText": "Kiểm tra lại cả hai, hoặc đặt lại mật khẩu qua email.",
      "auth.rule.length": "Ít nhất 10 ký tự",
      "auth.rule.email": "Không chứa phần trước @ của email",
      "auth.rule.common": "Không phải mật khẩu phổ biến",
      "auth.meter.0": "Chưa nhập",
      "auth.meter.1": "Yếu",
      "auth.meter.2": "Tạm được",
      "auth.meter.3": "Khá",
      "auth.meter.4": "Mạnh",
      "auth.meter.sr": "Độ mạnh mật khẩu: {level}",
      "auth.handoff.going": "Đang chuyển tới {provider}…",
      "auth.handoff.goingText": "Bạn sẽ xác nhận đăng nhập trên trang của {provider} rồi quay lại đây.",
      "auth.handoff.back": "{provider} đã xác nhận",
      "auth.handoff.backText": "Đang mở phiên đăng nhập của bạn…",
      "auth.handoff.failed": "{provider} chưa xác nhận đăng nhập",
      "auth.handoff.failedText": "Có thể bạn đã huỷ trên trang của {provider}, hoặc phiên xác nhận đã hết hạn. Chưa có gì thay đổi.",
      "auth.handoff.retry": "Thử lại",
      "auth.handoff.useEmail": "Dùng email",
      "auth.handoff.proto": "Không có chuyển hướng thật.",
      "auth.proto.h": "Lối tắt cho người duyệt",
      "auth.proto.text": "Chỉ có trong bản mẫu: vào thẳng với một vai trò, hoặc xem trạng thái lỗi.",
      "auth.proto.textReset": "Chỉ có trong bản mẫu: xem màn hình khi liên kết đặt lại đã hết hạn.",
      "auth.proto.member": "Vào với vai trò Thành viên",
      "auth.proto.admin": "Vào với vai trò Quản trị viên",
      "auth.proto.fail": "Mô phỏng đăng nhập thất bại",
      "auth.proto.failHelp": "Áp dụng cho GitHub, Google và mật khẩu.",
      "auth.mail.previewNote": "Xem trước thư. Nút trong thư mô phỏng việc bấm liên kết.",
      "auth.mail.verifySubject": "Xác nhận email cho AriadnevFeed",
      "auth.mail.verifyText": "Bấm nút bên dưới để xác nhận email và bắt đầu thiết lập trang chủ của bạn.",
      "auth.mail.verifyCta": "Xác nhận email",
      "auth.mail.magicSubject": "Liên kết đăng nhập AriadnevFeed",
      "auth.mail.magicText": "Liên kết này chỉ dùng được một lần. Nếu bạn không yêu cầu, hãy bỏ qua thư.",
      "auth.mail.magicCta": "Đăng nhập",
      "auth.mail.resetSubject": "Đặt lại mật khẩu AriadnevFeed",
      "auth.mail.resetText": "Liên kết này chỉ dùng được một lần. Nếu bạn không yêu cầu, mật khẩu hiện tại vẫn giữ nguyên.",
      "auth.mail.resetCta": "Đặt mật khẩu mới",
      "auth.resend.label": "Gửi lại thư",
      "auth.resend.wait": "Gửi lại sau {s}",
      "auth.resend.done": "Đã gửi lại thư tới {email}",
      "auth.resend.count": "Đã gửi lại {n} trên {max} lần.",
      "auth.resend.max": "Đã gửi lại {n} lần. Kiểm tra mục Spam, hoặc dùng email khác.",
      "auth.check.h1": "Kiểm tra hộp thư",
      "auth.check.verifyText": "Mở liên kết trong thư chúng tôi vừa gửi để xác nhận email và bắt đầu thiết lập.",
      "auth.check.magicText": "Mở liên kết trong thư chúng tôi vừa gửi để đăng nhập. Không cần mật khẩu.",
      "auth.check.sentTo": "Đã gửi tới",
      "auth.check.other": "Dùng email khác",
      "auth.check.tip": "Không thấy thư sau vài phút? Kiểm tra mục Spam hoặc Quảng cáo.",
      "auth.check.signedIn": "Bạn đang đăng nhập rồi.",
      "auth.check.noneTitle": "Chưa có thư nào được gửi trong phiên này",
      "auth.check.noneText": "Đăng nhập bằng liên kết qua email, hoặc tạo tài khoản, để nhận thư.",
      "auth.forgot.h1": "Quên mật khẩu",
      "auth.forgot.sub": "Nhập email của tài khoản. Chúng tôi gửi liên kết để đặt mật khẩu mới.",
      "auth.forgot.submit": "Gửi liên kết đặt lại",
      "auth.forgot.sent": "Nếu {email} có tài khoản, liên kết đặt lại mật khẩu đã được gửi.",
      "auth.forgot.back": "Quay lại đăng nhập",
      "auth.reset.h1": "Đặt mật khẩu mới",
      "auth.reset.sub": "Mật khẩu mới thay mật khẩu cũ ngay khi bạn lưu.",
      "auth.reset.confirm": "Nhập lại mật khẩu mới",
      "auth.reset.submit": "Lưu mật khẩu mới",
      "auth.reset.doneTitle": "Đã lưu mật khẩu mới",
      "auth.reset.doneText": "Các phiên đăng nhập khác đã được đăng xuất. Dùng mật khẩu mới cho lần đăng nhập sau.",
      "auth.reset.expiredH1": "Liên kết đặt lại đã hết hạn",
      "auth.reset.expiredText": "Liên kết chỉ dùng được một lần và có thời hạn. Gửi một liên kết mới để tiếp tục.",
      "auth.reset.newLink": "Gửi liên kết mới",
      "auth.reset.protoExpired": "Xem trạng thái liên kết hết hạn",
      "ob.progress": "Tiến độ thiết lập",
      "ob.stepOf": "Bước {n} trên {total}",
      "ob.done": "Đã xong",
      "ob.step.interests": "Mối quan tâm",
      "ob.step.sources": "Nguồn tin",
      "ob.step.layout": "Bố cục",
      "ob.step.consent": "Cá nhân hoá",
      "ob.skipAll": "Bỏ qua thiết lập",
      "ob.skipStep": "Bỏ qua bước này",
      "ob.back": "Quay lại",
      "ob.next": "Tiếp tục",
      "ob.finishOff": "Hoàn tất, không cá nhân hoá",
      "ob.finishOn": "Hoàn tất và bật cá nhân hoá",
      "ob.skippedToast": "Đã dùng thiết lập mặc định. Đổi lại bất cứ lúc nào trong Tuỳ chọn.",
      "ob.doneToastOff": "Đã lưu thiết lập. Cá nhân hoá đang tắt.",
      "ob.doneToastOn": "Đã lưu thiết lập và bật cá nhân hoá.",
      "ob.interests.h1": "Bạn quan tâm điều gì?",
      "ob.interests.sub": "Chọn chủ đề và ngôn ngữ lập trình; trang chủ và bản tin của bạn sẽ ưu tiên chúng, dù bạn có bật cá nhân hoá ở bước cuối hay không. Không chọn gì cũng được.",
      "ob.topics.h": "Chủ đề",
      "ob.topics.help": "Trang chủ và bản tin ưu tiên tin thuộc các chủ đề này.",
      "ob.langs.h": "Ngôn ngữ lập trình",
      "ob.langs.help": "Trang chủ ưu tiên repo viết bằng các ngôn ngữ này.",
      "ob.preview.h": "Bạn sẽ thấy",
      "ob.preview.none": "Chưa chọn gì: trang chủ hiện mọi chủ đề và mọi ngôn ngữ.",
      "ob.preview.count": "{news} tin và {repos} repo khớp lựa chọn hôm nay",
      "ob.sources.h1": "Đọc tin từ nguồn nào?",
      "ob.sources.sub": "Tin luôn giữ ngôn ngữ gốc. Bỏ chọn nguồn bạn không muốn thấy trong luồng tin của mình.",
      "ob.sources.vi": "Nguồn tiếng Việt",
      "ob.sources.en": "Nguồn tiếng Anh",
      "ob.sources.all": "Chọn tất cả",
      "ob.sources.none": "Bỏ chọn tất cả",
      "ob.sources.count": "Đang chọn {n} trên {total} nguồn.",
      "ob.sources.off": "Đã bỏ: {names}.",
      "ob.sources.empty": "Chưa chọn nguồn nào, luồng tin của bạn sẽ trống. Chọn ít nhất một nguồn hoặc bỏ qua bước này.",
      "ob.layout.h1": "Bắt đầu với bố cục nào?",
      "ob.layout.sub": "Trang chủ là một lưới bento. Chọn một bố cục để bắt đầu; sau này kéo thả để đổi tuỳ ý.",
      "ob.layout.note": "Mọi bố cục dùng cùng các ô; bạn có thể thêm hoặc bỏ ô bất cứ lúc nào.",
      "ob.consent.h1": "Cá nhân hoá theo hành vi?",
      "ob.consent.sub": "Đây là đồng ý riêng, không thuộc điều khoản tài khoản. Những gì bạn vừa chọn luôn được lưu và áp dụng; đồng ý chỉ thêm một việc: ghi lại những gì bạn mở.",
      "ob.consent.off": "Để sau, không cá nhân hoá",
      "ob.consent.offTail": "Mặc định; bật bất cứ lúc nào trong Quyền riêng tư.",
      "ob.consent.on": "Đồng ý cá nhân hoá",
      "ob.consent.detailsH": "Chính xác những gì xảy ra",
      "ob.consent.keptH": "Luôn được lưu, dù bạn chọn gì",
      "ob.consent.what": "Chỉ ghi lại khi bạn đồng ý",
      "ob.consent.why": "Dùng để",
      "ob.consent.withdrawH": "Rút lại",
      "ob.consent.unaffectedH": "Không bị ảnh hưởng",
      "ob.consent.version": "Điều khoản cá nhân hoá phiên bản {version}.",
      "ob.consent.read": "Đọc điều khoản",
      "ob.consent.termsTitle": "Điều khoản cá nhân hoá, phiên bản {version}"
    },
    en: {
      "route.forgot-password": "Forgot password",
      "route.reset-password": "Set a new password",
      "cmd.signUp": "Sign up",
      "auth.aside.label": "This morning on AriadnevFeed",
      "auth.aside.digest": "Digest {date}: {headline}",
      "auth.or": "or use email",
      "auth.continueWith": "Continue with {provider}",
      "auth.email.label": "Email",
      "auth.email.placeholder": "name@example.com",
      "auth.pw.label": "Password",
      "auth.pw.newLabel": "New password",
      "auth.pw.show": "Show password",
      "auth.pw.hide": "Hide password",
      "auth.pw.forgot": "Forgot password?",
      "auth.method.label": "Sign-in method",
      "auth.method.password": "Password",
      "auth.method.magic": "Email link",
      "auth.magic.hint": "We send a one-time sign-in link to this address. No password needed.",
      "auth.magic.submit": "Send sign-in link",
      "auth.signIn.h1": "Sign in",
      "auth.signIn.sub": "Pick up your saved repositories, collections and home.",
      "auth.signIn.toReturn": "Sign in to open {page}.",
      "auth.signIn.emailForm": "Sign in with email",
      "auth.signIn.submit": "Sign in",
      "auth.signIn.noAccount": "No account yet?",
      "auth.signIn.create": "Create one",
      "auth.signUp.h1": "Create an account",
      "auth.signUp.sub": "Save repositories, build collections and arrange a bento home of your own. Rankings and news need no account.",
      "auth.signUp.emailForm": "Create an account with email",
      "auth.signUp.submit": "Create account",
      "auth.signUp.have": "Already have an account?",
      "auth.signUp.signIn": "Sign in",
      "auth.terms.label": "I agree to the account Terms of Use and Privacy Policy.",
      "auth.terms.help": "Behavioural personalisation is a separate choice, asked later and off by default.",
      "auth.terms.read": "Read:",
      "auth.terms.tos": "Terms of Use",
      "auth.terms.privacy": "Privacy Policy",
      "auth.terms.err": "Agree to the account terms to continue.",
      "auth.doc.sample": "A sample summary for the design prototype, not a legal text.",
      "auth.tos.1": "One person per account; keep your password and API keys safe.",
      "auth.tos.2": "Every item links to its original; rights stay with the authors and sources.",
      "auth.tos.3": "API keys have daily limits and are not for copying the whole dataset.",
      "auth.tos.4": "You can delete your account at any time from your profile.",
      "auth.pp.1": "Your account stores your email, display name, how you sign in and what you choose yourself: topics, sources, saved repositories and collections.",
      "auth.pp.2": "What you open is recorded only if you separately opt in to personalisation.",
      "auth.pp.3": "Your AI key is encrypted server-side, never logged and never returned by the API.",
      "auth.pp.4": "The browser never receives sign-in tokens; sessions are kept server-side.",
      "auth.err.emailEmpty": "Enter your email.",
      "auth.err.emailFormat": "That email doesn't look right, for example name@example.com.",
      "auth.err.pwEmpty": "Enter your password.",
      "auth.err.pwLength": "Use at least 10 characters.",
      "auth.err.pwEmail": "The password can't contain the part of your email before the @.",
      "auth.err.pwCommon": "That password is too common. Try a longer phrase.",
      "auth.err.pwWeak": "That password is still weak. Add capitals, numbers or symbols, or use a longer phrase.",
      "auth.err.confirmEmpty": "Enter the new password again.",
      "auth.err.mismatch": "The two passwords don't match.",
      "auth.err.credTitle": "Email or password is incorrect",
      "auth.err.credText": "Check both, or reset your password by email.",
      "auth.rule.length": "At least 10 characters",
      "auth.rule.email": "Doesn't contain the part of your email before the @",
      "auth.rule.common": "Not a common password",
      "auth.meter.0": "Not entered",
      "auth.meter.1": "Weak",
      "auth.meter.2": "Fair",
      "auth.meter.3": "Good",
      "auth.meter.4": "Strong",
      "auth.meter.sr": "Password strength: {level}",
      "auth.handoff.going": "Redirecting to {provider}…",
      "auth.handoff.goingText": "You'll confirm the sign-in on {provider}'s page, then come back here.",
      "auth.handoff.back": "{provider} confirmed",
      "auth.handoff.backText": "Opening your session…",
      "auth.handoff.failed": "{provider} didn't confirm the sign-in",
      "auth.handoff.failedText": "You may have cancelled on {provider}'s page, or the confirmation expired. Nothing has changed.",
      "auth.handoff.retry": "Try again",
      "auth.handoff.useEmail": "Use email",
      "auth.handoff.proto": "No real redirect happens.",
      "auth.proto.h": "Reviewer shortcuts",
      "auth.proto.text": "Prototype only: enter directly with a role, or preview the failure state.",
      "auth.proto.textReset": "Prototype only: preview the screen for an expired reset link.",
      "auth.proto.member": "Enter as Member",
      "auth.proto.admin": "Enter as Admin",
      "auth.proto.fail": "Simulate a failed sign-in",
      "auth.proto.failHelp": "Applies to GitHub, Google and password.",
      "auth.mail.previewNote": "Email preview. Its button stands in for clicking the link.",
      "auth.mail.verifySubject": "Confirm your email for AriadnevFeed",
      "auth.mail.verifyText": "Press the button below to confirm your email and start setting up your home.",
      "auth.mail.verifyCta": "Confirm email",
      "auth.mail.magicSubject": "Your AriadnevFeed sign-in link",
      "auth.mail.magicText": "This link works once. If you didn't ask for it, ignore this email.",
      "auth.mail.magicCta": "Sign in",
      "auth.mail.resetSubject": "Reset your AriadnevFeed password",
      "auth.mail.resetText": "This link works once. If you didn't ask for it, your current password stays as it is.",
      "auth.mail.resetCta": "Set a new password",
      "auth.resend.label": "Resend email",
      "auth.resend.wait": "Resend in {s}",
      "auth.resend.done": "Sent again to {email}",
      "auth.resend.count": "Resent {n} of {max} times.",
      "auth.resend.max": "Resent {n} times. Check your spam folder, or use a different email.",
      "auth.check.h1": "Check your inbox",
      "auth.check.verifyText": "Open the link in the email we just sent to confirm your address and start setting up.",
      "auth.check.magicText": "Open the link in the email we just sent to sign in. No password needed.",
      "auth.check.sentTo": "Sent to",
      "auth.check.other": "Use a different email",
      "auth.check.tip": "Nothing after a few minutes? Check your spam or promotions folder.",
      "auth.check.signedIn": "You're already signed in.",
      "auth.check.noneTitle": "No email has been sent in this session",
      "auth.check.noneText": "Sign in with an email link, or create an account, to receive one.",
      "auth.forgot.h1": "Forgot password",
      "auth.forgot.sub": "Enter your account email. We'll send a link to set a new password.",
      "auth.forgot.submit": "Send reset link",
      "auth.forgot.sent": "If {email} has an account, a password reset link is on its way.",
      "auth.forgot.back": "Back to sign in",
      "auth.reset.h1": "Set a new password",
      "auth.reset.sub": "The new password replaces the old one as soon as you save it.",
      "auth.reset.confirm": "Repeat the new password",
      "auth.reset.submit": "Save new password",
      "auth.reset.doneTitle": "New password saved",
      "auth.reset.doneText": "Your other sessions have been signed out. Use the new password next time you sign in.",
      "auth.reset.expiredH1": "This reset link has expired",
      "auth.reset.expiredText": "Reset links work once and only for a limited time. Send a new one to continue.",
      "auth.reset.newLink": "Send a new link",
      "auth.reset.protoExpired": "Preview the expired-link state",
      "ob.progress": "Setup progress",
      "ob.stepOf": "Step {n} of {total}",
      "ob.done": "Done",
      "ob.step.interests": "Interests",
      "ob.step.sources": "Sources",
      "ob.step.layout": "Layout",
      "ob.step.consent": "Personalisation",
      "ob.skipAll": "Skip setup",
      "ob.skipStep": "Skip this step",
      "ob.back": "Back",
      "ob.next": "Continue",
      "ob.finishOff": "Finish without personalisation",
      "ob.finishOn": "Finish and turn on personalisation",
      "ob.skippedToast": "Default settings applied. Change them any time in Preferences.",
      "ob.doneToastOff": "Settings saved. Personalisation is off.",
      "ob.doneToastOn": "Settings saved and personalisation turned on.",
      "ob.interests.h1": "What are you into?",
      "ob.interests.sub": "Pick topics and programming languages; your home and digest put them first, whether or not you turn on personalisation in the last step. Picking nothing is fine too.",
      "ob.topics.h": "Topics",
      "ob.topics.help": "Your home and digest put stories on these topics first.",
      "ob.langs.h": "Programming languages",
      "ob.langs.help": "Your home puts repositories in these languages first.",
      "ob.preview.h": "You'll see",
      "ob.preview.none": "Nothing picked: your home shows every topic and every language.",
      "ob.preview.count": "{news} news items and {repos} repositories match today",
      "ob.sources.h1": "Which sources should you read?",
      "ob.sources.sub": "News always keeps its original language. Turn off the sources you don't want in your feed.",
      "ob.sources.vi": "Vietnamese sources",
      "ob.sources.en": "English sources",
      "ob.sources.all": "Select all",
      "ob.sources.none": "Clear all",
      "ob.sources.count": "{n} of {total} sources selected.",
      "ob.sources.off": "Turned off: {names}.",
      "ob.sources.empty": "No source selected, so your feed will be empty. Pick at least one or skip this step.",
      "ob.layout.h1": "Which layout to start with?",
      "ob.layout.sub": "Your home is a bento grid. Pick a starting layout; drag things around later as you like.",
      "ob.layout.note": "Every layout uses the same tiles; add or remove tiles at any time.",
      "ob.consent.h1": "Behavioural personalisation?",
      "ob.consent.sub": "This is a separate consent, not part of the account terms. What you just picked is always stored and applied; consent adds one thing only: recording what you open.",
      "ob.consent.off": "Not now, no personalisation",
      "ob.consent.offTail": "The default; turn it on any time under Privacy.",
      "ob.consent.on": "Turn on personalisation",
      "ob.consent.detailsH": "Exactly what happens",
      "ob.consent.keptH": "Always stored, whatever you choose",
      "ob.consent.what": "Recorded only with your consent",
      "ob.consent.why": "Used to",
      "ob.consent.withdrawH": "Withdrawing",
      "ob.consent.unaffectedH": "Not affected",
      "ob.consent.version": "Personalisation terms version {version}.",
      "ob.consent.read": "Read the terms",
      "ob.consent.termsTitle": "Personalisation terms, version {version}"
    }
  });
})();
