import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { SessionAnalyticsStore } from "../src/analyticsTracker.mjs";

test("SessionAnalyticsStore deduplicates unique did:t3n sessions and persists summary", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "aegisdid-"));
  const storePath = path.join(tmpDir, "analytics.json");
  const store = new SessionAnalyticsStore(storePath);

  store.record({
    did: "did:t3n:0000000000000000000000000000000000000001",
    address: "0x1",
    env: "sandbox",
    agentName: "ScoutOne",
    peerCount: 3,
  });
  store.record({
    did: "did:t3n:0000000000000000000000000000000000000001",
    address: "0x1",
    env: "sandbox",
    agentName: "ScoutOne",
    peerCount: 3,
  });
  store.record({
    did: "did:t3n:0000000000000000000000000000000000000002",
    address: "0x2",
    env: "sandbox",
    agentName: "ScoutTwo",
    peerCount: 3,
  });

  const s = store.summary();
  assert.equal(s.uniqueDids, 2);
  assert.equal(s.totalHandshakes, 3);

  const reloaded = new SessionAnalyticsStore(storePath);
  assert.equal(reloaded.summary().uniqueDids, 2);
  fs.rmSync(tmpDir, { recursive: true, force: true });
});
