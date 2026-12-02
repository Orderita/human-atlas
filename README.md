# Human Atlas

## Ostazi fork — 2026-12-02

This is an actual fork of `ashemag/human-atlas`, retaining its history, MIT notice, original 2,234 meshes, 3,432 concepts, 15 display layers and packed per-visible-piece exploded inventory. The upstream README below is retained as source documentation; the paused Vercel link is not the Ostazi deployment.

- English is the default interface. The top language switch changes the entire interface to Arabic; original English/source names remain available. Search accepts Arabic, English and source identifiers in either interface language. Arabic translations are editorial drafts and have not been independently clinically reviewed.
- Eleven teaching groups organize all fifteen original layers; none of those original toggles is removed.
- Isolate and return, focus, bounded zoom, sagittal/coronal/transverse visual sectioning, six layer presets, bounded undo/redo, native fullscreen where supported, auto-rotation and illustrative motion/age controls are included. These visual cuts are surface clipping, not CT slices or reconstructed organ interiors.
- Age 20–85 and the healthy-habits comparison are explicitly uncalibrated explanatory visual scenarios, not measured aging anatomy or a health prediction. Motion controls respect reduced-motion preferences and return to neutral. Packed exploded inventory suppresses motion so every visible piece remains separate.
- Eight official HRA male reference datasets add 447 traceable primitives for lungs/lobes, heart, liver, brain, large/small intestine and both eyes. They load only when selected as a reference. They are separate reference assemblies, **not spatially registered onto the BodyParts3D TARO body**. The brain is mirrored/resized Allen-derived reference anatomy. See [PROVENANCE.md](PROVENANCE.md) for each mesh, source, license, transformation and known gap.
- A ninth independent reference adds the thyroid gland from the official TotalSegmentator v2.0.1 s0189 segmentation: 5,892 source voxels, a reproducible unsmoothed 8,340-triangle surface and retained original mask. Sex is unreported; the NIfTI unit code is unknown and the millimeter interpretation is qualified using the source paper. It is not claimed to be male, clinically complete or registered to the body. See `public/THYROID-PROVENANCE.json`.
- Five explicitly listed cerebral ventricular meshes are corrected from the inherited cardiac display layer to nervous in memory; source metadata and geometry remain untouched. The adapter checks exact identities and retains each original `sourceSystem`.
- Natural colors and fine surface variation are illustrative render materials. They are not photographic tissue textures or proof of clinical accuracy.
- Telegram integration is progressive: browser use requires no account/key; Telegram initializes its native shell and BackButton only in a Telegram launch. `initData` is never logged, stored or transmitted by this static viewer. Integration remains an on-demand anatomy destination, never a permanent bottom-bar section in the student app.

### Local development and validation

Requires Node.js >=22.13. No `.env`, API key, bot token, PostgreSQL, server or paid API is needed.

```sh
npm ci --ignore-scripts
npm run check
npm test
npm run build
npm run preview
```

Open `http://127.0.0.1:4177/`. Only the built static `dist/` is a deployment payload. Do not publish the working directory, caches, raw download folders, local credentials or test outputs. The old Ostazi bot/admin repository remains separate at `D:/ostazi-bot-code`.

For a source rebuild, first obtain the exact official licensed files and reviewed hashes recorded in `public/HRA-PROVENANCE.json`, then run the offline converter with a reviewed source manifest:

```sh
node scripts/import-hra-reference.mjs PATH_TO_REVIEWED_SOURCE_MANIFEST.json
npm run provenance
npm test
```

The converter does not fetch remote data, read credentials, scrape the live site or infer model registration. Every node/primitive gets a distinct provenance entry.

### Static Cloudflare Pages

Cloudflare Pages serves `dist/` without a Worker/backend. The payload includes security/cache headers, explicit `/explorer.html` and `/miniapp/anatomy/` routes, a real 404, source/license notices and the Arabic font's OFL notice. `_headers` deliberately allows Telegram embedding. Source model `.gz` files are fetched as binary and decoded by the existing upstream gzip-aware loader.

See [DEPLOYMENT-RUNBOOK.md](DEPLOYMENT-RUNBOOK.md). No new Cloudflare deployment or custom-domain binding is confirmed until actual deployment/API/public URL readbacks succeed. Do not reuse the old preview's consumed upload gate or expired credential. Use only the approved independent account; do not use Orderita's storage account, change VPS routes or overwrite the administration site.

### Still incomplete — no 100% claim

- Independent review and registration of the newly added thyroid reference. The original empty test mask was excluded; a nonempty licensed source is now integrated separately, with its resolution and unit limitations disclosed.
- Registration of separate HRA organs onto the TARO body. Showing an HRA isolated organ is not evidence that it was accurately placed in the base body.
- Female United v1.10 + Pelvis v1.3: held until male completion as requested; no female assets are taken from the live site.
- Independent anatomical review of translations, memberships, materials, and teaching motions.
- Physical-phone and real Telegram end-to-end verification, including genuine pinch/tap, WebXR on supported hardware and phone screenshots. Responsive browser testing is separate evidence.
- A complete natural photographic texture set, medically calibrated age anatomy and clinical physiology are not claimed by the illustrative renderer.

---

An interactive 3D anatomy explorer built with React, Three.js, and shadcn/ui. Take the BodyParts3D adult male reference apart into **2,234 individually selectable meshes**, explore **15 anatomical systems**, and search **3,432 named concepts**.

**[Explore the live demo](https://human-atlas-seven.vercel.app)**

## Explore

- Orbit, zoom, and select structures directly on the body.
- Toggle individual systems or use skeleton and organ presets.
- Move from assembled anatomy to a spaced inventory of every visible piece.
- Search anatomical names and source identifiers.
- Isolate a selected structure and read its details.
- Use compact controls and detail panels on mobile.

## Run locally

Requires Node.js 22.13 or newer. No API keys or accounts are needed.

```sh
npm ci
npm run dev
```

Open http://localhost:3016. To build the static site, run `npm run build`; the output is in `dist/`.

## Validate

```sh
npm run check
node scripts/validate-atlas.mjs
node scripts/validate-interactions.mjs
npm run build
```

Validation covers mesh buffers, names and concept membership, nonoverlapping exploded layouts at desktop and mobile aspect ratios, search and inspection contracts, and tap-versus-drag handling. Browser interaction checks have exercised selection, system controls, search, isolation, rotation, and 390×844, 320×568, and 844×390 layouts. Phone controls stay clear of the exploded inventory, and isolated structures fit the space above or beside the detail panel. Physical-device performance and real multitouch hardware have not been tested.

## Anatomy data

The current viewer uses **BodyParts3D 4.0**, an adult male reference anatomy, licensed **CC BY 4.0**. It does not represent every human structure or variation. Individual source meshes are distinct from named concepts, which may group multiple meshes. Descriptions distinguish general system context from individual organ explanations.

Geometry is simplified for browser performance while retaining every source mesh. The packaged model contains 2,288,268 triangles and downloads approximately 33 MB of compressed geometry. Full credits, source links, and adaptation details are in [ATTRIBUTION.md](public/ATTRIBUTION.md).

This is an educational explorer, not a diagnostic or surgical tool.

## How it works

Geometry is merged into batches. Per-structure GPU textures control translation, visibility, and selection, while component geometry supports accurate picking. Exploded layouts pack only the visible pieces. Rendering updates when the scene changes; orbit controls remain responsive without thousands of separate draw calls.

The optional WebMCP tools expose anatomy search and inspection in compatible browsers. The visible interface works without them.

## Rebuilding geometry

The repository includes browser-ready geometry. Rebuilding it is optional: obtain the official BodyParts3D OBJ archive and English metadata tables, prepare the joined concepts and display-system mappings, run `scripts/convert-anatomy.py`, then `node scripts/optimize-anatomy.mjs` and `node scripts/compress-models.mjs`. Simplification uses a 0.2% relative error limit per structure.

## Deploy

Import this repository into Vercel as a Vite project. The included `vercel.json` configures `npm ci`, `npm run build`, and the `dist` output directory. It can also be served by a static host.

## License

Original application code is released under the [MIT License](LICENSE). **The anatomy data has its own CC BY 4.0 license**; preserve the attribution when redistributing it. Third-party dependencies retain their respective licenses.

Issues and pull requests are welcome. Please include reproduction steps and browser/device details for interaction problems.
