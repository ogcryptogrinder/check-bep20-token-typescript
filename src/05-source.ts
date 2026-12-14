// Optional: ask Etherscan API V2 (chainid=56) whether the token's source is verified.
// BscScan's own API is deprecated; on the free tier, chain 56 only covers source code and ABI.
const apiKey = process.env.ETHERSCAN_API_KEY;
const address = process.argv[2] ?? "0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82";

if (!apiKey) {
  console.log("ETHERSCAN_API_KEY is not set: skipping the verified-source check.");
  process.exit(0);
}

const url = new URL("https://api.etherscan.io/v2/api");
url.search = new URLSearchParams({
  chainid: "56",
  module: "contract",
  action: "getsourcecode",
  address,
  apikey: apiKey,
}).toString();

const res = await fetch(url);
const body = (await res.json()) as {
  status: string;
  message: string;
  result: { ContractName: string; SourceCode: string; Proxy: string; Implementation: string }[] | string;
};

if (body.status !== "1" || typeof body.result === "string") {
  console.log(`Etherscan error: ${body.message}: ${body.result}`);
  process.exit(1);
}

const r = body.result[0];
console.log(`address:        ${address}`);
console.log(`ContractName:   ${r.ContractName || "(none)"}`);
console.log(`verified:       ${r.SourceCode ? "yes" : "no"}`);
console.log(`Proxy:          ${r.Proxy}`);
console.log(`Implementation: ${r.Implementation || "(none)"}`);
