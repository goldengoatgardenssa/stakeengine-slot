import { createCopy, modeLabel, replayLine } from "./copy.js";
import { formatCost, formatMoney, fromApi, toApi } from "./format.js";
import { createAudio } from "./audio.js";
import { connect, indexForAmount, roundStillOpen, selectResumeBet } from "./rgs.js";
import { MANIFEST, WIN_ART } from "./manifest.js";
import { MATH } from "./math-config.js";
import { symbolMarkup } from "./symbols.js";
import { ROW_COUNT, planTumble } from "./reels.js";

const REELS = 6;
const STRIP = ["L4", "L3", "L2", "L1", "H5", "H4", "H3", "H2", "H1", "C1", "C2", "C3", "M", "K", "W", "S"];
const IDLE = [
  ["W", "H1", "L1", "C3", "S"],
  ["H2", "L2", "C1", "H5", "L4"],
  ["K", "H3", "L3", "M", "H4"],
  ["L1", "C2", "H1", "L2", "W"],
  ["H4", "L4", "S", "H2", "C1"],
  ["L3", "H5", "C3", "L1", "K"],
];

const params = new URLSearchParams(location.search);
const audio = createAudio();
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const stage = document.querySelector("#stage");
const reelsEl = document.querySelector("#reels");
const veilEl = document.querySelector("#veil");
const hudEl = document.querySelector("#hud");
const bannerEl = document.querySelector("#banner");
const fx = document.querySelector("#fx");
const ctx = fx.getContext("2d");
const mascot = document.querySelector("#mascot");
const cabinet = document.querySelector("#cabinet");

const ui = {
  balance: document.querySelector("#balance"),
  win: document.querySelector("#win"),
  bet: document.querySelector("#bet"),
  balanceLabel: document.querySelector("#balance-label"),
  winLabel: document.querySelector("#win-label"),
  betLabel: document.querySelector("#bet-label"),
  spin: document.querySelector("#spin"),
  auto: document.querySelector("#auto"),
  heist: document.querySelector("#heist"),
  ante: document.querySelector("#ante"),
  history: document.querySelector("#history"),
  turbo: document.querySelector("#turbo"),
  sound: document.querySelector("#sound"),
  info: document.querySelector("#info"),
  dec: document.querySelector("#bet-dec"),
  inc: document.querySelector("#bet-inc"),
  costbox: document.querySelector("#costbox"),
  costLabel: document.querySelector("#cost-label"),
  realCost: document.querySelector("#real-cost"),
  modal: document.querySelector("#modal"),
  error: document.querySelector("#error"),
  replayControls: document.querySelector("#replay-controls"),
  replayPlay: document.querySelector("#replay-play"),
  session: document.querySelector("#session"),
  winbox: document.querySelector(".winbox"),
};

const HISTORY_KEY = "le-goaty-history";
const AUDIO_KEY = "le-goaty-audio";
let copy = createCopy(params.get("social") === "true");
let session = null;
let currency = "USD";
let social = params.get("social") === "true";
let betIndex = 0;
let pinnedBetApi = null;
let balance = 0;
let winShown = 0;
let wagered = 0;
let spinning = false;
let slam = false;
let turbo = false;
let soundOn = true;
let anteOn = false;
let autoLeft = 0;
let stopOnFeature = true;
let autoLoss = 0;
let autoWin = 0;
let sessionLoss = 0;
let lastFeature = false;
let celebrated = false;
let forceId = params.get("force");
let removed = [];
let board = [];
const particles = [];
const reelNodes = [];

const GRID_NAME = {
  W: "W", S: "S", c: "C1", d: "C2", e: "C3", m: "M", k: "K",
  a: "H1", b: "H2", f: "H3", g: "H4", h: "H5",
  1: "L1", 2: "L2", 3: "L3", 4: "L4",
};

function money(amount) {
  return formatMoney(amount, currency, social);
}

function betApiAmount() {
  if (session?.replay) return Number(params.get("amount") || 0);
  if (pinnedBetApi != null) return pinnedBetApi;
  return session?.betLevelsApi?.[betIndex] ?? 0;
}

function betAmount() {
  return fromApi(betApiAmount());
}

function activeCost() {
  if (session?.replay) return Number(session.replayData?.costMultiplier || 1);
  return anteOn ? MATH.modes.ante.cost : 1;
}

function renderMeters() {
  ui.balance.textContent = session?.replay ? "—" : money(balance);
  ui.win.textContent = money(winShown);
  const cost = activeCost();
  const base = betAmount();
  ui.bet.textContent = money(base);
  ui.balanceLabel.textContent = copy.strings.balance;
  ui.winLabel.textContent = copy.strings.win;
  const caption = document.querySelector("#replay-caption");
  if (session?.replay) {
    ui.betLabel.textContent = cost > 1 ? `${modeLabel(params.get("mode") || "base")} ${formatCost(cost)}` : copy.strings.bet;
    if (caption) {
      caption.textContent = replayLine({
        social,
        mode: params.get("mode") || "base",
        cost,
        baseText: money(base),
        realText: money(base * cost),
      });
    }
  } else if (cost > 1) {
    ui.betLabel.textContent = `${copy.strings.bet} ${formatCost(cost)}`;
  } else {
    ui.betLabel.textContent = copy.strings.bet;
  }
  if (ui.costbox) {
    const showCost = Boolean(session?.replay && cost > 1);
    ui.costbox.classList.toggle("hidden", !showCost);
    if (showCost) {
      ui.costLabel.textContent = copy.strings.realCost;
      ui.realCost.textContent = money(base * cost);
    }
  }
  ui.spin.textContent = autoLeft > 0 ? String(autoLeft) : copy.strings.spin;
  ui.auto.textContent = autoLeft > 0 ? copy.strings.stop : copy.strings.auto;
  ui.ante.textContent = anteOn ? `${copy.strings.ante} ${formatCost(MATH.modes.ante.cost)}` : copy.strings.ante;
  ui.heist.textContent = copy.strings.feature;
  ui.history.textContent = copy.strings.history;
  ui.turbo.textContent = turbo ? copy.strings.fastOn : copy.strings.fast;
  ui.turbo.setAttribute("aria-pressed", String(turbo));
  ui.ante?.setAttribute("aria-pressed", String(anteOn));
  ui.dec.setAttribute("aria-label", copy.strings.decrease);
  ui.inc.setAttribute("aria-label", copy.strings.increase);
  ui.sound.setAttribute("aria-label", soundOn ? copy.strings.soundOn : copy.strings.soundOff);
  ui.sound.setAttribute("aria-pressed", String(soundOn));
}

function wait(ms) {
  const limit = reduce || slam ? 16 : turbo ? Math.min(ms, Math.max(70, ms * 0.45)) : ms;
  return new Promise((resolve) => setTimeout(resolve, limit));
}

function cellSize() {
  const height = reelNodes[0]?.clientHeight || 0;
  return height > 20 ? height / ROW_COUNT : 64;
}

function columnsFrom(packed) {
  if (!packed) return [];
  if (Array.isArray(packed)) return packed;
  const cols = Array.from({ length: REELS }, () => Array.from({ length: ROW_COUNT }, () => ({ name: "L4" })));
  const glyphs = packed.grid || "";
  for (let index = 0; index < glyphs.length; index += 1) {
    const reel = Math.floor(index / ROW_COUNT);
    const row = index % ROW_COUNT;
    if (!cols[reel]) continue;
    cols[reel][row] = { name: GRID_NAME[glyphs[index]] || "L4" };
  }
  for (const [reel, row, coin] of packed.coins || []) cols[reel][row].coin = coin;
  for (const [reel, row, bell] of packed.bells || []) cols[reel][row].bell = bell;
  for (const [reel, row, level] of packed.golds || []) cols[reel][row].golden = level;
  return cols;
}

function makeCell(symbol, motion) {
  const cell = document.createElement("div");
  cell.className = "cell";
  cell.style.height = `${cellSize()}px`;
  const level = symbol.golden || 0;
  if (level) cell.classList.add(`gold-${Math.min(3, level)}`);
  cell.innerHTML = symbolMarkup(symbol, { motion });
  return cell;
}

function fillStrip(strip, symbols, motion) {
  const fragment = document.createDocumentFragment();
  for (const symbol of symbols) fragment.append(makeCell(symbol, motion));
  strip.replaceChildren(fragment);
  strip.style.transform = "translate3d(0,0,0)";
}

function paintBoard(columns) {
  board = columns;
  columns.forEach((column, index) => {
    const strip = reelNodes[index].querySelector(".strip");
    fillStrip(strip, column, false);
  });
}

function buildReels() {
  reelsEl.replaceChildren();
  reelNodes.length = 0;
  for (let reel = 0; reel < REELS; reel += 1) {
    const column = document.createElement("div");
    column.className = "reel";
    column.dataset.reel = String(reel);
    const strip = document.createElement("div");
    strip.className = "strip";
    column.append(strip);
    reelsEl.append(column);
    reelNodes.push(column);
  }
}

function cellEl(reel, row) {
  return reelNodes[reel]?.querySelectorAll(".cell")[row] || null;
}

function mood(name) {
  const pose = MANIFEST.mascot[name] ? name : "idle";
  mascot.className = `mascot ${pose}`;
  const img = mascot.querySelector("img");
  if (img && img.dataset.pose !== pose) {
    img.dataset.pose = pose;
    img.src = MANIFEST.mascot[pose];
  }
}

function spinEase(t) {
  if (t < 0.16) return (t / 0.16) ** 2 * 0.1;
  const u = (t - 0.16) / 0.84;
  const c1 = 1.55;
  const c3 = c1 + 1;
  const back = 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2;
  return 0.1 + 0.9 * back;
}

function animateY(node, from, to, duration) {
  return new Promise((resolve) => {
    if (reduce || slam || duration < 20) {
      node.style.transform = `translate3d(0, ${to}px, 0)`;
      resolve();
      return;
    }
    const start = performance.now();
    const step = (now) => {
      if (slam) {
        node.style.transform = `translate3d(0, ${to}px, 0)`;
        resolve();
        return;
      }
      const t = Math.min(1, (now - start) / duration);
      const y = from + (to - from) * spinEase(Math.min(1, t));
      node.style.transform = `translate3d(0, ${y}px, 0)`;
      if (t < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
}

function leadCount(anticipation) {
  if (reduce || slam) return 0;
  return (turbo ? 8 : 12) + anticipation * 4;
}

function spinDuration(index, anticipation) {
  if (turbo) return 320 + index * 48 + anticipation * 220;
  return 760 + index * 120 + anticipation * 480;
}

async function spinReel(index, finalColumn, anticipation) {
  const reel = reelNodes[index];
  const strip = reel.querySelector(".strip");
  const count = leadCount(anticipation);
  const height = cellSize();
  if (!count) {
    fillStrip(strip, finalColumn, false);
    strip.querySelectorAll(".cell").forEach((cell) => cell.classList.add("land"));
    return;
  }
  const lead = Array.from({ length: count }, (_, step) => ({ name: STRIP[(index * 3 + step) % STRIP.length] }));
  const tail = { name: STRIP[(index + 4) % STRIP.length] };
  fillStrip(strip, lead.concat(finalColumn, [tail]), true);
  const cells = strip.children;
  finalColumn.forEach((symbol, row) => {
    const cell = cells[count + row];
    cell.innerHTML = symbolMarkup(symbol);
    const level = symbol.golden || 0;
    if (level) cell.classList.add(`gold-${Math.min(3, level)}`);
  });
  if (anticipation > 0) reel.classList.add("hot");
  strip.classList.add("moving");
  await animateY(strip, 0, -count * height, spinDuration(index, anticipation));
  strip.classList.remove("moving");
  reel.classList.remove("hot");
  fillStrip(strip, finalColumn, false);
  strip.querySelectorAll(".cell").forEach((cell) => cell.classList.add("land"));
  audio.reelStop();
}

async function showReveal(event) {
  const columns = columnsFrom(event.board);
  removed = [];
  const flags = event.anticipation || [];
  if (flags.some((value) => value > 0)) {
    mood("anticipate");
    audio.anticipate();
  }
  await Promise.all(columns.map((column, index) => spinReel(index, column, flags[index] || 0)));
  board = columns;
  audio.land();
}

function onceMotion(node, duration) {
  return new Promise((resolve) => {
    const done = () => resolve();
    node.addEventListener("transitionend", done, { once: true });
    setTimeout(done, duration + 40);
  });
}

async function tumbleReel(index, plan, column) {
  const strip = reelNodes[index].querySelector(".strip");
  const height = cellSize();
  const duration = reduce || slam ? 16 : turbo ? 260 : 460;
  const cells = [...strip.children];
  if (plan.mode !== "drop" || cells.length !== ROW_COUNT) {
    fillStrip(strip, column, false);
    strip.style.transform = `translate3d(0, ${-ROW_COUNT * height}px, 0)`;
    await animateY(strip, -ROW_COUNT * height, 0, duration);
    fillStrip(strip, column, false);
    strip.querySelectorAll(".cell").forEach((cell) => cell.classList.add("land"));
    return;
  }
  const keep = new Set(plan.survivorRows);
  cells.forEach((node, row) => {
    node.style.position = "absolute";
    node.style.left = "0";
    node.style.width = "100%";
    node.style.top = `${row * height}px`;
    if (!keep.has(row)) node.classList.add("clear");
  });
  if (plan.fresh.length) await wait(130);
  cells.forEach((node, row) => {
    if (!keep.has(row)) node.remove();
  });
  const motions = [];
  plan.survivorRows.forEach((fromRow, slot) => {
    const node = cells[fromRow];
    const end = plan.fresh.length + slot;
    node.style.top = `${end * height}px`;
    node.style.transform = `translate3d(0, ${(fromRow - end) * height}px, 0)`;
    motions.push(node);
  });
  plan.fresh.forEach((symbol, slot) => {
    const node = makeCell(symbol, false);
    node.style.position = "absolute";
    node.style.left = "0";
    node.style.width = "100%";
    node.style.top = `${slot * height}px`;
    node.style.transform = `translate3d(0, ${-(slot + plan.fresh.length + 1) * height}px, 0)`;
    strip.append(node);
    motions.push(node);
  });
  strip.getBoundingClientRect();
  for (const node of motions) {
    node.style.transition = `transform ${duration}ms cubic-bezier(.18, 1.05, .32, 1)`;
    node.style.transform = "translate3d(0,0,0)";
  }
  await Promise.all(motions.map((node) => onceMotion(node, duration)));
  fillStrip(strip, column, false);
  for (let slot = 0; slot < plan.fresh.length; slot += 1) {
    strip.children[slot]?.classList.add("land");
  }
}

async function showTumble(event) {
  const next = columnsFrom(event.board);
  const plans = board.length === next.length ? planTumble(board, next, removed) : next.map((column) => ({ mode: "replace", column }));
  audio.tumble();
  await Promise.all(next.map((column, index) => tumbleReel(index, plans[index], column)));
  board = next;
  removed = [];
}

function markRemoved(list) {
  for (const pos of list || []) removed.push({ reel: pos.reel, row: pos.row });
}

function clearWins() {
  reelsEl.querySelectorAll(".win,.hot,.bell-slam").forEach((node) => {
    node.classList.remove("win", "hot", "bell-slam");
  });
}

function highlight(wins) {
  let flown = 0;
  for (const win of wins || []) {
    for (const pos of win.positions || []) {
      const node = cellEl(pos.reel, pos.row);
      if (!node) continue;
      node.classList.add("win");
      const rect = node.getBoundingClientRect();
      const host = fx.getBoundingClientRect();
      burst(rect.left - host.left + rect.width / 2, rect.top - host.top + rect.height / 2, 8, "spark");
      if (flown < 8) {
        flyToWin(node);
        flown += 1;
      }
    }
  }
}

function flyToWin(node) {
  if (reduce || !node || !ui.win) return;
  const coin = document.createElement("img");
  coin.className = "payout-coin";
  coin.alt = "";
  coin.src = MANIFEST.particles.coin;
  const from = node.getBoundingClientRect();
  const to = ui.win.getBoundingClientRect();
  coin.style.left = `${from.left + from.width / 2 - 14}px`;
  coin.style.top = `${from.top + from.height / 2 - 14}px`;
  document.body.append(coin);
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  requestAnimationFrame(() => {
    coin.style.transform = `translate(${dx}px, ${dy}px) scale(0.35)`;
    coin.style.opacity = "0.05";
  });
  const done = () => coin.remove();
  coin.addEventListener("transitionend", done, { once: true });
  setTimeout(done, 800);
  ui.winbox?.classList.add("paid");
  setTimeout(() => ui.winbox?.classList.remove("paid"), 720);
}

const sprites = {};

function loadSprite(name, src) {
  const image = new Image();
  image.src = src;
  sprites[name] = image;
}

function burst(x, y, count, sprite = "spark") {
  if (reduce) return;
  for (let i = 0; i < count; i += 1) {
    particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 5,
      vy: -Math.random() * 4 - 1,
      life: 36,
      color: "#e2b15a",
      r: sprite === "coin" ? 7 + Math.random() * 5 : 4 + Math.random() * 4,
      sprite,
    });
  }
}

function fountain() {
  if (reduce) return;
  const width = fx.clientWidth || 600;
  for (let i = 0; i < 36; i += 1) {
    particles.push({
      x: width * 0.5 + (Math.random() - 0.5) * 140,
      y: fx.clientHeight * 0.62,
      vx: (Math.random() - 0.5) * 7,
      vy: -6 - Math.random() * 4,
      life: 80,
      color: "#e2b15a",
      r: 8 + Math.random() * 6,
      sprite: i % 3 === 0 ? "dust" : "coin",
    });
  }
}

function frame() {
  const width = fx.clientWidth;
  const height = fx.clientHeight;
  if (fx.width !== width) fx.width = width;
  if (fx.height !== height) fx.height = height;
  ctx.clearRect(0, 0, width, height);
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const bit = particles[i];
    bit.x += bit.vx;
    bit.y += bit.vy;
    bit.vy += 0.12;
    bit.life -= 1;
    ctx.globalAlpha = Math.max(0, bit.life / (bit.kind === "snow" ? 220 : 70));
    if (bit.kind === "snow") {
      ctx.fillStyle = "#f4f8ff";
      ctx.beginPath();
      ctx.arc(bit.x, bit.y, bit.r, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const image = sprites[bit.sprite];
      if (image?.complete && image.naturalWidth) {
        ctx.drawImage(image, bit.x - bit.r, bit.y - bit.r, bit.r * 2, bit.r * 2);
      } else {
        ctx.fillStyle = bit.color;
        ctx.beginPath();
        ctx.arc(bit.x, bit.y, Math.max(2, bit.r * 0.35), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (bit.life <= 0 || bit.y > height + 8) particles.splice(i, 1);
  }
  if (!reduce) {
    let snow = 0;
    for (const bit of particles) if (bit.kind === "snow") snow += 1;
    if (snow < 42) {
      particles.push({
        kind: "snow",
        x: Math.random() * width,
        y: -6,
        vx: 0.25 + Math.random() * 0.35,
        vy: 0.55 + Math.random() * 0.9,
        life: 260,
        color: "#f4f8ff",
        r: 1.2 + Math.random() * 1.6,
        sprite: "dust",
      });
    }
  }
  ctx.globalAlpha = 1;
  requestAnimationFrame(frame);
}

async function countTo(target) {
  const start = winShown;
  const began = performance.now();
  const duration = slam || reduce ? 40 : turbo ? 280 : 700;
  ui.winbox?.classList.add("hot");
  await new Promise((resolve) => {
    const step = (now) => {
      const t = Math.min(1, (now - began) / duration);
      winShown = start + (target - start) * (1 - (1 - t) ** 3);
      ui.win.textContent = money(winShown);
      if (t < 1 && !slam) requestAnimationFrame(step);
      else {
        winShown = target;
        renderMeters();
        resolve();
      }
    };
    requestAnimationFrame(step);
  });
  setTimeout(() => ui.winbox?.classList.remove("hot"), 500);
}

function waitGate(html) {
  veilEl.classList.remove("hidden");
  veilEl.innerHTML = html;
  return new Promise((resolve) => {
    const go = () => {
      veilEl.classList.add("hidden");
      veilEl.innerHTML = "";
      resolve();
    };
    veilEl.querySelector("[data-go]")?.addEventListener("click", go);
    veilEl.addEventListener("click", go, { once: true });
  });
}

function sceneCard(title, detail, button, art) {
  return `<div class="scene-card"><img class="scene-art" alt="" src="${art}" /><b>${title}</b><p>${detail || ""}</p><button class="text-btn" type="button" data-go>${button}</button></div>`;
}

const TIER_COPY = {
  nice: () => copy.strings.nice,
  big: () => copy.strings.big,
  mega: () => copy.strings.mega,
  epic: () => copy.strings.epic,
  legendary: () => copy.strings.legendary,
};

function showBanner(text) {
  bannerEl.innerHTML = `<strong>${text}</strong>`;
  setTimeout(() => {
    if (bannerEl.firstChild) bannerEl.replaceChildren();
  }, turbo ? 700 : 1400);
}

async function ceremony(level) {
  const label = TIER_COPY[level]?.();
  if (!label || celebrated) return;
  celebrated = true;
  if (level === "mega" || level === "epic" || level === "legendary") mood("shock");
  else mood("celebrate");
  fountain();
  audio.win(level);
  stage.classList.add("shake");
  veilEl.classList.remove("hidden");
  veilEl.innerHTML = `<div class="ceremony tier-${level}"><img class="scene-art" alt="" src="${WIN_ART[level] || WIN_ART.big}" /><b>${label}</b><strong class="roll">${money(winShown)}</strong></div>`;
  await new Promise((resolve) => {
    const done = () => resolve();
    veilEl.addEventListener("pointerdown", done, { once: true });
    setTimeout(done, slam || reduce ? 200 : level === "legendary" ? 2800 : 1700);
  });
  veilEl.classList.add("hidden");
  veilEl.innerHTML = "";
  stage.classList.remove("shake");
  mood("idle");
}

async function playEvents(events) {
  let feature = false;
  celebrated = false;
  for (const event of events) {
    if (session?.client?.event && !session.replay) session.client.event(event.index).catch(() => {});
    switch (event.type) {
      case "reveal":
        clearWins();
        await showReveal(event);
        break;
      case "tumbleBoard":
        clearWins();
        await showTumble(event);
        break;
      case "winInfo": {
        for (const win of event.wins || []) markRemoved(win.positions);
        highlight(event.wins);
        mood("celebrate");
        audio.coin();
        burst(fx.clientWidth * 0.5, fx.clientHeight * 0.45, 6, "dust");
        const hit = ((event.totalWin || 0) / 100) * wagered;
        if (hit > winShown) {
          winShown = hit;
          ui.win.textContent = money(winShown);
        }
        await wait(700);
        break;
      }
      case "collector": {
        audio.sack();
        markRemoved([event.sack, ...(event.coins || [])]);
        cellEl(event.sack.reel, event.sack.row)?.classList.add("win");
        for (const coin of event.coins || []) {
          const node = cellEl(coin.reel, coin.row);
          node?.classList.add("win");
          flyToWin(node);
        }
        const sack = cellEl(event.sack.reel, event.sack.row);
        const to = sack?.getBoundingClientRect();
        for (const coin of event.coins || []) {
          const node = cellEl(coin.reel, coin.row);
          if (!node || !to) continue;
          const from = node.getBoundingClientRect();
          node.classList.add("suck");
          node.style.transform = `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(0.15)`;
        }
        await wait(420);
        break;
      }
      case "goldenSet":
        for (const cell of event.cells || []) {
          const node = cellEl(cell.reel, cell.row);
          if (!node) continue;
          node.classList.remove("gold-1", "gold-2", "gold-3");
          node.classList.add(`gold-${Math.min(3, cell.level)}`);
        }
        break;
      case "multiplierLand":
        markRemoved([{ reel: event.reel, row: event.row }]);
        cellEl(event.reel, event.row)?.classList.add("bell-slam");
        stage.classList.add("shake");
        audio.bell();
        await wait(280);
        stage.classList.remove("shake");
        break;
      case "multiplierApply":
        ui.winbox?.classList.add("hot");
        setTimeout(() => ui.winbox?.classList.remove("hot"), 400);
        break;
      case "setWin":
        if (event.winLevel && event.winLevel !== "nice") showBanner(TIER_COPY[event.winLevel]?.() || "");
        break;
      case "setTotalWin":
        await countTo((event.amount / 100) * wagered);
        break;
      case "bonusReveal":
        await waitGate(sceneCard(copy.strings.deeper, "", copy.strings.start, MANIFEST.ui.fsIntro));
        break;
      case "freeSpinTrigger": {
        feature = true;
        lastFeature = true;
        stage.classList.add("feature");
        audio.setTheme("bonus");
        audio.feature();
        mood("celebrate");
        const lines = copy.strings.featureIntro(String(event.bonusTier || "normal").toUpperCase(), event.totalFs).split("\n");
        await waitGate(sceneCard(lines[0], lines[1] || "", copy.strings.start, MANIFEST.ui.fsIntro));
        break;
      }
      case "freeSpinRetrigger":
        showBanner(`+${event.added} ${copy.strings.freespins}`);
        await wait(360);
        break;
      case "updateFreeSpin":
        hudEl.innerHTML = `<span>${copy.strings.freespins} ${event.amount}/${event.total}</span><span>${copy.strings.meter} ${event.meter}×</span>`;
        break;
      case "freeSpinEnd":
        await countTo((event.amount / 100) * wagered);
        if (event.winLevel) await ceremony(event.winLevel);
        await waitGate(sceneCard(copy.strings.featureOutro, money(winShown), copy.strings.collect, MANIFEST.ui.fsOutro));
        stage.classList.remove("feature");
        audio.setTheme("base");
        mood("idle");
        hudEl.replaceChildren();
        break;
      case "wincap":
        await ceremony("legendary");
        break;
      case "finalWin":
        await countTo((event.amount / 100) * wagered);
        if (!feature && event.winLevel) await ceremony(event.winLevel);
        if (!feature) hudEl.replaceChildren();
        break;
      default:
        console.warn("unhandled event", event.type);
    }
  }
}

function openModal(html) {
  ui.modal.classList.remove("hidden");
  ui.modal.innerHTML = html;
  ui.modal.querySelector("[data-cancel]")?.addEventListener("click", closeModal);
}

function closeModal() {
  ui.modal.classList.add("hidden");
  ui.modal.innerHTML = "";
}

function infoHtml() {
  const rows = Object.entries(MATH.paytable)
    .map(([id, pays]) => `<tr><td><div class="thumb">${symbolMarkup({ name: id })}</div></td><td>${copy.symbols[id].name}</td><td>${(pays[5] / 100).toFixed(2)}×</td><td>${(pays[8] / 100).toFixed(2)}×</td><td>${(pays[12] / 100).toFixed(2)}×</td></tr>`)
    .join("");
  const scatter = MATH.scatterPay || {};
  const scatterLine = `Three clovers return ${(scatter[3] / 100).toFixed(2)}×. Four return ${(scatter[4] / 100).toFixed(2)}×. Five return ${(scatter[5] / 100).toFixed(2)}×.`;
  return `<div class="sheet"><h2>${copy.strings.gameName}</h2><p>${copy.strings.tagline}</p>
    <div class="sheet-grid">
      <div><h3>${copy.strings.rules}</h3>${copy.rules.map((rule) => `<p>${rule}</p>`).join("")}
        ${copy.strings.uiGuide.map((line) => `<p>${line}</p>`).join("")}</div>
      <div class="pays"><h3>${copy.strings.table}</h3>
        <table><thead><tr><th></th><th>${copy.strings.symbol}</th><th>5+</th><th>8+</th><th>12+</th></tr></thead><tbody>${rows}</tbody></table>
        <p>${scatterLine}</p></div>
    </div>
    <p>${copy.strings.disclaimer}</p>
    <button class="text-btn" type="button" data-cancel>${copy.strings.close}</button></div>`;
}

async function settle(round) {
  const base = fromApi(round.amount || toApi(betAmount()));
  if (base > 0) wagered = base;
  winShown = 0;
  renderMeters();
  await playEvents(round.state || []);
  if (roundStillOpen(round) && !session.replay) {
    const ended = await session.client.endRound();
    if (ended?.balance) balance = fromApi(ended.balance.amount);
  }
  renderMeters();
}

async function doSpin(nextMode) {
  if (spinning) {
    slam = true;
    return;
  }
  if (session.replay) return;
  const cost = MATH.modes[nextMode].cost;
  const stake = betAmount() * cost;
  if (balance + 1e-8 < stake) {
    openModal(`<div class="sheet"><p>${copy.strings.insufficient}</p><button class="text-btn" type="button" data-cancel>${copy.strings.close}</button></div>`);
    autoLeft = 0;
    return;
  }
  spinning = true;
  slam = false;
  audio.unlock();
  lastFeature = false;
  wagered = betAmount();
  sessionLoss += stake;
  const started = performance.now();
  const amount = betApiAmount();
  let played = null;
  try {
    const force = session.mock ? forceId : null;
    forceId = null;
    const data = await session.client.play({ amount, mode: nextMode, currency, force });
    played = data.round;
    balance = fromApi(data.balance.amount);
    renderMeters();
    await settle(data.round);
  } catch (error) {
    spinning = false;
    autoLeft = 0;
    if (error.message === "ERR_IPB") {
      openModal(`<div class="sheet"><p>${copy.strings.insufficient}</p><button class="text-btn" type="button" data-cancel>${copy.strings.close}</button></div>`);
    } else showError(copy.strings.connectFail);
    return;
  }
  const minimum = session.jurisdiction?.minimumRoundDuration || 0;
  const remain = minimum - (performance.now() - started);
  if (remain > 0) await wait(remain);
  if (played) rememberRound(nextMode, stake, winShown, played.state);
  spinning = false;
  mood("idle");
  if (autoLeft > 0 && (nextMode === "base" || nextMode === "ante")) {
    if (stopOnFeature && lastFeature) autoLeft = 0;
    if (autoLoss > 0 && sessionLoss >= autoLoss) autoLeft = 0;
    if (autoWin > 0 && winShown >= autoWin) autoLeft = 0;
    autoLeft -= 1;
    renderMeters();
    if (autoLeft > 0) doSpin(anteOn ? "ante" : "base");
  }
}

function rememberRound(modeName, bet, win, events) {
  try {
    const list = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    list.unshift({ t: Date.now(), mode: modeName, bet, win, events });
    const trimmed = list.slice(0, 12);
    const json = JSON.stringify(trimmed);
    if (json.length < 450000) localStorage.setItem(HISTORY_KEY, json);
  } catch { /* ignore quota */ }
}

function showError(message) {
  document.querySelector("#boot")?.remove();
  ui.error.classList.remove("hidden");
  ui.error.innerHTML = `<div><h1>${copy.strings.gameName}</h1><p>${message}</p></div>`;
}

function heistHtml() {
  const art = MANIFEST.ui.heistCard;
  const cards = (copy.strings.heistCards || []).map((card) => {
    const cost = MATH.modes[card.mode].cost;
    return `<div class="card" style="background-image:url('${art}')"><div>${card.title}</div><b>${formatCost(cost)}</b><p>${card.blurb}</p><p class="price">${money(betAmount() * cost)}</p>
    <button class="text-btn" type="button" data-mode="${card.mode}">${copy.strings.confirm}</button></div>`;
  }).join("");
  return `<div class="sheet"><h2>${copy.strings.featureTitle}</h2><div class="cards">${cards}</div><button class="text-btn" type="button" data-cancel>${copy.strings.cancel}</button></div>`;
}

function bind() {
  ui.spin.addEventListener("click", () => doSpin(anteOn ? "ante" : "base"));
  ui.dec.addEventListener("click", () => {
    pinnedBetApi = null;
    if (betIndex > 0) betIndex -= 1;
    renderMeters();
  });
  ui.inc.addEventListener("click", () => {
    pinnedBetApi = null;
    if (betIndex < (session.betLevels || []).length - 1) betIndex += 1;
    renderMeters();
  });
  ui.turbo.addEventListener("click", () => {
    turbo = !turbo;
    renderMeters();
  });
  ui.info.addEventListener("click", () => openModal(infoHtml()));
  ui.ante.addEventListener("click", () => {
    anteOn = !anteOn;
    renderMeters();
  });
  ui.auto.addEventListener("click", () => {
    if (autoLeft > 0) {
      autoLeft = 0;
      renderMeters();
      return;
    }
    openModal(`<div class="sheet"><h2>${copy.strings.autoTitle}</h2><p>${copy.strings.autoBody(25)}</p>
      <div class="gridbets">
        <button class="text-btn" type="button" data-n="10">10</button>
        <button class="text-btn" type="button" data-n="25">25</button>
        <button class="text-btn" type="button" data-n="50">50</button>
        <button class="text-btn" type="button" data-n="100">100</button>
      </div>
      <p><label><input id="stop-feature" type="checkbox" checked /> ${copy.strings.stopFeature}</label></p>
      <p><label>${copy.strings.lossLimit} <input id="loss-limit" type="number" min="0" value="0" /></label>
      <label>${copy.strings.winLimit} <input id="win-limit" type="number" min="0" value="0" /></label></p>
      <button class="text-btn" type="button" data-cancel>${copy.strings.cancel}</button></div>`);
    ui.modal.querySelectorAll("[data-n]").forEach((button) => {
      button.addEventListener("click", () => {
        autoLeft = Number(button.dataset.n);
        stopOnFeature = ui.modal.querySelector("#stop-feature").checked;
        autoLoss = Number(ui.modal.querySelector("#loss-limit").value) || 0;
        autoWin = Number(ui.modal.querySelector("#win-limit").value) || 0;
        sessionLoss = 0;
        closeModal();
        renderMeters();
        doSpin(anteOn ? "ante" : "base");
      });
    });
  });
  ui.heist.addEventListener("click", () => {
    openModal(heistHtml());
    ui.modal.querySelectorAll("[data-mode]").forEach((button) => {
      button.addEventListener("click", () => {
        const next = button.dataset.mode;
        closeModal();
        doSpin(next);
      });
    });
  });
  ui.history.addEventListener("click", () => {
    const list = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    const rows = list.length
      ? list.map((item, index) => `<button class="text-btn" type="button" data-hist="${index}">${new Date(item.t).toLocaleTimeString()} ${modeLabel(item.mode)} ${money(item.bet)} → ${money(item.win)}</button>`).join("")
      : `<p>${copy.strings.noRounds}</p>`;
    openModal(`<div class="sheet"><h2>${copy.strings.history}</h2><div class="gridbets">${rows}</div><button class="text-btn" type="button" data-cancel>${copy.strings.close}</button></div>`);
    ui.modal.querySelectorAll("[data-hist]").forEach((button) => {
      button.addEventListener("click", async () => {
        const item = list[Number(button.dataset.hist)];
        closeModal();
        if (item?.events) {
          spinning = true;
          wagered = item.bet || betAmount();
          await playEvents(item.events);
          spinning = false;
        }
      });
    });
  });
  ui.bet.addEventListener("click", () => {
    if (session.replay) return;
    const buttons = (session.betLevels || []).map((level, index) => `<button class="text-btn" type="button" data-bet="${index}">${money(level)}</button>`).join("");
    openModal(`<div class="sheet"><h2>${copy.strings.bet}</h2><div class="gridbets">${buttons}</div><button class="text-btn" type="button" data-cancel>${copy.strings.close}</button></div>`);
    ui.modal.querySelectorAll("[data-bet]").forEach((button) => {
      button.addEventListener("click", () => {
        pinnedBetApi = null;
        betIndex = Number(button.dataset.bet);
        renderMeters();
        closeModal();
      });
    });
  });
  ui.sound.addEventListener("click", () => {
    openModal(`<div class="sheet"><h2>${copy.strings.sound}</h2>
      <p><button class="text-btn" type="button" id="tog-sound">${soundOn ? copy.strings.soundOn : copy.strings.soundOff}</button></p>
      <p><label>${copy.strings.sfx} <input id="sfx-vol" type="range" min="0" max="100" value="80" /></label></p>
      <p><label>${copy.strings.music} <input id="music-vol" type="range" min="0" max="100" value="55" /></label></p>
      <button class="text-btn" type="button" data-cancel>${copy.strings.close}</button></div>`);
    const save = () => audio.setLevels({
      sfx: Number(ui.modal.querySelector("#sfx-vol").value) / 100,
      musicLevel: Number(ui.modal.querySelector("#music-vol").value) / 100,
    });
    ui.modal.querySelector("#sfx-vol")?.addEventListener("input", save);
    ui.modal.querySelector("#music-vol")?.addEventListener("input", save);
    ui.modal.querySelector("#tog-sound")?.addEventListener("click", () => {
      soundOn = !soundOn;
      audio.setLevels({ sound: soundOn });
      renderMeters();
    });
  });
  ui.replayPlay.addEventListener("click", async () => {
    if (spinning) return;
    spinning = true;
    ui.replayPlay.disabled = true;
    const data = session.replayData;
    const amount = Number(params.get("amount") || 0);
    await settle({
      amount,
      payout: Math.round(amount * (data.payoutMultiplier || 0)),
      active: false,
      state: data.state || [],
    });
    spinning = false;
    ui.replayPlay.disabled = false;
    ui.replayPlay.textContent = copy.strings.playAgain;
  });
  window.addEventListener("keydown", (event) => {
    const space = event.code === "Space";
    const enter = event.code === "Enter";
    if (!space && !enter) return;
    const tag = event.target?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "BUTTON") return;
    if (space) event.preventDefault();
    if (space && session?.jurisdiction?.disabledSpacebar) return;
    if (!ui.modal.classList.contains("hidden") || !veilEl.classList.contains("hidden") || session?.replay) return;
    doSpin(anteOn ? "ante" : "base");
  });
}

function applyJurisdiction() {
  const rules = session.jurisdiction || {};
  social = social || rules.socialCasino;
  copy = createCopy(social);
  if (rules.disabledTurbo) ui.turbo.classList.add("hidden");
  if (rules.disabledAutoplay) ui.auto.classList.add("hidden");
  if (rules.disabledBuyFeature) ui.heist.classList.add("hidden");
  if (rules.displaySessionTimer) ui.session.classList.remove("hidden");
  if (session.replay) {
    ui.dec.classList.add("hidden");
    ui.inc.classList.add("hidden");
    document.querySelector("#mode-actions").classList.add("hidden");
    ui.spin.classList.add("hidden");
    ui.replayControls.classList.remove("hidden");
  }
  if (session.mock && !session.replay) {
    document.querySelector(".brand").insertAdjacentHTML("beforeend", `<span class="pill">${copy.strings.preview}</span>`);
  }
}

function resizeCells() {
  if (spinning) return;
  const height = cellSize();
  for (const reel of reelNodes) {
    for (const cell of reel.querySelectorAll(".cell")) cell.style.height = `${height}px`;
  }
}

async function mountFrame() {
  try {
    const response = await fetch(MANIFEST.frame.window);
    if (!response.ok) return;
    const data = await response.json();
    const win = data.window;
    if (!win || !data.width || !data.height) return;
    const insetX = win.w * 0.012;
    const insetY = win.h * 0.018;
    cabinet.style.setProperty("--win-x", `${((win.x + insetX) / data.width) * 100}%`);
    cabinet.style.setProperty("--win-y", `${((win.y + insetY) / data.height) * 100}%`);
    cabinet.style.setProperty("--win-w", `${((win.w - insetX * 2) / data.width) * 100}%`);
    cabinet.style.setProperty("--win-h", `${((win.h - insetY * 2) / data.height) * 100}%`);
  } catch { /* the style defaults keep the reels inside the bezel */ }
}

async function preloadArt() {
  const names = ["W", "S", "C1", "C2", "C3", "M", "K", "H1", "H2", "H3", "H4", "H5", "L1", "L2", "L3", "L4"];
  const urls = names.flatMap((name) => ["base", "glow", "highlight"].map((layer) => `assets/art-le-goaty/symbols/layers/${name}_${layer}.webp`));
  urls.push(MANIFEST.frame.image, ...Object.values(MANIFEST.mascot), ...Object.values(MANIFEST.ui), ...Object.values(MANIFEST.particles));
  await Promise.race([
    Promise.all(urls.map((src) => new Promise((resolve) => {
      const image = new Image();
      image.onload = () => resolve();
      image.onerror = () => resolve();
      image.src = src;
    }))),
    wait(1800),
  ]);
}

async function boot() {
  window.addEventListener("error", (event) => {
    const target = event.target;
    if (target instanceof HTMLImageElement && target.classList.contains("base")) {
      target.closest(".sym")?.classList.add("fallback");
    }
  }, true);
  mascot.innerHTML = `<img alt="" src="${MANIFEST.mascot.idle}" data-pose="idle" />`;
  loadSprite("coin", MANIFEST.particles.coin);
  loadSprite("spark", MANIFEST.particles.spark);
  loadSprite("dust", MANIFEST.particles.dust);
  buildReels();
  mountFrame();
  requestAnimationFrame(frame);
  new ResizeObserver(() => resizeCells()).observe(cabinet);
  try {
    const saved = JSON.parse(localStorage.getItem(AUDIO_KEY) || "{}");
    if (typeof saved.sfx === "number") audio.setLevels({ sfx: saved.sfx, musicLevel: saved.music, sound: saved.soundOn });
  } catch { /* ignore */ }
  try {
    session = await connect(params);
  } catch (error) {
    showError(error.message === "network" ? copy.strings.connectFail : copy.strings.replayFail);
    return;
  }
  if (session.replay && !session.replayData) {
    showError(copy.strings.replayFail);
    return;
  }
  currency = session.currency || params.get("currency") || "USD";
  balance = session.balance || 0;
  const levels = session.betLevelsApi || [];
  betIndex = indexForAmount(levels, session.defaultBetApi ?? toApi(session.defaultBet || 0));
  if (session.resume?.amount != null) {
    const picked = selectResumeBet(levels, Number(session.resume.amount));
    session.betLevelsApi = picked.levels;
    session.betLevels = picked.levels.map((level) => fromApi(level));
    betIndex = picked.index;
    pinnedBetApi = picked.pinned;
  }
  applyJurisdiction();
  renderMeters();
  bind();
  await preloadArt();
  paintBoard(IDLE.map((column) => column.map((name) => ({ name }))));
  document.querySelector("#boot")?.remove();
  if (session.jurisdiction?.displaySessionTimer) {
    const began = Date.now();
    setInterval(() => {
      const elapsed = Math.floor((Date.now() - began) / 1000);
      const minutes = String(Math.floor(elapsed / 60)).padStart(2, "0");
      const seconds = String(elapsed % 60).padStart(2, "0");
      ui.session.textContent = `${minutes}:${seconds}`;
    }, 1000);
  }
  if (session.resume) await settle(session.resume);
}

boot();
