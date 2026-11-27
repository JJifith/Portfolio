# Portfolio Technical Architecture (`visionary-ml-portfolio/`)

## 1. Core Stack

- **UI Runtime:** React `18.3.1` + TypeScript `5.8.3`
- **Build Tool:** Vite `5.4.19`
- **Styling:** Tailwind CSS `3.4.17` with CSS HSL design tokens in `src/index.css`
- **Motion:** Framer Motion `12.x` wrapped in `<MotionConfig reducedMotion="user">`
- **Icons:** `lucide-react`

## 2. Directory Structure

```text
visionary-ml-portfolio/
├── index.html                  # SEO/OG metadata, JSON-LD Person schema, font preconnect, FOUC theme script
├── public/
│   ├── CV.pdf                  # Phone-redacted public resume PDF
│   ├── favicon.svg             # JJ Lattice-Key Monogram favicon
│   ├── logo-monogram.svg       # JJ Lattice-Key Monogram mark
│   ├── robots.txt
│   ├── sitemap.xml
│   └── images/
│       ├── jifith-portrait.png
│       └── projects/           # Verified app screenshots & NTRU-FL research plots
└── src/
    ├── App.tsx                 # Root composition (MotionConfig, ThemeProvider, ActiveSceneProvider)
    ├── main.tsx
    ├── index.css               # Design tokens, dark mode variables, reduced-motion guardrails
    ├── types/portfolio.ts      # Strict TypeScript contracts for content & research tables
    ├── data/
    │   ├── profile.ts          # Identity, positioning, email, verified social links
    │   ├── projects.ts         # Featured & archive systems + per-project scene themes
    │   ├── ntruResearch.ts     # Verified WDBC (MLP) & PneumoniaMNIST (CNN) metrics
    │   ├── background.ts       # Research, education, certifications, evidence-backed skills
    │   └── creative.ts         # Inactive extensibility slot for future photography/drawings
    ├── hooks/
    │   ├── useTheme.tsx        # Light/dark persistence
    │   └── useActiveScene.tsx  # Scroll chapter tracking + dynamic --scene-accent / --scene-wash
    ├── lib/utils.ts
    └── components/
        ├── layout/             # Navbar, ChapterRail, FolioChapter, Footer, MonogramLogo, ThemeToggle
        ├── interactive/        # SpatialProjectStage, PqcProtocolInspector, NtruFlExplorer,
        │                       # TraceFusionSchematic, ProjectDossierDialog, ContactComposer
        └── sections/           # Hero, SelectedWork, Research, Background, Contact
```

## 3. Data & Scene Separation

- **Zero content in UI components:** All prose, metrics, links, and screenshot paths live in `src/data/*.ts`.
- **Dynamic Scene Engine:** Selecting a project updates `ActiveSceneProvider`, mutating `--scene-accent` and `--scene-wash` CSS variables on `:root` (`QuantumChat` MitM toggle overrides `--scene-accent` to `--alert`).
- **Accessibility & Reduced Motion:** Native semantic landmarks, single-anchor logo link, `role="tablist"`/`role="dialog"` ARIA semantics, `Escape` handling with focus restoration, and zero scroll/cursor hijacking.
