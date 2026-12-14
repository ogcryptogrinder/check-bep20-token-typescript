import { erc20Abi, formatUnits, parseAbi, zeroAddress, type Address } from "viem";
import { client } from "./client.js";

const ownerAbi = parseAbi([
  "function owner() view returns (address)",
  "function getOwner() view returns (address)",
]);

// Describe an address: zero, a wallet (no code) or a contract (with code size).
export async function addressType(address: Address): Promise<string> {
  if (address === zeroAddress) return "zero address";
  const code = await client.getCode({ address });
  return code && code !== "0x" ? `contract (${(code.length - 2) / 2} bytes)` : "EOA (wallet, no code)";
}

export async function readBasics(token: Address) {
  // allowFailure: a token without owner() returns an error object instead of throwing.
  const [name, symbol, decimals, totalSupply, owner, getOwner] = await client.multicall({
    allowFailure: true,
    contracts: [
      { address: token, abi: erc20Abi, functionName: "name" },
      { address: token, abi: erc20Abi, functionName: "symbol" },
      { address: token, abi: erc20Abi, functionName: "decimals" },
      { address: token, abi: erc20Abi, functionName: "totalSupply" },
      { address: token, abi: ownerAbi, functionName: "owner" },
      { address: token, abi: ownerAbi, functionName: "getOwner" },
    ],
  });

  const dec = decimals.status === "success" ? decimals.result : 18;
  const lines = [
    `name:        ${name.result ?? "reverted"}`,
    `symbol:      ${symbol.result ?? "reverted"}`,
    `decimals:    ${decimals.result ?? "reverted"}`,
    `totalSupply: ${totalSupply.status === "success" ? formatUnits(totalSupply.result, dec) : "reverted"}`,
  ];
  for (const [label, r] of [["owner()", owner], ["getOwner()", getOwner]] as const) {
    if (r.status === "success") {
      lines.push(`${label.padEnd(12)} ${r.result} -> ${await addressType(r.result)}`);
    } else {
      lines.push(`${label.padEnd(12)} reverted`);
    }
  }
  return { lines, owner: owner.status === "success" ? owner.result : undefined };
}
