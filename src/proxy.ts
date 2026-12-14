import { getAddress, zeroHash, type Address, type Hex } from "viem";
import { client } from "./client.js";

// EIP-1967 slots: bytes32(uint256(keccak256('eip1967.proxy.<name>')) - 1)
export const SLOTS = {
  implementation: "0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc",
  beacon: "0xa3f0ad74e5423aebfd80d3ef4346578335a9a72aeaee59ff6cb3582b35133d50",
  admin: "0xb53127684a568b3173ae13b9f8a6016e243e63b6e8ee1178d6a717850b5d6103",
} as const;

// The last 20 bytes of a slot value hold the address.
const toAddress = (value: Hex | undefined): Address | undefined =>
  value && value !== zeroHash ? getAddress(`0x${value.slice(-40)}`) : undefined;

export async function readProxy(token: Address) {
  const [implementation, beacon, admin] = await Promise.all(
    Object.values(SLOTS).map((slot) => client.getStorageAt({ address: token, slot })),
  );
  return {
    implementation: toAddress(implementation),
    beacon: toAddress(beacon),
    admin: toAddress(admin),
  };
}
