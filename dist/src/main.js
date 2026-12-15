import { createCopy, resolveLang } from "./copy.js";
import { formatMoney, fromApi, toApi } from "./format.js";
import { createAudio } from "./audio.js";
import { connect } from "./rgs.js";
import { MATH } from "./math-config.js";
import { MANIFEST, detectArt } from "./manifest.js";
import { boardWithoutGold, createBonusGate, sceneKind, shouldAnticipate, shouldReplaceMarkup, slowReels, tierForEnd, tierFromX } from "./board-fx.js";
import { easeOutCubic } from "./titles.js";
import { buyMicros, chipCaption, consumeEvent, modeCost, rtpSummary, stakeMicros } from "./payouts.js";
import { BOARD_COLS, BOARD_ROWS, decodeBoard, glyphStyle, goldenMarkup, symbolMarkup } from "./symbols.js";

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
const mascotImg = document.querySelector("#mascot-img");
const sprites = {};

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
  modal: document.querySelector("#modal"),
  error: document.querySelector("#error"),
  replayControls: document.querySelector("#replay-controls"),
  replayPlay: document.querySelector("#replay-play"),
  replayMeta: document.querySelector("#replay-meta"),
  replayBase: document.querySelector("#replay-base"),
  replayMode: document.querySelector("#replay-mode"),
  replayTotal: document.querySelector("#replay-total"),
  netMeter: document.querySelector("#net-meter"),
  net: document.querySelector("#net"),
  timerMeter: document.querySelector("#timer-meter"),
  timer: document.querySelector("#timer"),
};

const HISTORY_KEY = "le-goaty-history";
const AUDIO_KEY = "le-goaty-audio";
let copy = createCopy(params.get("social") === "true");
let session = null;
let currency = "USD";
let social = params.get("social") === "true";
let betIndex = 0;
let balance = 0;
let winShown = 0;
let wagered = 0;
let spinning = false;
let locked = false;
let betOverride = null;
let betOverrideApi = null;
let net = 0;
let roundStarted = 0;
let sessionStarted = 0;
let slam = false;
const TURBO_KEY = "le-goaty-turbo";
let turbo = false;
try { turbo = localStorage.getItem(TURBO_KEY) === "1"; } catch { /* storage can be blocked in an iframe */ }
let soundOn = true;
let explicitMute = false;
let anteOn = false;
let autoLeft = 0;
let stopOnFeature = true;
let autoLoss = 0;
let autoWin = 0;
let sessionLoss = 0;
let lastFeature = false;
let forceId = null;
const particles = [];
const particlePool = [];
const MAX_PARTICLES = 150;

function money(amount) {
  return formatMoney(amount, currency, social);
}

function moneyHundredths(hundredths) {
  return money(fromApi(stakeMicros(hundredths, toApi(betAmount() || 0))));
}

let popupPending = 0;

function floatChip(chip) {
  if (!chip || !(chip.hundredths > 0)) return;
  const line = document.querySelector("#reel-message");
  if (!line) return;
  const text = chipCaption(chip, moneyHundredths(chip.hundredths));
  const prior = line.dataset.chips || "";
  const next = prior ? `${prior}   ${text}` : text;
  line.dataset.chips = next;
  line.textContent = next;
}

function showEventChips(event) {
  const step = consumeEvent(popupPending, event);
  popupPending = step.pending;
  step.chips.forEach(floatChip);
}

function betAmount() {
  if (betOverride != null) return betOverride;
  return session?.betLevels?.[betIndex] ?? 0;
}

function apiAmount() {
  if (betOverrideApi != null) return betOverrideApi;
  return session?.betLevelsApi?.[betIndex];
}

function selectServerAmount(apiValue) {
  const display = fromApi(apiValue);
  const levels = session?.betLevels || [];
  const index = levels.findIndex((level) => Math.abs(level - display) < 1e-6);
  if (index >= 0) {
    betIndex = index;
    betOverride = null;
    betOverrideApi = null;
    return;
  }
  betOverride = display;
  betOverrideApi = Number(apiValue);
}

let balanceShown = 0;
let balanceAnim = 0;

function setBalance(next, animate = true) {
  const target = Number(next) || 0;
  const from = balanceShown;
  balance = target;
  if (balanceAnim) cancelAnimationFrame(balanceAnim);
  if (!animate || reduce || Math.abs(target - from) < 0.009) {
    balanceShown = target;
    if (ui.balance) ui.balance.textContent = session?.replay ? "—" : money(balanceShown);
    return;
  }
  const began = performance.now();
  const duration = turbo ? 180 : 480;
  const step = (now) => {
    const t = Math.min(1, (now - began) / duration);
    balanceShown = from + (target - from) * easeOutCubic(t);
    if (ui.balance && !session?.replay) ui.balance.textContent = money(balanceShown);
    if (t < 1) balanceAnim = requestAnimationFrame(step);
    else balanceAnim = 0;
  };
  balanceAnim = requestAnimationFrame(step);
}

function bumpBet() {
  const meter = ui.bet?.closest(".meter");
  meter?.classList.remove("bump");
  void meter?.offsetWidth;
  meter?.classList.add("bump");
  audio.click?.();
}

let betShown = 0;
let betTarget = null;
let betAnim = 0;

function betLabel(amount) {
  const base = betAmount();
  if (anteOn && !session?.replay) {
    const ante = fromApi(buyMicros(toApi(base || 0), modeCost("ante")));
    return `${money(base)} → ${money(ante)}`;
  }
  return money(amount);
}

function paintBet(target) {
  if (!ui.bet) return;
  if (session?.replay) {
    ui.bet.textContent = "—";
    return;
  }
  if (anteOn) {
    if (betAnim) cancelAnimationFrame(betAnim);
    betTarget = target;
    betShown = target;
    ui.bet.textContent = betLabel(target);
    return;
  }
  if (betTarget == null) {
    betTarget = target;
    betShown = target;
    ui.bet.textContent = betLabel(target);
    return;
  }
  if (Math.abs(target - betTarget) < 0.001) return;
  betTarget = target;
  if (betAnim) cancelAnimationFrame(betAnim);
  const from = betShown;
  if (reduce || Math.abs(target - from) < 0.001) {
    betShown = target;
    ui.bet.textContent = betLabel(target);
    return;
  }
  const began = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - began) / (turbo ? 160 : 340));
    betShown = from + (target - from) * easeOutCubic(t);
    ui.bet.textContent = betLabel(betShown);
    if (t < 1) betAnim = requestAnimationFrame(step);
    else betAnim = 0;
  };
  betAnim = requestAnimationFrame(step);
}

const IDLE_TIPS = ["Win up to 10,000×", "Five touching symbols tumble", "Three clovers open a heist"];
let tipIndex = 0;
let tipTimer = 0;

function setReadout(text, fill) {
  const msg = document.querySelector("#reel-message");
  const bar = document.querySelector("#vault-fill");
  if (msg && text) {
    msg.dataset.chips = "";
    msg.textContent = text;
  }
  if (bar && fill != null) bar.style.width = `${Math.max(0, Math.min(100, fill))}%`;
}

function startIdleTips() {
  if (tipTimer) return;
  tipTimer = window.setInterval(() => {
    if (spinning || stage.classList.contains("feature")) return;
    tipIndex = (tipIndex + 1) % IDLE_TIPS.length;
    setReadout(IDLE_TIPS[tipIndex], 18 + tipIndex * 12);
  }, 3200);
}

function renderMeters() {
  if (!balanceAnim) ui.balance.textContent = session?.replay ? "—" : money(balance);
  ui.win.textContent = money(winShown);
  const shown = anteOn && !session?.replay ? betAmount() * MATH.modes.ante.cost : betAmount();
  paintBet(shown);
  ui.balanceLabel.textContent = copy.strings.balance;
  ui.winLabel.textContent = copy.strings.win;
  ui.betLabel.textContent = copy.strings.bet;
  if (ui.net) ui.net.textContent = money(net);
  ui.spin.classList.toggle("stopping", spinning);
  ui.turbo.setAttribute("aria-pressed", String(turbo));
  stage.classList.toggle("turbo", turbo);
  const turboFlag = document.querySelector("[data-turbo-state]");
  if (turboFlag) turboFlag.textContent = turbo ? "ON" : "OFF";
  ui.auto?.setAttribute("aria-pressed", String(autoLeft > 0));
  ui.sound?.setAttribute("aria-pressed", String(soundOn));
  ui.ante?.setAttribute("aria-pressed", String(anteOn));
  const anteState = document.querySelector("[data-ante-state]");
  if (anteState) anteState.textContent = anteOn ? "ON" : "OFF";
}

function wait(ms) {
  const limit = reduce || slam ? 16 : turbo ? Math.min(ms, ms * 0.4) : ms;
  return new Promise((resolve) => setTimeout(resolve, limit));
}

function cellEl(reel, row) {
  return reelsEl.querySelector(`[data-reel="${reel}"][data-row="${row}"]`);
}

let shownBoard = null;
let roundToken = 0;

function paintGrid(board, dropping) {
  shownBoard = board;
  const columns = decodeBoard(board);
  const previous = reelsEl.querySelectorAll(".cell");
  const sameShape = previous.length === BOARD_COLS * BOARD_ROWS;
  if (!sameShape) reelsEl.replaceChildren();
  for (let row = 0; row < BOARD_ROWS; row += 1) {
    for (let reel = 0; reel < BOARD_COLS; reel += 1) {
      const symbol = columns[reel][row];
      let cell = sameShape ? previous[row * BOARD_COLS + reel] : null;
      if (!cell) {
        cell = document.createElement("div");
        reelsEl.append(cell);
      }
      cell.className = dropping ? "cell drop" : "cell land";
      cell.style.animationDelay = dropping ? `${reel * 28}ms` : "";
      cell.style.transform = "";
      cell.dataset.reel = String(reel);
      cell.dataset.row = String(row);
      cell.dataset.sym = symbol.name;
      cell.style.setProperty("--d", `${(reel * 5 + row) * 0.11}s`);
      const level = Math.min(3, Number(symbol.golden) || 0);
      if (level) cell.classList.add(`gold-${level}`);
      const markup = symbolMarkup(symbol) + (level ? goldenMarkup(level) : "");
      const overlays = cell.querySelectorAll(".gold-overlay").length;
      if (shouldReplaceMarkup(cell.dataset.markup || "", markup, overlays, level)) {
        cell.dataset.markup = markup;
        cell.innerHTML = markup;
      }
      cell.getAnimations?.().forEach((anim) => anim.cancel());
    }
  }
}

function reconcile(board = shownBoard) {
  if (!board || !reelsEl) return;
  paintGrid(board, false);
}

function flyCopies(nodes, target) {
  if (!target) return [];
  const stageBox = stage.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  return nodes.filter(Boolean).map((node) => {
    const from = node.getBoundingClientRect();
    const ghost = node.cloneNode(true);
    ghost.classList.add("flyer");
    ghost.style.left = `${from.left - stageBox.left}px`;
    ghost.style.top = `${from.top - stageBox.top}px`;
    ghost.style.width = `${from.width}px`;
    ghost.style.height = `${from.height}px`;
    stage.appendChild(ghost);
    requestAnimationFrame(() => {
      ghost.style.transform = `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(0.25)`;
      ghost.style.opacity = "0";
    });
    return ghost;
  });
}

function mood(name) {
  const pose = MANIFEST.mascot[name] || MANIFEST.mascot.idle;
  mascot.className = `mascot ${name}`;
  if (mascotImg && mascotImg.getAttribute("src") !== pose) mascotImg.src = pose;
}

function mountSky() {
  const img = document.querySelector("#sky-base");
  if (!img) return;
  const next = document.documentElement.dataset.orient === "portrait" ? img.dataset.port : img.dataset.land;
  if (img.getAttribute("src") !== next) img.src = next;
}

function setScene(scene) {
  stage.dataset.scene = scene;
  document.querySelectorAll(".scene").forEach((img) => {
    const want = scene && scene !== "base" && img.classList.contains(scene);
    if (want && !img.getAttribute("src")) img.src = img.dataset.src;
    if (!want && img.getAttribute("src")) {
      img.removeAttribute("src");
    }
  });
}

let veilGen = 0;

function cancelAnims(node) {
  node?.getAnimations?.().forEach((anim) => anim.cancel());
  node?.querySelectorAll?.("*").forEach((child) => child.getAnimations?.().forEach((anim) => anim.cancel()));
}

function resetBoardFx() {
  veilGen += 1;
  stage.classList.remove("anticipate", "shake", "big-win");
  reelsEl?.querySelectorAll(".cell").forEach((cell) => {
    cell.classList.remove("win", "hot", "bell-slam", "gold-1", "gold-2", "gold-3", "sack-shake");
    cell.querySelectorAll(".gold-overlay").forEach((node) => node.remove());
    cell.style.filter = "";
    cell.style.transform = "";
    delete cell.dataset.markup;
    cancelAnims(cell);
  });
  stage.querySelectorAll(".flyer").forEach((node) => node.remove());
  hudEl?.querySelectorAll(".plus-award").forEach((node) => node.remove());
  particles.length = 0;
  if (veilEl) {
    veilEl.classList.add("hidden");
    veilEl.innerHTML = "";
  }
  cancelAnims(reelsEl);
}

function clearWins() {
  reelsEl.querySelectorAll(".win,.hot,.bell-slam").forEach((node) => {
    node.classList.remove("win", "hot", "bell-slam");
    cancelAnims(node);
  });
}

function highlight(wins) {
  for (const win of wins || []) {
    for (const pos of win.positions || []) cellEl(pos.reel, pos.row)?.classList.add("win");
  }
}

function puff(kind, x, y, count) {
  if (reduce) return;
  const art = kind === "confetti"
    ? sprites.confetti[Math.floor(Math.random() * sprites.confetti.length)]
    : sprites[kind];
  const room = MAX_PARTICLES - particles.length;
  const n = Math.min(count, Math.max(0, room));
  for (let i = 0; i < n; i += 1) {
    const bit = particlePool.pop() || {};
    bit.x = x;
    bit.y = y;
    bit.vx = (Math.random() - 0.5) * (kind === "smoke" ? 1.2 : 6);
    bit.vy = kind === "smoke" ? -0.4 - Math.random() : -2 - Math.random() * 5;
    bit.life = kind === "smoke" ? 28 : 64;
    bit.img = art;
    bit.r = kind === "smoke" ? 18 : 10 + Math.random() * 8;
    particles.push(bit);
  }
}

function burst(x, y, count) {
  puff("spark", x, y, count);
}

function fountain() {
  const width = fx.clientWidth || 600;
  puff("coin", width * 0.5, (fx.clientHeight || 400) * 0.62, 18);
}

function confetti() {
  const width = fx.clientWidth || 600;
  puff("confetti", width * 0.5, 40, 14);
}

function frame() {
  if (document.hidden) {
    fx.width = 1;
    fx.height = 1;
    fx._raf = 0;
    return;
  }
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const width = fx.clientWidth || 0;
  const height = fx.clientHeight || 0;
  const bw = Math.max(1, Math.round(width * dpr));
  const bh = Math.max(1, Math.round(height * dpr));
  if (fx.width !== bw || fx.height !== bh) {
    fx.width = bw;
    fx.height = bh;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const bit = particles[i];
    bit.x += bit.vx;
    bit.y += bit.vy;
    bit.vy += 0.12;
    bit.life -= 1;
    ctx.globalAlpha = Math.max(0, bit.life / 70);
    if (bit.img?.complete) ctx.drawImage(bit.img, bit.x, bit.y, bit.r, bit.r);
    else {
      ctx.fillStyle = "#e2b15a";
      ctx.beginPath();
      ctx.arc(bit.x, bit.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (bit.life <= 0) {
      particles.splice(i, 1);
      particlePool.push(bit);
    }
  }
  ctx.globalAlpha = 1;
  fx._raf = requestAnimationFrame(frame);
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && !fx._raf) fx._raf = requestAnimationFrame(frame);
});

let countGen = 0;

const COUNT_RATE = { nice: 1, big: 1.06, mega: 1.16, epic: 1.28, legendary: 1.42 };

async function countTo(target, level = "nice") {
  if (Math.abs((winShown || 0) - target) < 0.0005) {
    winShown = target;
    ui.win.textContent = money(winShown);
    return;
  }
  const gen = ++countGen;
  const baseRate = COUNT_RATE[level] || 1;
  audio.countAt?.(baseRate);
  const start = winShown;
  const began = performance.now();
  const duration = slam || reduce ? 40 : turbo ? 140 : level === "legendary" ? 720 : level === "epic" ? 560 : 420;
  let ticks = 0;
  await new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled || gen !== countGen) return;
      settled = true;
      window.removeEventListener("pointerdown", onTap);
      winShown = target;
      ui.win.textContent = money(winShown);
      ui.win.closest(".meter")?.classList.toggle("won", target > 0);
      renderMeters();
      resolve();
    };
    const onTap = () => finish();
    window.addEventListener("pointerdown", onTap);
    const step = (now) => {
      if (settled) return;
      const t = Math.min(1, (now - began) / duration);
      winShown = start + (target - start) * easeOutCubic(t);
      ui.win.textContent = money(winShown);
      const tick = Math.floor(t * 12);
      if (tick !== ticks) {
        ticks = tick;
        audio.countAt?.(baseRate + tick * 0.035);
      }
      if (t < 1) requestAnimationFrame(step);
      else finish();
    };
    requestAnimationFrame(step);
  });
}

const TIER_COPY = {
  nice: () => copy.strings.nice,
  big: () => copy.strings.big,
  mega: () => copy.strings.mega,
  epic: () => copy.strings.epic,
  legendary: () => copy.strings.legendary,
};

const TIER_RANK = { nice: 1, big: 2, mega: 3, epic: 4, legendary: 5 };
let celebratedRank = 0;
let bonusSpinCount = 0;

async function celebrateIfHigher(level, amount, loot = false) {
  const rank = TIER_RANK[level] || 0;
  if (rank < TIER_RANK.big || rank <= celebratedRank) return;
  celebratedRank = rank;
  await ceremony(level, {
    amount,
    loot,
    label: level === "legendary" ? copy.strings.max : undefined,
  });
}

function skippable(ms, gen) {
  const limit = slam || reduce ? 40 : turbo ? Math.min(ms, 140) : ms;
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve();
    };
    const onTap = () => done();
    window.addEventListener("pointerdown", onTap);
    const timer = setTimeout(done, limit);
    const watch = setInterval(() => {
      if (gen != null && gen !== veilGen) done();
    }, 30);
    function cleanup() {
      clearTimeout(timer);
      clearInterval(watch);
      window.removeEventListener("pointerdown", onTap);
    }
  });
}

function winMeter() {
  return ui.win?.closest(".meter") || null;
}

async function ceremony(level, options = {}) {
  const label = options.label || TIER_COPY[level]?.();
  if (!label) return;
  const gen = ++veilGen;
  const kind = sceneKind(level);
  mood(kind === "max" ? "hero" : "celebrate");
  const meter = winMeter();
  meter?.classList.add("win-call");
  if (ui.winLabel) ui.winLabel.textContent = label;
  const target = Number.isFinite(options.amount) ? options.amount : winShown;
  setReadout(`${label} · ${money(target)}`);
  audio.win(level);
  if (!reduce && level !== "nice") {
    const box = ui.win?.getBoundingClientRect();
    const stageBox = stage.getBoundingClientRect();
    if (box) puff("spark", box.left - stageBox.left + box.width / 2, Math.max(8, box.top - stageBox.top), kind === "max" ? 10 : 6);
  }
  if (ui.win && Number.isFinite(target)) ui.win.textContent = money(target);
  await skippable(kind === "max" ? 520 : kind === "epic" ? 420 : 320, gen);
  if (gen !== veilGen) return;
  meter?.classList.remove("win-call");
  if (ui.winLabel) ui.winLabel.textContent = copy.strings.win;
  if (ui.win) ui.win.textContent = money(winShown);
  setReadout(IDLE_TIPS[tipIndex] || IDLE_TIPS[0]);
  stage.classList.remove("shake", "shake-hard", "big-win");
  mood("idle");
}

let eventChain = Promise.resolve();

function noteEvent(index) {
  if (!session?.client?.event || session.replay || index == null) return;
  const marker = String(index);
  eventChain = eventChain.then(() => session.client.event(marker)).catch(() => {});
}

async function playEvents(events, token = roundToken) {
  let feature = false;
  let cappedShown = false;
  celebratedRank = 0;
  popupPending = 0;
  const gate = createBonusGate();
  for (let step = 0; step < events.length; step += 1) {
    if (token !== roundToken) return feature;
    const event = events[step];
    const decision = gate.see(event);
    if (decision === "blocked") continue;
    if (decision === "hold") {
      feature = true;
      lastFeature = true;
      autoLeft = 0;
      renderMeters();
      await presentBonusGate(event);
      if (token !== roundToken) return feature;
      gate.start();
      noteEvent(event.index ?? step);
      continue;
    }
    switch (event.type) {
      case "reveal":
      case "tumbleBoard": {
        const columns = decodeBoard(event.board);
        const bells = columns.flat().filter((cell) => cell.name === "M").length;
        const hold = shouldAnticipate(columns, event.anticipation) || bells >= 2;
        if (event.type === "tumbleBoard" && reelsEl.querySelector(".win") && !slam && !reduce) {
          reelsEl.querySelectorAll(".win").forEach((node) => node.classList.add("vanish"));
          await wait(turbo ? 70 : 180);
        }
        clearWins();
        const slowed = slowReels(columns);
        if (hold && !slam && !reduce) {
          stage.classList.add("anticipate");
          mood("anticipate");
          audio.riser?.();
          await wait(turbo ? 160 : 720);
        }
        paintGrid(event.board, event.type === "tumbleBoard" || slowed.length > 0);
        slowed.forEach((reel) => columns[reel].forEach((_, row) => cellEl(reel, row)?.classList.add("reel-slow")));
        const scatters = [];
        columns.forEach((column, reel) => column.forEach((cell, row) => {
          if (cell.name === "S") scatters.push(cellEl(reel, row));
        }));
        scatters.forEach((node) => node?.classList.add("scatter"));
        if (scatters.length) audio.bell?.();
        if (event.type === "tumbleBoard") {
          audio.tumble();
          puff("smoke", (fx.clientWidth || 400) * 0.55, (fx.clientHeight || 400) * 0.62, 10);
        } else audio.land();
        if (hold) {
          mood("anticipate");
          columns.forEach((column, reel) => {
            const flagged = event.anticipation?.[reel] || column.some((cell) => cell.name === "S");
            if (flagged) column.forEach((_, row) => cellEl(reel, row)?.classList.add("hot"));
          });
        }
        await wait(event.type === "tumbleBoard" ? (turbo ? 140 : 380) : (turbo ? 90 : 220));
        reelsEl.querySelectorAll(".hot").forEach((node) => node.classList.remove("hot"));
        stage.classList.remove("anticipate");
        if (token === roundToken) reconcile(event.board);
        break;
      }
      case "winInfo": {
        highlight(event.wins);
        showEventChips(event);
        const hasWild = (event.wins || []).some((win) => (win.positions || []).some((pos) => cellEl(pos.reel, pos.row)?.dataset.sym === "W"));
        if (hasWild) {
          mood("celebrate");
          audio.wild();
        } else mood("celebrate");
        audio.coin();
        const first = event.wins?.[0]?.positions?.[0];
        if (first) {
          const node = cellEl(first.reel, first.row);
          const box = node?.getBoundingClientRect();
          const stageBox = stage.getBoundingClientRect();
          if (box) puff("spark", box.left - stageBox.left + box.width / 2, box.top - stageBox.top + box.height / 2, 8);
        }
        await wait(240);
        break;
      }
      case "collector": {
        showEventChips(event);
        audio.sack();
        const sack = cellEl(event.sack.reel, event.sack.row);
        sack?.classList.add("sack-shake");
        const ghosts = flyCopies((event.coins || []).map((coin) => cellEl(coin.reel, coin.row)), sack);
        if (sack) {
          const box = sack.getBoundingClientRect();
          const stageBox = stage.getBoundingClientRect();
          puff("coin", box.left - stageBox.left + box.width / 2, box.top - stageBox.top, 14);
        }
        await wait(460);
        ghosts.forEach((ghost) => ghost.remove());
        sack?.classList.remove("sack-shake");
        if (token === roundToken) reconcile();
        break;
      }
      case "goldenSet":
        audio.gold?.();
        for (const cell of event.cells || []) {
          const node = cellEl(cell.reel, cell.row);
          if (!node) continue;
          node.classList.remove("gold-1", "gold-2", "gold-3");
          const level = Math.min(3, cell.level);
          node.classList.add(`gold-${level}`);
          node.querySelector(".gold-overlay")?.remove();
          node.insertAdjacentHTML("beforeend", goldenMarkup(level));
        }
        break;
      case "multiplierLand":
        cellEl(event.reel, event.row)?.classList.add("bell-slam");
        stage.classList.add("shake");
        audio.bell();
        await wait(280);
        stage.classList.remove("shake");
        break;
      case "setWin":
        showEventChips(event);
        break;
      case "setTotalWin": {
        const shown = (event.amount / 100) * wagered;
        await countTo(shown);
        const tier = tierFromX(event.amount / 100);
        const tierName = tier ? (copy.strings[tier] || "") : "";
        setReadout(`${tierName ? `${tierName} · ` : ""}${money(shown)}`, Math.min(100, event.amount / 100));
        const badge = document.querySelector("#mult-badge");
        if (badge) badge.textContent = "";
        await celebrateIfHigher(tier, shown, feature);
        break;
      }
      case "multiplierApply": {
        const badge = document.querySelector("#mult-badge");
        if (badge && event.multiplier > 1) badge.textContent = `${event.multiplier}×`;
        ui.win.classList.add("win-burst");
        setTimeout(() => ui.win.classList.remove("win-burst"), 400);
        break;
      }
      case "bonusReveal": {
        mood("wink");
        setScene("super");
        const added = Number(event.added) || 2;
        const node = hudEl.querySelector("[data-fs-total]");
        const next = (node ? Number(node.textContent) : 0) + added;
        if (node) node.textContent = String(next);
        showRetriggerBanner(`${copy.strings.deeper} +${added}`, 1800);
        await wait(1800);
        break;
      }
      case "freeSpinTrigger":
        break;
      case "freeSpinRetrigger":
        showAddedTumbles(event.added, event.totalFs);
        await wait(1200);
        break;
      case "updateFreeSpin":
        bonusSpinCount += 1;
        hudEl.innerHTML = `<span class="fs-line">Tumble ${event.amount} of <b data-fs-total>${event.total}</b></span><span>${copy.strings.meter} ${event.meter}×</span>`;
        setReadout(`Tumble ${event.amount} of ${event.total} · ${event.meter}×`, Math.min(100, (Number(event.meter) || 1) * 20));
        break;
      case "freeSpinEnd": {
        const amount = displayWin(event.amount);
        const level = tierForEnd(roundWinX, event);
        await countTo(amount, level || "nice");
        if (!cappedShown) await celebrateIfHigher(level, amount, true);
        mood("toss");
        audio.collect?.();
        await waitCollect(amount);
        stage.classList.remove("feature");
        setScene("base");
        audio.setTheme("base");
        mood("idle");
        resetBoardFx();
        if (shownBoard) reconcile(boardWithoutGold(shownBoard));
        break;
      }
      case "wincap":
        await celebrateIfHigher("legendary", winShown, feature);
        cappedShown = true;
        break;
      case "finalWin": {
        const level = tierForEnd(roundWinX, event);
        const shown = displayWin(event.amount);
        await countTo(shown, level || "nice");
        await celebrateIfHigher(level, shown, feature);
        if (!feature) hudEl.replaceChildren();
        break;
      }
      default:
        console.warn("unhandled event", event.type);
    }
    noteEvent(event.index ?? step);
  }
  return feature;
}

let roundPayout = null;
let roundWinX = 0;
let roundOpen = false;
const closedRounds = new Set();

function showRetriggerBanner(text, ms = 1800) {
  const host = document.querySelector("#readout") || stage;
  host.querySelectorAll(".retrigger-banner").forEach((node) => node.remove());
  const badge = document.createElement("div");
  badge.className = "retrigger-banner";
  badge.textContent = text;
  host.appendChild(badge);
  audio.bell?.();
  window.setTimeout(() => {
    if (badge.isConnected) badge.remove();
  }, ms);
}

function bonusModeName(tier) {
  if (tier === "super") return "Super Heist";
  if (tier === "epic") return "Epic Heist";
  return "Heist";
}

function bonusIntroHtml(event) {
  const mode = bonusModeName(event?.bonusTier);
  const tumbles = Number(event?.totalFs) || 0;
  return `<div class="bonus-gate" data-bonus-gate>
    <p class="kicker">Bonus triggered</p>
    <h2>${mode}</h2>
    <p class="fs">${tumbles} free tumbles</p>
    <button class="text-btn" type="button" data-start-bonus>Start bonus</button>
  </div>`;
}

async function presentBonusGate(event) {
  stage.classList.add("feature");
  setScene(event.bonusTier === "normal" || event.bonusTier === "hidden" ? "vault" : "super");
  audio.setTheme("bonus");
  audio.feature();
  mood("hero");
  const scatters = reelsEl.querySelectorAll(".sym-S");
  scatters.forEach((node) => node.classList.add("go"));
  if (scatters.length >= 3) await wait(turbo ? 80 : 280);
  setReadout(`Bonus triggered · ${bonusModeName(event.bonusTier)} · ${event.totalFs} tumbles`, 100);
  veilEl.classList.remove("hidden");
  veilEl.innerHTML = bonusIntroHtml(event);
  await new Promise((resolve) => {
    veilEl.querySelector("[data-start-bonus]")?.addEventListener("click", () => {
      veilEl.classList.add("hidden");
      veilEl.innerHTML = "";
      resolve();
    });
  });
}

async function waitCollect(amount) {
  setReadout(`Collect ${money(amount)}`);
  const btn = document.createElement("button");
  btn.className = "text-btn collect-go";
  btn.type = "button";
  btn.textContent = copy.strings.collect;
  document.querySelector("#betbar")?.appendChild(btn);
  await new Promise((resolve) => btn.addEventListener("click", () => {
    btn.remove();
    resolve();
  }, { once: true }));
}

function showAddedTumbles(added, total) {
  if (!added) return;
  const node = hudEl.querySelector("[data-fs-total]");
  if (node && total) node.textContent = String(total);
  showRetriggerBanner(`+${added} tumbles`, 1400);
}

window.__leGoatyTest = {
  showRetrigger(text = "The vault goes deeper +2") {
    showRetriggerBanner(text, 1800);
  },
  showWin(level = "big") {
    const labels = { big: "Big win", mega: "Mega win", epic: "Epic win", legendary: "Max win" };
    void ceremony(level, { amount: 48, label: labels[level] || labels.big });
  },
  showHeistBig() {
    stage.classList.add("feature");
    setScene("vault");
    void ceremony("big", { amount: 18.1, label: "Big win", loot: true });
  },
  showChip() {
    floatChip({ hundredths: 120, mult: 8, kind: "cluster", size: 8, anchor: { reel: 2, row: 1 } });
  },
  spotlight() {
    const cells = [...document.querySelectorAll(".cell")];
    if (!cells[0] || !cells[1]) return;
    cells[0].className = "cell land";
    cells[0].innerHTML = symbolMarkup({ name: "W" });
    cells[1].className = "cell land";
    cells[1].innerHTML = symbolMarkup({ name: "S" });
    stage.classList.add("anticipate");
  },
  armAnticipate() {
    stage.classList.add("anticipate");
    document.querySelectorAll(".cell").forEach((cell, index) => {
      if (index < 2) cell.classList.add("scatter", "hot");
    });
  },
  armTumble() {
    document.querySelectorAll(".cell").forEach((cell, index) => {
      cell.classList.add(index % 2 ? "drop" : "land");
      cell.style.animationDelay = `${(index % 6) * 28}ms`;
    });
  },
  bonusSpins() { return bonusSpinCount; },
  runGateSample() {
    bonusSpinCount = 0;
    return playEvents([
      { type: "freeSpinTrigger", totalFs: 8, bonusTier: "super", index: 0 },
      { type: "updateFreeSpin", amount: 1, total: 8, meter: 1, index: 1 },
    ]);
  },
  showIntro() {
    veilEl.classList.remove("hidden");
    veilEl.innerHTML = bonusIntroHtml({ totalFs: 8, bonusTier: "super" });
  },
  clearFx() {
    veilGen += 1;
    stage.classList.remove("anticipate", "shake", "shake-hard", "big-win", "feature");
    setScene("base");
    winMeter()?.classList.remove("win-call");
    if (ui.winLabel) ui.winLabel.textContent = copy?.strings?.win || "Win";
    if (ui.win) ui.win.textContent = money(winShown || 0);
    setReadout(IDLE_TIPS[tipIndex] || IDLE_TIPS[0]);
    veilEl.classList.add("hidden");
    veilEl.innerHTML = "";
    document.querySelectorAll(".cell").forEach((cell) => cell.classList.remove("scatter", "hot", "drop", "land", "win", "vanish"));
  },
};

async function finishActiveRound(round) {
  if (session?.replay || !round || round.active !== true) {
    roundOpen = false;
    return;
  }
  const key = String(round.betID ?? "open");
  if (closedRounds.has(key)) {
    roundOpen = false;
    return;
  }
  closedRounds.add(key);
  try {
    const ended = await session.client.endRound();
    if (ended?.balance) setBalance(fromApi(ended.balance.amount));
    roundOpen = false;
  } catch (error) {
    if (roundClosed(error)) {
      roundOpen = false;
      if (session.client.balance) {
        const fresh = await session.client.balance().catch(() => null);
        if (fresh?.balance) setBalance(fromApi(fresh.balance.amount));
      }
    } else {
      closedRounds.delete(key);
    }
  }
}

function displayWin(eventAmount) {
  if (roundPayout != null) return roundPayout;
  return (eventAmount / 100) * wagered;
}

const OPENING_BOARD = [
  ["H1", "L2", "S", "L4", "C1"],
  ["L1", "H2", "L3", "M", "L2"],
  ["L3", "W", "H5", "L1", "L4"],
  ["H3", "L4", "L2", "K", "L1"],
  ["L2", "C3", "H4", "L3", "L1"],
  ["L4", "L1", "H1", "L2", "L3"],
].map((column) => column.map((name) => ({ name })));

function resetToBase() {
  stage.classList.remove("feature");
  setScene("base");
  audio.setTheme("base");
  mood("idle");
  hudEl.replaceChildren();
  resetBoardFx();
  if (shownBoard) reconcile(boardWithoutGold(shownBoard));
  ui.spin.classList.remove("stopping");
  ui.spin.blur();
}

function restoreRound(round) {
  if (!round) return;
  if (round.amount != null) selectServerAmount(round.amount);
  anteOn = String(round.mode || "").toLowerCase() === "ante";
}

function errorText(error) {
  return `${error?.message || ""} ${error?.payload?.message || ""} ${error?.payload?.error || ""}`.toLowerCase();
}

function hasActiveRound(error) {
  const text = errorText(error);
  return text.includes("active round") && !text.includes("does not");
}

function roundClosed(error) {
  const text = errorText(error);
  return text.includes("does not have active") || text.includes("no active round");
}

function closeSettings() {
  const panel = document.querySelector("#settings");
  panel.classList.add("hidden");
  panel.innerHTML = "";
}

function openModal(html) {
  closeSettings();
  ui.modal.classList.remove("hidden");
  ui.modal.innerHTML = html;
  ui.modal.querySelector("[data-cancel]")?.addEventListener("click", closeModal);
}

function closeModal() {
  ui.modal.classList.add("hidden");
  ui.modal.innerHTML = "";
}

function pendingEvents(round) {
  const events = round.state || [];
  if (round.event == null || round.event === "") return { skipped: [], rest: events };
  const marker = Number(round.event);
  if (!Number.isFinite(marker)) return { skipped: [], rest: events };
  const next = events.findIndex((event) => Number(event.index) > marker);
  const start = next === -1 ? events.length : next;
  return { skipped: events.slice(0, start), rest: events.slice(start) };
}

async function settle(round, token = roundToken) {
  const base = fromApi(round.amount || toApi(betAmount()));
  if (base > 0) wagered = base;
  const pm = Number(round.payoutMultiplier);
  if (Number.isFinite(pm) && pm > 0) roundWinX = pm > 10000 ? pm / 100 : pm;
  else if (round.payout && round.amount) roundWinX = Number(round.payout) / Number(round.amount);
  else roundWinX = 0;
  roundPayout = round.payout != null ? fromApi(round.payout) : null;
  const { skipped, rest } = pendingEvents(round);
  const lastBoard = [...skipped].reverse().find((event) => event.board);
  if (lastBoard) paintGrid(lastBoard.board, false);
  winShown = 0;
  renderMeters();
  await playEvents(rest, token);
  await finishActiveRound(round);
  if (token === roundToken) resetToBase();
  renderMeters();
}

async function finishRoundPace() {
  const minimum = Number(session?.jurisdiction?.minimumRoundDuration) || 0;
  const left = minimum - (performance.now() - roundStarted);
  if (left > 60) await wait(left);
}

async function doSpin(nextMode) {
  if (locked || roundOpen) return;
  if (spinning) {
    if (!session?.jurisdiction?.disabledSlamstop) slam = true;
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
  const token = ++roundToken;
  spinning = true;
  roundOpen = true;
  slam = false;
  const last = document.querySelector("#last-win");
  if (last && winShown > 0) last.textContent = money(winShown);
  winShown = 0;
  resetBoardFx();
  renderMeters();
  roundStarted = performance.now();
  audio.unlock();
  audio.spin?.();
  lastFeature = false;
  wagered = betAmount();
  sessionLoss += stake;
  net -= stake;
  const amount = apiAmount();
  let played = null;
  try {
    const force = session.mock ? forceId : null;
    forceId = null;
    const data = await session.client.play({ amount, mode: nextMode, currency, force });
    played = data.round;
    setBalance(fromApi(data.balance.amount));
    renderMeters();
    await settle(data.round, token);
    net += winShown;
  } catch (error) {
    if (hasActiveRound(error)) {
      try {
        const auth = await session.client.authenticate();
        if (auth?.round?.active) {
          if (auth.balance) setBalance(fromApi(auth.balance.amount));
          restoreRound(auth.round);
          await settle(auth.round, token);
          spinning = false;
          renderMeters();
          return;
        }
      } catch { /* fall through to the connection message */ }
    }
    spinning = false;
    roundOpen = false;
    resetBoardFx();
    if (shownBoard) reconcile(boardWithoutGold(shownBoard));
    renderMeters();
    autoLeft = 0;
    net += stake;
    const code = String(error.code || error.message || "").toUpperCase();
    const note = code.includes("ERR_IPB") ? copy.strings.insufficient
      : code.includes("ERR_GLE") ? copy.strings.limit
      : code.includes("ERR_VAL") ? copy.strings.invalid
      : code.includes("ERR_ACT") ? copy.strings.busy
      : code.includes("ERR_GEN") ? copy.strings.generic
      : "";
    if (note) {
      openModal(`<div class="sheet"><p>${note}</p><button class="text-btn" type="button" data-cancel>${copy.strings.close}</button></div>`);
    } else showError(copy.strings.connectFail);
    return;
  }
  await finishRoundPace();
  if (played) rememberRound(nextMode, stake, winShown, played.state);
  spinning = false;
  mood("idle");
  renderMeters();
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
  document.querySelector("#loading")?.remove();
  document.body.classList.add("blocked");
  ui.error.classList.remove("hidden");
  ui.error.innerHTML = `<div class="sheet error-card" role="alertdialog" aria-labelledby="error-title">
    <img class="book-banner" alt="" src="${MANIFEST.ui.heading}" />
    <h1 id="error-title">${copy.strings.connectTitle}</h1>
    <p>${message}</p>
    <div class="error-actions">
      <button class="text-btn" type="button" data-retry>${copy.strings.retry}</button>
      <button class="text-btn" type="button" data-dismiss>${copy.strings.close}</button>
    </div>
  </div>`;
  ui.error.querySelector("[data-retry]")?.addEventListener("click", () => location.reload());
  ui.error.querySelector("[data-dismiss]")?.addEventListener("click", () => ui.error.classList.add("hidden"));
}

const MODE_LABEL = { base: "Base", ante: "Ante", bonus: "Heist", super: "Super Heist", epic: "Epic Heist" };

function heistHtml() {
  const base = betAmount();
  const betMicros = toApi(base);
  const card = (mode, title, blurb) => {
    const cost = modeCost(mode);
    const micros = buyMicros(betMicros, cost);
    const price = money(fromApi(micros));
    const short = balance + 1e-8 < fromApi(micros);
    return `<button class="buy-card" type="button" data-mode="${mode}" data-price="${price}" ${short ? "disabled" : ""}>
      <img alt="" src="${MANIFEST.ui.cards[mode]}" />
      <b class="tier">${title}</b>
      <b class="price">${price}</b>
      <i class="mult">${cost}×</i>
      <span>${blurb}</span>
      ${short ? `<em class="why">${copy.strings.insufficient}</em>` : ""}
    </button>`;
  };
  return `<div class="sheet book" data-buy-root>
    <div class="plaque"><img class="book-banner" alt="" src="${MANIFEST.ui.heading}" /><span class="plaque-title">${copy.strings.featureTitle}</span></div>
    <p class="bet-note">${copy.strings.bet} ${money(base)}</p>
    <div class="book-body"><div class="cards buy-grid">
    ${card("bonus", "Heist", "8 tumbles. About 8 in 100 go deeper.")}
    ${card("super", "Super Heist", "8 tumbles. Golden cells stay.")}
    ${card("epic", "Epic Heist", "10 tumbles. Golden cells already lit.")}
    </div></div>
    <button class="text-btn book-close" type="button" data-cancel>${copy.strings.cancel}</button>
  </div>`;
}

function confirmBuyHtml(mode, title) {
  const micros = buyMicros(toApi(betAmount()), modeCost(mode));
  const price = money(fromApi(micros));
  return `<div class="sheet" data-confirm>
    <h2>${title}</h2>
    <p class="price">${price}</p>
    <p class="mult">${modeCost(mode)}× ${copy.strings.bet} ${money(betAmount())}</p>
    <button class="text-btn" type="button" data-go-mode="${mode}">${copy.strings.confirm}</button>
    <button class="text-btn" type="button" data-back-buy>${copy.strings.cancel}</button>
  </div>`;
}

function bindBuy() {
  ui.modal.querySelectorAll("[data-mode]").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.disabled) return;
      const mode = button.dataset.mode;
      const title = button.querySelector(".tier")?.textContent || mode;
      openModal(confirmBuyHtml(mode, title));
      ui.modal.querySelector("[data-go-mode]")?.addEventListener("click", () => {
        audio.confirm?.();
        closeModal();
        doSpin(mode);
      });
      ui.modal.querySelector("[data-back-buy]")?.addEventListener("click", () => {
        openModal(heistHtml());
        bindBuy();
      });
    });
  });
}

function openBetSheet() {
  const base = betAmount();
  const ante = fromApi(buyMicros(toApi(base), modeCost("ante")));
  const rows = (session?.betLevels || []).map((level, index) =>
    `<button class="text-btn ${index === betIndex ? "on" : ""}" type="button" data-bet="${index}">${money(level)}</button>`).join("");
  openModal(`<div class="sheet">
    <h2>${copy.strings.bet}</h2>
    <p class="ante-line">${money(base)} → ${money(ante)}</p>
    <div class="bet-ladder">${rows}</div>
    <button class="text-btn" type="button" data-cancel>${copy.strings.close}</button>
  </div>`);
  ui.modal.querySelectorAll("[data-bet]").forEach((button) => {
    button.addEventListener("click", () => {
      betIndex = Number(button.dataset.bet);
      betOverride = null;
      closeModal();
      renderMeters();
    });
  });
}

function infoHtml() {
  const s = copy.strings;
  const stakeNow = betAmount() || 1;
  const betMicros = toApi(stakeNow);
  const payCell = (hundredths) => {
    const amount = money(fromApi(stakeMicros(hundredths, betMicros)));
    return `<span class="pay-fig"><i>${(hundredths / 100).toLocaleString("en-US", { maximumFractionDigits: 2 })}×</i><b>${amount}</b></span>`;
  };
  const glyph = (id) => `<i class="glyph pay" style="background-position:${glyphStyle(id)}"></i>`;
  const pay = Object.entries(MATH.paytable).map(([id, pays]) => `<article class="pay-card">${glyph(id)}<b>${copy.symbols[id].name}</b><div class="pay-figs">${Object.entries(pays).map(([count, hundredths]) => `<div><small>${count}+</small>${payCell(hundredths)}</div>`).join("")}</div></article>`).join("");
  const scatter = `<article class="pay-card">${glyph("S")}<b>${copy.symbols.S.name}</b><p>Three or more open a heist.</p><div class="pay-figs">${Object.entries(MATH.scatterPay).map(([count, hundredths]) => `<div><small>${count}</small>${payCell(hundredths)}</div>`).join("")}</div></article>`;
  const wild = `<article class="pay-card">${glyph("W")}<b>${copy.symbols.W.name}</b><p>Joins any cluster except clovers, coins, bells and the sack. No cluster win of its own.</p></article>`;
  const feature = (id, title, text) => `<article class="feature-card">${glyph(id)}<div><b>${title}</b><p>${text}</p></div></article>`;
  const heist = (mode, title, text) => {
    const cost = MATH.modes[mode].cost;
    const price = money(fromApi(buyMicros(toApi(stakeNow), cost)));
    return `<article class="feature-card"><img alt="" src="${MANIFEST.ui.cards[mode]}" /><div><b>${title}</b><p>${price} · ${cost}×. ${text}</p></div></article>`;
  };
  const disclaimer = s.disclaimer.split(/(?<=\.)\s+/).map((line) => `<p class="disclaimer">${line}</p>`).join("");
  return `<div class="sheet book">
    <div class="plaque"><img class="book-banner" alt="" src="${MANIFEST.ui.heading}" /><span class="plaque-title">${s.gameName}</span></div>
    <div class="tabs">
      <button type="button" data-tab="pay" class="on">${s.tabPay}</button>
      <button type="button" data-tab="features">${s.tabFeatures}</button>
      <button type="button" data-tab="heists">${s.tabHeists}</button>
      <button type="button" data-tab="modes">${s.tabModes}</button>
      <button type="button" data-tab="rules">${s.tabRules}</button>
    </div>
    <div class="book-body">
    <section data-page="pay"><h3>${s.tabPay}</h3><div class="pay-grid">${wild}${scatter}${pay}</div></section>
    <section class="hidden" data-page="features"><h3>${s.tabFeatures}</h3>
      ${feature("W", copy.symbols.W.name, "Joins any cluster except clovers, coins, bells and the sack.")}
      ${feature("C3", "Coins", "Bronze, silver and gold show a value.")}
      ${feature("K", copy.symbols.K.name, "Gathers every coin on the grid.")}
      ${feature("M", copy.symbols.M.name, "Multiplies that tumble, up to 15× with golden glow.")}
      ${feature("H1", "Golden cells", "Winning cells glow. Super Heist and Epic Heist keep them.")}
    </section>
    <section class="hidden" data-page="heists"><h3>${s.tabHeists}</h3>
      ${heist("bonus", "Heist", "Starts with 8 tumbles. About 8 in 100 add 2 more and keep golden cells.")}
      ${heist("super", "Super Heist", "8 free tumbles. Golden cells stay.")}
      ${heist("epic", "Epic Heist", "10 free tumbles, golden cells already lit.")}
    </section>
    <section class="hidden" data-page="modes"><h3>${s.tabModes}</h3>${copy.rules.filter((line) => line.includes("RTP") || line.includes("Maximum") || line.startsWith("Base ") || line.startsWith("Ante ") || line.startsWith("Heist ") || line.startsWith("Super") || line.startsWith("Epic")).map((line) => `<p>${line}</p>`).join("")}</section>
    <section class="hidden" data-page="rules">
      <h3>Return</h3>
      <p><b>${rtpSummary()}</b></p>
      <p><b>Maximum win ${MATH.maxWinX}× in every mode.</b></p>
      <h3>Engine disclaimer</h3>
      ${disclaimer}
      ${copy.rules.filter((line) => !line.includes("RTP") && !line.startsWith("Maximum win")).map((line) => `<p>${line}</p>`).join("")}
      <h3>Controls</h3>
      ${copy.strings.uiGuide.map((line) => `<p>${line}</p>`).join("")}
    </section>
    </div>
    <button class="text-btn book-close" type="button" data-cancel>${s.close}</button>
  </div>`;
}

function bind() {
  document.querySelector("#app")?.addEventListener("click", (event) => {
    if (event.target.closest("button")) audio.click?.();
  });
  const startSound = () => {
    document.querySelector("#sound-start")?.remove();
    const AC = window.AudioContext || window.webkitAudioContext;
    try {
      if (AC) {
        if (!window.__leGoatyAudio) window.__leGoatyAudio = new AC();
        if (window.__leGoatyAudio.state !== "running") void window.__leGoatyAudio.resume();
      }
    } catch { /* autoplay policies vary inside an iframe */ }
    if (explicitMute) return;
    soundOn = true;
    audio.setMuted(false);
    audio.unlock();
    ui.sound?.setAttribute("aria-pressed", "true");
  };
  document.querySelector("#sound-start")?.addEventListener("click", (event) => {
    event.stopPropagation();
    startSound();
  });
  window.addEventListener("pointerdown", startSound, { once: true });
  ui.spin.addEventListener("click", () => doSpin(anteOn ? "ante" : "base"));
  stage.addEventListener("pointerdown", (event) => {
    if (!spinning || session?.jurisdiction?.disabledSlamstop) return;
    if (event.target.closest("button, a, input, .veil")) return;
    slam = true;
  });
  const shiftBet = (step) => {
    const next = betIndex + step;
    if (next < 0 || next >= (session.betLevels || []).length) return;
    betIndex = next;
    betOverride = null;
    bumpBet();
    renderMeters();
    if (ui.modal.querySelector("[data-buy-root]")) {
      openModal(heistHtml());
      bindBuy();
    }
  };
  ui.dec.addEventListener("click", () => shiftBet(-1));
  ui.inc.addEventListener("click", () => shiftBet(1));
  ui.bet?.closest(".meter")?.addEventListener("click", () => openBetSheet());
  ui.turbo.addEventListener("click", () => {
    turbo = !turbo;
    try { localStorage.setItem(TURBO_KEY, turbo ? "1" : "0"); } catch { /* storage can be blocked */ }
    renderMeters();
  });
  ui.info.addEventListener("click", () => {
    audio.click?.();
    openModal(infoHtml());
    ui.modal.querySelectorAll("[data-tab]").forEach((button) => {
      button.addEventListener("click", () => {
        ui.modal.querySelectorAll("[data-tab]").forEach((tab) => tab.classList.toggle("on", tab === button));
        ui.modal.querySelectorAll("[data-page]").forEach((page) => page.classList.toggle("hidden", page.dataset.page !== button.dataset.tab));
      });
    });
  });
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
      <p><label><input id="stop-feature" type="checkbox" checked /> Stop on feature</label></p>
      <p><label>${copy.strings.lossLabel} <input id="loss-limit" type="number" min="0" value="0" /></label>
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
    bindBuy();
  });
  ui.history.addEventListener("click", () => {
    const list = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    const rows = list.length
      ? list.map((item, index) => `<button class="text-btn" type="button" data-hist="${index}">${new Date(item.t).toLocaleTimeString()} ${MODE_LABEL[item.mode] || item.mode} ${money(item.bet)} → ${money(item.win)}</button>`).join("")
      : "<p>No rounds yet.</p>";
    openModal(`<div class="sheet"><h2>History</h2><div class="gridbets">${rows}</div><button class="text-btn" type="button" data-cancel>${copy.strings.close}</button></div>`);
    ui.modal.querySelectorAll("[data-hist]").forEach((button) => {
      button.addEventListener("click", async () => {
        const item = list[Number(button.dataset.hist)];
        closeModal();
        if (item?.events) {
          const token = ++roundToken;
          spinning = true;
          wagered = item.bet || betAmount();
          await playEvents(item.events, token);
          spinning = false;
          resetToBase();
          renderMeters();
        }
      });
    });
  });
  ui.bet.addEventListener("click", () => {
    const buttons = (session.betLevels || []).map((level, index) => `<button class="text-btn" type="button" data-bet="${index}">${money(level)}</button>`).join("");
    openModal(`<div class="sheet"><h2>${copy.strings.bet}</h2><div class="gridbets">${buttons}</div><button class="text-btn" type="button" data-cancel>${copy.strings.close}</button></div>`);
    ui.modal.querySelectorAll("[data-bet]").forEach((button) => {
      button.addEventListener("click", () => {
        betIndex = Number(button.dataset.bet);
        renderMeters();
        closeModal();
      });
    });
  });
  ui.sound.addEventListener("click", () => {
    const panel = document.querySelector("#settings");
    if (!panel.classList.contains("hidden")) {
      closeSettings();
      return;
    }
    closeModal();
    panel.classList.remove("hidden");
    panel.innerHTML = `<h2 id="sound-heading">${soundOn ? copy.strings.soundOn : copy.strings.soundOff}</h2>
      <p><button class="text-btn" type="button" id="tog-sound">${soundOn ? copy.strings.soundOn : copy.strings.soundOff}</button></p>
      <p><label><img alt="" src="assets/ui-premium/sound_on_idle.webp" /> SFX <input id="sfx-vol" type="range" min="0" max="100" value="${Math.round(80)}" /></label></p>
      <p><label><img alt="" src="assets/ui-premium/sound_off_idle.webp" /> Music <input id="music-vol" type="range" min="0" max="100" value="55" /></label></p>
      <button class="text-btn close-row" type="button" data-close aria-label="${copy.strings.close}"><img alt="" src="${MANIFEST.ui.close.idle}" /><span>${copy.strings.close}</span></button>`;
    const save = () => audio.setLevels({
      sfx: Number(panel.querySelector("#sfx-vol").value) / 100,
      musicLevel: Number(panel.querySelector("#music-vol").value) / 100,
    });
    panel.querySelector("#sfx-vol")?.addEventListener("input", save);
    panel.querySelector("#music-vol")?.addEventListener("input", save);
    panel.querySelector("#tog-sound")?.addEventListener("click", () => {
      soundOn = !soundOn;
      explicitMute = !soundOn;
      audio.setLevels({ sound: soundOn, explicitMute });
      renderMeters();
      const label = soundOn ? copy.strings.soundOn : copy.strings.soundOff;
      panel.querySelector("#tog-sound").textContent = label;
      panel.querySelector("#sound-heading").textContent = label;
    });
    panel.querySelector("[data-close]")?.addEventListener("click", closeSettings);
  });
  ui.replayPlay.addEventListener("click", async () => {
    if (spinning) return;
    spinning = true;
    ui.replayControls.classList.add("playing");
    const data = session.replayData;
    const amount = Number(params.get("amount") || 0);
    await settle({
      amount,
      payout: Math.round(amount * (data.payoutMultiplier || 0)),
      payoutMultiplier: data.payoutMultiplier,
      active: false,
      state: data.state || [],
    });
    spinning = false;
    reconcile();
    renderMeters();
    ui.replayControls.classList.remove("playing");
    ui.replayPlay.textContent = copy.strings.playAgain;
  });
  window.addEventListener("keydown", (event) => {
    if (event.code !== "Space") return;
    if (session?.jurisdiction?.disabledSpacebar) return;
    if (!ui.modal.classList.contains("hidden") || session?.replay) return;
    event.preventDefault();
    doSpin(anteOn ? "ante" : "base");
  });
}

function showReplayCost() {
  const data = session.replayData || {};
  const amount = Number(params.get("amount"));
  const cost = Number(data.costMultiplier);
  const hasAmount = Number.isFinite(amount) && amount > 0;
  const hasCost = Number.isFinite(cost) && cost > 0;
  document.querySelector("#replay-base-label").textContent = copy.strings.basePlay;
  document.querySelector("#replay-mode-label").textContent = copy.strings.modeCost;
  document.querySelector("#replay-total-label").textContent = copy.strings.totalPlay;
  ui.replayBase.textContent = hasAmount ? money(fromApi(amount)) : "—";
  ui.replayMode.textContent = hasCost ? `${cost}×` : "—";
  ui.replayTotal.textContent = hasAmount && hasCost ? money(fromApi(amount) * cost) : "—";
  ui.replayMeta.classList.remove("hidden");
}

function applyJurisdiction() {
  const rules = session.jurisdiction || {};
  social = social || rules.socialCasino;
  document.body.classList.toggle("social", social);
  copy = createCopy(social);
  if (rules.displayRTP === false) {
    copy.rules = copy.rules.map((line) => line.replace(/ Return [\d.]+%\./, ""));
  }
  if (rules.disabledTurbo) ui.turbo.classList.add("hidden");
  if (rules.disabledAutoplay) ui.auto.classList.add("hidden");
  if (rules.disabledBuyFeature) ui.heist.classList.add("hidden");
  if (rules.displayNetPosition) ui.netMeter.classList.remove("hidden");
  if (rules.displaySessionTimer) ui.timerMeter.classList.remove("hidden");
  document.querySelector("#net-label").textContent = copy.strings.net;
  document.querySelector("#timer-label").textContent = copy.strings.time;
  ui.heist?.setAttribute("aria-label", copy.strings.buyHeist);
  const heistLabel = document.querySelector("#heist .heist-label");
  if (heistLabel) heistLabel.textContent = copy.strings.buyHeist;
  if (session.replay) {
    document.querySelector("#stepper").classList.add("hidden");
    document.querySelector("#mode-actions").classList.add("hidden");
    ui.spin.classList.add("hidden");
    ui.replayControls.classList.remove("hidden");
    ui.replayPlay.textContent = copy.strings.play;
    showReplayCost();
  }
  const liveHost = /(^|\.)live\.engine\.io$/i.test(location.hostname);
  const demo = params.get("demo") === "true" || params.get("demo") === "1";
  const showPreview = (session.mock && !session.replay && !liveHost) || demo;
  if (showPreview && !document.querySelector("#preview-note")) {
    const note = document.createElement("p");
    note.id = "preview-note";
    note.className = "preview-note";
    note.textContent = demo && !session.mock ? "Demo" : copy.strings.preview;
    stage.appendChild(note);
  }
}

function hideBrokenArt() {
  document.querySelectorAll("img").forEach((img) => {
    img.addEventListener("error", () => img.classList.add("hidden"));
  });
}

function loadSprites() {
  const add = (key, src) => {
    const img = new Image();
    img.src = src;
    sprites[key] = img;
  };
  add("coin", MANIFEST.particles.coin);
  add("spark", MANIFEST.particles.spark);
  add("smoke", MANIFEST.particles.smoke);
  add("clover", MANIFEST.particles.clover);
  sprites.confetti = MANIFEST.particles.confetti.slice(0, 2).map((src) => {
    const img = new Image();
    img.src = src;
    return img;
  });
}

function decodeImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    const done = () => resolve();
    img.onload = () => {
      const ready = img.decode ? img.decode().catch(() => {}) : Promise.resolve();
      ready.then(done);
    };
    img.onerror = done;
    img.src = src;
  });
}

async function preloadPanels() {
  const later = [
    ...Object.values(MANIFEST.ui.cards || {}),
    MANIFEST.ui.panels?.intro,
    MANIFEST.ui.panels?.collect,
    MANIFEST.ui.panels?.pause,
    "assets/ui-premium/medallion.webp",
  ].filter(Boolean);
  const fill = document.querySelector("#load-fill");
  const painted = document.querySelector(".painted");
  if (fill) fill.style.width = "35%";
  if (painted?.decode) {
    await Promise.race([
      painted.decode().catch(() => {}),
      new Promise((resolve) => setTimeout(resolve, 900)),
    ]);
  }
  if (fill) fill.style.width = "100%";
  Promise.all(later.map(decodeImage));
}

async function boot() {
  const bootAt = performance.now();
  document.documentElement.lang = resolveLang(params.get("lang"));
  document.documentElement.dataset.lang = String(params.get("lang") || "en").slice(0, 5);
  loadSprites();
  hideBrokenArt();
  const warming = preloadPanels();
  await detectArt();
  try {
    const saved = JSON.parse(localStorage.getItem(AUDIO_KEY) || "null");
    explicitMute = Boolean(saved && saved.explicitMute === true);
    soundOn = !explicitMute;
    audio.setMuted(!soundOn);
    if (explicitMute) document.querySelector("#sound-start")?.remove();
    if (saved && typeof saved.sfx === "number") audio.setLevels({ sfx: saved.sfx, musicLevel: saved.music });
  } catch {
    explicitMute = false;
    soundOn = true;
    audio.setMuted(false);
  }
  requestAnimationFrame(frame);
  const applyOrient = () => {
    const box = document.documentElement.getBoundingClientRect();
    document.documentElement.dataset.orient = box.height > box.width * 1.05 ? "portrait" : "landscape";
    mountSky();
    reconcile();
  };
  applyOrient();
  if (typeof ResizeObserver === "function") new ResizeObserver(applyOrient).observe(document.documentElement);
  window.addEventListener("resize", applyOrient);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) reconcile();
  });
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
  setBalance(session.balance || 0, false);
  mountSky();
  const levels = session.betLevels || [];
  if (!session.replay && !levels.length) {
    showError(copy.strings.connectFail);
    return;
  }
  const target = session.defaultBet ?? levels[0];
  betIndex = Math.max(0, levels.findIndex((level) => Math.abs(level - target) < 1e-8));
  if (session.resume) restoreRound(session.resume);
  applyJurisdiction();
  sessionStarted = performance.now();
  if (session.jurisdiction?.displaySessionTimer) {
    setInterval(() => {
      const elapsed = Math.floor((performance.now() - sessionStarted) / 1000);
      const minutes = Math.floor(elapsed / 60);
      ui.timer.textContent = `${minutes}:${String(elapsed % 60).padStart(2, "0")}`;
    }, 1000);
  }
  renderMeters();
  bind();
  paintGrid(OPENING_BOARD);
  startIdleTips();
  await warming;
  const hold = 700 - (performance.now() - bootAt);
  if (hold > 0) await new Promise((resolve) => setTimeout(resolve, hold));
  document.querySelector("#loading")?.remove();
  mountSky();
  if (session.resume) {
    locked = true;
    try {
      await settle(session.resume);
    } finally {
      locked = false;
      renderMeters();
    }
  }
}

boot();
