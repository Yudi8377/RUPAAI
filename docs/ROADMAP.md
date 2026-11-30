# RUPAAI product roadmap and release gates

This roadmap separates features present in the repository from launch requirements that still need evidence or owner decisions. A future direction is not a product commitment unless the owner confirms it.

## Current product baseline

- Simulator-first responsive web/PWA with 14 service modules; each category opens its own shareable in-app page and routes text consultations to a distinct specialist profile through one orchestrator.
- Every service module offers live camera, capture-selfie, and local-photo modes; camera requests are opt-in, with front camera by default and rear-camera guidance for nails.
- A Vercel serverless text-agent endpoint maps categories to separate system roles, requires explicit user consent, rejects media and unknown request fields, validates bounded text/output and timeouts, and keeps provider credentials server-side. Production fails closed unless the shared Upstash Redis REST limiter, HMAC key, and operator-set daily call ceiling are configured; it applies atomic per-minute per-IP and global daily request limits. Real responses require `OPENAI_API_KEY` and `OPENAI_MODEL`; no provider or rate-limiter secrets are supplied/configured in the repository.
- Hair color can use the existing local MediaPipe segmenter; makeup and brow modules can use local Face Landmarker overlays for photos and live video. These models are downloaded externally and have not been validated on physical devices.
- Haircut, nails, skincare, spa, and other services without an integrated visual model present a camera/photo consultation reference only; no photorealistic cut, hand segmentation, medical skin analysis, or treatment outcome is simulated.
- General service examples are not a verified international standard, actual salon menu, pricing, availability, or booking system.
- PWA install guidance, app-shell caching, local PNG export, accessibility support, and Capacitor Android packaging for QA remain available. No accounts, server-side media storage, payments, or operating salon workflow are implemented.

## Owner-confirmed direction — implementation not yet present

The owner confirmed a Bahasa Indonesia + English direction for both personal users and salons, with a higher-feature salon tier and a directory aimed at Indonesia and eventually international markets. The current interface and specialist responses are primarily Indonesian; English localization and user-selectable response language are not implemented. Exact plan entitlements, launch jurisdictions, pricing, directory data source/licensing, verification operations, and legal operator/support details remain undecided. No salon data, account tiers, bookings, or payments are implemented today.

Recommended sequence: launch a transparently limited Indonesia pilot using salons that opt in or a rights-cleared dataset; build personal and salon accounts with verified claims and tenant isolation; add countries, booking, and transactions only after source rights, local requirements, and operating responsibilities are confirmed. Do not scrape or fabricate listings. See [SALON_DIRECTORY_PLAN.md](SALON_DIRECTORY_PLAN.md) for the proposed data model, source controls, and phase gates.

## Potential product experiments — not commitments

Prioritize evidence and model coverage before expanding claims:

1. **Configure and evaluate the specialist-agent provider:** add server-side credentials in Vercel, verify provider terms, cost limits, rate limiting, prompt-injection controls, output safety, consent, and retention; run end-to-end tests against the real provider.
2. **Visual simulation roadmap:** validate hair-color and face overlays on real devices, then integrate rights-cleared hairstyle transfer and hand/nail tracking before promising additional visual try-ons.
3. **Consultation note/export:** an on-device summary of chosen service, goals, color/preset, and preview for a stylist; never present it as a guaranteed result.
4. **Diverse-device and accessibility testing:** test across skin tones, hair textures, lighting, poses, languages, reduced motion, keyboard/touch use, and low-end devices.
5. **Salon operations, only with a real operator:** verify menu, prices, durations, qualifications, safety/patch-test steps, availability, cancellation policy, support channel, privacy/legal basis, and booking backend before appointments or payments.

## Release gates

1. **Product and operator decisions:** define personal vs salon plan entitlements, launch jurisdictions, legal operator identity, official support contact, pricing, and free/paid model.
2. **Salon-data rights and operations:** select direct onboarding, a licensed dataset/API, or another rights-cleared source; specify source provenance, verification, correction/opt-out, refresh, deduplication, and per-country coverage. Do not scrape or invent listings.
3. **Privacy and legal review:** update and professionally review notices and terms for the confirmed operator, audiences, markets, salon data, provider subprocessors, and data flows. Existing pages explicitly describe a prototype and are not final commercial terms.
4. **AI/model and supply-chain review:** verify commercial rights for hair/face models and visual assets; evaluate the LLM provider, data retention, model safety, provider spend budget, abuse protection, and configured shared rate limits. Pin/checksum remote assets where practical and re-run `npm audit`.
5. **Real-device validation:** test all three camera/photo modes, permission denial/standalone retry, local export, hair/face overlays, diverse appearance/lighting, and low-powered iOS/Android/desktop devices. Automated camera tests remain simulated.
6. **Production operations:** select and verify the intended production host/domain; deploy a release candidate only after legal/data/provider gates, externally verify assets and HTTPS, and document rollback/monitoring. A protected Vercel staging/preview deployment exists from the active branch, but the project is not configured for automatic repository deployments and there is no production release.
7. **Distribution:** sign any Android release build; validate native iOS on macOS/Xcode before any store submission. A CI debug APK is QA-only.

## Deferred / not yet implemented

Personal and salon accounts, salon listing source/import, tenant-secure business management, customer history, cloud photo storage, payments/subscriptions, bookings, depth-camera integrations, and adjacent beauty/fashion products are not implemented. The owner has confirmed the personal + salon directory direction, but the product/data/provider/legal specifications remain incomplete. Do not collect data, scrape listings, or start billing by assumption.
