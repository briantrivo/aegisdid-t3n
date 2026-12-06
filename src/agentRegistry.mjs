import {
  T3nClient,
  loadWasmComponent,
  createEthAuthInput,
  eth_get_address,
  metamask_sign,
  fetchTrustedManifest,
  NODE_URLS,
} from "@terminal3/t3n-sdk";
import { Wallet } from "ethers";

let cachedWasm = null;

async function getWasm() {
  if (!cachedWasm) {
    cachedWasm = await loadWasmComponent();
  }
  return cachedWasm;
}

/**
 * Connect to Terminal 3 confidential enclave node and authenticate a wallet into a canonical did:t3n.
 * @param {object} [opts]
 * @param {string} [opts.privateKey] Hex private key; generates a fresh ephemeral wallet if omitted.
 * @param {"sandbox"|"testnet"|"production"} [opts.env] Target T3n environment (defaults to "sandbox").
 * @param {string} [opts.baseUrl] Optional explicit node URL.
 */
export async function connectT3nSession({
  privateKey = Wallet.createRandom().privateKey,
  env = "sandbox",
  baseUrl,
} = {}) {
  const address = eth_get_address(privateKey);
  const resolvedBaseUrl = baseUrl || NODE_URLS[env] || NODE_URLS.sandbox;
  const trustAnchor = await fetchTrustedManifest(env, { baseUrl: resolvedBaseUrl });
  const wasmComponent = await getWasm();

  const client = new T3nClient({
    baseUrl: resolvedBaseUrl,
    trustAnchor,
    wasmComponent,
    handlers: {
      EthSign: metamask_sign(address, undefined, privateKey),
    },
  });

  await client.handshake();
  const didObj = await client.authenticate(createEthAuthInput(address));
  const did = typeof didObj?.toString === "function" ? didObj.toString() : String(client.getDid());

  return {
    client,
    did,
    address,
    env,
    baseUrl: resolvedBaseUrl,
    trustAnchorSummary: {
      peerCount: Array.isArray(trustAnchor?.expected_peer_ids) ? trustAnchor.expected_peer_ids.length : 0,
      source: trustAnchor?.source || "bundled",
    },
  };
}

/**
 * Build a spec-compliant ERC-8004 agent card bound to a verified did:t3n identity.
 */
export function buildVerifiableAgentCard({
  did,
  name,
  description,
  endpointUrl,
  capabilities = ["confidential-compute", "did-auth", "credit-metered"],
}) {
  if (!did || !String(did).startsWith("did:t3n:")) {
    throw new Error(`Invalid did:t3n identifier: ${did}`);
  }
  if (!name || !String(name).trim()) {
    throw new Error("Agent name is required");
  }
  return {
    schema: "erc-8004/v1",
    id: String(did),
    name: String(name).trim(),
    description: String(description || "Autonomous confidential agent powered by Terminal 3 SDK").trim(),
    serviceEndpoint: endpointUrl || "https://briantrivo.github.io/aegisdid-t3n/",
    capabilities: Array.isArray(capabilities) ? capabilities : [],
    attestation: {
      network: "t3n-sandbox",
      enclave: "AMD-SEV-SNP",
      createdAt: new Date().toISOString(),
    },
  };
}

/**
 * Fetch live account state (credit balance, orgs, public contracts) for an authenticated T3n session.
 */
export async function inspectSessionState(client) {
  const [balance, orgs, contracts] = await Promise.all([
    client.getBalance(),
    client.myOrgs(),
    client.listContracts({ scope: "all", limit: 10 }).catch(() => ({ contracts: [] })),
  ]);
  return {
    did: String(client.getDid()),
    balance,
    orgs,
    contractCount: Array.isArray(contracts?.contracts) ? contracts.contracts.length : 0,
    contracts: contracts?.contracts || [],
  };
}
