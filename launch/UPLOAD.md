# Upload LE GOATY

Do this in Studio while signed in as the owner. This package is not submitted for you.

Sign in at [https://studio.engine.io](https://studio.engine.io) (the publisher sign-in is also linked from [https://stake-engine.com/signin](https://stake-engine.com/signin)). Use the team **goldengoatgardenssa**.

The Studio game id stays **copperbell-orchard**. The player-facing title is **LE GOATY**. Do not create a second game and do not rename the slug. Math v2 is already published and matches this package. Upload a new front version only, then publish that front. Do not submit the review from this repository.

## 1. Math

Upload these RGS files from `publish/` together, from the same folder:

- `index.json`
- `books_base.jsonl.zst`
- `books_ante.jsonl.zst`
- `books_bonus.jsonl.zst`
- `books_super.jsonl.zst`
- `books_epic.jsonl.zst`
- `lookup_base.csv`
- `lookup_ante.csv`
- `lookup_bonus.csv`
- `lookup_super.csv`
- `lookup_epic.csv`

Do not upload `VERIFICATION.json` or the `metadata/` folder unless Studio asks for them. They are records, not RGS inputs. Publish the math version. Publishing identical files again does not create a new version.

Confirmed on 60,000 rounds per mode (see `publish/MATH_REPORT.json`). Lookup weights were re-summed in this pass:

| Mode | Cost | RTP | Hit rate | Top win |
| --- | --- | --- | --- | --- |
| base | 1× | 96.397% | 33.79% | 10,000× |
| ante | 1.25× | 96.384% | 12.06% | 10,000× |
| bonus | 13.9× | 96.190% | 100% | 10,000× |
| super | 26× | 96.352% | 100% | 10,000× |
| epic | 37.3× | 96.311% | 100% | 10,000× |

Template: **1kmax_1cent** ($1,000 max bet). Top win 10,000× is inside the 25,000× template cap. The dearest mode is 37.3×, inside the 500× cap. A $1,000 base amount on Epic debits $37,300, under the $500,000 round-cost ceiling. Worst-case payout at that bet is $10,000,000, under the $50,000,000 exposure cap.

## 2. Front end

Zip the **contents** of `game/` so `index.html` is at the root of the zip. Do not wrap the files in a `game/` or `copperbell-orchard-front/` folder. `index.html` is non-empty and is the entry. Leave out `server.mjs` if Studio rejects it. Do not upload `dist/` or `front-end/`. Publish the front version. The build does not call a hardcoded RGS host, bet ladder, or default bet.

## 3. Media and profile

In Media, create the tile. The editor wants layers, not a flattened poster.

- Background: `launch/tile-background.png` (alpine village, no words). The 408×546 export is `launch/tile-408x546.png`.
- Foreground: `launch/tile-foreground.png`. This cutout is from the earlier set. Check it on the new background in the tile editor and replace it if it no longer sits cleanly.
- Cover, 16:9: `launch/cover-1920x1080.jpg`, exported in the editor at 640×360 (`launch/cover-640x360.jpg`). No words on the image.
- Profile banner: `launch/banner-1920x1080.jpg`. The goat is near the centre so a crop still shows it.
- Tagline and description: `launch/LISTING.md`. Tagline is under 400 characters. Description is under 2,000.

Set the team logo once in team Settings, not on this game. Do not paint “NEW”, “BONUS”, or a multiplier into the art.

## 4. Before submit

- Open the published front with Studio’s social toggle. Buttons say Play and Get Heist. Coin amounts show as `SC` or `GC` with no dollar sign.
- Read the info panel and confirm the disclaimer, the five returns, the 10,000× cap, and the Heist prices (13.9×, 26×, 37.3×).
- Pick distribution (Stake only, or Stake and the Engine network). It cannot be changed after launch.
- Stay inside the open-review limit: one review at a time until the first game is live.
- Submit the published front version and the published math version together.

After approval, only small visual fixes are allowed. Do not change math, modes, or rules after that.
