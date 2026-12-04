# Caramel lokal testen

Zwei Wege, je nachdem, was du ausprobieren willst:

| Was                          | Weg A: nur die Oberfläche | Weg B: kompletter Test-Stack |
| ---------------------------- | ------------------------- | ---------------------------- |
| Text-Kanäle, Dateien, Themes | ✅                        | ✅                           |
| Sprachkanäle (LiveKit)       | ❌                        | ✅ (siehe Hinweis unten)     |
| Braucht Docker               | nein                      | ja                           |

## Voraussetzungen

- Node.js in der Version aus `.node-version`
- Python 3 (nur für die Demo-Daten)
- Für Weg B: Docker mit Compose v2

```sh
npm ci
npm start          # Dev-Server auf http://localhost:8080
```

## Weg A: Oberfläche gegen matrix.org

`npm start`, im Browser http://localhost:8080 öffnen und mit einem bestehenden
matrix.org-Konto anmelden. Gut, um Layout und Themes anzuschauen. Sprachkanäle
gehen damit nur, wenn der Server MatrixRTC anbietet.

## Weg B: Lokaler Test-Stack mit Docker

Der Stack in `dev/stack/` startet:

- **Synapse** als Homeserver `caramel.localhost` (offene Registrierung)
- **LiveKit** + **lk-jwt-service** für Sprach- und Videokanäle (`rtc.caramel.localhost`)
- **Caddy** für HTTPS (lokale CA) und `/.well-known/matrix/client` inklusive `rtc_foci`

`*.localhost` zeigt in Chrome, Edge und Firefox automatisch auf deinen Rechner,
ein Eintrag in `/etc/hosts` ist nicht nötig.

### 1. Starten

```sh
docker compose -f dev/stack/docker-compose.yml up -d
docker compose -f dev/stack/docker-compose.yml logs -f synapse   # bis "Synapse now listening"
```

Port 443 muss frei sein.

### 2. Der lokalen CA vertrauen

Caddy stellt Zertifikate aus einer eigenen, lokalen CA aus. Damit der Browser
nicht meckert (und das eingebettete Element Call funktioniert), das
Root-Zertifikat importieren:

```sh
docker compose -f dev/stack/docker-compose.yml cp \
  caddy:/data/caddy/pki/authorities/local/root.crt ./caramel-dev-ca.crt
```

- **macOS:** Doppelklick auf die Datei → Schlüsselbund → Zertifikat auf „Immer vertrauen“
- **Windows:** Doppelklick → Zertifikat installieren → „Vertrauenswürdige Stammzertifizierungsstellen“
- **Linux/Chrome:** Einstellungen → Datenschutz → Zertifikate verwalten → Zertifizierungsstellen → Importieren
- **Firefox:** eigene Zertifikatsverwaltung, dort unter „Zertifizierungsstellen“ importieren

Alternativ einmal https://caramel.localhost/_matrix/client/versions und
https://rtc.caramel.localhost/livekit/sfu/ öffnen und die Ausnahme bestätigen.

### 3. Demo-Daten anlegen

```sh
python3 scripts/dev/seed-demo.py --hs http://127.0.0.1:8008
```

Legt die Nutzer `alice`, `bob`, `carol`, `dave`, `erin` (Passwort `demo1234`)
und den Server „Caramel-Demo“ mit Text- und Sprachkanälen, Nachrichten und einer
Datei an. Carol und Erin „sitzen“ im Sprachkanal _Gaming_, damit man die
Teilnehmerliste ohne echten Anruf sieht. Das Skript darf mehrfach laufen, legt
dann aber jedes Mal einen neuen Server an.

### 4. Anmelden

`npm start`, dann http://localhost:8080 öffnen, als Homeserver
`caramel.localhost` eintragen und z. B. als `alice` / `demo1234` anmelden.

Für einen Sprachtest zwei Browser (oder ein normales und ein privates Fenster)
mit zwei Nutzern öffnen und beide in denselben Sprachkanal klicken.

### Aufräumen

```sh
docker compose -f dev/stack/docker-compose.yml down       # stoppen
docker compose -f dev/stack/docker-compose.yml down -v    # stoppen und alle Daten löschen
```

### Was getestet ist und was nicht

- Getestet: Synapse, Caddy (HTTPS, `.well-known` mit `rtc_foci`), LiveKit hinter
  Caddy, Demo-Daten und Anmeldung in Caramel über `https://caramel.localhost`.
- **Noch nicht getestet:** ein echter Sprachanruf über lk-jwt-service. In der
  Entwicklungsumgebung ließ sich das Image nicht laden. Falls es hakt, zuerst
  `docker compose -f dev/stack/docker-compose.yml logs lk-jwt livekit` anschauen.

### Häufige Probleme

- **„Port 443 already in use“:** Anderen lokalen Webserver stoppen oder in
  `docker-compose.yml` den Caddy-Port ändern (dann aber auch die URLs im
  `Caddyfile` und `homeserver.yaml` anpassen).
- **Sprachkanal lässt sich nicht betreten:** Caramel blendet „Beitreten“ aus,
  wenn `https://caramel.localhost/.well-known/matrix/client` kein
  `org.matrix.msc4143.rtc_foci` liefert oder das Zertifikat nicht vertraut wird.
- **Kein Ton zwischen zwei Rechnern:** Der Stack ist nur für _einen_ Rechner
  gedacht (LiveKit meldet `127.0.0.1` als Adresse).
