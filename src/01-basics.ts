import { readBasics } from "./basics.js";
import { tokens } from "./tokens.js";

for (const t of tokens) {
  const { lines } = await readBasics(t.address);
  console.log(`\n== ${t.label} ${t.address}`);
  for (const line of lines) console.log(`  ${line}`);
}
