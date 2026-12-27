import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("/workspace/site10-research/enc/node_modules/playwright");
const ORIGIN = process.argv[2] || "https://markplinth.vercel.app";
const QA_DIR = "/workspace/tier1-portfolio/visual-qa/self/markplinth-v1";
const KEY = "d9bd3a5365e10e4d948fadfbed5c97bd";
mkdirSync(QA_DIR, { recursive: true });
const ROUTES = ["/", "/markdown-to-html", "/html-to-markdown", "/markdown-table-generator", "/github-readme-generator", "/markdown-toc-generator", "/markdown-cheat-sheet", "/markdown-formatter", "/changelog-markdown", "/markdown-to-plain-text", "/about", "/privacy"];
const out = { http: [], httpFailures: [] };
const targets = [...ROUTES.map((r) => [r, 200]), ["/_vercel/insights/script.js", 200], ["/googled280c06165bba41b.html", 200], ["/og.jpg", 200], ["/favicon.svg", 200], ["/manifest.webmanifest", 200], ["/robots.txt", 200], ["/sitemap.xml", 200], ["/" + KEY + ".txt", 200], ["/sw.js", 200], ["/DESIGN.md", 404], ["/definitely-missing-page-404-check", 404]];
for (const [p, exp] of targets) {
  const res = await fetch(ORIGIN + p);
  out.http.push(res.status + " " + p);
  if (res.status !== exp) out.httpFailures.push(p + " expected " + exp + " got " + res.status);
  if (p === "/sw.js") out.swCache = (await res.text()).includes("markplinth-v1-20261228");
  if (p.includes("definitely-missing")) out.missingStyled = (await res.text()).includes("Page Not Found");
  if (p === "/" + KEY + ".txt") out.keyBody = (await res.text()).trim();
}
const sm = await (await fetch(ORIGIN + "/sitemap.xml")).text();
out.sitemap = [];
for (const u of [...sm.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1])) out.sitemap.push((await fetch(u)).status + " " + u);
out.cspHeader = (await fetch(ORIGIN + "/")).headers.get("content-security-policy");

const browser = await chromium.launch({ executablePath: "/opt/google/chrome/chrome" });
const rows = [];
const VPS = [["1440", 1440, 900], ["375", 375, 812], ["320", 320, 640]];
for (const route of ROUTES) {
  for (const [vp, w, h] of VPS) {
    for (const menu of vp === "1440" ? ["closed"] : ["closed", "open"]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h } });
      const page = await ctx.newPage();
      const issues = [];
      page.on("console", (m) => { if (m.type() === "error") issues.push("console: " + m.text()); });
      page.on("pageerror", (e) => issues.push("pageerror: " + e.message));
      page.on("requestfailed", (r) => issues.push("failed: " + r.url()));
      page.on("response", (r) => { if (r.status() >= 400) issues.push("http" + r.status() + ": " + r.url()); });
      page.on("request", (r) => { if (!r.url().startsWith(ORIGIN) && !r.url().startsWith("data:") && !r.url().startsWith("blob:")) issues.push("external: " + r.url()); });
      await page.addInitScript(() => {
        window.__csp = [];
        document.addEventListener("securitypolicyviolation", (e) => window.__csp.push(e.violatedDirective + " " + e.blockedURI));
      });
      await page.goto(ORIGIN + route, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      if (menu === "open") { await page.click("#menu-toggle"); await page.waitForTimeout(150); }
      const m = await page.evaluate(() => {
        const cta = document.querySelector(".btn-primary").getBoundingClientRect();
        let minFont = 99, minTouch = 999, maxRight = 0, smallFont = [], smallTouch = [];
        const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && !e.closest(".sr-only") && !e.classList.contains("sr-only"); };
        document.querySelectorAll("body *").forEach((e) => {
          if (!vis(e)) return;
          const hasText = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
          if (hasText) { const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < minFont) minFont = fs; if (fs < 12) smallFont.push(e.tagName + "." + e.className + " " + fs); }
        });
        document.querySelectorAll("svg text").forEach((e) => { const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < minFont) minFont = fs; });
        document.querySelectorAll("button, a, summary, input, textarea").forEach((e) => {
          if (!vis(e)) return;
          const r = e.getBoundingClientRect();
          if (e.classList.contains("skip-link")) return;
          if (r.height < minTouch) minTouch = r.height;
          if (r.height < 43.5) smallTouch.push(e.tagName + "." + e.className + " " + r.height.toFixed(1));
          if (e.tagName === "BUTTON" || e.classList.contains("btn")) maxRight = Math.max(maxRight, r.right);
        });
        const inline = document.querySelectorAll("[style]").length + document.querySelectorAll("style").length;
        const native = document.querySelectorAll('select, input[type="range"], input[type="date"], input[type="time"], input[type="color"], input[type="checkbox"]').length;
        return { ctaBottom: Math.round(cta.bottom * 10) / 10, ctaText: document.querySelector(".btn-primary").textContent.trim(), sw: document.documentElement.scrollWidth, iw: innerWidth, minFont, minTouch: Math.round(minTouch * 10) / 10, maxRight: Math.round(maxRight * 10) / 10, smallFont, smallTouch, inline, native, ls: localStorage.length, csp: window.__csp, h1: document.querySelectorAll("h1").length, title: document.title };
      });
      rows.push({ route, vp, menu, ...m, issues });
      const fname = route === "/" ? "home" : route.slice(1);
      if (menu === "closed" && ((fname === "home") || (fname === "markdown-table-generator" && vp === "1440") || ((fname === "about" || fname === "privacy") && vp === "320"))) {
        await page.screenshot({ path: QA_DIR + "/" + fname + "-" + vp + ".png" });
      }
      await ctx.close();
    }
  }
}
out.rows = rows.length;
out.overflow = rows.filter((r) => r.sw > r.iw).map((r) => r.route + " " + r.vp + " " + r.menu + " " + r.sw);
out.issues = rows.flatMap((r) => r.issues.map((i) => r.route + " " + r.vp + " " + i));
out.cspLoad = rows.flatMap((r) => r.csp.map((c) => r.route + " " + c));
out.inlineStyles = rows.filter((r) => r.inline).length;
out.native = rows.reduce((a, r) => a + r.native, 0);
out.lsNonZero = rows.filter((r) => r.ls !== 0).length;
out.minFont = Math.min(...rows.map((r) => r.minFont));
out.minTouch = Math.min(...rows.map((r) => r.minTouch));
out.smallFont = [...new Set(rows.flatMap((r) => r.smallFont))];
out.smallTouch = [...new Set(rows.flatMap((r) => r.smallTouch))];
out.maxButtonRight320 = Math.max(...rows.filter((r) => r.vp === "320").map((r) => r.maxRight));
out.ctaMax = Object.fromEntries(VPS.map(([vp]) => [vp, Math.max(...rows.filter((r) => r.vp === vp).map((r) => r.ctaBottom))]));
out.ctaHome = Object.fromEntries(VPS.map(([vp]) => [vp, rows.find((r) => r.route === "/" && r.vp === vp && r.menu === "closed").ctaBottom]));
out.ctaOver = rows.filter((r) => r.ctaBottom > 360).map((r) => r.route + " " + r.vp + " " + r.menu + " " + r.ctaBottom);
out.h1NotOne = rows.filter((r) => r.h1 !== 1).length;
writeFileSync(QA_DIR + "/layout-rows.json", JSON.stringify(rows, null, 1));

//FUNC
await browser.close();
writeFileSync(QA_DIR + "/layout-summary.json", JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 1));
