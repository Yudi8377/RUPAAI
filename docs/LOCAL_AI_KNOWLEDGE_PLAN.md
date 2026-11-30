# Local-first beauty guidance and knowledge plan

This plan separates the immediate menu/reference improvements from a future, evidence-based multi-agent system. It does not claim autonomous model training, medical capability, or validated diagnosis.

## What exists now

- The 14 salon categories are separate consultation pages with category-specific names, scopes, prompts, and safety notes, routed through **one server-side orchestrator and one provider request**. They are specialist profiles, not 14 independently trained or locally running AI models.
- The optional `/api/service-agent` endpoint accepts bounded service/goal text only after explicit consent and rejects media. If the API reports that provider credentials are missing, the browser shows a clearly labeled static category checklist; it does not present that fallback as AI analysis. A live provider response still requires server credentials and rate-limit settings.
- Hair/face visual inference can run locally after a user starts the relevant mode; the camera is not started automatically. Those overlays remain experimental.
- A user can now explicitly save a service note and, when a frame/photo exists, the current image to IndexedDB on that browser origin. The record stays on the device unless the user downloads and shares it. Users can remove a record or clear all RUPAAI references. This is a personal reference library, **not** a salon account, shared client chart, or cloud backup.
- Menu navigation was split from the initial app bundle. The shared service-module chunk is fetched on hover/focus or selection; the MediaPipe runtime remains deferred until visual processing starts. Local Chromium production-preview checks measured **127–183 ms** from menu click to a non-visual specialist page heading across several runs. Current build output: initial app JS **218.73 kB** (**69.72 kB gzip**), shared service-module JS **33.60 kB** (**10.82 kB gzip**), and deferred vision runtime **136.71 kB** (**40.87 kB gzip**). These figures show current output, not a pre-change comparison or real-device/network percentile. Model download, camera startup, and AI-provider response latency are separate paths and have not been benchmarked with a live provider.

## Proposed architecture

### 1. Keep user references and AI knowledge distinct

Personal references contain the user's chosen service, consultation text/result, and optional image. They are private-to-the-browser-profile records and must never be used as training data by default.

The knowledge base should contain reviewed information about services, ingredients, safety practices, and applicable local rules. It must not silently ingest a user's photos, consultation history, generated answers, or salon customer records.

### 2. Local-first retrieval and specialist routing

1. A coordinator classifies a request into a salon/beauty category and language, applies safety boundaries, and searches approved local knowledge first.
2. A category specialist composes a short, cited answer from the retrieved passages and the user's current request. A separate safety/evidence check rejects unsupported claims, missing provenance, or conflicts.
3. If local evidence is insufficient, the app can offer an **optional, explicit** external-search step. No image or identifying details are sent by default. The user should see what query will leave the device before proceeding.
4. External results are displayed with source title, publisher, URL, date checked, and applicable jurisdiction. Nothing is silently retained; saving a source to a local pack requires a separate user action and clear license/retention explanation.
5. Cached or saved knowledge is labeled with its source, language, jurisdiction, review date, and freshness status. Stale/withdrawn items are excluded or clearly marked.

A future local language model could be evaluated as an optional offline answer-drafting component, but that is not present today. Rules, local search, and approved reference material are not equivalent to a generative model. Downloading a capable model has device-storage, memory, speed, license, accessibility, and model-quality costs; compare those against a configurable server model before selecting a provider.

### 3. Knowledge update and provenance workflow

Each knowledge item should include a stable ID, title, publisher/author, original URL, publication and retrieval dates, language, jurisdiction, topic tags, license/permission basis, short excerpt or approved text, content hash, reviewer, review status, and next-review/expiry date. Store the minimum text needed under rights-cleared terms; do not scrape or redistribute copyrighted pages without permission.

Use an auditable lifecycle: `candidate → source/license checks → human review → published → recheck/expiry → update or withdraw`. Generated summaries may be proposed as drafts, but cannot certify their own accuracy or publish themselves. Preserve the original source and version history so corrections can be made.

### 4. Safety boundaries

- Skin and beauty guidance in this product is cosmetic education and consultation preparation, not a virtual dermatologist, clinician, diagnosis, prescription, or emergency service.
- Do not infer a medical condition from a face, skin, scalp, or nail image. Do not return treatment claims based on an unvalidated image model. For symptoms, reactions, pain, persistent changes, or other medical concerns, direct users to an appropriately licensed health professional; urgent symptoms need local emergency guidance.
- Keep provider choice, external-search permission, query retention, local knowledge retention, business access, and salon sharing explicit and configurable. Do not send local history to a salon or provider unless the user takes a separate, informed sharing action.
- Never allow retrieved pages, user prompts, or generated text to override system safety constraints, execute code, change app policy, or write directly into the published knowledge store.

## What “generate its own intelligence” can safely mean

An AI can draft a candidate summary or suggest a knowledge gap. It cannot be treated as a source of truth, independently verify licenses, or safely modify its model weights/application code just because it generated an answer. Any continuous-improvement loop should be **human-reviewed, source-backed, reversible, and opt-in**. Do not train on personal consultation history or photos without a separate legal basis, explicit consent, deletion controls, and a documented evaluation process.

## Suggested phases and acceptance gates

1. **Done in this branch:** reduce eager loading of service/vision code; make manual, local-only saving available for consultation results and captured/photo outputs; add deletion/export and privacy disclosure. Validate with production build and browser tests. Keep physical camera readiness unclaimed.
2. **Curated local knowledge prototype:** select lawful, authoritative Indonesian and English sources; obtain rights review; create versioned records and local full-text/category search. Require citations in every answer and show an honest “not enough evidence” response.
3. **Optional external lookup:** choose a search source/provider only after owner approval, privacy/retention review, cost limits, and allowlist design. Ask before sending the minimal query. Display citations and require explicit approval before any local save.
4. **Multi-agent evaluation:** test coordinator, category specialist, and evidence/safety review roles against bilingual salon cases and red-flag cases. Measure groundedness, citation correctness, latency, cost, refusal behavior, and regressions against a fixed test set. Do not market an agent as a medical specialist.
5. **Optional local model:** benchmark candidate models on target low/mid-range phones and browsers (download size, first-run latency, RAM, heat, battery, quality, and commercial rights) before deciding whether on-device generation is feasible.

No external search provider, local generative model, salon-shared history, or self-training loop is selected or implemented. Those need owner decisions and source/provider/legal review before development.
