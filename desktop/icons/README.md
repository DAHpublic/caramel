# Caramel App-Icons

Icons für die geplante Desktop-App (Electron, Windows/macOS/Linux).
Die Dateinamen folgen der Konvention von electron-builder, das Verzeichnis
kann dort direkt als `directories.buildResources` bzw. `icon` genutzt werden.

| Datei                        | Wofür                                    |
| ---------------------------- | ---------------------------------------- |
| `AppIcon-source.png`         | Original (1254 × 1254), Quelle für alles |
| `icon.png`                   | 1024 × 1024, Linux und allgemein         |
| `512x512.png`, `256x256.png` | Linux (AppImage/deb)                     |
| `icon.ico`                   | Windows (16–256 px)                      |
| `icon.icns`                  | macOS (16–1024 px)                       |

Das Logo im Browser-Tab und in der Web-App kommt aus
`public/res/svg/caramel.svg`.
