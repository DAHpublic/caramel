# Eigenen Homeserver für Caramel einrichten

Diese Anleitung beschreibt einen Server für eine Freundesgruppe (bis ca. 50
Leute) mit Text- **und** Sprachkanälen. Beispiel-Domain: `example.org`.
Ersetze sie überall durch deine eigene.

> Der lokale Test-Stack (`dev/stack/`, siehe [lokal-testen.md](lokal-testen.md))
> ist genauso aufgebaut und eine gute Vorlage. Er ist aber **unsicher
> konfiguriert** (offene Registrierung, feste Secrets) und darf so nicht ins
> Internet.

> Eine fertige, abgesicherte Produktions-Konfiguration mit Installations-, Backup- und Update-Skripten liegt in
> [`deploy/`](../deploy/README.md). Dort ist lk-jwt-service zusätzlich als
> Application Service eingebunden (`LIVEKIT_HS_SERVER_NAME`,
> `msc4502_enabled`/`msc4512_enabled`), wie es aktuelle Versionen verlangen.

## Überblick

| Dienst             | Aufgabe                                              | Adresse (Beispiel)               |
| ------------------ | ---------------------------------------------------- | -------------------------------- |
| Synapse + Postgres | Homeserver: Konten, Server (Spaces), Kanäle, Dateien | `matrix.example.org`          |
| LiveKit            | Medienserver (SFU) für Sprache, Video, Bildschirm    | `rtc.example.org/livekit/sfu` |
| lk-jwt-service     | Gibt Matrix-Nutzern Zugangstoken für LiveKit         | `rtc.example.org/livekit/jwt` |
| Reverse Proxy      | HTTPS (Let's Encrypt), `.well-known`                 | Caddy oder nginx                 |
| Caramel (Web-App)  | Statische Dateien aus `npm run build`                | `chat.example.org`            |

Die Matrix-IDs sehen dann so aus: `@alice:example.org`.

## 1. Server und DNS

- **VPS:** 2 vCPU, 4 GB RAM, 40 GB SSD reichen für eine Freundesgruppe mit
  gleichzeitigen Sprachkanälen. Bildschirmübertragung kostet vor allem
  Bandbreite, nicht CPU. Dateien landen auf der Platte, also Speicher nach
  Bedarf erweitern.
- **DNS:** A/AAAA-Einträge für `example.org`, `matrix.`, `rtc.` und `chat.`
  auf den Server.
- **Firewall:**

  | Port               | Wofür                                                                         |
  | ------------------ | ----------------------------------------------------------------------------- |
  | 80, 443/tcp        | HTTPS (und Zertifikate)                                                       |
  | 7881/tcp           | LiveKit, Fallback über TCP                                                    |
  | 50000–60000/udp    | LiveKit-Medien (Sprache/Video)                                                |
  | 3478/udp, 5349/tcp | Eingebauter TURN-Server von LiveKit (empfohlen, hilft bei strengen Firewalls) |

  Port 8448 (Föderation) ist nicht nötig, wenn `.well-known/matrix/server`
  auf Port 443 zeigt (siehe unten).

## 2. Der einfache Weg: matrix-docker-ansible-deploy

[matrix-docker-ansible-deploy](https://github.com/spantaleev/matrix-docker-ansible-deploy)
richtet Synapse, Postgres, Proxy, Zertifikate, LiveKit und lk-jwt-service
(dort „Matrix RTC“) mit wenigen Zeilen Konfiguration ein und hält sie aktuell.
Für eine Freundesgruppe ist das meist die bequemste Lösung. Danach nur noch
Abschnitt 4 (Synapse-Funktionen) prüfen und Caramel ausliefern (Abschnitt 6).

## 3. Der manuelle Weg: Docker Compose

Ausgangspunkt ist `dev/stack/`. Die Unterschiede für den Echtbetrieb:

- Postgres statt SQLite (`database: name: psycopg2 ...`).
- `server_name: example.org`, `public_baseurl: https://matrix.example.org/`.
- Secrets (`registration_shared_secret`, `macaroon_secret_key`, `form_secret`,
  LiveKit-Key/Secret) zufällig erzeugen, z. B. mit `openssl rand -hex 32`.
- LiveKit mit `use_external_ip: true` (statt `--node-ip 127.0.0.1`) und
  `network_mode: host`, damit der große UDP-Portbereich ohne Docker-NAT läuft.
- TURN in `livekit.yaml` aktivieren:
  ```yaml
  turn:
    enabled: true
    domain: rtc.example.org
    udp_port: 3478
    tls_port: 5349
  ```
- lk-jwt-service:
  ```yaml
  LIVEKIT_URL: wss://rtc.example.org/livekit/sfu
  LIVEKIT_KEY: <key>
  LIVEKIT_SECRET: <secret>
  LIVEKIT_FULL_ACCESS_HOMESERVERS: example.org
  ```
  `LIVEKIT_INSECURE_SKIP_VERIFY_TLS` **weglassen**. Nur Nutzer der unter
  `LIVEKIT_FULL_ACCESS_HOMESERVERS` genannten Server dürfen neue Anrufe
  starten, Gäste anderer Server können nur beitreten.
- LiveKit-Webhook auf `http://lk-jwt:8080/sfu_webhook` mit `api_key` = LiveKit-Key
  (wie in `dev/stack/livekit.yaml`).

## 4. Synapse-Funktionen für Sprachkanäle

Caramel nutzt MatrixRTC (das Protokoll hinter Element Call). In
`homeserver.yaml`:

```yaml
experimental_features:
  msc3266_enabled: true # Room summary API
  msc4140_enabled: true # Delayed events: Teilnehmer verschwinden bei Verbindungsabbruch
  msc4222_enabled: true # state_after in /sync
  msc4143_enabled: true # MatrixRTC
  msc4354_enabled: true # Sticky events (neue Anruf-Mitgliedschaften)
max_event_delay_duration: 24h
rc_message:
  per_second: 0.5
  burst_count: 30
rc_delayed_event_mgmt:
  per_second: 1
  burst_count: 20
```

Die `msc...`-Schalter sind experimentell und ändern sich mit Synapse-Versionen.
Bei einem Update die Synapse-Release-Notes kurz prüfen.

**Registrierung:** Keine offene Registrierung! Für Freunde am einfachsten mit
Einladungs-Tokens:

```yaml
enable_registration: true
registration_requires_token: true
```

Token erzeugen (Admin-API, als Server-Admin):

```sh
curl -X POST -H "Authorization: Bearer <admin-token>" \
  https://matrix.example.org/_synapse/admin/v1/registration_tokens/new \
  -d '{"uses_allowed": 10}'
```

Den eigenen Admin-Account legt man einmalig mit
`docker compose exec synapse register_new_matrix_user -c /config/homeserver.yaml http://localhost:8008 -a`
an.

## 5. `.well-known` und Reverse Proxy

Unter **`https://example.org`** (der Hauptdomain, nicht `matrix.`):

`/.well-known/matrix/client`

```json
{
  "m.homeserver": { "base_url": "https://matrix.example.org" },
  "org.matrix.msc4143.rtc_foci": [
    { "type": "livekit", "livekit_service_url": "https://rtc.example.org/livekit/jwt" }
  ]
}
```

`/.well-known/matrix/server`

```json
{ "m.server": "matrix.example.org:443" }
```

Beide mit `Content-Type: application/json` und
`Access-Control-Allow-Origin: *` ausliefern. Ohne den `rtc_foci`-Eintrag
blendet Caramel das Beitreten zu Sprachkanälen aus.

Beispiel für Caddy:

```caddyfile
example.org {
	header /.well-known/matrix/* Content-Type application/json
	header /.well-known/matrix/* Access-Control-Allow-Origin *
	respond /.well-known/matrix/client `{"m.homeserver":{"base_url":"https://matrix.example.org"},"org.matrix.msc4143.rtc_foci":[{"type":"livekit","livekit_service_url":"https://rtc.example.org/livekit/jwt"}]}`
	respond /.well-known/matrix/server `{"m.server":"matrix.example.org:443"}`
}

matrix.example.org {
	reverse_proxy /_matrix/* synapse:8008
	reverse_proxy /_synapse/client/* synapse:8008
}

rtc.example.org {
	handle_path /livekit/jwt/* {
		reverse_proxy lk-jwt:8080
	}
	handle_path /livekit/sfu/* {
		reverse_proxy livekit:7880
	}
}

chat.example.org {
	root * /srv/caramel
	try_files {path} /index.html
	file_server
}
```

(Läuft LiveKit mit `network_mode: host`, dort `localhost:7880` statt
`livekit:7880` eintragen.)

## 6. Caramel ausliefern

```sh
npm ci
npm run build      # Ergebnis in dist/
```

`dist/` nach `/srv/caramel` kopieren. In `dist/config.json` den eigenen Server
als Standard setzen (beim Produktions-Deployment erledigt das `deploy/prepare-web.sh`,
siehe [deploy/README.md](../deploy/README.md)):

```json
{
  "defaultHomeserver": 0,
  "homeserverList": ["example.org"],
  "allowCustomHomeservers": false
}
```

(Die übrigen Felder der Datei unverändert lassen.)

## 7. Kurzer Funktionstest

1. https://example.org/.well-known/matrix/client im Browser öffnen: JSON mit `rtc_foci`?
2. https://rtc.example.org/livekit/jwt/healthz liefert Status 200?
3. https://federationtester.matrix.org/ mit `example.org` prüfen.
4. In Caramel anmelden, Server anlegen, Sprachkanal erstellen, mit zwei Geräten beitreten.

## Desktop-Apps

Geplant ist eine Electron-App für Windows, macOS und Linux, die dieselbe
Web-Oberfläche nutzt. Am Server ändert sich dafür nichts.
