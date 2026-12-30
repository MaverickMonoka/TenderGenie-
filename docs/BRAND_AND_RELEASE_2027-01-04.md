# TenderGenie release plan

Target date: 4 January 2027. Release requires a passing build and authenticated acceptance in the intended environment.

## Identity
TenderGenie
**Bid Smart. Bid Sharp. Bid Early.**

The geometric TG mark combines a folded document and a checkmark. Use cobalt blue, cyan and midnight navy. The vector mark in components/Brand.tsx and app/icon.svg is the source for digital use.

## Campaign
Headline: Bid Smart. Bid Sharp. Bid Early.

Copy: Find relevant tender opportunities, review the requirements and prepare your bid in one workspace. Built for South African suppliers, contractors and bid teams.

CTA: Explore TenderGenie

Create a short screen demonstration showing opportunity discovery, a requirements review and a BOQ. Label sample data clearly. Use the landing page and opt-in demo registrations for measurement. Test two versions of the headline on Facebook and LinkedIn, and use short vertical demonstrations on TikTok and WhatsApp Status. Avoid promises of awards, automatic submissions or guaranteed compliance.

## Release checklist
1. Run the consolidated release gate for the release commit. Review tests, lint, build, route checks and dependency audit.
2. Build a Vercel preview. The existing project has an ignored-build command returning 0. Use a deployment-specific command returning 1 for the preview. Review the project setting before changing production deployment policy.
3. In a non-production Supabase project, review and apply migrations in order, including the company profile fields. Verify company isolation, private storage and role boundaries.
4. Configure Google OAuth and phone SMS providers in Supabase if those sign-in options are required. Allowlist the exact preview and production callback URLs. Test email confirmation, Google, SMS and sign-out with test accounts.
5. Confirm document extraction stays in needs_review, and test a BOQ, proposal approval and manual submission receipt. Verify sandbox callbacks separately. Keep live payments disabled.
6. Promote only the verified commit after acceptance. Preserve the current production deployment for rollback.
