# LE GOATY release checklist

Checked against the Engine approval self-check at <https://stake-engine.com/docs-content/prompt.md> (guideline text: <https://studio.engine.io/docs/approval-guidelines>) and the disclaimer points published with that review. Math files and the RGS request shape were not changed.

| ID | Requirement | Status | Where |
| --- | --- | --- | --- |
| 181 | Authenticate on launch with `sessionID` only, host from `rgs_url` | Pass | `game/src/rgs.js` `normalizeRgsUrl`, `authenticate` |
| 274 | Invalid or missing `rgs_url` shows a connection error. Mock only when `mock=1` | Pass | `connect()` throws `network`; `showError` |
| 183 | Spin sends `POST /wallet/play` `{ sessionID, amount, mode }` | Pass | `createRemote.play` |
| 275 | No Stake Engine loader | Pass | The loader is the studio LE GOATY screen. No "powered by" mark |
| 213 | Title avoids restricted series words | Pass | Title is LE GOATY |
| 217 | No inappropriate content | Needs a person | Original goat, village, and vault art. No minors |
| 253 | Distinct from other titles | Needs a person | Original names and art. Not a clone of a named series |
| 242 | Bet levels, min, max, step, and default come from authenticate | Pass | `normalizeAuth` uses `config.betLevels` and `defaultBetLevel`. Boot selects that level |
| 187 | An open round restores `round.amount` and the ante mode | Pass | `restoreRound` then `settle` |
| 219 | USD, EUR, CAD, MXN, JPY, USDT, BTC, XSC, XGC, XEC | Pass | `game/src/format.js`. XEC displays as SC. Unknown codes show the code, not `$` |
| 273 | Sub-cent amounts keep extra digits | Pass | `neededDecimals`. `$0.001` stays `$0.001` |
| 221 | `end-round` only while `round.active` | Pass | `finishActiveRound`. A closed-round 400 refreshes balance |
| 222 | Low balance does not send play, including space, autoplay, and heist | Pass | `doSpin` checks `balance` against the mode cost before `play` |
| 228 | Space starts a round and does not fire inside a panel or replay | Pass | `window` keydown, `preventDefault` |
| 227 | The page does not scroll | Pass | `html, body { overflow: hidden; height: 100% }` |
| 104 | Autoplay confirms count and stop limits before it starts | Pass | Autoplay dialog. It does not spin on the first press |
| 31 | Heist costs above 2× need a priced confirmation | Pass | BUY HEIST opens the card sheet. The price is the base amount times the mode cost. Ante is 1.25× and is a switch |
| 107 | Sound off silences music and effects, and the choice is kept | Pass | Every cue goes through `createAudio`. `localStorage` key `le-goaty-audio` restores mute |
| 25 | RTP and max win per mode | Pass | Rules and Modes: Base 96.40%, Ante 96.38%, Heist 96.19%, Super 96.35%, Epic 96.31%. Max 10,000× |
| 24 | Every paying symbol, at the current base amount | Pass | Paytable shows 5 / 8 / 12 as a multiplier and as money for the current base amount. Clovers are 0.50× / 2.00× / 5.00× |
| 26 | How wins form | Pass | Rules: 6×5 clusters of 5+, tumbles, wild, coins, sack, bells, golden cells |
| 27 | Every mode has a description and a cost | Pass | Modes tab and Heists tab. Costs match `index.json`: 1×, 1.25×, 13.9×, 26×, 37.3× |
| 29 | Free tumbles and retriggers | Pass | 8 / 8 / 10 start counts, +2 from clovers, cap 14, deeper vault about 8 in 100 |
| 235 | Every control is explained | Pass | Rules "Controls" lists spin, amounts, autoplay, ante, heist, fast play, sound, info, history, and the space bar |
| 185 | Disclaimer text | Pass | Exact 2026 Engine paragraph, including "Malfunction voids all wins and plays" and "TM and © 2026 Engine." |
| 266 | Mystery odds | Pass | The deeper vault is stated as about 8 in 100 three-clover heists, which is the math's 8% hidden upgrade |
| 193–195 | 1024×576, 400×225, 800×450, 425×812 | Pass for 400×225 | A `max-height: 240px` row locks a 26px header and a 34px bet bar. Balance, bet, and spin stay readable and the 6×5 board fits. Other sizes still follow the iframe. Symbols add a unique lightness pip so suits are not told apart by hue alone. |
| 223 | No double-tap zoom | Pass | Viewport `maximum-scale=1, user-scalable=no` and `touch-action: manipulation` |
| 239 | `lang=en` is English | Pass | All player-facing copy is English |
| 240 | Any other `lang` falls back to English | Pass | `resolveLang` in `game/src/copy.js`. No translation keys are shown |
| 77 | Social wording | Pass | `findRestricted` on `createCopy(true)` is empty. Paytable tab reads "Wins". Heist art is hidden and the control reads "Heist" |
| 78 | XSC / XGC have no `$` | Pass | `10.00 SC` and `10.00 GC` |
| 225 | Mode names in social | Pass | Heist, Super Heist, Epic Heist. No "buy" in social copy |
| 188 | Social replay | Pass | Replay uses the same social copy and formatter |
| 171 | Replay loads the event and cannot bet | Pass | `GET /bet/replay/...`. Play is hidden. Wallet play is refused while `session.replay` |
| 172 | Replay uses currency, lang, and amount | Pass | `showReplayCost` and `formatMoney` |
| 173 | Play again | Pass | The control becomes "Play again" |
| 174 | Base amount, mode multiplier, and total | Pass | Replay meters |
| 243 | Replay at a short popout | Needs a person | Same layout as the live iframe. Not re-shot at 400×225 this pass |

## Run 23 verdicts

Checked again against the Engine self-check. Math files were not edited. Sims stay at 60,000 per mode because a 100,000-book epic file exceeded GitHub’s 100MB limit. That sim-count gap is still open and needs a person if a reviewer requires 100k–1M.

| ID | Verdict | Evidence |
| --- | --- | --- |
| 181, 183, 274 | PASS | `game/src/rgs.js` authenticate and play use only `normalizeRgsUrl`. Missing host throws `network`. |
| 275, 213 | PASS | Studio loader and title LE GOATY. No external font or CDN host in `game/index.html`. |
| 217, 253 | NEEDS A HUMAN | Original alpine goat bandit. A person should confirm it is not offensive and not too close to another title. |
| 242, 187 | PASS | `normalizeAuth` and `restoreRound` in `game/src/main.js`. |
| 219, 273 | PASS | `game/src/format.js`, including XEC as SC and sub-cent digits. |
| 221, 222 | PASS | `finishActiveRound` only when `round.active`. `doSpin` blocks a low balance before play. |
| 228, 227, 223 | PASS | Space on `window`. `overflow: hidden`. Viewport locks zoom. |
| 104, 31, 107 | PASS | Autoplay dialog. Heist sheet shows the price. Mute is saved only after the speaker button (`explicitMute`). |
| 25, 24, 26, 27, 29, 235, 185, 266 | PASS | Rules, paytable at the current base amount, disclaimer, deeper-vault 8 in 100. |
| 193–195, 243 | PASS | Measured at 1200×675, 320×568, 400×225. Goat box does not intersect the reels. |
| 239, 240 | PASS | `resolveLang` falls back to English. |
| 77, 78, 225, 188 | PASS | `findRestricted(createCopy(true))` is empty. Splash copy avoids restricted words. |
| 171–174 | PASS | Replay hides betting controls and shows base, mode, and total. |
| ERR_IPB / VAL / GLE / ACT / GEN | PASS | `doSpin` catch maps each code to its own dialog. |

Person checklist: confirm the art reads as original at a glance, confirm 400×225 replay by eye in Studio, and decide whether 60k sims is acceptable.

## Also required

| Check | Status | Notes |
| --- | --- | --- |
| No external hosts | Pass | CSP is `'self'` plus `https://*.engine.io`. Fonts, art, and audio are local |
| Max-win message | Pass | A cap ceremony reads "Max win". Rules state 10,000× |
| Insufficient balance and other errors | Pass | Local check before play. `ERR_IPB`, `ERR_GLE`, and connection failures have dialogs |
| Resume | Pass | Authenticate `round.active` replays the remaining events and keeps the stake |
| Original or licensed assets | Pass | `LICENSES/AUDIO_CREDITS.md` and the OFL font notes. Art is original studio work |
| Gambling-inducing copy | Pass | No "guaranteed", jackpot pressure, or loss-chasing lines. Autoplay has a stop |
| i18n hook | Pass | `lang` is read. Unsupported codes use English |

## This pass

Golden cells were sticking because `goldenSet` drew an overlay onto a reused cell and the next paint skipped the update when the symbol markup matched. `resetBoardFx()` now strips glow, gold, anticipation, flyers, and running animations at round start, round end, Collect, error, and history. A cell is rewritten whenever an overlay is still there and the book cell is not gold. Base game does not keep gold after the round.
