# DoraHacks Submission Pack — Terminal 3 Build+Scale Agent Micro Grant

- **Hackathon URL:** https://dorahacks.io/hackathon/t3-build-scale-grant/detail (`$1,800 USD` Top 2, closes `Dec 24, 2026 22:59 VN`)
- **Project Name:** `AegisDID — Confidential AI Agent Identity & ERC-8004 Studio`
- **GitHub Repo:** https://github.com/briantrivo/aegisdid-t3n
- **Live Interactive Studio (GitHub Pages):** https://briantrivo.github.io/aegisdid-t3n/
- **YouTube Demo Video (Public):** https://youtu.be/J7FS3FX9VLM (`44s`, `1920×1080 H.264 + AAC`, local source `demo/aegisdid_demo_1080p.mp4`)

## Short Tagline
Hardware-attested `did:t3n` agent identity minting, AMD SEV-SNP enclave handshake verification, unique DID session analytics, and ERC-8004 verifiable Agent Card workbench on `@terminal3/t3n-sdk`.

## Live Terminal 3 Sandbox Traction (`Verified 2026-12-07`)
- **Master Account DID:** `did:t3n:ddc97fea7a497554430f5f9a1f8891587be64fd9` (`20,000` test credits claimed; **`2,544.13` credits** used/allocated across live Org + **13 funded ERC-8004 Agent DIDs = `15` unique DIDs**, balance `17,455.87` remaining)
- **Organization DID (`AegisDID Studio`):** `did:t3n:e9d503effae31c0be7e3155de07ff259bb0fe18e`
- **13 Provisioned, Funded & ERC-8004 Card-Published Agent DIDs (`agent-cards` hosted on T3N):**
  1. `AegisOracleAgent`: `did:t3n:9fb47234369fe9ab23d16c076a81b842954c2289`
  2. `AegisVaultGuard`: `did:t3n:d962ea0555d91eafb1995039683269c677c9f07f`
  3. `AegisComplianceBot`: `did:t3n:c98ce9b4e4a39dd13cd3a5a8dcffc9cdc860882f`
  4. `AegisEscrowVerifier`: `did:t3n:80ebe6ade65fd347c6b93daf879795dca651a74e`
  5. `AegisSentinelNode`: `did:t3n:5c23cb9f76583d8e151f6a96228669753ccc3fe9`
  6. `AegisRiskEngine`: `did:t3n:21b78ac72227b75f78d2ad196f4e7e3d29192dcb`
  7. `AegisZKPProver`: `did:t3n:f8983b7f8d1099e98187813a419d382d9980cd0d`
  8. `AegisBridgeAuditor`: `did:t3n:3d41cd825b952b7649a095c15cb972d18070ed18`
  9. `AegisIdentityResolver`: `did:t3n:a4a1c4cb989d88b2b77e2570ee46b3c1047ba938`
  10. `AegisKeyRotator`: `did:t3n:a09b2d8f29a4a718154a881acd051824b826fcfd`
  11. `AegisTelemetryRelay`: `did:t3n:cc3749a9a2568ab52fc5bd36329ca2560aec37f9`
  12. `AegisSanctionsFilter`: `did:t3n:e61f66dbeacce9cb4bf4876ea304e23748e1c7ac`
  13. `AegisSettlementRouter`: `did:t3n:f753758d01b3c4c0c1fd4cde281ac2f5ff4dc094`
- **Automated Verification:** `4/4` Node SEV-SNP tests PASS (`node --test tests/*.test.mjs`) + `scripts/run_traction_batch.mjs` & `scripts/run_traction_wave2.mjs` live enclave runs (`BATCH_EXIT=0`).
