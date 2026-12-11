# E2E sign-in test

Playwright drives the Google sign-in flow on `/login`. Test 1 checks that
clicking "Sign in with Google" reaches the Mockatoo mock provider; test 2
completes a full sign-in and ends on the dashboard/profile.

With `NEXT_PUBLIC_MOCK_OAUTH=true` (development builds only, never production)
the Google button uses the Supabase custom OIDC provider `custom:mockatoo-google`
pointed at the Mockatoo mock Google service.

## Run

1. Start Docker.
2. `npm run e2e:supabase` starts the local Supabase stack in `e2e/` and registers the mock provider with `npx -y @mockatoo/mockatoo@0.3.0 supabase init --providers google`
3. `npm run test:e2e`

The full sign-in test needs `MOCKATOO_TEST_EMAIL` and `MOCKATOO_TEST_PASSWORD`
(from a free account at https://app.mockatoo.globalunderdog.com) in the
environment or `.env.local`; without them it skips.

To use the mock against a hosted dev Supabase project, add the provider in the
dashboard as described at
https://mockatoo.globalunderdog.com/docs/supabase#add-the-providers-to-a-hosted-project.
Never enable it on the production project.
