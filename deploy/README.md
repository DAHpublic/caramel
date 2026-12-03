# Produktions-Deployment (zuckermafia.org)

So läuft Caramel auf dem eigenen Server: Synapse + PostgreSQL, LiveKit mit
lk-jwt-service für Sprach- und Videokanäle, Caddy als Reverse Proxy mit
Let's-Encrypt-Zertifikaten und die Caramel-Web-App. Hintergründe stehen in
[docs/homeserver-einrichten.md](../docs/homeserver-einrichten.md).

Hier liegen **keine Secrets**. Passwörter und Schlüssel erzeugt `install.sh`
auf dem Server selbst und speichert sie nur dort in `/opt/caramel/.env`.

## Aufbau

| Adresse                    | Dienst                                                    |
| -------------------------- | --------------------------------------------------------- |
| `zuckermafia.org`          | Caramel-Web-App und `.well-known/matrix/*`                |
| `matrix.zuckermafia.org`   | Synapse (nur `/_matrix` und `/_synapse/client`)          |
| `rtc.zuckermafia.org`      | LiveKit (`/livekit/sfu`) und lk-jwt-service (`/livekit/jwt`) |

Die Admin-API von Synapse ist von außen nicht erreichbar. Auf dem Server:
`curl http://127.0.0.1:8008/_synapse/admin/...`.

## Dateien

| Datei                                      | Zweck                                                        |
| ------------------------------------------ | ------------------------------------------------------------ |
| `harden-server.sh`                         | Grundabsicherung eines frischen Debian-13-VPS                |
| `install.sh`                               | Secrets erzeugen, Vorlagen füllen, Stack starten, Timer anlegen |
| `docker-compose.yml`                       | Postgres, Synapse, LiveKit, lk-jwt, Caddy                    |
| `Caddyfile`                                | HTTPS, `.well-known`, Sicherheits-Header                     |
| `livekit.yaml.template`                    | LiveKit mit TURN, Medien über UDP 50000–60000                 |
| `synapse/homeserver.yaml.template`         | Synapse-Konfiguration                                         |
| `synapse/lk-jwt-registration.yaml.template`| lk-jwt-service als Application Service                        |
| `.env.example`                             | Welche Secrets es gibt                                        |
| `host/`                                    | Backup- und Update-Skripte mit systemd-Timern                 |

## Neuen Server einrichten

1. **Server:** Debian 13 minimal, eine Partition. Den eigenen SSH-Schlüssel bei
   der Installation hinterlegen.
2. **DNS:** A- und AAAA-Einträge für `zuckermafia.org`, `matrix.` und `rtc.` auf
   den Server. MX-Einträge nicht anfassen.
3. **Absichern** (als root):
   ```sh
   scp -r deploy root@<server>:/root/
   ssh root@<server> sh /root/deploy/harden-server.sh
   ```
   Danach nur noch `ssh admin@<server>`. Root-Login und Passwörter sind aus.
   Notfallzugang: VNC-Konsole im netcup Server Control Panel.
4. **Stack installieren:**
   ```sh
   sudo sh /root/deploy/install.sh
   ```
5. **Web-App bauen und hochladen** (auf dem eigenen Rechner):
   ```sh
   npm install && npm run build
   ```
   In `dist/config.json` `homeserverList` auf `["zuckermafia.org", "matrix.org"]`
   und `"passwordResetDisabledServers": ["zuckermafia.org"]` setzen (der Server
   verschickt keine E-Mails, „Passwort vergessen“ zeigt dann einen Hinweis statt
   eines Formulars, das nie funktioniert). `dist/` nach `/opt/caramel/web/` kopieren.
6. **Admin-Konto anlegen:**
   ```sh
   sudo docker exec -it caramel-synapse-1 register_new_matrix_user \
     -c /config/homeserver.yaml -a http://localhost:8008
   ```
7. **Prüfen:** https://federationtester.matrix.org mit `zuckermafia.org`, und
   https://rtc.zuckermafia.org/livekit/jwt/healthz muss 200 liefern.

## Einstellungen, die bewusst so sind

- **Registrierung nur mit Einladungs-Token.** Token erzeugen:
  ```sh
  curl -X POST -H "Authorization: Bearer <admin-token>" \
    http://127.0.0.1:8008/_synapse/admin/v1/registration_tokens/new \
    -d '{"uses_allowed": 1}'
  ```
- **Kanäle offen, Direktnachrichten verschlüsselt.** Der Server erzwingt keine
  Verschlüsselung (`encryption_enabled_by_default_for_room_type: off`). Caramel
  verschlüsselt Direktnachrichten und private Räume außerhalb des Spaces, Kanäle im
  Space sind unverschlüsselt, damit neue Mitglieder und neue Geräte den ganzen
  Verlauf sehen (wie bei Discord). Wer einen Kanal verschlüsselt haben will, schaltet
  es beim Anlegen unter „Advanced Options“ ein. Bestehende Räume lassen sich nicht
  zurückstellen, siehe „Bestehende Kanäle umstellen“.
- Link-Vorschauen sind aus, Profile sehen nur Leute mit gemeinsamen Räumen.
- **Föderation ist an.** Das Raumverzeichnis ist auch von anderen Servern aus
  lesbar, aber nur Nutzer von zuckermafia.org dürfen Räume eintragen.
- **Einbetten nur durch die eigene Seite** (`X-Frame-Options SAMEORIGIN`,
  `frame-ancestors 'self'`). Sprachkanäle betten Element Call aus
  `/public/element-call/` ein, `DENY` würde sie kaputt machen.
- **Sprachkanäle starten** dürfen nur Nutzer von zuckermafia.org. lk-jwt-service
  ist als Application Service eingebunden und prüft so die Raummitgliedschaft.
- **TURN** läuft nur über UDP 3478 (Relays 30000–40000). TURN über TLS (5349)
  ist aus, weil dafür LiveKit eigene Zertifikate bräuchte.

## Betrieb

- **Backups:** täglich 03:30 nach `/var/backups/caramel` (Datenbank-Dump,
  Signaturschlüssel, eigene Medien, Konfiguration inkl. `.env`), 7 Tage lang.
  Liegen auf derselben Platte, also zusätzlich Snapshots im netcup SCP nutzen.
- **Updates:** Debian-Sicherheitsupdates automatisch (Neustart falls nötig 04:30).
  Container-Images sonntags 05:00 nach einem Backup (`caramel-update`).
- `/opt/caramel` gehört root mit Rechten 700. Befehle also mit `sudo`, z. B.
  `sudo docker compose -f /opt/caramel/docker-compose.yml logs -f synapse`.
- Nach einer Änderung am `Caddyfile` `sudo docker restart caramel-caddy-1`.
  Ein `caddy reload` sieht die neue Datei nicht, weil sie einzeln eingebunden ist.

## Stickerpack

Das Caramel-Stickerpack liegt in `assets/stickers/caramel/` (22 Sticker plus
`pack-logo.webp`, Ausgangsblatt `assets/stickers/caramel-stickerpack-sheet.png`).
Auf dem Server ist es im öffentlichen Raum `#caramel-sticker:zuckermafia.org`.

```sh
# Blatt zerschneiden (pip install pillow numpy scipy)
python scripts/stickers/cut-sheet.py blatt.png ausgabe/
# Pack hochladen (Admin-Token, auf dem Server über 127.0.0.1)
HOMESERVER=http://127.0.0.1:8008 TOKEN=<admin-token> \
  python3 scripts/stickers/upload-pack.py assets/stickers/caramel
```

Nutzer treten dem Raum bei und aktivieren das Pack unter
„Emojis & Sticker“ als globales Pack. Liegt ein Pack in einem Space, haben es alle
Räume darin automatisch.

## Bestehende Kanäle umstellen

Kanäle, die vor der Umstellung angelegt wurden, bleiben verschlüsselt. Matrix kann
Verschlüsselung in einem Raum nicht wieder abschalten. So zieht man um:

1. In `/opt/caramel/synapse/homeserver.yaml` die Zeile auf
   `encryption_enabled_by_default_for_room_type: off` ändern, dann
   `cd /opt/caramel && sudo docker compose restart synapse`.
2. Im Space über „Add Channel“ den Kanal neu anlegen (gleicher Name, Verschlüsselung aus).
3. Den alten Kanal umbenennen (z. B. „allgemein-alt“) oder aus dem Space entfernen.
   Wer den alten Verlauf braucht, kann ihn dort weiter lesen.
