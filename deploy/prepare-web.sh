#!/bin/sh
# Macht aus dem gebauten dist/ die Web-App der eigenen Instanz:
# - trägt Domain, Betreiber, Hoster und Aufsichtsbehörde in die Datenschutzerklärung ein
# - setzt in dist/config.json den eigenen Server als Standard
# Die Werte stehen bewusst nicht im Repo, sondern in deploy/.env.web
# (Vorlage: deploy/web.env.example). Umgebungsvariablen gehen vor.
#
#   npm run build && sh deploy/prepare-web.sh dist
set -eu
DIST=${1:?Pfad zum gebauten dist/-Ordner angeben}
ENV_FILE=${ENV_FILE:-$(dirname "$0")/.env.web}

# Werte aus der Datei laden, ohne bereits gesetzte Umgebungsvariablen zu überschreiben.
for v in DOMAIN BETREIBER_NAME BETREIBER_EMAIL BETREIBER_MATRIX HOSTER AUFSICHTSBEHOERDE; do
  eval "_pre_$v=\${$v-__unset__}"
done
if [ -f "$ENV_FILE" ]; then
  set -a; . "$ENV_FILE"; set +a
fi
for v in DOMAIN BETREIBER_NAME BETREIBER_EMAIL BETREIBER_MATRIX HOSTER AUFSICHTSBEHOERDE; do
  eval "_p=\$_pre_$v"
  [ "$_p" = __unset__ ] || eval "$v=\$_p"
  eval "[ -n \"\${$v:-}\" ]" || { echo "$v fehlt (in $ENV_FILE oder als Umgebungsvariable)" >&2; exit 1; }
done
export DOMAIN

esc() { printf '%s' "$1" | sed -e 's/[\/&|]/\\&/g'; }
for f in "$DIST"/public/legal/*.html; do
  sed -i -e "s|__DOMAIN__|$(esc "$DOMAIN")|g" \
         -e "s|__BETREIBER_NAME__|$(esc "$BETREIBER_NAME")|g" \
         -e "s|__BETREIBER_EMAIL__|$(esc "$BETREIBER_EMAIL")|g" \
         -e "s|__BETREIBER_MATRIX__|$(esc "$BETREIBER_MATRIX")|g" \
         -e "s|__HOSTER__|$(esc "$HOSTER")|g" \
         -e "s|__AUFSICHTSBEHOERDE__|$(esc "$AUFSICHTSBEHOERDE")|g" "$f"
done
if grep -l '__DOMAIN__\|__BETREIBER_\|__HOSTER__\|__AUFSICHTSBEHOERDE__' "$DIST"/public/legal/*.html; then
  echo "Platzhalter nicht vollständig ersetzt (Dateien oben)." >&2
  exit 1
fi

# Eigener Server zuerst, matrix.org als Ausweichmöglichkeit; der Server
# verschickt keine E-Mails, daher "Passwort vergessen" für ihn abschalten.
node -e '
const fs = require("fs");
const file = process.argv[1];
const d = process.env.DOMAIN;
const c = JSON.parse(fs.readFileSync(file, "utf8"));
c.defaultHomeserver = 0;
c.homeserverList = [d, ...(c.homeserverList || []).filter((s) => s !== d)];
c.passwordResetDisabledServers = [d];
fs.writeFileSync(file, JSON.stringify(c, null, 2) + "\n");
' "$DIST/config.json"

echo "Web-App in $DIST für $DOMAIN vorbereitet."
