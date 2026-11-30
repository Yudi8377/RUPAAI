# RUPAAI salon directory and personal/salon product plan

**Status:** owner-confirmed product direction; implementation and data rights are not yet in place.

## Confirmed direction

- Support both personal users and salon businesses, with a higher-feature business tier.
- Aim for Bahasa Indonesia and English and a salon directory covering Indonesia, with an eventual international scope.
- Keep the three photo/camera modes in service modules. Do not imply that the current reference/experimental visuals are validated try-on results.

This direction does **not** mean RUPAAI currently has salon listings, accounts, business tools, a complete global dataset, booking, payments, or verified salon information. The current UI and agent replies are primarily Indonesian; English localization is also still to be built.

## Owner decisions recorded 29 November 2026

- **Directory supply:** use a combination of opt-in salon profiles and a commercial-rights-cleared licensed dataset/API. The owner has not yet identified a specific partner, dataset, API, or signed rights.
- **Coverage:** make the initial directory Indonesia-wide where records are available, while clearly labeling coverage as partial and publishing only attributable listings. Do not imply nationwide completeness.
- **Salon tier scope:** the intended business offer should eventually include profile/service catalogue, staff/branch and portfolio management, lead handling/light analytics, and booking/payments. These are planned requirements, not implemented features. Recommended implementation order is profile/catalog first, then staff/portfolio and leads, then booking/payments only after operations are ready.
- **Pricing:** the owner requested a recommendation; no price or commercial model has been approved.

## Can RUPAAI have worldwide salon data?

RUPAAI can be built to ingest, search, verify, and maintain a large directory. It cannot responsibly create a complete and accurate directory from nothing. Salon names, addresses, hours, service menus, prices, contact details, photos, and availability change frequently and need lawful, attributable sources and a correction process.

Use one or more of these sources, subject to written rights and the relevant terms:

1. **Direct salon onboarding** — salons claim or create their own profiles; RUPAAI verifies ownership and gives them a correction/update workflow.
2. **Partner or licensed dataset/API** — import only after confirming commercial-use, redistribution, storage, refresh, deletion, and attribution rights for each field and photo.
3. **Open datasets** — evaluate the specific license and attribution/share-alike obligations before combining or redistributing the data.
4. **Official platform APIs** — review current API terms, caching limits, display rules, cost, and permitted uses before implementation. Do not scrape maps, directories, reviews, or social networks as a substitute for permission.

A worldwide directory should be described as “available listings” or “partner coverage,” never “all salons,” unless coverage can actually be evidenced. No listings should be fabricated or silently treated as verified.

## Recommended phased launch

### Phase 1 — Indonesia-wide, partial-coverage directory pilot

- Make the search scope Indonesia-wide only for records actually available; show that coverage is partial, plus listing source/status and last-updated or verified date.
- Start with opt-in salon onboarding and import only a dataset/API whose commercial display, storage, attribution, refresh, and deletion rights are documented.
- Personal users can browse and save preferences locally. Salons can claim and maintain a listing after ownership verification.
- Keep the current simulator/consultation experience clearly labeled as a limited prototype, subject to physical-device and model-license gates.
- Do not promise appointments or launch transaction flows before real salon availability, cancellations, support, and operator responsibilities are implemented.

### Phase 2 — Personal and salon accounts/tools

- Personal tier: saved looks/preferences, search filters, and nearby discovery only after explicit location permission; inquiry or booking links only for participating salons.
- Salon tier: verified business and branch profiles, service catalogue, prices/currency, hours, staff roles, portfolio rights, lead handling, and lightweight profile analytics. These satisfy the owner's requested eventual salon-feature scope, but should ship in dependency order rather than be bundled into one risky launch.
- Separate business/branch records from user accounts. Enforce tenant isolation and least-privilege staff roles server-side; never trust a browser-selected “Pro” flag.
- Keep uploaded face photos local by default. If business portfolio uploads or cloud storage are added, obtain separate rights/consent and implement retention, deletion, and moderation controls.

### Phase 3 — Booking, payments, then international expansion

- Add booking, deposits, subscriptions, or payments only after an owner approves the commercial model and provider. Verify webhooks server-side and implement real availability, refunds, cancellations, invoices, customer support, and incident handling.
- Add countries only after Indonesia operations are sustainable and each market's data rights, currencies, time zones, languages, support, and applicable policies have been reviewed. Do not present the worldwide directory as exhaustive.

## Minimum data-quality controls

- Store a provenance record for each imported/owner-submitted listing and a batch ID for bulk imports.
- Distinguish `unverified`, `owner-claimed`, and `verified`; show the status to users.
- Normalize country/region/city/address, coordinates, time zone, language, currency, and service-category IDs without converting prices by guesswork.
- Add deduplication, stale-listing review, correction/opt-out, photo permissions, audit history, and an owner-contact workflow.
- Do not claim a salon offers a service or price unless its source supports that claim.

## Pricing recommendation (not an approved price)

Keep consumer directory browsing free during the Indonesia partial-coverage pilot. Recruit a small cohort of founding salons at no charge while profile management and verification are being validated. Once salons demonstrate willingness to pay, test a monthly salon subscription for verified profiles, service catalogues, staff/branch tools, portfolio, and lead analytics. Defer booking commissions, payment fees, and deposits until the booking/payment service and its refund, cancellation, support, and reconciliation operations exist. Do not set a numeric price before interviews and cost-to-serve estimates; disclose any free period and renewal terms clearly.

## Decisions still needed before implementation

1. Which specific salon partners and licensed dataset/API will be used, and what written commercial rights cover each field and photo?
2. What exact personal-tier value and salon-tier entitlements, limits, and analytics will be offered? The owner requested all four salon feature groups above; reviews have not been selected.
3. Does the owner approve the suggested free consumer directory/founding-salon pilot followed by a monthly salon subscription? What currencies and prices will apply?
4. Which legal operator/data controller and support team will handle Indonesia-wide requests, disputes, corrections, and deletions?
5. Where will authentication/database run, what information may be stored, who can access it, and how long is it retained?
6. Which salon-verification standard and listing-refresh schedule should be adopted for the partial national coverage?

Until data rights, the operator, and data operations are confirmed, do not scrape, bulk-import, bill, or collect booking/payment data. Do not publish an unverified salon as verified or claim national coverage is complete.
