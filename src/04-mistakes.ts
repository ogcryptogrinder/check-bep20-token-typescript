import { parseAbi } from "viem";
import { client } from "./client.js";
import { scanReport } from "./report.js";

const WBNB = "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c";
const USDC = "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d";

// Mistake 1: calling owner() with readContract on a token that has no owner().
try {
  await client.readContract({
    address: WBNB,
    abi: parseAbi(["function owner() view returns (address)"]),
    functionName: "owner",
  });
} catch (err) {
  const e = err as Error & { shortMessage?: string };
  console.log(`${e.name}: ${e.shortMessage}`);
}

// Mistake 2: scanning the proxy's own bytecode instead of the implementation.
const { lines } = await scanReport(USDC, USDC);
console.log("\nUSDC scanned at the proxy address:");
for (const line of lines) console.log(`  ${line}`);
