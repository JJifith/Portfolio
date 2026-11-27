# Jifith Joseph — Portfolio

Personal engineering and research portfolio built with **React 18**, **TypeScript**, **Vite**, **Tailwind CSS**, and **Framer Motion**.

## Overview

- **Direction:** *Cryptographic Monograph — Archival Systems Dossier* (warm archival paper light theme `#F7F6F2` + Obsidian dark theme `#0C0E10`, deep emerald accent `#0E6B5C` / `#2DD4BF`).
- **Signature Interactions:**
  1. **Spatial Folio Stage (`SpatialProjectStage`):** Shared-element project switcher that dynamically transforms the stage environment (`--scene-accent`, `--scene-wash`) per system.
  2. **Hybrid PQC & MitM Protocol Inspector (`PqcProtocolInspector`):** Interactive 4-step walkthrough of `QuantumChat` (`ML-KEM-768` + `ECDH P-256` → `HKDF-SHA256` → `AES-256-GCM`) with Authorized vs. MitM Attacker toggle.
  3. **NTRU-FL Empirical Benchmark Explorer (`NtruFlExplorer`):** Interactive comparison of WDBC (`MedicalMLP`) vs. PneumoniaMNIST (`MedicalCNN`) across 3, 5, 10, and 20 federated clients.
  4. **Interactive Contact Composer (`ContactComposer`):** Topic-driven email draft preview, `mailto:` launch, and clipboard copy actions (no unconfigured backend forms).

## Scripts

```bash
npm install
npm run dev        # Start Vite dev server
npm run typecheck  # Run TypeScript check (tsc --noEmit)
npm run build      # Production build to dist/
npm run preview    # Preview built bundle locally
```

## Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md) — Source structure, scene/theme state, and accessibility rules.
- [../QA_REPORT.md](../QA_REPORT.md) — Build, responsive screenshot, contrast, and functional QA findings.
- [../DEPLOYMENT.md](../DEPLOYMENT.md) — Cloudflare Pages & GitHub Pages deployment setup.
- [../CONTENT_UPDATE_GUIDE.md](../CONTENT_UPDATE_GUIDE.md) — Step-by-step guide for maintaining projects, papers, skills, and CV.
