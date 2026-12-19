[![make.fun · boost-x-daily-20261218-2000](https://make.fun/badge/boost-x-daily-20261218-2000.svg)](https://make.fun/bounty/boost-x-daily-20261218-2000?utm_source=github&utm_medium=readme&utm_campaign=boost-x-daily-20261218-2000)
[![rank](https://make.fun/badge/boost-x-daily-20261218-2000/hhhkjasfj/makefun-boost-x-20261219/rank.svg)](https://make.fun/bounty/boost-x-daily-20261218-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=boost-x-daily-20261218-2000)
[![reward](https://make.fun/badge/boost-x-daily-20261218-2000/hhhkjasfj/makefun-boost-x-20261219/reward.svg)](https://make.fun/bounty/boost-x-daily-20261218-2000?utm_source=github&utm_medium=readme&utm_campaign=boost-x-daily-20261218-2000)

# Boost make.fun's newest posts on X — 2026-12-19 entry

Built for the [make.fun bounty](https://make.fun/bounty/boost-x-daily-20261218-2000):
four quote posts from [@jack428663](https://x.com/jack428663), each answering a
different post from the make.fun pool, each pool post liked from the same
account. `POSTS.json` names the four posts in the object form
`{ "posts": [...] }`; `main.ts` (Node 22, standard library only) validates
them strictly — canonical x.com URLs, one author, distinct status ids,
at most four posts — prints a deterministic summary, and copies
`POSTS.json` to the output directory unchanged.

Run it locally:

    mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
