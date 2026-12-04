# Rechtliches: Datenschutz, Impressum, Cookie-Banner

> Keine Rechtsberatung. Diese Seite fasst zusammen, was technisch geprüft wurde und
> was nach gängiger Auslegung von DSGVO, TDDDG und DDG daraus folgt. Bei Zweifeln
> hilft eine Anwältin oder ein Anwalt für IT-Recht.

## Kurzfassung

- **Kein Cookie-Banner nötig.** Caramel setzt keine Cookies und lädt nichts von
  Drittanbietern. Gespeichert wird nur, was für Anmeldung, Verschlüsselung und
  Einstellungen unbedingt nötig ist (§ 25 Abs. 2 Nr. 2 TDDDG).
- **Datenschutzerklärung:** liegt unter `/public/legal/datenschutz.html`, verlinkt
  auf Login/Registrierung (Fußzeile) und in den Einstellungen unter „Über“.
- **Impressum:** bewusst keins (Entscheidung Dezember 2026, siehe unten).
- **Platzhalter:** Domain, Betreiber, Hoster und Aufsichtsbehörde (`__DOMAIN__`,
  `__BETREIBER_*__`, `__HOSTER__`, `__AUFSICHTSBEHOERDE__`) stehen nicht im Repo. Sie
  kommen aus der lokalen, gitignorten `deploy/.env.web` (Vorlage `deploy/web.env.example`)
  und werden beim Deployment mit `deploy/prepare-web.sh` eingesetzt.

## Was geprüft wurde (Stand Dezember 2026)

Live auf der eigenen Instanz und im Code:

| Prüfpunkt                   | Ergebnis                                                                                     |
| --------------------------- | -------------------------------------------------------------------------------------------- |
| Netzwerkanfragen beim Laden | nur die eigene Domain (JS, CSS, Schrift, Sprachdateien, config.json, .well-known)       |
| Cookies                     | keine (`document.cookie` leer)                                                               |
| Schriften                   | Inter und Twemoji liegen im Bundle, kein Google Fonts                                        |
| Analyse/Tracking/Sentry     | keins im Client; Element-Call-Konfiguration ist leer (`{}`), also auch dort kein Tracking    |
| Element Call (Sprachkanäle) | selbst ausgeliefert unter `/public/element-call/`, Medien über eigenes LiveKit               |
| Bilder in Nachrichten       | nur `mxc://` vom eigenen Homeserver; externe Bild-URLs werden zu Links                       |
| Link-Vorschauen             | auf dem Server abgeschaltet                                                                  |
| Browser-Speicher            | localStorage/IndexedDB: Sitzung, Krypto-Schlüssel, Nachrichten-Cache, Einstellungen, Sprache |
| Service Worker              | nur, um Medien mit dem Zugangstoken vom Homeserver zu laden                                  |

Externe Ziele gibt es nur als **Links**, die man selbst anklickt (GitHub, matrix.org,
OpenStreetMap bei geteiltem Standort). Das braucht keine Einwilligung.

Wichtig für später: Wer Google Fonts, ein CDN, Analytics, Sentry, YouTube-Einbettungen
oder einen externen TURN-/STUN-Server einbaut, braucht dafür eine Prüfung und
wahrscheinlich doch eine Einwilligung. Solche Dienste besser selbst hosten.

## Was der Betreiber erledigen muss

1. **Platzhalter füllen:** `deploy/web.env.example` nach `deploy/.env.web` kopieren und
   ausfüllen. `deploy/prepare-web.sh` setzt die Werte beim Deployment ein.
2. **AV-Vertrag mit dem Hoster abschließen** (Art. 28 DSGVO). Die meisten Hoster bieten
   ihn im Kundenbereich zum Abschließen an.
3. **Aufbewahrungsfristen auf dem Server einstellen** (siehe unten) und die
   Zahlen in der Datenschutzerklärung anpassen, falls sie abweichen.
4. Neue Nutzer beim Einladen kurz auf die Datenschutzerklärung hinweisen.

## Brauche ich überhaupt ein Impressum?

§ 5 DDG verlangt ein Impressum nur für _geschäftsmäßige_, in der Regel gegen
Entgelt angebotene digitale Dienste. § 18 MStV nimmt Angebote aus, die
ausschließlich persönlichen oder familiären Zwecken dienen. Ein privater Chat für
einen Freundeskreis ohne Geld und ohne öffentliche Inhalte fällt nach gängiger
Ansicht unter keine der beiden Pflichten.

Trotzdem gilt: Die **Datenschutzerklärung** muss den Verantwortlichen mit Kontakt
nennen (Art. 13 DSGVO). Ob die DSGVO bei einem rein privaten Kreis überhaupt
greift (Haushaltsausnahme, Art. 2 Abs. 2 lit. c), ist unsicher, weil der Server
öffentlich erreichbar ist, föderiert und fremde Konten zulässt. Deshalb die
Empfehlung: Datenschutzerklärung auf jeden Fall.

**Entscheidung (Dezember 2026):** kein Impressum, keine Postanschrift. Die
Datenschutzerklärung nennt Name und E-Mail als Kontakt; eine Postanschrift
verlangt Art. 13 DSGVO nicht ausdrücklich. Sollte das Angebot einmal öffentlich
oder geschäftsmäßig werden (offene Registrierung, Spenden, Werbung), muss ein
Impressum nachgerüstet werden, notfalls mit einer c/o-Adresse eines
Impressum-Service.

## Server: Aufbewahrungsfristen

Die Datenschutzerklärung nennt 7 Tage für Logs, gelöschte Nachrichten und Backups.
So stellt man das ein:

**Caddy-Zugriffslogs** (falls aktiviert, sonst nichts zu tun):

```caddyfile
log {
	output file /var/log/caddy/access.log {
		roll_keep_for 168h
	}
}
```

**Docker-Container-Logs** (`/etc/docker/daemon.json`, danach Container neu erstellen):

```json
{ "log-driver": "json-file", "log-opts": { "max-size": "20m", "max-file": "3" } }
```

Größenbegrenzt statt zeitbegrenzt; bei wenig Verkehr können ältere Zeilen länger
liegen bleiben. Wer es genau will, nutzt `journald` mit `MaxRetentionSec=7day`.

**Synapse** (`homeserver.yaml`):

```yaml
# Zuletzt gesehene IP/User-Agent pro Gerät (Standard: 28 Tage)
user_ips_max_age: 7d
# Inhalt gelöschter Nachrichten endgültig entfernen (Standard: 7 Tage)
redaction_retention_period: 7d
# Synapse-Logdatei: in log.config den RotatingFileHandler/TimedRotatingFileHandler
# auf when: midnight, backupCount: 7 stellen
```

**Backups:** alte Sicherungen nach 7 Tagen löschen (z. B. `find … -mtime +7 -delete`
im Backup-Skript). Snapshots beim Hoster haben eigene Fristen.

## Optional

- **Konto selbst löschen:** Caramel hat dafür noch keinen Knopf. Bis dahin löscht der
  Admin auf Anfrage (Synapse Admin API `deactivate` mit `erase: true`).
- **Nutzungsbedingungen mit Zustimmung:** Synapse kann beim Registrieren eine
  Zustimmung zu Regeln abfragen (`user_consent`). Für einen Freundeskreis nicht nötig.
