#!/bin/sh
# Installiert den Caramel-Stack nach /opt/caramel (Debian 13, als root).
# Erzeugt beim ersten Lauf zufällige Secrets in /opt/caramel/.env und füllt
# die *.template-Dateien damit. Vorhandene .env bleibt erhalten.
# Beim ersten Lauf die Domain mitgeben: sudo DOMAIN=example.org sh install.sh
set -eu
SRC=$(cd "$(dirname "$0")" && pwd)
DST=/opt/caramel
install -d -m 700 "$DST" "$DST/synapse" "$DST/data" "$DST/web"
cp "$SRC/docker-compose.yml" "$DST/"
cp "$SRC/synapse/log.config" "$DST/synapse/"

if [ ! -f "$DST/.env" ]; then
  r() { openssl rand -hex "$1"; }
  cat > "$DST/.env" <<ENV
POSTGRES_PASSWORD=$(r 24)
LIVEKIT_KEY=lk$(r 6)
LIVEKIT_SECRET=$(r 32)
REG_SECRET=$(r 32)
MACAROON_SECRET=$(r 32)
FORM_SECRET=$(r 32)
AS_TOKEN=$(r 32)
HS_TOKEN=$(r 32)
ENV
fi
chmod 600 "$DST/.env"
# Domain beim ersten Lauf (oder bei älteren Installationen) in .env übernehmen.
if ! grep -q '^DOMAIN=.' "$DST/.env"; then
  if [ -z "${DOMAIN:-}" ]; then
    echo "DOMAIN fehlt: sudo DOMAIN=example.org sh $0" >&2
    exit 1
  fi
  sed -i '/^DOMAIN=/d' "$DST/.env"
  echo "DOMAIN=$DOMAIN" >> "$DST/.env"
fi
set -a; . "$DST/.env"; set +a

fill() {
  sed -e "s/__POSTGRES_PASSWORD__/$POSTGRES_PASSWORD/g" -e "s/__LIVEKIT_KEY__/$LIVEKIT_KEY/g" \
      -e "s/__LIVEKIT_SECRET__/$LIVEKIT_SECRET/g" -e "s/__REG_SECRET__/$REG_SECRET/g" \
      -e "s/__MACAROON_SECRET__/$MACAROON_SECRET/g" -e "s/__FORM_SECRET__/$FORM_SECRET/g" \
      -e "s/__AS_TOKEN__/$AS_TOKEN/g" -e "s/__HS_TOKEN__/$HS_TOKEN/g" \
      -e "s/__DOMAIN__/$DOMAIN/g" "$1" > "$2"
}
fill "$SRC/Caddyfile.template" "$DST/Caddyfile"
fill "$SRC/livekit.yaml.template" "$DST/livekit.yaml"
fill "$SRC/synapse/homeserver.yaml.template" "$DST/synapse/homeserver.yaml"
fill "$SRC/synapse/lk-jwt-registration.yaml.template" "$DST/synapse/lk-jwt-registration.yaml"
chmod 640 "$DST/livekit.yaml" "$DST/synapse/homeserver.yaml"
chgrp 991 "$DST/synapse/homeserver.yaml"
chmod 644 "$DST/synapse/lk-jwt-registration.yaml"

install -m 750 "$SRC/host/caramel-backup" "$SRC/host/caramel-update" /usr/local/sbin/
cp "$SRC"/host/*.service "$SRC"/host/*.timer /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now caramel-backup.timer caramel-update.timer

docker compose -f "$DST/docker-compose.yml" up -d
echo "Fertig. Web-App nach $DST/web kopieren (siehe README.md)."
