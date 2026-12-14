/**
 * Layout gates for the Studio viewports.
 * Run: NODE_PATH=/tmp/pw/node_modules node game/test/layout.playwright.mjs
 * Chrome: CHROME=/usr/local/bin/google-chrome GAME_URL=http://127.0.0.1:8106/?mock=1
 */
import assert from "node:assert/strict";
import fs from "node:fs";

const playwright = await import("playwright-core").catch(() => import("/tmp/pw/node_modules/playwright-core/index.mjs"));
const { chromium } = playwright;

const GAME = process.env.GAME_URL || "http://127.0.0.1:8106/?mock=1";
const CHROME = process.env.CHROME || "/usr/local/bin/google-chrome";

function overlaps(a, b) {
  if (!a || !b || b.width < 1 || b.height < 1) return false;
  return !(a.right <= b.x + 0.5 || a.x >= b.right - 0.5 || a.bottom <= b.y + 0.5 || a.y >= b.bottom - 0.5);
}

async function readLayout(page) {
  return page.evaluate(() => {
    const box = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height, right: r.right, bottom: r.bottom };
    };
    return {
      vw: window.innerWidth,
      vh: window.innerHeight,
      cells: [...document.querySelectorAll("#reels .cell")].map(box),
      marquee: box(document.querySelector(".marquee")),
      goat: box(document.querySelector("#mascot")),
      cabinet: box(document.querySelector(".cabinet")),
      reels: box(document.querySelector("#reels")),
      betbar: box(document.querySelector("#betbar")),
      topbar: box(document.querySelector(".topbar")),
      logo: box(document.querySelector(".logo")),
      preview: box(document.querySelector("#preview-note")),
      spin: box(document.querySelector("#spin")),
      heist: box(document.querySelector("#heist")),
      auto: box(document.querySelector("#auto")),
      ante: box(document.querySelector("#ante")),
      sound: box(document.querySelector("#sound")),
      info: box(document.querySelector("#info")),
      history: box(document.querySelector("#history")),
    };
  });
}

function assertBoard(layout, label) {
  assert.equal(layout.cells.length, 30, `${label} cell count`);
  const blockers = ["marquee", "goat", "betbar", "topbar", "spin", "heist", "auto"];
  layout.cells.forEach((cell, index) => {
    assert.ok(cell.width > 8 && cell.height > 8, `${label} cell ${index} has no size`);
    assert.ok(cell.x >= -0.5 && cell.y >= -0.5, `${label} cell ${index} starts off screen`);
    assert.ok(cell.right <= layout.vw + 0.5 && cell.bottom <= layout.vh + 0.5, `${label} cell ${index} leaves the viewport`);
    for (const name of blockers) {
      assert.equal(overlaps(cell, layout[name]), false, `${label} cell ${index} is covered by ${name}`);
    }
  });
  const goat = layout.goat;
  const frame = layout.cabinet;
  assert.ok(goat, `${label} goat`);
  assert.ok(frame, `${label} cabinet`);
  assert.ok(goat.x >= -0.5 && goat.y >= -0.5 && goat.right <= layout.vw + 0.5 && goat.bottom <= layout.vh + 0.5, `${label} goat leaves the viewport`);
  assert.equal(overlaps(goat, layout.reels), false, `${label} goat covers the reels`);
  assert.equal(overlaps(goat, layout.betbar), false, `${label} goat covers the bet bar`);
  if (layout.vh > layout.vw) {
    assert.ok(goat.x >= frame.x + 6, `${label} goat clips the cabinet's left edge`);
    assert.ok(goat.y >= frame.y + 6, `${label} goat clips the cabinet's top edge`);
    assert.ok(goat.right <= frame.right - 4, `${label} goat clips the cabinet's right edge`);
    assert.ok(layout.reels.y >= goat.bottom - 0.5, `${label} goat covers the cells`);
    const floor = layout.vw <= 360 ? 40 : 40;
    layout.cells.forEach((cell, index) => {
      assert.ok(cell.width >= floor && cell.height >= floor, `${label} cell ${index} is ${cell.width.toFixed(1)}×${cell.height.toFixed(1)}, need ${floor}px`);
    });
  }
  assert.ok(layout.preview && layout.preview.width > 8, `${label} preview label`);
  for (const name of ["logo", "sound", "info", "history", "spin", "heist", "auto", "ante"]) {
    assert.equal(overlaps(layout.preview, layout[name]), false, `${label} preview covers ${name}`);
  }
  assert.equal(overlaps(layout.preview, layout.reels), false, `${label} preview covers the reels`);
}

const viewports = [
  { width: 320, height: 568 },
  { width: 360, height: 640 },
  { width: 390, height: 844 },
  { width: 1200, height: 675 },
];

const browser = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox"] });
const failures = [];
try {
  for (const viewport of viewports) {
    const label = `${viewport.width}x${viewport.height}`;
    const page = await browser.newPage({ viewport, hasTouch: viewport.height > viewport.width });
    const missing = [];
    page.on("response", (res) => {
      if (res.status() >= 400) missing.push(`${res.status()} ${res.url()}`);
    });
    await page.goto(GAME, { waitUntil: "networkidle" });
    await page.locator("#loading").waitFor({ state: "detached" });
    await page.locator("#reels .cell").nth(29).waitFor();
    const layout = await readLayout(page);
    try {
      assertBoard(layout, label);
      assert.deepEqual(missing, [], `${label} 404s: ${missing.join(", ")}`);
      const fonts = await page.evaluate(() => [...document.fonts].filter((face) => face.status === "error").map((face) => face.family));
      assert.deepEqual(fonts, [], `${label} font load errors`);
      if (viewport.height > viewport.width) {
        const shown = await page.evaluate(() => ({
          heist: getComputedStyle(document.querySelector("#heist img.hover")).display,
          auto: getComputedStyle(document.querySelector("#auto img.off.hover")).display,
          heistDisabled: document.querySelector("#heist").disabled,
          autoDisabled: document.querySelector("#auto").disabled,
        }));
        assert.equal(shown.heistDisabled, false);
        assert.equal(shown.autoDisabled, false);
        assert.equal(shown.heist, "block", `${label} Buy Heist looks idle`);
        assert.equal(shown.auto, "block", `${label} auto looks idle`);
      }
    } catch (error) {
      failures.push(error);
    }
    await page.close();
  }

  const page = await browser.newPage({ viewport: { width: 1200, height: 675 } });
  await page.goto(GAME, { waitUntil: "networkidle" });
  await page.locator("#loading").waitFor({ state: "detached" });
  await page.evaluate(() => window.__leGoatyTest.showRetrigger("The vault goes deeper +2"));
  const banner = page.locator(".retrigger-banner");
  await banner.waitFor({ state: "visible", timeout: 1000 });
  const text = await banner.textContent();
  assert.match(text, /deeper \+2/i);
  const box = await banner.boundingBox();
  assert.ok(box && box.width > 40 && box.height > 16, "banner has no box");
  if (fs.existsSync("/opt/cursor/artifacts")) {
    await page.screenshot({ path: "/opt/cursor/artifacts/le-goaty-retrigger.png" });
  }
  await page.locator(".retrigger-banner").waitFor({ state: "detached", timeout: 2500 });
  await page.close();
} finally {
  await browser.close();
}

if (failures.length) {
  for (const error of failures) console.error(error);
  process.exit(1);
}
console.log("layout ok");
