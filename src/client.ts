import { createPublicClient, http } from "viem";
import { bsc } from "viem/chains";

// viem's bsc chain defaults to a third-party RPC, so name the endpoint yourself.
const rpcUrl = process.env.BSC_RPC_URL || "https://bsc-dataseed.bnbchain.org";

export const client = createPublicClient({
  chain: bsc, // chain id 56, multicall3 already configured
  transport: http(rpcUrl),
});
