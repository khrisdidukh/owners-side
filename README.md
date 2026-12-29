# Owner's Side

**An agent that works only for the person who pays for the house.**

On a large site the owner has a representative who bargains, checks and inspects. A private person has a folder of PDFs that cannot be compared. This agent takes that job. It lives on a Fly.io Sprite, wakes every morning and leaves one short note.

It was built on thirteen real offers for one real timber house in Lower Austria, December 2026. Names, contacts and the address are removed; prices and wording are the firms' own.

| | with tax |
|---|---:|
| Everything from one firm | €616,896 |
| The same scope, bought better | €523,327 to €535,911 |

## It does not stop at "cheaper"

Cheaper than one firm is not the goal. The owner sets a figure, and every morning the agent works out how far the plan still is, puts the next move on top and prepares it: buy a part elsewhere, ask a firm about its dear lines, change the house, or put a trade with too few bids out to tender with one identical list for everyone and one last round. Moves are worth a range, worked out from prices in the offers, and count only after the owner says yes. Even when the target is met in the worst case it keeps looking. Only the owner can say *enough* ([`core/next.mjs`](core/next.mjs), [`core/tender.mjs`](core/tender.mjs)).

For the demo house: every move that leaves the house as it is brings the plan to €492,841 to €518,633. With all changes of the house as well, €456,411 to €497,409. The example target of €450,000 is not reached, and the page says so.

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
* A model may read a new offer, but every figure it returns has to stand inside a quote that stands in the offer. The rest is thrown out and shown as thrown out ([`core/read-offer.mjs`](core/read-offer.mjs)). All sums are plain code.
* It cannot send, sign or pay. There is no code for it.

## On the Sprite

| | |
|---|---|
| Connectors | `openrouter` reads new offers, `box` is the folder they are dropped into. Found through `/v1/gateway/list`; no key ever reaches this process |
| Service | `agent/server.mjs`, no dependencies |
| Alarm clock | A Sprite sleeps when nobody calls. [A GitHub Action](.github/workflows/morning.yml) wakes it once a day |
| Firms | EU tax numbers are asked at the Commission's VIES service. The Austrian insolvency register is free to look at, but its automatic feed needs a paid licence, so that look stays with the owner and the page links to it |

```bash
npm test && npm start       # http://localhost:3000, no install, no key
sprite-env services create web --cmd node --args agent/server.mjs --http-port 3000
```

## Limits

The house costs more in the owner's time: five contracts instead of one, and somebody has to coordinate them. Most offers are estimates. The connectors and VIES are written from the documentation and **not yet run on a live Sprite**. Firms' tax numbers are left out of the demo. Nothing here replaces a structural engineer or a lawyer.

By Khrystyna Didukh, founder of Veridom. Built with Claude. MIT licence. Fonts: Bricolage Grotesque and Atkinson Hyperlegible (OFL).
