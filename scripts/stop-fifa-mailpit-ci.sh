#!/usr/bin/env bash
set -euo pipefail
if [[ -n "${FIFA_TEST_STACK_DIR:-}" && -d "$FIFA_TEST_STACK_DIR/supabase" ]]; then
  cd "$FIFA_TEST_STACK_DIR"
  npx --yes supabase@3.7.0 stop --no-backup > cleanup-private.log 2>&1
fi
if [[ -n "${FIFA_TEST_NETWORK:-}" ]] && docker network inspect "$FIFA_TEST_NETWORK" > /dev/null 2>&1; then docker network rm "$FIFA_TEST_NETWORK" > /dev/null; fi
