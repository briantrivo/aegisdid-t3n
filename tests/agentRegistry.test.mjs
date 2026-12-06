import test from "node:test";
import assert from "node:assert/strict";
import {
  connectT3nSession,
  buildVerifiableAgentCard,
  inspectSessionState,
} from "../src/agentRegistry.mjs";

test("buildVerifiableAgentCard validates did:t3n and formats ERC-8004 payload", () => {
  assert.throws(() => buildVerifiableAgentCard({ did: "did:eth:123", name: "Bad" }), /Invalid did:t3n/);
  assert.throws(() => buildVerifiableAgentCard({ did: "did:t3n:0000000000000000000000000000000000000001", name: "  " }), /Agent name is required/);

  const card = buildVerifiableAgentCard({
    did: "did:t3n:0000000000000000000000000000000000000001",
    name: "AegisScout",
    description: "TEE-attested market & identity agent",
  });
  assert.equal(card.schema, "erc-8004/v1");
  assert.equal(card.attestation.enclave, "AMD-SEV-SNP");
  assert.ok(card.capabilities.includes("confidential-compute"));
});

test("connectT3nSession completes live SEV-SNP handshake, authenticates DID, and inspects state", async () => {
  const session = await connectT3nSession({ env: "sandbox" });
  assert.match(session.did, /^did:t3n:[a-f0-9]{40}$/i);
  assert.ok(session.trustAnchorSummary.peerCount >= 1);

  const state = await inspectSessionState(session.client);
  assert.equal(state.did, session.did);
  assert.equal(typeof state.balance.available, "number");
  assert.ok(Array.isArray(state.orgs));
});
