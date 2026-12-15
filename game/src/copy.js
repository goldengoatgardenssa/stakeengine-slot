import { MATH } from "./math-config.js";
import { rtpSummary } from "./payouts.js";
import { SYMBOL_META } from "../shared/engine.js";

const DISCLAIMER =
  "Malfunction voids all wins and plays. A consistent internet connection is required. In the event of a disconnection, reload the game to finish any uncompleted rounds. The expected return is calculated over many plays. The game display is not representative of any physical device and is for illustrative purposes only. Winnings are settled according to the amount received from the Remote Game Server and not from events within the web browser. TM and © 2026 Engine.";

function pct(rtp) {
  return `${(rtp * 100).toFixed(2)}%`;
}

function modeLine(social, mode, label) {
  const info = MATH.modes[mode];
  const played = social ? "played for" : "costs";
  return `${label} ${played} ${info.cost}×. Maximum win ${MATH.maxWinX}×. Return ${pct(info.rtp)}.`;
}

export function createCopy(social) {
  const spin = social ? "Play" : "Spin";
  const bet = social ? "Play" : "Bet";
  const auto = social ? "Automatic play" : "Autoplay";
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
    buyHeist: "Heist",
    startHeist: "Start heist",
    retry: "Retry",
    connectTitle: "Connection",
    tabPay: social ? "Wins" : "Paytable",
    tabFeatures: "Features",
    tabHeists: "Heists",
    tabModes: "Modes",
    tabRules: "Rules",
    lossLabel: social ? "Stop if balance falls" : "Loss limit",
    winLimit: social ? "Stop after a win" : "Win limit",
    soundTitle: "Sound",
    balance: "Balance",
    win: "Win",
    soundOn: "Sound on",
    soundOff: "Sound off",
    info: "Game info",
    turbo: "Fast play",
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
    insufficient: social ? "Not enough coins for that play." : "Not enough balance for that bet.",
    invalid: "That request was not accepted. Reload and try again.",
    busy: "The server is busy. Wait a moment and try again.",
    generic: "The round could not be finished. Reload the game.",
    connectFail: "The game server could not be reached. Check the session link and try again.",
    replayFail: "This replay could not be loaded.",
    limit: "The limit for this session has been reached.",
    basePlay: social ? "Play" : "Base",
    modeCost: "Mode",
    totalPlay: social ? "Total play" : "Total",
    net: "Net",
    time: "Time",
    autoTitle: social ? "Start automatic play?" : "Start autoplay?",
    autoBody: (count) =>
      social
        ? `This will place ${count} plays, one after another. You can stop at any time.`
        : `This will place ${count} bets, one after another. You can stop at any time.`,
    featureTitle: social ? "Get a heist?" : "Open a heist?",
    featureIntro: (tier, spins) => `${tier}\n${spins} free tumbles`,
    featureOutro: "The sack is full",
    freespins: "Free tumbles",
    meter: "Heist meter",
    nice: "Nice",
    big: "Big win",
    mega: "Mega win",
    epic: "Epic win",
    legendary: "Legendary",
    max: "Max win",
    vaultLoot: "Vault loot",
    preview: "Local preview",
    deeper: "The vault goes deeper",
    disclaimer: DISCLAIMER,
    uiGuide: [
      `${spin} starts one round. A second press stops the round early when that is allowed.`,
      `${bet} opens every amount offered for this session. Minus and plus move one step at a time.`,
      social
        ? `${auto} asks how many rounds to repeat, and when to stop, before it starts.`
        : `${auto} asks how many rounds to repeat, and for a loss limit and a win limit, before it starts.`,
      "Ante is a switch. While it is on, each round is played for 1.25× and clovers land more often.",
      `${feature} lists Heist, Super Heist and Epic Heist, each with its amount, and starts only after that choice.`,
      "Fast play shortens the tumbles.",
      "Sound opens music and effects. Turning sound off silences both, including a heist and a win banner.",
      "Info opens these rules. History shows recent rounds on this device.",
      "The space bar starts a round, or stops the current round, when no panel is open. Turbo shortens the motion and is remembered on this device.",
    ],
  };

  const rules = [
    "LE GOATY is a 6-reel, 5-row cluster game. Five or more matching symbols touching by a side tumble away, and new symbols fall in.",
    "The Goat is wild and joins any cluster except clovers, coins, bells and the loot sack. The Goat, clovers, coins, bells and the loot sack have no cluster win of their own.",
    "Cluster wins for the other symbols are listed below for groups of 5, 8 and 12.",
    "Bronze coins show 0.10×, 0.20× or 0.40×. Silver coins show 0.40×, 0.50× or 1.00×. Gold coins show 1.00× or 2.00×. The loot sack gathers every coin on the grid.",
    "A cowbell multiplies that tumble, from 2× up to 10×. In a heist the meter can rise when a bell rings, up to 3× in Heist, 4× in Super Heist and the deeper vault, and 5× in Epic Heist. A golden cell above the first glow can raise that further, up to 15×.",
    "Winning cells can turn golden. In Super Heist and Epic Heist they stay for the whole heist and can rise through three glow levels.",
    "Three Horseshoe Clovers win 0.50× and open a Heist of 8 tumbles. Four win 2.00× and open Super Heist, also 8 tumbles. Five win 5.00× and open Epic Heist, 10 tumbles, with golden cells already lit.",
    "About 8 in 100 three-clover heists open a deeper vault, add 2 tumbles, and keep golden cells from that moment.",
    "Three or more Horseshoe Clovers during a heist add 2 tumbles. A heist stops at 14 tumbles. Every heist waits for Start and ends on Collect.",
    `The maximum win in every mode is ${MATH.maxWinX}× the base play amount. Further wins in that round are not added.`,
    rtpSummary(),
    `Maximum win ${MATH.maxWinX}× in every mode.`,
    modeLine(social, "base", "Base"),
    modeLine(social, "ante", "Ante"),
    modeLine(social, "bonus", "Heist"),
    modeLine(social, "super", "Super Heist"),
    modeLine(social, "epic", "Epic Heist"),
    "Nothing on the grid carries into the next round. There is no jackpot and no second chance after the round ends.",
    "Displayed wins follow the result sent by the server.",
  ];

  return { strings, rules, symbols: SYMBOL_META, math: MATH };
}

const BANNED = [
  "bet", "bets", "betting", "wager", "stake", "cash", "money", "buy", "pay", "paid", "pays",
  "payout", "deposit", "withdraw", "gamble", "credit", "purchase", "rebet",
];

function collectText(value, out) {
  if (typeof value === "string") out.push(value);
  else if (typeof value === "function") out.push(value("EPIC", 8));
  else if (Array.isArray(value)) value.forEach((item) => collectText(item, out));
  else if (value && typeof value === "object") Object.values(value).forEach((item) => collectText(item, out));
}

/** English is the only shipped language. Any other code falls back to it. */
export function resolveLang(code) {
  const lang = String(code || "en").toLowerCase();
  return lang === "en" || lang.startsWith("en-") ? "en" : "en";
}

export function findRestricted(copy) {
  const texts = [];
  collectText(copy.strings, texts);
  collectText(copy.rules, texts);
  const blob = texts.join("\n").toLowerCase();
  return BANNED.filter((word) => new RegExp(`\\b${word}\\b`, "i").test(blob));
}
