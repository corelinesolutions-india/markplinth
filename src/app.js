/* Markplinth UI controller. Never writes inline styles; all state changes toggle classes/attributes. */
(function () {
  "use strict";
  var E = window.Markplinth;
  var page = document.body.dataset.page || "editor";
  var SAVE_KEY = "markplinth.drafts.v1";
  var $ = function (id) { return document.getElementById(id); };

  var SAMPLE = "# Markplinth Field Notes\n\nA **Markdown** editor with a live, sanitized preview. Write on the left, read the rendered result on the right.\n\n## What you can write\n\n- Headings, lists, and *emphasis*\n- [Links](https://markplinth.vercel.app) and \`inline code\`\n- ~~Strikethrough~~ and task lists\n\n### Task list\n\n- [x] Draft the outline\n- [ ] Review the tables\n- [ ] Publish the README\n\n## Feature comparison\n\n| Feature | Supported | Notes |\n| :--- | :---: | ---: |\n| GFM tables | Yes | 3 |\n| Task lists | Yes | 2 |\n| Fenced code | Yes | 1 |\n\n> Tip: use the formatting pills above the editor to insert syntax at the cursor.\n\n```js\nfunction greet(name) {\n  return \"Hello, \" + name;\n}\n```\n";

  var toastTimer = null;
  function toast(msg) {
    var t = $("toast");
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 2200);
  }
  function copyText(text, label) {
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.className = "sr-only";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      toast(ok ? label + " copied" : "Copy failed. Select the text and copy manually.");
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(label + " copied"); }, fallback);
    } else fallback();
  }
  function download(name, text, type) {
    var blob = new Blob([text], { type: type || "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    toast(name + " downloaded");
  }

  /* ---------- menu ---------- */
  var menuBtn = $("menu-toggle"), drawer = $("mobile-drawer");
  if (menuBtn && drawer) {
    menuBtn.addEventListener("click", function () {
      var open = !drawer.classList.contains("open");
      drawer.classList.toggle("open", open);
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      menuBtn.textContent = open ? "Close" : "Menu";
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && drawer.classList.contains("open")) { menuBtn.click(); menuBtn.focus(); }
    });
  }

  /* ---------- state ---------- */
  var state = { mode: "split", depth: 3, sections: null, preset: null };
  var source = $("source");
  var preview = $("preview");
  var output = $("output");
  var plinth = $("plinth");

  function gutter() {
    var g = $("gutter");
    if (!g || !source) return;
    var n = source.value.split("\n").length;
    var s = "";
    for (var i = 1; i <= n; i++) s += i + "\n";
    g.textContent = s;
    g.scrollTop = source.scrollTop;
  }
  if (source) source.addEventListener("scroll", function () { var g = $("gutter"); if (g) g.scrollTop = source.scrollTop; });

  function setMode(mode) {
    if (["split", "write", "preview"].indexOf(mode) === -1) return;
    state.mode = mode;
    if (plinth) plinth.dataset.view = mode;
    document.querySelectorAll(".mode-pills .pill").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.mode === mode ? "true" : "false"); });
  }
  document.querySelectorAll(".mode-pills .pill").forEach(function (b) {
    b.addEventListener("click", function () { setMode(b.dataset.mode); });
  });

  function currentMarkdown() {
    if (page === "html2md") return output ? output.value : "";
    if (page === "table") return $("table-md") ? $("table-md").value : "";
    if (page === "toc") return output ? output.value : "";
    if (page === "plain") return source ? source.value : "";
    return source ? source.value : "";
  }

  function updateStats() {
    var md = page === "html2md" ? (output ? output.value : "") : (source ? source.value : "");
    if (page === "table") md = $("table-md") ? $("table-md").value : "";
    var st = E.stats(md);
    var map = { "st-words": st.words, "st-headings": st.headings, "st-tables": st.tables, "st-code": st.codeBlocks, "st-links": st.links, "st-read": st.minutes + " min" };
    Object.keys(map).forEach(function (k) { var el = $(k); if (el) el.textContent = map[k]; });
    return st;
  }


  /* Preview-only polish: keep a single page <h1>, and never load external images in the preview. */
  function polishPreview(root) {
    if (!root) return;
    root.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach(function (h) {
      var lvl = +h.tagName[1];
      var p = document.createElement("p");
      p.className = "md-h md-h" + lvl;
      if (h.id) p.id = h.id;
      p.setAttribute("role", "heading");
      p.setAttribute("aria-level", String(lvl === 1 ? 2 : lvl));
      while (h.firstChild) p.appendChild(h.firstChild);
      h.replaceWith(p);
    });
    root.querySelectorAll("img").forEach(function (img) {
      var src = img.getAttribute("src") || "";
      var external = false;
      try { var u = new URL(src, location.href); external = (u.protocol === "http:" || u.protocol === "https:") && u.origin !== location.origin; } catch (e) { external = false; }
      if (!external && !/^\/\//.test(src)) return;
      var chip = document.createElement("span");
      chip.className = "img-chip";
      chip.setAttribute("role", "img");
      var alt = (img.getAttribute("alt") || "").trim();
      chip.setAttribute("aria-label", "Image: " + (alt || "external image"));
      var tag = document.createElement("span");
      tag.className = "img-chip-tag";
      tag.setAttribute("aria-hidden", "true");
      tag.textContent = "IMG";
      var txt = document.createElement("span");
      txt.className = "img-chip-text";
      txt.textContent = alt || "External image";
      chip.appendChild(tag); chip.appendChild(txt);
      img.replaceWith(chip);
    });
  }
  function setPreview(el, html) {
    if (!el) return;
    var tpl = document.createElement("template");
    tpl.innerHTML = html; // inert: images inside a template do not load
    polishPreview(tpl.content);
    el.textContent = "";
    el.appendChild(tpl.content);
  }

  function renderPreview() {
    if (!preview || !source) return;
    var md = source.value;
    if (page === "html2md") {
      setPreview(preview, E.render(E.htmlToMarkdown(md)).html);
    } else {
      setPreview(preview, E.render(md).html);
    }
  }

  /* ---------- page-specific outputs ---------- */
  function refresh() {
    gutter();
    if (page === "md2html") {
      var html = E.render(source.value).html.trim();
      if (output) output.value = html ? html + "\n" : "";
      setPreview(preview, html);
    } else if (page === "html2md") {
      if (output) output.value = source.value.trim() ? E.htmlToMarkdown(source.value) : "";
      renderPreview();
    } else if (page === "formatter") {
      if (output) output.value = E.formatMarkdown(source.value);
      setPreview(preview, E.render(output.value).html);
    } else if (page === "plain") {
      if (output) output.value = E.toPlainText(source.value);
    } else if (page === "toc") {
      buildTocOut();
      renderPreview();
    } else if (page !== "table" && page !== "readme" && page !== "changelog") {
      renderPreview();
    }
    updateStats();
  }

  if (source) source.addEventListener("input", refresh);

  /* ---------- formatting toolbar ---------- */
  function replaceSelection(before, after, placeholder) {
    var s = source.selectionStart, e = source.selectionEnd;
    var val = source.value;
    var sel = val.slice(s, e) || placeholder || "";
    source.value = val.slice(0, s) + before + sel + after + val.slice(e);
    source.focus();
    source.setSelectionRange(s + before.length, s + before.length + sel.length);
    refresh();
  }
  function linePrefix(prefix, numbered) {
    var s = source.selectionStart, e = source.selectionEnd;
    var val = source.value;
    var ls = val.lastIndexOf("\n", s - 1) + 1;
    var le = val.indexOf("\n", e); if (le === -1) le = val.length;
    var block = val.slice(ls, le).split("\n").map(function (l, i) { return (numbered ? (i + 1) + ". " : prefix) + l; }).join("\n");
    source.value = val.slice(0, ls) + block + val.slice(le);
    source.focus();
    source.setSelectionRange(ls, ls + block.length);
    refresh();
  }
  function insertBlock(text) {
    var s = source.selectionStart;
    var val = source.value;
    var pre = s > 0 && val[s - 1] !== "\n" ? "\n\n" : "";
    source.value = val.slice(0, s) + pre + text + val.slice(source.selectionEnd);
    var pos = s + pre.length + text.length;
    source.focus();
    source.setSelectionRange(pos, pos);
    refresh();
  }
  var FORMATS = {
    h2: function () { linePrefix("## "); },
    h3: function () { linePrefix("### "); },
    bold: function () { replaceSelection("**", "**", "bold text"); },
    italic: function () { replaceSelection("*", "*", "italic text"); },
    strike: function () { replaceSelection("~~", "~~", "struck text"); },
    code: function () { replaceSelection("`", "`", "code"); },
    codeblock: function () { insertBlock("```js\ncode here\n```\n"); },
    quote: function () { linePrefix("> "); },
    link: function () { replaceSelection("[", "](https://example.com)", "link text"); },
    image: function () { replaceSelection("![", "](https://example.com/image.png)", "alt text"); },
    ul: function () { linePrefix("- "); },
    ol: function () { linePrefix("", true); },
    task: function () { linePrefix("- [ ] "); },
    hr: function () { insertBlock("---\n"); },
    table: function () { insertBlock("| Column A | Column B |\n| :--- | ---: |\n| Cell 1 | Cell 2 |\n"); }
  };
  document.querySelectorAll("[data-fmt]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (!source) return;
      if (page === "html2md") { toast("Formatting applies to Markdown. Edit the converted Markdown output instead."); return; }
      var f = FORMATS[b.dataset.fmt];
      if (f) f();
    });
  });
  if (source) source.addEventListener("keydown", function (e) {
    if (e.key === "Tab" && page !== "html2md") {
      e.preventDefault();
      replaceSelection("    ", "", "");
    }
  });

  /* ---------- TOC ---------- */
  function setDepth(d) {
    state.depth = d;
    document.querySelectorAll("[data-depth]").forEach(function (b) { b.setAttribute("aria-pressed", +b.dataset.depth === d ? "true" : "false"); });
  }
  function buildTocOut() {
    if (page !== "toc" || !output) return;
    var toc = E.buildToc(source.value, { min: 1, max: state.depth });
    output.value = toc;
    var n = $() ? null : null;
    var cnt = $("toc-count");
    if (cnt) cnt.textContent = toc ? toc.trim().split("\n").length + " entries" : "No headings found";
  }
  document.querySelectorAll("[data-depth]").forEach(function (b) {
    b.addEventListener("click", function () { setDepth(+b.dataset.depth); buildTocOut(); });
  });
  var tocInsert = $("btn-toc-prepend");
  if (tocInsert) tocInsert.addEventListener("click", function () {
    var toc = output.value.trim();
    if (!toc) { toast("No headings to build a table of contents from"); return; }
    var md = source.value;
    if (/^#\s+/.test(md)) {
      var nl = md.indexOf("\n");
      if (nl === -1) md = md + "\n\n" + toc + "\n";
      else md = md.slice(0, nl + 1) + "\n" + toc + "\n" + md.slice(nl + 1).replace(/^\n+/, "");
    } else md = toc + "\n" + md;
    source.value = md;
    refresh();
    toast("Table of contents inserted into the document");
  });

  /* ---------- table builder ---------- */
  var grid = null, aligns = null;
  function defaultGrid() {
    return {
      grid: [["Feature", "Free plan", "Pro plan"], ["Live preview", "Yes", "Yes"], ["Export formats", "3", "12"], ["Offline use", "Yes", "Yes"]],
      aligns: ["left", "center", "right"]
    };
  }
  function renderBuilder() {
    var host = $("builder");
    if (!host) return;
    var bar = document.createElement("div");
    bar.className = "align-toolbar";
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "Column alignment");
    aligns.forEach(function (a, c) {
      var g = document.createElement("div");
      g.className = "align-group";
      g.setAttribute("role", "group");
      g.setAttribute("aria-label", "Alignment for column " + (c + 1));
      var lab = document.createElement("span");
      lab.className = "align-label";
      lab.textContent = "Col " + (c + 1);
      g.appendChild(lab);
      [["left", "Left"], ["center", "Center"], ["right", "Right"]].forEach(function (p) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "pill";
        b.dataset.align = p[0];
        b.dataset.col = c;
        b.textContent = p[1];
        b.setAttribute("aria-pressed", a === p[0] ? "true" : "false");
        b.setAttribute("aria-label", p[1] + " align column " + (c + 1));
        g.appendChild(b);
      });
      var dc = document.createElement("button");
      dc.type = "button";
      dc.className = "pill align-del";
      dc.dataset.delcol = c;
      dc.textContent = "−";
      dc.setAttribute("aria-label", "Remove column " + (c + 1));
      g.appendChild(dc);
      bar.appendChild(g);
    });
    var t = document.createElement("table");
    t.className = "builder";
    var tb = document.createElement("tbody");
    grid.forEach(function (row, r) {
      var tr = document.createElement("tr");
      var rh = document.createElement("th");
      rh.scope = "row";
      rh.className = "row-tools";
      var rb = document.createElement("button");
      rb.type = "button";
      rb.className = "pill";
      rb.dataset.delrow = r;
      rb.textContent = "\u2212";
      rb.setAttribute("aria-label", "Remove row " + (r + 1));
      rh.appendChild(rb);
      tr.appendChild(rh);
      row.forEach(function (v, c) {
        var cell = document.createElement(r === 0 ? "th" : "td");
        var inp = document.createElement("input");
        inp.type = "text";
        inp.className = "cell-input ta-" + (aligns[c] || "left");
        inp.value = v;
        inp.dataset.r = r; inp.dataset.c = c;
        inp.setAttribute("aria-label", (r === 0 ? "Header" : "Row " + r) + ", column " + (c + 1));
        inp.autocomplete = "off";
        inp.spellcheck = false;
        cell.appendChild(inp);
        tr.appendChild(cell);
      });
      tb.appendChild(tr);
    });
    t.appendChild(tb);
    host.textContent = "";
    host.appendChild(bar);
    host.appendChild(t);
    updateTableOut();
  }
  function updateTableOut() {
    var md = E.buildPipeTable(grid, aligns, true);
    var ta = $("table-md");
    if (ta) ta.value = md;
    var pv = $("table-preview");
    setPreview(pv, E.render(md).html);
    var info = $("table-size");
    if (info) info.textContent = (grid.length - 1) + " body rows \u00d7 " + grid[0].length + " columns";
    updateStats();
  }
  if (page === "table") {
    var d0 = defaultGrid();
    grid = d0.grid; aligns = d0.aligns;
    var host = $("builder");
    host.addEventListener("input", function (e) {
      var t = e.target;
      if (t.classList.contains("cell-input")) { grid[+t.dataset.r][+t.dataset.c] = t.value; updateTableOut(); }
    });
    host.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.align) {
        aligns[+b.dataset.col] = b.dataset.align;
        host.querySelectorAll('button[data-col="' + b.dataset.col + '"]').forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        host.querySelectorAll(".cell-input").forEach(function (inp) { if (+inp.dataset.c === +b.dataset.col) { inp.classList.remove("ta-left", "ta-center", "ta-right"); inp.classList.add("ta-" + b.dataset.align); } });
        updateTableOut();
      } else if (b.dataset.delrow != null) {
        if (grid.length <= 2) { toast("A table needs a header and at least one row"); return; }
        grid.splice(+b.dataset.delrow, 1); renderBuilder();
      } else if (b.dataset.delcol != null) {
        if (grid[0].length <= 1) { toast("A table needs at least one column"); return; }
        var c = +b.dataset.delcol;
        grid.forEach(function (r) { r.splice(c, 1); }); aligns.splice(c, 1); renderBuilder();
      }
    });
    $("btn-add-row").addEventListener("click", function () { if (grid.length >= 50) return; grid.push(grid[0].map(function () { return ""; })); renderBuilder(); });
    $("btn-add-col").addEventListener("click", function () { if (grid[0].length >= 12) return; grid.forEach(function (r, i) { r.push(i === 0 ? "Column " + (r.length + 1) : ""); }); aligns.push("none"); renderBuilder(); });
    renderBuilder();
  }

  /* ---------- README studio ---------- */
  var README_SECTIONS = ["badges", "features", "install", "usage", "api", "roadmap", "contributing", "license"];
  function val(id, fb) { var el = $(id); return el && el.value.trim() ? el.value.trim() : (fb || ""); }
  function buildReadme() {
    if (page !== "readme") return;
    var on = state.sections || README_SECTIONS.slice();
    var name = val("rd-name", "Project Name");
    var desc = val("rd-desc", "A short description of what this project does and who it is for.");
    var repo = val("rd-repo", "username/project").replace(/^https?:\/\/github\.com\//, "").replace(/\/$/, "");
    var lic = val("rd-license", "MIT");
    var out = "# " + name + "\n\n";
    if (on.indexOf("badges") !== -1) {
      out += "![License](https://img.shields.io/badge/license-" + encodeURIComponent(lic) + "-blue) ![Stars](https://img.shields.io/github/stars/" + repo + ") ![Issues](https://img.shields.io/github/issues/" + repo + ")\n\n";
    }
    out += desc + "\n\n";
    if (on.indexOf("features") !== -1) out += "## Features\n\n- Fast and lightweight\n- Works offline\n- Simple configuration\n\n";
    if (on.indexOf("install") !== -1) out += "## Installation\n\n```bash\ngit clone https://github.com/" + repo + ".git\ncd " + (repo.split("/")[1] || "project") + "\nnpm install\n```\n\n";
    if (on.indexOf("usage") !== -1) out += "## Usage\n\n```bash\nnpm start\n```\n\n" + val("rd-usage", "Open the app and follow the on-screen steps.") + "\n\n";
    if (on.indexOf("api") !== -1) out += "## API\n\n| Method | Endpoint | Description |\n| :--- | :--- | :--- |\n| GET | `/api/items` | List all items |\n| POST | `/api/items` | Create an item |\n\n";
    if (on.indexOf("roadmap") !== -1) out += "## Roadmap\n\n- [x] Initial release\n- [ ] Plugin support\n- [ ] Mobile layout polish\n\n";
    if (on.indexOf("contributing") !== -1) out += "## Contributing\n\nContributions are welcome. Fork the repository, create a feature branch, and open a pull request.\n\n";
    if (on.indexOf("license") !== -1) out += "## License\n\nDistributed under the " + lic + " License. See `LICENSE` for more information.\n";
    source.value = out.replace(/\n+$/, "\n");
    gutter();
    renderPreview();
    updateStats();
  }
  if (page === "readme") {
    state.sections = README_SECTIONS.slice();
    document.querySelectorAll("[data-section]").forEach(function (b) {
      b.addEventListener("click", function () {
        var s = b.dataset.section;
        var i = state.sections.indexOf(s);
        if (i === -1) state.sections.push(s); else state.sections.splice(i, 1);
        b.setAttribute("aria-pressed", i === -1 ? "true" : "false");
        buildReadme();
      });
    });
    ["rd-name", "rd-desc", "rd-repo", "rd-license", "rd-usage"].forEach(function (id) { var el = $(id); if (el) el.addEventListener("input", buildReadme); });
  }
  function applySections(list) {
    state.sections = list.filter(function (s) { return README_SECTIONS.indexOf(s) !== -1; });
    document.querySelectorAll("[data-section]").forEach(function (b) { b.setAttribute("aria-pressed", state.sections.indexOf(b.dataset.section) !== -1 ? "true" : "false"); });
  }

  /* ---------- changelog ---------- */
  var CL_TYPES = ["added", "changed", "deprecated", "removed", "fixed", "security"];
  var releases = [];
  function clLines(id) { var el = $(id); return el ? el.value.split("\n").map(function (l) { return l.replace(/^\s*[-*]\s+/, "").trim(); }).filter(Boolean) : []; }
  function buildChangelog() {
    if (page !== "changelog") return;
    var out = "# Changelog\n\nAll notable changes to this project will be documented in this file.\n\nThe format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/).\n\n";
    if (!releases.length) out += "_No releases yet. Fill in a version and at least one change, then choose Add Release._\n";
    releases.forEach(function (r) {
      out += "## [" + r.version + "]" + (r.date ? " - " + r.date : " - Unreleased") + "\n\n";
      CL_TYPES.forEach(function (t) {
        if (r[t] && r[t].length) {
          out += "### " + t[0].toUpperCase() + t.slice(1) + "\n\n" + r[t].map(function (l) { return "- " + l; }).join("\n") + "\n\n";
        }
      });
    });
    source.value = out.replace(/\n+$/, "\n");
    gutter();
    renderPreview();
    updateStats();
    var list = $("cl-releases");
    if (list) {
      list.textContent = "";
      releases.forEach(function (r, i) {
        var li = document.createElement("li");
        var sp = document.createElement("span");
        sp.className = "saved-name";
        sp.textContent = r.version + (r.date ? " (" + r.date + ")" : " (Unreleased)");
        var del = document.createElement("button");
        del.type = "button"; del.className = "btn"; del.textContent = "Remove";
        del.setAttribute("aria-label", "Remove release " + r.version);
        del.addEventListener("click", function () { releases.splice(i, 1); buildChangelog(); });
        li.appendChild(sp); li.appendChild(del);
        list.appendChild(li);
      });
    }
  }
  function readReleaseForm() {
    var r = { version: val("cl-version", "Unreleased"), date: "" };
    var y = $("cl-year").dataset.value, m = $("cl-month").dataset.value, d = $("cl-day").dataset.value;
    if (y && m && d) r.date = y + "-" + m + "-" + d;
    CL_TYPES.forEach(function (t) { r[t] = clLines("cl-" + t); });
    return r;
  }
  if (page === "changelog") {
    releases = [
      { version: "1.1.0", date: "2026-12-20", added: ["Dark theme toggle"], changed: [], deprecated: [], removed: [], fixed: ["Crash when opening empty files"], security: [] },
      { version: "1.0.0", date: "2026-11-02", added: ["First public release"], changed: [], deprecated: [], removed: [], fixed: [], security: [] }
    ];
    $("btn-add-release").addEventListener("click", function () {
      var r = readReleaseForm();
      if (!CL_TYPES.some(function (t) { return r[t].length; })) { toast("Add at least one change under Added, Changed, Fixed, or another type"); return; }
      releases = releases.filter(function (x) { return x.version !== r.version; });
      releases.unshift(r);
      buildChangelog();
      toast("Release " + r.version + " added");
    });
    document.querySelectorAll("[data-step]").forEach(function (b) {
      b.addEventListener("click", function () {
        var el = $(b.dataset.target);
        var opts = el.dataset.options.split(",");
        var i = opts.indexOf(el.dataset.value);
        i = (i + (+b.dataset.step) + opts.length) % opts.length;
        el.dataset.value = opts[i];
        el.textContent = opts[i];
      });
    });
  }

  /* ---------- cheat sheet ---------- */
  document.querySelectorAll("[data-insert]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (!source) return;
      var txt = b.dataset.insert.replace(/\\n/g, "\n");
      insertBlock(txt + "\n");
      toast("Inserted into the editor");
    });
  });

  /* ---------- actions ---------- */
  function htmlDocument(bodyHtml, title) {
    return "<!doctype html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\" />\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\" />\n<title>" + E.esc(title) + "</title>\n</head>\n<body>\n" + bodyHtml.trim() + "\n</body>\n</html>\n";
  }
  function docTitle() { var st = E.stats(source ? source.value : ""); return st.headingList.length ? st.headingList[0].text : "Markplinth document"; }
  function mdOut() {
    if (page === "html2md" || page === "toc") return output.value;
    if (page === "table") return $("table-md").value;
    if (page === "formatter") return output.value;
    return source ? source.value : "";
  }
  function htmlOut() {
    if (page === "md2html") return output.value;
    if (page === "html2md") return E.render(output.value).html;
    if (page === "table") return E.render($("table-md").value).html;
    if (page === "formatter") return E.render(output.value).html;
    if (page === "plain") return "";
    return E.render(source.value).html;
  }
  function on(id, fn) { var el = $(id); if (el) el.addEventListener("click", fn); }
  on("btn-primary", function () {
    var kind = this.dataset.action;
    if (kind === "copy-md") copyText(mdOut(), page === "toc" ? "Table of contents" : "Markdown");
    else if (kind === "copy-plain") copyText(output.value, "Plain text");
    else if (kind === "download-readme") download("README.md", source.value, "text/markdown;charset=utf-8");
    else if (kind === "download-changelog") download("CHANGELOG.md", source.value, "text/markdown;charset=utf-8");
    else copyText(htmlOut(), "HTML");
  });
  on("btn-copy-md", function () { copyText(mdOut(), "Markdown"); });
  on("btn-copy-html", function () { copyText(htmlOut(), "HTML"); });
  on("btn-dl-md", function () { download(page === "readme" ? "README.md" : page === "changelog" ? "CHANGELOG.md" : "markplinth-document.md", mdOut(), "text/markdown;charset=utf-8"); });
  on("btn-dl-html", function () { download("markplinth-document.html", htmlDocument(htmlOut(), docTitle()), "text/html;charset=utf-8"); });
  on("btn-dl-txt", function () { download("markplinth-plain.txt", output.value, "text/plain;charset=utf-8"); });
  on("btn-sample", function () {
    if (page === "table") { var d = defaultGrid(); grid = d.grid; aligns = d.aligns; renderBuilder(); toast("Sample table loaded"); return; }
    if (page === "readme") { ["rd-name", "rd-desc", "rd-repo", "rd-license", "rd-usage"].forEach(function (id) { var el = $(id); if (el) el.value = el.defaultValue; }); applySections(README_SECTIONS.slice()); buildReadme(); toast("Sample README loaded"); return; }
    if (!source) return;
    source.value = source.defaultValue;
    refresh();
    toast("Sample loaded");
  });
  on("btn-clear", function () {
    if (source) { source.value = ""; refresh(); source.focus(); }
  });

  /* ---------- share ---------- */
  on("btn-share", function () {
    var cfg = { mode: state.mode };
    if (page === "toc") cfg.depth = state.depth;
    if (page === "readme") cfg.sections = state.sections;
    var url = location.origin + location.pathname + E.encodeShare(cfg);
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () {}, function () {});
    history.replaceState(null, "", E.encodeShare(cfg));
    toast("Share link copied (settings only, never your document)");
  });
  function applyHash() {
    var notice = $("hash-notice");
    var h = location.hash;
    if (!h) return;
    var d = E.decodeShare(h);
    if (!d.ok) {
      if (notice) { notice.textContent = "That share link is damaged or incomplete, so Markplinth opened with its default settings. Your editor content was not changed."; notice.classList.add("show"); }
      return;
    }
    if (d.empty) return;
    if (d.config.mode) setMode(d.config.mode);
    if (d.config.depth && page === "toc") setDepth(d.config.depth);
    if (d.config.sections && page === "readme") applySections(d.config.sections);
    if (notice && Object.keys(d.config).length) { notice.textContent = "Applied the view settings from the shared link. Shared links never contain document text."; notice.classList.add("show", "ok"); }
  }
  window.addEventListener("hashchange", applyHash);

  /* ---------- saved drafts ---------- */
  function readDrafts() {
    try { var raw = localStorage.getItem(SAVE_KEY); var arr = raw ? JSON.parse(raw) : []; return Array.isArray(arr) ? arr : []; } catch (e) { return []; }
  }
  function renderDrafts() {
    var list = $("saved-list");
    if (!list) return;
    var arr = readDrafts();
    list.textContent = "";
    var empty = $("saved-empty");
    if (empty) empty.hidden = arr.length > 0;
    arr.forEach(function (d, i) {
      var li = document.createElement("li");
      var sp = document.createElement("span");
      sp.className = "saved-name";
      sp.textContent = d.name + " \u00b7 " + d.words + " words";
      var open = document.createElement("button");
      open.type = "button"; open.className = "btn"; open.textContent = "Open";
      open.setAttribute("aria-label", "Open draft " + d.name);
      open.addEventListener("click", function () { if (source) { source.value = d.text; refresh(); toast("Draft opened"); } });
      var del = document.createElement("button");
      del.type = "button"; del.className = "btn"; del.textContent = "Delete";
      del.setAttribute("aria-label", "Delete draft " + d.name);
      del.addEventListener("click", function () {
        var a = readDrafts(); a.splice(i, 1);
        try { localStorage.setItem(SAVE_KEY, JSON.stringify(a)); } catch (e) {}
        renderDrafts();
      });
      li.appendChild(sp); li.appendChild(open); li.appendChild(del);
      list.appendChild(li);
    });
  }
  on("btn-save", function () {
    var text = page === "table" ? $("table-md").value : page === "html2md" ? output.value : source ? source.value : "";
    var st = E.stats(text);
    var title = st.headingList.length ? st.headingList[0].text : "Untitled draft";
    var arr = readDrafts();
    arr.unshift({ name: title.slice(0, 60), text: text, words: st.words, at: Date.now() });
    arr = arr.slice(0, 3);
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(arr)); toast("Draft saved in this browser"); } catch (e) { toast("Could not save in this browser"); }
    renderDrafts();
  });

  /* ---------- PNG outline card ---------- */
  function drawCard() {
    var md = page === "table" ? $("table-md").value : page === "html2md" ? output.value : source ? source.value : "";
    var st = E.stats(md);
    var c = document.createElement("canvas");
    c.width = 1200; c.height = 630;
    var g = c.getContext("2d");
    g.fillStyle = "#13111C"; g.fillRect(0, 0, 1200, 630);
    g.strokeStyle = "rgba(167,139,250,0.07)"; g.lineWidth = 1;
    for (var x = 0; x <= 1200; x += 40) { g.beginPath(); g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, 630); g.stroke(); }
    for (var y = 0; y <= 630; y += 40) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(1200, y + 0.5); g.stroke(); }
    g.fillStyle = "#1C1929"; g.fillRect(40, 36, 1120, 558);
    g.strokeStyle = "#342E4B"; g.lineWidth = 2; g.strokeRect(41, 37, 1118, 556);
    g.fillStyle = "#A78BFA"; g.fillRect(40, 36, 8, 558);
    // plinth mark
    g.fillStyle = "#A78BFA"; g.beginPath(); g.roundRect(80, 66, 44, 44, 9); g.fill();
    g.fillStyle = "#13111C"; g.fillRect(90, 78, 24, 4); g.fillRect(90, 87, 18, 4); g.fillRect(90, 96, 21, 4);
    g.fillStyle = "#FBBF24"; g.fillRect(90, 78, 4, 22);
    // wordmark measured in its actual font
    g.font = '800 40px "Urbanist", sans-serif';
    g.fillStyle = "#F3F1F9"; g.textAlign = "left"; g.textBaseline = "alphabetic";
    g.fillText("Markplinth", 140, 101);
    var wm = g.measureText("Markplinth").width;
    var sx = 140 + wm + 28;
    g.fillStyle = "#4A4268"; g.fillRect(sx - 14, 72, 2, 34);
    g.font = '700 24px "Lato", sans-serif';
    g.fillStyle = "#C4B5FD";
    g.fillText("Document Outline Card", sx, 99);
    var modeLabel = { split: "Split view", write: "Write view", preview: "Preview view" }[state.mode] || "Split view";
    g.font = '600 20px "Inconsolata", monospace';
    g.fillStyle = "#B4AEC8"; g.textAlign = "right";
    g.fillText(modeLabel, 1120, 98);
    g.textAlign = "left";

    // metric tiles
    var tiles = [
      ["Words", st.words], ["Headings", st.headings], ["Tables", st.tables],
      ["Code blocks", st.codeBlocks], ["Links", st.links], ["Reading time", st.minutes + " min"]
    ];
    tiles.forEach(function (t, i) {
      var col = i % 3, row = Math.floor(i / 3);
      var tx = 80 + col * 220, ty = 146 + row * 150;
      g.fillStyle = "#252136"; g.beginPath(); g.roundRect(tx, ty, 204, 134, 10); g.fill();
      g.strokeStyle = "#342E4B"; g.lineWidth = 1.5; g.strokeRect(tx + 0.5, ty + 0.5, 203, 133);
      g.fillStyle = i === 1 ? "#FBBF24" : "#A78BFA"; g.fillRect(tx, ty + 18, 4, 28);
      g.font = '600 46px "Inconsolata", monospace';
      g.fillStyle = "#F3F1F9";
      g.fillText(String(t[1]), tx + 20, ty + 78);
      g.font = '700 19px "Lato", sans-serif';
      g.fillStyle = "#B4AEC8";
      g.fillText(t[0], tx + 20, ty + 112);
    });

    // outline structure: heading levels only, no heading text
    var ox = 750, oy = 146;
    g.fillStyle = "#252136"; g.beginPath(); g.roundRect(ox, oy, 370, 284, 10); g.fill();
    g.strokeStyle = "#342E4B"; g.strokeRect(ox + 0.5, oy + 0.5, 369, 283);
    g.font = '700 20px "Lato", sans-serif'; g.fillStyle = "#C4B5FD";
    g.fillText("Outline structure", ox + 20, oy + 34);
    var maxLvl = Math.max(1, Math.max.apply(null, st.levels));
    for (var L = 0; L < 6; L++) {
      var by = oy + 56 + L * 36;
      g.font = '600 18px "Inconsolata", monospace'; g.fillStyle = "#B4AEC8";
      g.fillText("H" + (L + 1), ox + 20, by + 16);
      g.fillStyle = "#1C1929"; g.fillRect(ox + 62, by, 240, 20);
      var w = Math.round(240 * st.levels[L] / maxLvl);
      g.fillStyle = L === 0 ? "#FBBF24" : "#A78BFA";
      if (w > 0) g.fillRect(ox + 62, by, Math.max(w, 6), 20);
      g.font = '600 18px "Inconsolata", monospace'; g.fillStyle = "#F3F1F9"; g.textAlign = "right";
      g.fillText(String(st.levels[L]), ox + 346, by + 16);
      g.textAlign = "left";
    }
    g.font = '400 18px "Lato", sans-serif'; g.fillStyle = "#B4AEC8";
    g.fillText("Structural metrics only. Document text stays private.", 80, 486);
    g.fillStyle = "#342E4B"; g.fillRect(80, 512, 1040, 1);
    g.font = '700 20px "Lato", sans-serif'; g.fillStyle = "#C4B5FD";
    g.fillText("Lines " + st.lines + "   \u00b7   Characters " + st.chars + "   \u00b7   Images " + st.images, 80, 552);
    g.font = '600 20px "Inconsolata", monospace'; g.fillStyle = "#FBBF24"; g.textAlign = "right";
    g.fillText("markplinth.vercel.app", 1120, 552);
    g.textAlign = "left";
    return c;
  }
  on("btn-png", function () {
    var fontsReady = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('800 40px "Urbanist"'), document.fonts.load('700 24px "Lato"'), document.fonts.load('600 20px "Inconsolata"')]).catch(function () {}) : Promise.resolve();
    fontsReady.then(function () {
      drawCard().toBlob(function (blob) {
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url; a.download = "markplinth-document-outline.png";
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
        toast("Outline PNG downloaded");
      }, "image/png");
    });
  });

  /* ---------- init (never writes localStorage) ---------- */
  if (page === "readme") buildReadme();
  if (page === "changelog") buildChangelog();
  setMode("split");
  applyHash();
  if (page === "toc") buildTocOut();
  refresh();
  renderDrafts();
  if (page === "table") updateTableOut();

  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("/sw.js").catch(function () {}); });
  }
})();
