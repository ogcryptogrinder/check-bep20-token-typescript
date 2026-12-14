import { parseAbi, type Address } from "viem";
import { client } from "./client.js";
import { pushSelectors } from "./scan.js";
import { entries, groups, views, type Group } from "./selectors.js";

const getterAbi = parseAbi([
  "function geUnlockTime() view returns (uint256)",
  "function _taxFee() view returns (uint256)",
  "function _liquidityFee() view returns (uint256)",
]);

// Read a uint getter; undefined if the contract does not have it.
async function tryRead(address: Address, functionName: "geUnlockTime" | "_taxFee" | "_liquidityFee") {
  try {
    return await client.readContract({ address, abi: getterAbi, functionName });
  } catch {
    return undefined;
  }
}

// codeAddress: where the logic lives (the implementation for a proxy).
// stateAddress: where the storage lives (always the token address).
export async function scanReport(codeAddress: Address, stateAddress: Address) {
  const code = await client.getCode({ address: codeAddress });
  if (!code || code === "0x") throw new Error(`no code at ${codeAddress}`);
  const found = pushSelectors(code);
  const hits = entries.filter((e) => found.has(e.selector));

  const lines: string[] = [];
  for (const group of Object.keys(groups) as Group[]) {
    const inGroup = hits.filter((h) => h.group === group).map((h) => h.signature);
    lines.push(`${group.padEnd(10)} ${inGroup.length ? inGroup.join(", ") : "none"}`);
  }

  // Extra reads run against the token address, where the state lives.
  if (found.has(entries.find((e) => e.signature === "geUnlockTime()")!.selector)) {
    const t = await tryRead(stateAddress, "geUnlockTime");
    const when = t === undefined ? "read failed" : t === 0n ? "0 (lock() never called)" : new Date(Number(t) * 1000).toISOString();
    lines.push(`geUnlockTime() = ${when}`);
  }
  for (const fee of ["_taxFee", "_liquidityFee"] as const) {
    const v = await tryRead(stateAddress, fee);
    if (v !== undefined) lines.push(`${fee}() = ${v}`);
  }

  const capabilities = hits.filter((h) => !views.has(h.signature)).length;
  return { lines, capabilities };
}
