/* Markplinth engine: GFM parser, sanitizer, converters, table builder, TOC, formatter, stripper, share codec. */
(function (root) {
  "use strict";

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  var NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0", copy: "\u00a9", reg: "\u00ae", mdash: "\u2014", ndash: "\u2013", hellip: "\u2026", lsquo: "\u2018", rsquo: "\u2019", ldquo: "\u201c", rdquo: "\u201d", bull: "\u2022", middot: "\u00b7", trade: "\u2122" };
  function decodeEntities(s) {
    return String(s).replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, function (m, e) {
      if (e[0] === "#") {
        var n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        if (!isFinite(n) || n <= 0 || n > 0x10ffff) return m;
        try { return String.fromCodePoint(n); } catch (err) { return m; }
      }
      var k = e.toLowerCase();
      return Object.prototype.hasOwnProperty.call(NAMED, k) ? NAMED[k] : m;
    });
  }
  function safeUrl(url, isImage) {
    var u = decodeEntities(String(url || "")).replace(/[\u0000-\u0020\u007f]+/g, "");
    if (!u) return null;
    var m = /^([a-z][a-z0-9+.-]*):/i.exec(u);
    if (m) {
      var scheme = m[1].toLowerCase();
      if (scheme === "http" || scheme === "https" || scheme === "mailto" || scheme === "tel") return u;
      if (isImage && /^data:image\/(png|jpe?g|gif|webp);base64,/i.test(u)) return u;
      return null;
    }
    return u;
  }

  function slugify(text) {
    return String(text).toLowerCase().trim()
      .replace(/<[^>]*>/g, "")
      .replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, "")
      .replace(/\s/g, "-");
  }
  function makeSlugger() {
    var seen = Object.create(null);
    return function (text) {
      var base = slugify(text);
      var s = base;
      while (Object.prototype.hasOwnProperty.call(seen, s)) { seen[base]++; s = base + "-" + seen[base]; }
      seen[s] = 0;
      return s;
    };
  }

  var ALLOWED = { a: 1, b: 1, strong: 1, i: 1, em: 1, u: 1, s: 1, del: 1, strike: 1, code: 1, kbd: 1, sub: 1, sup: 1, mark: 1, br: 1, hr: 1, img: 1, p: 1, div: 1, span: 1, blockquote: 1, pre: 1, ul: 1, ol: 1, li: 1, h1: 1, h2: 1, h3: 1, h4: 1, h5: 1, h6: 1, table: 1, thead: 1, tbody: 1, tr: 1, th: 1, td: 1, details: 1, summary: 1, dl: 1, dt: 1, dd: 1, abbr: 1, small: 1, center: 1, picture: 1, figure: 1, figcaption: 1, input: 1 };
  var DROP_CONTENT = { script: 1, style: 1, iframe: 1, object: 1, embed: 1, noscript: 1, template: 1, svg: 1, math: 1, textarea: 1, title: 1, head: 1, frame: 1, frameset: 1, applet: 1, noembed: 1, xmp: 1 };
  var VOID = { br: 1, hr: 1, img: 1, input: 1, wbr: 1, meta: 1, link: 1, source: 1, area: 1, base: 1, col: 1, embed: 1, param: 1, track: 1 };

  function parseAttrs(str) {
    var attrs = {};
    var re = /([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>\x60]+)))?/g;
    var m;
    while ((m = re.exec(str))) {
      var name = m[1].toLowerCase();
      var val = m[2] != null ? m[2] : m[3] != null ? m[3] : m[4] != null ? m[4] : "";
      if (!(name in attrs)) attrs[name] = val;
    }
    return attrs;
  }

  function sanitizeHtml(html) {
    var src = String(html);
    var out = "";
    var i = 0;
    var dropStack = [];
    while (i < src.length) {
      var lt = src.indexOf(String.fromCharCode(60), i);
      if (lt === -1) { if (!dropStack.length) out += esc(decodeEntities(src.slice(i))); break; }
      if (lt > i && !dropStack.length) out += esc(decodeEntities(src.slice(i, lt)));
      if (src.startsWith(String.fromCharCode(60) + "!--", lt)) { var e = src.indexOf("-->", lt + 4); i = e === -1 ? src.length : e + 3; continue; }
      if (src[lt + 1] === "!" || src[lt + 1] === "?") { var e2 = src.indexOf(">", lt); i = e2 === -1 ? src.length : e2 + 1; continue; }
      var m = /^<\s*(\/?)\s*([a-zA-Z][a-zA-Z0-9-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/.exec(src.slice(lt));
      if (!m) { if (!dropStack.length) out += "&lt;"; i = lt + 1; continue; }
      var closing = m[1] === "/";
      var tag = m[2].toLowerCase();
      i = lt + m[0].length;
      if (DROP_CONTENT[tag]) {
        if (!closing) {
          var selfClose = /\/\s*$/.test(m[3]);
          if (!selfClose && !VOID[tag]) dropStack.push(tag);
        } else if (dropStack.length && dropStack[dropStack.length - 1] === tag) dropStack.pop();
        continue;
      }
      if (dropStack.length) continue;
      if (!ALLOWED[tag]) continue;
      if (closing) { if (!VOID[tag]) out += "</" + tag + ">"; continue; }
      var a = parseAttrs(m[3]);
      var keep = "";
      if (tag === "a") {
        var href = a.href != null ? safeUrl(a.href, false) : null;
        if (href != null) keep += ' href="' + esc(href) + '"';
        if (a.title) keep += ' title="' + esc(decodeEntities(a.title)) + '"';
        if (href && /^https?:/i.test(href)) keep += ' rel="noopener noreferrer"';
      } else if (tag === "img") {
        var s = a.src != null ? safeUrl(a.src, true) : null;
        if (s == null) continue;
        keep += ' src="' + esc(s) + '" alt="' + esc(decodeEntities(a.alt || "")) + '" loading="lazy"';
        if (a.title) keep += ' title="' + esc(decodeEntities(a.title)) + '"';
      } else if (tag === "input") {
        if ((a.type || "").toLowerCase() !== "checkbox") continue;
        out += '<span class="task-box' + ("checked" in a ? " is-checked" : "") + '" role="img" aria-label="' + ("checked" in a ? "Completed task" : "Open task") + '">' + ("checked" in a ? "\u2713" : "") + "</span>";
        continue;
      } else if (tag === "td" || tag === "th") {
        var al = (a.align || "").toLowerCase();
        if (!al && a.style) { var am = /text-align\s*:\s*(left|center|right)/i.exec(a.style); if (am) al = am[1].toLowerCase(); }
        if (al === "left" || al === "center" || al === "right") keep += ' class="ta-' + al + '"';
        if (/^\d+$/.test(a.colspan || "")) keep += ' colspan="' + a.colspan + '"';
      } else if (tag === "ol") {
        if (/^\d+$/.test(a.start || "")) keep += ' start="' + a.start + '"';
      } else if (tag === "code") {
        if (/^language-[\w+-]+$/.test(a.class || "")) keep += ' class="' + a.class + '"';
      } else if (tag === "details") {
        if ("open" in a) keep += " open";
      }
      out += String.fromCharCode(60) + tag + keep + ">";
    }
    return out;
  }

  function inline(text, ctx) {
    var s = String(text);
    var out = "";
    var i = 0;
    var n = s.length;
    while (i < n) {
      var c = s[i];
      if (c === "\\") {
        if (i + 1 < n && /[\\`*_{}\[\]()#+\-.!~<>|&"']/.test(s[i + 1])) { out += esc(s[i + 1]); i += 2; continue; }
        if (s[i + 1] === "\n") { out += "<br />\n"; i += 2; continue; }
        out += "\\"; i++; continue;
      }
      if (c === "\x60") {
        var run = /^\x60+/.exec(s.slice(i))[0];
        var close = -1, j = i + run.length;
        while (j < n) {
          var k = s.indexOf("\x60", j);
          if (k === -1) break;
          var r2 = /^\x60+/.exec(s.slice(k))[0];
          if (r2.length === run.length) { close = k; break; }
          j = k + r2.length;
        }
        if (close !== -1) {
          var code = s.slice(i + run.length, close).replace(/\n/g, " ");
          if (code.length > 1 && code[0] === " " && code[code.length - 1] === " " && code.trim()) code = code.slice(1, -1);
          out += "<code>" + esc(code) + "</code>";
          i = close + run.length; continue;
        }
        out += run; i += run.length; continue;
      }
      if (c === String.fromCharCode(60)) {
        var rest = s.slice(i);
        var auto = /^<((?:https?|mailto):[^\s<>]+)>/i.exec(rest);
        if (auto) {
          var href = safeUrl(auto[1], false);
          var label = auto[1].replace(/^mailto:/i, "");
          out += href ? '<a href="' + esc(href) + '">' + esc(label) + "</a>" : esc(auto[1]);
          i += auto[0].length; continue;
        }
        var tagm = /^<\/?[a-zA-Z][a-zA-Z0-9-]*(?:\s(?:[^>"']|"[^"]*"|'[^']*'))*\/?>/.exec(rest) || /^<!--[\s\S]*?-->/.exec(rest);
        if (tagm) { out += sanitizeHtml(tagm[0]); i += tagm[0].length; continue; }
        out += "&lt;"; i++; continue;
      }
      if (c === "!" && s[i + 1] === "[") {
        var img = parseLink(s, i + 1);
        if (img) {
          var src = safeUrl(img.url, true);
          if (src != null) out += '<img src="' + esc(src) + '" alt="' + esc(plainInline(img.text)) + '" loading="lazy"' + (img.title ? ' title="' + esc(img.title) + '"' : "") + " />";
          else out += esc(plainInline(img.text));
          i = img.end; continue;
        }
      }
      if (c === "[") {
        var lk = parseLink(s, i);
        if (lk) {
          var h = safeUrl(lk.url, false);
          var inner = inline(lk.text, ctx);
          if (h != null) out += '<a href="' + esc(h) + '"' + (lk.title ? ' title="' + esc(lk.title) + '"' : "") + ">" + inner + "</a>";
          else out += inner;
          i = lk.end; continue;
        }
      }
      if (c === "*" || c === "_") {
        var em = emphasis(s, i, ctx);
        if (em) { out += em.html; i = em.end; continue; }
      }
      if (c === "~" && s[i + 1] === "~") {
        var end = s.indexOf("~~", i + 2);
        if (end > i + 2) { out += "<del>" + inline(s.slice(i + 2, end), ctx) + "</del>"; i = end + 2; continue; }
      }
      if (c === "&") {
        var ent = /^&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/i.exec(s.slice(i));
        if (ent) { out += esc(decodeEntities(ent[0])); i += ent[0].length; continue; }
        out += "&amp;"; i++; continue;
      }
      if (c === "\n") {
        var prevHard = i >= 2 && s[i - 1] === " " && s[i - 2] === " ";
        if (prevHard) out = out.replace(/ +$/, "") + "<br />\n";
        else out += "\n";
        i++; continue;
      }
      if (c === ">") { out += "&gt;"; i++; continue; }
      if (c === '"') { out += "&quot;"; i++; continue; }
      out += c; i++;
    }
    return out;
  }

  function emphasis(s, i, ctx) {
    var ch = s[i];
    var run = 0; while (s[i + run] === ch) run++;
    var after = s[i + run];
    if (after == null || /\s/.test(after)) return null;
    if (ch === "_" && i > 0 && /[\p{L}\p{N}]/u.test(s[i - 1])) return null;
    var use = Math.min(run, 3);
    var start = i + run;
    var j = start;
    while (j < s.length) {
      if (s[j] === "\\") { j += 2; continue; }
      if (s[j] === "\x60") { var r = /^\x60+/.exec(s.slice(j))[0]; var c2 = s.indexOf(r, j + r.length); j = c2 === -1 ? j + r.length : c2 + r.length; continue; }
      if (s[j] === ch) {
        var crun = 0; while (s[j + crun] === ch) crun++;
        var before = s[j - 1];
        var okClose = before != null && !/\s/.test(before) && !(ch === "_" && s[j + crun] && /[\p{L}\p{N}]/u.test(s[j + crun]));
        if (okClose && crun >= 1) {
          var take = crun >= use ? use : crun;
          var innerSrc = s.slice(start, j + crun - take);
          var innerHtml = inline(innerSrc, ctx);
          var html = take === 1 ? "<em>" + innerHtml + "</em>" : take === 2 ? "<strong>" + innerHtml + "</strong>" : "<strong><em>" + innerHtml + "</em></strong>";
          return { html: html, end: j + crun };
        }
        j += crun; continue;
      }
      j++;
    }
    return null;
  }

  function parseLink(s, i) {
    var depth = 0, j = i;
    for (; j < s.length; j++) {
      if (s[j] === "\\") { j++; continue; }
      if (s[j] === "[") depth++;
      else if (s[j] === "]") { depth--; if (depth === 0) break; }
    }
    if (j >= s.length || s[j + 1] !== "(") return null;
    var text = s.slice(i + 1, j);
    var k = j + 2, d = 0, url = "", title = "";
    while (k < s.length && /\s/.test(s[k])) k++;
    if (s[k] === String.fromCharCode(60)) { var e = s.indexOf(">", k); if (e === -1) return null; url = s.slice(k + 1, e); k = e + 1; }
    else {
      var st = k;
      while (k < s.length) {
        if (s[k] === "\\") { k += 2; continue; }
        if (s[k] === "(") d++;
        if (s[k] === ")") { if (d === 0) break; d--; }
        if (/\s/.test(s[k])) break;
        k++;
      }
      url = s.slice(st, k).replace(/\\(.)/g, "$1");
    }
    while (k < s.length && /\s/.test(s[k])) k++;
    if (s[k] === '"' || s[k] === "'") {
      var q = s[k]; var e3 = s.indexOf(q, k + 1); if (e3 === -1) return null; title = s.slice(k + 1, e3); k = e3 + 1;
      while (k < s.length && /\s/.test(s[k])) k++;
    }
    if (s[k] !== ")") return null;
    return { text: text, url: url, title: decodeEntities(title), end: k + 1 };
  }

  function plainInline(t) {
    return decodeEntities(String(t).replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[\x60*_~]/g, "").replace(/<[^>]*>/g, ""));
  }

  function splitTableRow(line) {
    var s = line.trim();
    if (s[0] === "|") s = s.slice(1);
    if (s[s.length - 1] === "|" && s[s.length - 2] !== "\\") s = s.slice(0, -1);
    var cells = [], cur = "", code = false;
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (c === "\\" && s[i + 1] === "|") { cur += "|"; i++; continue; }
      if (c === "\x60") code = !code;
      if (c === "|" && !code) { cells.push(cur.trim()); cur = ""; continue; }
      cur += c;
    }
    cells.push(cur.trim());
    return cells;
  }
  function isDelimRow(line) {
    if (line.indexOf("|") === -1 && !/^\s*:?-+:?\s*$/.test(line)) return false;
    if (line.indexOf("-") === -1) return false;
    var cells = splitTableRow(line);
    return cells.length > 0 && cells.every(function (c) { return /^:?-+:?$/.test(c); });
  }
  function alignOf(c) { var l = c[0] === ":", r = c[c.length - 1] === ":"; return l && r ? "center" : r ? "right" : l ? "left" : ""; }

  var LIST_RE = /^(\s*)([-*+]|\d{1,9}[.)])(\s+|$)(.*)$/;
  var HR_RE = /^ {0,3}((\*\s*){3,}|(-\s*){3,}|(_\s*){3,})$/;
  var FENCE_RE = /^ {0,3}(\x60{3,}|~{3,})\s*([^\s\x60]*)/;

  function isBlockStart(lines, i) {
    var l = lines[i];
    if (/^ {0,3}#{1,6}(\s|$)/.test(l) || FENCE_RE.test(l) || /^ {0,3}>/.test(l) || HR_RE.test(l)) return true;
    var lm = LIST_RE.exec(l);
    if (lm && lm[4].trim() && (!/^\d/.test(lm[2]) || /^1[.)]/.test(lm[2]))) return true;
    if (l.indexOf("|") !== -1 && i + 1 < lines.length && isDelimRow(lines[i + 1])) return true;
    return false;
  }

  function parseBlocks(lines, ctx) {
    var html = "";
    var i = 0;
    while (i < lines.length) {
      var line = lines[i];
      if (!line.trim()) { i++; continue; }
      var fence = FENCE_RE.exec(line);
      if (fence) {
        var marker = fence[1][0], len = fence[1].length, buf = [];
        i++;
        var closeRe = new RegExp("^ {0,3}" + (marker === "\x60" ? "\x60" : "~") + "{" + len + ",}\\s*$");
        while (i < lines.length) {
          if (closeRe.test(lines[i])) { i++; break; }
          buf.push(lines[i]); i++;
        }
        var lang = fence[2] ? fence[2].replace(/[^\w+-]/g, "") : "";
        html += "<pre><code" + (lang ? ' class="language-' + lang + '"' : "") + ">" + esc(buf.join("\n")) + (buf.length ? "\n" : "") + "</code></pre>\n";
        ctx.codeBlocks++;
        continue;
      }
      var atx = /^ {0,3}(#{1,6})(?:\s+(.*?))?\s*$/.exec(line);
      if (atx) {
        var txt = (atx[2] || "").replace(/\s+#+\s*$/, "");
        if (atx[2] == null && line.trim().replace(/#/g, "") !== "") { atx = null; }
        if (atx) { html += heading(atx[1].length, txt, ctx); i++; continue; }
      }
      if (HR_RE.test(line)) { html += "<hr />\n"; i++; continue; }
      if (/^ {0,3}>/.test(line)) {
        var bq = [];
        while (i < lines.length && lines[i].trim() && /^ {0,3}>/.test(lines[i])) { bq.push(lines[i].replace(/^ {0,3}> ?/, "")); i++; }
        while (i < lines.length && lines[i].trim() && !isBlockStart(lines, i)) { bq.push(lines[i]); i++; }
        html += "<blockquote>\n" + parseBlocks(bq, ctx) + "</blockquote>\n";
        continue;
      }
      if (line.indexOf("|") !== -1 && i + 1 < lines.length && isDelimRow(lines[i + 1]) && splitTableRow(line).length === splitTableRow(lines[i + 1]).length) {
        var head = splitTableRow(line);
        var aligns = splitTableRow(lines[i + 1]).map(alignOf);
        i += 2;
        var rows = [];
        while (i < lines.length && lines[i].trim() && lines[i].indexOf("|") !== -1 && !FENCE_RE.test(lines[i])) { rows.push(splitTableRow(lines[i])); i++; }
        var t = '<div class="table-wrap"><table>\n<thead><tr>';
        head.forEach(function (c, k) { t += "<th" + (aligns[k] ? ' class="ta-' + aligns[k] + '"' : "") + ">" + inline(c, ctx) + "</th>"; });
        t += "</tr></thead>\n<tbody>\n";
        rows.forEach(function (r) {
          t += "<tr>";
          for (var k = 0; k < head.length; k++) t += "<td" + (aligns[k] ? ' class="ta-' + aligns[k] + '"' : "") + ">" + inline(r[k] || "", ctx) + "</td>";
          t += "</tr>\n";
        });
        t += "</tbody>\n</table></div>\n";
        html += t; ctx.tables++;
        continue;
      }
      var lm = LIST_RE.exec(line);
      if (lm && !HR_RE.test(line)) {
        var res = parseList(lines, i, ctx);
        html += res.html; i = res.next; continue;
      }
      if (/^( {4}|\t)\S/.test(line)) {
        var cb = [];
        while (i < lines.length && (/^( {4}|\t)/.test(lines[i]) || !lines[i].trim())) {
          if (!lines[i].trim() && !(i + 1 < lines.length && /^( {4}|\t)/.test(lines[i + 1]))) break;
          cb.push(lines[i].replace(/^( {4}|\t)/, "")); i++;
        }
        html += "<pre><code>" + esc(cb.join("\n")) + "\n</code></pre>\n"; ctx.codeBlocks++;
        continue;
      }
      if (/^ {0,3}<\/?[a-zA-Z!]/.test(line)) {
        var hb = [];
        while (i < lines.length && lines[i].trim()) { hb.push(lines[i]); i++; }
        html += sanitizeHtml(hb.join("\n")) + "\n";
        continue;
      }
      var para = [];
      var setext = 0;
      while (i < lines.length && lines[i].trim()) {
        if (para.length && isBlockStart(lines, i)) break;
        if (para.length && /^ {0,3}(=+|-+)\s*$/.test(lines[i])) { setext = /^=/.test(lines[i].trim()) ? 1 : 2; i++; break; }
        para.push(lines[i]); i++;
      }
      if (setext) { html += heading(setext, para.join("\n").trim(), ctx); continue; }
      html += "<p>" + inline(para.join("\n"), ctx) + "</p>\n";
    }
    return html;
  }

  function heading(lvl, txt, ctx) {
    var plain = plainInline(txt);
    var id = ctx.slug(plain);
    ctx.headings.push({ level: lvl, text: plain, id: id });
    return "<h" + lvl + ' id="' + esc(id) + '">' + inline(txt, ctx) + "</h" + lvl + ">\n";
  }

  function indentOf(s) { return /^[ \t]*/.exec(s)[0].replace(/\t/g, "    ").length; }

  function parseList(lines, i, ctx) {
    var first = LIST_RE.exec(lines[i]);
    var baseIndent = indentOf(lines[i]);
    var ordered = /^\d/.test(first[2]);
    var start = ordered ? parseInt(first[2], 10) : 1;
    var items = [];
    var loose = false;
    var cur = null;
    var blankPending = false;
    while (i < lines.length) {
      var line = lines[i];
      if (!line.trim()) { blankPending = true; i++; continue; }
      var ind = indentOf(line);
      var m = LIST_RE.exec(line);
      if (m && !HR_RE.test(line) && ind <= baseIndent + 1) {
        if (items.length && /^\d/.test(m[2]) !== ordered) break;
        if (blankPending && items.length) loose = true;
        var lead = /^[ \t]*/.exec(line)[0].length;
        cur = { lines: [m[4]], contentIndent: lead + m[2].length + Math.max(1, m[3].length) };
        items.push(cur);
        blankPending = false;
        i++; continue;
      }
      if (!cur) break;
      if (ind >= baseIndent + 2) {
        if (blankPending) { loose = true; cur.lines.push(""); }
        var exp = line.replace(/\t/g, "    ");
        var strip = Math.min(indentOf(exp), Math.max(cur.contentIndent, baseIndent + 2));
        cur.lines.push(exp.slice(strip));
        blankPending = false; i++; continue;
      }
      if (blankPending) break;
      if (isBlockStart(lines, i) && !LIST_RE.test(line)) break;
      if (HR_RE.test(line)) break;
      cur.lines.push(line.trim()); i++;
    }
    var tag = ordered ? "ol" : "ul";
    var html = String.fromCharCode(60) + tag + (ordered && start !== 1 ? ' start="' + start + '"' : "") + ">\n";
    var isTask = false;
    items.forEach(function (it) {
      var body = it.lines;
      var task = /^\[([ xX])\](?:\s+(.*))?$/.exec(body[0]);
      var prefix = "";
      if (task) {
        isTask = true;
        body = body.slice(); body[0] = task[2] || "";
        prefix = '<span class="task-box' + (task[1] !== " " ? " is-checked" : "") + '" role="img" aria-label="' + (task[1] !== " " ? "Completed task" : "Open task") + '">' + (task[1] !== " " ? "\u2713" : "") + "</span> ";
      }
      var hasBlocks = body.some(function (b, k) { return k > 0 && (!b.trim() || LIST_RE.test(b) || /^ {0,3}(\x60{3}|~{3}|>|#{1,6}\s)/.test(b) || /^( {4}|\t)\S/.test(b)); });
      var inner;
      if (!loose && !hasBlocks) inner = inline(body.join("\n"), ctx);
      else {
        inner = parseBlocks(body, ctx);
        if (!loose) inner = inner.replace(/^<p>([\s\S]*?)<\/p>\n/, "$1\n");
      }
      html += "<li" + (task ? ' class="task-item"' : "") + ">" + prefix + inner.replace(/\n$/, "") + "</li>\n";
    });
    html += "</" + tag + ">\n";
    if (isTask) html = html.replace(new RegExp("^" + String.fromCharCode(60) + "(ul|ol)"), String.fromCharCode(60) + "$1 class=\"task-list\"");
    return { html: html, next: i };
  }

  function normalize(md) { return String(md == null ? "" : md).replace(/\r\n?/g, "\n").replace(/^\uFEFF/, ""); }

  function render(md) {
    var ctx = { slug: makeSlugger(), headings: [], tables: 0, codeBlocks: 0 };
    var html = parseBlocks(normalize(md).split("\n"), ctx);
    return { html: html, headings: ctx.headings, tables: ctx.tables, codeBlocks: ctx.codeBlocks };
  }

  function stripInline(l) {
    var codes = [];
    l = l.replace(/(\x60+)([\s\S]*?)\1/g, function (m, t, c) { codes.push(c.trim()); return "\u0000" + (codes.length - 1) + "\u0000"; });
    l = l.replace(/<!--[\s\S]*?-->/g, "");
    l = l.replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1");
    l = l.replace(/\[([^\]]*)\]\(([^)\s]*)(?:\s+"[^"]*")?\)/g, "$1");
    l = l.replace(/\[([^\]]*)\]\[[^\]]*\]/g, "$1");
    l = l.replace(/<((?:https?|mailto):[^>]+)>/gi, "$1");
    l = l.replace(/<\/?[a-zA-Z][^>]*>/g, "");
    l = l.replace(/(\*\*\*|___)(.+?)\1/g, "$2");
    l = l.replace(/(\*\*|__)(.+?)\1/g, "$2");
    l = l.replace(/(^|[^\w*])\*(?!\s)(.+?)\*(?!\w)/g, "$1$2");
    l = l.replace(/(^|[^\w_])_(?!\s)(.+?)_(?!\w)/g, "$1$2");
    l = l.replace(/~~(.+?)~~/g, "$1");
    l = l.replace(/\\([\\`*_{}\[\]()#+\-.!~>])/g, "$1");
    l = decodeEntities(l);
    l = l.replace(/\u0000(\d+)\u0000/g, function (m, k) { return codes[+k]; });
    return l.replace(/\s+$/, "");
  }

  function toPlainText(md) {
    var src = normalize(md);
    var lines = src.split("\n");
    var out = [];
    var inFence = false;
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i];
      if (/^ {0,3}(\x60{3,}|~{3,})/.test(l)) { inFence = !inFence; continue; }
      if (inFence) { out.push(l); continue; }
      if (isDelimRow(l) && i > 0 && lines[i - 1].indexOf("|") !== -1) continue;
      if (HR_RE.test(l)) { out.push(""); continue; }
      if (/^ {0,3}(=+|-+)\s*$/.test(l) && i > 0 && lines[i - 1].trim() && out.length) { continue; }
      l = l.replace(/^ {0,3}#{1,6}\s+/, "").replace(/\s+#+\s*$/, "");
      l = l.replace(/^(\s*>\s?)+/, "");
      l = l.replace(/^(\s*)([-*+]|\d{1,9}[.)])\s+/, "$1");
      l = l.replace(/^\s*\[[ xX]\]\s+/, "");
      if (l.indexOf("|") !== -1 && (/^\s*\|/.test(l) || (i + 1 < lines.length && isDelimRow(lines[i + 1])))) {
        l = splitTableRow(l).join("  ");
      }
      if (/^\s*\[[^\]]+\]:\s+\S+/.test(l)) continue;
      out.push(stripInline(l));
    }
    var res = out.join("\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
    return res ? res + "\n" : "";
  }

  function stats(md) {
    var src = normalize(md);
    var r = render(src);
    var plain = toPlainText(src);
    var words = (plain.match(/[\p{L}\p{N}][\p{L}\p{N}'\u2019_-]*/gu) || []).length;
    var links = (src.match(/(^|[^!])\[[^\]]*\]\([^)]*\)/g) || []).length + (src.match(/<(?:https?):[^>]+>/g) || []).length;
    var images = (src.match(/!\[[^\]]*\]\([^)]*\)/g) || []).length;
    var levels = [0, 0, 0, 0, 0, 0];
    r.headings.forEach(function (h) { levels[h.level - 1]++; });
    return {
      words: words, chars: src.length, lines: src ? src.split("\n").length : 0,
      headings: r.headings.length, levels: levels, tables: r.tables, codeBlocks: r.codeBlocks,
      links: links, images: images, minutes: words ? Math.max(1, Math.ceil(words / 225)) : 0,
      headingList: r.headings
    };
  }

  function parseHtmlTree(html) {
    var src = String(html);
    var rootN = { tag: "#root", attrs: {}, children: [] };
    var stack = [rootN];
    var i = 0;
    function addText(t) { if (t) stack[stack.length - 1].children.push({ text: decodeEntities(t) }); }
    while (i < src.length) {
      var lt = src.indexOf(String.fromCharCode(60), i);
      if (lt === -1) { addText(src.slice(i)); break; }
      addText(src.slice(i, lt));
      if (src.startsWith(String.fromCharCode(60) + "!--", lt)) { var e = src.indexOf("-->", lt + 4); i = e === -1 ? src.length : e + 3; continue; }
      var m = /^<\s*(\/?)\s*([a-zA-Z][a-zA-Z0-9-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/.exec(src.slice(lt));
      if (!m) {
        if (/^<![^>]*>/.test(src.slice(lt))) { var g = src.indexOf(">", lt); i = g === -1 ? src.length : g + 1; continue; }
        addText(String.fromCharCode(60)); i = lt + 1; continue;
      }
      i = lt + m[0].length;
      var tag = m[2].toLowerCase();
      if (m[1] === "/") {
        for (var k = stack.length - 1; k > 0; k--) { if (stack[k].tag === tag) { stack.length = k; break; } }
        continue;
      }
      var node = { tag: tag, attrs: parseAttrs(m[3]), children: [] };
      var top = stack[stack.length - 1];
      if ((tag === "li" && top.tag === "li") || (/^(td|th)$/.test(tag) && /^(td|th)$/.test(top.tag)) || (tag === "tr" && top.tag === "tr") || (/^(p)$/.test(top.tag) && /^(p|div|ul|ol|table|h[1-6]|blockquote|pre)$/.test(tag))) stack.pop();
      stack[stack.length - 1].children.push(node);
      if (DROP_CONTENT[tag]) {
        var close = src.toLowerCase().indexOf("</" + tag, i);
        if (close === -1) { i = src.length; } else { var gt = src.indexOf(">", close); i = gt === -1 ? src.length : gt + 1; }
        stack[stack.length - 1].children.pop();
        continue;
      }
      if (!VOID[tag] && !/\/\s*$/.test(m[3])) stack.push(node);
    }
    return rootN;
  }

  function textOf(node) {
    if (node.text != null) return node.text;
    return node.children.map(textOf).join("");
  }

  function htmlToMarkdown(html) {
    var tree = parseHtmlTree(html);
    var md = blocksMd(tree.children);
    return md.replace(/[ \t]+\n/g, function (m) { return / {2}\n$/.test(m) ? "  \n" : "\n"; }).replace(/\n{3,}/g, "\n\n").trim() + "\n";
  }

  function blocksMd(nodes) {
    var out = "";
    var inlineBuf = "";
    function flush() { var t = inlineBuf.replace(/[ \t\n]+/g, " ").trim(); if (t) out += t + "\n\n"; inlineBuf = ""; }
    nodes.forEach(function (n) {
      if (n.text != null) { inlineBuf += n.text; return; }
      var t = n.tag;
      if (/^h[1-6]$/.test(t)) { flush(); out += "#".repeat(+t[1]) + " " + inlineMd(n.children).replace(/\s+/g, " ").trim() + "\n\n"; return; }
      if (t === "p") { flush(); var p = inlineMd(n.children).replace(/[ \t\n]+/g, " ").trim(); if (p) out += p + "\n\n"; return; }
      if (t === "br") { inlineBuf += "\n"; return; }
      if (t === "hr") { flush(); out += "---\n\n"; return; }
      if (t === "pre") {
        flush();
        var codeNode = n.children.find(function (c) { return c.tag === "code"; });
        var lang = "";
        if (codeNode) { var cm = /(?:language-|lang-)([\w+-]+)/.exec(codeNode.attrs.class || ""); if (cm) lang = cm[1]; }
        var code = textOf(codeNode || n).replace(/\n$/, "");
        var fence = code.indexOf("\x60\x60\x60") !== -1 ? "~~~" : "\x60\x60\x60";
        out += fence + lang + "\n" + code + "\n" + fence + "\n\n";
        return;
      }
      if (t === "blockquote") {
        flush();
        var inner = blocksMd(n.children).trim();
        out += inner.split("\n").map(function (l) { return l ? "> " + l : ">"; }).join("\n") + "\n\n";
        return;
      }
      if (t === "ul" || t === "ol") { flush(); out += listMd(n, 0) + "\n"; return; }
      if (t === "table") { flush(); out += tableToMd(n) + "\n\n"; return; }
      if (/^(div|section|article|main|header|footer|aside|figure|details|body|html|center|nav|fieldset)$/.test(t)) { flush(); out += blocksMd(n.children); return; }
      if (t === "summary" || t === "figcaption" || t === "dt") { flush(); out += "**" + inlineMd(n.children).trim() + "**\n\n"; return; }
      if (t === "dd") { flush(); out += inlineMd(n.children).trim() + "\n\n"; return; }
      inlineBuf += inlineMd([n]);
    });
    flush();
    return out;
  }

  function listMd(node, depth) {
    var ordered = node.tag === "ol";
    var idx = parseInt(node.attrs.start || "1", 10) || 1;
    var lines = [];
    node.children.forEach(function (li) {
      if (li.tag !== "li") return;
      var marker = ordered ? (idx++) + ". " : "- ";
      var task = "";
      var kids = li.children.slice();
      var cbIdx = kids.findIndex(function (c) { return c.tag === "input" && (c.attrs.type || "").toLowerCase() === "checkbox"; });
      if (cbIdx !== -1) { task = "checked" in kids[cbIdx] ? "[x] " : "[ ] "; kids.splice(cbIdx, 1); }
      var head = "", sub = "";
      var inlineKids = [], blockKids = [];
      kids.forEach(function (c) {
        if (c.tag && /^(ul|ol|pre|table|blockquote|p|div)$/.test(c.tag)) blockKids.push(c); else inlineKids.push(c);
      });
      head = inlineMd(inlineKids).replace(/\s+/g, " ").trim();
      blockKids.forEach(function (b) {
        if (b.tag === "ul" || b.tag === "ol") sub += listMd(b, depth + 1);
        else {
          var bm = blocksMd(b.tag === "p" ? [b] : b.tag === "div" ? b.children : [b]).trim();
          if (!head && (b.tag === "p" || b.tag === "div")) { head = bm; return; }
          if (bm) sub += bm.split("\n").map(function (l) { return l ? " ".repeat(marker.length) + l : ""; }).join("\n") + "\n";
        }
      });
      lines.push(" ".repeat(depth * 4) + marker + task + head);
      if (sub) lines.push(sub.replace(/\n$/, ""));
    });
    return lines.join("\n") + "\n";
  }

  function tableToMd(table) {
    var rows = [];
    (function walk(n) { n.children.forEach(function (c) { if (c.tag === "tr") rows.push(c); else if (c.children) walk(c); }); })(table);
    if (!rows.length) return "";
    var aligns = [];
    var data = rows.map(function (tr, ri) {
      return tr.children.filter(function (c) { return c.tag === "td" || c.tag === "th"; }).map(function (c, ci) {
        var al = (c.attrs.align || "").toLowerCase();
        if (!al && c.attrs.style) { var am = /text-align\s*:\s*(left|center|right)/i.exec(c.attrs.style); if (am) al = am[1].toLowerCase(); }
        if (al && !aligns[ci]) aligns[ci] = al;
        return inlineMd(c.children).replace(/\s+/g, " ").trim().replace(/\|/g, "\\|");
      });
    });
    var cols = Math.max.apply(null, data.map(function (r) { return r.length; }));
    function row(r) { var a = []; for (var k = 0; k < cols; k++) a.push(r[k] || ""); return "| " + a.join(" | ") + " |"; }
    var delim = [];
    for (var k = 0; k < cols; k++) { var a = aligns[k]; delim.push(a === "center" ? ":---:" : a === "right" ? "---:" : a === "left" ? ":---" : "---"); }
    return [row(data[0]), "| " + delim.join(" | ") + " |"].concat(data.slice(1).map(row)).join("\n");
  }

  function inlineMd(nodes) {
    var out = "";
    nodes.forEach(function (n) {
      if (n.text != null) { out += n.text.replace(/\s+/g, " "); return; }
      var t = n.tag;
      var inner = function () { return inlineMd(n.children); };
      if (t === "strong" || t === "b") { var s = inner(); var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s); out += m[2] ? m[1] + "**" + m[2] + "**" + m[3] : s; return; }
      if (t === "em" || t === "i") { var s2 = inner(); var m2 = /^(\s*)([\s\S]*?)(\s*)$/.exec(s2); out += m2[2] ? m2[1] + "*" + m2[2] + "*" + m2[3] : s2; return; }
      if (t === "del" || t === "s" || t === "strike") { out += "~~" + inner().trim() + "~~"; return; }
      if (t === "code" || t === "kbd" || t === "samp") { var c = textOf(n); var tick = c.indexOf("\x60") !== -1 ? "\x60\x60" : "\x60"; var pad = c.indexOf("\x60") !== -1 ? " " : ""; out += tick + pad + c + pad + tick; return; }
      if (t === "a") { var href = safeUrl(n.attrs.href || "", false); var txt = inner().trim() || href || ""; out += href ? "[" + txt + "](" + href + (n.attrs.title ? ' "' + n.attrs.title + '"' : "") + ")" : txt; return; }
      if (t === "img") { var src = safeUrl(n.attrs.src || "", true); if (src) out += "![" + (n.attrs.alt || "") + "](" + src + (n.attrs.title ? ' "' + n.attrs.title + '"' : "") + ")"; else out += n.attrs.alt || ""; return; }
      if (t === "br") { out += "  \n"; return; }
      if (t === "input") return;
      out += inner();
    });
    return out;
  }

  function buildPipeTable(grid, aligns, hasHeader) {
    var cols = grid[0] ? grid[0].length : 0;
    function cell(v) { return String(v == null ? "" : v).replace(/\r?\n/g, " ").replace(/\\?\|/g, "\\|").trim(); }
    var widths = [];
    for (var c = 0; c < cols; c++) {
      var w = 3;
      grid.forEach(function (r) { w = Math.max(w, cell(r[c]).length); });
      widths.push(w);
    }
    function pad(v, c) {
      var s = cell(v), a = (aligns && aligns[c]) || "none";
      var diff = widths[c] - s.length;
      if (a === "right") return " ".repeat(diff) + s;
      if (a === "center") { var l = Math.floor(diff / 2); return " ".repeat(l) + s + " ".repeat(diff - l); }
      return s + " ".repeat(diff);
    }
    var header = hasHeader === false ? new Array(cols).fill("") : grid[0];
    var body = hasHeader === false ? grid : grid.slice(1);
    var lines = ["| " + header.map(pad).join(" | ") + " |"];
    var d = [];
    for (var k = 0; k < cols; k++) {
      var a = (aligns && aligns[k]) || "none";
      var w2 = widths[k];
      if (a === "left") d.push(":" + "-".repeat(Math.max(2, w2 - 1)));
      else if (a === "center") d.push(":" + "-".repeat(Math.max(1, w2 - 2)) + ":");
      else if (a === "right") d.push("-" + "-".repeat(Math.max(1, w2 - 2)) + ":");
      else d.push("-" + "-".repeat(w2 - 1));
    }
    lines.push("| " + d.join(" | ") + " |");
    body.forEach(function (r) { var rr = r.slice(); while (rr.length < cols) rr.push(""); lines.push("| " + rr.map(pad).join(" | ") + " |"); });
    return lines.join("\n") + "\n";
  }

  function buildToc(md, opts) {
    opts = opts || {};
    var min = opts.min || 2, max = opts.max || 3;
    var hs = render(md).headings.filter(function (h) { return h.level >= min && h.level <= max; });
    if (!hs.length) return "";
    var base = Math.min.apply(null, hs.map(function (h) { return h.level; }));
    return hs.map(function (h) {
      var label = h.text.replace(/([\[\]])/g, "\\$1");
      return "  ".repeat(h.level - base) + "- [" + label + "](#" + h.id + ")";
    }).join("\n") + "\n";
  }

  function formatMarkdown(md) {
    var lines = normalize(md).split("\n");
    var out = [];
    var inFence = false, fenceMark = "";
    var i = 0;
    function lastNonEmpty() { for (var k = out.length - 1; k >= 0; k--) if (out[k].trim()) return out[k]; return ""; }
    function ensureBlank() { if (out.length && out[out.length - 1].trim()) out.push(""); }
    while (i < lines.length) {
      var raw = lines[i];
      var l = inFence ? raw : raw.replace(/\t/g, "    ");
      var fm = /^ {0,3}(\x60{3,}|~{3,})(.*)$/.exec(l);
      if (inFence) {
        out.push(raw);
        if (fm && fm[1][0] === fenceMark[0] && fm[1].length >= fenceMark.length && !fm[2].trim()) { inFence = false; out.push(""); }
        i++; continue;
      }
      if (fm) { ensureBlank(); out.push(fm[1] + fm[2].trim()); inFence = true; fenceMark = fm[1]; i++; continue; }
      if (!l.trim()) { if (out.length && out[out.length - 1].trim()) out.push(""); i++; continue; }
      if (l.indexOf("|") !== -1 && i + 1 < lines.length && isDelimRow(lines[i + 1])) {
        var head = splitTableRow(l);
        var aligns = splitTableRow(lines[i + 1]).map(function (c) { return alignOf(c) || "none"; });
        var grid = [head];
        i += 2;
        while (i < lines.length && lines[i].trim() && lines[i].indexOf("|") !== -1) { var r = splitTableRow(lines[i]); while (r.length < head.length) r.push(""); grid.push(r.slice(0, head.length)); i++; }
        ensureBlank();
        buildPipeTable(grid, aligns, true).trim().split("\n").forEach(function (x) { out.push(x); });
        out.push("");
        continue;
      }
      var atx = /^ {0,3}(#{1,6})\s*(.*?)\s*$/.exec(l);
      if (atx && atx[2] && !/^#+$/.test(atx[2])) { ensureBlank(); out.push(atx[1] + " " + atx[2].replace(/\s*#+\s*$/, "")); out.push(""); i++; continue; }
      if (HR_RE.test(l)) { ensureBlank(); out.push("---"); out.push(""); i++; continue; }
      var lm = LIST_RE.exec(l);
      if (lm) {
        var prev = lastNonEmpty();
        if (out.length && out[out.length - 1].trim() && !LIST_RE.test(prev)) out.push("");
        var ind = indentOf(l);
        var level = ind === 0 ? 0 : Math.max(1, Math.round(ind / 4) || 1);
        if (ind >= 2 && ind < 4) level = 1;
        var marker = /^\d/.test(lm[2]) ? lm[2].replace(/\)$/, ".") : "-";
        var body = lm[4].replace(/[ \t]+$/, "");
        body = body.replace(/^\[([xX ])\]\s*/, function (m, c) { return "[" + (c === " " ? " " : "x") + "] "; });
        out.push("    ".repeat(level) + marker + " " + body.replace(/^\s+/, ""));
        i++; continue;
      }
      if (/^ {0,3}>/.test(l)) {
        if (out.length && out[out.length - 1].trim() && !/^\s*>/.test(out[out.length - 1])) out.push("");
        out.push(l.replace(/^ {0,3}(?:>\s*)+/, function (m) { return "> ".repeat((m.match(/>/g) || []).length); }).replace(/[ \t]+$/, ""));
        i++; continue;
      }
      var hard = / {2,}$/.test(raw);
      if (out.length && /^\s*>/.test(out[out.length - 1]) ) out.push("");
      if (out.length && LIST_RE.test(out[out.length - 1]) && indentOf(l) < 2) { /* continuation stays */ }
      out.push(l.replace(/^\s+/, "").replace(/[ \t]+$/, "") + (hard ? "  " : ""));
      i++;
    }
    var res = out.join("\n").replace(/\n{3,}/g, "\n\n").replace(/^\n+/, "").replace(/\s+$/, "");
    return res ? res + "\n" : "";
  }

  function b64urlEncode(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = "";
    bytes.forEach(function (b) { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function b64urlDecode(s) {
    if (!/^[A-Za-z0-9_-]+$/.test(s)) throw new Error("bad chars");
    var b = s.replace(/-/g, "+").replace(/_/g, "/");
    while (b.length % 4) b += "=";
    var bin = atob(b);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  }
  var MODES = ["split", "write", "preview"];
  function encodeShare(cfg) {
    var o = { v: 1 };
    if (MODES.indexOf(cfg.mode) !== -1) o.m = cfg.mode;
    if (cfg.depth === 3 || cfg.depth === 4 || cfg.depth === 6) o.d = cfg.depth;
    if (Array.isArray(cfg.sections)) o.r = cfg.sections.filter(function (s) { return /^[a-z]{2,12}$/.test(s); });
    if (cfg.preset && /^[a-z0-9-]{1,24}$/.test(cfg.preset)) o.p = cfg.preset;
    return "#s=" + b64urlEncode(JSON.stringify(o));
  }
  function decodeShare(hash) {
    var h = String(hash || "");
    if (!h || h === "#") return { ok: true, empty: true, config: {} };
    if (h.indexOf("#s=") !== 0) return { ok: false, damaged: true, config: {} };
    try {
      var raw = h.slice(3);
      if (!raw || raw.length > 2000) throw new Error("len");
      var o = JSON.parse(b64urlDecode(raw));
      if (!o || typeof o !== "object" || Array.isArray(o) || o.v !== 1) throw new Error("shape");
      var cfg = {};
      if (o.m != null) { if (MODES.indexOf(o.m) === -1) throw new Error("mode"); cfg.mode = o.m; }
      if (o.d != null) { if ([3, 4, 6].indexOf(o.d) === -1) throw new Error("depth"); cfg.depth = o.d; }
      if (o.r != null) { if (!Array.isArray(o.r) || !o.r.every(function (s) { return typeof s === "string" && /^[a-z]{2,12}$/.test(s); })) throw new Error("sections"); cfg.sections = o.r; }
      if (o.p != null) { if (typeof o.p !== "string" || !/^[a-z0-9-]{1,24}$/.test(o.p)) throw new Error("preset"); cfg.preset = o.p; }
      return { ok: true, config: cfg };
    } catch (e) {
      return { ok: false, damaged: true, config: {} };
    }
  }

  var api = {
    esc: esc, decodeEntities: decodeEntities, safeUrl: safeUrl, sanitizeHtml: sanitizeHtml,
    slugify: slugify, makeSlugger: makeSlugger, render: render, stats: stats,
    htmlToMarkdown: htmlToMarkdown, buildPipeTable: buildPipeTable, buildToc: buildToc,
    formatMarkdown: formatMarkdown, toPlainText: toPlainText,
    encodeShare: encodeShare, decodeShare: decodeShare
  };
  root.Markplinth = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
