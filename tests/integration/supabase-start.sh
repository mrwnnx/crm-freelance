#!/usr/bin/env bash
# Démarre un Supabase local (Docker) avec les migrations du dépôt, pour `pnpm test:integration`.
# Affiche ensuite SUPABASE_URL et SUPABASE_ANON_KEY (clés de démonstration locales, pas des secrets).
set -euo pipefail
cd "$(dirname "$0")"
rm -rf supabase/migrations
cp -r ../../supabase/migrations supabase/migrations
npx --yes supabase@3.7.0 start >&2
npx --yes supabase@3.7.0 status -o env 2>/dev/null | grep -E '^(API_URL|ANON_KEY)=' \
  | sed -e 's/^API_URL=/SUPABASE_URL=/' -e 's/^ANON_KEY=/SUPABASE_ANON_KEY=/' -e 's/"//g'
