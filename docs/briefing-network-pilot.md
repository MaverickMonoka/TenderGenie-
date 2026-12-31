# Briefing Desk: controlled field-network pilot

## Product position
The contractor's tender workflow: discover relevant opportunities, decide whether the work is viable, price it, and prepare a compliant submission. The field network is a paid service layer, not merely a listing directory.

## Implemented in this branch
- Company-selected, creator-private briefing schedule; SAST times; cancellation; .ics export with suggested 24-hour and 2-hour reminders.
- Representation request drafts require a user-recorded permission reference and official source URL. These are declarations, not independent buyer verification.
- Indicative fee split: 80% representative, 20% platform. No actual quote, assignment, checkout, payment or notification.
- New workspace navigation and revised contractor-oriented home messaging. The existing TenderGenie brand stays until a new name clears availability.

## Before any production release
1. Apply the SQL migration to a staging Supabase project; test member/outsider/membership-removal RLS and confirm existing helper `private.is_company_member(uuid)` is present. Test anonymous access, insert constraints, status-only updates and cancellation.
2. Run the workspace's Next.js build and browser acceptance tests with staging credentials. `node --test tests/briefings.test.mjs` requires Node with TypeScript stripping (Node 24 preferred).
3. Establish vetted local representative onboarding, identity and relevant technical capability checks, written representation authority and explicit buyer-permission review. Do not assign the same representative to competing bidders at one briefing; enforce stricter tender-specific requirements. No attendance evidence may be fabricated. Collect/share evidence only where the buyer permits it; redact other bidder data.
4. Build an operations queue with separate admin/representative roles, reviewable request transitions, geolocation/coverage matching, acceptance and attendance proof, dispute handling, cancellation/no-show and refund terms. Only an operator may confirm a booking after eligibility review and availability checks. No automatic legal acceptance or tender submission.
5. Agree pricing, VAT treatment, payout timing and independent-contractor terms. Use an appropriately configured payment provider with verified webhooks, idempotency, ledger reconciliation, refunds and payouts. Do not collect card or bank credentials in the app. No fee or payout until the actual service is contracted and verified.
6. Pilot Cape Town, Gauteng and Limpopo with named, verified representatives, then expand regionally. Start with one representative per booking and written confirmation.
7. Clear the final brand with domain/social and trademark checks; rebranding is a separate decision.

## Research reference
- National Treasury example requiring one representative per bidder or JV: https://www.etenders.gov.za/home/Download/?blobName=ba41fabe-572c-4412-8242-c9680700b720.pdf&downloadedFileName=RFP36+02+2024+TOR+Rates+and+Taxes.pdf
- Competitor reference: https://www.atender.co.za/ and https://www.tenderconcierge.co.za/
