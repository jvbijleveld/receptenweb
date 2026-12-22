#!/usr/bin/env sh
# Build the frontend image for the Raspberry Pi (arm64) and push it, tagged with the git SHA and latest.
# Usage: VITE_GOOGLE_CLIENT_ID=xxx.apps.googleusercontent.com sh build-image.sh
set -eu
: "${VITE_GOOGLE_CLIENT_ID:?set VITE_GOOGLE_CLIENT_ID}"
cd "$(dirname "$0")"

# The SHA tag must match what is in the image, so uncommitted changes are not allowed.
changes=$(git status --porcelain)
if [ -n "$changes" ]; then
  echo "Commit or stash your changes first:" >&2
  echo "$changes" >&2
  exit 1
fi

image=jvbijleveld/recepten-web
sha=$(git rev-parse --short=12 HEAD)

docker buildx build --platform=linux/arm64 \
  --build-arg VITE_GOOGLE_CLIENT_ID="$VITE_GOOGLE_CLIENT_ID" \
  -t "$image:$sha" -t "$image:latest" --push .
echo "Pushed $image:$sha (also tagged latest)"
