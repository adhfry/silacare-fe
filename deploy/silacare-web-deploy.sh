#!/usr/bin/env bash
# Dipasang di server sebagai /usr/local/sbin/silacare-web-deploy, dijalankan
# timer tiap menit sebagai pengguna silacare-web (tanpa hak admin). Memasang
# commit terbaru di main bila CI-nya lulus; kembali ke versi lama bila gagal.
# Jalankan dengan "--paksa" untuk mencoba lagi commit yang pernah gagal.
set -euo pipefail

ROOT=/var/www/silacare-web
REPO=adhfry/silacare-fe
PORT=3210
SERVICE=silacare-web

exec 9>"$ROOT/.deploy.lock"
flock -n 9 || exit 0

sha="$(git ls-remote "https://github.com/$REPO.git" refs/heads/main | cut -f1)"
[[ "$sha" =~ ^[0-9a-f]{40}$ ]] || { echo "Commit terbaru tidak terbaca."; exit 1; }
[ "$sha" = "$(cat "$ROOT/.deployed" 2>/dev/null || true)" ] && exit 0
[ "${1:-}" != "--paksa" ] && [ "$sha" = "$(cat "$ROOT/.failed" 2>/dev/null || true)" ] && exit 0

ci="$(curl -fsS --max-time 20 "https://api.github.com/repos/$REPO/commits/$sha/check-runs" | python3 -c '
import json, sys
runs = json.load(sys.stdin)["check_runs"]
if not runs or any(r["status"] != "completed" for r in runs):
    print("menunggu")
else:
    print("lulus" if all(r["conclusion"] in ("success", "skipped") for r in runs) else "gagal")
')"
case "$ci" in
  menunggu) exit 0 ;;
  gagal) echo "CI gagal untuk $sha, tidak dipasang."; echo "$sha" > "$ROOT/.failed"; exit 0 ;;
esac

release="$ROOT/releases/$(date +%Y%m%d%H%M%S)"
previous="$(readlink -f "$ROOT/current" 2>/dev/null || true)"

gagal() {
  echo "$sha" > "$ROOT/.failed"
  rm -rf "$release"
  exit 1
}

git clone -q "https://github.com/$REPO.git" "$release" || gagal
git -C "$release" checkout -q "$sha" || gagal
cp "$ROOT/.env" "$release/.env" || gagal
(cd "$release" && npm ci --no-audit --no-fund && npm run build) || gagal
[ -f "$release/.output/server/index.mjs" ] || gagal
# Hasil build sudah mandiri; dependensi dan .env tidak perlu disimpan.
rm -rf "$release/node_modules" "$release/.env"

# Layanan memakai Restart=always, jadi cukup hentikan prosesnya.
activate() {
  ln -sfn "$1" "$ROOT/current"
  local pid
  pid="$(systemctl show -p MainPID --value "$SERVICE")"
  if [ "${pid:-0}" != 0 ]; then
    kill "$pid"
    while kill -0 "$pid" 2>/dev/null; do sleep 0.5; done
  fi
}

healthy() {
  for _ in $(seq 1 30); do
    curl -fsS -o /dev/null --max-time 5 "http://127.0.0.1:$PORT/" && return 0
    sleep 1
  done
  return 1
}

activate "$release"
# Pemasangan pertama: layanan belum dinyalakan, jadi belum ada yang diperiksa.
if systemctl is-enabled --quiet "$SERVICE" && ! healthy; then
  echo "Versi baru tidak sehat, kembali ke versi sebelumnya."
  [ -n "$previous" ] && activate "$previous"
  gagal
fi

echo "$sha" > "$ROOT/.deployed"
rm -f "$ROOT/.failed"
ls -1dt "$ROOT"/releases/*/ | tail -n +4 | xargs -r rm -rf
echo "Terpasang: $sha"
