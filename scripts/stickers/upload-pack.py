#!/usr/bin/env python3
"""Lädt ein Stickerpack als Raum-Pack (MSC2545, im.ponies.room_emotes) hoch.

Erstellt einen öffentlichen Raum, in dem nur Admins schreiben dürfen, lädt alle
Sticker hoch und setzt das Pack als State-Event. Nur Python-Standardbibliothek.

  HOMESERVER=http://127.0.0.1:8008 TOKEN=<admin-access-token> \
    python3 upload-pack.py assets/stickers/caramel --alias caramel-sticker

Dateien: NN-kuerzel.webp werden zu Stickern (Kürzel = Teil nach "NN-"),
pack-logo.webp wird Bild von Pack und Raum.
"""
import argparse, glob, json, os, urllib.parse, urllib.request

ap = argparse.ArgumentParser()
ap.add_argument("folder")
ap.add_argument("--alias", default="caramel-sticker")
ap.add_argument("--name", default="Caramel Sticker")
ap.add_argument("--pack-name", default="Caramel")
ap.add_argument("--room", help="vorhandenen Raum aktualisieren statt neu anlegen")
a = ap.parse_args()
HS, TOKEN = os.environ["HOMESERVER"].rstrip("/"), os.environ["TOKEN"]
q = lambda s: urllib.parse.quote(s, safe="")

def call(method, path, body=None, ctype="application/json"):
    data = body if isinstance(body, bytes) else (json.dumps(body).encode() if body is not None else None)
    req = urllib.request.Request(HS + path, data=data, method=method,
                                 headers={"Authorization": "Bearer " + TOKEN, "Content-Type": ctype})
    return json.load(urllib.request.urlopen(req))

def upload(path):
    with open(path, "rb") as f:
        return call("POST", "/_matrix/media/v3/upload?filename=" + q(os.path.basename(path)), f.read(), "image/webp")["content_uri"]

logo = upload(os.path.join(a.folder, "pack-logo.webp"))
images = {}
for f in sorted(glob.glob(os.path.join(a.folder, "[0-9][0-9]-*.webp"))):
    code = os.path.basename(f)[3:-5]
    images[code] = {"url": upload(f), "body": code.capitalize(), "usage": ["sticker"],
                    "info": {"w": 512, "h": 512, "mimetype": "image/webp", "size": os.path.getsize(f)}}

room = a.room or call("POST", "/_matrix/client/v3/createRoom", {
    "name": a.name, "preset": "public_chat", "visibility": "public", "room_alias_name": a.alias,
    "topic": "Stickerpack. Beitreten und in den Einstellungen unter Emojis & Sticker global aktivieren.",
    "power_level_content_override": {"events_default": 100, "state_default": 100, "invite": 100},
    "initial_state": [{"type": "m.room.avatar", "state_key": "", "content": {"url": logo}},
                      {"type": "m.room.history_visibility", "state_key": "", "content": {"history_visibility": "world_readable"}}],
})["room_id"]
call("PUT", f"/_matrix/client/v3/rooms/{q(room)}/state/im.ponies.room_emotes/{q(a.pack_name.lower())}",
     {"pack": {"display_name": a.pack_name, "avatar_url": logo, "usage": ["sticker"]}, "images": images})
call("PUT", f"/_matrix/client/v3/directory/list/room/{q(room)}", {"visibility": "public"})
print(room, len(images), "Sticker")
