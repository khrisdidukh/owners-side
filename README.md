# Owner's Side

**An agent that works only for the person who pays for the house.**

On a large site the owner has a representative who bargains, checks and inspects. A private person has a folder of PDFs that cannot be compared. This agent takes that job. It lives on a Fly.io Sprite, wakes every morning and leaves one short note.

**Try it: https://owners-side-carra.sprites.app**

It was built on fourteen real offers for one real timber house in Lower Austria, December 2026. Names, contacts and the address are removed; prices and wording are the firms' own.

| | with tax |
|---|---:|
| Everything from one firm | €616,896 |
| The same scope, bought better | €523,327 to €535,911 |

## Any target, and an honest answer

The owner types what the house may cost. Everything around it can be changed too: what must not be given up (own drawings, length, glass front, insulation, firms from this country only, no work of one's own), which parts count, and how much may be paid in advance. The search goes through every way of buying every part together with every further move, and answers in one of three ways:

* **It can be done**, even if every open question goes badly.
* **It is possible, not certain.** Only if the open questions are answered well.
* **It cannot be done.** Type €10,000 and it says so, and still shows the lowest price it found, line by line, and what that price takes.

| Demo house, with tax | |
|---|---:|
| Everything from one firm | €616,896 |
| Lowest found if the owner keeps the drawings, the length and the glass front | €409,648 to €512,743 |
| Lowest found with everything open, including a ready house of another plan | €296,742 to €344,346 |

It keeps looking after that: each morning the next move goes on top, a trade with too few bids gets a tender list, identical for everyone and followed by one last round. Even when the target is met it goes on. Only the owner can say *enough* ([`core/next.mjs`](core/next.mjs), [`core/tender.mjs`](core/tender.mjs)).

## What it finds that a comparison table does not

It compares **ways to get a part**, not only firms:

* A builder's small print drops the labourer's lines if the owner brings one or two helpers: **€14,452** for 210 hours.
* A carpenter's *optional* timber ceiling costs **€6,068 less** than the standard plasterboard one, and needs no painting.
* One firm counts 40 rain gullies, another 2, for the same drawings: **€9,500**.
* A kit at €95,027 looks far cheaper than the carpenter. Four things it does not mention are worth up to **€88,117**. The agent writes the letter that settles it.
* Straw panels look cheapest of all and are blocked: the maker cannot yet prove that a panel may carry a house.

## How it stays honest

* No figure without a source. An offer's price carries the firm's words. A missing part is priced only from other offers for the same house, and says from which. What nobody mentions is a range from zero, not a guess.
* The saving shown is our worst case against their best case.
* A new offer is read by plain code ([`core/place.mjs`](core/place.mjs)): which part it is for, the total in the firm's own words, whether it beats the best price so far, and **what it does not say**. Two made-up examples are in [`data/demo/offers`](data/demo/offers). When it cannot tell, it says so.
* If the owner links a model, it may read the single lines too, but every figure it returns has to stand inside a quote that stands in the offer. The rest is thrown out and shown as thrown out ([`core/read-offer.mjs`](core/read-offer.mjs)). All sums are plain code.
* It cannot send, sign or pay. There is no code for it.

## On the Sprite

| | |
|---|---|
| Connector | **Box** is the owner's filing cabinet. The owner drops an offer into *New offers*. Next morning the agent has read it, and *Letters to read and send* and *Morning notes* hold what it wrote. It never deletes, shares or overwrites; a letter is filed again only when it says something new. Found through `sprite.internal/v1/gateway/list`; no key ever reaches this process |
| Service | `agent/server.mjs`, no dependencies |
| Alarm clock | The Sprite's own automation wakes it at 5:10 UTC, runs the morning and lets it sleep again |
| Firms | EU tax numbers are asked at the Commission's VIES service. The Austrian insolvency register is free to look at, but its automatic feed needs a paid licence, so that look stays with the owner and the page links to it |

```bash
npm test && npm start       # http://localhost:3000, no install, no key
sprite-env services create web --cmd node --args agent/server.mjs --env PORT=8080 --dir /home/sprite/app --http-port 8080
sprite-env automation create morning --cron '10 5 * * *' --exec --after sleep_if_woken -- /bin/bash -lc 'cd ~/app && node agent/morning.mjs'
```

## Limits

The house costs more in the owner's time: five contracts instead of one, and somebody has to coordinate them. Most offers are estimates. The plain reader knows German, English and Ukrainian building words and no others, and a table that was mangled in a PDF can defeat it. The service and the alarm clock run on a live Sprite. Box is connected and used there every morning. Firms' tax numbers are left out of the demo, so VIES is not asked there. Nothing here replaces a structural engineer or a lawyer.

By Khrystyna Didukh, founder of Veridom. Built with Claude. MIT licence. Fonts: Bricolage Grotesque and Atkinson Hyperlegible (OFL).
