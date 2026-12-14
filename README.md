# check-bep20-token-typescript

Read-only TypeScript scripts with [viem](https://viem.sh) that report what a BEP20 token's code lets its owner do on BNB Smart Chain mainnet. Give `check.ts` one token address and it prints who the owner is (a wallet, a contract or the zero address), whether the token is an EIP-1967 proxy and who its admin is, and which owner functions sit in the bytecode: mint, fee setters, blacklist, pause, max-tx and trading switches, and the SafeMoon-style `lock()` / `unlock()` trick that makes a token look renounced while the old owner can come back.

Read only. It never signs or sends a transaction and needs no keys, no wallet and no BNB. It only uses `eth_call`, `eth_getCode` and `eth_getStorageAt`.

Step-by-step tutorial: [Renounced does not mean powerless: reading a BEP20 token's owner functions with viem](https://dev.to/sankettt/renounced-does-not-mean-powerless-reading-a-bep20-tokens-owner-functions-with-viem-g22) (dev.to)

It finds **capabilities, not intent**. A token with `mint` can be perfectly fine (CAKE's owner is a contract). Nothing here is a buy or sell signal.

## What it handles

- **Both owner getters.** `owner()` and `getOwner()` are read in one `multicall` with `allowFailure: true`, so a token without them (WBNB) prints `reverted` instead of crashing. Each owner is then checked with `getCode`: no code means a plain wallet (EOA), code means a contract.
- **Proxies.** The three EIP-1967 slots (implementation, beacon, admin) are read with `getStorageAt`. For a proxy, the bytecode scan runs on the implementation, while state (fee values, timers) is read from the token address, where the storage lives. The admin's own `owner()` is tried too.
- **A real opcode walk.** The scanner steps through the bytecode one opcode at a time, skips PUSH1 to PUSH32 data and the Solidity CBOR metadata, and collects PUSH4 operands. It does not regex the hex string.
- **Computed selectors.** All 27 signatures are hashed with `toFunctionSelector`, and 17 of them are cross-checked against selectors verified by hand in the OpenChain signature database.
- **The lock trick.** When `geUnlockTime()` (the typo is in the original SafeMoon source) is in the bytecode, its value is read and printed as a date. `_taxFee()` and `_liquidityFee()` are read when the token exposes them.
- **A fixed RPC.** viem's `bsc` chain defaults to a third-party RPC, so the client names BNB Chain's own public endpoint, or yours through `BSC_RPC_URL`.

## Requirements

- Node.js 18 or newer (tested on Node 24.22.3)
- npm

## Install

```bash
npm install
```

npm 11 may warn that esbuild's install script is not covered by `allowScripts`. The scripts run fine without it.

## Run

```bash
npx tsx src/check.ts <token address>
```

Examples:

```bash
npx tsx src/check.ts 0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82   # CAKE: owner is a contract, has mint
npx tsx src/check.ts 0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d   # Binance-Peg USDC: an EIP-1967 proxy
npx tsx src/check.ts 0x8076C74C5e3F5852037F31Ff0093Eeb8c8ADd8D3   # original SafeMoon: the lock() trick
```

`npm run check -- <address>` does the same.

Output for the original SafeMoon (14 December 2026):

```text
token 0x8076C74C5e3F5852037F31Ff0093Eeb8c8ADd8D3 on BNB Smart Chain (chain id 56)

[basics]
  name:        SafeMoon
  symbol:      SAFEMOON
  decimals:    9
  totalSupply: 1000000000000000
  owner()      0x0dA844E89760C95Cde3f7cf6df1e76182ffDe66D -> EOA (wallet, no code)
  getOwner()   reverted

[proxy]
  EIP-1967 slots empty (not an EIP-1967 proxy; other proxy layouts are not checked)

[bytecode scan]
  ownership  owner(), renounceOwnership(), transferOwnership(address)
  mint       none
  fees       setTaxFeePercent(uint256), setLiquidityFeePercent(uint256), excludeFromFee(address)
  blacklist  none
  pause      none
  limits     setMaxTxPercent(uint256)
  lock-trick lock(uint256), unlock(), geUnlockTime()
  geUnlockTime() = 0 (lock() never called)
  _taxFee() = 1
  _liquidityFee() = 99

capabilities found: 8 (this is not a verdict)
```

This SafeMoon contract is not renounced (its owner is a wallet, and `lock()` was never called), but the lock functions are in its deployed bytecode and the scan finds them. The capability count skips read-only getters such as `owner()` and `paused()`.

### Step-by-step scripts

These follow the article's steps and loop over the demo tokens in `src/tokens.ts` (CAKE, BSC-USD, WBNB, USDC, SafeMoon):

| Command | What it prints |
|---|---|
| `npm run selectors` | every signature with its computed selector, then the cross-check |
| `npm run basics` | name, symbol, decimals, supply, owner and owner type |
| `npm run proxy` | the three EIP-1967 slots |
| `npm run scan` | the grouped bytecode report (scans the implementation for proxies) |
| `npm run mistakes` | two common mistakes and what they look like |
| `npm run check -- <address>` | everything for one address |
| `npm run source -- <address>` | optional: verified source via Etherscan API V2 (needs `ETHERSCAN_API_KEY`) |

`npm run typecheck` checks the types.

## RPC and config

Both variables are optional. The scripts read them from the environment; they do not load a `.env` file. See `.env.example`.

- `BSC_RPC_URL`: your own BNB Smart Chain RPC. Default `https://bsc-dataseed.bnbchain.org`. As of December 2026, BNB Chain's public endpoints allow 10K requests per 5 minutes and do not serve `eth_getLogs`, which is why these scripts never read event history.
- `ETHERSCAN_API_KEY`: only for `src/05-source.ts`. As of December 2026, Etherscan lists BNB Smart Chain (chain id 56) as paid tier, but the source code and ABI endpoints work on the free plan.

```bash
BSC_RPC_URL=https://your-rpc.example.com npx tsx src/check.ts <address>
```

Never commit a real RPC URL that contains an API key.

`npm run source -- 0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d` with a free key (USDC, 2026-12-14):

```text
address:        0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d
ContractName:   BEP20UpgradeableProxy
verified:       yes
Proxy:          1
Implementation: 0xba5fe23f8a3a24bed3236f05f2fcf35fd0bf0b5c
```

Without a key it prints `ETHERSCAN_API_KEY is not set: skipping the verified-source check.` and exits cleanly.

## Limits

- A selector scan only finds functions by their exact signature. A renamed function (`mount` instead of `mint`) is missed.
- A selector in the bytecode can also come from a call the token makes to another contract. Hits are not confirmed by calling them.
- A function stays in the bytecode after ownership is renounced; `onlyOwner` just blocks every caller.
- Only EIP-1967 proxy slots are read. Other proxy layouts are not detected.
- None of this proves a token can be sold.

## Versions

Pinned exactly in `package.json`: `viem` 2.58.13, `tsx` 4.23.16, `typescript` 7.0.2, `@types/node` 24.19.5.

## About

Built by Sanket, founder of [Tokenry](https://tokenry.tools), no-code tools to create, launch and manage tokens on Solana and EVM chains.

## License

MIT
