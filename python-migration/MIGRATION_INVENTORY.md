# TECHNORYN AI Creator — Python migration inventory

## Baseline
- Source branch: `main`
- Baseline commit: `a8fc40433c3ba0faf9b380426597f0c046c5bae1`
- Existing browser UI: multiple HTML pages with embedded CSS and browser JavaScript.
- Existing API Worker: `index.js`, configured in `wrangler.toml` as `technoryn-ai-image-api`.
- This migration branch is isolated. Production Worker, DNS, Supabase data, and existing user accounts must remain unchanged.

## Existing server actions identified
- `assistantChat`: Cloudflare AI binding, Llama 3.1 8B Instruct Fast.
- `generateThumbnail`: Cloudflare AI Flux Schnell; checks and deducts 10 Creator credits through Supabase RPC.
- `generateMusic`: Kie.ai task creation; checks 15 credits; signs task token with HMAC bound to Supabase user ID.
- `musicStatus`: validates the user-bound HMAC task token, polls Kie.ai, extracts playable tracks, and charges 15 credits only after successful generation.
- Default image-generation action: Cloudflare AI Flux Schnell; checks and deducts 10 credits through Supabase RPC.
- All actions validate the Supabase bearer token with `/auth/v1/user` and use the user's JWT for Supabase RPC calls.

## Migration boundary
- Preserve all existing HTML, CSS, images, wording, page routes, and browser interactions.
- Keep Supabase Auth and its current Google/email OTP flows.
- Port the API Worker logic to Python Workers without changing request/response contracts.
- Preserve Cloudflare AI and Kie.ai integrations, CORS restrictions, user-scoped Supabase calls, HMAC task ownership, and exact credit amounts.
- Do not introduce a service-role key into browser or user-scoped requests.
- Do not alter SQL functions, credit balances, account records, or RLS policies as part of the initial port.

## Required verification before production
1. Build and deploy a separate Python preview Worker with the required AI binding and secret/configuration bindings.
2. Confirm health and CORS/preflight behaviour.
3. Test unauthenticated and invalid-token requests are rejected.
4. Test each action's validation and upstream error handling.
5. Test credit checks and deductions using a controlled test account, verifying no duplicate charges.
6. Test HMAC task tokens cannot be used by another user.
7. Run automated tests and compare request/response contracts with the existing JavaScript Worker.
8. Verify all Creator Studio pages and existing browser flows are unchanged.
9. Only after complete parity, prepare a production cutover plan; do not change production as part of preview work.

## Status
Inventory only. The Python implementation, preview deployment, and end-to-end parity tests are not yet complete.
