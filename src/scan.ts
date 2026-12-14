import type { Hex } from "viem";

// Walk EVM bytecode opcode by opcode and collect every PUSH4 operand.
// PUSH1 (0x60) to PUSH32 (0x7f) carry 1 to 32 bytes of data that must be skipped,
// otherwise data bytes get read as opcodes.
export function pushSelectors(code: Hex): Set<Hex> {
  const bytes = Buffer.from(code.slice(2), "hex");

  // Solidity appends CBOR metadata; its length sits in the last 2 bytes. Drop it.
  let end = bytes.length;
  if (end >= 2) {
    const metaLen = bytes.readUInt16BE(end - 2);
    const start = end - 2 - metaLen;
    // A CBOR map starts with 0xa1 to 0xa5; anything else is not Solidity metadata.
    if (start >= 0 && bytes[start] >= 0xa1 && bytes[start] <= 0xa5) end = start;
  }

  const found = new Set<Hex>();
  for (let i = 0; i < end; i++) {
    const op = bytes[i];
    if (op >= 0x60 && op <= 0x7f) {
      const size = op - 0x5f;
      if (size === 4 && i + 4 < end) {
        found.add(`0x${bytes.subarray(i + 1, i + 5).toString("hex")}` as Hex);
      }
      i += size;
    }
  }
  return found;
}
