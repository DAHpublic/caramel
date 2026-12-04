#!/usr/bin/env python3
"""
Caramel demo data: fills a *local test* homeserver with a "Caramel-Demo"
server (Matrix space), text and voice channels, a few users and messages,
so the UI can be tried without a real community.

Usage:
    python3 scripts/dev/seed-demo.py [--hs http://localhost:8008] [--password demo1234]

Needs a homeserver with open registration, e.g. the local stack in dev/stack/
(see docs/lokal-testen.md; use --hs http://127.0.0.1:8008 there).
Only uses the Python standard library. Never point this at a real server.
"""

import argparse
import json
import time
import urllib.error
import urllib.parse
import urllib.request

USERS = [
    ("alice", "Alice"),
    ("bob", "Bob"),
    ("carol", "Carol"),
    ("dave", "Dave"),
    ("erin", "Erin"),
]


class Client:
    def __init__(self, hs: str):
        self.hs = hs.rstrip("/")
        self.token = None
        self.user_id = None
        self.txn = int(time.time() * 1000)

    def req(self, method, path, body=None, raw=None, content_type="application/json"):
        url = self.hs + path
        data = None
        headers = {}
        if raw is not None:
            data = raw
            headers["Content-Type"] = content_type
        elif body is not None:
            data = json.dumps(body).encode()
            headers["Content-Type"] = "application/json"
        if self.token:
            headers["Authorization"] = f"Bearer {self.token}"
        r = urllib.request.Request(url, data=data, headers=headers, method=method)
        try:
            with urllib.request.urlopen(r) as res:
                return json.loads(res.read() or b"{}")
        except urllib.error.HTTPError as e:
            payload = json.loads(e.read() or b"{}")
            payload["_status"] = e.code
            return payload

    def register_or_login(self, user, password, display):
        res = self.req(
            "POST",
            "/_matrix/client/v3/register",
            {"username": user, "password": password, "auth": {"type": "m.login.dummy"}},
        )
        if res.get("_status") == 401 and "session" in res:
            res = self.req(
                "POST",
                "/_matrix/client/v3/register",
                {
                    "username": user,
                    "password": password,
                    "auth": {"type": "m.login.dummy", "session": res["session"]},
                },
            )
        if "access_token" not in res:
            res = self.req(
                "POST",
                "/_matrix/client/v3/login",
                {
                    "type": "m.login.password",
                    "identifier": {"type": "m.id.user", "user": user},
                    "password": password,
                },
            )
        if "access_token" not in res:
            raise SystemExit(f"Could not register or log in {user}: {res}")
        self.token = res["access_token"]
        self.user_id = res["user_id"]
        self.req(
            "PUT",
            f"/_matrix/client/v3/profile/{urllib.parse.quote(self.user_id)}/displayname",
            {"displayname": display},
        )
        return self

    def create_room(self, **body):
        res = self.req("POST", "/_matrix/client/v3/createRoom", body)
        if "room_id" not in res:
            raise SystemExit(f"createRoom failed: {res}")
        return res["room_id"]

    def state(self, room_id, ev_type, key, content):
        q = urllib.parse.quote
        return self.req(
            "PUT", f"/_matrix/client/v3/rooms/{q(room_id)}/state/{q(ev_type)}/{q(key)}", content
        )

    def join(self, room_id, via):
        q = urllib.parse.quote
        return self.req("POST", f"/_matrix/client/v3/join/{q(room_id)}?server_name={q(via)}", {})

    def send(self, room_id, content, ev_type="m.room.message"):
        self.txn += 1
        q = urllib.parse.quote
        return self.req(
            "PUT", f"/_matrix/client/v3/rooms/{q(room_id)}/send/{ev_type}/{self.txn}", content
        )

    def text(self, room_id, body):
        return self.send(room_id, {"msgtype": "m.text", "body": body})

    def upload(self, data: bytes, name: str, mime: str):
        q = urllib.parse.quote
        res = self.req(
            "POST", f"/_matrix/media/v3/upload?filename={q(name)}", raw=data, content_type=mime
        )
        return res["content_uri"]


def announce_in_call(client, room_id, device_id="DEMODEVICE"):
    """Legacy MatrixRTC membership (org.matrix.msc3401.call.member), valid for 4h."""
    state_key = f"_{client.user_id}_{device_id}_m.call"
    return client.state(
        room_id,
        "org.matrix.msc3401.call.member",
        state_key,
        {
            "application": "m.call",
            "call_id": "",
            "scope": "m.room",
            "device_id": device_id,
            "expires": 4 * 60 * 60 * 1000,
            "focus_active": {"type": "livekit", "focus_selection": "oldest_membership"},
            "foci_preferred": [],
        },
    )


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--hs", default="http://localhost:8008")
    ap.add_argument("--password", default="demo1234")
    args = ap.parse_args()

    clients = {u: Client(args.hs).register_or_login(u, args.password, d) for u, d in USERS}
    owner = clients["alice"]
    server_name = owner.user_id.split(":", 1)[1]
    others = [c for u, c in clients.items() if u != "alice"]

    # Room v12+: the creator is implicitly all-powerful and must not be listed.
    power = {"users": {clients["bob"].user_id: 50}}

    space = owner.create_room(
        name="Caramel-Demo",
        topic="Unser Server. Seid nett zueinander.",
        preset="public_chat",
        creation_content={"type": "m.space"},
        power_level_content_override=power,
    )

    def channel(name, topic, voice=False):
        body = dict(
            name=name,
            topic=topic,
            preset="public_chat",
            power_level_content_override=power,
            initial_state=[
                {
                    "type": "m.space.parent",
                    "state_key": space,
                    "content": {"via": [server_name], "canonical": True},
                }
            ],
        )
        if voice:
            body["creation_content"] = {"type": "org.matrix.msc3417.call"}
            body["initial_state"].append(
                {"type": "org.matrix.msc3401.call", "state_key": "", "content": {}}
            )
            # Everyone may announce that they joined the call.
            body["power_level_content_override"] = {
                **power,
                "events": {"org.matrix.msc3401.call.member": 0},
            }
        room = owner.create_room(**body)
        owner.state(space, "m.space.child", room, {"via": [server_name], "suggested": True})
        return room

    allgemein = channel("allgemein", "Alles, was sonst nirgends hinpasst")
    memes = channel("memes", "Nur die besten")
    zocken = channel("zocken", "Wer ist heute Abend online?")
    channel("Lounge", "Einfach quatschen", voice=True)
    gaming = channel("Gaming", "Voice für Games", voice=True)

    for c in others:
        c.join(space, server_name)
        for room in (allgemein, memes, zocken, gaming):
            c.join(room, server_name)

    # Pretend Carol and Erin sit in the "Gaming" voice channel, so the participant
    # list under voice channels can be seen without a LiveKit server.
    for user in ("carol", "erin"):
        announce_in_call(clients[user], gaming)

    script = [
        ("alice", allgemein, "Willkommen bei Caramel, Leute! 🍬"),
        ("bob", allgemein, "Sieht ja fast aus wie Discord 😄"),
        ("carol", allgemein, "Endlich ohne Nitro-Werbung"),
        ("dave", allgemein, "Kann man hier auch Dateien schicken?"),
        ("alice", allgemein, "Klar, einfach reinziehen oder auf das + klicken."),
        ("erin", zocken, "Heute 20 Uhr eine Runde?"),
        ("carol", zocken, "Bin dabei, ich komm in den Gaming-Voice"),
        ("bob", memes, "Ich lade gleich was hoch…"),
    ]
    for user, room, body in script:
        clients[user].text(room, body)

    note = (
        "Einkaufsliste Grillabend\n- Würstchen\n- Grillkäse\n- Karamell-Eis (natürlich)\n"
    ).encode()
    uri = clients["dave"].upload(note, "grillabend.txt", "text/plain")
    clients["dave"].send(
        allgemein,
        {
            "msgtype": "m.file",
            "body": "grillabend.txt",
            "url": uri,
            "info": {"mimetype": "text/plain", "size": len(note)},
        },
    )

    print(f"Done. Log in at your Caramel dev server with homeserver {args.hs}")
    print(f"Users: {', '.join(u for u, _ in USERS)}  password: {args.password}")


if __name__ == "__main__":
    main()
