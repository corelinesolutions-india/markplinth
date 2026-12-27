import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("/workspace/site10-research/enc/node_modules/playwright");
const ROOT = "/workspace/tier1-portfolio/markplinth";
const browser = await chromium.launch({ executablePath: "/opt/google/chrome/chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto("http://localhost:8222/index.html", { waitUntil: "networkidle" });
const b64 = await page.evaluate(async () => {
  await Promise.all([document.fonts.load('800 64px "Urbanist"'), document.fonts.load('700 28px "Lato"'), document.fonts.load('600 24px "Inconsolata"'), document.fonts.load('400 22px "Inconsolata"')]);
  const c = document.createElement("canvas"); c.width = 1200; c.height = 630;
  const g = c.getContext("2d");
  g.fillStyle = "#13111C"; g.fillRect(0, 0, 1200, 630);
  g.strokeStyle = "rgba(167,139,250,0.08)"; g.lineWidth = 1;
  for (let x = 0; x <= 1200; x += 40) { g.beginPath(); g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, 630); g.stroke(); }
  for (let y = 0; y <= 630; y += 40) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(1200, y + 0.5); g.stroke(); }
  g.fillStyle = "#A78BFA"; g.beginPath(); g.roundRect(72, 64, 56, 56, 12); g.fill();
  g.fillStyle = "#13111C"; g.fillRect(84, 79, 32, 5); g.fillRect(84, 90, 24, 5); g.fillRect(84, 101, 28, 5);
  g.fillStyle = "#FBBF24"; g.fillRect(84, 79, 4, 27);
  g.font = '800 44px "Urbanist", sans-serif'; g.fillStyle = "#F3F1F9";
  g.fillText("Markplinth", 146, 106);
  const wm = g.measureText("Markplinth").width;
  g.fillStyle = "#4A4268"; g.fillRect(146 + wm + 18, 74, 2, 38);
  g.font = '700 26px "Lato", sans-serif'; g.fillStyle = "#C4B5FD";
  g.fillText("Markdown tools", 146 + wm + 36, 104);
  g.font = '800 62px "Urbanist", sans-serif'; g.fillStyle = "#F3F1F9";
  g.fillText("Online Markdown Editor", 72, 214);
  g.fillText("with Live Preview", 72, 282);
  g.font = '400 27px "Lato", sans-serif'; g.fillStyle = "#B4AEC8";
  g.fillText("Sanitized GFM preview, HTML converters, table builder,", 72, 336);
  g.fillText("README studio, TOC generator. Runs in your browser.", 72, 372);
  // mini plinth
  g.fillStyle = "#1C1929"; g.beginPath(); g.roundRect(72, 408, 1056, 150, 12); g.fill();
  g.strokeStyle = "#342E4B"; g.lineWidth = 2; g.strokeRect(73, 409, 1054, 148);
  g.fillStyle = "#8B6CF0"; g.fillRect(150, 424, 2, 118);
  g.font = '500 22px "Inconsolata", monospace';
  g.fillStyle = "#7C749A"; g.fillText("1", 118, 450); g.fillText("2", 118, 482); g.fillText("3", 118, 514); g.fillText("4", 110, 546);
  g.fillStyle = "#C4B5FD"; g.fillText("## Release notes", 166, 450);
  g.fillStyle = "#ECE8F8"; g.fillText("- [x] Ship **tables**", 166, 482);
  g.fillStyle = "#FBBF24"; g.fillText("| Area | Status |", 166, 514);
  g.fillStyle = "#ECE8F8"; g.fillText("| :--- | ---:   |", 166, 546);
  g.fillStyle = "#342E4B"; g.fillRect(600, 424, 1, 118);
  g.font = '800 30px "Urbanist", sans-serif'; g.fillStyle = "#F3F1F9"; g.fillText("Release notes", 624, 456);
  g.fillStyle = "#A78BFA"; g.beginPath(); g.roundRect(626, 474, 18, 18, 4); g.fill();
  g.font = '700 16px "Lato", sans-serif'; g.fillStyle = "#13111C"; g.fillText("\u2713", 630, 488);
  g.font = '400 22px "Lato", sans-serif'; g.fillStyle = "#F3F1F9"; g.fillText("Ship tables", 654, 490);
  g.fillStyle = "#252136"; g.fillRect(624, 506, 220, 36);
  g.font = '700 20px "Lato", sans-serif'; g.fillStyle = "#C4B5FD"; g.fillText("Area", 636, 530); g.fillText("Status", 760, 530);
  g.font = '600 22px "Inconsolata", monospace'; g.fillStyle = "#FBBF24"; g.textAlign = "right";
  g.fillText("markplinth.vercel.app", 1128, 600);
  return c.toDataURL("image/jpeg", 0.9).split(",")[1];
});
writeFileSync(ROOT + "/og.jpg", Buffer.from(b64, "base64"));
for (const size of [192, 512]) {
  const icon = await page.evaluate((size) => {
    const c = document.createElement("canvas"); c.width = size; c.height = size;
    const g = c.getContext("2d"); const k = size / 32; g.scale(k, k);
    g.fillStyle = "#A78BFA"; g.beginPath(); g.roundRect(1, 1, 30, 30, 7); g.fill();
    g.fillStyle = "#13111C"; g.fillRect(7, 8, 18, 3); g.fillRect(7, 14.5, 13, 3); g.fillRect(7, 21, 16, 3);
    g.fillStyle = "#FBBF24"; g.fillRect(7, 8, 2.5, 16);
    return c.toDataURL("image/png").split(",")[1];
  }, size);
  writeFileSync(ROOT + "/icon-" + size + ".png", Buffer.from(icon, "base64"));
}
await browser.close();
console.log("assets ok");
