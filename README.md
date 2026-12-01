# LE GOATY

Publish-ready Stake Engine slot for studio `goldengoatgardenssa`. It replaces the rejected **Secure the Bag PERP Edition** (front v10, math v6, rated 3.7/9).

LE GOATY is an original alpine-heist cluster game: a 6×5 tumbling grid, coin values, a loot sack, heist bells, and golden cells. Modes are base, ante, bonus, super and epic. Each stays inside the 96.00–96.70% band. The maximum win is 10,000×, which still fits the $1,000 max-bet template. Symbol art, with base, glow and highlight layers, lives in `game/assets/art-le-goaty`. The reels scroll continuous strips and the heist is a scatter-triggered free-tumble feature with a buy (Normal, Super, Epic).

## Play locally

```bash
node game/server.mjs
```

Open `http://127.0.0.1:8080/?mock=1`. Add `&social=true` or `&currency=JPY` to check wording and money. A real session must pass `sessionID`, `lang`, `device`, and `rgs_url`. An invalid `rgs_url` shows an error and does not fall back to the preview.

## Upload packages

- `publish/` — math files for Studio (`index.json`, `books_*.jsonl.zst`, `lookup_*.csv`)
- `game/` — static front end (`index.html` at the root of the upload)

Step-by-step dashboard notes are in `launch/UPLOAD.md`. The requirement ledger is `SUBMISSION.md`.
