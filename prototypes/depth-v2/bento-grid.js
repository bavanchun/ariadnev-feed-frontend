/*
 * Bento grid engine shared by every prototype direction.
 * Drag to reorder, drag the corner to resize, remove and add tiles, and save the
 * layout. Styling is left to each direction: the engine only sets grid spans,
 * data attributes and a few structural classes.
 *
 * Usage:
 *   const grid = AVBento.mount(containerEl, {
 *     catalogue: AV.widgets,                 // [{id,w,h,minW,minH,phoneMinW?}]
 *     renderTile: function (id, bodyEl, size) {},   // fill bodyEl; size = {w,h,cols}
 *     tileLabel: function (id) { return "Title" },  // accessible name, read on every render
 *     labels: { move, resize, remove } | function () { return {...} }, // read on every render
 *     onChange: function (layout, info) {},  // after every user edit; info = { reason, id, previous }
 *     // Persistence: either a localStorage key ...
 *     storageKey: "av-proto-a-layout",
 *     // ... or explicit hooks (they win over storageKey):
 *     load: function () { return layoutOrNull }, save: function (layout) {}, clear: function () {},
 *     defaults: function () { return layout },   // optional, else the catalogue order and sizes
 *     reduceMotion: function () { return bool }, // optional, else prefers-reduced-motion
 *     focusFallback: function () {},             // optional: where focus goes when a removal leaves no tile at that index
 *     fitSingleColumn: true                      // optional: on a one-column grid tiles take their content's height
 *   });
 *   grid.setEditing(true|false); grid.isEditing();
 *   grid.reset({ silent });                 // back to defaults; onChange fires with reason "reset" unless silent
 *   grid.setLayout(layout, { silent, reason }); // apply a preset or undo a change
 *   grid.add(id); grid.remove(id); grid.hidden(); grid.layout(); grid.cols(); grid.isSingle();
 *   grid.repaint(id);                       // render one tile's body again (live data)
 *   grid.rerender(); grid.destroy();
 * Mounting again on the same container destroys the previous instance first.
 *
 * Column model: 12 columns at 900px and wider, 8 below that, 4 below 560px.
 * Layouts are stored in 12-column units. On the 4-column phone grid a tile is
 * either half width (2) or full width (4); it may sit at half width only when its
 * catalogue entry sets phoneMinW: 2, otherwise it spans the full row.
 *
 * One-column grid (fitSingleColumn): when every tile spans the full row, a tile no
 * longer spans its stored row count. renderTile still runs with the body sized to that
 * row count, so content decisions match the chosen height; the body is then released
 * and the tile shrinks to what was rendered. Resizing means nothing there, so the
 * container gets .is-single for the direction to hide the resize corner and size label.
 *
 * Classes it sets (style them in each direction):
 *   .bento                 container (display:grid is set by the engine)
 *   .bento.is-single       one-column grid with content-height tiles (fitSingleColumn)
 *   .bento.is-editing      edit mode on
 *   .bento-tile            each tile; [data-id], [data-w], [data-h]
 *   .bento-tile.is-dragging / .is-resizing / .is-drop-target
 *   .bento-body            content slot passed to renderTile
 *   .bento-handle          move button (visible in edit mode)
 *   .bento-resize          resize corner (visible in edit mode)
 *   .bento-remove          remove button (visible in edit mode)
 * Engine buttons carry data-focus-key="bento-<move|remove|resize>:<id>" so focus can be
 * restored after a rebuild.
 * CSS custom properties read by the engine: --bento-row (minimum row height, any length
 * unit; rows grow with their content), --bento-gap.
 *
 * Rendering: tiles are kept between edits. A move reorders the existing nodes, a resize
 * re-renders only that tile, add and remove touch only their own tile. Every tile is
 * rendered again only when the column count changes or rerender() is called.
 */
(function () {
  "use strict";

  const MAX_H = 6;

  function readStore(key) {
    try { return JSON.parse(localStorage.getItem(key) || "null"); } catch (e) { return null; }
  }
  function writeStore(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage blocked */ }
  }
  function clearStore(key) {
    try { localStorage.removeItem(key); } catch (e) { /* storage blocked */ }
  }
  // Motion comes from the page's tokens when it defines them (--dur-*, --ease-*).
  function tokenOr(name, fallback) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }
  function msOr(name, fallback) {
    const v = tokenOr(name, "");
    if (!v) return fallback;
    return v.indexOf("ms") > -1 ? parseFloat(v) : parseFloat(v) * 1000;
  }
  function copy(layout) {
    return (layout || []).map(function (t) { return { id: t.id, w: t.w, h: t.h }; });
  }

  function mount(container, opts) {
    if (container.__avBento) container.__avBento.destroy();

    const catalogue = opts.catalogue;
    const byId = {};
    catalogue.forEach(function (w) { byId[w.id] = w; });
    const defaults = function () {
      return copy(opts.defaults ? opts.defaults() : catalogue).filter(function (t) { return byId[t.id]; });
    };
    const reduceMotion = function () {
      if (opts.reduceMotion) return !!opts.reduceMotion();
      return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    };
    const labels = function () {
      const l = typeof opts.labels === "function" ? opts.labels() : opts.labels;
      return l || { move: "Move", resize: "Resize", remove: "Remove" };
    };
    function loadLayout() {
      const raw = opts.load ? opts.load() : (opts.storageKey ? readStore(opts.storageKey) : null);
      return Array.isArray(raw) ? sanitize(raw) : null;
    }
    function sanitize(list) {
      const seen = {};
      return copy(list).filter(function (t) {
        if (!t || !byId[t.id] || seen[t.id]) return false;
        seen[t.id] = true;
        const def = byId[t.id];
        t.w = Math.max(def.minW || 1, Math.min(12, Math.round(+t.w || def.w)));
        t.h = Math.max(def.minH || 1, Math.min(MAX_H, Math.round(+t.h || def.h)));
        return true;
      });
    }

    let layout = loadLayout() || defaults();
    let editing = false;
    let cols = 12;
    let single = false; // one-column grid whose tiles take their content's height
    let destroyed = false;
    let endGesture = null; // ends an in-flight drag or resize

    container.classList.add("bento");
    container.style.display = "grid";
    container.style.gridAutoFlow = "row dense";
    // Rows keep their minimum height and grow when text is enlarged or spaced out.
    container.style.gridAutoRows = "minmax(var(--bento-row, 88px), auto)";
    container.style.gap = "var(--bento-gap, 12px)";

    function computeCols() {
      const width = container.clientWidth;
      if (width < 560) return 4;
      if (width < 900) return 8;
      return 12;
    }

    function minWFor(def) {
      if (cols <= 4) return Math.min(cols, def.phoneMinW || cols);
      return Math.min(def.minW || 1, cols);
    }
    // Snap a span on the phone grid to half or full width.
    function snapPhone(w) { return w <= cols / 2 ? cols / 2 : cols; }

    function spanFor(tile) {
      const def = byId[tile.id];
      let w;
      if (cols === 12) w = tile.w;
      else {
        w = Math.round(tile.w * cols / 12);
        if (cols <= 4) w = snapPhone(w);
        w = Math.max(minWFor(def), w);
      }
      return { w: Math.min(w, cols), h: tile.h };
    }
    // Convert a span in current columns back to 12-column units.
    function toTwelve(w) { return cols === 12 ? w : Math.max(1, Math.min(12, Math.round(w * 12 / cols))); }

    // Resolve a length custom property (px, rem, calc ...) to pixels with an out-of-flow probe.
    function cssPx(name, fallback) {
      const probe = document.createElement("div");
      probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;width:0;height:var(" + name + ")";
      container.appendChild(probe);
      const v = probe.getBoundingClientRect().height;
      probe.remove();
      return v > 0 ? v : fallback;
    }
    function rowMetrics() {
      const row = cssPx("--bento-row", 88);
      const gap = cssPx("--bento-gap", 12);
      return { row: row, gap: gap, colW: (container.clientWidth - gap * (cols - 1)) / cols };
    }

    function persist() {
      if (opts.save) opts.save(copy(layout));
      else if (opts.storageKey) writeStore(opts.storageKey, layout);
    }
    function changed(info) {
      persist();
      if (opts.onChange) opts.onChange(copy(layout), info || {});
    }

    // FLIP: remember positions, mutate, then animate from old to new.
    function flip(mutate) {
      const tiles = Array.prototype.slice.call(container.children);
      const before = new Map(tiles.map(function (el) { return [el.dataset.id, el.getBoundingClientRect()]; }));
      mutate();
      if (reduceMotion()) return;
      Array.prototype.forEach.call(container.children, function (el) {
        const a = before.get(el.dataset.id);
        if (!a || el.classList.contains("is-dragging")) return;
        const b = el.getBoundingClientRect();
        const dx = a.left - b.left, dy = a.top - b.top;
        if (!dx && !dy) return;
        el.animate(
          [{ transform: "translate(" + dx + "px," + dy + "px)" }, { transform: "none" }],
          { duration: msOr("--dur-2", 240), easing: tokenOr("--ease-out", "cubic-bezier(0.2, 0.8, 0.2, 1)") }
        );
      });
    }

    function makeButton(cls, svg, key) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = cls;
      b.setAttribute("data-focus-key", key);
      b.innerHTML = svg;
      b.style.touchAction = "none"; // let touch drags reach the pointer handlers
      return b;
    }

    const SVG_MOVE = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><g fill="currentColor">' +
      '<circle cx="5" cy="4" r="1.3"/><circle cx="11" cy="4" r="1.3"/><circle cx="5" cy="8" r="1.3"/>' +
      '<circle cx="11" cy="8" r="1.3"/><circle cx="5" cy="12" r="1.3"/><circle cx="11" cy="12" r="1.3"/></g></svg>';
    const SVG_REMOVE = '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" focusable="false"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
    const SVG_RESIZE = '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" focusable="false"><path d="M14 6v8H6M14 14L8 8" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>';

    function indexOf(id) {
      for (let i = 0; i < layout.length; i++) if (layout[i].id === id) return i;
      return -1;
    }
    function tileOf(id) { const i = indexOf(id); return i < 0 ? null : layout[i]; }
    function tileEl(id) {
      for (let el = container.firstElementChild; el; el = el.nextElementSibling) if (el.dataset.id === id) return el;
      return null;
    }

    // A tile element with its controls; the body is filled by paint().
    function build(id) {
      const el = document.createElement("section");
      el.className = "bento-tile";
      el.dataset.id = id;
      const body = document.createElement("div");
      body.className = "bento-body";
      if (editing) body.setAttribute("inert", "");
      el.appendChild(body);
      const handle = makeButton("bento-handle", SVG_MOVE, "bento-move:" + id);
      const remove = makeButton("bento-remove", SVG_REMOVE, "bento-remove:" + id);
      const resize = makeButton("bento-resize", SVG_RESIZE, "bento-resize:" + id);
      [handle, remove, resize].forEach(function (b) { b.tabIndex = editing ? 0 : -1; el.appendChild(b); });
      handle.addEventListener("pointerdown", function (e) { startDrag(e, el); });
      resize.addEventListener("pointerdown", function (e) { const t = tileOf(id); if (t) startResize(e, el, t); });
      remove.addEventListener("click", function () { removeTile(id); });
      handle.addEventListener("keydown", function (e) { keyMove(e, id); });
      resize.addEventListener("keydown", function (e) { const t = tileOf(id); if (t) keyResize(e, t); });
      return el;
    }
    function name(el, tile, l) {
      const text = opts.tileLabel(tile.id);
      el.setAttribute("aria-label", text);
      [["bento-handle", l.move], ["bento-remove", l.remove], ["bento-resize", l.resize]].forEach(function (p) {
        const b = el.querySelector(":scope > ." + p[0]);
        b.setAttribute("aria-label", p[1] + ": " + text);
        b.title = p[1] + ": " + text;
      });
    }
    // Set the grid span; true when it differs from the span the body was last painted at.
    // A one-column grid keeps the stored height in data-h but lets the row fit the content.
    function applySpan(el, tile) {
      const span = spanFor(tile);
      el.dataset.w = span.w;
      el.dataset.h = span.h;
      el.style.gridColumn = "span " + span.w;
      el.style.gridRow = single ? "auto" : "span " + span.h;
      const key = span.w + "x" + span.h + (single ? "s" : "");
      const changedSpan = el.__bentoSpan !== key;
      el.__bentoSpan = key;
      return changedSpan;
    }
    function paint(el, tile) {
      const span = spanFor(tile);
      const body = el.querySelector(":scope > .bento-body");
      // Render against the chosen row count, then release the body to its content height.
      if (single) { const m = rowMetrics(); body.style.height = Math.round(span.h * m.row + (span.h - 1) * m.gap) + "px"; }
      try { opts.renderTile(tile.id, body, { w: span.w, h: span.h, cols: cols }); }
      finally { if (single) body.style.height = ""; }
    }
    // Move a tile node; moveBefore keeps focus and state where the browser has it.
    function put(el, ref) {
      if (el.isConnected && typeof container.moveBefore === "function") {
        try { container.moveBefore(el, ref); return; } catch (err) { /* fall back to a plain insert */ }
      }
      container.insertBefore(el, ref);
    }

    // Bring the DOM in line with the layout, reusing tile nodes. Only new tiles, tiles whose
    // span changed and, when `full` is set or the column count changed, every tile is painted.
    function sync(full) {
      if (destroyed) return;
      const nextCols = computeCols();
      if (nextCols !== cols) full = true;
      cols = nextCols;
      const nextSingle = !!opts.fitSingleColumn && cols <= 4 && layout.every(function (t) { return spanFor(t).w >= cols; });
      if (nextSingle !== single) full = true;
      single = nextSingle;
      container.classList.toggle("is-single", single);
      container.style.gridTemplateColumns = "repeat(" + cols + ", minmax(0, 1fr))";
      const l = labels();
      const keep = {};
      Array.prototype.slice.call(container.children).forEach(function (el) {
        if (el.classList.contains("bento-tile") && indexOf(el.dataset.id) >= 0 && !keep[el.dataset.id]) keep[el.dataset.id] = el;
        else el.remove();
      });
      const todo = [];
      let cursor = container.firstElementChild;
      layout.forEach(function (tile) {
        let el = keep[tile.id];
        const fresh = !el;
        if (fresh) el = build(tile.id);
        name(el, tile, l);
        const resized = applySpan(el, tile);
        if (el === cursor) cursor = cursor.nextElementSibling;
        else put(el, cursor);
        if (fresh || resized || full) todo.push([el, tile]);
      });
      todo.forEach(function (p) { paint(p[0], p[1]); });
    }
    function render() { sync(true); }

    function move(id, to) {
      const from = indexOf(id);
      if (from < 0 || to === from || to < 0 || to >= layout.length) return false;
      flip(function () {
        const item = layout.splice(from, 1)[0];
        layout.splice(to, 0, item);
        sync(false);
      });
      return true;
    }

    function startDrag(e, el) {
      if (!editing || e.button > 0 || endGesture) return;
      e.preventDefault();
      const id = el.dataset.id;
      const pointerId = e.pointerId;
      const startX = e.clientX, startY = e.clientY;
      const previous = copy(layout);
      const startScroll = window.scrollY;
      let lastX = startX, lastY = startY, raf = 0, active = true;
      el.classList.add("is-dragging");
      try { e.currentTarget.setPointerCapture(pointerId); } catch (err) { /* capture unsupported */ }
      let target = null;

      function clearTargets() {
        container.querySelectorAll(".is-drop-target").forEach(function (n) { n.classList.remove("is-drop-target"); });
      }
      // Near the top or bottom of the viewport the page scrolls, so a tile can be dragged to a
      // spot that starts off screen (phones show about one tile at a time).
      function edgeDir() {
        const vh = window.innerHeight;
        return lastY < 96 ? -1 : lastY > vh - 120 ? 1 : 0;
      }
      function autoScroll() {
        if (raf || !edgeDir()) return;
        raf = requestAnimationFrame(function step() {
          raf = 0;
          const dir = edgeDir();
          if (!active || !dir) return;
          const before = window.scrollY;
          window.scrollBy(0, dir * 12);
          if (window.scrollY === before) return;
          place();
          raf = requestAnimationFrame(step);
        });
      }
      function onMove(ev) {
        if (ev.pointerId !== pointerId) return; // a second finger never takes over the drag
        lastX = ev.clientX; lastY = ev.clientY;
        place();
        autoScroll();
      }
      function place() {
        const dragged = tileEl(id);
        if (!dragged) return;
        dragged.style.transform = "translate(" + (lastX - startX) + "px," + (lastY - startY + window.scrollY - startScroll) + "px)";
        dragged.style.pointerEvents = "none";
        // The dragged tile sits under the pointer (its handle stays hit-testable), so look
        // through every layer for the first tile that is not the one being dragged.
        const hits = document.elementsFromPoint ? document.elementsFromPoint(lastX, lastY) : [document.elementFromPoint(lastX, lastY)];
        let over = null;
        for (let i = 0; i < hits.length && !over; i++) {
          const t = hits[i] && hits[i].closest ? hits[i].closest(".bento-tile") : null;
          if (t && t !== dragged && t.parentNode === container) over = t;
        }
        clearTargets();
        if (over) {
          over.classList.add("is-drop-target");
          target = over.dataset.id;
        } else target = null;
      }
      function finish(commit) {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onCancel);
        window.removeEventListener("blur", onCancel);
        endGesture = null;
        active = false;
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        const dragged = tileEl(id);
        if (dragged) { dragged.style.transform = ""; dragged.style.pointerEvents = ""; dragged.classList.remove("is-dragging"); }
        if (commit && target && move(id, indexOf(target))) changed({ reason: "move", id: id, previous: previous });
        clearTargets();
      }
      function onUp(ev) { if (ev.pointerId === pointerId) finish(true); }
      function onCancel() { finish(false); }
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onCancel);
      window.addEventListener("blur", onCancel);
      endGesture = onCancel;
    }

    function startResize(e, el, tile) {
      if (!editing || e.button > 0 || endGesture) return;
      e.preventDefault();
      const def = byId[tile.id];
      const m = rowMetrics();
      const pointerId = e.pointerId;
      const startX = e.clientX, startY = e.clientY;
      const span = spanFor(tile);
      const startW = span.w, startH = span.h;
      const previous = copy(layout);
      el.classList.add("is-resizing");
      try { e.currentTarget.setPointerCapture(pointerId); } catch (err) { /* capture unsupported */ }

      function onMove(ev) {
        if (ev.pointerId !== pointerId) return;
        const dw = Math.round((ev.clientX - startX) / (m.colW + m.gap));
        const dh = Math.round((ev.clientY - startY) / (m.row + m.gap));
        let w = Math.max(minWFor(def), Math.min(cols, startW + dw));
        if (cols <= 4) w = snapPhone(w);
        const h = Math.max(def.minH || 1, Math.min(MAX_H, startH + dh));
        if (w !== +el.dataset.w || h !== +el.dataset.h) {
          el.dataset.w = w; el.dataset.h = h;
          el.style.gridColumn = "span " + w;
          el.style.gridRow = "span " + h;
        }
      }
      function finish(commit) {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onCancel);
        window.removeEventListener("blur", onCancel);
        endGesture = null;
        el.classList.remove("is-resizing");
        const w = +el.dataset.w, h = +el.dataset.h;
        if (commit && (w !== startW || h !== startH)) {
          // Store in 12-column units so the layout survives narrower screens.
          tile.w = toTwelve(w);
          tile.h = h;
          flip(function () { sync(false); });
          changed({ reason: "resize", id: tile.id, previous: previous });
        } else {
          el.dataset.w = startW; el.dataset.h = startH;
          el.style.gridColumn = "span " + startW;
          el.style.gridRow = "span " + startH;
        }
      }
      function onUp(ev) { if (ev.pointerId === pointerId) finish(true); }
      function onCancel() { finish(false); }
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onCancel);
      window.addEventListener("blur", onCancel);
      endGesture = onCancel;
    }

    function focusControl(id, cls) {
      const tile = tileEl(id);
      const el = tile && tile.querySelector(":scope > ." + cls);
      if (el && document.activeElement !== el) el.focus({ preventScroll: true });
      if (el) el.scrollIntoView({ block: "nearest" });
    }

    function keyMove(e, id) {
      const i = indexOf(id);
      let to = null;
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") to = i - 1;
      else if (e.key === "ArrowRight" || e.key === "ArrowDown") to = i + 1;
      else if (e.key === "Home") to = 0;
      else if (e.key === "End") to = layout.length - 1;
      if (to == null) return;
      e.preventDefault();
      const previous = copy(layout);
      if (move(id, to)) changed({ reason: "move", id: id, previous: previous });
      focusControl(id, "bento-handle");
    }

    function keyResize(e, tile) {
      const def = byId[tile.id];
      const span = spanFor(tile);
      const step = cols <= 4 ? cols / 2 : 1;
      let w = span.w, h = span.h;
      if (e.key === "ArrowRight") w = Math.min(cols, w + step);
      else if (e.key === "ArrowLeft") w = Math.max(minWFor(def), w - step);
      else if (e.key === "ArrowDown") h = Math.min(MAX_H, h + 1);
      else if (e.key === "ArrowUp") h = Math.max(def.minH || 1, h - 1);
      else return;
      e.preventDefault();
      if (w === span.w && h === span.h) return;
      const previous = copy(layout);
      tile.w = w === span.w ? tile.w : toTwelve(w);
      tile.h = h;
      flip(function () { sync(false); });
      changed({ reason: "resize", id: tile.id, previous: previous });
      focusControl(tile.id, "bento-resize");
    }

    // After a removal, focus the remove button of the tile now at the same index, or the
    // page's fallback (its Add button) when no tile is left there.
    function focusAt(index) {
      const next = layout[index];
      if (editing && next) focusControl(next.id, "bento-remove");
      else if (opts.focusFallback) opts.focusFallback();
    }

    function removeTile(id) {
      const at = indexOf(id);
      if (at < 0) return;
      const previous = copy(layout);
      const el = tileEl(id);
      let done = false;
      const finish = function () {
        if (done || destroyed) return;
        done = true;
        const a = document.activeElement;
        const hadFocus = !a || a === document.body || (el && el.contains(a));
        flip(function () { layout = layout.filter(function (t) { return t.id !== id; }); sync(false); });
        if (hadFocus) focusAt(at);
        changed({ reason: "remove", id: id, previous: previous, index: at });
      };
      if (el && !reduceMotion()) {
        // Commit on a timer, not onfinish: throttled frames must never block the removal.
        el.animate([{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(0.94)" }],
          { duration: msOr("--dur-1", 160), easing: tokenOr("--ease-in", "cubic-bezier(0.4, 0, 1, 1)"), fill: "forwards" });
        setTimeout(finish, msOr("--dur-1", 160) + 10);
      } else finish();
    }

    function add(id) {
      if (!byId[id] || indexOf(id) >= 0) return;
      const previous = copy(layout);
      flip(function () { layout.push({ id: id, w: byId[id].w, h: byId[id].h }); sync(false); });
      const el = tileEl(id);
      if (el && !reduceMotion()) {
        el.animate([{ opacity: 0, transform: "scale(0.96)" }, { opacity: 1, transform: "scale(1)" }],
          { duration: msOr("--dur-2", 220), easing: tokenOr("--ease-out", "cubic-bezier(0.2, 0.8, 0.2, 1)") });
      }
      changed({ reason: "add", id: id, previous: previous });
    }

    function setLayout(next, o) {
      o = o || {};
      const previous = copy(layout);
      flip(function () { layout = sanitize(next || []); sync(false); });
      if (o.silent) persist(); else changed({ reason: o.reason || "set", previous: previous });
    }

    let lastCols = null;
    const ro = window.ResizeObserver ? new ResizeObserver(function () {
      const c = computeCols();
      if (c !== lastCols) { lastCols = c; render(); }
    }) : null;
    if (ro) ro.observe(container);
    render();
    lastCols = cols;

    const api = {
      setEditing: function (on) {
        editing = !!on;
        if (!editing && endGesture) endGesture();
        container.classList.toggle("is-editing", editing);
        container.querySelectorAll(".bento-handle,.bento-resize,.bento-remove")
          .forEach(function (b) { b.tabIndex = editing ? 0 : -1; });
        container.querySelectorAll(".bento-body").forEach(function (b) {
          if (editing) b.setAttribute("inert", ""); else b.removeAttribute("inert");
        });
      },
      isEditing: function () { return editing; },
      reset: function (o) {
        o = o || {};
        const previous = copy(layout);
        if (opts.clear) opts.clear(); else if (opts.storageKey && !opts.save) clearStore(opts.storageKey);
        flip(function () { layout = defaults(); sync(false); });
        if (!o.silent && opts.onChange) opts.onChange(copy(layout), { reason: "reset", previous: previous });
      },
      setLayout: setLayout,
      hidden: function () { return catalogue.filter(function (w) { return indexOf(w.id) < 0; }).map(function (w) { return w.id; }); },
      add: add,
      remove: removeTile,
      rerender: render,
      repaint: function (id) {
        const tile = tileOf(id), el = tileEl(id);
        if (tile && el && !destroyed) paint(el, tile);
      },
      cols: function () { return cols; },
      isSingle: function () { return single; },
      destroy: function () {
        if (destroyed) return;
        if (endGesture) endGesture();
        destroyed = true;
        if (ro) ro.disconnect();
        container.replaceChildren();
        container.classList.remove("bento", "is-editing", "is-single");
        ["display", "gridAutoFlow", "gridAutoRows", "gap", "gridTemplateColumns"].forEach(function (p) { container.style[p] = ""; });
        if (container.__avBento === api) delete container.__avBento;
      },
      layout: function () { return copy(layout); }
    };
    container.__avBento = api;
    return api;
  }

  window.AVBento = { mount: mount };
})();
