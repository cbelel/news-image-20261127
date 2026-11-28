# Friday, 27 November 2026 — World News

[![make.fun competition](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/bounty/news-image-20261127?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)
[![make.fun rank](https://make.fun/badge/news-image-20261127/cbelel/news-image-20261127/rank.svg)](https://make.fun/bounty/news-image-20261127/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)
[![make.fun reward](https://make.fun/badge/news-image-20261127/cbelel/news-image-20261127/reward.svg)](https://make.fun/bounty/news-image-20261127?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)

A programmatic newspaper front page about world events reported on Friday, 27 November 2026. The renderer uses Node.js built-ins, a hand-drawn bitmap font, flat vector pictograms, and a hand-written PNG encoder.

The image leads with the US blockade of Iranian ports and the Strait of Hormuz, followed by stories from Ukraine, the European Union, Quebec, New Zealand, Congo, and Kenya. A bottom ticker notes Spain's Sunday election and storm-related East Coast outages.

Run with Node.js 22:

    mkdir -p out
    MAKEFUN_OUTPUT_DIR=out node main.ts

The program writes out/entry.png. It can also write to /output/entry.png when MAKEFUN_OUTPUT_DIR is unset.

See the [make.fun bounty page](https://make.fun/bounty/news-image-20261127) for the competition.
