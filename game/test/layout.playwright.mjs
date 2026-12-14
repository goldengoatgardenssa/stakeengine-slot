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
      soundStart: box(document.querySelector("#sound-start")),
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
  if (layout.soundStart) {
    for (const name of ["logo", "sound", "info", "history", "spin", "heist", "auto", "ante", "reels", "goat", "marquee"]) {
      assert.equal(overlaps(layout.soundStart, layout[name]), false, `${label} Tap for sound covers ${name}`);
    }
  }
  const topButtons = ["history", "sound", "info"];
  for (const name of topButtons) {
    const box = layout[name];
    assert.ok(box && box.width > 8 && box.height > 8, `${label} ${name} has no size`);
    assert.ok(box.y >= -0.5 && box.x >= -0.5 && box.right <= layout.vw + 0.5 && box.bottom <= layout.vh + 0.5, `${label} ${name} is clipped by the viewport`);
    if (layout.soundStart) {
      assert.equal(overlaps(box, layout.soundStart), false, `${label} ${name} overlaps Tap for sound`);
    }
  }
  if (layout.soundStart) {
    const pill = layout.soundStart;
    assert.ok(pill.y >= -0.5 && pill.x >= -0.5 && pill.right <= layout.vw + 0.5 && pill.bottom <= layout.vh + 0.5, `${label} Tap for sound is clipped by the viewport`);
  }
  for (let i = 0; i < topButtons.length; i += 1) {
    for (let j = i + 1; j < topButtons.length; j += 1) {
      assert.equal(overlaps(layout[topButtons[i]], layout[topButtons[j]]), false, `${label} ${topButtons[i]} overlaps ${topButtons[j]}`);
    }
  }
}

const viewports = [
  { width: 320, height: 568 },
  { width: 320, height: 569 },
  { width: 320, height: 540 },
  { width: 360, height: 640 },
  { width: 390, height: 844 },
  { width: 1200, height: 675 },
  { width: 1280, height: 720 },
];

const browser = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox"] });
const failures = [];
try {
  for (const viewport of viewports) {
    const label = `${viewport.width}x${viewport.height}`;
    const page = await browser.newPage({ viewport, hasTouch: viewport.height > viewport.width });
    const missing = [];
    const consoleErrors = [];
    page.on("response", (res) => {
      if (res.status() >= 400) missing.push(`${res.status()} ${res.url()}`);
    });
    page.on("pageerror", (error) => consoleErrors.push(String(error)));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    await page.goto(GAME, { waitUntil: "networkidle" });
    await page.locator("#loading").waitFor({ state: "detached" });
    await page.locator("#reels .cell").nth(29).waitFor();
    const layout = await readLayout(page);
    try {
      assertBoard(layout, label);
      assert.deepEqual(missing, [], `${label} 404s: ${missing.join(", ")}`);
      assert.deepEqual(consoleErrors, [], `${label} console: ${consoleErrors.join(" | ")}`);
      const fonts = await page.evaluate(() => [...document.fonts].filter((face) => face.status === "error").map((face) => face.family));
      assert.deepEqual(fonts, [], `${label} font load errors`);
      if (viewport.height > viewport.width) {
        const shown = await page.evaluate(() => {
          const label = document.querySelector("#heist .heist-label");
          return {
            label: getComputedStyle(label).display,
            opacity: getComputedStyle(document.querySelector("#heist")).opacity,
            disabled: document.querySelector("#heist").disabled,
            auto: getComputedStyle(document.querySelector("#auto img.off.hover")).display,
            autoDisabled: document.querySelector("#auto").disabled,
          };
        });
        assert.equal(shown.disabled, false);
        assert.equal(shown.autoDisabled, false);
        assert.equal(shown.opacity, "1", `${label} Buy Heist is dim`);
        assert.notEqual(shown.label, "none", `${label} Buy Heist label is hidden`);
        assert.equal(shown.auto, "block", `${label} auto looks idle`);
      }
    } catch (error) {
      failures.push(error);
    }
    if (fs.existsSync("/opt/cursor/artifacts") && viewport.width === 320 && viewport.height === 569) {
      await page.screenshot({ path: "/opt/cursor/artifacts/hud-320x569-first-load.png" });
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

  const shot = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const art = "/opt/cursor/artifacts";
  shot.on("pageerror", (error) => failures.push(new Error(String(error))));
  await shot.goto(GAME, { waitUntil: "networkidle" });
  await shot.locator("#loading").waitFor({ state: "detached" });
  await shot.locator("#reels .cell").nth(29).waitFor();
  const sample = await shot.evaluate(async () => {
    await Promise.all([...document.images].filter((img) => img.src).map((img) => img.decode().catch(() => {})));
    const atlas = new Image();
    atlas.src = "assets/art-v5/symbols/atlas.webp";
    await atlas.decode().catch(() => {});
    const seen = new Set();
    let bytes = 0;
    const add = (img) => {
      if (!img || !img.currentSrc && !img.src) return;
      const key = img.currentSrc || img.src;
      if (seen.has(key) || !img.naturalWidth) return;
      seen.add(key);
      bytes += img.naturalWidth * img.naturalHeight * 4;
    };
    for (const img of document.images) add(img);
    add(atlas);
    for (const canvas of document.querySelectorAll("canvas")) bytes += canvas.width * canvas.height * 4;
    const fps = await new Promise((resolve) => {
      let frames = 0;
      const start = performance.now();
      const tick = (now) => {
        frames += 1;
        if (now - start < 1000) requestAnimationFrame(tick);
        else resolve(frames);
      };
      requestAnimationFrame(tick);
    });
    return { bytes, textures: seen.size, fps };
  });
  console.log(JSON.stringify(sample));
  if (fs.existsSync(art)) {
    await shot.screenshot({ path: `${art}/le-goaty-1280x720.png` });
    await shot.setViewportSize({ width: 320, height: 568 });
    await shot.waitForTimeout(200);
    await shot.screenshot({ path: `${art}/le-goaty-mobile-320.png` });
    await shot.setViewportSize({ width: 390, height: 844 });
    await shot.waitForTimeout(200);
    await shot.screenshot({ path: `${art}/le-goaty-mobile-390.png` });
    await shot.setViewportSize({ width: 1280, height: 720 });
    for (const level of ["big", "mega", "epic", "legendary"]) {
      await shot.evaluate((name) => window.__leGoatyTest.showWin(name), level);
      await shot.locator(".win-scene").waitFor({ state: "visible" });
      await shot.screenshot({ path: `${art}/le-goaty-win-${level}.png` });
      await shot.evaluate(() => window.__leGoatyTest.clearFx());
    }
    await shot.evaluate(() => window.__leGoatyTest.armAnticipate());
    await shot.screenshot({ path: `${art}/le-goaty-anticipation.png` });
    await shot.evaluate(() => window.__leGoatyTest.armTumble());
    await shot.screenshot({ path: `${art}/le-goaty-tumble.png` });
    await shot.evaluate(() => window.__leGoatyTest.showHeistBig());
    await shot.locator(".scene-big").waitFor({ state: "visible" });
    await shot.waitForTimeout(250);
    await shot.screenshot({ path: `${art}/le-goaty-heist-big.png` });
    await shot.evaluate(() => window.__leGoatyTest.clearFx());
    await shot.evaluate(() => window.__leGoatyTest.showIntro());
    await shot.locator(".feature-sheet").waitFor({ state: "visible" });
    await shot.screenshot({ path: `${art}/le-goaty-heist-intro.png` });
  }
  await shot.close();
} finally {
  await browser.close();
}

if (failures.length) {
  for (const error of failures) console.error(error);
  process.exit(1);
}
console.log("layout ok");
