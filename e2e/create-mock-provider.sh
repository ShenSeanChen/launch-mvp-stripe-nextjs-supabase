#!/bin/sh
# Creates the Mockatoo mock Google OIDC provider on the local E2E Supabase stack.
# Run from the repo root (npm run e2e:supabase does this).
set -eu

eval "$(npx --yes supabase@3.4.0 status --workdir e2e -o env)"

key="${SERVICE_ROLE_KEY:-}"
if [ -z "$key" ]; then
  key="${SECRET_KEY:-}"
fi
if [ -z "$key" ]; then
  echo 'No SERVICE_ROLE_KEY or SECRET_KEY in supabase status output' >&2
  exit 1
fi

body_file=$(mktemp)
status=$(curl -s -o "$body_file" -w '%{http_code}' \
  -X POST "$API_URL/auth/v1/admin/custom-providers" \
  -H "apikey: $key" \
  -H "Authorization: Bearer $key" \
  -H 'Content-Type: application/json' \
  -d '{"identifier":"custom:mockatoo-google","name":"Mockatoo (Google)","provider_type":"oidc","client_id":"mockatoo","client_secret":"mockatoo-secret","issuer":"https://app.mockatoo.globalunderdog.com/google","scopes":["openid","email","profile"]}')
body=$(cat "$body_file")
rm -f "$body_file"

if [ "$status" = '200' ] || [ "$status" = '201' ]; then
  echo 'Mock provider custom:mockatoo-google created.'
elif [ "$status" = '400' ] && printf '%s' "$body" | grep -q '"error_code":"conflict"'; then
  echo 'Mock provider custom:mockatoo-google already exists.'
else
  printf 'Failed to create mock provider (HTTP %s): %s\n' "$status" "$body" >&2
  exit 1
fi
