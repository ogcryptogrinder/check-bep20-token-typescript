import { readProxy } from "./proxy.js";
import { tokens } from "./tokens.js";

for (const t of tokens) {
  const p = await readProxy(t.address);
  console.log(`\n== ${t.label} ${t.address}`);
  console.log(`  implementation: ${p.implementation ?? "empty"}`);
  console.log(`  beacon:         ${p.beacon ?? "empty"}`);
  console.log(`  admin:          ${p.admin ?? "empty"}`);
  console.log(`  EIP-1967 proxy: ${p.implementation || p.beacon ? "yes" : "no"}`);
}
