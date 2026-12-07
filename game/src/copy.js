import { MATH } from "./math-config.js";
import { SYMBOL_META } from "../shared/engine.js";
import { formatCost } from "./format.js";

const DISCLAIMER =
  "Malfunction voids all wins and plays. A consistent internet connection is required. In the event of a disconnection, reload the game to finish any uncompleted rounds. The expected return is calculated over many plays. The game display is not representative of any physical device and is for illustrative purposes only. Winnings are settled according to the amount received from the Remote Game Server and not from events within the web browser. TM and © 2026 Engine.";

const MODE_LABELS = {
  base: "Base",
  ante: "Ante",
  bonus: "Heist",
  super: "Super",
  epic: "Epic",
  hidden: "Heist",
};

export function modeLabel(mode) {
  return MODE_LABELS[mode] || "Base";
}

function pct(rtp) {
  return `${(rtp * 100).toFixed(2)}%`;
}

function modeLine(social, detail, mode) {
  const info = MATH.modes[mode];
  const played = social ? "played for" : "costs";
  const max = MATH.maxWinX.toLocaleString("en-US");
  return `${detail} It is ${played} ${info.cost}×. RTP ${pct(info.rtp)}. Maximum win ${max}×.`;
}

export function replayLine({ social, mode, cost, baseText, realText }) {
  const stake = social ? "Play" : "Bet";
  if (Number(cost) > 1) {
    return `${modeLabel(mode)} ${formatCost(cost)} · ${stake} ${baseText} · Real cost ${realText}`;
  }
  return `${stake} ${baseText}`;
}

export function createCopy(social) {
  const spin = social ? "Play" : "Spin";
  const bet = social ? "Play" : "Bet";
  const auto = "Auto";
  const table = social ? "Wins" : "Paytable";
  const feature = social ? "Get Heist" : "Heist";
  const strings = {
    gameName: MATH.gameName,
    tagline: "A gentleman goat, a village vault, and tumbles that pile the loot.",
    spin,
    bet,
    auto,
    table,
    feature,
    balance: "Balance",
    win: "Win",
    sound: "Sound",
    soundOn: "Sound on",
    soundOff: "Sound off",
    info: "Game info",
    turbo: "Fast play",
    fast: "Fast",
    fastOn: "Fast on",
    stop: "Stop",
    confirm: "Confirm",
    cancel: "Cancel",
    play: "Play",
    playAgain: "Play again",
    replay: "Replay",
    close: "Close",
    rules: "Rules",
    start: "Start",
    collect: "Collect",
    realCost: "Real cost",
    ante: "Ante",
    history: "History",
    symbol: "Symbol",
    sfx: "Effects",
    music: "Music",
    noRounds: "No rounds yet.",
    stopFeature: "Stop when a heist opens",
    lossLimit: "Loss limit",
    winLimit: "Win limit",
    decrease: "Decrease",
    increase: "Increase",
    insufficient: social ? "Not enough coins for that play." : "Not enough balance for that bet.",
    connectFail: "The game server could not be reached. Check the session link and try again.",
    replayFail: "This replay could not be loaded.",
    autoTitle: social ? "Start automatic play?" : "Start autoplay?",
    autoBody: (count) =>
      social
        ? `This will place ${count} plays, one after another. You can stop at any time.`
        : `This will place ${count} bets, one after another. You can stop at any time.`,
    featureTitle: social ? "Get a heist?" : "Open a heist?",
    featureIntro: (tier, spins) => `${tier}\n${spins} free tumbles`,
    featureOutro: "The sack is full",
    heistCards: [
      { mode: "bonus", title: "Normal", blurb: "Eight free tumbles." },
      { mode: "super", title: "Super", blurb: "Golden cells stay for the whole heist." },
      { mode: "epic", title: "Epic", blurb: "Ten free tumbles. Golden cells start lit." },
    ],
    freespins: "Free tumbles",
    meter: "Heist meter",
    nice: "Nice",
    big: "Big win",
    mega: "Mega win",
    epic: "Epic win",
    legendary: "Legendary",
    max: "Max win",
    preview: "Local preview",
    deeper: "The vault goes deeper",
    disclaimer: DISCLAIMER,
    uiGuide: [
      `${spin} starts one round. Press it again during a round to stop early.`,
      social
        ? "Decrease and increase step through every play amount for this session."
        : "Decrease and increase step through every bet for this session.",
      `${bet} opens the full list of amounts.`,
      "Ante switches the next round to Ante at 1.25×. The amount on the button is the base amount.",
      `${feature} opens a heist menu. Confirm shows the full amount before the round starts.`,
      `${auto} asks for a count before automatic play starts. Stop ends it.`,
      "Fast shortens the tumbles.",
      "Sound opens effects and music. Sound off silences effects, music, and heist audio.",
      "Info opens these rules.",
      "History replays a round already finished on this device.",
      "The space bar starts a round when no panel is open.",
    ],
  };

  const rules = [
    "LE GOATY is a 6-reel, 5-row cluster game. Five or more matching symbols touching by a side tumble away, and new symbols fall in. A cluster of 5 to 7 uses the 5+ win, 8 to 11 uses the 8+ win, and 12 or more uses the 12+ win.",
    "The Goat is wild and joins any cluster except clovers, coins, bells and the loot sack. The Goat has no win of its own.",
    "Copper coins show 0.10×, 0.20× or 0.40×. Silver coins show 0.40×, 0.50× or 1.00×. Gold coins show 1.00× or 2.00×. The loot sack gathers every coin on the grid. A golden cell multiplies a gathered coin by 2, 3 or 5.",
    "A heist bell multiplies that tumble. Bells show 2×, 3× or 5× on Base and Ante, and can also show 10× in a heist. In a heist the meter starts at 1× and rises by 1 when a bell lands on a winning tumble, up to 3× in Normal, 4× in Super and the deeper vault, and 5× in Epic. The tumble uses the higher of the bell and the meter. A golden cell multiplies that further, up to 15×.",
    "Winning cells turn golden and can rise through three levels: 2×, then 3×, then 5×. In Super and Epic they stay for the whole heist.",
    "Three Alpine Clovers open a Normal heist of eight free tumbles, four open Super, and five open Epic. Three clovers return 0.50×, four return 2.00×, and five return 5.00×, and that return is added when the clovers land.",
    "During a heist, three or more Alpine Clovers add two free tumbles. A heist stops at fourteen free tumbles.",
    "Some Normal heists open a deeper vault on the third tumble. Golden cells then stay, and two free tumbles are added.",
    "Epic begins with golden cells already on the grid. Every heist waits for Start and ends on Collect.",
    `The maximum win in every mode is ${MATH.maxWinX.toLocaleString("en-US")}× the base ${social ? "play amount" : "bet"}. Further wins in that round are not added.`,
    modeLine(social, "Base is the ordinary grid.", "base"),
    modeLine(social, "Ante puts more Alpine Clovers on the reels.", "ante"),
    modeLine(social, "Heist opens a Normal heist at once, with eight free tumbles.", "bonus"),
    modeLine(social, "Super opens a Super heist where golden cells stay.", "super"),
    modeLine(social, "Epic opens an Epic heist with ten free tumbles and golden cells already lit.", "epic"),
    "Nothing on the grid carries into the next round.",
    "Displayed wins follow the result sent by the server.",
  ];

  return { strings, rules, symbols: SYMBOL_META, math: MATH };
}

const BANNED = [
  "bet", "bets", "betting", "wager", "stake", "cash", "money", "buy", "bought", "pay", "paid", "pays",
  "payout", "payer", "deposit", "withdraw", "gamble", "credit", "purchase", "rebet", "currency", "fund",
];

function collectText(value, out) {
  if (typeof value === "string") out.push(value);
  else if (typeof value === "function") out.push(value("EPIC", 8));
  else if (Array.isArray(value)) value.forEach((item) => collectText(item, out));
  else if (value && typeof value === "object") Object.values(value).forEach((item) => collectText(item, out));
}

export function findRestricted(copy) {
  const texts = [];
  collectText(copy.strings, texts);
  collectText(copy.rules, texts);
  const blob = texts.join("\n");
  return BANNED.filter((word) => new RegExp(`\\b${word}\\b`, "i").test(blob));
}
