# Upload LE GOATY

Do this in Studio while signed in as the owner. This package is not submitted for you.

Sign in at [https://studio.engine.io](https://studio.engine.io). Use the team **goldengoatgarden**.

Create a **new game** named **LE GOATY**. Leave older games as history.

## 1. Math

Use the files in `upload/le-goaty-math/` (zip that folder yourself if Studio wants one archive; the combined zip is too large for GitHub). Send these together:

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

Do not upload `MATH_REPORT.json` or `VERIFICATION.json`. They are records, not RGS inputs. Publish the math version.

Confirmed on 60,000 rounds per mode:

| Mode | Cost | RTP | Hit rate | Top win | Std dev | ETL > 40× (÷ cost) | CVaR ÷ cost |
| --- | --- | --- | --- | --- | --- | --- | --- |
| base | 1× | 96.397% | 33.79% | 10,000× | 47.24 | 0.286 | 272.3 |
| ante | 1.25× | 96.384% | 12.06% | 10,000× | 47.42 | 0.291 | 233.3 |
| bonus | 13.9× | 96.190% | 100% | 10,000× | 47.71 | 0.016 | 20.4 |
| super | 26× | 96.352% | 100% | 10,000× | 48.99 | 0.009 | 12.2 |
| epic | 37.3× | 96.311% | 100% | 10,000× | 49.48 | 0.006 | 8.8 |

Template: **1kmax_1cent** ($1,000 max bet). Top win 10,000× is inside the 25,000× template cap. The dearest mode is 37.3×. A $1,000 base amount on Epic debits $37,300, under the $500,000 round-cost ceiling.

## 2. Front end

Unzip `upload/le-goaty-frontend.zip` and upload that folder as the front version. `index.html` is the entry. Publish the front version. The build does not call a hardcoded RGS host, bet ladder, or default bet.

Local preview: open `index.html` with `?mock=1`. A missing or invalid `rgs_url` shows the connection error. Replay without `rgs_url` does the same unless `mock=1`.

## 3. Listing

Tile, cover, and banner are in `launch/`. The tile is `le-goaty-tile-3x4.webp` (1200×1600, no promo text). The cover is `le-goaty-cover-16x9.webp` (1920×1080). The banner is `le-goaty-banner-1920x1080.webp` (1920×1080, title and goat in the centre). A wide `le-goaty-banner-3x1.webp` is also there. Paste the copy from `launch/LISTING.md`. Title: **LE GOATY**.

## 4. Submit

The owner chooses distribution and presses submit. This repository does not.
