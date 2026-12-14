import { isAddress, parseAbi, type Address } from "viem";
import { addressType, readBasics } from "./basics.js";
import { client } from "./client.js";
import { readProxy } from "./proxy.js";
import { scanReport } from "./report.js";

const token = process.argv[2];
if (!token || !isAddress(token)) {
  console.error("usage: npx tsx src/check.ts <token address>");
  process.exit(1);
}

console.log(`token ${token} on BNB Smart Chain (chain id ${await client.getChainId()})`);

console.log("\n[basics]");
const basics = await readBasics(token);
for (const line of basics.lines) console.log(`  ${line}`);

console.log("\n[proxy]");
const proxy = await readProxy(token);
if (!proxy.implementation && !proxy.beacon) {
  console.log("  EIP-1967 slots empty (not an EIP-1967 proxy; other proxy layouts are not checked)");
} else {
  console.log(`  implementation: ${proxy.implementation ?? "empty"}`);
  if (proxy.beacon) console.log(`  beacon: ${proxy.beacon}`);
  if (proxy.admin) {
    console.log(`  admin: ${proxy.admin} -> ${await addressType(proxy.admin)}`);
    // A ProxyAdmin contract usually has its own owner: that is who can change the logic.
    try {
      const adminOwner = await client.readContract({
        address: proxy.admin,
        abi: parseAbi(["function owner() view returns (address)"]),
        functionName: "owner",
      });
      console.log(`  admin owner(): ${adminOwner} -> ${await addressType(adminOwner)}`);
    } catch {
      console.log("  admin owner(): reverted or not present");
    }
  }
}

console.log("\n[bytecode scan]");
const codeAddress: Address = proxy.implementation ?? token;
const report = await scanReport(codeAddress, token);
for (const line of report.lines) console.log(`  ${line}`);

console.log(`\ncapabilities found: ${report.capabilities} (this is not a verdict)`);
