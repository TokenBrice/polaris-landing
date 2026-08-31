---
title: "GOLDp: Finishing What DigixDAO Started"
description: "How GOLDp breaks the XAUT/PAXG duopoly without touching a single gold bar."
date: "2026-02-24"
author: "Polaris Team"
authorId: "polaris"
topic: "pAssets"
image: "/blog/pgold-finishing-what-digixdao-started-cover.png"
coverAlt: "Physical gold and centralized gold tokens lead through a broken duopoly to the GOLDp token."
---

Gold onchain, and as decentralized as it can be\! This quest is nothing new, it’s even one of the original ones with DigixDAO, a fundamental part of Ethereum’s story: it was **the first major project to use an ICO to launch a DAO**, and fueled the dreams of many back in 2016\. The goal was ambitious: to run an asset tokenization business, and gold was of course a prime target with DGX, the Digix Gold Token. The original plan failed to materialize, and unlike some other DAOs facing similar predicaments, the DigixDAO acknowledged it and took action with the [”Ragnarok”](https://medium.com/digix/digixdaos-dissolution-655be3110196) dissolution.

**Protocol status:** Polaris is currently on the Sepolia public testnet; testnet assets have no monetary value, no production redemption, and no mainnet claim. GOLDp's economics below are design claims and forward-looking use cases, not realized production results.

Just like anywhere else, crypto and DeFi history often comes full circle: with ten years of development of both the chain and application layer since DGX, **Ethereum is now getting ready to welcome a decentralized Go(l)d again**. Today, we’re telling you the history in the making with GOLDp.

## Why GOLDp?

Gold has been attracting a lot of attention lately, with the price of an ounce (\~31.1g) rising from \~$3000 a year ago to around $5000 now. As with all desirable assets, onchain representations of it have shown strong growth as well. Yet, similarly to USD stablecoins, the current options are far from ideal, worse even than with USD as **there are currently no decentralized gold stablecoins available**. 

### A centralized duopoly

The gold stablecoin market is mostly a duopoly. Indeed, the market is currently serviced by two centralized gold-tracking stablecoins: [XAUT (Tether)](https://gold.tether.to/) and [PAXG (Paxos)](https://www.paxos.com/pax-gold). They are very similar to their $-counterparts (USDT and USDP), and use an almost identical infrastructure, only adapted to the specificities of gold (physical redemption). Together, they amount to \~$5B of market capitalization, nearly equal in market cap, with PAXG behind but catching up rapidly.

Both companies stress the huge benefits of having onchain gold: it provides direct exposure to a neutral monetary asset, and allows holders to avoid the shortcomings of physical gold, such as custody fees. Both assets are redeemable for the underlying physical gold, only after a demanding KYC procedure, and with size requirements and fees (XAUT \= 0.25%). The required size is one full gold bar for XAUT, which is 430 XAUT, approximately $2.1M, while PAXG’s documentation is less precise. The redemptions of such assets are usually performed by middlemen or high-net-worth individuals.

### Ripe for a decentralized challenger

Centralized gold stablecoins come with heavy constraints, mostly stemming from the physical management of gold reserves: a synthetic asset tracking gold would deliver the core functionality users are looking for, without having to bear the cumbersome consequences of management and physical redemptions. Enter GOLDp.

GOLDp, just like USDp, needs no trust placed in a counterparty, and makes no compromises. In the shipped testnet design, it is backed by pETH and designed to be redeemable for that collateral without KYC or size requirements: it offers exposure to the price of 1 ounce of gold, onchain, with no intermediaries other than the Polaris protocol itself.

![Comparison of GOLDp with XAUT and PAXG across collateral, redemption, fees, decentralization and trust.](/infographics/pgold-vs-centralized-gold.png "GOLDp replaces physical custody and issuer controls with pETH collateral and permissionless redemption.")

**Diagram summary.** GOLDp uses onchain pETH collateral and permissionless redemption, while XAUT and PAXG depend on physical custody, issuer controls, KYC, minimums and redemption fees.

While both centralized gold stablecoins and GOLDp enable gold-price exposure, they are fundamentally and structurally different products, and GOLDp features unique trustless properties making it more desirable for retail long-term holding, but also for other protocols to build on top. GOLDp uses the same CDP infrastructure as USDp (covered in previous articles); this piece focuses on what makes it unique.

## Does borrowing GOLDp mean shorting gold?

A common misconception about using a CDP model to output a gold-tracking debt asset like GOLDp is expressed in the question above: it is often believed that borrowing an asset is the equivalent of shorting it. And the belief is not too far from the truth, which is probably what makes it so sticky: let’s settle it with a practical situation.

You supply ETH on Polaris, which is swapped to pETH, post pETH as collateral in a trove and borrow 1 GOLDp. At this stage, you have a debt of 1 GOLDp, and you own 1 GOLDp in your wallet: your exposure is exactly neutral. The position turns into a short gold position if and only if you sell the GOLDp for a non gold-tracking asset: for instance, if you swap GOLDp for pETH to loop the position.

**What can turn the position into a short is what you do with the borrowed asset**: if you keep it as GOLDp, or another gold-tracking asset, your position will not be short. So the question, for those not looking to short, turns into what to do with GOLDp while keeping the price exposure?

The Stability Pool is the first shipped testnet option we have covered. Future LP positions could add other venues; GOLDp/USDp, GOLDp/XAUT and GOLDp/PAXG are intended pairings rather than existing production liquidity.

![Borrowed GOLDp staying gold-neutral when held or LPed, and becoming a short only when sold.](/infographics/pgold-borrowing-not-shorting.png "Borrowing GOLDp does not create a short until the borrowed asset is sold.")

Thus, all market sentiments on gold’s future price can be expressed with GOLDp:

1. Long Gold: buy GOLDp and LP (preferably in a gold-correlated pair)  
2. Short Gold \+ long ETH: post pETH collateral, borrow GOLDp and sell it or loop the position  
3. Short ETH \+ long gold ⇒ buy GOLDp and supply to the Stability Pool  
4. Neutral gold price, long volume: borrow GOLDp ⇒ supply gold-correlated LPs 

## Why borrow GOLDp?

With the borrowing ≠ shorting misconception cleared up, we can move on to the next one: why borrow gold, even if you’re not necessarily shorting it?

The answer here is found in the very design of the Polaris CDP model, which incentivizes borrowing, and can even support effective negative interest rates in market conditions that demand it. Considering the strong innate demand for holding gold, and the comparatively lower appetite to borrow it, we anticipate that GOLDp will be the perfect asset to put Polaris’ flexibility to work.

Indeed, on Polaris, borrowers pay an interest rate, as is usually the case with lending protocols. What sets Polaris apart is the separate pETH-side Flow funded by Bonding curve swap fees, Reserve Loan fees and pETH→POLAR conversions. The Fee Router burns those collected pETH fees at the floor, then uses released ETH to buy newly minted pETH for eligible recipients. If those incentives exceed borrower interest, the effective borrowing cost can become negative by design; that outcome is neither guaranteed nor demonstrated in production.

Cheap, or even subsidized, borrowing is only half the story. The million USDp question is: once you've minted GOLDp, where does it go to work?

## GOLDp in DeFi

The GOLDp Stability Pool is designed to create **a gold-denominated position that receives minter interest and can acquire pETH through liquidations at a discount**. Depositing GOLDp creates an NFT position; the separate ERC-4626 Earn Vault wraps it as the ERC-20 token sGOLDp. This is a testnet design property, not an observed production yield or a promise of demand. Future GOLDp liquidity pools could offer another risk-bearing venue for holders.

Beyond the Polaris ecosystem, GOLDp will be composable, and you can expect similar products to the ones already discussed for USDp:

- Yearn/Fusion/Other vaults to maintain GOLDp exposure while supplying the Stability Pool  
- Pendle integration on such vaults  
- Advanced tooling/automation to manage GOLDp borrowing positions with DeFiSaver or others

As it grows, more use cases can be envisioned, even its use as collateral in a CDP model to back a stablecoin, which would be the **first trustless fully redeemable gold-backed dollar-pegged stablecoin ever seen onchain**, quite the compelling headline.

## The Gold Standard, Rebuilt

Ten years after DigixDAO dared to imagine tokenized gold on Ethereum, the infrastructure has caught up enough to test the ambition. GOLDp doesn't need vaults in Singapore or redemption queues. It uses a price feed, pETH collateral and the Polaris CDP mechanics now available on Sepolia; those Polaris contracts are not yet battle-tested on mainnet.

For holders, it's the simplest path to decentralized gold exposure. Borrowers get one of the most capital-efficient ways to gain that exposure, thanks to Polaris' incentive structure. And builders get a composable primitive that opens entirely new product categories.

Gold has been money for five thousand years: GOLDp makes it programmable money, with no permission required.

*This post is for informational purposes only and does not constitute financial, investment or legal advice, nor an offer or solicitation to purchase any token or financial instrument.*
