# Ostazi Anatomy static preview deployment

Status: preparation, not proof of deployment. Target: a separate static Pages project, never the production VPS/admin root.

## Owner prerequisites

1. A fresh short-lived Cloudflare credential entered privately in a local hidden-input console, scoped to Pages Edit on the approved independent account `a526fd4cc6eb78da5b6ef10b9a5440d0`. Do not send it in chat or place it in this repository, `.env`, shell history, logs or command-line arguments.
2. Confirmed Pages project name and custom anatomy subdomain. The proposed project name is `ostazi-human-atlas`; it has not been created by these instructions. DNS/domain binding may require the separate domain-owning account, while model files remain in the independent account.
3. A physical phone with Telegram for the requested hardware checks. Desktop viewport emulation does not satisfy this.

## Offline preparation

From `D:/ostazi-human-atlas`:

```powershell
npm ci --ignore-scripts
npm run check
npm test
npm run build
node scripts/verify-static-release.mjs
```

Use the already approved isolated Wrangler 4.170.0 installation outside the repository. Verify the actual executed CLI runtime against its official package integrity before supplying any credential. Do not activate the older Arabic-preview operator: it targets a different deliverable and remains disabled.

## Guarded publishing requirements

The publishing controller must pin the built manifest SHA256, independent account, project, branch and expected previous deployment; verify twice before one noninteractive upload; use an exclusive per-attempt gate; and bind the deployment commit marker to the candidate manifest. Credential handoff must be STDIN to a cleared child environment, never a CLI flag. Disable Wrangler dotenv loading and use an isolated disposable profile. Read project and deployment details back and validate all public payload hashes before reporting success. Project creation and custom-domain changes must each be explicit verified actions, never inferred from a successful build or automatic fallback.

Do not deploy production, change bot tokens/BotFather, use student data, consume the old upload attempt, or overwrite `ostazi.orderita.com` administration routes.

## Public URL acceptance

- HTTPS index and explicit explorer route return actual HTML; unknown paths return actual 404.
- All model/reference/font/license/provenance requests return expected MIME, bytes and hashes; no fake HTML success for missing assets.
- First visit defaults to English; Arabic toggle changes the full interface and names; both-language search works in either mode.
- All 2,234 base meshes and 15 toggles remain; 100% exploded inventory keeps every visible piece distinct; 0% restores source positions.
- Isolate/return/focus, history, layer presets, fullscreen, motion stop/reduced motion, age 20–85 and all three clipping axes work without shader errors.
- HRA references load only after selection, display their source/scope and keep every imported node/primitive selectable.
- Physical phone: pinch/rotation/tap, native back behavior, readable controls without overflow, no context loss and a recorded performance trace on named hardware. Capture actual phone screenshots. Check supported AR using user-initiated camera/session consent; unsupported devices explain the limitation.

Any failure remains unfinished. No build/test result alone proves production readiness, anatomical completeness or phone performance.
