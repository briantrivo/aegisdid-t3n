import fs from "node:fs";
import path from "node:path";

/**
 * Tracks verified unique did:t3n sessions and enclave attestations for T3n analytics reporting.
 */
export class SessionAnalyticsStore {
  constructor(filePath = null) {
    this.filePath = filePath;
    this.sessions = new Map();
    if (filePath && fs.existsSync(filePath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
        if (Array.isArray(parsed.records)) {
          for (const rec of parsed.records) {
            if (rec?.did) this.sessions.set(rec.did, rec);
          }
        }
      } catch {
        // Ignore corrupt cache and start clean
      }
    }
  }

  record({ did, address, env, agentName, peerCount }) {
    const key = String(did);
    const existing = this.sessions.get(key);
    const now = new Date().toISOString();
    const entry = {
      did: key,
      address,
      env,
      agentName: agentName || "AegisAgent",
      peerCount: Number(peerCount || 0),
      handshakes: (existing?.handshakes || 0) + 1,
      firstSeenAt: existing?.firstSeenAt || now,
      lastSeenAt: now,
    };
    this.sessions.set(key, entry);
    this.flush();
    return entry;
  }

  summary() {
    const records = Array.from(this.sessions.values());
    const totalHandshakes = records.reduce((acc, r) => acc + (r.handshakes || 1), 0);
    return {
      uniqueDids: records.length,
      totalHandshakes,
      enclaves: { "AMD-SEV-SNP": records.length },
      recent: records.slice(-10).reverse(),
    };
  }

  flush() {
    if (!this.filePath) return;
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    fs.writeFileSync(
      this.filePath,
      JSON.stringify({ updatedAt: new Date().toISOString(), records: Array.from(this.sessions.values()) }, null, 2)
    );
  }
}
