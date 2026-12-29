/*! tui.css v0.1.3 | MIT | Generated from src/. Do not edit */
(() => {

  // src/anchor.js
  function anchor(doc, hash) {
    const id = hash.slice(1);
    if (!id)
      return null;
    let decoded = id;
    try {
      decoded = decodeURIComponent(id);
    } catch {}
    return doc.getElementById(id) ?? doc.getElementById(decoded);
  }
  function locate(view, match, y = 0, pane = null) {
    if (view.kind === "box" && match(view.node))
      return { pane, y };
    const inner = view.kind === "scroll" ? view : pane;
    for (const k of view.kids ?? []) {
      const found = locate(k.view, match, (view.kind === "scroll" ? 0 : y) + k.y, inner);
      if (found)
        return found;
    }
  }
  var locateElement = (view, target) => locate(view, (n) => n === target || target.contains(n));

  // src/cells.js
  var WIDE = /\p{Emoji_Presentation}|[\u1100-\u115f\u2e80-\u303e\u3041-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6]/u;
  var ICON = /[\ue000-\ue09f\ue0d8-\uf8ff\u{f0000}-\u{f2fff}]/u;
  var SAFE = /[\x20-\x7e\u3131-\u318e\uac00-\ud7a3\u2500-\u259f\ue0a0-\ue0d7]/;
  var segmenter = new Intl.Segmenter;
  var glyphs = (s) => /^[\x20-\x7e]*$/.test(s) ? [...s] : [...segmenter.segment(s)].map((g) => g.segment);
  var gw = (g) => WIDE.test(g) || ICON.test(g) || g.includes("️") ? 2 : 1;
  var width = (s) => glyphs(s).reduce((n, g) => n + gw(g), 0);
  var rowWidth = (row) => row.reduce((n, s) => n + width(s.t), 0);
  var natural = (segs) => Math.max(0, ...wrap(segs, Infinity).map(rowWidth));
  function wrap(segs, max) {
    const rows = [[]];
    let used = 0, word = [], wordW = 0, space = null;
    const push = (g, s) => {
      const row = rows.at(-1), last = row.at(-1);
      if (last?.key === s)
        last.t += g;
      else
        row.push({ ...s, t: g, key: s });
      used += gw(g);
    };
    const newline = () => {
      rows.push([]);
      used = 0;
    };
    const flush = () => {
      if (!word.length)
        return;
      if (used && used + (space ? 1 : 0) + wordW > max)
        newline();
      else if (space && used)
        push(" ", space);
      for (const [g, s] of word) {
        if (used && used + gw(g) > max)
          newline();
        push(g, s);
      }
      word = [];
      wordW = 0;
      space = null;
    };
    for (const s of segs) {
      if (s.br) {
        flush();
        newline();
        space = null;
        continue;
      }
      if (s.nb)
        flush();
      for (const g of glyphs(s.nb && width(s.t) > max ? cut(s.t, max) : s.t)) {
        if (!s.nb && /\s/.test(g) && g !== " ") {
          flush();
          space ??= s;
        } else {
          word.push([g, s]);
          wordW += gw(g);
        }
      }
      if (s.nb)
        flush();
    }
    flush();
    return rows;
  }
  function hardWrap(line, max) {
    const out = [""];
    let n = 0;
    for (const g of glyphs(line)) {
      if (n && n + gw(g) > max) {
        out.push("");
        n = 0;
      }
      out[out.length - 1] += g;
      n += gw(g);
    }
    return out;
  }
  function cut(s, max) {
    if (width(s) <= max)
      return s;
    let out = "", n = 0;
    for (const g of glyphs(s)) {
      if (n + gw(g) > max - 1)
        break;
      out += g;
      n += gw(g);
    }
    return out + "…";
  }
  function cutRow(row, max) {
    if (rowWidth(row) <= max)
      return row;
    const out = [];
    let left = max;
    for (const s of row) {
      const w = width(s.t);
      if (w < left) {
        out.push(s);
        left -= w;
      } else {
        out.push({ ...s, t: cut(s.t + " ", left) });
        break;
      }
    }
    return out;
  }
  function pad(row, w, align) {
    const free = Math.max(0, w - rowWidth(row)), left = align === "right" ? free : align === "center" ? free >> 1 : 0;
    return [{ t: " ".repeat(left) }, ...row, { t: " ".repeat(free - left) }].filter((s) => s.t);
  }

  // src/style.js
  var TIERS = { sm: 60, md: 90, lg: 130 };
  var TONES = "hi|dim|line|accent|link|code|ok|warn|err";
  var SIDES = { "": "trbl", x: "lr", y: "tb", t: "t", r: "r", b: "b", l: "l" };
  function apply(s, name) {
    let m;
    if (m = name.match(/^([pm])([xytrbl]?)-(\d+|auto)$/))
      for (const side of SIDES[m[2]])
        s[m[1] + side] = m[3] === "auto" ? "auto" : +m[3];
    else if (m = name.match(/^w-(?:(\d+)\/(\d+)|full)$/)) {
      s.ratio = m[1] ? m[1] / m[2] : 1;
      s.w = undefined;
    } else if (m = name.match(/^(w|h|gap|max-w|measure)-(\d+)$/)) {
      s[m[1]] = +m[2];
      if (m[1] === "w")
        s.ratio = undefined;
    } else if (m = name.match(/^grow(-0)?$/))
      s.grow = !m[1];
    else if (m = name.match(new RegExp(`^text-(${TONES})$`)))
      s.c.push("t-" + m[1]);
    else if (m = name.match(/^text-(left|center|right)$/))
      s.align = m[1];
    else if (m = name.match(new RegExp(`^border-(${TONES})$`)))
      s.border = "t-" + m[1];
    else if (m = name.match(/^bg-(sel|accent)$/))
      s.bg = "b-" + m[1];
    else if (/^(bold|italic)$/.test(name))
      s.c.push("t-" + name);
    else if (name === "hidden")
      s.hidden = true;
    else if (name === "block" || name === "row") {
      s.hidden = false;
      s.row = name === "row";
    } else if (/^(panel|scroll|prose|item|wide)$/.test(name))
      s[name] = true;
  }
  function styleOf(ctx, node) {
    let s = ctx.styles.get(node);
    if (s)
      return s;
    s = { pt: 0, pr: 0, pb: 0, pl: 0, mt: 0, mr: 0, mb: 0, ml: 0, c: [], hidden: node.hidden };
    if (node.tagName === "PRE")
      Object.assign(s, { panel: true, pl: 1, pr: 1 });
    if (node.tagName === "BLOCKQUOTE")
      s.pl = 2;
    const names = [...node.classList];
    for (const n of names)
      if (!n.includes(":"))
        apply(s, n);
    for (const [tier, min] of Object.entries(TIERS))
      if (ctx.cols >= min) {
        for (const n of names)
          if (n.startsWith(tier + ":"))
            apply(s, n.slice(tier.length + 1));
      }
    ctx.styles.set(node, s);
    return s;
  }

  // src/inline.js
  var TEXT = 3;
  var ELEMENT = 1;
  var SKIP = "script,style,template,link,meta,title,noscript,datalist";
  var isActive = (n) => n.classList.contains("active") || n.matches("[aria-current]:not([aria-current=false]),[aria-selected=true],[aria-pressed=true]");
  var join = (...c) => c.flat().filter(Boolean).join(" ");
  var INLINE = { CODE: "t-code", STRONG: "t-bold t-hi", B: "t-bold t-hi", EM: "t-italic", I: "t-italic", DEL: "t-del", S: "t-del", SUP: "t-sup", SUB: "t-sub", MARK: "b-accent" };
  function inline(ctx, node, st = {}) {
    if (node.nodeType === TEXT)
      return [{ ...st, t: node.data }];
    if (node.nodeType !== ELEMENT || node.matches(SKIP))
      return [];
    const s = styleOf(ctx, node);
    if (s.hidden)
      return [];
    const next = { ...st, c: join(st.c, INLINE[node.tagName], s.c) };
    const label = () => node.textContent.trim().replace(/\s+/g, " ");
    switch (node.tagName) {
      case "BR":
        return [{ t: "", br: true }];
      case "KBD":
        return [{ ...next, t: `[${label()}]`, nb: true }];
      case "SELECT":
        return [{ t: " ".repeat(s.w ?? Math.max(4, ...[...node.options].map((o) => width(o.text)))), nb: true, field: node }, { t: "▾", c: "t-dim" }];
      case "INPUT":
        if (node.type === "checkbox")
          return [{ ...next, t: node.checked ? "[x]" : "[ ]", nb: true, src: node, actor: "toggle" }];
        if (node.type === "radio")
          return [{ ...next, t: node.checked ? "(•)" : "( )", nb: true, src: node, actor: "toggle" }];
        if (node.type === "hidden")
          return [];
        return [{ t: " ".repeat(s.w ?? node.size), nb: true, field: node }];
      case "PROGRESS":
        return [{ ...next, t: gauge(node, s.w ?? 20), nb: true }];
    }
    if (node.classList.contains("badge"))
      return [{ ...next, t: ` ${label()} `, nb: true, c: join(next.c, "badge") }];
    if (node.classList.contains("btn"))
      return [{ t: ` ${label()} `, nb: true, src: node, actor: join("btn", isActive(node) && "active", next.c) }];
    if (node.matches("a[href],button"))
      Object.assign(next, { src: node, actor: "t-link" });
    for (const p of ["color", "background-color", "font-weight", "font-style", "text-decoration-line"]) {
      const v = node.style.getPropertyValue(p);
      if (v)
        next.css = `${next.css ?? ""}${p}:${v};`;
    }
    return [...node.childNodes].flatMap((n) => inline(ctx, n, next));
  }
  function gauge(node, w) {
    const rate = node.max ? Math.min(1, node.value / node.max) : 0;
    const bar = Math.max(1, w - 5), on = Math.round(bar * rate);
    return "█".repeat(on) + "░".repeat(bar - on) + `${Math.round(rate * 100)}%`.padStart(5);
  }

  // src/layout.js
  var BLOCK = "address,article,aside,blockquote,details,dd,div,dl,dt,fieldset,figcaption,figure,footer,form,h1,h2,h3,h4,h5,h6,header,hr,img,li,main,nav,ol,p,pre,section,table,textarea,ul,tui-live";
  var LIVE = "iframe,video,audio,canvas,svg,object,embed,.live";
  var isBlock = (ctx, n) => {
    if (n.nodeType !== ELEMENT)
      return false;
    const s = styleOf(ctx, n);
    return n.matches(BLOCK) || s.row || s.panel || s.item || !!n.querySelector("img,tui-live");
  };
  var place = (view) => ({ view, x: 0, y: 0, w: view.w, h: view.h });
  var textBox = (rows, w, align) => place({ kind: "text", rows: align ? rows.map((r) => pad(r, w, align)) : rows, w, h: rows.length });
  var column = (ch, x, y, h, c) => ({ x, y, view: { kind: "column", ch, w: 1, h, c } });
  var fill = (boxes, h) => ({ boxes, h });
  function units(ctx, node, st, except) {
    const out = [];
    let run = [];
    const flush = () => {
      if (run.some((s) => s.t.trim() || s.nb))
        out.push({ segs: run });
      run = [];
    };
    for (const n of node.childNodes) {
      if (n === except)
        continue;
      if (isBlock(ctx, n)) {
        flush();
        if (!n.matches(SKIP) && !styleOf(ctx, n).hidden)
          out.push({ node: n });
      } else
        run.push(...inline(ctx, n, st));
    }
    flush();
    return out;
  }
  function naturalWidth(ctx, node) {
    if (!isBlock(ctx, node))
      return natural(inline(ctx, node));
    const s = styleOf(ctx, node);
    if (s.w != null)
      return s.w;
    if (node.matches("img,tui-live,hr,textarea"))
      return Infinity;
    const widths = units(ctx, node, {}).map((u) => u.segs ? natural(u.segs) : naturalWidth(ctx, u.node));
    const inner = s.row ? widths.reduce((a, b) => a + b, 0) + (s.gap ?? 0) * Math.max(0, widths.length - 1) : Math.max(0, ...widths);
    return inner + s.pl + s.pr + (s.panel ? 2 : 0);
  }
  function box(ctx, node, w, h, st = {}, sized = false) {
    const s = styleOf(ctx, node), b = s.panel ? 1 : 0;
    const ml = s.ml === "auto" ? 0 : s.ml, mr = s.mr === "auto" ? 0 : s.mr;
    const room = Math.max(1, w - ml - mr);
    const W = sized ? room : Math.min(room, s["max-w"] ?? Infinity, s.w ?? (s.ratio ? Math.floor(room * s.ratio) : room));
    const x = s.ml === "auto" ? s.mr === "auto" ? w - W >> 1 : w - mr - W : ml;
    const edge = 2 * b + s.pt + s.pb;
    const given = h != null ? h - s.mt - s.mb : s.h;
    const iw = Math.max(1, W - 2 * b - s.pl - s.pr), ih = given != null ? Math.max(0, given - edge) : undefined;
    const inner = content(ctx, node, s, iw, ih, { ...st, c: join(st.c, s.c) });
    const H = (ih ?? inner.h) + edge;
    const actor = node.matches("a[href],button") && node.classList.contains("item") ? node : undefined;
    const kids = b ? border(node, s, W, H) : [];
    if (node.tagName === "BLOCKQUOTE")
      kids.push(column("│", b, b, H - 2 * b, ""));
    if (s.scroll && ih != null)
      kids.push({ x: b, y: b, view: {
        kind: "scroll",
        node,
        w: W - 2 * b,
        h: H - 2 * b,
        total: inner.h + s.pt + s.pb,
        bar: !!b,
        kids: inner.boxes.map((k) => ({ x: s.pl + k.x, y: s.pt + k.y, view: k.view }))
      } });
    else
      for (const k of inner.boxes)
        kids.push({ x: b + s.pl + k.x, y: b + s.pt + k.y, view: k.view });
    const view = { kind: "box", node, actor, w: W, h: H, c: join("box", actor && "item", s.bg, isActive(node) && "active"), kids };
    return { view, x, y: s.mt, w: W, h: H + s.mt + s.mb };
  }
  function border(node, s, W, H) {
    const line = s.border ?? "t-line";
    const title = node.dataset.title ?? (node.tagName === "PRE" ? node.firstElementChild?.className.match(/language-(\S+)/)?.[1] : "");
    const name = title && W > 8 ? cut(title, W - 6) : "";
    const top = name ? [{ t: "╭─ ", c: line }, { t: name, c: s.border ?? "t-dim" }, { t: ` ${"─".repeat(W - 5 - width(name))}╮`, c: line }] : [{ t: `╭${"─".repeat(Math.max(0, W - 2))}╮`, c: line }];
    return [
      { x: 0, y: 0, view: textBox([top], W).view },
      { x: 0, y: H - 1, view: textBox([[{ t: `╰${"─".repeat(Math.max(0, W - 2))}╯`, c: line }]], W).view },
      column("│", 0, 1, H - 2, line),
      column("│", W - 1, 1, H - 2, line)
    ];
  }
  function content(ctx, node, s, w, h, st) {
    const text = (rows, align = s.align) => fill([textBox(rows, w, align)], rows.length);
    if (s.item) {
      const end = [...node.children].find((n) => n.classList.contains("end"));
      const tail = end ? inline(ctx, end, st) : [], tailW = end ? natural(tail) : 0;
      const line = [...node.childNodes].filter((n) => n !== end).flatMap((n) => inline(ctx, n, st));
      const row = cutRow(wrap(line, Infinity)[0], w - (tailW ? tailW + 2 : 0));
      return text([tailW ? [...pad(row, w - tailW), ...wrap(tail, Infinity)[0]] : row], null);
    }
    switch (node.tagName) {
      case "HR":
        return text([[{ t: "─".repeat(w), c: "t-line" }]]);
      case "H1":
      case "H2":
      case "H3":
      case "H4":
      case "H5":
      case "H6": {
        const mark = "#".repeat(+node.tagName[1]) + " ";
        const rows = wrap([...node.childNodes].flatMap((n) => inline(ctx, n, { ...st, c: join("t-accent t-bold", st.c) })), w - mark.length);
        return text(rows.map((r, i) => [{ t: i ? " ".repeat(mark.length) : mark, c: "t-dim" }, ...r]));
      }
      case "PRE":
        return text(node.textContent.replace(/\n$/, "").replaceAll("\t", "    ").split(`
`).flatMap((l) => hardWrap(l, w)).map((t) => [{ t, c: "t-code" }]));
      case "TABLE":
        return text(table(ctx, node, w, st), null);
      case "IMG":
        return photo(ctx, node, w);
      case "TUI-LIVE": {
        const rows = ctx.live(node.live, w);
        return fill([place({ kind: "live", node: node.live, w, h: rows })], rows);
      }
      case "TEXTAREA": {
        const rows = h ?? +node.rows;
        return fill([place({ kind: "field", node, w, h: rows })], rows);
      }
      case "UL":
      case "OL":
        return list(ctx, node, s, w, st);
      case "DETAILS":
        return details(ctx, node, w, st);
    }
    return s.row ? hstack(ctx, node, s, w, h, st) : vstack(ctx, units(ctx, node, st), s, w, h, st);
  }
  function vstack(ctx, list, s, w, h, st) {
    const gap = s.gap ?? (s.prose ? 1 : 0);
    const fit = (u) => u.node && styleOf(ctx, u.node).wide ? w : Math.min(w, s.measure ?? w);
    const make = (u, height) => u.segs ? textBox(wrap(u.segs, fit(u)), fit(u), s.align) : box(ctx, u.node, fit(u), height, st);
    const grows = (u) => h != null && u.node && styleOf(ctx, u.node).grow;
    const boxes = list.map((u) => grows(u) ? null : make(u));
    const flexible = list.filter(grows).length;
    if (flexible) {
      let free = h - boxes.reduce((n, b) => n + (b?.h ?? 0), 0) - gap * (list.length - 1), left = flexible;
      list.forEach((u, i) => {
        if (boxes[i])
          return;
        const part = Math.max(1, Math.floor(free / left--));
        free -= part;
        boxes[i] = make(u, part);
      });
    }
    let y = 0;
    for (const b of boxes) {
      b.y += y;
      y += b.h + gap;
    }
    return fill(boxes, Math.max(0, y - gap));
  }
  function hstack(ctx, node, s, w, h, st) {
    const gap = s.gap ?? 0;
    const kids = [...node.childNodes].flatMap((n) => {
      if (n.nodeType === TEXT)
        return n.data.trim() ? [{ segs: [{ ...st, t: n.data.trim() }], s: { ml: 0, mr: 0 } }] : [];
      if (n.nodeType !== ELEMENT || n.matches(SKIP) || styleOf(ctx, n).hidden)
        return [];
      return [{ node: n, s: styleOf(ctx, n), block: isBlock(ctx, n) }];
    });
    const num = (v) => v === "auto" ? 0 : v;
    for (const k of kids) {
      const own = k.segs ? natural(k.segs) : k.s.ratio === 1 ? w : k.s.ratio ? Math.floor((w - gap * (kids.length - 1)) * k.s.ratio) : k.s.w ?? (k.s.grow ? 0 : naturalWidth(ctx, k.node));
      k.w = Math.min(w, own + num(k.s.ml) + num(k.s.mr));
    }
    const lines = [[]];
    let used = 0;
    for (const k of kids) {
      const need = Math.max(k.w, k.s.grow ? 1 : 0) + (lines.at(-1).length ? gap : 0);
      if (lines.at(-1).length && used + need > w) {
        lines.push([]);
        used = 0;
      }
      lines.at(-1).push(k);
      used += need;
    }
    const boxes = [];
    let y = 0;
    for (const line of lines) {
      let free = w - line.reduce((n, k) => n + k.w, 0) - gap * (line.length - 1);
      let growing = line.filter((k) => k.s.grow).length;
      for (const k of line)
        if (k.s.grow) {
          const part = Math.floor(free / growing--);
          k.w += part;
          free -= part;
        }
      const height = lines.length === 1 ? h : undefined;
      const make = (k, tall) => {
        if (k.block)
          return box(ctx, k.node, k.w, tall, st, true);
        let segs = k.segs ?? inline(ctx, k.node, st);
        if (k.s.grow)
          segs = segs.map((g) => g.field || k.node.matches("progress") ? { ...g, t: g.field ? " ".repeat(k.w) : gauge(k.node, k.w) } : g);
        return textBox(wrap(segs, k.w), k.w, k.s.align);
      };
      let made = line.map((k) => make(k, k.block ? height : undefined));
      const tall = Math.max(0, ...made.map((b) => b.h));
      if (height == null)
        made = made.map((b, i) => line[i].s.panel && b.h < tall ? make(line[i], tall) : b);
      let x = 0;
      line.forEach((k, i) => {
        if (k.s.ml === "auto") {
          x += free;
          free = 0;
        }
        if (!k.block)
          made[i].x += num(k.s.ml);
        made[i].x += x;
        made[i].y += y;
        x += k.w + gap;
        boxes.push(made[i]);
      });
      y += height ?? tall;
    }
    return fill(boxes, y);
  }
  function list(ctx, node, s, w, st) {
    const boxes = [];
    let y = 0, n = node.start ?? 1;
    for (const li of node.children) {
      if (li.matches(SKIP) || styleOf(ctx, li).hidden)
        continue;
      const mark = node.tagName === "OL" ? `${n++}. ` : "• ", mw = width(mark);
      const item = box(ctx, li, w - mw, undefined, st);
      if (li.querySelector(":scope > p") && boxes.length)
        y++;
      const dot = textBox([[{ t: mark, c: "t-dim" }]], mw);
      dot.y = y;
      item.x += mw;
      item.y += y;
      boxes.push(dot, item);
      y += item.h + (s.gap ?? 0);
    }
    return fill(boxes, Math.max(0, y - (boxes.length ? s.gap ?? 0 : 0)));
  }
  function details(ctx, node, w, st) {
    const summary = node.querySelector(":scope > summary");
    const label = [{ t: `[${node.open ? "-" : "+"}] ${summary?.textContent.trim() ?? ""}`, src: summary, actor: "toggle t-accent t-bold" }];
    const head = textBox(wrap(label, w), w);
    if (!node.open)
      return fill([head], head.h);
    const inner = vstack(ctx, units(ctx, node, st, summary), { gap: 1 }, Math.max(1, w - 4), undefined, st);
    for (const b of inner.boxes) {
      b.x += 4;
      b.y += head.h + 1;
    }
    return fill([head, ...inner.boxes], head.h + 1 + inner.h);
  }
  function table(ctx, node, max, st) {
    const cells = [...node.rows].map((tr) => [...tr.cells].map((c) => ({
      align: c.getAttribute("align") || styleOf(ctx, c).align,
      segs: [...c.childNodes].flatMap((n) => inline(ctx, n, c.tagName === "TH" ? { ...st, c: "t-bold t-hi" } : st))
    })));
    const count = Math.max(0, ...cells.map((r) => r.length));
    if (!count)
      return [];
    const widths = Array.from({ length: count }, (_, i) => Math.max(2, ...cells.map((r) => natural(r[i]?.segs ?? []))));
    const over = () => widths.reduce((a, b) => a + b) > max - 3 * count - 1;
    while (over() && Math.max(...widths) > 2)
      widths[widths.indexOf(Math.max(...widths))]--;
    const rule = (a, b, c) => [{ t: a + widths.map((w) => "─".repeat(w + 2)).join(b) + c, c: "t-line" }];
    return [
      rule("╭", "┬", "╮"),
      ...cells.flatMap((r, i) => {
        const cols = widths.map((w, k) => wrap(r[k]?.segs ?? [], w));
        const lines = Array.from({ length: Math.max(...cols.map((c) => c.length)) }, (_, y) => [...cols.flatMap((c, k) => [{ t: k ? " │ " : "│ ", c: "t-line" }, ...pad(c[y] ?? [], widths[k], r[k]?.align)]), { t: " │", c: "t-line" }]);
        return i ? [rule("├", "┼", "┤"), ...lines] : lines;
      }),
      rule("╰", "┴", "╯")
    ];
  }
  function photo(ctx, node, w) {
    const known = ctx.image(node), link = node.closest("a[href]");
    if (!known.w) {
      const rows = wrap([{ t: `[${known.state} ${node.alt || "image"}]`, c: "t-dim" }], w);
      return fill([textBox(rows, w)], rows.length);
    }
    const want = parseFloat(node.getAttribute("width")) || known.w;
    const cols = Math.max(1, Math.min(w, Math.round(want / ctx.w)));
    const rows = Math.max(1, Math.round(cols * ctx.w * known.h / known.w / ctx.h));
    return fill([place({ kind: "photo", node, link, w: cols, h: rows })], rows);
  }
  function thumb(rows, total, top) {
    const long = Math.max(1, Math.round(rows * rows / total));
    return { long, at: Math.round(top / (total - rows) * (rows - long)) };
  }
  var topFromThumb = (rows, total, at) => {
    const { long } = thumb(rows, total, 0);
    return Math.min(total - rows, Math.max(0, Math.round((at - long / 2) / Math.max(1, rows - long) * (total - rows))));
  };

  // src/web.js
  var el = (tag, className = "", props = {}) => Object.assign(document.createElement(tag), { className }, props);
  var size = (ctx, node, w, h) => {
    node.style.width = w * ctx.w + "px";
    node.style.height = h * ctx.h + "px";
  };
  var move = (ctx, node, x, y) => {
    node.style.left = x * ctx.w + "px";
    node.style.top = y * ctx.h + "px";
  };
  var JOINED = "│├┤┼┬┴╭╮╰╯";
  function emit(ctx, parent, str) {
    let run = "", kind = 0;
    const flush = () => {
      if (run)
        parent.append(kind ? el("span", "v", { textContent: run }) : run);
      run = "";
    };
    for (const g of glyphs(str)) {
      const k = JOINED.includes(g) ? 1 : 0;
      if (k !== kind)
        flush();
      kind = k;
      if (SAFE.test(g)) {
        run += g;
        continue;
      }
      flush();
      const cell = el("span", ICON.test(g) ? "n icon" : "n", { textContent: g });
      cell.style.width = gw(g) * ctx.w + "px";
      parent.append(cell);
    }
    flush();
  }
  function emitRow(ctx, parent, row) {
    let group = null;
    for (const s of row) {
      if (s.src) {
        if (group?.src !== s.src) {
          group = { src: s.src, out: actor(ctx, s.src, s.actor ?? "") };
          parent.append(group.out);
        }
      } else
        group = null;
      const at = group?.out ?? parent;
      if (s.field) {
        const cell = el("span", "cell");
        cell.style.width = width(s.t) * ctx.w + "px";
        cell.append(field(ctx, s.field, width(s.t), 1));
        at.append(cell);
      } else if (s.c || s.css) {
        const span = el("span", s.c ?? "");
        if (s.css)
          span.style.cssText = s.css;
        emit(ctx, span, s.t);
        at.append(span);
      } else
        emit(ctx, at, s.t);
    }
  }
  function actor(ctx, src, className) {
    const link = src.matches("a[href]");
    const out = el(link ? "a" : "button", className);
    if (link) {
      out.href = src.href;
      out.target = src.target;
      out.rel = src.rel;
    } else {
      out.type = "button";
      out.disabled = !!src.disabled;
      if (src.matches("input")) {
        out.setAttribute("role", src.type);
        out.setAttribute("aria-checked", src.checked);
      }
      if (src.matches("summary"))
        out.setAttribute("aria-expanded", src.parentNode.open);
    }
    for (const a of ["aria-label", "aria-current", "aria-pressed", "aria-expanded", "title"])
      if (src.hasAttribute(a))
        out.setAttribute(a, src.getAttribute(a));
    ctx.sources.set(out, src);
    return out;
  }
  function field(ctx, src, w, h) {
    const out = el(src.tagName.toLowerCase(), "field");
    if (src.matches("select"))
      out.append(...[...src.options].map((o) => o.cloneNode(true)));
    else {
      if (src.matches("input"))
        out.type = src.type;
      out.placeholder = src.placeholder;
      out.readOnly = src.readOnly;
    }
    out.value = src.value;
    out.disabled = src.disabled;
    const label = src.getAttribute("aria-label") ?? src.labels?.[0]?.textContent.trim();
    if (label)
      out.setAttribute("aria-label", label);
    size(ctx, out, w, h);
    ctx.sources.set(out, src);
    for (const type of ["input", "change"])
      out.addEventListener(type, () => {
        src.value = out.value;
        src.dispatchEvent(new Event(type, { bubbles: true }));
      });
    out.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.isComposing && src.matches("input") && src.form) {
        e.preventDefault();
        src.form.requestSubmit();
      }
    });
    return out;
  }
  function paint(ctx, view, x, y) {
    const out = PAINT[view.kind](ctx, view);
    if (view.kind !== "column")
      size(ctx, out, view.w, view.h);
    move(ctx, out, x, y);
    return out;
  }
  var PAINT = {
    box(ctx, view) {
      const out = view.actor ? actor(ctx, view.actor, view.c) : el("div", view.c);
      for (const k of view.kids) {
        out.append(paint(ctx, k.view, k.x, k.y));
        if (k.view.kind === "scroll")
          scrollBar(ctx, out, k);
      }
      return out;
    },
    text(ctx, view) {
      const out = el("div", "text");
      for (const r of view.rows) {
        const row = el("div", "row");
        emitRow(ctx, row, r);
        out.append(row);
      }
      return out;
    },
    column(ctx, view) {
      const out = el("div", "col " + view.c, { textContent: Array(Math.max(0, view.h * 2)).fill(view.ch).join(`
`) });
      out.setAttribute("aria-hidden", "true");
      return out;
    },
    photo(ctx, { node, link }) {
      const out = link ? actor(ctx, link, "box") : el("div", "box");
      out.append(el("img", "photo", { src: node.src, alt: node.alt }));
      return out;
    },
    live(ctx, { node }) {
      const out = el("div", "slot");
      out.append(el("slot", "", { name: node.slot }));
      return out;
    },
    field: (ctx, { node, w, h }) => field(ctx, node, w, h),
    scroll
  };
  var tops = new WeakMap;
  function scroll(ctx, { node, h, total, kids }) {
    const pane = el("div", "pane", { tabIndex: 0 }), sheet = el("div");
    pane.setAttribute("role", "region");
    if (node.dataset.title)
      pane.setAttribute("aria-label", node.dataset.title);
    size(ctx, sheet, 1, total);
    pane.append(...kids.map((k) => paint(ctx, k.view, k.x, k.y)), sheet);
    ctx.sources.set(pane, node);
    ctx.after.push(() => {
      pane.scrollTop = (tops.get(node) ?? 0) * ctx.h;
    });
    let rest = 0;
    pane.addEventListener("wheel", (e) => {
      if (e.ctrlKey || total <= h || Math.abs(e.deltaX) >= Math.abs(e.deltaY))
        return;
      e.preventDefault();
      rest += e.deltaMode ? e.deltaY * ctx.h : e.deltaY;
      const lines = Math.trunc(rest / ctx.h);
      rest -= lines * ctx.h;
      pane.scrollTop += lines * ctx.h;
    }, { passive: false });
    pane.addEventListener("scrollend", () => {
      pane.scrollTop = Math.round(pane.scrollTop / ctx.h) * ctx.h;
    });
    pane.addEventListener("scroll", () => tops.set(node, pane.scrollTop / ctx.h));
    return pane;
  }
  function scrollBar(ctx, out, { x, y, view: { w, h, total, bar } }) {
    if (!bar || total <= h)
      return;
    const pane = out.lastElementChild, track = el("div", "track");
    const knob = paint(ctx, { kind: "column", ch: "█", h: thumb(h, total, 0).long, c: "thumb" }, x + w, y);
    move(ctx, track, x + w, y);
    size(ctx, track, 1, h);
    out.append(knob, track);
    const follow = () => move(ctx, knob, x + w, y + thumb(h, total, pane.scrollTop / ctx.h).at);
    const jump = (e) => {
      pane.scrollTop = topFromThumb(h, total, (e.clientY - track.getBoundingClientRect().top) / ctx.h) * ctx.h;
    };
    track.onpointerdown = (e) => {
      track.setPointerCapture(e.pointerId);
      jump(e);
    };
    track.onpointermove = (e) => {
      if (track.hasPointerCapture(e.pointerId))
        jump(e);
    };
    pane.addEventListener("scroll", follow);
    ctx.after.push(follow);
  }
  var hosts = new Set;
  var photos = new Map;
  function image({ src }) {
    if (!photos.has(src)) {
      const img = new Image;
      const done = (info) => {
        photos.set(src, info);
        hosts.forEach((h) => h.schedule());
      };
      photos.set(src, { state: "…" });
      img.src = src;
      img.decode().then(() => done({ w: img.naturalWidth, h: img.naturalHeight }), () => done({ state: "✕" }));
    }
    return photos.get(src);
  }
  var serial = 0;
  function adopt(host, watcher) {
    for (const node of host.querySelectorAll(LIVE)) {
      if (node.closest("[slot^=tui-]") || node.parentElement.closest(LIVE))
        continue;
      const mark = el("tui-live");
      mark.live = node;
      if (node.classList.contains("wide"))
        mark.className = "wide";
      node.replaceWith(mark);
      node.slot = `tui-${++serial}`;
      host.append(node);
      host.lives.set(node, mark);
      watcher.observe(node);
    }
    for (const [node, mark] of host.lives)
      if (!mark.isConnected) {
        watcher.unobserve(node);
        node.remove();
        host.lives.delete(node);
      }
  }
  var liveRows = (node, ch) => Math.max(1, Math.ceil(node.offsetHeight / ch));
  var sheet = document.currentScript.src.replace(/\.js(\?.*)?$/, ".css");
  function mount(host) {
    const shadow = host.attachShadow({ mode: "open" });
    const root = el("div", "tui-root");
    let styled = false;
    shadow.append(el("link", "", { rel: "stylesheet", href: sheet, onload() {
      styled = true;
      schedule();
    } }), root);
    host.lives = new Map;
    let ctx = null, main = null, queued = false, composing = false;
    let held = false, touching = false, missed = false, timer = 0;
    const draw = () => {
      queued = false;
      if (composing || held || !styled) {
        missed = true;
        return;
      }
      missed = false;
      const css = getComputedStyle(host);
      const cw = parseFloat(css.fontSize) / 2, ch = parseFloat(css.lineHeight);
      const cols = Math.floor(host.clientWidth / cw);
      if (!cols)
        return;
      adopt(host, liveSize);
      const screen = host.classList.contains("tui-screen");
      const active = shadow.activeElement, focused = ctx?.sources.get(active);
      const caret = active?.selectionStart;
      const heights = new Map;
      ctx = {
        w: cw,
        h: ch,
        cols,
        styles: new Map,
        image,
        heights,
        sources: new WeakMap,
        after: [],
        live(node, w) {
          node.style.width = w * cw + "px";
          node.style.margin = "0";
          if (getComputedStyle(node).display === "inline")
            node.style.display = "block";
          heights.set(node, liveRows(node, ch));
          return heights.get(node);
        }
      };
      const first = !main;
      main = box(ctx, host, cols, screen ? Math.floor(host.clientHeight / ch) : undefined);
      root.replaceChildren(paint(ctx, main.view, main.x, main.y));
      size(ctx, root, cols, main.h);
      root.style.left = Math.floor((host.clientWidth - cols * cw) / 2) + "px";
      ctx.after.forEach((f) => f());
      if (focused) {
        const again = [...root.querySelectorAll("a,button,.pane,.field")].find((n) => ctx.sources.get(n) === focused);
        again?.focus({ preventScroll: true });
        if (caret != null && again?.setSelectionRange && again.type !== "number")
          again.setSelectionRange(caret, caret);
      }
      host.dataset.tuiReady = "";
      changes.takeRecords();
      if (first)
        reveal();
      if ([...heights].some(([n, h]) => liveRows(n, ch) !== h))
        schedule();
    };
    const schedule = () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(draw);
      }
    };
    const reveal = () => {
      const target = anchor(document, location.hash);
      const found = main && target && host.contains(target) && locateElement(main.view, target);
      if (!found)
        return;
      if (found.pane) {
        tops.set(found.pane.node, found.y);
        schedule();
      } else
        scrollTo(0, scrollY + root.getBoundingClientRect().top + found.y * ctx.h);
    };
    const left = new Map;
    let leaving = false;
    const leave = (src) => {
      const target = src.matches("a[href]") && src.href.split("#")[0] === location.href.split("#")[0] && anchor(document, src.hash);
      const pane = target && host.contains(target) && locateElement(main.view, target)?.pane;
      leaving = !!pane && src.hash !== location.hash;
      if (leaving)
        left.set(location.hash, [pane.node, tops.get(pane.node) ?? 0]);
    };
    addEventListener("hashchange", () => {
      const back = !leaving && left.get(location.hash);
      leaving = false;
      if (back) {
        tops.set(...back);
        schedule();
      } else
        reveal();
    });
    const changes = new MutationObserver((records) => {
      if (records.some((r) => !(r.target.nodeType === Node.ELEMENT_NODE ? r.target : r.target.parentElement)?.closest("[slot^=tui-]")))
        schedule();
    });
    changes.observe(host, { subtree: true, childList: true, attributes: true, characterData: true });
    const liveSize = new ResizeObserver((entries) => {
      if (entries.some((e) => ctx?.heights.get(e.target) !== liveRows(e.target, ctx.h)))
        schedule();
    });
    let seen = "";
    new ResizeObserver(() => {
      const now = host.classList.contains("tui-screen") ? `${host.clientWidth}x${host.clientHeight}` : `${host.clientWidth}`;
      if (now !== seen) {
        seen = now;
        schedule();
      }
    }).observe(host);
    root.addEventListener("click", (e) => {
      const out = e.target.closest("a,button"), src = out && ctx.sources.get(out);
      if (!src)
        return;
      e.preventDefault();
      e.stopPropagation();
      leave(src);
      const followed = src.dispatchEvent(new MouseEvent("click", {
        bubbles: true,
        cancelable: true,
        view: window,
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
        shiftKey: e.shiftKey,
        altKey: e.altKey
      }));
      if (!followed)
        leaving = false;
      if (followed && src.hash && src.href === location.href)
        reveal();
    });
    host.addEventListener("change", schedule);
    host.addEventListener("toggle", schedule, true);
    root.addEventListener("compositionstart", () => {
      composing = true;
    });
    root.addEventListener("compositionend", () => {
      composing = false;
      schedule();
    });
    const hold = () => {
      held = true;
      clearTimeout(timer);
    };
    const release = (delay) => {
      if (!held || touching)
        return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        held = false;
        if (missed)
          schedule();
      }, delay);
    };
    root.addEventListener("pointerdown", hold);
    root.addEventListener("touchstart", () => {
      touching = true;
      hold();
    }, { passive: true });
    for (const type of ["touchend", "touchcancel"])
      addEventListener(type, (e) => {
        if (!e.touches.length) {
          touching = false;
          release(300);
        }
      }, { capture: true, passive: true });
    addEventListener("pageshow", () => {
      touching = false;
      release(0);
    });
    for (const type of ["pointerup", "pointercancel"])
      addEventListener(type, () => release(300), true);
    root.addEventListener("click", () => release(0));
    for (const target of [root, window])
      target.addEventListener("scroll", () => release(200), { capture: true, passive: true });
    hosts.add({ host, schedule });
    schedule();
  }
  window.TUI = {
    mount,
    width,
    scrollTop(node, row) {
      if (row === undefined)
        return tops.get(node) ?? 0;
      tops.set(node, row);
      for (const h of hosts)
        if (h.host.contains(node))
          h.schedule();
    }
  };
  var start = () => document.querySelectorAll(".tui").forEach((h) => h.shadowRoot || mount(h));
  if (document.readyState === "loading")
    addEventListener("DOMContentLoaded", start);
  else
    start();
})();
