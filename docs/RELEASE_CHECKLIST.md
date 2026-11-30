# RUPAAI release-readiness checklist

Use this checklist before calling any RUPAAI build a public beta or commercial release. A successful CI build is necessary, but it does not prove that camera permissions, segmentation quality, browser compatibility, privacy disclosures, or production hosting work for real users.

## Automated checks

- [ ] Latest commit on the release candidate has successful quality, browser-smoke, and Android debug workflows.
- [ ] `npm ci`, TypeScript, `npm run test:unit` (including API handler tests), Vite build, and `npm run test:e2e` pass.
- [ ] The built application is served from the intended production URL and asset paths load without 404s.
- [ ] Browser console has no uncaught runtime errors during the smoke test.

## Camera and vision smoke tests

- [ ] Camera permission is requested only after the user activates the camera in a service module.
- [ ] Verify all three modes (live, selfie capture, local photo), front/rear camera guidance, and back navigation across all 14 modules.
- [ ] Denying permission shows a useful Indonesian error and leaves the page usable.
- [ ] No-camera / unsupported-browser path explains the HTTPS or localhost requirement.
- [ ] Starting and stopping the camera repeatedly does not leave the camera indicator on.
- [ ] Leaving or refreshing the page releases the camera stream.
- [ ] Hair ImageSegmenter and Face Landmarker runtime/models both load on a clean browser profile with network access; separately verify photo makeup detection.
- [ ] GPU initialization failure falls back to CPU; a total model/network failure or no-face result is communicated clearly.
- [ ] Hair color switching updates live preview without restarting the camera/model; makeup palette and intensity changes update the photo overlay.
- [ ] Hair mask edges and color appearance are reviewed in daylight, indoor light, dark/light hair, curly/straight hair, glasses, and varied head poses.
- [ ] Exported PNG orientation, hair-color alignment, makeup regions, and appearance match the photo preview closely enough for the stated experimental purpose.
- [ ] Test JPG, PNG, WebP, invalid formats, and 10 MB boundary behavior; confirm photos resize to a 1,280 px longest edge.
- [ ] On camera- and photo-preview flows, verify the selected image/frame is never sent to an application backend; confirm photo replacement/removal releases old local object URLs.
- [ ] Check local-photo PNG dimensions, colors, and orientation on supported desktop and mobile browsers; export stays disabled until either hair-color or makeup processing is ready and failures remain clearly described.
- [ ] Review manual shades/intensity and preset combinations on varied skin tones, poses, lighting, and image orientations; the demo's fixed sample landmarks must never be used for user photos.

## Privacy, accessibility, and product honesty

- [ ] Confirm in browser devtools that camera frames/photo pixels never reach the AI endpoint; only consented service/goal text is sent to the configured provider. Verify provider retention and logs.
- [ ] Verify privacy disclosure explains local visual processing, limits/resizing, third-party model downloads, and consented AI text processing.
- [ ] All interactive controls are keyboard reachable and have visible focus.
- [ ] Test layout at 320px mobile width, common phone widths, tablet, and desktop.
- [ ] Haircut/service modules clearly distinguish real local overlays from references; makeup/alis overlays are experimental and not certified or photorealistic.
- [ ] Fourteen modules are described as general, non-exhaustive consultation references—not an international standard, verified menu, price list, or booking system.
- [ ] Review all external models/assets and the configured LLM provider for license, retention, cost, and supply-chain suitability.

## Commercial release blockers

- [ ] Confirm production host/URL/HTTPS/domain/rollback; keep `OPENAI_API_KEY`, `OPENAI_MODEL`, Upstash credentials, and HMAC secret server-side only. Set an owner-approved `RUPAAI_DAILY_REQUEST_LIMIT` based on a provider-cost budget, configure/test the production limiter, and verify provider spend controls before activating specialist prompts.
- [x] Add baseline Chromium smoke tests and a repeatable `npm run test:e2e` command.
- [x] Add unit coverage for confidence/category-mask compositing and Chromium smoke coverage for simulated-camera permission, repeated start/stop, and local PNG download.
- [ ] Verify real MediaPipe output, mirrored PNG pixel alignment, visual quality on physical devices, and Android WebView camera permissions; the automated camera/model path is simulated or deliberately blocked.
- [x] Run `npm audit` against the current lockfile on 29 November 2026: zero known advisories. CI now fails on high/critical npm advisories; rerun the audit on each release candidate.
- [x] Self-host DM Sans and Playfair Display and publish their SIL Open Font License notices, plus direct runtime package notices at `/licenses.html`.
- [ ] Complete security and dependency review, including provenance and commercial-license verification for separately downloaded hair-segmentation and Face Landmarker models; pin/checksum external model assets where practical.
- [ ] Decide whether salon accounts, consent, photo retention, customer history, and billing are in scope; do not collect/store customer photos before controls and policies exist.
- [ ] Complete cross-device testing on physical devices, including at least one lower-powered mobile device.
- [ ] Confirm the product operator's legal identity, target market/jurisdiction, and verified customer-support channel; have privacy and terms reviewed for that scope before charging customers.

## Current known status — checked locally on 29 November 2026

- Typecheck, production build, Android asset sync, 22 Vitest tests, 6 Node API tests, 15 Chromium smoke tests, `git diff --check`, and `npm audit --audit-level=high` (zero advisories) passed locally on 29 November 2026.
- Browser smoke uses a simulated camera, exercises all three module modes and a mocked specialist endpoint, and blocks remote visual model downloads. It does not establish successful real-provider integration, live inference quality, or physical-device camera behavior.
- Camera frames/photo pixels stay in the browser; the serverless agent accepts only consented text. The real provider is not configured in this repo, and a mocked test is not proof of provider performance or retention behavior.
- Visual model unit tests use synthetic/mocked data; makeup/brow demos use sample landmarks. No cross-device or diverse appearance review has been completed.
- Hair recoloring now requires both the segmenter's hair category and its confidence score, preventing a high hair probability from tinting pixels classified as skin/background. Regression coverage passes; real-photo mask quality still needs device testing and remains experimental.
- The latest Vercel staging deployment is `READY` for commit `73ec663f` on `arena/1fa293e2-rupaai`: `https://rupaai-commercial-preview-ek12qsg0g-hobby-ed84.vercel.app`. It belongs to project `rupaai-commercial-preview` (`prj_HCjNLOYinxxaHqxCfrr1YfLHU4HJ`) but is protected by team access (not publicly accessible without required Vercel authentication). The project environment-variable list is empty, so live AI/Upstash remain unavailable and the UI displays a clearly labeled local checklist fallback. No custom domain; this is not a production release. An initial auto-target deployment was canceled immediately before alias assignment. The production workflow must not target this project.
- The owner confirmed Indonesian + English targets, an Indonesia-wide but partial first directory, mixed opt-in plus licensed-data sourcing, and all four salon feature groups (profiles/catalogues, staff/branches/portfolio, lead/analytics, booking/payments). UI localization, accounts, salon data, written source rights, and these business tools are not implemented; specific partners, verification operations, and plan entitlements remain open. The owner requested a pricing recommendation; the suggested free directory/founding-salon pilot then monthly salon tier is not yet approved.
- The model's commercial license/provenance, physical-device testing, legal operator/support details, provider/data rights, and final pricing remain open. Do not call the product commercially ready or charge users based on local CI alone.
