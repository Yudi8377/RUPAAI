# RUPAAI product roadmap and release gates

This roadmap separates features present in the repository from launch requirements that still need evidence or owner decisions. A future direction is not a product commitment unless the owner confirms it.

## Current product baseline

- Simulator-first responsive web/PWA with 14 service modules; each category opens its own shareable in-app page and routes text consultations to a distinct specialist profile through one orchestrator.
- Every service module offers live camera, capture-selfie, and local-photo modes; camera requests are opt-in, with front camera by default and rear-camera guidance for nails.
- A Vercel serverless text-agent endpoint maps categories to separate system roles, requires explicit user consent, rejects media and unknown request fields, validates bounded text/output and timeouts, and keeps provider credentials server-side. Production fails closed unless the shared Upstash Redis REST limiter, HMAC key, and operator-set daily call ceiling are configured; it applies atomic per-minute per-IP and global daily request limits. Provider responses require `OPENAI_API_KEY` and `OPENAI_MODEL`; if these are missing, the client presents an explicitly labeled static local checklist rather than an AI answer. No provider or rate-limiter secrets are supplied/configured in the repository.
- Hair color can use the existing local MediaPipe segmenter; makeup and brow modules can use local Face Landmarker overlays for photos and live video. These models are downloaded externally and have not been validated on physical devices.
- Haircut, nails, skincare, spa, and other services without an integrated visual model present a camera/photo consultation reference only; no photorealistic cut, hand segmentation, medical skin analysis, or treatment outcome is simulated.
- General service examples are not a verified international standard, actual salon menu, pricing, availability, or booking system.
- PWA install guidance, app-shell caching, local PNG export, accessibility support, and Capacitor Android packaging for QA remain available. Service-module consultation results and optional captured/photo outputs can now be explicitly saved to browser IndexedDB and exported; records are not synced to a salon or server and can be removed locally. No accounts, salon-shared customer history, server-side media storage, payments, or operating salon workflow are implemented.
- Salon menu navigation was code-split and measured at 127–183 ms from click to a non-visual module heading across several local Chromium production-preview runs. This is not a pre/post baseline or real-device/network percentile; model downloads and AI-provider latency remain separate and unmeasured.

## Owner-confirmed direction — implementation not yet present

The owner confirmed a Bahasa Indonesia + English direction for personal users and salons, a higher-feature salon tier, and a directory that starts with Indonesia-wide but explicitly partial coverage before any international expansion. The current interface and specialist responses are primarily Indonesian; English localization and user-selectable response language are not implemented. The owner selected a mixed directory-supply approach (opt-in salons plus a licensed dataset/API), but the specific source and written rights are still open. The desired salon feature groups are verified profiles/catalogues, staff/branches and portfolios, leads/light analytics, and eventually booking/payments; none are implemented. Exact plan entitlements, legal operator/support responsibilities, verification operations, and numeric prices remain undecided.

Recommended sequence: keep consumer browsing free and recruit founding salons without charge for an Indonesia-wide partial-coverage pilot; start salon tools with verified profiles/catalogues, then staff/portfolio and leads; add booking/payments only after real operations, refunds, support, and local legal requirements are ready. Consider a monthly salon subscription after willingness-to-pay validation; this is a recommendation, not an approved price. Expand internationally only with rights-cleared data and local operations. Do not scrape or fabricate listings. See [SALON_DIRECTORY_PLAN.md](SALON_DIRECTORY_PLAN.md) for the proposed data model, source controls, and phase gates.

## Recommendations pending owner approval

- **AI provider:** use OpenAI as the first candidate because the existing server-side endpoint already supports the OpenAI-compatible chat-completions interface and only sends consented text (no camera/photo pixels). Choose a current low-cost text model via `OPENAI_MODEL` only after Indonesian and English quality/safety/latency tests and provider-retention review. Keep the adapter configurable; this is not an approved provider or model choice.
- **Visual release:** preserve all 14 modules and all three modes (live camera, selfie capture, photo-first) as requested. Keep the preview access-controlled until real-device camera tests and model commercial rights are verified. Label hair-color and makeup/brow overlays experimental; keep other categories explicitly consultation/reference-only. Do not advertise photorealistic haircut replacement. The current sandbox camera failure is not evidence of physical-device readiness.

## Potential product experiments — not commitments

Prioritize evidence and model coverage before expanding claims:

1. **Configure and evaluate the specialist-agent provider:** add server-side credentials in Vercel, verify provider terms, cost limits, rate limiting, prompt-injection controls, output safety, consent, and retention; run end-to-end tests against the real provider.
2. **Visual simulation roadmap:** validate hair-color and face overlays on real devices, then integrate rights-cleared hairstyle transfer and hand/nail tracking before promising additional visual try-ons.
3. **Local beauty knowledge prototype:** curate source-licensed, reviewed Indonesian/English material with provenance, jurisdiction, freshness, and citations before adding local retrieval or optional external search. See [LOCAL_AI_KNOWLEDGE_PLAN.md](LOCAL_AI_KNOWLEDGE_PLAN.md).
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

Personal and salon accounts, salon listing source/import, tenant-secure business management, **salon-shared/cloud customer history**, cloud photo storage, payments/subscriptions, bookings, depth-camera integrations, external knowledge search, a curated knowledge database, local generative language models, and adjacent beauty/fashion products are not implemented. The new IndexedDB reference library is user-managed and local to a browser profile; it is not a salon customer record system. The owner has confirmed the personal + salon directory direction, but the product/data/provider/legal specifications remain incomplete. Do not collect salon/customer data, scrape listings, or start billing by assumption. RUPAAI is not a dermatologist or validated clinical system; see [LOCAL_AI_KNOWLEDGE_PLAN.md](LOCAL_AI_KNOWLEDGE_PLAN.md) before expanding AI claims or data flows.
