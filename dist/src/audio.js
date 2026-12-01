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
};

export function createAudio() {
  let muted = false;
  let sfxVol = 0.8;
  let musicVol = 0.55;
  let theme = "base";
  let started = false;
  const music = {
    base: new Audio(FILES.musicBase),
    bonus: new Audio(FILES.musicHeist),
  };
  music.base.loop = true;
  music.bonus.loop = true;
  const pool = {};
  for (const [key, src] of Object.entries(FILES)) {
    if (key.startsWith("music")) continue;
    const audio = new Audio(src);
    audio.preload = "auto";
    pool[key] = audio;
  }

  function applyMusic() {
    for (const track of Object.values(music)) {
      track.volume = muted ? 0 : musicVol;
      if (muted || document.hidden) track.pause();
    }
    if (muted || !started || document.hidden) return;
    const live = theme === "bonus" ? music.bonus : music.base;
    const other = theme === "bonus" ? music.base : music.bonus;
    other.pause();
    live.play().catch(() => {});
  }

  function play(name) {
    if (muted) return;
    const node = pool[name];
    if (!node) return;
    const voice = node.cloneNode();
    voice.volume = Math.max(0, Math.min(1, sfxVol));
    voice.play().catch(() => {});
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
    setLevels({ sfx, musicLevel, sound }) {
      if (typeof sfx === "number") sfxVol = sfx;
      if (typeof musicLevel === "number") musicVol = musicLevel;
      if (typeof sound === "boolean") muted = !sound;
      applyMusic();
      try {
        localStorage.setItem("le-goaty-audio", JSON.stringify({ sfx: sfxVol, music: musicVol, soundOn: !muted }));
      } catch { /* ignore */ }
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
    confirm: () => play("confirm"),
    feature: () => play("heist"),
    win(level) {
      if (level === "legendary" || level === "epic") play("epic");
      else if (level === "mega") play("mega");
      else if (level === "big") play("big");
      else if (level === "nice") play("win");
      else play("winBig");
    },
  };
}
