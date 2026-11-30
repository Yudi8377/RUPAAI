# RUPAAI salon directory and personal/salon product plan

**Status:** owner-confirmed product direction; implementation and data rights are not yet in place.

## Confirmed direction

- Support both personal users and salon businesses, with a higher-feature business tier.
- Aim for Bahasa Indonesia and English and a salon directory covering Indonesia, with an eventual international scope.
- Keep the three photo/camera modes in service modules. Do not imply that the current reference/experimental visuals are validated try-on results.

This direction does **not** mean RUPAAI currently has salon listings, accounts, business tools, a complete global dataset, booking, payments, or verified salon information.

## Can RUPAAI have worldwide salon data?

RUPAAI can be built to ingest, search, verify, and maintain a large directory. It cannot responsibly create a complete and accurate directory from nothing. Salon names, addresses, hours, service menus, prices, contact details, photos, and availability change frequently and need lawful, attributable sources and a correction process.

Use one or more of these sources, subject to written rights and the relevant terms:

1. **Direct salon onboarding** — salons claim or create their own profiles; RUPAAI verifies ownership and gives them a correction/update workflow.
2. **Partner or licensed dataset/API** — import only after confirming commercial-use, redistribution, storage, refresh, deletion, and attribution rights for each field and photo.
3. **Open datasets** — evaluate the specific license and attribution/share-alike obligations before combining or redistributing the data.
4. **Official platform APIs** — review current API terms, caching limits, display rules, cost, and permitted uses before implementation. Do not scrape maps, directories, reviews, or social networks as a substitute for permission.

A worldwide directory should be described as “available listings” or “partner coverage,” never “all salons,” unless coverage can actually be evidenced. No listings should be fabricated or silently treated as verified.

## Recommended phased launch

### Phase 1 — Indonesia-first verified pilot

- Publish the current simulator and consultation experience as a clearly limited pilot, subject to physical-device and model-license gates.
- Start the directory with salons that opt in or provide a licensed/importable dataset. Display listing status, source, and last-updated/verified date.
- Personal users can browse and save preferences locally. A salon can claim a listing and maintain its profile after verification.
- Do not launch payments or appointment promises until real salon availability, cancellations, support, and operator responsibilities are implemented.

### Phase 2 — Personal and salon accounts

- Personal tier: saved looks/preferences, nearby search with explicit location permission, salon filters, and inquiry/booking links only for participating salons.
- Salon tier: verified business/branch profiles, staff roles, service menu, prices/currency, hours, portfolio rights, lead handling, and simple profile analytics.
- Separate business/branch records from user accounts. Enforce tenant isolation and least-privilege staff roles server-side; never trust a browser-selected “Pro” flag.
- Keep uploaded face photos local by default. If business portfolio uploads or cloud storage are added, obtain separate rights/consent and implement retention, deletion, and moderation controls.

### Phase 3 — International coverage and transactions

- Add countries only when localized data rights, currencies, time zones, languages, support, and applicable policies have been reviewed.
- Add booking, deposits, subscriptions, or payments only after an owner selects the commercial model and a payment/booking provider. Verify webhooks server-side and implement refunds, cancellations, invoices, support, and incident handling.

## Minimum data-quality controls

- Store a provenance record for each imported/owner-submitted listing and a batch ID for bulk imports.
- Distinguish `unverified`, `owner-claimed`, and `verified`; show the status to users.
- Normalize country/region/city/address, coordinates, time zone, language, currency, and service-category IDs without converting prices by guesswork.
- Add deduplication, stale-listing review, correction/opt-out, photo permissions, audit history, and an owner-contact workflow.
- Do not claim a salon offers a service or price unless its source supports that claim.

## Decisions still needed before implementing the directory

1. Which dataset/API or initial salons may be used, and what commercial rights cover their details and photos?
2. What exact features belong to personal vs salon plans, and are booking, payments, reviews, staff management, or analytics in the first paid release?
3. What are pricing, currency, cancellation/refund rules, salon verification standard, and customer-support operating hours?
4. Which countries are in the first release, and who is the legal operator/data controller in each one?
5. Where will the database/authentication live, who can access it, how long is data retained, and how are correction/deletion requests handled?

Until these are answered, implement no live salon-data scraping, bulk import, paid business tier, or booking/payment collection by assumption.
