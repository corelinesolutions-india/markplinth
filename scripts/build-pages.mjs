import { writeFileSync } from "node:fs";
const ROOT = "/workspace/tier1-portfolio/markplinth";
const ORIGIN = "https://markplinth.vercel.app";
const MARK = '<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><rect x="1" y="1" width="30" height="30" rx="7" fill="#A78BFA"/><rect x="7" y="8" width="18" height="3" rx="1.5" fill="#13111C"/><rect x="7" y="14.5" width="13" height="3" rx="1.5" fill="#13111C"/><rect x="7" y="21" width="16" height="3" rx="1.5" fill="#13111C"/><rect x="7" y="8" width="2.5" height="16" fill="#FBBF24"/></svg>';
const I = {
  copy: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
  down: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/></svg>',
  sample: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 0 1 14-5.3L20 9"/><path d="M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5.3L4 15"/><path d="M4 20v-5h5"/></svg>',
  share: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.6M8.2 13.2l7.6 4.6"/></svg>',
  image: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="m3 16 5-5 4 4 3-3 6 6"/><circle cx="16" cy="9" r="1.5"/></svg>',
  save: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4h12v16l-6-4-6 4z"/></svg>',
  check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>'
};
const NAV = [
  ["/", "Editor"], ["/markdown-to-html", "MD to HTML"], ["/html-to-markdown", "HTML to MD"],
  ["/markdown-table-generator", "Table Builder"], ["/github-readme-generator", "README Studio"], ["/markdown-toc-generator", "TOC"]
];
const ALL = [
  ["/", "Online Markdown Editor"], ["/markdown-to-html", "Markdown to HTML"], ["/html-to-markdown", "HTML to Markdown"],
  ["/markdown-table-generator", "Markdown Table Generator"], ["/github-readme-generator", "GitHub README Generator"],
  ["/markdown-toc-generator", "Markdown TOC Generator"], ["/markdown-cheat-sheet", "Markdown Cheat Sheet"],
  ["/markdown-formatter", "Markdown Formatter"], ["/changelog-markdown", "Changelog Markdown Builder"],
  ["/markdown-to-plain-text", "Markdown to Plain Text"], ["/about", "About Markplinth"], ["/privacy", "Privacy Policy"]
];
const SAMPLE = "# Markplinth Field Notes\n\nA **Markdown** editor with a live, sanitized preview. Write on the left, read the rendered result on the right.\n\n## What you can write\n\n- Headings, lists, and *emphasis*\n- [Links](https://markplinth.vercel.app) and `inline code`\n- ~~Strikethrough~~ and task lists\n\n### Task list\n\n- [x] Draft the outline\n- [ ] Review the tables\n- [ ] Publish the README\n\n## Feature comparison\n\n| Feature | Supported | Notes |\n| :--- | :---: | ---: |\n| GFM tables | Yes | 3 |\n| Task lists | Yes | 2 |\n| Fenced code | Yes | 1 |\n\n> Tip: use the formatting pills above the editor to insert syntax at the cursor.\n\n```js\nfunction greet(name) {\n  return \"Hello, \" + name;\n}\n```\n";
const escHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escAttr = (s) => escHtml(s).replace(/"/g, "&quot;");

function header(path) {
  const cur = (p) => (p === path ? ' aria-current="page"' : "");
  return `<header class="site-header">
  <div class="container header-inner">
    <a class="brand-link" href="/">${MARK}<span>Markplinth</span></a>
    <nav class="desktop-nav" aria-label="Primary">${NAV.map(([p, l]) => `<a href="${p}"${cur(p)}>${l}</a>`).join("")}</nav>
    <button type="button" class="menu-toggle" id="menu-toggle" aria-expanded="false" aria-controls="mobile-drawer">Menu</button>
  </div>
  <nav class="mobile-drawer" id="mobile-drawer" aria-label="All pages"><div class="mobile-drawer-grid">${ALL.map(([p, l]) => `<a href="${p}"${cur(p)}>${l}</a>`).join("")}</div></nav>
</header>`;
}
const footer = `<footer class="site-footer"><div class="container footer-inner"><div>Markplinth · Markdown tools that run entirely in your browser · Your documents are never uploaded</div><nav class="footer-links" aria-label="Footer"><a href="/">Editor</a><a href="/markdown-cheat-sheet">Cheat Sheet</a><a href="/markdown-formatter">Formatter</a><a href="/about">About</a><a href="/privacy">Privacy</a></nav></div></footer>`;

function actions(primary, extra) {
  const b = (id, icon, label, cls, attrs) => `<button type="button" class="btn${cls ? " " + cls : ""}" id="${id}"${attrs || ""}>${icon}${label}</button>`;
  let s = '<div class="action-bar">';
  s += b("btn-primary", primary.icon === "down" ? I.down : I.copy, primary.label, "btn-primary", ` data-action="${primary.action}"`);
  for (const e of extra) s += e;
  s += "</div>";
  return s;
}
const BTN = {
  copyMd: `<button type="button" class="btn" id="btn-copy-md">${I.copy}Copy Markdown</button>`,
  copyHtml: `<button type="button" class="btn" id="btn-copy-html">${I.copy}Copy HTML</button>`,
  dlMd: `<button type="button" class="btn" id="btn-dl-md">${I.down}Download .md</button>`,
  dlHtml: `<button type="button" class="btn" id="btn-dl-html">${I.down}Download .html</button>`,
  dlTxt: `<button type="button" class="btn" id="btn-dl-txt">${I.down}Download .txt</button>`,
  sample: `<button type="button" class="btn" id="btn-sample">${I.sample}Sample</button>`,
  png: `<button type="button" class="btn btn-gold" id="btn-png">${I.image}Outline PNG</button>`,
  share: `<button type="button" class="btn" id="btn-share">${I.share}Share Link</button>`,
  save: `<button type="button" class="btn" id="btn-save">${I.save}Save Draft</button>`
};

const FMT = [["h2", "H2", "Heading level 2"], ["h3", "H3", "Heading level 3"], ["bold", "B", "Bold"], ["italic", "I", "Italic"], ["strike", "S", "Strikethrough"], ["code", "&lt;/&gt;", "Inline code"], ["quote", "Quote", "Blockquote"], ["link", "Link", "Link"], ["ul", "List", "Bullet list"], ["ol", "1.", "Numbered list"], ["task", "Task", "Task list"], ["table", "Table", "Table"], ["codeblock", "Code", "Code block"]];
function fmtBar(withModes = true) {
  return `<div class="plinth-bar"><div class="fmt-bar" role="toolbar" aria-label="Formatting">${FMT.map(([k, l, a]) => `<button type="button" class="pill" data-fmt="${k}" aria-label="${a}" title="${a}">${l}</button>`).join("")}</div>${withModes ? '<div class="mode-pills" role="group" aria-label="View mode"><button type="button" class="pill" data-mode="split" aria-pressed="true">Split</button><button type="button" class="pill" data-mode="write" aria-pressed="false">Write</button><button type="button" class="pill" data-mode="preview" aria-pressed="false">Preview</button></div>' : ""}</div>`;
}
function statsStrip() {
  return `<div class="stats-strip" aria-live="polite"><span class="stat"><strong id="st-words">0</strong> words</span><span class="stat stat-gold"><strong id="st-headings">0</strong> headings</span><span class="stat"><strong id="st-tables">0</strong> tables</span><span class="stat"><strong id="st-code">0</strong> code blocks</span><span class="stat"><strong id="st-links">0</strong> links</span><span class="stat"><strong id="st-read">0 min</strong> read</span></div>`;
}
function sourcePane(label, text, note) {
  return `<div class="pane pane-source"><div class="pane-head"><label class="pane-title" for="source">${label}</label><span class="pane-note">${note || "Stays in your browser"}</span></div><div class="src-wrap"><pre class="gutter" id="gutter" aria-hidden="true">1</pre><textarea class="editor" id="source" spellcheck="false" autocomplete="off" autocapitalize="off">${escHtml(text)}</textarea></div></div>`;
}
function previewPane(label) {
  return `<div class="pane pane-preview"><div class="pane-head"><h2 class="pane-title">${label || "Live preview"}</h2><span class="pane-note">Sanitized GFM</span></div><div class="preview md" id="preview" aria-live="off"></div></div>`;
}
function outputPane(label, note, readonly = true) {
  return `<div class="pane pane-preview"><div class="pane-head"><label class="pane-title" for="output">${label}</label><span class="pane-note">${note || ""}</span></div><textarea class="editor editor-out" id="output" spellcheck="false"${readonly ? " readonly" : ""} aria-label="${escAttr(label)}"></textarea></div>`;
}
function draftsPanel() {
  return `<section class="sub-panel" aria-labelledby="saved-title"><div class="sub-head"><h2 class="sub-title" id="saved-title">Saved drafts on this device</h2>${BTN.save}</div><p class="empty-note" id="saved-empty">Nothing is stored until you choose Save Draft. Up to 3 drafts stay in this browser only.</p><ul class="saved-list" id="saved-list"></ul></section>`;
}

function related(path) {
  return `<h2>More Markdown tools</h2><ul class="related">${ALL.filter(([p]) => p !== path && p !== "/privacy").map(([p, l]) => `<li><a href="${p}">${l}</a></li>`).join("")}</ul>`;
}
function faq(items) {
  return `<h2>Questions</h2><div class="faq prose">${items.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}</div>`;
}
const trust = `<ul class="trust"><li>${I.check}Runs in your browser</li><li>${I.check}Documents never uploaded</li><li>${I.check}Sanitized preview</li><li>${I.check}Free, no sign-up</li></ul>`;

const pages = [];
function add(p) { pages.push(p); }

const privacyFaq = ["Does Markplinth upload my Markdown?", "No. Parsing, preview, conversion, and export all happen in your browser. Your document text is never sent to a server."];

add({
  path: "/", file: "index.html", page: "editor",
  title: "Online Markdown Editor with Live Preview — Markplinth",
  desc: "Write Markdown and see a live, sanitized GitHub Flavored Markdown preview side by side. Copy HTML, download .md or .html, and export a document outline card. Free and browser-only.",
  h1: "Online Markdown Editor with Live Preview",
  lede: "Write Markdown on the plinth and watch the sanitized preview update as you type.",
  primary: { label: "Copy HTML", action: "copy-html" },
  extra: [BTN.copyMd, BTN.dlMd, BTN.dlHtml, BTN.sample, BTN.png, BTN.share],
  tool: `<section class="plinth" id="plinth" data-view="split" aria-label="Markdown editor">${fmtBar()}${statsStrip()}<div class="panes">${sourcePane("Markdown source", SAMPLE)}${previewPane("Live preview")}</div></section>${draftsPanel()}`,
  body: `${trust}<div class="prose"><h2>A Markdown editor built like a writing plinth</h2><p>Markplinth is a free online Markdown editor for developers, technical writers, students, and open-source maintainers. The source pane shows line numbers beside a violet margin rule, and the preview renders GitHub Flavored Markdown: headings with anchor IDs, bold, italic, strikethrough, inline and fenced code, blockquotes, ordered, bulleted, and task lists, and pipe tables with column alignment.</p><p>The preview is sanitized before it is shown. Script tags, iframes, inline event handlers, and javascript: links are removed, so pasting untrusted Markdown cannot run code in your browser.</p><h2>Export and share</h2><p>Copy the rendered HTML, copy the Markdown, or download either as a file. The Outline PNG creates a 1200 by 630 card with word, heading, table, code block, and link counts, never the text of your document. Share Link copies a URL that stores only the view mode.</p></div>${faq([privacyFaq, ["Which Markdown flavor does Markplinth support?", "Markplinth supports GitHub Flavored Markdown features including pipe tables with alignment, task lists, strikethrough, fenced code blocks, autolinks, and heading anchors."], ["Can I save my draft?", "Yes. Choose Save Draft to keep up to 3 drafts in this browser's local storage. Nothing is stored until you choose Save Draft."]])}`,
});

const HTML_SAMPLE_MD = "## Release notes\n\nVersion **2.4** adds *faster* search and ~~legacy~~ export.\n\n### Changes\n\n1. New `search` command\n2. Fixed [issue tracker](https://example.com/issues) links\n\n| Area | Status |\n| :--- | ---: |\n| Search | 100 |\n| Export | 80 |\n\n```bash\nnpm run build\n```\n";
add({
  path: "/markdown-to-html", file: "markdown-to-html.html", page: "md2html",
  title: "Markdown to HTML Converter — Clean Semantic HTML | Markplinth",
  desc: "Convert Markdown to clean, semantic HTML instantly. See the HTML source and the rendered result, then copy or download a complete .html file. Runs in your browser.",
  h1: "Markdown to HTML Converter",
  lede: "Paste Markdown and get clean semantic HTML source plus a rendered preview.",
  primary: { label: "Copy HTML", action: "copy-html" },
  extra: [BTN.dlHtml, BTN.copyMd, BTN.sample, BTN.png, BTN.share],
  tool: `<section class="plinth" id="plinth" data-view="split" aria-label="Markdown to HTML converter">${fmtBar()}${statsStrip()}<div class="panes">${sourcePane("Markdown input", HTML_SAMPLE_MD)}${outputPane("HTML source", "Sanitized output")}</div></section><section class="sub-panel" aria-label="Rendered HTML"><div class="sub-head"><h2 class="sub-title">Rendered result</h2></div><div class="preview md preview-short" id="preview"></div></section>`,
  body: `${trust}<div class="prose"><h2>Clean HTML from Markdown</h2><p>The converter turns Markdown into semantic HTML: headings become h1 to h6 elements with GitHub-style anchor IDs, lists become ul and ol elements, and pipe tables become table markup with alignment classes. Download .html wraps the result in a complete HTML document.</p><p>Unsafe markup is removed during conversion, including script tags, iframes, event handler attributes, and javascript: URLs.</p></div>${faq([privacyFaq, ["Does the HTML include inline styles?", "No. Alignment is expressed with class names such as ta-center, so the output stays clean and works with strict content security policies."]])}`,
});

const HTML_IN = "<h2>Project Overview</h2>\n<p>This page has <strong>bold</strong>, <em>italic</em>, and a <a href=\"https://example.com\">link</a>.</p>\n<ul>\n  <li>First item</li>\n  <li>Second item\n    <ul><li>Nested item</li></ul>\n  </li>\n</ul>\n<table>\n  <tr><th>Name</th><th align=\"right\">Score</th></tr>\n  <tr><td>Alpha</td><td align=\"right\">42</td></tr>\n</table>\n<pre><code class=\"language-js\">const total = 42;</code></pre>\n<blockquote><p>Quoted note.</p></blockquote>\n";
add({
  path: "/html-to-markdown", file: "html-to-markdown.html", page: "html2md",
  title: "HTML to Markdown Converter — Tidy GFM Output | Markplinth",
  desc: "Convert HTML to tidy GitHub Flavored Markdown. Headings, bold, italic, links, lists, tables, blockquotes, and code blocks are converted in your browser.",
  h1: "HTML to Markdown Converter",
  lede: "Paste HTML markup and get tidy GitHub Flavored Markdown, with a preview of the result.",
  primary: { label: "Copy Markdown", action: "copy-md" },
  extra: [BTN.dlMd, BTN.copyHtml, BTN.sample, BTN.png, BTN.share],
  tool: `<section class="plinth" id="plinth" data-view="split" aria-label="HTML to Markdown converter">${fmtBar(true)}${statsStrip()}<div class="panes">${sourcePane("HTML input", HTML_IN)}${outputPane("Markdown output", "GitHub Flavored")}</div></section><section class="sub-panel" aria-label="Preview of converted Markdown"><div class="sub-head"><h2 class="sub-title">Preview of converted Markdown</h2></div><div class="preview md preview-short" id="preview"></div></section>`,
  body: `${trust}<div class="prose"><h2>From markup to Markdown</h2><p>HTML to Markdown conversion is useful when moving content from a CMS, an email, or a web page into a README, wiki, or notes app. Markplinth maps headings to # markers, strong and b to bold, em and i to italic, anchors to links, nested lists to indented lists, tables to pipe tables with alignment markers, and pre blocks to fenced code.</p><p>Scripts and styles inside the pasted HTML are ignored, and unsafe link targets are dropped while their text is kept.</p></div>${faq([privacyFaq, ["Are nested lists preserved?", "Yes. Nested ul and ol elements are indented by four spaces under their parent item, which GitHub renders as nested lists."]])}`,
});

add({
  path: "/markdown-table-generator", file: "markdown-table-generator.html", page: "table",
  title: "Markdown Table Generator — Visual Table Builder | Markplinth",
  desc: "Build Markdown tables visually. Edit cells in a grid, add or remove rows and columns, set left, center, or right alignment, and copy the GFM pipe table.",
  h1: "Markdown Table Generator",
  lede: "Edit cells in the grid, pick column alignment, and copy the generated pipe table.",
  primary: { label: "Copy Markdown", action: "copy-md" },
  extra: [BTN.dlMd, BTN.copyHtml, BTN.sample, BTN.png, BTN.share],
  tool: `<section class="plinth" id="plinth" data-view="split" aria-label="Visual table builder"><div class="plinth-bar"><div class="pill-row"><button type="button" class="pill" id="btn-add-row">Add row</button><button type="button" class="pill" id="btn-add-col">Add column</button><span class="pane-note" id="table-size"></span></div><div class="mode-pills" role="group" aria-label="View mode"><button type="button" class="pill" data-mode="split" aria-pressed="true">Split</button><button type="button" class="pill" data-mode="write" aria-pressed="false">Write</button><button type="button" class="pill" data-mode="preview" aria-pressed="false">Preview</button></div></div>${statsStrip()}<div class="panes"><div class="pane pane-source"><div class="pane-head"><h2 class="pane-title">Table grid</h2><span class="pane-note">Top row is the header</span></div><div class="builder-grid-wrap" id="builder"></div></div><div class="pane pane-preview"><div class="pane-head"><label class="pane-title" for="table-md">Markdown pipe table</label></div><textarea class="editor editor-out" id="table-md" readonly spellcheck="false"></textarea><div class="preview md preview-short" id="table-preview"></div></div></div></section>`,
  body: `${trust}<div class="prose"><h2>Markdown tables without counting pipes</h2><p>Markdown tables are written with pipes and a delimiter row, and alignment is set with colons: :--- for left, :---: for center, and ---: for right. The visual builder lets you type into cells like a spreadsheet, then writes an aligned pipe table with padded columns so the source stays readable.</p></div>${faq([privacyFaq, ["How do I align a column in Markdown?", "Put a colon at the left of the delimiter cell for left alignment, at both ends for center, or at the right end for right alignment. The alignment pills do this for you."]])}`,
});

add({
  path: "/github-readme-generator", file: "github-readme-generator.html", page: "readme",
  title: "GitHub README Generator — README.md Studio | Markplinth",
  desc: "Generate a GitHub README.md with section toggles for badges, features, installation, usage, API, roadmap, contributing, and license. Preview and download README.md.",
  h1: "GitHub README Generator",
  lede: "Fill in your project details, toggle sections, and download a ready README.md.",
  primary: { label: "Download README.md", action: "download-readme", icon: "down" },
  extra: [BTN.copyMd, BTN.copyHtml, BTN.sample, BTN.png, BTN.share],
  tool: `<section class="sub-panel" aria-label="README details"><div class="form-grid"><div><label class="field-label" for="rd-name">Project name</label><input class="text-input" id="rd-name" type="text" value="Aurora CLI" /></div><div><label class="field-label" for="rd-repo">GitHub repository</label><input class="text-input" id="rd-repo" type="text" value="aurora-labs/aurora-cli" /></div><div class="full"><label class="field-label" for="rd-desc">Short description</label><input class="text-input" id="rd-desc" type="text" value="A friendly command-line tool for organizing project notes." /></div><div><label class="field-label" for="rd-license">License</label><input class="text-input" id="rd-license" type="text" value="MIT" /></div><div><label class="field-label" for="rd-usage">Usage note</label><input class="text-input" id="rd-usage" type="text" value="Run aurora --help to list every command." /></div></div><div class="pill-row" role="group" aria-label="README sections"><button type="button" class="pill" data-section="badges" aria-pressed="true">Badges</button><button type="button" class="pill" data-section="features" aria-pressed="true">Features</button><button type="button" class="pill" data-section="install" aria-pressed="true">Install</button><button type="button" class="pill" data-section="usage" aria-pressed="true">Usage</button><button type="button" class="pill" data-section="api" aria-pressed="true">API</button><button type="button" class="pill" data-section="roadmap" aria-pressed="true">Roadmap</button><button type="button" class="pill" data-section="contributing" aria-pressed="true">Contributing</button><button type="button" class="pill" data-section="license" aria-pressed="true">License</button></div></section><section class="plinth" id="plinth" data-view="split" aria-label="README Markdown">${statsStrip()}<div class="panes">${sourcePane("README.md source", "", "Editable")}${previewPane("README preview")}</div></section>`,
  body: `${trust}<div class="prose"><h2>A README that covers the basics</h2><p>A good README tells visitors what a project does, how to install it, and how to use it. The studio builds that structure with badges, features, installation, usage, an API table, a roadmap with task lists, contributing notes, and a license section. Toggle any section off, then edit the generated Markdown directly before downloading.</p></div>${faq([privacyFaq, ["Do the badges work on GitHub?", "Yes. The badges use shields.io image URLs that GitHub renders in README files. They load from shields.io only when someone views the README on a site that displays those images."]])}`,
});

const TOC_SAMPLE = "# Handbook\n\nIntro text.\n\n## Getting Started\n\n### Install the CLI\n\n### Create a Project!\n\n## Getting Started\n\n#### Advanced Options\n\n## FAQ & Support\n";
add({
  path: "/markdown-toc-generator", file: "markdown-toc-generator.html", page: "toc",
  title: "Markdown Table of Contents Generator — GitHub Anchors | Markplinth",
  desc: "Generate a Markdown table of contents with GitHub-compatible heading anchors, duplicate heading suffixes, and depth choices from H1 to H6.",
  h1: "Markdown Table of Contents Generator",
  lede: "Paste a document and get a linked table of contents with GitHub-style anchors.",
  primary: { label: "Copy Markdown", action: "copy-md" },
  extra: [BTN.dlMd, `<button type="button" class="btn" id="btn-toc-prepend">Insert into document</button>`, BTN.sample, BTN.png, BTN.share],
  tool: `<section class="plinth" id="plinth" data-view="split" aria-label="Table of contents generator"><div class="plinth-bar"><div class="pill-row" role="group" aria-label="Heading depth"><span class="pane-note">Depth</span><button type="button" class="pill" data-depth="3" aria-pressed="true">H1 to H3</button><button type="button" class="pill" data-depth="4" aria-pressed="false">H1 to H4</button><button type="button" class="pill" data-depth="6" aria-pressed="false">H1 to H6</button><span class="pane-note" id="toc-count"></span></div></div>${statsStrip()}<div class="panes">${sourcePane("Markdown document", TOC_SAMPLE)}${outputPane("Table of contents", "GitHub anchors")}</div></section><section class="sub-panel" aria-label="Document preview"><div class="sub-head"><h2 class="sub-title">Document preview</h2></div><div class="preview md preview-short" id="preview"></div></section>`,
  body: `${trust}<div class="prose"><h2>GitHub anchor rules</h2><p>GitHub builds heading anchors by lowercasing the text, removing punctuation, and replacing spaces with hyphens. When the same heading appears more than once, later anchors get -1, -2, and so on. Markplinth follows those rules so the generated links jump to the right heading in a GitHub README.</p></div>${faq([privacyFaq, ["Are headings inside code blocks included?", "No. Lines inside fenced code blocks are ignored, so comments that start with # are not mistaken for headings."]])}`,
});

const CHEAT = [
  ["# Heading 1", "# Heading 1", "Top-level heading"], ["## Heading 2", "## Heading 2", "Section heading"],
  ["**bold**", "**bold text**", "Bold text"], ["*italic*", "*italic text*", "Italic text"],
  ["~~strike~~", "~~struck text~~", "Strikethrough"], ["`code`", "`inline code`", "Inline code"],
  ["[text](url)", "[Markplinth](https://markplinth.vercel.app)", "Link"], ["![alt](url)", "![Diagram](https://example.com/diagram.png)", "Image"],
  ["- item", "- List item", "Bullet list"], ["1. item", "1. First item", "Numbered list"],
  ["- [ ] task", "- [ ] Open task\\n- [x] Done task", "Task list"], ["> quote", "> Quoted text", "Blockquote"],
  ["```", "```js\\nconst a = 1;\\n```", "Fenced code block"], ["---", "---", "Horizontal rule"],
  ["| a | b |", "| A | B |\\n| :--- | ---: |\\n| 1 | 2 |", "Pipe table"]
];
add({
  path: "/markdown-cheat-sheet", file: "markdown-cheat-sheet.html", page: "cheat",
  title: "Markdown Cheat Sheet — Click to Insert GFM Syntax | Markplinth",
  desc: "An interactive Markdown cheat sheet. Click any GitHub Flavored Markdown syntax pill to insert it into a live editor and see the rendered preview.",
  h1: "Interactive Markdown Cheat Sheet",
  lede: "Click a syntax pill to insert it into the editor and see how it renders.",
  primary: { label: "Copy HTML", action: "copy-html" },
  extra: [BTN.copyMd, BTN.dlMd, BTN.sample, BTN.png, BTN.share],
  tool: `<section class="sub-panel" aria-label="Cheat sheet"><div class="cheat-grid">${CHEAT.map(([l, ins, d]) => `<div class="cheat-item"><button type="button" class="pill" data-insert="${escAttr(ins)}">${escHtml(l)}</button><span class="cheat-desc">${d}</span></div>`).join("")}</div></section><section class="plinth" id="plinth" data-view="split" aria-label="Markdown editor">${fmtBar()}${statsStrip()}<div class="panes">${sourcePane("Markdown source", "# Cheat Sheet Playground\n\nClick a syntax pill above to add it here.\n")}${previewPane("Live preview")}</div></section>`,
  body: `${trust}<div class="prose"><h2>Markdown syntax at a glance</h2><p>Markdown uses plain punctuation to mark structure. Hash signs start headings, asterisks add emphasis, hyphens start lists, and backticks mark code. GitHub Flavored Markdown adds tables, task lists, and strikethrough.</p></div>${faq([privacyFaq, ["Does clicking a pill replace my text?", "No. Each pill inserts its syntax at the cursor position, so your existing text stays in place."]])}`,
});

const FMT_SAMPLE = "#Release Notes\n\nSome text with trailing spaces   \n\n\n\n* first item\n* second item\n  * nested item\n+ third item\n\n##Details##\n\n|Name|Status|\n|-|-:|\n|Build|Passing|\n|Docs|Draft|\n\n>quoted\n";
add({
  path: "/markdown-formatter", file: "markdown-formatter.html", page: "formatter",
  title: "Markdown Formatter and Linter — Tidy GFM | Markplinth",
  desc: "Format Markdown automatically: normalize heading spacing, unify bullet markers, collapse extra blank lines, trim trailing spaces, and pad pipe tables.",
  h1: "Markdown Formatter",
  lede: "Paste messy Markdown and get consistently spaced, tidy GitHub Flavored Markdown.",
  primary: { label: "Copy Markdown", action: "copy-md" },
  extra: [BTN.dlMd, BTN.copyHtml, BTN.sample, BTN.png, BTN.share],
  tool: `<section class="plinth" id="plinth" data-view="split" aria-label="Markdown formatter">${statsStrip()}<div class="panes">${sourcePane("Markdown input", FMT_SAMPLE)}${outputPane("Formatted Markdown", "Normalized")}</div></section><section class="sub-panel" aria-label="Preview of formatted Markdown"><div class="sub-head"><h2 class="sub-title">Preview of formatted Markdown</h2></div><div class="preview md preview-short" id="preview"></div></section>`,
  body: `${trust}<div class="prose"><h2>What the formatter changes</h2><p>The formatter adds a space after heading markers, surrounds headings, tables, and code fences with blank lines, converts asterisk and plus bullets to hyphens, normalizes nested list indentation to four spaces, collapses runs of blank lines, removes trailing spaces while keeping two-space line breaks, and pads pipe table columns so they line up.</p><p>Content inside fenced code blocks is left exactly as written.</p></div>${faq([privacyFaq, ["Will formatting change my code samples?", "No. Lines inside fenced code blocks are copied through unchanged."]])}`,
});

const step = (id, label, opts, init) => `<div><span class="field-label" id="${id}-label">${label}</span><div class="pill-row" role="group" aria-labelledby="${id}-label"><button type="button" class="pill" data-step="-1" data-target="${id}" aria-label="Previous ${label.toLowerCase()}">\u2212</button><span class="pill is-on" id="${id}" data-value="${init}" data-options="${opts}" aria-live="polite">${init}</span><button type="button" class="pill" data-step="1" data-target="${id}" aria-label="Next ${label.toLowerCase()}">+</button></div></div>`;
const years = Array.from({ length: 6 }, (_, i) => 2025 + i).join(",");
const months = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0")).join(",");
const days = Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, "0")).join(",");
add({
  path: "/changelog-markdown", file: "changelog-markdown.html", page: "changelog",
  title: "Changelog Markdown Builder — Keep a Changelog Format | Markplinth",
  desc: "Build a CHANGELOG.md in the Keep a Changelog format. Add releases with Added, Changed, Deprecated, Removed, Fixed, and Security notes, then copy or download.",
  h1: "Changelog Markdown Builder",
  lede: "Compose release notes in the Keep a Changelog format and preview the Markdown.",
  primary: { label: "Download CHANGELOG.md", action: "download-changelog", icon: "down" },
  extra: [BTN.copyMd, BTN.dlMd, BTN.copyHtml, BTN.png, BTN.share],
  tool: `<section class="sub-panel" aria-label="Release composer"><div class="form-grid"><div><label class="field-label" for="cl-version">Version</label><input class="text-input" id="cl-version" type="text" value="1.2.0" /></div>${step("cl-year", "Year", years, "2026")}</div><div class="form-grid">${step("cl-month", "Month", months, "12")}${step("cl-day", "Day", days, "28")}</div><div class="form-grid"><div><label class="field-label" for="cl-added">Added (one per line)</label><textarea class="text-input" id="cl-added" rows="2">Export to PDF</textarea></div><div><label class="field-label" for="cl-changed">Changed (one per line)</label><textarea class="text-input" id="cl-changed" rows="2"></textarea></div><div><label class="field-label" for="cl-fixed">Fixed (one per line)</label><textarea class="text-input" id="cl-fixed" rows="2">Broken links in the sidebar</textarea></div><div><label class="field-label" for="cl-security">Security (one per line)</label><textarea class="text-input" id="cl-security" rows="2"></textarea></div><div><label class="field-label" for="cl-deprecated">Deprecated (one per line)</label><textarea class="text-input" id="cl-deprecated" rows="2"></textarea></div><div><label class="field-label" for="cl-removed">Removed (one per line)</label><textarea class="text-input" id="cl-removed" rows="2"></textarea></div></div><div class="tool-row"><button type="button" class="btn" id="btn-add-release">Add Release</button></div><ul class="saved-list" id="cl-releases"></ul></section><section class="plinth" id="plinth" data-view="split" aria-label="Changelog Markdown">${statsStrip()}<div class="panes">${sourcePane("CHANGELOG.md source", "", "Editable")}${previewPane("Changelog preview")}</div></section>`,
  body: `${trust}<div class="prose"><h2>Keep a Changelog structure</h2><p>Keep a Changelog groups each release under a version and date heading, then lists changes under Added, Changed, Deprecated, Removed, Fixed, and Security. This builder writes that structure for you so release notes stay consistent across versions.</p></div>${faq([privacyFaq, ["Can I edit the generated changelog?", "Yes. The CHANGELOG.md source pane is editable, and the preview updates when you regenerate by adding or removing a release."]])}`,
});

add({
  path: "/markdown-to-plain-text", file: "markdown-to-plain-text.html", page: "plain",
  title: "Markdown to Plain Text Converter — Strip Markdown | Markplinth",
  desc: "Strip Markdown syntax to clean plain text for email, Slack, or social posts. Keeps readable prose, list text, link text, and code content.",
  h1: "Markdown to Plain Text Converter",
  lede: "Remove Markdown markers and keep readable prose, link text, and code content.",
  primary: { label: "Copy Plain Text", action: "copy-plain" },
  extra: [BTN.dlTxt, BTN.copyMd, BTN.sample, BTN.png, BTN.share],
  tool: `<section class="plinth" id="plinth" data-view="split" aria-label="Markdown to plain text">${statsStrip()}<div class="panes">${sourcePane("Markdown input", SAMPLE)}${outputPane("Plain text", "Markers removed")}</div></section>`,
  body: `${trust}<div class="prose"><h2>Clean prose from Markdown</h2><p>When you paste Markdown into an email or a chat that does not render it, the markers get in the way. This converter removes heading markers, emphasis, strikethrough, code ticks, list bullets, blockquote markers, and table pipes, while keeping link text and the contents of code blocks.</p></div>${faq([privacyFaq, ["Are link URLs kept?", "No. Links keep their visible text and drop the URL, which reads better in plain text."]])}`,
});

add({
  path: "/about", file: "about.html", page: "about",
  title: "About Markplinth — Browser-Side Markdown Tools",
  desc: "About Markplinth: a free suite of Markdown tools with a client-side GitHub Flavored Markdown parser, HTML sanitizer, converters, table builder, and TOC generator.",
  h1: "About Markplinth",
  lede: "Markplinth is a small suite of Markdown tools that run entirely in your browser.",
  primary: null,
  tool: `<div class="action-bar"><a class="btn btn-primary" href="/">Open Markdown Editor</a><a class="btn" href="/markdown-table-generator">Table Builder</a><a class="btn" href="/markdown-cheat-sheet">Cheat Sheet</a></div>`,
  body: `<div class="prose"><h2>What Markplinth does</h2><p>Markplinth brings together a Markdown editor with live preview, Markdown to HTML and HTML to Markdown converters, a visual table builder, a GitHub README studio, a table of contents generator, a formatter, a changelog builder, and a plain-text stripper.</p><h2>How it works</h2><p>The parser is written for this site and runs in JavaScript on your device. It reads Markdown line by line into blocks such as headings, lists, blockquotes, tables, and fenced code, then renders inline formatting. Before any HTML reaches the page, a sanitizer removes <code>&lt;script&gt;</code>, <code>&lt;iframe&gt;</code>, <code>&lt;style&gt;</code>, and other active elements, strips every <code>on*</code> event attribute, and allows only safe link targets such as <code>https:</code>, <code>http:</code>, <code>mailto:</code>, and relative URLs.</p><p>The site is served with a strict Content Security Policy that allows scripts and styles only from this origin.</p><h2>Who it is for</h2><p>Developers writing README files, technical writers drafting documentation, students taking notes, and anyone who wants a quick Markdown preview without installing an app.</p></div>${related("/about")}`,
});

add({
  path: "/privacy", file: "privacy.html", page: "privacy",
  title: "Privacy Policy — Markplinth",
  desc: "Markplinth privacy policy: all Markdown processing happens in your browser, documents are never uploaded, no cookies are used, and local storage is written only when you choose Save Draft.",
  h1: "Privacy Policy",
  lede: "Your documents stay on your device. Here is exactly what Markplinth stores and why.",
  primary: null,
  tool: `<div class="action-bar"><a class="btn btn-primary" href="/">Open Markdown Editor</a><a class="btn" href="/about">About Markplinth</a></div>`,
  body: `<div class="prose"><h2>Documents are processed locally</h2><p>Everything you type or paste into Markplinth is processed by JavaScript in your browser. Documents are never uploaded, and there is no account or sign-in.</p><h2>Local storage</h2><p>Markplinth writes to your browser's <code>localStorage</code> only when you choose <code>Save Draft</code>. It keeps up to 3 drafts, and you can delete them from the saved drafts list. Opening a page does not write anything to local storage.</p><h2>Share links</h2><p>Share links store only view settings, such as the Split, Write, or Preview mode, the table of contents depth, or README section choices, after <code>#s=</code> in the address. They never contain your document text.</p><h2>Cookies and analytics</h2><p>Markplinth does not set cookies. The site uses Vercel Web Analytics, which counts page views without cookies and without collecting document content.</p><h2>Downloads and exports</h2><p>Downloaded .md, .html, .txt, and PNG files are created in your browser. The Outline PNG contains structural counts only, not your text.</p></div>${related("/privacy")}`,
});

function jsonLd(p) {
  const url = ORIGIN + p.path;
  const app = { "@context": "https://schema.org", "@type": "WebApplication", name: p.title.replace(/&amp;/g, "&"), url, applicationCategory: "DeveloperApplication", operatingSystem: "Any", description: p.desc, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } };
  return `<script type="application/ld+json">${JSON.stringify(app)}</script>`;
}
function faqLd(p) {
  const m = [...p.body.matchAll(/<summary>(.*?)<\/summary><p>(.*?)<\/p>/g)];
  if (!m.length) return "";
  const strip = (s) => s.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  return `\n  <script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: m.map((x) => ({ "@type": "Question", name: strip(x[1]), acceptedAnswer: { "@type": "Answer", text: strip(x[2]) } })) })}</script>`;
}

for (const p of pages) {
  const url = ORIGIN + p.path;
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escHtml(p.title)}</title>
  <meta name="description" content="${escAttr(p.desc)}" />
  <link rel="canonical" href="${url}" />
  <meta name="google-site-verification" content="tOJptyvaE9GlFDanRX7YAf15_Y9Ti-y9KfUM5iKymT0" />
  <meta name="theme-color" content="#13111C" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Markplinth" />
  <meta property="og:title" content="${escAttr(p.title)}" />
  <meta property="og:description" content="${escAttr(p.desc)}" />
  <meta property="og:url" content="${url}" />
  <meta property="og:image" content="${ORIGIN}/og.jpg" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escAttr(p.title)}" />
  <meta name="twitter:description" content="${escAttr(p.desc)}" />
  <meta name="twitter:image" content="${ORIGIN}/og.jpg" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="manifest" href="/manifest.webmanifest" />
  <link rel="preload" as="font" type="font/woff2" href="/fonts/urbanist-latin-800-normal.woff2" crossorigin />
  <link rel="preload" as="font" type="font/woff2" href="/fonts/lato-latin-400-normal.woff2" crossorigin />
  <link rel="stylesheet" href="/assets/styles.css" />
  ${jsonLd(p)}${faqLd(p)}
  <script defer src="/_vercel/insights/script.js"></script>
</head>
<body data-page="${p.page}">
<a class="skip-link" href="#main-content">Skip to main content</a>
${header(p.path)}
<main id="main-content"><div class="container">
<div class="intro"><h1>${escHtml(p.h1)}</h1><p class="lede">${escHtml(p.lede)}</p></div>
${actions(p.primary || { label: "", action: "" }, p.extra || [])}
<div class="notice" id="hash-notice" role="status"></div>
${p.tool}
${p.body}
</div></main>
${footer}
<script src="/src/md-engine.js" defer></script>
<script src="/src/app.js" defer></script>
<div class="toast" id="toast" role="status" aria-live="polite" hidden></div>
</body>
</html>
`;
  // about/privacy: actions built manually; remove empty generated bar
  let out = html;
  if (!p.primary) out = out.replace(/<div class="action-bar"><button type="button" class="btn btn-primary" id="btn-primary" data-action="">[\s\S]*?<\/button><\/div>\n/, "");
  writeFileSync(`${ROOT}/${p.file}`, out);
}

writeFileSync(`${ROOT}/404.html`, `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Page Not Found — Markplinth</title>
  <meta name="description" content="This page does not exist on Markplinth. Open the Markdown editor or browse the Markdown tools." />
  <meta name="robots" content="noindex" />
  <meta name="google-site-verification" content="tOJptyvaE9GlFDanRX7YAf15_Y9Ti-y9KfUM5iKymT0" />
  <meta name="theme-color" content="#13111C" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="stylesheet" href="/assets/styles.css" />
</head>
<body data-page="notfound">
${header("")}
<main id="main-content"><div class="container">
<div class="intro"><h1>Page Not Found</h1><p class="lede">That address does not match a Markplinth page. The Markdown editor is one click away.</p></div>
<div class="action-bar"><a class="btn btn-primary" href="/">Open Markdown Editor</a><a class="btn" href="/markdown-cheat-sheet">Markdown Cheat Sheet</a></div>
${related("")}
</div></main>
${footer}
</body>
</html>
`);

writeFileSync(`${ROOT}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${ALL.map(([p], i) => `  <url>\n    <loc>${ORIGIN}${p}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>${i === 0 ? "1.0" : "0.8"}</priority>\n  </url>`).join("\n")}\n</urlset>\n`);
writeFileSync(`${ROOT}/robots.txt`, `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);
console.log("built", pages.length);
