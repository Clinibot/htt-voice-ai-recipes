#!/usr/bin/env bash
# 07 — Mide RTT a tus dependencias desde el host donde corre el agente.
# Ahorro: −150 a −400 ms si descubres que tienes Twilio EU + LLM US.
#
# Uso:  bash 07-rtt-check.sh

set -euo pipefail

HOSTS=(
  "api.twilio.com"
  "api.openai.com"
  "api.anthropic.com"
  "api.elevenlabs.io"
  "api.deepgram.com"
  "api.cartesia.ai"
)

for host in "${HOSTS[@]}"; do
  echo "== $host =="
  curl -o /dev/null -s \
    -w "  dns=%{time_namelookup}s connect=%{time_connect}s ttfb=%{time_starttransfer}s total=%{time_total}s\n" \
    "https://$host/" || echo "  (no responde)"
done
