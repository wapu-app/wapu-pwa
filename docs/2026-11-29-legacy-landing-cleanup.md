# Legacy landing cleanup

Created: 2026-11-29. Baseline: `d2352ce` (`develop`).

## Scope and plan

- [x] Refresh `develop` and create `chore/eliminar-landing-legacy`.
- [x] Build a static import graph, including lazy imports. Treat **every**
  existing page, app entry, configuration module, and build script as a root,
  not only `home` and `newSignUp`. Preserve all public routes and redirects.
- [x] Reverse-search every image candidate across all tracked PWA text,
  including CSS, documentation, tests, public URLs, and the manifest. Delete an
  image only when no consumer survives this cleanup; check basenames as well as
  paths because several legacy imports have incorrect relative paths.
- [x] Remove disconnected legacy components and global styles, update the
  current repository guide and remove obsolete manual Web3 installation steps.
- [x] Add regression checks for local/lazy imports, literal public image URLs,
  manifest icons, and the implicit browser favicon. Verify RED before removal
  (11 broken legacy imports), then GREEN after removal (3 passing checks).
- [x] Complete independent read-only review: no concrete regressions found;
  164 source/test files and 472 relative imports checked, with all 50 files in
  `pages/` and `app/` unchanged.
- [x] Run the complete unit suite separately from the build: 37 files and
  289 tests pass, without changing existing tests or their timeouts.
- [x] Run the production build with both local configuration and staging
  configuration (PWA/service worker enabled); both pass. Restore the original
  local environment file after the staging-config build. No deployment occurs.

## Removed islands

| Group | Files | Evidence |
| --- | ---: | --- |
| `landing/` | 22 | No incoming imports from outside the folder; obsolete marketing, QR and Ethereum experiments. |
| `styles/` | 4 | No application imports; SCSS and its compiled CSS/map reference the pre-split layout. The live stylesheet is `pages/styles.css`. |
| `components/AddToHomeScreen/` | 9 | No importer of its root component, including lazy imports. |
| `components/InputReadOnly/` | 2 | No application or test importer. |
| `components/Movement/` | 2 | No application or test importer; current history is implemented in `pages/newMovements/`. |
| `components/Navbar/` | 2 | No importer; current navigation uses `Burger` and `NewFooterNavigation`. |
| `components/SignUp/` | 2 | No importer; current registration is `pages/newSignUp/`. |
| `components/login/` and `components/loginMagicLink/` | 4 | No importers; current password and magic-link flows are in `pages/login/`. |

## Image-by-image reverse lookup

The consumer column records the **pre-deletion** reverse search. “None” means
no basename reference anywhere in the tracked PWA. Every listed consumer is
also removed; images shared with surviving code are retained.

| Removed image | Only previous consumers |
| --- | --- |
| `public/androidDownload.svg` | `landing/Contact/contact.jsx` |
| `public/background.svg` | `landing/Header/header.jsx` |
| `public/download.svg` | `landing/Contact/contact.jsx` |
| `public/ether.svg` | `landing/Features/features.jsx` |
| `public/etherIllustration.svg` | `landing/Features/features.jsx` |
| `public/firefox_install.png` | `components/AddToHomeScreen/AddToMobileFirefox.jsx` |
| `public/iconars.png` | None |
| `public/iconbrl.png` | None |
| `public/icons/Ic_Arrow_24px/Arrow24Left.svg` | None |
| `public/icons/Ic_Arrow_24px/Arrow24Right.svg` | None |
| `public/icons/Ic_Transaction_Black/Withdraw.svg` | None |
| `public/icons/Ic_round/ProfileUnread.svg` | None |
| `public/icons/arrow_forward_white_24dp.svg` | None |
| `public/icons/chevron_right_white_24dp.svg` | None |
| `public/icons/content_copy_FILL0_wght400_GRAD0_opsz24.svg` | None |
| `public/icons/email_black_24dp.svg` | None |
| `public/icons/group_add_FILL1_wght400_GRAD0_opsz24.svg` | None |
| `public/icons/help_black.svg` | None |
| `public/icons/help_outline_black_24dp.svg` | None |
| `public/icons/home_white.svg` | `components/Navbar/index.jsx` |
| `public/icons/info_black_24dp.svg` | None |
| `public/icons/invitations_black.svg` | None |
| `public/icons/lightbulb_black.svg` | None |
| `public/icons/lock_black_24dp.svg` | None |
| `public/icons/logout_black.svg` | None |
| `public/icons/movements_black.svg` | None |
| `public/icons/movements_white.svg` | `components/Navbar/index.jsx` |
| `public/icons/profile_black.svg` | None |
| `public/icons/reply_FILL0_wght400_GRAD0_opsz24.svg` | None |
| `public/icons/support_black.svg` | None |
| `public/icons/translate_black_24dp.svg` | None |
| `public/icons/verified_black.svg` | None |
| `public/icons/verified_white.svg` | `components/Navbar/index.jsx` |
| `public/icons/withdrawal_black.svg` | None |
| `public/icons/withdrawal_white.svg` | `components/Navbar/index.jsx` |
| `public/illustrationHeader.svg` | `landing/Header/header.jsx` |
| `public/iosDownload.svg` | `landing/Contact/contact.jsx` |
| `public/logoWAPU.ico` | None |
| `public/network.svg` | None |
| `public/questionMark.svg` | None |
| `public/vercel.svg` | None |

## Preserved deliberately

- Every file under `pages/` and `app/`, including legacy redirect targets and
  externally reachable recovery, verification, KYC and transaction pages.
- `public/favicon.ico`, which the browser can request without an import.
- `public/wapu_192x192.png` and `public/wapu_512x512.png` (PWA manifest),
  `public/wapu_logo_1.ico` (app metadata), and `public/logoWAPU.png` (layout).
- Images shared by the deleted Navbar and the current Burger, logout and
  Referral components. Removing an obsolete importer does not imply an image
  is obsolete.
- All dependencies, live component exports, environment/build behavior and
  historical `memory-bank/` documentation. No TypeScript migration or visual
  redesign is included.

## Verification and rollback

Baseline: 36 test files / 286 tests pass. Focused regression: the local-import
check fails on 11 legacy imports before cleanup and all 3 checks pass afterward.
Four temporary mutation probes also fail as expected when hiding a shared
imported image, a live literal public-URL image, a manifest icon, or introducing
a missing lazy import; all files are restored afterward and the checks pass.
The initial local production build passes. A full test run concurrent with that
build reaches two existing swaps tests' 5-second timeouts. The separate rerun
passes all 289 tests in 37 files, without changing code or timeouts. The second
production build, using staging configuration with PWA/service worker enabled,
also passes; the original environment file is restored afterward. Rocket's
regression scan reports zero dangling references. Prettier on the new test and
`git diff --check` pass. No development servers or containers are started.

This is one deletion-only runtime work unit (88 removed files), kept together
because the user requested a single cleanup PR. Its diff exceeds 800 lines
mostly through whole-file deletions; `size:exception` is recommended. No current
screen changes, so frontend screenshots are not applicable. Roll back the
cleanup commit to restore the legacy files without changing current routes.
