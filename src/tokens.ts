import type { Address } from "viem";

// Demo tokens on BNB Smart Chain mainnet. Check the address, never the name.
export const tokens: { label: string; address: Address }[] = [
  { label: "CAKE", address: "0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82" },
  { label: "BSC-USD", address: "0x55d398326f99059fF775485246999027B3197955" },
  { label: "WBNB", address: "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c" },
  { label: "USDC", address: "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d" },
  { label: "SAFEMOON", address: "0x8076C74C5e3F5852037F31Ff0093Eeb8c8ADd8D3" },
];
