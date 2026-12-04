#!/bin/sh
# Trägt Domain und Betreiber in die gebaute Datenschutzerklärung ein.
# Diese Angaben stehen bewusst nicht im Repo.
#
#   DOMAIN=example.org BETREIBER_NAME="Vorname Nachname" \
#   BETREIBER_EMAIL=kontakt@example.org BETREIBER_MATRIX=@admin:example.org \
#     sh deploy/prepare-web.sh dist
set -eu
DIST=${1:?Pfad zum gebauten dist/-Ordner angeben}
: "${DOMAIN:?DOMAIN fehlt}" "${BETREIBER_NAME:?BETREIBER_NAME fehlt}"
: "${BETREIBER_EMAIL:?BETREIBER_EMAIL fehlt}" "${BETREIBER_MATRIX:?BETREIBER_MATRIX fehlt}"

esc() { printf '%s' "$1" | sed -e 's/[\/&|]/\\&/g'; }
for f in "$DIST"/public/legal/*.html; do
  sed -i -e "s|__DOMAIN__|$(esc "$DOMAIN")|g" \
         -e "s|__BETREIBER_NAME__|$(esc "$BETREIBER_NAME")|g" \
         -e "s|__BETREIBER_EMAIL__|$(esc "$BETREIBER_EMAIL")|g" \
         -e "s|__BETREIBER_MATRIX__|$(esc "$BETREIBER_MATRIX")|g" "$f"
done
if grep -l '__DOMAIN__\|__BETREIBER_' "$DIST"/public/legal/*.html; then
  echo "Platzhalter nicht vollständig ersetzt (Dateien oben)." >&2
  exit 1
fi
echo "Datenschutzerklärung in $DIST/public/legal ausgefüllt."
