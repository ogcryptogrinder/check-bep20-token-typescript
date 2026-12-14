import { readProxy } from "./proxy.js";
import { scanReport } from "./report.js";
import { tokens } from "./tokens.js";

for (const t of tokens) {
  // A proxy holds no logic: scan the implementation, read state from the token.
  const { implementation } = await readProxy(t.address);
  const codeAddress = implementation ?? t.address;
  const { lines } = await scanReport(codeAddress, t.address);
  console.log(`\n== ${t.label} ${t.address}`);
  if (implementation) console.log(`  (scanning implementation ${implementation})`);
  for (const line of lines) console.log(`  ${line}`);
}
