#!/usr/bin/env bash
# Installed by an administrator. The SSH account can only stream a release to stdin.
set -Eeuo pipefail
umask 077
cd /opt/iosstore
mini=/opt/iosstore-miniapp
exec 9>ci/deploy.lock
flock -w 120 9
read -r -t 20 revision tree
[[ $revision =~ ^[0-9a-f]{40}$ && $tree =~ ^[0-9a-f]{40}$ ]]
work=$(mktemp -d /opt/iosstore/ci/release.XXXXXXXX)
trap 'rm -rf -- "$work"' EXIT
timeout 180 head -c 64M > "$work/release.tgz"
gzip -t "$work/release.tgz"
python3 ci/unpack.py "$work"

# A slow build or a re-run of an old workflow must never replace a newer release.
check_main() {
  local ref
  ref=$(timeout 30 git ls-remote --exit-code https://github.com/OlegMashin58/iOSStore.git refs/heads/main)
  if [[ ${ref%%[[:space:]]*} != "$revision" ]]; then
    echo "Skipping superseded revision $revision"
    exit 0
  fi
}
check_main
update_mini=false
if [[ $(cat ci/telegram.tree) != "$tree" ]]; then
  update_mini=true
  cp "$mini/active.env" "$work/previous.env"
  printf 'MINI_APP_RELEASE_DIR=%s\nMINI_APP_IMAGE_TAG=ci-%s\n' \
    "$mini/releases/ci-$revision" "$revision" > "$work/next.env"
  docker build -q -t "iosstore-miniapp:ci-$revision" "$work/telegram-mini-app"
else
  echo 'Telegram unchanged'
fi

for service in backend web; do
  image=iosstore-web-$service
  src=backend
  if [[ $service == web ]]; then src=frontend; fi
  docker build -q --label "org.opencontainers.image.revision=$revision" \
    -t "$image:candidate" -f "ci/$service.Dockerfile" "$work/$src"
  docker tag "$(docker inspect -f '{{.Image}}' "iosstore-web-$service-1")" "$image:previous"
done
docker run --rm --network iosstore_default --env-file backend.env \
  -e NODE_ENV=production iosstore-web-backend:candidate node dist/check-schema.js
check_main

web_up() {
  docker compose up -d --no-build --no-deps --wait --wait-timeout 90 backend web
}
mini_up() {
  docker compose --project-directory "$mini" --env-file "$1" -f "$mini/compose.yml" \
    up -d --no-build --no-deps --wait --wait-timeout 90 miniapp
}
rollback() {
  trap - ERR HUP INT TERM
  set +e
  echo 'Deployment failed, restoring previous images' >&2
  for image in iosstore-web-backend iosstore-web-web; do
    docker tag "$image:previous" "$image:latest"
  done
  web_up
  if $update_mini; then
    cp "$work/previous.env" "$mini/active.env"
    mini_up "$mini/active.env"
  fi
  exit 1
}
trap rollback ERR HUP INT TERM
for image in iosstore-web-backend iosstore-web-web; do
  docker tag "$image:candidate" "$image:latest"
done
web_up
if $update_mini; then
  if [[ ! -d $mini/releases/ci-$revision ]]; then
    mv "$work/telegram-mini-app" "$mini/releases/ci-$revision"
  fi
  mini_up "$work/next.env"
fi

# Check Caddy routing, deployed HTML and a real database query.
probe() {
  curl -fsS --retry 4 --retry-all-errors --max-time 10 --resolve 1osstore.ru:443:127.0.0.1 \
    "https://1osstore.ru$1"
}
probe / | cmp - "$work/frontend/dist/index.html"
probe /api/apps | python3 -c 'import json,sys; assert isinstance(json.load(sys.stdin), list)'
probe /telegram/ > "$work/telegram.html"
grep -q '/telegram/assets/' "$work/telegram.html"
if $update_mini; then
  cmp "$work/telegram.html" "$mini/releases/ci-$revision/dist/index.html"
  cp "$work/next.env" "$mini/active.env"
  printf '%s\n' "$tree" > ci/telegram.tree.new
  mv ci/telegram.tree.new ci/telegram.tree
fi
trap - ERR HUP INT TERM
echo "Deployed $revision"
