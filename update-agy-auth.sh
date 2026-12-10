#!/bin/bash
set -euo pipefail

auth=$(security find-generic-password -s gemini -a antigravity -w |
  jq -Rce 'capture("^go-keyring-base64:(?<data>.+)$").data | @base64d | fromjson |
    select(.token | [.access_token, .refresh_token] | all(type == "string" and length > 0))')

printf '%s' "$auth" | gh secret set AGY_AUTH_JSON --repo waneyetechnology/website
