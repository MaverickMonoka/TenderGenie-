# TenderBoss — domain and brand cutover

The public name is TenderBoss (Bid Smart. Bid Sharp. Bid Early.). Existing TenderGenie repository, backend identifiers, database tenancy and payment/provider configuration remain intact. The health endpoint retains the existing application identifier for CI checks and exposes the public brand separately.

## Safe rollout
- Verify the rebranded staging build, login page and callback. Do not expose staging credentials or data.
- Leave the existing production URL `https://tenderg.vercel.app` running until the staging release has passed real sign-in, company onboarding, private file upload and release tests.
- Main: `https://tenderboss.co.za`. Secondary: `https://tenderboss.online` redirects to the main domain. Register project-domain assignments in Vercel and verify registrar DNS/HTTPS using provider-supplied records. Preserve email and other records.
- Production Supabase Auth: add the exact `https://tenderboss.co.za/auth/callback` redirect and set the Site URL only when switching the primary production origin. Configure Google OAuth client origins and the production Supabase callback for the new domain separately. Retain staging URL allowlist; do not reuse staging credentials in production.
- Verify real Google/email/phone authentication in the target environment; configure production SMS provider and abuse controls before enabling real SMS. Remove staging-only test OTPs from production.
- Payment configuration stays disabled until verified and authorized. Review the registered merchant name and update provider return/notify URLs for the production origin before enabling payments.
- Verify current catalogue, workspace access, document/vault isolation, key routes, and HTTPS; keep rollback deployment available.
