[![make.fun](https://make.fun/badge/news-image-20261204.svg)](https://make.fun/bounty/news-image-20261204)
[![rank](https://make.fun/badge/news-image-20261204/kornztt/news-image-20261204/rank.svg)](https://make.fun/bounty/news-image-20261204)
[![reward](https://make.fun/badge/news-image-20261204/kornztt/news-image-20261204/reward.svg)](https://make.fun/bounty/news-image-20261204)

# news-image-20261204 — The World Front Page

A newspaper front page summing up the world news of Friday 4 December 2026.

**Headline:** Trump breaks ground on TSMC's $265bn Arizona chip plant — President
Donald Trump speaks at the start of the fifth Phoenix fab, as the chipmaker's
US pledge reaches $265bn and 21,000 jobs.

**Also today:** Nvidia chief Jensen Huang grilled in the US Senate; a Russian
strike hits a Kyiv shopping mall; Bitcoin dives below a $2tn crypto market;
US jobless claims at a 57-year low; Big Tech warns on encryption; Lamine
Yamal out for the rest of 2026.

## How it is made

`main.ts` (Node 22, standard library only) draws the whole front page from
scratch and writes `/output/entry.png` (1024×1024 PNG, ≤ 1 MiB):

- its own 5×7 bitmap font (upper/lower case, digits, punctuation),
- its own canvas (rects, lines, circles, word-wrapped text),
- its own PNG encoder (CRC32 + zlib deflate, filter 0).

No network, no randomness, no clock: two runs write byte-identical files.

## Sources

Reuters, Associated Press, BBC News — stories first reported 3–4 December 2026.
The TSMC groundbreaking is a 4 December event, confirmed by the White House
and TSMC (AP, 25 November 2026); the briefs are the overnight stories
reported 3–4 December 2026.

## License

MIT — see `LICENSE`.
