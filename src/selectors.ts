import { toFunctionSelector, type Hex } from "viem";

// Function signatures that give an owner power, grouped. Selectors are computed, never typed by hand.
export const groups = {
  ownership: ["owner()", "getOwner()", "renounceOwnership()", "transferOwnership(address)"],
  mint: ["mint(address,uint256)", "mint(uint256)"],
  fees: [
    "setTaxFeePercent(uint256)",
    "setLiquidityFeePercent(uint256)",
    "setFees(uint256,uint256)",
    "setBuyFee(uint256)",
    "setSellFee(uint256)",
    "excludeFromFee(address)",
  ],
  blacklist: [
    "isBlacklisted(address)",
    "blacklist(address)",
    "setBlacklist(address,bool)",
    "addToBlacklist(address)",
  ],
  pause: ["paused()", "pause()", "unpause()"],
  limits: [
    "setMaxTxPercent(uint256)",
    "setMaxTxAmount(uint256)",
    "setMaxWalletAmount(uint256)",
    "enableTrading()",
    "setTradingEnabled(bool)",
  ],
  "lock-trick": ["lock(uint256)", "unlock()", "geUnlockTime()"],
} as const;

export type Group = keyof typeof groups;

// Read-only getters: finding one is not a power, so they are not counted as capabilities.
export const views = new Set([
  "owner()",
  "getOwner()",
  "isBlacklisted(address)",
  "paused()",
  "geUnlockTime()",
]);

export const entries = Object.entries(groups).flatMap(([group, sigs]) =>
  sigs.map((signature) => ({
    group: group as Group,
    signature,
    selector: toFunctionSelector(signature) as Hex,
  })),
);

// Selectors checked by hand against the OpenChain signature database.
const verified: Record<string, Hex> = {
  "owner()": "0x8da5cb5b",
  "renounceOwnership()": "0x715018a6",
  "transferOwnership(address)": "0xf2fde38b",
  "mint(address,uint256)": "0x40c10f19",
  "mint(uint256)": "0xa0712d68",
  "paused()": "0x5c975abb",
  "pause()": "0x8456cb59",
  "unpause()": "0x3f4ba83a",
  "lock(uint256)": "0xdd467064",
  "unlock()": "0xa69df4b5",
  "geUnlockTime()": "0xb6c52324",
  "setTaxFeePercent(uint256)": "0x061c82d0",
  "setLiquidityFeePercent(uint256)": "0x8ee88c53",
  "setMaxTxPercent(uint256)": "0xd543dbeb",
  "excludeFromFee(address)": "0x437823ec",
  "isBlacklisted(address)": "0xfe575a87",
  "getOwner()": "0x893d20e8",
};

export function printSelectors() {
  for (const e of entries) {
    console.log(`${e.group.padEnd(10)} ${e.selector}  ${e.signature}`);
  }
  for (const [sig, expected] of Object.entries(verified)) {
    const computed = entries.find((e) => e.signature === sig)?.selector;
    if (computed !== expected) throw new Error(`${sig}: computed ${computed}, expected ${expected}`);
  }
  console.log(`cross-check: ${Object.keys(verified).length} verified selectors match: ok`);
  const leadingZero = entries.filter((e) => e.selector.startsWith("0x00"));
  console.log(
    leadingZero.length === 0
      ? "no selector starts with 0x00, so scanning PUSH4 operands is enough"
      : `selectors with a leading zero byte: ${leadingZero.map((e) => e.signature).join(", ")}`,
  );
}
