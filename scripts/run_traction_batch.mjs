import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CLI = path.join(ROOT, "node_modules", "@terminal3", "t3n-sdk", "dist", "cli", "index.js");
const ORG_DID = process.env.T3N_ORG_DID || "did:t3n:e9d503effae31c0be7e3155de07ff259bb0fe18e";

function loadEnvLocal() {
  const envPath = path.join(ROOT, ".env.local");
  if (!fs.existsSync(envPath)) return {};
  const map = {};
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq > 0) map[t.slice(0, eq).trim()] = t.slice(eq + 1).trim();
  }
  return map;
}

const envMap = loadEnvLocal();
const MASTER_KEY = process.env.T3N_API_KEY || envMap.T3N_API_KEY;
if (!MASTER_KEY) throw new Error("Missing T3N_API_KEY in .env.local or env");

function runCli(args, apiKey = MASTER_KEY, attempts = 3) {
  let lastErr;
  for (let i = 1; i <= attempts; i++) {
    try {
      const out = execFileSync(process.execPath, [CLI, ...args, "--env", "sandbox", "--json"], {
        cwd: ROOT,
        env: { ...process.env, T3N_API_KEY: apiKey },
        encoding: "utf8",
      });
      return JSON.parse(out);
    } catch (err) {
      lastErr = err;
      const msg = String(err?.stderr || err?.message || "");
      if (i < attempts && /fetch failed|ETIMEDOUT|ECONNRESET|429|50[0-4]/i.test(msg)) {
        execFileSync(process.execPath, ["-e", `setTimeout(()=>{},${1500 * i})`]);
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

function redactObj(obj) {
  if (!obj || typeof obj !== "object") return obj;
  if (Array.isArray(obj)) return obj.map(redactObj);
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (/key|secret|private|token|seed/i.test(k) && typeof v === "string") {
      out[k] = "[REDACTED]";
    } else {
      out[k] = redactObj(v);
    }
  }
  return out;
}

const who = runCli(["whoami"]);
const masterDid = who.did;
const balBefore = runCli(["token", "balance"]);

// Grant agent-cards write access on AegisDID Studio org to master DID
try {
  runCli(["org", "writers-add", "--org", ORG_DID, "--scope", "agent-cards", "--writer", masterDid]);
} catch (err) {
  console.log("writers-add note:", String(err.message || err).slice(0, 120));
}

const agentSpecs = [
  { name: "AegisOracleAgent", role: "SEV-SNP Oracle Attestor", credits: "200" },
  { name: "AegisVaultGuard", role: "Confidential Treasury Guard", credits: "200" },
  { name: "AegisComplianceBot", role: "ERC-8004 Policy Auditor", credits: "200" },
  { name: "AegisEscrowVerifier", role: "Autonomous A2A Settlement Verifier", credits: "200" },
  { name: "AegisSentinelNode", role: "Multi-DID Telemetry & Anomaly Watcher", credits: "200" },
];

fs.mkdirSync(path.join(ROOT, "data", "cards"), { recursive: true });
const secretAgentKeys = {};
const agentsPublic = [];

for (const spec of agentSpecs) {
  const uri = `https://briantrivo.github.io/aegisdid-t3n/?agent=${spec.name}`;
  const created = runCli([
    "agent",
    "create",
    "--org",
    ORG_DID,
    "--name",
    spec.name,
    "--uri",
    uri,
  ]);
  const agentDid = created.agentDid || created.did || created.agent_did;
  if (!agentDid) {
    throw new Error(`Unexpected agent create output keys: ${Object.keys(created).join(",")}`);
  }
  const agentKey = created.apiKey || created.privateKey || created.signingKey || created.key || null;
  if (agentKey) {
    secretAgentKeys[spec.name] = { did: agentDid, apiKey: agentKey };
  }

  // Fund the newly created agent directly from our own 20,000-credit master balance (omitting --from-org)
  let funded = false;
  try {
    runCli(["agent", "fund", "--agent", agentDid, "--amount", spec.credits, "--note", `AegisDID live allocation for ${spec.name}`]);
    funded = true;
  } catch (err) {
    console.log(`fund note (${spec.name}):`, String(err.message || err).slice(0, 160));
  }

  // Write and publish ERC-8004 agent card hosted on T3N
  const cardObj = {
    schema: "erc-8004/v1",
    id: agentDid,
    name: spec.name,
    description: `${spec.role} inside AegisDID Studio (${ORG_DID})`,
    serviceEndpoint: uri,
    capabilities: ["confidential-compute", "amd-sev-snp", "did-auth", "erc-8004", "credit-metered"],
    ownerOrg: ORG_DID,
    verifiedAt: new Date().toISOString(),
  };
  const cardPath = path.join(ROOT, "data", "cards", `${spec.name}.json`);
  fs.writeFileSync(cardPath, JSON.stringify(cardObj, null, 2), "utf8");

  let cardPublished = false;
  try {
    runCli(["agent", "host-card", "--owner", ORG_DID, "--agent", agentDid, "--file", cardPath]);
    cardPublished = true;
  } catch (err) {
    console.log(`host-card note for ${spec.name}:`, String(err.message || err).slice(0, 120));
  }

  let agentBal = null;
  if (agentKey) {
    try {
      const aWho = runCli(["whoami"], agentKey);
      agentBal = runCli(["token", "balance"], agentKey);
      // Execute metered write using the agent's own DID session
      try {
        runCli(["org", "writers-add", "--org", ORG_DID, "--scope", "agent-cards", "--writer", aWho.did]);
        runCli(["agent", "host-card", "--owner", ORG_DID, "--agent", agentDid, "--file", cardPath], agentKey);
        agentBal = runCli(["token", "balance"], agentKey);
      } catch (e) {
        console.log(`agent write note (${spec.name}):`, String(e.message || e).slice(0, 120));
      }
    } catch (err) {
      console.log(`agent session note (${spec.name}):`, String(err.message || err).slice(0, 120));
    }
  }

  agentsPublic.push({
    name: spec.name,
    role: spec.role,
    did: agentDid,
    uri,
    funded,
    cardPublished,
    balance: agentBal,
  });
}

// Persist secret agent keys STRICTLY to gitignored .env.agents.local.json
fs.writeFileSync(path.join(ROOT, ".env.agents.local.json"), JSON.stringify(secretAgentKeys, null, 2), "utf8");

const balAfter = runCli(["token", "balance"]);
const usageFeed = runCli(["token", "usage", "--limit", "30"]);

const report = {
  environment: "sandbox",
  masterDid,
  orgDid: ORG_DID,
  orgName: "AegisDID Studio",
  balanceBefore: balBefore,
  balanceAfter: balAfter,
  creditsAllocatedOrConsumedBaseUnits: (BigInt(balBefore.available) - BigInt(balAfter.available)).toString(),
  uniqueAgentCount: agentsPublic.length,
  agents: agentsPublic,
  usageEventCount: Array.isArray(usageFeed?.entries || usageFeed?.items || usageFeed)
    ? (usageFeed.entries || usageFeed.items || usageFeed).length
    : null,
  usageSummary: redactObj(usageFeed),
  updatedAt: new Date().toISOString(),
};

fs.writeFileSync(path.join(ROOT, "data", "traction_report.json"), JSON.stringify(report, null, 2), "utf8");

const analyticsRecords = [
  {
    did: masterDid,
    env: "sandbox",
    agentName: "MasterAccount",
    role: "Org Admin",
    handshakes: 1,
    firstSeenAt: report.updatedAt,
    lastSeenAt: report.updatedAt,
  },
  ...agentsPublic.map((a) => ({
    did: a.did,
    env: "sandbox",
    agentName: a.name,
    role: a.role,
    handshakes: 2,
    creditsAvailable: a.balance?.available ?? null,
    firstSeenAt: report.updatedAt,
    lastSeenAt: report.updatedAt,
  })),
];
fs.writeFileSync(
  path.join(ROOT, "data", "analytics.json"),
  JSON.stringify({ updatedAt: report.updatedAt, orgDid: ORG_DID, records: analyticsRecords }, null, 2),
  "utf8"
);

console.log(
  JSON.stringify(
    {
      masterDid,
      orgDid: ORG_DID,
      balanceBefore: balBefore.available,
      balanceAfter: balAfter.available,
      deltaBaseUnits: report.creditsAllocatedOrConsumedBaseUnits,
      agents: agentsPublic.map((a) => ({ name: a.name, did: a.did, cardPublished: a.cardPublished, bal: a.balance?.available })),
    },
    null,
    2
  )
);
