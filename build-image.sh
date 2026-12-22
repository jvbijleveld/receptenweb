#!/usr/bin/env sh
# Build the frontend image for the Raspberry Pi (arm64) and push it.
# Usage: VITE_GOOGLE_CLIENT_ID=xxx.apps.googleusercontent.com sh build-image.sh
set -e
: "${VITE_GOOGLE_CLIENT_ID:?set VITE_GOOGLE_CLIENT_ID}"
docker buildx build --platform=linux/arm64 \
  --build-arg VITE_GOOGLE_CLIENT_ID="$VITE_GOOGLE_CLIENT_ID" \
  -t jvbijleveld/recepten-web:latest --push .
