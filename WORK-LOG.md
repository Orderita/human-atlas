# Ostazi Human Atlas fork work log

## 2026-12-02 — Source and scope checkpoint

- Owner explicitly requested an actual fork, not a replacement built from scratch.
- Cloned `https://github.com/ashemag/human-atlas.git` into `D:/ostazi-human-atlas`; upstream commit `1c38bf35c254a891200d3cedecfd57abebe83d8d`, local branch `codex/ostazi-anatomy-ar`. Full upstream history, MIT notice and `public/ATTRIBUTION.md` retained.
- The previous Ostazi viewer and frozen Cloudflare deployment are preserved. No production VPS, bot credentials, BotFather, secrets or old deployment gates were changed.
- The source contains 2,234 source meshes, 3,432 concepts, 15 display systems and an existing per-visible-piece packed exploded inventory. Preserve this implementation and its validation contracts.
- Examined `https://humanbodyatlas.com/explorer.html` through its public UI. The live website is a different implementation and dataset: it reports 3,163 male parts and names Z-Anatomy; its female UI reports 1,147 parts and discloses missing upper-body muscles and borrowed male bones. These site counts do not describe this repository and are not imported as proof of repository coverage.
- DECISION: preserve the MIT repository's code and licensed BodyParts3D data, recreate desired interactions without scraping or importing the live site's Z-Anatomy or female assets. Obtain additions from official versioned sources with an individual identity/license/hash ledger.
- DECISION: male completion precedes the female reference. Female HRA v1.10 and Pelvis v1.3 will be fetched from official HRA sources only; incomplete coverage and any reference alignment will be visible to students.
- DECISION: natural colors and procedural surface detail are illustrative render materials, not source scan textures or evidence of clinical accuracy.
- DECISION: an actual physical-phone test is required before claiming phone performance. A responsive browser viewport is not a phone; no physical device is currently attached.
- Public static preview deployment requires a fresh owner-entered short-lived token for the independent Cloudflare account and a verified project/subdomain route. Never use the Orderita storage account or overwrite its admin site. No credentials have been requested or used in this fork.

## Verification

Validation and release evidence will be appended after each coherent change. No success or completeness claim is inferred from a build alone.

## Implemented foundation and source evidence

- Created the actual public GitHub fork at `https://github.com/Orderita/human-atlas`; GitHub confirmed `fork=true` and parent `ashemag/human-atlas`. `upstream` retains the original repository; `origin` is the fork. The previous bot repository is not replaced.
- English is the first-visit default. A top-level English/Arabic switch controls interface direction, labels, search results, source names, accessibility labels and descriptions. Arabic text is editorial, not clinically certified. Search works with either language, normalized Arabic spelling and source IDs.
- Preserved the original 2,234 meshes / 3,432 concepts / 15 layers and original independent-piece packed explosion. Eleven teaching groups sit above the existing layers. Added six presets, isolate/return/focus, bounded zoom and history, native fullscreen, reversible section clipping, auto-rotation, and explicitly illustrative motion/age controls.
- Added genuine capability-checked WebXR AR, with a user-initiated session, frozen model snapshot and cleanup back to the normal viewer. Unsupported hardware has a disabled explanatory control. Unit tests are not hardware verification.
- Converted eight official versioned HRA male references into 447 independently identified selectable primitives / 905,099 triangles. Original GLBs total 77,599,332 bytes. References are lazy loaded separately, not falsely registered onto the original body. Every primitive retains source asset/version, node path, original material color, transform, license and hashes.
- Sources: brain male v1.4; left/right eye male v1.3; heart male v1.3; large intestine male v1.3; liver male v1.2; lung male v1.4; small intestine male v1.2. The exact official URLs and per-object CC BY 4.0 evidence are in `public/HRA-PROVENANCE.json`; the complete rendered-mesh ledger is `PROVENANCE.md` and `public/PROVENANCE.json`.
- Preserved original English/Latin/source identities. Two HRA bronchial crosswalk conflicts are explicitly flagged: the source nodes for the right anterior basal and right apical bronchus disagree with crosswalk labels. Node-derived labels are used with the original contradictory labels retained, not silently declared anatomically resolved.
- DECISION: selected compound organs and whole-reference assemblies retain natural colors. Teal identifies a single selected mesh only; selecting every mesh must not turn a whole lung or heart teal.
- DECISION: Telegram is a progressive shell around the static viewer. It loads the official SDK only for Telegram launch parameters, does not read/log/store/transmit initData values, and uses BackButton to close panels before leaving. This does not claim that a deployed bot link already points at this new build.

## Dependency and test hygiene

- Removed unused server/RSC/scaffold tooling from this static fork and updated Vite within major version 8, from 8.0.13 to 8.4.0. No major dependency upgrade and no bot/backend dependency change.
- Full `npm audit --json` on 2026-12-02: **0 vulnerabilities**, including development dependencies. Evidence is outside the repository at `D:/ostazi-releases/20261202-human-atlas-sources/qa/dependency-audit-final.json`. This is a registry advisory result at that time, not a security guarantee.
- Corrected the test command to include both `app/*.test.mjs` and `test/*.test.mjs`. An earlier command omitted ten localization/history tests; it is not treated as the complete suite. The expanded intermediate run passed **27/27** before the later metadata, thyroid and release-verifier tests, plus all atlas/interactions/reference/motion validators; TypeScript passed. Evidence: `qa/test-03.txt`, `qa/checks-03.json` in the external evidence folder. The final complete suite is **43/43**, recorded below.
- A Windows test-launch wrapper initially used incorrectly formatted ComSpec separators and did not run the suite. Corrected the cleared child environment to native backslash paths. Four generated directories (`-c`, `.exe`, `net use`, `node scripts`) contained no files and were removed using empty-directory-only deletion. The real `test/` directory and its ten tests were retained.
- QA reports, download archives, caches, generated dist and release manifests stay outside tracked source (or in existing ignored `outputs/`). No actual `.env`, credentials, token or student data was read or added.

## Thyroid source gap resolved — independent reference, not body registration

- The initial thyroid search was blocked: BodyParts3D thyroid cartilage is not the gland, the inspected HRA catalog/united-male reference had no gland mesh, one bounded candidate download returned HTTP 403, and the official TotalSegmentator fast test mask contained zero nonzero voxels. Those candidates remain excluded; this was an intermediate research result, not the final thyroid status.
- Subsequently obtained the nonempty `s0189/segmentations/thyroid_gland.nii.gz` from the official **TotalSegmentator v2.0.1**, Zenodo DOI `10.5281/zenodo.10047292`, **CC BY 4.0**. ZIP64 directory and entry retrieval used HTTP 206 ranges: 14,283,988 response-body bytes across the three examined candidates, not the full 23.6 GB archive. The archive-wide MD5 was not verified and is not claimed to be.
- Retained the exact 88,261-byte source mask, SHA256 `34bd5856b80c6da0780f07ca88814acf4772a58bf024ab12f897dcbaba6c1993`, ZIP-entry CRC32 `3ce1c7a5`. It contains 5,892 labeled voxels in one six-connected component, with no labeled voxel touching the image boundary. Two other candidate masks touched a superior boundary and were excluded.
- The offline converter creates a reproducible, unsmoothed and undecimated 0.5 isosurface: **4,172 vertices / 8,340 triangles**, closed indexed topology, gzip payload **67,298 bytes**. Tests back-map rendered vertices to the real mask boundary; no invented gland geometry, CT upload, inference service or remote key is used.
- DECISION: keep this CT gland as a ninth **independent reference**, with `patientSex: unreported` and `renderedSex: unspecified`; never relabel it male or imply registration onto the TARO body. The source NIfTI spatial-unit code is **0 (unknown)**. Millimeters are interpreted from the primary TotalSegmentator paper's stated 1.5-mm dataset resampling and the matching released mask spacing; the header itself does not declare them. Both qualifications remain in the public provenance and reference scope.
- DECISION: preserve the source sform and apply the proper right-handed viewer basis **`[-R,S,A]`**, determinant +1, then meters conversion and stage translation. Viewer +X is patient left, +Y superior, +Z anterior. Direction regression tests compare actual BodyParts3D sternum, vertebral and kidney landmarks, rather than only repeating the converter's own coordinate assumptions.
- The complete per-mesh ledger now covers the original **2,234** BodyParts3D parts, **447** HRA primitives and **one** CT thyroid surface. `public/THYROID-PROVENANCE.json`, `PROVENANCE.md`, `public/PROVENANCE.json` and attribution retain source identities, exact hashes, licenses, extraction limits and transformations. Published provenance recursively removes local absolute paths. The original HRA and BodyParts3D source payloads remain unchanged.

## Scoped metadata correction and interaction hardening

- Corrected exactly five inherited cerebral ventricular structures from the cardiac display layer to nervous: `FJ1730/FMA78454` third ventricle, `FJ1731/FMA78469` fourth ventricle, `FJ1752/FMA75351` interventricular foramen, `FJ1767/FMA78450` left lateral ventricle, and `FJ1814/FMA78449` right lateral ventricle. Display counts change from cardiac 23 to 18 and nervous 139 to 144; all 2,234 source meshes and concept memberships remain intact.
- DECISION: use an explicit source/version/identity-checked in-memory adapter, retaining `sourceSystem: cardiac`. Do not guess from substrings or rewrite the public atlas, source labels, concept mappings or geometry. Independent references pass through unchanged; source-signature drift fails closed with the existing load error UI. Four regression tests cover the ledger and invariants.
- Independent references open with their natural palette and no synthetic select-all state. Only a single selected mesh is teal. Independent-reference captions use the real source scope, including the thyroid's unreported sex; the body floor/platform is hidden for these reference stages.
- Camera framing measures actual control obstacles and responds to panel expansion, section controls and viewport changes. Portrait controls and landscape side panels reserve the visible model area. Explicit isolated-reference auto-rotation works, pauses for packed inventory or reduced motion, and exposes its pressed state. Narrow landscape header controls were separated in the final CSS patch.
- DECISION: prefer framing around real control bounds over a fixed mobile camera offset. Preserve the original packed inventory, geometry, source-layer toggles and selection contracts while changing the available viewport.

## Final local verification checkpoint — 2026-12-02

Evidence root: `D:/ostazi-releases/20261202-human-atlas-sources/qa/`. These results cover the local fork and built static payload, not a new public deployment or a physical phone.

| Check | Verified result | Evidence |
| --- | --- | --- |
| TypeScript | `npm run check`, exit 0 | `final-06-check.txt`, `final-06-results.json` |
| Complete suite | `npm test`, **43 passed / 0 failed / 0 skipped**, exit 0 | `final-06-test.txt`, `final-06-results.json` |
| Static production build | `npm run build`, exit 0 | `final-06-build.txt`, `final-06-results.json` |
| Static payload verification | Exit 0; **79 files / 131,826,332 bytes** | `final-06-release.txt`; ignored `outputs/release-manifest.json` |
| Dependency advisory audit | **0 vulnerabilities**, including development dependencies | `dependency-audit-final.json` |
| Previous-build HTTP readback | All 77 serveable payload files matched SHA256; 3 HTML routes, 6 genuine 404s, POST 405 and HEAD length passed | `final-05-http.json`; applies to manifest `25b4dd44d1d5b3ddebd9a69c8973448d3d959f3bcf0fcc0a66537524b327a834`, not final-06 |
| Final-06 delta HTTP readback | 76 unchanged file hashes retain final-05 evidence; all 3 changed payloads were downloaded and SHA256-matched; 3 HTML routes, 6 genuine 404s, stale assets 404, POST 405 and HEAD length passed | `final-06-http.json` |
| Final candidate secret scan | 87 candidate paths, 63 text files and 24 binaries; no forbidden credential paths or high-confidence secret-pattern hits; Code/document whitespace check passed with the verbatim upstream OFL notice excluded | `final-06-secret-scan.json` |

- Final-06 manifest SHA256: **`2ecfd85c727908648feab234b0e43fb4921236acaf8f77a82df3a596fda9728a`**. The verifier reports `uploaded: false`. A public URL, Cloudflare headers or domain binding are not inferred from this local artifact.
- Closed a release-verification gap: every expected public file must exist in `dist/` with equal byte length and SHA256, including raw/gzip geometry and source/provenance notices. Unexpected output, unsafe paths and oversized individual files are rejected. Four isolated fixtures cover a valid payload, missing model chunk, same-length stale raw/gzip bytes and unexpected output.
- Browser checks before the final-06 CSS/ARIA patch exercised English default, whole-UI Arabic/RTL and Arabic search; original independent-piece explosion; isolate/return; lung-part selection; the real thyroid reference; illustrative age and motion; section axes; and undo/redo. Responsive portrait and landscape checks are desktop browser evidence only. Final-06 targeted readback passed at 700 × 390 (English, separated header controls, no horizontal overflow) and 390 × 843 (Arabic/RTL, both lungs visible, no horizontal overflow). The independent-reference floor/horizon is absent. Reference auto-rotation exposes aria-pressed=true and can be paused back to false; application error/warning logs were empty. These are desktop-browser viewport tests, not physical-phone or touch-hardware evidence. See final-06-browser.json.
- Native fullscreen was invoked in the in-app browser, but the browser did not provide a conclusive observable result: **inconclusive**, not a pass. Unsupported AR has a disabled explanatory control; no supported XR hardware was tested. No real-phone screenshots or pinch-performance result exist.
- The build retains a large-chunk warning (approximately 1.107 MB JavaScript / 306 KB gzip). Successful build, batched rendering and local load observations do not establish low-end-phone frame rate, live-network load time or a clinical-quality claim.
- Implementation committed as `5f6047b92b1a2114541ec453df552e88ab1b95fa` (`feat(anatomy): add bilingual Ostazi atlas and licensed organ references`) and pushed to the actual fork branch `origin/codex/ostazi-anatomy-ar`. Git remote readback returned that exact commit. This is source publication only: no Cloudflare deployment, production route or bot link was changed.

## Deliberately incomplete / evidence limits

- The thyroid gland is now integrated as an independent source reference; anatomical review and organ-to-body registration remain unfinished. The earlier empty test mask is still excluded. This does not close male anatomical completeness.
- The inherited lymphatic layer remains; a single HRA mesenteric node is not a complete lymphatic system. No completeness claim is made.
- HRA organ-to-TARO registration, independently reviewed anatomy/translation, photographic tissue textures, measured age anatomy and physiological simulation remain open. Surface clipping is not volumetric imaging or reconstructed internal tissue.
- Female remains held until male completion, as requested. It will be sourced from official HRA United Female/Pelvis rather than scraped from the live site.
- No physical phone is attached. Browser-responsive QA, unit tests and desktop screenshots cannot establish actual phone performance, pinch handling, Telegram hardware integration or native AR support. These remain required acceptance checks.
- BLOCKED — WAITING FOR OWNER: a fresh privately entered, short-lived Pages credential for the approved independent account; confirmed project/custom anatomy subdomain binding; and access to a physical phone with Telegram for genuine phone screenshots and performance checks. The prior token is expired. No new deployment, DNS/VPS route, production bot token or BotFather setting has been changed.

- DECISION: preserve the exact original Noto Sans Arabic OFL license text, including its inherited line-21 trailing whitespace. The staged whitespace gate excludes only `public/fonts/NotoSansArabic-OFL.txt`; no source, UI or other documentation is exempted. The first all-file staged gate correctly stopped before committing; no license or built payload bytes were changed.

- DECISION: this fork had no configured Git author identity. Use the explicit per-commit role identity `Ostazi automation <automation@ostazi.invalid>` (reserved non-deliverable domain), rather than guessing an owner identity or changing global Git settings. The first commit attempt made no commit and changed no source.

## Source publication closeout

- The implementation commit contains the verified source, licensed derived assets and provenance. A separate documentation-only closeout records the confirmed commit and publication evidence; no functional payload changed after final-06 verification.
- Git secret/path checks rejected no candidate, and no `.env`, generated build, QA download archive, credentials or student data is tracked. The exact OFL-notice whitespace exception is documented above.
- The local preview is `http://127.0.0.1:4177/`; it is a local workstation service, not a deployed public URL. Evidence for source and final branch readback is stored externally as `qa/source-publication-final.json`.
