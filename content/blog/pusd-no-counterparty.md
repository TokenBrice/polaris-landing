---
title: "USDp: No Counterparty, Designed Without a Ceiling"
description: "How USDp is designed for counterparty-free yield that scales with protocol adoption, and the ecosystem taking shape around it."
date: "2026-02-18"
author: "Polaris Team"
authorId: "polaris"
topic: "USDp"
image: "/blog/pusd-no-counterparty-cover.png"
coverAlt: "A dollar symbol centered in the Polaris star above the words No Counterparty, Designed Without a Ceiling."
---

Stablecoin yield today is largely borrowed from offchain sources: T-bills, CEX lending, custodial strategies. That means counterparty risk, opaque mechanics and yields that don't scale with onchain activity. USDp is built differently.

**Protocol status:** Polaris is currently on the Sepolia public testnet; testnet assets have no monetary value, no production redemption, and no mainnet claim. The mechanisms below describe the shipped testnet design and its intended economics, not realized mainnet performance.

This article offers a deep dive into USDp's yield mechanics: where the yield comes from, why it scales with adoption and how the emerging ecosystem multiplies the opportunities available to holders. Let’s get right to it\!

## What sets USDp apart?

USDp is free of counterparty dependency, an extremely rare feature for a stablecoin, since only two others achieve it: LUSD and BOLD. Counterparty risk is not to be underestimated: it can result in partial to total loss of funds for holders, and its occurrence rate is sizable, although hard to assess. Some examples from DeFi history: 

- March 2023 SVB failing ⇒ USDC depegged \~8% for a whole weekend  
- There are countless examples of CEX failure, for various reasons: QuadrigaCX, FTX, BlockFi, etc.  
- Custodial counterparty failure affecting protocols: Ronin Bridge (March 2022), Multichain (July 2023), etc.

While [counterparty risk](https://tokenbrice.xyz/why-polaris/) and [peg stability](/blog/polaris-mints-anything/#increased-peg-stability-thanks-to-minting) are detailed elsewhere, we can now focus on our topic of the day: USDp’s yield.

<span id="pusd-self-scaling-yield"></span>

## USDp self-scaling yield

USDp uses a Stability Pool, which shares some similarities with Liquity’s model, but with key differences as well. Supplying USDp creates an NFT position in the Stability Pool contract. The separate Earn Vault wraps that position as the ERC-4626 ERC-20 token sUSDp. We will unpack the base layer first, starting with the billion USDp question…

### Where does the yield come from?

The main source of yield for USDp is the primary interest rate paid by borrowers, a share of which is redirected to Stability Pool depositors. Functionally, the Stability Pool is a reserve of liquidity for the Polaris CDP protocol, enabling the timely processing of liquidations, since the entity triggering liquidations does not need to supply capital as is usually the case in other models.

The Stability Pool serves as the primary yield venue for USDp, delivering two uncorrelated sources of returns:

1. **USDp yield, regular and non-spiky**: Stability Pool depositors earn a share of the interest rate charged on the CDP loans, paid continuously (in USDp).  
2. **pETH liquidation gains**: Stability Pool depositors also earn gains from liquidations, in pETH. This one is not strictly a “yield” per se, as the capital is actively deployed, it’s more of a favorable conversion of the deposited USDp to pETH, as the exchange happens when liquidations are triggered. Liquidations reliably result in a net gain for depositors due to the liquidation penalty: the value of the pETH received exceeds that of the USDp burned.

As you can see, the yield is directly linked to activity on the CDP protocol and independent of external sources. That makes scale-independent sourcing a design property: whether USDp supply is in the millions or billions, borrower interest remains tied to protocol usage. It is not a guarantee of any realized rate, demand level or mainnet performance.

With the Stability Pool now properly introduced, we can go back to the overall system diagram presented before to better understand how it fits within the whole CDP protocol:

![ETH becoming pETH collateral for USDp CDPs, with interest and liquidation gains flowing to the Stability Pool.](/infographics/stability-pool.png "The Stability Pool combines borrower interest with discounted pETH from liquidations.")

The Stability Pool is a core part of the CDP protocol(s): each CDP instance outputting a different debt asset (GOLDp, pCHF, etc.) has its own. It is the base yield venue for pAssets; each corresponding Earn Vault provides the tokenized ERC-4626 layer on top.

## What if I don’t want pETH exposure?

We find your lack of faith disturbing, but we understand and don’t blame you. The sUSDp Earn Vault wraps a Stability Pool deposit and can add logic that promptly converts liquidation-obtained pETH back to USDp, minimizing price exposure for vault depositors.

So from a depositor perspective it will be the same as a pure USDp exposure, in a similar fashion to what [yBOLD (Yearn)](https://docs.yearn.fi/getting-started/products/yvaults/yBold) and [sBOLD (K3)](https://www.liquity.org/blog/sbold---the-on-chain-defi-savings-account) deliver on top of Liquity’s v2 BOLD Stability Pool.

The Earn Vault's ERC-4626 interface enables a further layer of composability for USDp that is not possible at the base Stability Pool layer. Most notable is the potential integration of sUSDp into yield-tokenization solutions such as Pendle, detailed below. First, let’s deep dive into the interest-rate model, another key component of USDp earning potential.

### USDp’s Interest Rate Edge

pETH is compelling on its own, but even more so **when used as collateral in a Polaris CDP**. Its **ever-rising floor translates into** **self-recollateralizing loans for borrowers**, and there is more. Once mobilized as collateral, **pETH also earns a yield**, stemming from the release of ETH from the bonding curve when a pETH burn occurs, weighted by the amount borrowed.

Because of this double earning potential, our simulations suggest that borrowers on Polaris would be  willing to pay, on average, higher interest rates than on other venues: their net effective costs still remain lower, once the collateral yield component is factored in.

**For USDp holders depositing in the Stability Pool, this translates into a higher base earning rate than the average market benchmark**, without even factoring in the gains from liquidations.

The share of the interest rate paid out to Stability Pool depositors is stewarded. vePOLAR defines it within two hardcoded bounds:

1. A minimal value, to ensure the Stability Pool is sufficiently supplied at all times, so that the protocol can still process liquidations even in adverse market conditions.  
2. A maximal value, to ensure the Stability Pool does not capture a disproportionate amount of the USDp supply, and to enable USDp to have a rich network of integrations in DeFi.

With the interest rate model now covered, let's look at the broader ecosystem amplifying USDp's earning potential.

## USDp ecosystem

### USDp on Pendle

*Note 1 \- a primer on Pendle: Pendle takes a yield-bearing token and splits it into two novel primitives: a Principal Token (PT), representing the principal, and a Yield Token (YT) representing the yield collected over the given duration. Pendle's architecture is designed to support any token following [the tokenized vault standard, ERC-4626](https://ethereum.org/developers/docs/standards/tokens/erc-4626/).* 

*Note 2 \- USDp deposits in the Stability Pool are NFT positions, not ERC-20 tokens. The sUSDp Earn Vault is the canonical ERC-4626 ERC-20 wrapper over those positions, and it is the layer a Pendle-style integration can tokenize.*  

**sUSDp is prime Pendle material** because the wrapped Stability Pool position combines a steadier component from borrower interest with spiky, volatile liquidation gains. That volatility creates an interesting dynamic for a future Pendle market; picture, for instance, the following scenario:

ETH’s price shows signs of weakness, savvy users are anticipating increased liquidations. Their thesis is validated by observing a downtrend in the protocol’s Total Collateralization Ratio. They can express that thesis by buying the Yield Token for sUSDp, whose value would respond if liquidation gains increase the Earn Vault's return.

![USDp moving through the Stability Pool and the sUSDp Earn Vault before Pendle splits it into principal and yield tokens.](/infographics/sp-yield-stack.png "The USDp yield stack turns Stability Pool returns into composable principal and yield positions.")

Such a Pendle sUSDp integration would create a market for liquidation speculation: a novel DeFi primitive enabled by USDp's dual-return structure and still subject to integration and market risk.

All the necessary efforts are already underway to ensure a timely addition of relevant USDp vaults to Pendle and other yield tokenization solutions such as Spectra when relevant.

### USDp Liquidity Pools

Another reliable way to earn yield on USDp will of course be providing liquidity. On top of the external sources (Uniswap, Curve, etc.) that will likely be quick to appear, the StablecoinOS also incorporates its own DEX, PolarEX, which will be detailed in future content.

As the StablecoinOS develops, **USDp will also be used as the base pairing asset for all pAssets**, offering a range of Forex-correlated yield-earning opportunities to USDp liquidity providers looking to diversify their exposure.

The USDp ecosystem is being developed, and we focused here on the headliners only. Several future deployment paths may be explored, but the protocol currently operates only on Sepolia; no production mainnet or L2 availability is implied.

## Scalable yield is owned, not rented

USDp's yield isn't designed to be subsidized, bridged in or governance-voted; it emerges from the protocol's own activity. More borrowing can mean more interest flowing to Stability Pool depositors, while more volatility can mean more liquidation gains. Both depend on actual testnet and, eventually, production usage.

That self-reinforcing loop is what makes USDp's intended scaling story fundamentally different from stablecoins that rely on offchain yield sources destined to compress or disappear. Since GOLDp has been a top topic of interest in the community, our next article will give it the spotlight; but everything explained here about the Stability Pool and Earn Vault layers applies to all pAssets built on the Polaris CDP.

*This post is for informational purposes only and does not constitute financial, investment or legal advice, nor an offer or solicitation to purchase any token or financial instrument.*
