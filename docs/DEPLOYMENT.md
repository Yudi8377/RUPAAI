# RUPAAI deployment guide

## Deployment source of truth

- Intended/previous URL recorded in the repository: https://rupaai.vercel.app (not live-verified for the current release candidate)
- Intended hosting: Vercel static deployment (current production deployment not verified)
- Application source of record: GitHub repository `Yudi8377/RUPAAI`
- Production deployment workflow: `.github/workflows/deploy-production.yml`

A previous deployment record (`dpl_58JdQeBkKMJtxQjp1XmQ4g2UKdXA`) was built from commit `e4170ebaac9eadf8edeb41a6100f662213ed839a`. This is historical evidence only; a Vercel deployment showing `READY` does not prove that current `main` is live or externally verified. Check the deployed commit in Vercel and test the public URL, camera flow, and model download before treating a release as validated.

The connected Vercel account search on 29 November 2026 initially returned no RUPAAI project. At the owner's request, Vite project `rupaai-commercial-preview` was created in the connected Hobby team (project ID `prj_HCjNLOYinxxaHqxCfrr1YfLHU4HJ`) and received the default `rupaai-commercial-preview.vercel.app` domain. The repository is not linked for automatic Git deployments; the latest staging deployment was created from commit `73ec663f0dbd3296aa65a52f434ba864de152293` on `arena/1fa293e2-rupaai` and is `READY` at `https://rupaai-commercial-preview-ek12qsg0g-hobby-ed84.vercel.app`, with aliases assigned. The connected team has deployment protection enabled (`public: false`), so access may require Vercel authentication; the Vercel project environment-variable list is empty, so there is no real-provider inference. The browser now shows a clearly labeled local checklist if the provider is unconfigured. An initial deployment request with an automatic target resolved to `production` and was immediately canceled before alias assignment; subsequent deployments were explicitly targeted to staging. No custom domain or commercial production deployment exists. Do not point the production workflow at this preview project: `.github/workflows/deploy-production.yml` deploys `main` with `--prod`. For any production project, configure its own repository variables `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID`, plus the `VERCEL_TOKEN` secret. Do not make the repository public to enable deployments.

## Build and validation

Run these commands before release:

```sh
npm ci
npm run typecheck
npm run test:unit
npm run build
npx playwright install chromium
npm run test:e2e
```

The GitHub Actions quality workflow checks TypeScript, unit/API tests, audit, and the Vite production build. The Chromium smoke workflow covers page rendering, camera denial, the three service-module modes, local photo/capture, a mocked specialist response, module navigation, makeup controls, and privacy disclosures. The suite deliberately blocks visual model downloads and mocks the AI endpoint; it does not prove real provider integration, real model inference, physical camera operation, or visual quality.

## Hosting configuration

`vercel.json` sets baseline browser security headers and long-lived immutable caching for Vite assets. Vercel also discovers the serverless text-agent handler in `api/service-agent.mjs`. Configure `OPENAI_API_KEY` and `OPENAI_MODEL` as server-side Vercel environment variables; optionally set `OPENAI_API_BASE_URL` for an OpenAI-compatible endpoint. Never use `VITE_` prefixes for provider secrets. Production additionally requires `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, a random `RUPAAI_RATE_LIMIT_HMAC_SECRET`, and an operator-chosen `RUPAAI_DAILY_REQUEST_LIMIT` derived from a provider-cost budget; otherwise the endpoint fails closed. When the provider credentials are missing, the browser shows an explicitly labeled static category checklist instead of presenting an AI answer; this fallback does not activate or bypass the server-side provider/rate-limit configuration. The endpoint accepts only consented bounded service/goal text, rejects media and unknown fields, enforces atomic shared limits (8 requests per minute per HMAC-hashed client IP plus a global UTC-day request ceiling), and does not store raw IP addresses in Redis. The local development fallback is process-local only and is not production-safe. This limiter does not replace provider spend caps, bot mitigation, monitoring, or a real-user abuse review. MediaPipe runtime uses jsDelivr with unpkg fallback; hair/face models are fetched from Google Cloud Storage. Verify model provenance/licenses and provider terms before commercial use.

## Before charging customers

- Verify the public URL from an external browser and test HTTPS, JavaScript assets, fonts, and MediaPipe model downloads.
- Test all service-module modes (live, selfie capture, local photo), front/rear camera choice, permission grant/denial, repeated start/stop, track disconnection, and page exit on desktop and mobile.
- Test local photo formats/size/resize, hair/makeup/brow model failures and export; verify media stays local while consented text is sent only to the configured provider. Review external runtime/model/provider network requests separately.
- Test the actual Vercel function with valid credentials, abuse limits, safe prompts, provider timeouts, and error paths; confirm costs, retention, and provider policies before enabling it for users.
- Publish and review privacy/terms; add verified support contact and clear statements that haircut replacement and most service try-ons are references, not realistic simulations.
- Decide and implement consent, account management, salon workflows, customer data retention, payment/subscription handling, support and incident response if these are part of the commercial offer.
- Do not market the haircut catalog as realistic haircut replacement: selected haircut cards currently serve as reference inspiration and do not change haircut geometry.
- Review CDN/model provenance, license terms, dependency updates, accessibility, and lower-powered device performance.
- Confirm rollback procedure and verify the production build after each deployment.

## Operational caution

A successful Vercel deployment means the hosting build completed; it is not a certification of commercial readiness. Keep the public offer aligned with the features actually implemented and tested.


## Android, iOS, tablet and desktop packaging

See [CROSS_PLATFORM.md](CROSS_PLATFORM.md) for the current supported paths and release gates. The app includes a PWA manifest, a basic service worker, installation guidance, and a checked-in Capacitor Android project. Run `npm run android:debug` for a local QA APK or use `.github/workflows/android-apk.yml` for the CI artifact.

Important: the Android workflow output is a QA debug APK, not a signed release. iOS native signing and distribution still require macOS/Xcode and Apple Developer credentials. Cross-device packaging does not imply that photorealistic haircut replacement is implemented. Real-device camera and performance validation remain release gates.
