import { createPublicClient, createWalletClient, Hex, http, parseEther, parseUnits } from "viem"
import { Account, privateKeyToAccount } from "viem/accounts"
import { DopplerFactory, DynamicAuctionBuilder, SupportedChainId } from "@whetstone-research/doppler-sdk"
import dotenv from "dotenv"
import { base } from "viem/chains"

function buildAuctionParams(
  userAccount: Account,
  chainId: SupportedChainId
) {
  const numeraire = "0x119a88cAAD38D3B61BeCf997A87df7a398A9D20f"
  const numeraireDecimals = 6
  const tickSpacing = 30
  const startTick = 318990
  const endTick = 329310

  const duration = 604800//((30 * DAY_SECONDS) / 30) * 7
  const epochLength = 10080//((0.5 * DAY_SECONDS) / 30) * 7

  const gamma = 1260

  const builder = new DynamicAuctionBuilder(chainId)
    .tokenConfig({ name: "TEST", symbol: "TEST", tokenURI: "", yearlyMintRate: 0n })
    .saleConfig({
      initialSupply: parseEther("90000000"),
      numTokensToSell: parseEther("64000000"),
      numeraire
    })
    .poolConfig({ fee: 3000, tickSpacing })
    .auctionByTicks({
      startTick,
      endTick,
      minProceeds: parseUnits("0", numeraireDecimals),
      maxProceeds: parseUnits("800000", numeraireDecimals),
      duration,
      epochLength,
      numPdSlugs: 15,
      gamma
    })
    .withMigration({
      type: "uniswapV2"
    })
    .withUserAddress(userAccount.address)
    .withIntegrator(userAccount.address)
    .withGovernance({ type: "default" })

  return builder.build()
}

dotenv.config()

const PRIVATE_KEY = process.env.PRIVATE_KEY as Hex

const account = privateKeyToAccount(PRIVATE_KEY)

const chain = base

const publicClient = createPublicClient({
  chain,
  transport: http()
})

const walletClient = createWalletClient({
  chain,
  transport: http(),
  account
})

const factory = new DopplerFactory(publicClient, walletClient as any, chain.id)

const createParams = await buildAuctionParams(account, chain.id)
const result = await factory.createDynamicAuction(createParams)

console.log("txHash", result.transactionHash)
console.log("hookAddress", result.hookAddress)
console.log("tokenAddress", result.tokenAddress)
