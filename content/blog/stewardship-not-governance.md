---
title: "Stewardship, not Governance"
description: "Governance fails because of structure, not people. Here's how stewardship fixes the structure. Stewardship introduces a philosophy where structure safeguards continuity and ethical responsibility."
date: "2026-03-03"
author: "Polaris Team"
authorId: "polaris"
topic: "Protocol stewardship"
image: "/blog/stewardship-not-governance-cover.png"
coverAlt: "The Polaris star frames an immutable core and bounded stewardship layers under the words Structure Over Trust."
---

Governance is broken; always has been, but it becomes more apparent as DeFi protocols grow. Undisclosed conflicts of interest, bloat, outsized founding team weight, forums/votes serving as stamping devices for deals discussed in the backroom, etc. We can keep going for days: **there is no defending governance in 2026**, and anyone telling you otherwise has a governance token to shovel down your throat, or is actively extracting from said governance.

So what then? Full immutable protocols, UniswapV1 style, with no parameters that could ever change? It’s clean, but not suited to all use cases. We have found an in-between, a **clearly scoped and limited governance structure**, a design which protects the base protocol from being compromised by its governance. It’s so different from what is usually done, calling it governance would be a disservice. Stewardship finds a balanced path: it respects immutable foundations while empowering humans to exercise discernment only where judgment matters.

Introducing **stewardship**.

**Protocol status:** Polaris is currently on the Sepolia public testnet; testnet assets have no monetary value, no production redemption, and no mainnet claim. The core protocol is immutable and has no admin privileges; stewardship remains bounded at the testnet stage described here.

Stewardship is more than a process: it is a philosophy guiding action, responsibility and long-term alignment with the community’s vision. This article will explain precisely what it means, but before we get to that point, let us reflect on what got us here: why is governance failing, over and over again? 

## Why not governance?

The answer is rooted in common sense and practical observations: **we could not find a single well-functioning governance system operating on mainnet**.

![Governance failure patterns mapped across Maker, Aave and Uniswap.](/infographics/stewardship-governance-graveyard.png "Recurring governance failures include conflicts, scope creep, capture and extraction.")

Maker? Denatured the base protocol, chased every trend and changed its grand masterplan every 6 months, ended up creating customized markets to enable the founder to max borrow on his SKY stash, etc. We told [the story of the wannabe-phoenix, forever pigeon](https://tokenbrice.xyz/why-polaris/) already. Unanchored governance betrayed the long-term vision. Stewardship prioritizes stability and alignment over opportunistic shifts.

Aave? We have direct experience here. TokenBrice served and for a short time, led the GHO liquidity committee and [flagged the absurd levels of conflicts of interest](https://tokenbrice.xyz/farewell-glc/), two years before the issue became so undeniable that the community demanded reform. When a proposal to enforce basic disclosure norms finally surfaced, it got rejected with no votes [coming from entities failing to disclose conflict of interest](https://x.com/i/status/2022061928600986101). **The system failed to self-correct and actively resisted the cleanup**.

Uniswap? Here the situation is interesting, as the base protocol is protected from governance overreach, since it can only control the FeeSwitch within predetermined bounds. Still, governance controls the UNI token, and the usual extraction, gaslighting and manipulations took place. **Even when the base protocol is protected, operating an unscoped governance is like asking for extraction to happen**. Even a protected core stays vulnerable to influence. Without ethical boundaries and a clear scope, the essence of the protocol is never safe.

We’re not going to detail the situation for every DAO, these three major protocols are enough to paint the picture, and highlight the recurring issues:

- Conflict of interests, sizable, undisclosed, everywhere  
- Unclear, undefined governance scope, paving the way for repeated base product denaturation and extractive behaviors  
- Capture of governance by the actors with the most visible public platforms, and professional entities designed for that very purpose  
- Privatization of revenue streams that rightfully belong to the DAO and token holders  
- Excessive compensation of service providers, which often provide minimal context on their fund usage, but still successfully renew their contract with the DAO because of their aura

The stewardship design has been established precisely to face the many shortcomings we’ve observed in governance.

## So what is stewardship?

Overall, we align with [Hayden’s (Uniswap founder) tier list](https://x.com/haydenzadams/status/1710510768469237827?s=20) on the three main ways to solve problems for a DeFi protocol:

![Polaris decision funnel rising from automation to incentives and bounded stewardship.](/infographics/stewardship-scope-funnel.png "Automate first, incentivize what remains, and steward only what requires judgment.")

Polaris overall is built using this philosophy: interest management is fully automated, incentives are in place where needed, such as to ensure that each Stability Pool is supplied, and only what cannot be solved by automation or incentives is placed on the shoulders of stewardship. We preserve the time and attention of our vePOLAR holders for topics where it is genuinely needed.

We've been deliberate about not pushing to stewardship what can be handled other ways. **The core protocol logic is set, and cannot be altered**. What stewards handle is a set of quantitative parameters that are constrained within immutable ranges, along with the POLAR token, the IP and the StablecoinOS.

Our implementation strictly follows Hayden’s perspective: what can be automated, is. What can't be, is incentivized in a durable, sustainable and predictable way. And only what remains, what requires qualitative appreciation, is handed to vePOLAR holders.

### The Core is Immutable 

We’ve seen too many stablecoins being denatured by their governance to risk it. The core of the model is immutable, ensuring that users never wake up one day to critical functions being altered. Some foundations must remain untouched to guarantee continuity, trust and user confidence.

![Immutable protocol core surrounded by six bounded stewardship levers.](/infographics/stewardship-immutable-core.png "Stewards can tune bounded parameters without altering Polaris's core contracts.")

The bonding curve contract is fully immutable: no shenanigans allowed with the collateral. The CDP logic, Stability Pools and liquidations are enforced by immutable contracts as well, with bounded parameters stewarded by vePOLAR. The core protocol has no admin privileges; assets cannot be frozen and collateral remains onchain.

### Stewardship is mostly about the StablecoinOS

Where stewardship input is needed is at the edges. Here is the current scope of what stewards control, and critically, each lever remains within predefined protocol boundaries:

| Domain | Power | Constraint |
| :---- | :---- | :---- |
| **Interest-rate splits** | Adjust how pAsset minter interest is divided among Stability Pools / Earn Vaults and vePOLAR | Within predefined protocol boundaries |
| **pETH→POLAR conversion parameters** | Tune the one-way conversion mechanism, including disabling it | Within predefined protocol boundaries |
| **Oracle maintenance** | Replace a faulty oracle | Replacement only; no discretionary collateral addition |
| **Flow recipients** | Whitelist or remove eligible Flow recipients | Cannot alter the core fee sources or bonding curve |
| **Flow weights** | Adjust relative recipient weights | Within predefined protocol boundaries |

This is not a toy: stewards have real power, but also real responsibility. A stewardship vote can change a bounded interest split, replace a faulty oracle or admit, reweight or remove a Flow recipient. What it cannot do is add collateral, alter the redemption mechanism, change the bonding curve or change liquidation mechanics. The core is out of reach by design.

*Editor's note, April 13, 2026: an earlier version of this design proposed licensed StablecoinOS onboarding and POLAR gauge emissions. Polaris Flows superseded that model. The current role is narrower: stewards whitelist or remove Flow recipients and adjust their weights within predefined protocol boundaries; the Flows themselves distribute hard assets rather than gauge emissions.*

What if stewards whitelist a low-value or extractive Flow recipient? They can remove it, and the base protocol's immutable core limits the blast radius of the mistake. Stewards are entrusted with real power at the ecosystem edge while the core remains safeguarded.

So how does stewardship answer our governance critiques? Let’s look at it item by item. 

* Conflict of interests? Stewardship scope is bounded, so there's less to capture. Stewardship channels human power where it matters, reinforcing ethical engagement and minimizing opportunities for extraction.  
* Undefined scope? The table above is the full list.   
* Capture of governance? This one is mostly up to you, but with real power granted to the stewards, the community will mobilize.   
* Privatization of the revenue streams belonging to holders? pAsset minter interest follows contract-defined splits to Stability Pools / Earn Vaults and vePOLAR; pETH-denominated fees follow the separate Fee Router path.   
* Excessive compensation of service providers? Again, mostly up to you, but the bounded scope means there's less to overpay for in the first place.

Now, before we explain how this is enforced with POLAR, let’s address the hot question: what about the founders’ influence over the protocol? Will the founders raid the DAO coffers every 6 months \- 1 year as seen with Maker and Aave?

### What about the founders?

Yes, we (the team) will have a team allocation of vePOLAR: we believe in what we do, and want exposure to it. Unlike regular teams raising money from others to fuel their dreams, our first step was to source $500k from the team itself, with a Founders Round: **every single team member and advisor of Polaris invested into the project**.

Does this mean that POLAR Stewardship will be our domain? Not necessarily. To be perfectly honest, our influence will be outsized at first: this is by design. We need to be able to steer Polaris on a growth trajectory. As we do so, and Polaris grows into a DeFi powerhouse, it will attract new participants, and we will be progressively diluted thanks to the conversion mechanism bringing new POLAR into existence. The faster Polaris grows, the more attractive POLAR becomes, the more conversions, the more we are diluted: as Polaris succeeds, it will quickly dilute us. The mechanism is self-adjusting: if Polaris is an overnight success, we will be promptly diluted, if not, more slowly. We will be more than happy with a smaller share of a bigger pie: that’s our goal. 

## Synergetic Token Design

**POLAR is designed to enhance Polaris and help it scale**, not to take from it. It’s not involved at all in the backing of pAssets, and not required for the system to function. Polaris scaled much better with POLAR, but would still function without it. POLAR acts as a lever for **collective growth**, not personal gain: philosophy guides design, ensuring incentives benefit the system, not individuals.

![pETH and USDp sustaining the core while vePOLAR directs POLAR incentives outward.](/infographics/stewardship-inward-outward.png "The pETH→POLAR conversion bridges an autonomous core with ecosystem growth.")

What follows is an overview of POLAR and how it connects to stewardship. We'll dive deeper into POLAR's specifics in a dedicated article.

We used an inward- vs. outward-facing logic while designing the fee flows:

1. **Inward-facing elements**, such as interest rates, pETH floor growth or Stability Pool incentivization, are all handled with the pAssets and pETH.  
2. **POLAR is here for bounded stewardship at the outward-facing edge**, including Flow-recipient admission, removal and weight adjustments.

This logic is the core of what enables the stewardship model: with the core of the protocol being immutable, and incentives purely stemming from protocol usage (in hard assets like pETH or pAssets), the bases are covered, ensuring that the protocol is sustainable on its own. It allows for POLAR and the StablecoinOS designs to come as **supplementary layers** on top of that sturdy foundation, to grow and strengthen it.

The conversion mechanism is the key connecting POLAR to Polaris, as it enables new POLAR to be minted only through a pETH→POLAR conversion. The Fee Router burns the collected pETH at the floor, releases ETH and buys newly minted pETH, benefiting eligible pETH-side recipients while raising the floor.

## Structure Over Trust

![Governance promises contrasted with immutable, bounded and onchain guarantees.](/infographics/stewardship-promise-vs-guarantee.png "Stewardship replaces governance assumptions with structural constraints.")

Governance doesn't fail because of bad people; it fails because of bad structure. Unlimited scope, unclear boundaries and misaligned incentives turn every DAO into an extraction arena eventually. Stewardship is our answer: bounded scope, an immutable core and a token design that rewards alignment through yield and influence.

We don't claim this is battle-tested at scale, since it isn't, yet. But every design choice here was forged from watching governance fail firsthand. As the StablecoinOS grows, stewardship will be stress-tested by real stakes and real participants. The founding team's progressive dilution through conversions ensures that the system trends toward broader participation. This is not a promise that will quickly turn into a compromise once the vesting cliff is reached; it’s a guarantee, enforced by immutable code. No trust required here.

*This post is for informational purposes only and does not constitute financial, investment or legal advice, nor an offer or solicitation to purchase any token or financial instrument.*
