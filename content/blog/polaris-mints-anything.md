---
title: "CDPs Mint Dollars. Polaris Mints Anything"
description: "From Maker to Liquity, CDP models shaped DeFi lending. Polaris takes the blueprint further with pETH, self-adjusting rates and a factory for stablecoins pegged to anything."
date: "2026-02-02"
author: "Polaris Team"
authorId: "polaris"
topic: "StablecoinOS"
image: "/blog/polaris-mints-anything-cover.png"
coverAlt: "A constellation of pAssets orbiting Polaris, including USDp, GOLDp, pCHF and pETH."
---

The Collateralized Debt Position (CDP) model has become quite the DeFi staple. It was initially introduced by Maker with the very first version of DAI (now called SAI), which reached mainnet as early as late 2017 back when DeFi was not even called as such. Since the overall model and the very concept of DeFi was so new then, it took a couple of years for Maker to attract deposits in size: it crossed the $200 millions TVL mark about two years post launch.

**Protocol status:** Polaris is currently on the Sepolia public testnet; testnet assets have no monetary value, no production redemption, and no mainnet claim. Historical CDP results below belong to earlier protocols; Polaris-specific performance remains unproven in production.

But then, as things usually go in DeFi, the innovation picked up, and many twists and variants on the base MakerCDP model were experimented with. With the CDP model now less foreign to the average DeFi user, deposits started to show up much more quickly: Liquity v1 was released in April 2021 and reached $1B TVL in 10 days. The rest is history, and CDP protocols became quasi as familiar as money markets are to the average DeFi user.

With this article, we want to take a step back to reflect on the main evolution of CDP protocols, the strengths and weaknesses of the model and how Polaris innovates to build a next generation CDP due to some unique additions: the bonding curve and the StablecoinOS.

## What is a CDP?

From the end-user perspective, a CDP-based protocol enables borrowing using a collateral, just like a money market such as Aave; however, what is happening under the hood is completely different. Aave is like a borrower/lender matchmaking service, using pools as intermediaries to ensure constant availability. With a CDP system, **each borrower mints the stables he is borrowing**, he’s not borrowing stablecoins supplied by another user, he’s borrowing from the protocol directly. It’s like an infrastructure for everyone willing to become a **mini central-bank**: post collateral, for instance ETH ⇒ borrow+mint a stablecoin, such as DAI or LUSD.

This design has widely different tradeoffs compared to a money market: **each vault/trove (borrowing position) is individualized**, and there is no notion of utilization which impacts the borrowing interest. What connects the various users of a given CDP system is:

1. The stablecoin it issues and the state of its peg
2. System-wide parameters and their impact (e.g.Total Collateralization Ratio in Liquity v1, and the Recovery Mode which depends on it)

### CDP-based protocols: strengths and weaknesses

[CDP-based protocols](https://defillama.com/protocols/cdp) remain widely popular up to this day, represented by protocols such as Maker (Sky), Liquity, crvUSD and more. At a high level, all share a similar set of strengths and weaknesses, though the specifics of each design mitigate or amplify them differently.

| Main Strengths | Main Weaknesses |
| ----- | ----- |
| **Trustlessness**: CDP logic can be fully enforced onchain by smart contracts, without requiring any intermediaries | **Liquidation Risk**: If the collateral value drops below a required threshold (e.g., 150%), the CDP may be liquidated, meaning the system sells the collateral to cover the debt, often at a loss for the user. |
| **Transparency**: collateral ratio, liquidation logic and system collateralization status are all visible onchain and available for anyone to audit | **Market Volatility**: Sudden, sharp drops in the price of the underlying collateral asset (e.g. ETH) can trigger mass liquidations, potentially leading to instability in the stablecoin's peg. |
| **Demonstrated stability**: CDPs-based models have demonstrated their capacity to keep their stablecoins at peg in all types of market conditions over \~ 8 years of history. | **Smart Contract Risk**: Despite auditing, bugs or vulnerabilities in the underlying smart contract code can lead to a total loss of funds. |
| **Optionality**: borrowers obtain instant liquidity from their assets without needing to sell them | **Oracle Risk**: Oracles are critical components of most CDP-based protocols, and their failure can have severe consequences |
| **Debt-asset agnostic**: while the borrowed asset is usually the dollar, it can be anything, and it’s uncorrelated with the collateral choice | **Capital Inefficiency**: To prevent liquidation, users must often maintain high collateralization ratios (over-collateralization), which means a share of the deposited collateral is unproductive. |

## Polaris’ unique implementation of a CDP system

Polaris' unique additions reinforce the core strengths of the CDP system while dampening its weaknesses. We will consider the main ones below:

### pETH: The Key to Greater Capital Efficiency

**Polaris is free of any external dependencies which would limit its scaling capabilities**, and that is why it will not accept staked ETH tokens like wstETH as collateral. Instead, it uses pETH, obtained by depositing ETH into a bonding curve. This key difference enables greater capital efficiency, as pETH has an ever-rising rising price floor against ETH.

pETH deployed as collateral in a borrowing position can also be eligible for the pETH-side Flow. Bonding curve swap fees, Reserve Loan fees and pETH→POLAR conversions collect pETH; the Fee Router burns it at the floor, releases ETH and buys newly minted pETH for eligible recipients. This is separate from pAsset minter interest flowing to Stability Pools / Earn Vaults and vePOLAR. Overall, that means that:

1. pETH is an ETH-proxy, with a rising price floor against ETH  
2. pETH is yield bearing

![ETH deposits minting pETH along the rising Polaris bonding curve.](/infographics/polaris-bonding-curve.png "The bonding curve turns ETH deposits into pETH with a rising floor price.")

Altogether, that makes **pETH an attractive token on its own**, even if not mobilized as collateral within Polaris: pETH is a standalone product that will deliver **risk-adjusted returns superior to staked ETH**. And pETH is also a key component of the Polaris CDP, its growth will stimulate the growth of the whole protocol and ecosystem.

### Increased Peg Stability thanks to Minting

**The addition of the bonding curve also enables greater peg stability**. While depegging downwards is the most problematic situation in term of user sentiment, it has been credibly solved already with mechanisms such as the redemption used in Liquity v1 & v2. The LUSD/BOLD stablecoin can be redeemed for $1 worth of collateral (- fees), creating a price floor for the stablecoin through arbitrages: 

If the stablecoin was to be temporarily priced at say $0.98 by the markets, arbitrageurs flock in as the redemption becomes a profitable operation. They buy LUSD at $0.98 on the market ⇒ redeem for $1-fee of collateral ⇒ sell collateral ⇒ close arb loop. 

This arbitrage creates a **positive price pressure quickly restoring the stablecoin's peg**. Polaris uses a similar redemption mechanism, with a few twists to make it fairer and less traumatic for the borrowers: we will cover them in due time.

**The depeg upward situation is potentially more problematic**, as this is what forced Maker to adopt the USDC-PSM, erasing any pretense of trustlessness or censorship-resistance. It also affected Liquity v1 adversely, with LUSD sustaining a premium for more than a year (May 2022 \- June 2023). An upward depeg creates uncertainty with the borrowers who are not keeping exposure in the borrowed stablecoin: they might sell the stablecoin at $1.02 today, only to find it at $1.04 on the markets later, on the day they want to repay. It effectively creates an additional and unpredictable borrowing cost.

To solve this, Polaris uses a new mechanism we call “minting” which can be pictured as the inverse of a redemption:

- With redemptions, arbitrageurs burn USDp (=repay debt) to obtain pETH (from users CDPs).  
- With mintings, arbitrageurs exchange pETH (added to troves collateral) to obtain USDp (minted on users CDPs).

This new mechanism creates an arbitrage flow in upward-depeg scenario as strong as the redemptions are in downward-depeg situations, ensuring USDp remain perfectly balanced at all times. **Minting is made possible by the existence of the bonding curve**: yet another one of its many benefits\!

### Autonomous Market-Aware Interest Rates

The interest rate calculation is a key point of tension and risks for CDP models. Some never tried to solve the problem: Maker, 8 years in operations, is still using governance-defined interest rates leading to wild rates spikes, unpredictability for the borrowers, mismatch with market conditions and governance bloat. Others, like Liquity v1 had no interest rate to begin with (only an initiation fee), but it led to sustained downward pressure on the LUSD supply as the reference earning rate (T-bill rate) increased. Liquity v2 uses user-defined interest rates, which solves some key issues, but generates another: the added complexity is pushed onto the user, many of which rely on interest rate managers charging additional fees.

**Polaris is internalizing the learnings from all these systems and elegantly solving the problem once and for all with a fully autonomous market-aware interest rate**. How? The simple way would be with a USDp price oracle. The interest rate can then be adjusted upward if USDp\<$1 (⇒ increased pressure to repay debt) or downward if USDp\>$1 (⇒ increased incentive to borrow). But that would add an avoidable external dependency, so it’s a no-go.

But remember the bonding curve, which enables the minting mechanism? And that we also have redemptions? Now the equation is simple:

1. Redemption is profitable when USDp\<$1 ⇒ a spike in redemption volume is a proxy signal for a downward depeg  
2. Minting is profitable when USDp\>$1 ⇒ a spike in minting volume is a proxy signal for an upward depeg

![Redemption and minting arbitrage flows pushing USDp back toward its peg.](/infographics/peg-stability.png "Redemptions counter downward pressure while minting counters upward pressure.")

Using these signals, the system can be aware of the peg situation of USDp, without needing access to its price feed. And there you have it, the “USDp price oracle”, except it doesn’t need ChainLink or any other provider; it elegantly uses the information already available in the system. 

*Please note that we are talking about how the system is aware of USDp price/peg status here, not how the price of ETH is fetched.*

The above works in tandem with the usual, slower, native repegging mechanisms stemming from the CDP model:

- If USDp is under peg, existing borrowers who sold their USDp might consider repaying their debt with a discount: buy USDp off market ⇒ burn it to repay debt.  
- If USDp is over peg, existing borrowers with available capacity / new borrowers might consider borrowing more USDp and selling it to secure the profits. 

Enough with the bonding curve for today, we will deep dive into it soon. Let’s switch the focus to the bigger picture with the StablecoinOS:

## One Collateral, All Kinds of Debt Assets

So far, we’ve been working with examples that are one step away from reality: we considered only USDp. Yet **Polaris is less a CDP-protocol than a CDP protocols factory**, all neatly integrated within the broader ecosystem, with every instance sharing the same pETH collateral minted against the same bonding curve: 

![Multiple pAssets sharing the same pETH collateral through StablecoinOS.](/infographics/stablecoin-OS.png "StablecoinOS uses one pETH collateral base for many debt assets.")

In that sense, **Polaris is designed to make full use of one of the key benefits of CDP models: they can produce assets pegged to virtually anything**, assuming their interest flows can support assets with low or negative effective borrowing costs such as gold. USDp and GOLDp are the initial examples; future pAssets remain prospective.

![Concept icon for pBigMac, a hypothetical Big Mac Index token.](/components/pbigmac-icon.png "pBigMac illustrates that StablecoinOS debt assets need not track fiat currencies.")

**We aren't limited to fiat currencies** either, as GOLDp shows: pSilver, pCopper and pUranium are conceptually possible if suitable oracle and market infrastructure exists. We can get even wilder\! Remember: CDP models are debt-asset agnostic and Polaris can handle varied interest flows ⇒ **even a pBigMac**, tracking the price of a Big Mac ([Big Mac Index](https://en.wikipedia.org/wiki/Big_Mac_Index)), is within the design space.

The diversification of debt assets against the same pETH collateral also has benefits beyond increasing the scope Polaris can cover. Consider a future StablecoinOS with USDp, pCHF and GOLDp. On a severe gold-volatility day, the GOLDp instance might see a liquidation spike while pCHF and USDp move less. Each pAsset has its own Stability Pool NFT positions and corresponding ERC-4626 Earn Vault wrapper, while all instances share pETH collateral.

This is the **first layer of what we call the StablecoinOS: many stables sharing the same collateral, each running their dedicated instance**. The second layer is the pETH and pAsset Flow system, with recipient whitelisting, removal and weight adjustments bounded under vePOLAR stewardship.

*This post is for informational purposes only and does not constitute financial, investment or legal advice, nor an offer or solicitation to purchase any token or financial instrument.*
