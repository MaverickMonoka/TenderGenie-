# Netlify migration

Import MaverickMonoka/TenderGenie- into Netlify using the feature/treasury-discovery branch for the first deployment. The existing production Vercel site stays intact during testing. The netlify.toml sets Node 22 and the standard Next.js build. Netlify automatically applies its Next.js adapter.

Configure these environment variables directly in Netlify for builds and functions as needed:
- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
- SUPABASE_SERVICE_ROLE_KEY (server-only, secret)
- OPENAI_API_KEY (server-only, optional)
- PAYFAST_MERCHANT_ID, PAYFAST_MERCHANT_KEY, PAYFAST_PASSPHRASE (sandbox merchant values; server-only)
- PAYFAST_MODE=sandbox
- PAYFAST_LIVE_ENABLED=false
- PAYFAST_APP_URL=https://<actual Netlify hostname> (no trailing slash)
- PAYFAST_NOTIFY_URL=https://<actual Netlify hostname>/.netlify/functions/payfast-notify

Never expose server secrets as NEXT_PUBLIC variables or commit them. Add the actual Netlify URL to Supabase Auth redirect allowlist before testing. Test sign-in, company isolation, catalogue, document storage, billing checkout, authentic provider callback, renewals and cancellation. Do not enable live billing until verified. Do not remove the original hosting until the replacement passes acceptance tests. External Treasury connectivity is independently unresolved.
