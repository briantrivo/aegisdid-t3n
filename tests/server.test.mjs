import test from "node:test";
import assert from "node:assert/strict";
import { createAegisServer } from "../src/server.mjs";

test("AegisDID HTTP server handles health, card build, and live T3n demo session", async () => {
  const server = createAegisServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    const h = await fetch(`${base}/api/health`).then((r) => r.json());
    assert.equal(h.ok, true);
    assert.equal(h.service, "aegisdid-t3n");

    const badCard = await fetch(`${base}/api/card/build`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ did: "invalid", name: "Test" }),
    });
    assert.equal(badCard.status, 400);

    const cardRes = await fetch(`${base}/api/card/build`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        did: "did:t3n:7593665bd061014a8401a5e1ddfeaa40013b71c1",
        name: "AegisGrantAgent",
      }),
    }).then((r) => r.json());
    assert.equal(cardRes.ok, true);
    assert.equal(cardRes.card.schema, "erc-8004/v1");

    const demoRes = await fetch(`${base}/api/session/demo`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ env: "sandbox", agentName: "AegisDemoBot" }),
    }).then((r) => r.json());
    assert.equal(demoRes.ok, true);
    assert.match(demoRes.did, /^did:t3n:[a-f0-9]{40}$/i);
    assert.equal(demoRes.agentCard.name, "AegisDemoBot");
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
