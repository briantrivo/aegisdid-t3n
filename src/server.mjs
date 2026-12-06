import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  connectT3nSession,
  buildVerifiableAgentCard,
  inspectSessionState,
} from "./agentRegistry.mjs";
import { SessionAnalyticsStore } from "./analyticsTracker.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DOCS_DIR = path.resolve(__dirname, "../docs");

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        reject(new Error("Payload too large"));
      }
    });
    req.on("end", () => {
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload, null, 2);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  });
  res.end(body);
}

export function createAegisServer({ analyticsPath = null } = {}) {
  const analytics = new SessionAnalyticsStore(analyticsPath);

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://127.0.0.1");

    if (req.method === "OPTIONS") {
      res.writeHead(204, {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
      });
      return res.end();
    }

    try {
      if (req.method === "GET" && url.pathname === "/api/health") {
        return sendJson(res, 200, {
          ok: true,
          service: "aegisdid-t3n",
          sdk: "@terminal3/t3n-sdk",
          analytics: analytics.summary(),
          timestamp: new Date().toISOString(),
        });
      }

      if (req.method === "GET" && url.pathname === "/api/analytics") {
        return sendJson(res, 200, { ok: true, ...analytics.summary() });
      }

      if (req.method === "POST" && url.pathname === "/api/session/demo") {
        const body = await readJsonBody(req);
        const privateKey = body.privateKey || process.env.T3N_DEMO_KEY || undefined;
        const env = body.env || "sandbox";
        const agentName = body.agentName || "AegisAgent";
        const session = await connectT3nSession({ privateKey, env });
        const state = await inspectSessionState(session.client);
        const card = buildVerifiableAgentCard({
          did: session.did,
          name: agentName,
          description: body.description,
          endpointUrl: body.endpointUrl,
        });
        analytics.record({
          did: session.did,
          address: session.address,
          env: session.env,
          agentName,
          peerCount: session.trustAnchorSummary.peerCount,
        });
        return sendJson(res, 200, {
          ok: true,
          did: session.did,
          address: session.address,
          env: session.env,
          baseUrl: session.baseUrl,
          trustAnchorSummary: session.trustAnchorSummary,
          balance: state.balance,
          orgs: state.orgs,
          contractCount: state.contractCount,
          agentCard: card,
          analytics: analytics.summary(),
        });
      }

      if (req.method === "POST" && url.pathname === "/api/card/build") {
        const body = await readJsonBody(req);
        const card = buildVerifiableAgentCard({
          did: body.did,
          name: body.name,
          description: body.description,
          endpointUrl: body.endpointUrl,
          capabilities: body.capabilities,
        });
        return sendJson(res, 200, { ok: true, card });
      }

      if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/index.html")) {
        const htmlPath = path.join(DOCS_DIR, "index.html");
        if (fs.existsSync(htmlPath)) {
          res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
          return res.end(fs.readFileSync(htmlPath));
        }
      }

      return sendJson(res, 404, { ok: false, error: "Not found" });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err?.message || String(err) });
    }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 3840);
  const analyticsPath = path.resolve(__dirname, "../data/analytics.json");
  const server = createAegisServer({ analyticsPath });
  server.listen(port, "127.0.0.1", () => {
    console.log(`AegisDID server listening on http://127.0.0.1:${port}`);
  });
}
