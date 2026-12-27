import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("/workspace/site10-research/enc/node_modules/playwright");
const origin = process.argv[2] || "http://localhost:8222";
const out = process.argv[3] || "/tmp/mp-shots";
import { mkdirSync } from "node:fs";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: "/opt/google/chrome/chrome" });
const routes = (process.argv[4] || "/").split(",");
for (const r of routes) for (const [n, w, h] of [["1440", 1440, 900], ["375", 375, 812], ["320", 320, 640]]) {
  const p = await browser.newPage({ viewport: { width: w, height: h } });
  const errs = [];
  p.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
  p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(origin + r, { waitUntil: "networkidle" });
  const name = (r === "/" ? "home" : r.slice(1)) + "-" + n;
  await p.screenshot({ path: out + "/" + name + ".png" });
  const m = await p.evaluate(() => { const c = document.querySelector(".btn-primary"); return { cta: c ? Math.round(c.getBoundingClientRect().bottom) : null, sw: document.documentElement.scrollWidth, iw: innerWidth, ls: localStorage.length }; });
  console.log(name, JSON.stringify(m), errs.join(" | "));
  await p.close();
}
await browser.close();
