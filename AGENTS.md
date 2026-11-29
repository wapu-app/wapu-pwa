<!-- Generated: 2025-05-24 | Updated: 2026-11-29 -->
<!-- Cross-repo index: the `wapu-app/tower` repo (root `AGENTS.md`) maps every WapuPay repo and the seams between them. -->

# wapu-pwa — React / Next.js Frontend

## Purpose

Mobile-optimized PWA built with Next.js. Provides the user-facing interface for wallet management, KYC onboarding, deposits, transfers, and payment flows. Communicates exclusively with the Flask backend via `api/api.js`.

This is a standalone repo (`wapu-app/wapu-pwa`). It used to be the `survivors/` directory inside the
`wapu-app/survivors` monorepo; that split is done. The backend is **not** a sibling directory — it is a
separate repo reached over HTTPS at `be-{qa,stage,prod}.wapu.app`.

## Environment Setup

```bash
cd wapu-pwa
npm install
npm run env:qa      # or env:local | env:stg | env:prod

npm run dev         # http://localhost:3000
npm run build       # production build
npm run start       # serve production build
npm run lint        # ESLint
```

Node ≥ 20, npm ≥ 10 required.

## Key Files

| File | Description |
|------|-------------|
| `api/api.js` | **Single API client** — all backend calls go through here |
| `context/userContext.jsx` | Global user state (auth, profile, wallet) via React Context |
| `hooks/userAgent.jsx` | Device/user-agent detection hook |
| `next.config.js` | Next.js config (PWA, image domains, etc.) |
| `tamagui.config.ts` | Tamagui UI theme configuration |
| `tsconfig.json` | TypeScript config |
| `.prettierrc` | Prettier formatting rules |

## Subdirectories

| Directory | Purpose |
|-----------|---------|
| `pages/` | Next.js routes — each subfolder is a page |
| `components/` | Reusable UI components |
| `context/` | React Context providers |
| `hooks/` | Custom React hooks |
| `pages/styles.css` | Active global CSS, imported by `pages/_app.js` |
| `config/` | Environment-specific configuration |
| `utils/` | Shared utility functions |
| `public/` | Static assets (icons, images) |

## Pages (`pages/`)

**Hot path** — `newDepositChoice` is frequently modified.

| Route | Purpose |
|-------|---------|
| `index.jsx` | Entry / redirect logic |
| `home/` | Main dashboard |
| `login/` | Email/password login |
| `newSignUp/` | Registration flow |
| `newVerifyEmail/` | Email verification |
| `deposit/` | Legacy deposit |
| `newDepositChoice/` | New deposit method selector |
| `newAlternativeDeposit/` | Alternative deposit methods |
| `newBlockchainDeposit/` | On-chain deposit |
| `bitcoinDeposit/` | Bitcoin-specific deposit |
| `newSend/` | Send crypto flow |
| `newWithdrawal/` | Withdrawal flow |
| `innerTransfer/` | Internal transfer |
| `newMovements/` | Transaction history |
| `newTransactionDetail/` | Transaction detail view |
| `newTransactionComplete/` | Post-transaction confirmation |
| `newTransactionPending/` | Pending transaction state |
| `kycIntro/` | KYC onboarding intro |
| `kycPersonData/` | KYC personal information |
| `kycResidenceData/` | KYC address information |
| `kycIDFrontPhoto/` | KYC ID front capture |
| `kycIDBackPhoto/` | KYC ID back capture |
| `kycFacePhoto/` | KYC selfie capture |
| `kycCompleted/` | KYC completion screen |
| `profile/` | User profile / settings |
| `processing/` | Generic processing state |

## Components (`components/`)

UI building blocks. Naming convention: `PascalCase` directories, each containing an `index.jsx` or `index.tsx`.

| Group | Components |
|-------|-----------|
| **Tamagui (new)** | `TamaguiButton`, `TamaguiInput`, `TamaguiSelect`, `TamaguiCheckbox`, `TamaguiLink`, `TamaguiIconButton`, `TamaguiProgressBar`, `TamaguiSendModal`, `TamaguiGuide` |
| **Forms** | `Input`, `Select`, `FileUpload` |
| **Layout** | `Header`, `NewFooterNavigation`, `layout/` |
| **Modals** | `ErrorModal`, `HelpModal`, `MessageModal`, `ModalWithButton` |
| **Auth** | `logout/` (login and registration live in `pages/`) |
| **Transactions** | `NewSendConfirmationModal`, `Swaps/` |
| **UI utilities** | `Button`, `ButtonRequest`, `CustomSpinner`, `ProcessBar`, `ExchangeRateCard`, `NewInfoCard`, `CurrencySelect`, `ContactsList`, `Referral` |

## State Management

- **Global state**: `context/userContext.jsx` — wraps the app in `_app.js`; provides user, wallet, and auth data
- **No Redux** — context + local state only
- **Auth**: JWT stored in cookies (`js-cookie`); decoded with `jwt-decode`

## API Client

`api/api.js` is the **single point of contact** with the backend. It is one of the most-read files in the project.

- All fetch calls go through this file — do not make raw `fetch`/`axios` calls from pages or components
- Environment base URL comes from `config/environment/`

## For AI Agents

### Git & Pull Requests
- **Always open pull requests against `develop`.** Never against `main`. `develop` is the
  repository default branch on GitHub; `main` is the production line and receives changes
  from `develop`, not from feature branches.
- Branch off `develop` and keep the branch on `develop`.
- **Do not merge `main` into a feature branch.** It drags `main`-only commits into the PR
  diff, which makes `main` look like the correct base and hides the real change. If the
  branch is stale, rebase on `develop` or merge `develop` in.
- With `gh`, the base is explicit: `gh pr create --base develop`.
- **Write commit messages and pull requests in Spanish.** Subject in the imperative
  ("Corregir…", "Agregar…", "Remover…"), matching the existing history. Code, identifiers,
  and this documentation stay in English.

### Working Here
- Add new routes as subdirectories under `pages/` following the existing pattern.
- New reusable UI → `components/`, preferring Tamagui components for new work.
- All API calls must go through `api/api.js` — never call the backend directly from a component.
- Check `context/userContext.jsx` before adding new global state; extend it rather than creating parallel contexts.
- This is a PWA — test mobile viewport behavior (375px width) for any UI change.

### Styling
- Legacy pages use `styled-components` + SCSS
- New components should use **Tamagui** (`tamagui.config.ts` for theme tokens)
- Do not mix styling systems within the same component

### Testing Requirements
- Unit tests live in `tests/unit/` (Vitest + Testing Library). Run them with
  `npm run test:run`; coverage with `npm run test:coverage` (scope is
  `coverage.include` in `vitest.config.mjs` — add files you test).
- The build gate is `npm run build`. Do NOT use `npm run lint` as a gate:
  there is no ESLint config, so `next lint` drops into an interactive setup
  prompt and hangs non-interactive runs.
- Manually test on mobile viewport (Chrome DevTools device simulation) —
  this is a PWA.

- Before deleting static assets, search the entire PWA for reverse references,
  including literal public URLs, CSS, tests, and manifest icons. Preserve
  `public/favicon.ico`, which browsers can request without an explicit import.
  `tests/unit/static-assets.test.ts` checks local application imports, literal
  image URLs, and the PWA/browser icons.

### Common Patterns
- Pages import from `context/userContext.jsx` via `useContext(UserContext)`
- Conditional rendering based on `user` object from context
- Navigation via Next.js `useRouter()`

## Dependencies

### Key External Packages
- `next` 15.x — framework + routing
- `react` 18.x — UI library
- `tamagui` 1.x — new component system
- `styled-components` 5.x — legacy styling
- `jwt-decode` — token parsing
- `js-cookie` — cookie management
- `qrcode.react` — QR code display
- `react-webcam` — camera access for KYC
- `rsuite` — supplementary UI components
- `moment` — date formatting

### Internal
- [`wapu-app/survivors`](https://github.com/wapu-app/survivors) (`app_backend/`) — **separate repo**. All data comes from its Flask API over HTTPS; the base URL per environment lives in `config/environment/`. Never expect it as a local directory.
