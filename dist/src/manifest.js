/** LE GOATY art-v5. Coin and bell numbers are drawn in code. */
const ROOT = "assets/art-v5";

function states(name) {
  return {
    idle: `${ROOT}/ui/buttons/${name}_idle.webp`,
    hover: `${ROOT}/ui/buttons/${name}_hover.webp`,
    pressed: `${ROOT}/ui/buttons/${name}_pressed.webp`,
    disabled: `${ROOT}/ui/buttons/${name}_disabled.webp`,
  };
}

export const MANIFEST = {
  game: "le-goaty",
  useArt: true,
  frame: {
    image: `${ROOT}/frame/frame_6x5.webp`,
    window: { x: 145, y: 210, w: 1056, h: 880, frameW: 1343, frameH: 1209 },
  },
  mascot: {
    idle: `${ROOT}/character/goaty_idle.webp`,
    anticipate: `${ROOT}/character/goaty_sneak.webp`,
    celebrate: `${ROOT}/character/goaty_jump.webp`,
    shock: `${ROOT}/character/goaty_shock.webp`,
    toss: `${ROOT}/character/goaty_toss.webp`,
    hero: `${ROOT}/character/goaty_hero.webp`,
    wink: `${ROOT}/character/goaty_wink.webp`,
  },
  symbols: Object.fromEntries(
    ["W", "S", "C1", "C2", "C3", "M", "K", "H1", "H2", "H3", "H4", "H5", "L1", "L2", "L3", "L4"].map((id) => [
      id,
      {
        base: `${ROOT}/symbols/${id}.webp`,
        glow: `${ROOT}/symbols/layers/${id}_glow.webp`,
        highlight: `${ROOT}/symbols/layers/${id}_highlight.webp`,
      },
    ]),
  ),
  golden: {
    1: `${ROOT}/symbols/golden_square_L1.webp`,
    2: `${ROOT}/symbols/golden_square_L2.webp`,
    3: `${ROOT}/symbols/golden_square_L3.webp`,
  },
  ui: {
    cards: {
      bonus: "assets/ui-premium/card_normal.webp",
      super: "assets/ui-premium/card_super.webp",
      epic: "assets/ui-premium/card_epic.webp",
    },
    banners: {
      nice: "assets/ui-premium/banner_win.webp",
      big: "assets/ui-premium/banner_win.webp",
      mega: "assets/ui-premium/banner_win.webp",
      epic: "assets/ui-premium/banner_win.webp",
      legendary: "assets/ui-premium/banner_win.webp",
    },
    sunbursts: {
      nice: `${ROOT}/ui/win/sunburst_nice.webp`,
      big: `${ROOT}/ui/win/sunburst_big.webp`,
      mega: `${ROOT}/ui/win/sunburst_mega.webp`,
      epic: `${ROOT}/ui/win/sunburst_epic.webp`,
      legendary: `${ROOT}/ui/win/sunburst_legendary.webp`,
    },
    panels: {
      intro: "assets/ui-premium/panel_intro.webp",
      outro: "assets/ui-premium/panel_collect.webp",
      pause: "assets/ui-premium/panel_intro.webp",
      collect: "assets/ui-premium/panel_collect.webp",
    },
    heading: "assets/ui-premium/heading.webp",
    loading: "assets/ui-premium/loading.webp",
    close: {
      idle: "assets/ui-premium/close_idle.webp",
      hover: "assets/ui-premium/close_hover.webp",
      pressed: "assets/ui-premium/close_pressed.webp",
    },
  },
  particles: {
    coin: `${ROOT}/ui/particles/coin_face.webp`,
    spark: `${ROOT}/ui/particles/spark.webp`,
    smoke: `${ROOT}/ui/particles/smoke_2.webp`,
    confetti: [1, 2, 3, 4, 5, 6].map((n) => `${ROOT}/ui/particles/confetti_${n}.webp`),
    clover: `${ROOT}/ui/particles/clover.webp`,
  },
};

export async function detectArt() {
  return true;
}
