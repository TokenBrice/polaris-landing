---
title: "Burn pETH, Mint POLAR: The Conversion Mechanism"
description: "How a single primitive connects Polaris' three engines, and why every conversion strengthens the protocol."
date: "2026-03-10"
author: "Polaris Team"
authorId: "polaris"
topic: "POLAR mechanics"
image: "/blog/burn-peth-mint-polar-cover.png"
coverAlt: "pETH converting through a burning gateway into POLAR against a starry background."
---

"Why does POLAR exist?"

It's a fair question, if not the most important one to ask about any protocol token. The DeFi graveyard is littered with governance tokens that exist primarily to be sold by foundations and farmers: minted out of thin air, distributed as mercenary incentives and governed by structures that serve insiders more than users. We covered the governance problem [in our last article](/blog/stewardship-not-governance/), and we meant every word of it: we don’t intend to add yet another tombstone to the cemetery of dead DeFi dreams.

So you could meet our claim that POLAR is different with skepticism, and that’s understandable. Let’s earn that claim instead of asserting it. This article details POLAR’s role, focusing on its cornerstone mechanism that connects it with the whole StablecoinOS: conversions.

**Protocol status:** Polaris is currently on the Sepolia public testnet; testnet assets have no monetary value, no production redemption, and no mainnet claim. The mechanism described below is shipped for testing, not demonstrated at mainnet scale.

## Why a third token?

Polaris runs on three engines: pETH, the pAssets and POLAR. The first two [handle everything the protocol needs to function](/blog/bonding-curve/): pETH backs the CDPs, the [Stability Pool generates yield](/blog/pusd-no-counterparty/#pusd-self-scaling-yield), interest rates self-adjust, liquidations process autonomously. **Polaris works without POLAR**. It would mint pAssets, maintain peg stability and generate yield just fine.

So why add a third token? Because there's a difference between functioning and scaling.

We used an inward- vs. outward-facing logic while designing Polaris' economic flows. The **inward-facing elements** (interest rates, pETH floor growth, Stability Pool incentivization) are all handled with pETH and the pAssets. They sustain the core. But a protocol that only looks inward doesn't grow an ecosystem around itself: it doesn't bootstrap liquidity on external DEXes, incentivize Pendle markets or attract new teams to deploy pAssets on the [StablecoinOS](/blog/polaris-mints-anything/#one-collateral-all-kinds-of-debt-assets).

**POLAR handles the outward-facing elements** through bounded stewardship and the ecosystem-growth budget, while hard-asset Flows replace the earlier gauge-directed incentive design. It's a growth lever deliberately separated from the core. If POLAR incentives dried up tomorrow, USDp would still mint, the bonding curve would still function and the Stability Pool would still accrue borrower interest and liquidation gains.

This separation is the whole point. And the conversion mechanism is what enforces it.

## The conversion mechanism

Here is the core idea: after the initial distribution, new POLAR can only enter circulation through pETH→POLAR conversions. A converter supplies pETH, and the Fee Router is the component that burns the collected pETH at the floor.

This choice is deliberate. Like most of you, we’re not inflation fans to begin with, but this unique design enables us to align inflation with the most synergetic action someone can take in the StablecoinOS, benefiting all its participants, so it makes this special type of inflation tolerable, if not even desirable. Let's unpack how it works.

### The auction: spike-and-decay pricing

Think of a Dutch auction, as used for [Balancer LBPs](https://docs.balancer.fi/concepts/explore-available-balancer-pools/liquidity-bootstrapping-pool/liquidity-bootstrapping-pool.html) or [in Maker/Sky for liquidations](https://developers.skyeco.com/protocol/vaults/collateral-liquidation/): the price starts high and drops until a buyer bites. Polaris’ conversion mechanism works similarly.

The conversion operates as a **continuous, permissionless auction**. Anyone can convert pETH to POLAR at any time, but whether it's profitable to do so depends on the current conversion price relative to POLAR's market price.

The mechanism uses a **spike-and-decay pricing model**:

1. The conversion price starts at some level and **continuously decays** over time. Think of it as a slow drip: the longer nobody converts, the cheaper the offered price becomes, making conversion progressively more attractive.  
2. When a conversion happens, the price **spikes upward**, proportionally to the fraction of the POLAR supply that was just inflated. A conversion that mints 1% of the existing POLAR supply causes a much larger spike than one minting 0.01%.  
3. After the spike, the decay resumes, and the price drifts back down until the next conversion.

This creates a natural rhythm. The price decays until an arbitrageur spots an opportunity: the conversion price has drifted below the market price of POLAR. They execute a conversion to capture the spread. The conversion spikes the price back up, eliminating the opportunity until the decay reopens it.

![Conversion price decaying over time and spiking upward after each pETH→POLAR conversion.](/infographics/spike-and-decay.png "Each conversion resets the opportunity before the POLAR price begins decaying again.")

**The spike is calculated against the POLAR supply, not the pETH supply**. This is a deliberate design choice: it directs conversions toward smaller, more frequent operations rather than large, supply-shocking events. A whale trying to convert a massive amount of pETH in one go faces rapidly diminishing returns as each conversion spikes the price against them. The mechanism naturally self-regulates toward steady, incremental minting.

*Note: in practice, conversions, similarly to USDp mintings and redemptions, will primarily be executed by arbitrage bots and MEV searchers, not by regular users. The spike-and-decay dynamics are tuned for this audience: fast, competitive and self-correcting.*

### What happens to the collected pETH

Submitting pETH through the conversion mechanism and having the Fee Router burn it at the floor has three consequences:

1. **The market price is pushed upward** (since pETH must be acquired to be burned, this is an arbitrage operation)  
2. **The floor price is pushed upward** (detailed explainer right below).  
3. **ETH is released from the bonding curve reserve.** The Fee Router's floor burn frees the ETH backing the collected pETH. 

The released ETH corresponds to the area under the bonding curve for the burned portion of supply. It's not a fixed amount: it's a function of the bonding curve's shape and the current supply. The more pETH that has been minted (higher supply, higher prices on the curve), the more ETH each unit of burned pETH releases.

Here's what matters: **the bonding curve's structural guarantees get better after every conversion**. The collateralization improves slightly, with the pETH market price rising from the pETH purchase by the arbitrageur performing the conversion, as well as the second ETH ⇒ pETH purchase from the released ETH. The floor price mechanism is preserved.

### The floor price only goes up

![pETH conversions ratcheting the bonding-curve floor upward through successive burns.](/infographics/floor-price-ratchet.png "Conversions can raise or preserve the pETH floor, but cannot lower it.")

This is where conversion gets genuinely elegant. Every conversion sends pETH to the Fee Router for a floor burn, reducing supply while slightly improving the reserve structure. The mathematical consequence is that the floor ratchets upward; market price remains market-dependent.

If all outstanding pETH were sold back to the bonding curve after a conversion event, the final exit price would be higher than before the conversion occurred. It's a direct consequence of reducing supply on a power-law curve.

Conversions are strictly one-way: pETH can be submitted for POLAR, but POLAR cannot be converted back to pETH. Once the Fee Router burns the collected pETH, the floor price can only increase or stay constant. It never decreases from pETH→POLAR conversion activity.

This creates a feedback loop that benefits the entire protocol:

* **pETH holders** see a higher floor, reducing their max drawdown  
* **CDP borrowers** see their collateral's value improve: self-recollateralizing loans become even safer  
* **Stability Pool depositors** benefit from a healthier system-wide collateralization ratio  
* **The protocol as a whole** becomes more resilient with every conversion

The [bonding curve article](/blog/bonding-curve/) covers the three fee streams that can raise pETH's floor: Bonding curve swap fees, Reserve Loan fees and pETH→POLAR conversions. Each collects pETH-denominated fees; the Fee Router performs the floor burn that raises the floor.

### Where does the released ETH go?

The ETH freed when the Fee Router burns conversion-collected pETH at the floor doesn't vanish. The router uses it to buy newly minted pETH for eligible pETH-side recipients. But for whom and how?

![pETH from a conversion entering the Fee Router, which burns it at the floor before released ETH is recycled into newly minted pETH.](/infographics/conversion-flow.png "The Fee Router burns conversion-collected pETH at the floor, then uses released ETH to buy newly minted pETH.")

The converter rebate is applied within the conversion parameters. The collected pETH then reaches the Fee Router, which burns it at the floor; released ETH not used by the rebate is used to buy newly minted pETH for distribution.

#### Converter Rebate

**The rebate is a stewardship-controlled dial between conversion volume and system yield**, adjustable only within predefined protocol boundaries. A lower rebate leaves more released ETH for the pETH-side distribution; a higher rebate makes conversion more attractive but leaves less for that distribution. No numeric upper bound is asserted here.

The total amount of ETH released from the bonding curve is unaffected by this split. The floor price impact is identical regardless of how the pETH is distributed afterward. **The rebate reshapes the distribution of value, not the underlying collateral dynamics.**

#### Fee Router

The Fee Router is a key component of Polaris, receiving pETH-denominated fees from Bonding curve swap fees, Reserve Loan fees and pETH→POLAR conversions. It burns collected pETH at the bonding-curve floor, which raises that floor and releases ETH, then uses the released ETH to buy newly minted pETH.

Stewardship can adjust eligible Flow recipients and weights within predefined protocol boundaries. This pETH-fee path is separate from pAsset minter interest, which goes to Stability Pools and their Earn Vault wrappers, with a share for vePOLAR.

## vePOLAR: locking and earning

POLAR on its own is a token. vePOLAR is that token put to work.

By locking POLAR as vePOLAR, holders gain two things: **yield and stewardship power**. The yield comes from protocol fees, specifically, a share of the interest rate paid by borrowing any pAsset.

The stewardship powers were [covered extensively in our previous article](/blog/stewardship-not-governance/#so-what-is-stewardship), but to recap: vePOLAR holders steward interest-rate splits, pETH→POLAR conversion parameters, faulty-oracle replacement, Flow-recipient whitelisting or removal and Flow-weight adjustments within predefined protocol boundaries. The core protocol remains immutable and untouchable.

What makes this design coherent is the alignment between conversion activity and vePOLAR value. More conversions mean:

* More pETH burned ⇒ higher floor price ⇒ healthier protocol  
* More ETH released by Fee Router burns ⇒ more pETH-side Flow capacity; pAsset minter interest separately supports Stability Pools, Earn Vaults and vePOLAR  
* More POLAR minted ⇒ more potential vePOLAR supply ⇒ more stewardship participation

The conversion mechanism creates a sustainable economic loop where minting the ecosystem token directly strengthens the core protocol. Compare that to the typical DeFi model where token emissions dilute holders while providing no structural benefit to the protocol itself.

## The dilution question

Every token emission is dilutive. We won't pretend otherwise. When new POLAR is minted through conversion, existing POLAR holders see their share of the total supply decrease. This is a real cost, and it deserves honest treatment.

But consider the full picture. Each conversion that dilutes POLAR holders simultaneously:

* Supplies pETH for the Fee Router to burn, raising the floor price  
* Releases ETH that the Fee Router recycles into newly minted pETH  
* Strengthens the protocol's collateralization

**The dilution is productive**. Every unit of dilution corresponds to a concrete improvement in the protocol's fundamentals. This is structurally different from emission token models like CRV, where token inflation is disconnected from any direct corresponding protocol benefit. 

Conversion parameters are confined within predefined protocol boundaries. vePOLAR stewards can adjust the conversion rate within those boundaries and **they can even set it to zero, disabling conversion entirely**; but they cannot move it beyond the protocol's predefined limits. This constrains POLAR issuance through conversion without relying on steward discretion. 

Still, thanks to the stewardship control on the Dutch auction parameters and rebate, the mechanism can be finetuned to best fit the current market conditions. For the founding team specifically, this means progressive dilution as a structural guarantee, not a promise. The faster Polaris grows, the more attractive conversions become, the more POLAR is minted and the more the team's initial share is diluted. We addressed this directly in [the stewardship article](/blog/stewardship-not-governance/): we will be more than happy with a smaller share of a bigger pie.

## What conversion doesn't do

Intellectual honesty requires naming what conversion can't solve:

* **Conversion doesn't create demand for POLAR out of thin air.** If nobody wants to hold vePOLAR (for yield or stewardship), the conversion arbitrage becomes less attractive. If the market price of POLAR is below the conversion price, then no conversions take place until the decay catches up with the market price. The mechanism assumes that vePOLAR will have genuine utility: a bet on the StablecoinOS ecosystem being valuable enough to steward, and the POLAR’s revenue streams being attractive.  
* **The spike-and-decay parameters matter.** Set them wrong and you get either too-frequent dilution (decay too fast) or stagnant conversion activity (decay too slow). These parameters are stewarded by vePOLAR within bounded ranges, which introduces a reflexivity: POLAR holders steward their own dilution rate. The bounds exist to prevent excessive inflation, and the lower bound is voluntarily 0 to enable vePOLAR holders to disable the mechanism altogether if they so choose.

## The bridge between pETH and POLAR

The conversion mechanism is a single primitive, but it carries the weight of Polaris' entire token design.

It answers "why does POLAR exist?" with a mechanism, not a promise: **POLAR exists because burning pETH to mint it is the most protocol-synergetic action possible**. It simultaneously raises the floor price, generates yield and creates the token that powers ecosystem growth. No other protocol we're aware of **ties its token's creation so directly to the strengthening of its core collateral**.

It also answers "what stops this from being extractive?" with structure: bounded parameters, immutable core contracts and progressive dilution that accelerates with protocol success.

*Editor's note, April 13, 2026: the earlier gauge and PolarEX incentive design was superseded by pETH and pAsset Flows. POLAR gauges are not part of the current design.*

The conversion mechanism remains the keystone: understand it, and the rest of Polaris' token design falls into place.

**The bonding curve makes pETH work. The CDP makes pAssets work. The conversion mechanism and POLAR make them work together.**

*This post is for informational purposes only and does not constitute financial, investment or legal advice, nor an offer or solicitation to purchase any token or financial instrument.*
