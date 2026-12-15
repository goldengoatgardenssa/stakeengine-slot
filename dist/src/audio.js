const FILES = {
  musicBase: "assets/audio/music_base.ogg",
  musicHeist: "assets/audio/music_heist.ogg",
  spin: "assets/audio/sfx_spin.ogg",
  land: "assets/audio/sfx_land.ogg",
  tumble: "assets/audio/sfx_tumble.ogg",
  coin: "assets/audio/sfx_coin.ogg",
  sack: "assets/audio/sfx_sack.ogg",
  bell: "assets/audio/sfx_bell.ogg",
  wild: "assets/audio/sfx_wild.ogg",
  gold: "assets/audio/sfx_gold.ogg",
  heist: "assets/audio/sfx_heist.ogg",
  meter: "assets/audio/sfx_meter.ogg",
  collect: "assets/audio/sfx_collect.ogg",
  count: "assets/audio/sfx_count.ogg",
  click: "assets/audio/sfx_click.ogg",
  confirm: "assets/audio/sfx_confirm.ogg",
  win: "assets/audio/sfx_win.ogg",
  winBig: "assets/audio/sfx_win_big.ogg",
  big: "assets/audio/stinger_big.ogg",
  mega: "assets/audio/stinger_mega.ogg",
  epic: "assets/audio/stinger_epic.ogg",
  max: "assets/audio/stinger_max.ogg",
  riser: "assets/audio/sfx_riser.ogg",
};

const VOICE_CAP = { click: 2, land: 2, coin: 3, count: 3, tumble: 1, bell: 2, default: 2 };

export function createAudio() {
  let muted = false;
  let sfxVol = 0.8;
  let musicVol = 0.55;
  let duck = 1;
  let theme = "base";
  let started = false;
  let fade = 0;
  const music = {
    base: new Audio(FILES.musicBase),
    bonus: new Audio(FILES.musicHeist),
  };
  music.base.loop = true;
  music.bonus.loop = true;
  const pool = {};
  const active = new Map();
  for (const [key, src] of Object.entries(FILES)) {
    if (key.startsWith("music")) continue;
    const audio = new Audio(src);
    audio.preload = "auto";
    pool[key] = audio;
  }

  function musicTarget(which) {
    if (muted || !started || document.hidden) return 0;
    const level = musicVol * duck;
    return theme === which ? level : 0;
  }

  function clampVol(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return 0;
    return Math.max(0, Math.min(1, n));
  }

  function applyMusic() {
    if (fade) cancelAnimationFrame(fade);
    const from = { base: clampVol(music.base.volume), bonus: clampVol(music.bonus.volume) };
    const to = { base: clampVol(musicTarget("base")), bonus: clampVol(musicTarget("bonus")) };
    if (to.base > 0) music.base.play().catch(() => {});
    if (to.bonus > 0) music.bonus.play().catch(() => {});
    const began = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - began) / 700);
      music.base.volume = clampVol(from.base + (to.base - from.base) * t);
      music.bonus.volume = clampVol(from.bonus + (to.bonus - from.bonus) * t);
      if (t < 1) fade = requestAnimationFrame(step);
      else {
        fade = 0;
        if (to.base === 0) music.base.pause();
        if (to.bonus === 0) music.bonus.pause();
      }
    };
    fade = requestAnimationFrame(step);
  }

  function play(name, rate = 1) {
    if (muted || document.hidden) return;
    const node = pool[name];
    if (!node) return;
    const cap = VOICE_CAP[name] || VOICE_CAP.default;
    const count = active.get(name) || 0;
    if (count >= cap) return;
    active.set(name, count + 1);
    const voice = node.cloneNode();
    voice.playbackRate = Math.max(0.5, Math.min(2, rate));
    const gain = { spin: 0.62, land: 0.7, tumble: 0.66, click: 0.4, count: 0.38, coin: 0.72, win: 0.8, winBig: 0.85, big: 0.9, mega: 0.92, epic: 0.94, max: 0.96, riser: 0.55 }[name] ?? 0.75;
    voice.volume = clampVol(sfxVol * gain);
    const release = () => active.set(name, Math.max(0, (active.get(name) || 1) - 1));
    voice.addEventListener("ended", release, { once: true });
    voice.play().catch(release);
  }

  function duckFor(ms) {
    duck = 0.28;
    applyMusic();
    setTimeout(() => {
      duck = 1;
      applyMusic();
    }, ms);
  }

  document.addEventListener("visibilitychange", applyMusic);

  return {
    unlock() {
      started = true;
      applyMusic();
    },
    setTheme(next) {
      theme = next === "bonus" ? "bonus" : "base";
      applyMusic();
    },
    setMuted(next) {
      muted = next;
      applyMusic();
    },
    setLevels({ sfx, musicLevel, sound, explicitMute }) {
      if (typeof sfx === "number") sfxVol = sfx;
      if (typeof musicLevel === "number") musicVol = musicLevel;
      if (typeof sound === "boolean") muted = !sound;
      applyMusic();
      try {
        const prev = JSON.parse(localStorage.getItem("le-goaty-audio") || "{}");
        const chosen = typeof explicitMute === "boolean" ? explicitMute : prev.explicitMute === true;
        localStorage.setItem("le-goaty-audio", JSON.stringify({
          sfx: sfxVol,
          music: musicVol,
          soundOn: !muted,
          explicitMute: chosen,
        }));
      } catch { /* iframe storage can be blocked */ }
    },
    click: () => play("click"),
    spin: () => play("spin"),
    land: () => play("land"),
    tumble: () => play("tumble"),
    coin: () => play("coin"),
    sack: () => play("sack"),
    bell: () => play("bell"),
    wild: () => play("wild"),
    gold: () => play("gold"),
    meter: () => play("meter"),
    collect: () => play("collect"),
    count: () => play("count"),
    countAt: (rate) => play("count", rate),
    confirm: () => play("confirm"),
    feature: () => play("heist"),
    riser: () => play("riser"),
    win(level) {
      if (level === "legendary") {
        play("max");
        duckFor(1800);
      } else if (level === "epic") {
        play("epic");
        duckFor(1600);
      } else if (level === "mega") {
        play("mega");
        duckFor(1200);
      } else if (level === "big") {
        play("big");
        duckFor(900);
      } else if (level === "nice") play("win");
      else play("winBig");
    },
  };
}
