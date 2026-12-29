import hashlib, hmac, os, sqlite3
from contextlib import closing
from flask import Flask, abort, jsonify, request, send_from_directory

app = Flask(__name__, static_folder=None)
HERE = os.path.dirname(os.path.abspath(__file__))
DB = os.path.join(HERE, "passwords.db")

with closing(sqlite3.connect(DB)) as db, db:
    db.execute("CREATE TABLE IF NOT EXISTS history (id INTEGER PRIMARY KEY, client TEXT, salt BLOB, hash BLOB)")

def digest(password, salt):
    return hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 100_000)

def client_id():
    cid = request.headers.get("X-Client-Id", "")
    if not 8 <= len(cid) <= 64:
        abort(400)
    return cid

def password():
    data = request.get_json(silent=True)
    p = data.get("password") if isinstance(data, dict) else None
    if not isinstance(p, str) or not 1 <= len(p) <= 128:
        abort(400)
    return p

def used(db, cid, p):
    rows = db.execute("SELECT salt, hash FROM history WHERE client=?", (cid,))
    return any(hmac.compare_digest(digest(p, s), h) for s, h in rows)

@app.get("/")
def home():
    return send_from_directory(HERE, "index.html")

@app.get("/<any('style.css','script.js'):name>")
def asset(name):
    return send_from_directory(HERE, name)

@app.post("/api/check")
def check():
    cid, p = client_id(), password()
    with closing(sqlite3.connect(DB)) as db:
        return jsonify(reused=used(db, cid, p))

@app.post("/api/save")
def save():
    cid, p = client_id(), password()
    with closing(sqlite3.connect(DB)) as db, db:
        if not used(db, cid, p):
            salt = os.urandom(16)
            db.execute("INSERT INTO history (client, salt, hash) VALUES (?,?,?)", (cid, salt, digest(p, salt)))
            db.execute("DELETE FROM history WHERE client=? AND id NOT IN (SELECT id FROM history WHERE client=? ORDER BY id DESC LIMIT 10)", (cid, cid))
    return jsonify(ok=True)

@app.delete("/api/history")
def wipe():
    cid = client_id()
    with closing(sqlite3.connect(DB)) as db, db:
        db.execute("DELETE FROM history WHERE client=?", (cid,))
    return jsonify(ok=True)

if __name__ == "__main__":
    app.run(port=5000)
