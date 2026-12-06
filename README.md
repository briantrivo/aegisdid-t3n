# AegisDID — Confidential AI Agent Identity & ERC-8004 Studio on Terminal 3

**AegisDID** is an open-source confidential agent provisioning, enclave attestation, and ERC-8004 verifiable Agent Card workbench built on `@terminal3/t3n-sdk` (`v5.45.0`).

## Why AegisDID
- **Hardware-Attested Sessions:** Validates `fetchTrustedManifest('sandbox')` SEV-SNP/TDX measurements and peer IDs before every session handshake.
- **Canonical `did:t3n` Identity & Wallet Auth:** Executes T3n WASM opaque handshake (`loadWasmComponent`) + EIP-191 signature auth (`metamask_sign`) without leaking private keys off-device.
- **ERC-8004 Agent Cards + Org Credit Governance:** Builds validated `erc-8004/v1` agent manifests ready for `t3n agent create`, `t3n agent fund`, and `t3n agent host-card`.

## Quickstart
```bash
npm install
npm test
npm start
# Open http://127.0.0.1:3840
```

## Live Test Verification
- `npm test`: validates ERC-8004 card schema enforcement, executes live AMD SEV-SNP enclave handshake + DID authentication against `https://cn-api.sg.testnet.t3n.terminal3.io`, and verifies HTTP API endpoints (`/api/health`, `/api/card/build`, `/api/session/demo`).
