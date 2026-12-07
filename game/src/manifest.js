/**
 * Art paths the front end actually loads. Every path is a file in this package.
 */
const LAYER = "assets/art-le-goaty/symbols/layers";

const SYMBOLS = ["W", "S", "C1", "C2", "C3", "M", "K", "H1", "H2", "H3", "H4", "H5", "L1", "L2", "L3", "L4"];

export const MANIFEST = {
  game: "copperbell-orchard",
  frame: {
    id: "frame_6x5",
    image: "assets/art/frame/frame_6x5.webp",
    window: "assets/art/frame/frame_6x5.json",
  },
  background: {
    landscape: "assets/art-le-goaty/background/bg-landscape.webp",
    portrait: "assets/art-le-goaty/background/bg-portrait.webp",
    landscapeFeature: "assets/art-le-goaty/background/bg-landscape-feature.webp",
    portraitFeature: "assets/art-le-goaty/background/bg-portrait-feature.webp",
  },
  mascot: {
    idle: "assets/art/mascot/goat_idle.webp",
    anticipate: "assets/art/mascot/goat_anticipate.webp",
    celebrate: "assets/art/mascot/goat_celebrate.webp",
    shock: "assets/art/mascot/goat_shock.webp",
  },
  symbols: Object.fromEntries(SYMBOLS.map((id) => [id, `${LAYER}/${id}_base.webp`])),
  ui: {
    winNice: "assets/art/ui/win_nice.webp",
    winBig: "assets/art/ui/win_big.webp",
    winMega: "assets/art/ui/win_mega.webp",
    winEpic: "assets/art/ui/win_epic.webp",
    winLegendary: "assets/art/ui/win_legendary.webp",
    fsIntro: "assets/art/ui/fs_intro.webp",
    fsOutro: "assets/art/ui/fs_outro.webp",
    heistCard: "assets/art/ui/heist_card.webp",
  },
  particles: {
    coin: "assets/art/particles/coin.webp",
    spark: "assets/art/particles/spark.webp",
    dust: "assets/art/particles/dust.webp",
  },
};

export const WIN_ART = {
  nice: MANIFEST.ui.winNice,
  big: MANIFEST.ui.winBig,
  mega: MANIFEST.ui.winMega,
  epic: MANIFEST.ui.winEpic,
  legendary: MANIFEST.ui.winLegendary,
};

export function artPaths(manifest = MANIFEST) {
  const paths = [];
  const walk = (value) => {
    if (typeof value === "string" && value.startsWith("assets/")) paths.push(value);
    else if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === "object") Object.values(value).forEach(walk);
  };
  walk(manifest);
  return paths;
}
