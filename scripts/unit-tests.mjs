import { createRequire } from "node:module";
const E = createRequire(import.meta.url)("../src/md-engine.js");
let pass = 0, fail = 0;
const groups = {};
function t(group, name, cond, detail) {
  groups[group] = groups[group] || { pass: 0, fail: 0 };
  if (cond) { pass++; groups[group].pass++; console.log("PASS [" + group + "] " + name); }
  else { fail++; groups[group].fail++; console.log("FAIL [" + group + "] " + name + (detail ? " :: " + detail : "")); }
}

// 1. GFM parser
{
  const h = E.render("# Title\n\n## Sub *em*").html;
  t("gfm", "ATX headings with slug ids", h.includes('<h1 id="title">Title</h1>') && h.includes('<h2 id="sub-em">Sub <em>em</em></h2>'), h);
  const tb = E.render("| A | B | C |\n| :--- | :---: | ---: |\n| 1 | 2 | 3 |").html;
  t("gfm", "pipe table with alignment classes", tb.includes("<table>") && tb.includes('<th class="ta-left">A</th>') && tb.includes('<th class="ta-center">B</th>') && tb.includes('<td class="ta-right">3</td>') && tb.includes('class="table-wrap"'), tb);
  const task = E.render("- [x] done\n- [ ] todo").html;
  t("gfm", "task lists render as non-input boxes", task.includes("task-list") && task.includes("is-checked") && !task.includes("<input"), task);
  const code = E.render("```js\nconst a = \"<b>\";\n```").html;
  t("gfm", "fenced code escaped with language class", code.includes('<pre><code class="language-js">const a = &quot;&lt;b&gt;&quot;;'), code);
  const inl = E.render("~~gone~~ **b** *i* `x` [l](https://e.com)").html;
  t("gfm", "strikethrough, bold, italic, inline code, links", inl.includes("<del>gone</del>") && inl.includes("<strong>b</strong>") && inl.includes("<em>i</em>") && inl.includes("<code>x</code>") && inl.includes('<a href="https://e.com">l</a>'), inl);
  const bq = E.render("> quote\n\n---").html;
  t("gfm", "blockquote and hr", bq.includes("<blockquote>") && bq.includes("<hr />"), bq);
  const ol = E.render("3. a\n4. b").html;
  t("gfm", "ordered list start", ol.includes('<ol start="3">'), ol);
}
// 2. XSS sanitizer
{
  const a = E.render("<script>alert(1)</script>").html;
  t("xss", "strips <script> and its content", !/script/i.test(a) && !a.includes("alert(1)"), a);
  const b = E.render("<img src=x onerror=alert(1)>").html;
  t("xss", "strips onerror handler", !/onerror/i.test(b) && b.includes('<img src="x"'), b);
  const c = E.render("[x](javascript:alert(1))").html;
  t("xss", "strips javascript: markdown link", !/javascript:/i.test(c) && !c.includes("<a ") && c.includes("x"), c);
  const d = E.render("<a href=\"javascript:alert(1)\">y</a> <a href=\"JaVaScRiPt:alert(2)\">z</a>").html;
  t("xss", "strips javascript: raw HTML href (any case)", !/javascript:/i.test(d), d);
  const e = E.render("<iframe src=\"https://evil\"></iframe><svg onload=alert(1)></svg><style>body{}</style>").html;
  t("xss", "drops iframe, svg, style", !/iframe|svg|style|alert/i.test(e), e);
  const f = E.render("[d](data:text/html,<script>alert(1)</script>) ![i](javascript:alert(1))").html;
  t("xss", "drops data:text/html links and javascript: images", !/data:text|<img|script/i.test(f), f);
  const g = E.render("<div onclick=\"x()\" onmouseover='y()'>ok</div>").html;
  t("xss", "strips on* attributes from raw HTML", !/onclick|onmouseover/i.test(g) && g.includes("ok"), g);
  const hh = E.render("[e](java&#115;cript:alert(1)) <a href=\" javascript:alert(1)\">q</a>").html;
  t("xss", "drops obfuscated javascript URLs", !/javascript/i.test(hh.replace(/javascript:/g, "javascript:")) || !/<a [^>]*href="[^"]*javascript/i.test(hh), hh);
  const safe = E.render("<b>raw bold</b> <a href=\"https://ok.example\">ok</a>").html;
  t("xss", "keeps safe raw HTML", safe.includes("<b>raw bold</b>") && safe.includes('href="https://ok.example"'), safe);
}
// 3. HTML -> Markdown
{
  const md = E.htmlToMarkdown("<h2>Head</h2><p>Para <strong>bold</strong> and <em>it</em> <a href=\"https://a.b\">link</a></p><ul><li>one</li><li>two<ul><li>nested</li></ul></li></ul><ol><li>x</li></ol><pre><code class=\"language-js\">let a = 1;</code></pre><table><thead><tr><th>A</th><th align=\"right\">B</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table><blockquote><p>q</p></blockquote><script>alert(1)</script>");
  t("h2md", "headings", md.includes("## Head"), md);
  t("h2md", "bold/italic/links", md.includes("**bold**") && md.includes("*it*") && md.includes("[link](https://a.b)"), md);
  t("h2md", "lists incl. nested", md.includes("- one") && md.includes("- two") && /\n {4}- nested/.test(md) && md.includes("1. x"), md);
  t("h2md", "fenced code with language", md.includes("```js\nlet a = 1;\n```"), md);
  t("h2md", "tables with alignment", md.includes("| A | B |") && md.includes("| --- | ---: |") && md.includes("| 1 | 2 |"), md);
  t("h2md", "blockquote", md.includes("> q"), md);
  t("h2md", "script content dropped", !md.includes("alert"), md);
  const rt = E.render(md).html;
  t("h2md", "roundtrip renders heading/table", rt.includes("<h2") && rt.includes("<table>"), rt);
}
// 4. table builder
{
  const md = E.buildPipeTable([["Tool", "Kind", "Score"], ["Markplinth", "Editor", "9"]], ["left", "center", "right"]);
  const lines = md.trim().split("\n");
  t("table", "header and body rows", lines.length === 3 && lines[0].startsWith("|") && lines[2].includes("Markplinth"), md);
  const d = E.buildPipeTable([["A", "B", "C"]], ["left", "center", "right"]).trim().split("\n")[1];
  t("table", "alignment markers :--- :---: ---:", /^\| :-+ \| :-+: \| -+: \|$/.test(d), d);
  const dn = E.buildPipeTable([["A", "B"]], ["none", "none"]).trim().split("\n")[1];
  t("table", "no-alignment delimiter has no colons", !dn.includes(":"), dn);
  t("table", "escapes pipes in cells", E.buildPipeTable([["a|b"]], ["left"]).includes("a\\|b"));
  const rendered = E.render(md).html;
  t("table", "output renders as aligned table", rendered.includes('<th class="ta-center">Kind</th>') && rendered.includes('<td class="ta-right">9</td>'), rendered);
}
// 5. TOC slugs
{
  t("toc", "lowercase + hyphen slug", E.slugify("Create a Project!") === "create-a-project", E.slugify("Create a Project!"));
  t("toc", "keeps underscores and hyphens, drops punctuation", E.slugify("FAQ & Support_v2 - x") === "faq--support_v2---x", E.slugify("FAQ & Support_v2 - x"));
  const toc = E.buildToc("# T\n## Intro\n### Setup\n## Intro\n#### Deep\n## Intro", { min: 1, max: 3 });
  t("toc", "duplicate headings get -1, -2", toc.includes("(#intro)") && toc.includes("(#intro-1)") && toc.includes("(#intro-2)"), toc);
  t("toc", "depth limit excludes H4", !toc.includes("Deep"), toc);
  t("toc", "nested indentation", toc.includes("\n    - [Setup](#setup)"), toc);
  const fence = E.buildToc("## Real\n\n```\n# not a heading\n```\n", { min: 1, max: 6 });
  t("toc", "ignores headings inside code fences", fence.trim() === "- [Real](#real)", fence);
  const ids = E.render("## Intro\n## Intro").headings.map((h) => h.id).join(",");
  t("toc", "preview heading ids match TOC anchors", ids === "intro,intro-1", ids);
}
// 6. formatter + plain text
{
  const f = E.formatMarkdown("#Title\ntext   \n\n\n* a\n* b\n  * c\n\n|a|bb|\n|-|-:|\n|1|2|\n");
  t("format", "adds space after heading marker", f.startsWith("# Title\n"), f);
  t("format", "unifies bullets to -", f.includes("\n- a\n- b\n    - c\n"), f);
  t("format", "collapses blank lines, keeps hard break", !f.includes("\n\n\n") && f.includes("text  \n"), JSON.stringify(f));
  t("format", "pads tables and keeps alignment", f.includes("| a   |  bb |") && f.includes("| --- | --: |"), f);
  const fc = E.formatMarkdown("```\n* keep   \n#keep\n```\n");
  t("format", "leaves fenced code untouched", fc.includes("* keep   \n#keep"), fc);
  const p = E.toPlainText("# Head\n\nSome **bold** and [link](https://x.y) and `code`.\n\n- item\n\n> quote");
  t("plain", "strips heading/emphasis markers", p.startsWith("Head\n\nSome bold and link and code."), p);
  t("plain", "strips list and quote markers", p.includes("\nitem\n") && p.includes("\nquote"), p);
  t("plain", "no markdown markers remain", !/[*#>`]|\]\(/.test(p), p);
}
// 7. share codec
{
  const h = E.encodeShare({ mode: "preview", depth: 4, sections: ["badges", "install"] });
  const d = E.decodeShare(h);
  t("share", "encode/decode roundtrip", h.startsWith("#s=") && d.ok && d.config.mode === "preview" && d.config.depth === 4 && d.config.sections.join() === "badges,install", JSON.stringify(d));
  t("share", "never encodes document body", !JSON.stringify(d.config).includes("text"));
  for (const bad of ["#s=!!!broken", "#s=abc", "#s=", "#other", "#s=eyJ2IjoyfQ"]) {
    const r = E.decodeShare(bad);
    t("share", "damaged hash falls back safely: " + bad, r.ok === false && r.damaged === true && Object.keys(r.config).length === 0, JSON.stringify(r));
  }
  t("share", "empty hash is not damaged", E.decodeShare("").ok === true);
  t("share", "invalid mode rejected", E.decodeShare("#s=" + Buffer.from(JSON.stringify({ v: 1, m: "evil" })).toString("base64url")).ok === false);
}
console.log("\nSUMMARY " + pass + " passed, " + fail + " failed");
console.log(JSON.stringify(groups));
process.exit(fail ? 1 : 0);
