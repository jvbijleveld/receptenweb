#!/usr/bin/env sh
# Start de image en controleert de pagina's, de pictogrammen, de service worker, de security headers, gzip en dat
# nginx niet als root draait.
# Gebruik: sh docker/smoke-test.sh <image>
set -eu
image="${1:?geef de naam van de image op}"

container=$(docker run -d -p 127.0.0.1::80 "$image")
trap 'docker rm -f "$container" >/dev/null' EXIT
url="http://$(docker port "$container" 80/tcp | head -n 1)"

fail() {
  echo "FOUT: $1" >&2
  docker logs "$container" >&2
  exit 1
}

curl -fsS -o /dev/null --retry 10 --retry-delay 1 --retry-all-errors "$url/" || fail "nginx reageert niet"
[ "$(docker exec "$container" id -u)" != 0 ] || fail "de container draait als root"

asset=$(curl -fsS "$url/" | grep -oE '/assets/[^"]+\.js' | head -n 1)
[ -n "$asset" ] || fail "geen JavaScript gevonden in index.html"

# Een route van de app, een bestand uit de build en een 404 vallen onder verschillende regels.
for path in /recipes/abc "$asset" /sw.js /assets/bestaat-niet.js; do
  headers=$(curl -sS -o /dev/null -D - "$url$path")
  for header in Content-Security-Policy X-Content-Type-Options X-Frame-Options Referrer-Policy; do
    echo "$headers" | grep -qi "^$header:" || fail "$header ontbreekt op $path"
  done
done
curl -sS -o /dev/null -D - -H 'Accept-Encoding: gzip' "$url$asset" | grep -qi '^Content-Encoding: gzip' \
  || fail "JavaScript wordt niet gecomprimeerd"

# Voor een ontbrekend bestand geeft nginx index.html met status 200; alleen het type verraadt dat.
check_type() {
  result=$(curl -sS -o /dev/null -w '%{http_code} %{content_type}' "$url$1")
  [ "$result" = "200 $2" ] || fail "$1 geeft '$result' in plaats van '200 $2'"
}
check_type /favicon.svg image/svg+xml
check_type /manifest.json application/json
for icon in apple-touch-icon icon-192 icon-512 icon-maskable-512; do
  check_type "/$icon.png" image/png
done

check_type /sw.js application/javascript
# Met een lang gecachete service worker of index.html blijft de browser een oude versie van de app gebruiken.
for path in /sw.js /; do
  curl -sS -o /dev/null -D - "$url$path" | tr -d '\r' | grep -qix 'Cache-Control: no-cache' \
    || fail "$path mag de browser niet zonder navraag uit zijn cache halen"
done
curl -fsS "$url/sw.js" | grep -qF "$asset" || fail "de service worker bewaart $asset niet"
echo "OK"
