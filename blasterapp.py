import base64
from flask import Response
import io
import qrcode
from flask import send_file
import json, os, re, time
import broadlink
from flask import Flask, render_template, jsonify, request

DATA_DIR = "/app/data"
os.makedirs(DATA_DIR, exist_ok=True)
BLASTERS_PATH = os.path.join(DATA_DIR, "blasters.json")
ROOMS_PATH = os.path.join(DATA_DIR, "rooms.json")

app = Flask(__name__)
_dev_cache = {}

def load_json(path, default):
    if not os.path.exists(path): return default
    with open(path, "r") as f: return json.load(f)

def save_json(path, data):
    with open(path, "w") as f: json.dump(data, f, indent=2)

if not os.path.exists(BLASTERS_PATH):
    env_ip = os.getenv("RM_IP", "").strip()
    save_json(BLASTERS_PATH, {"default": {"name": "Primary Blaster", "ip": env_ip, "room": "default"}} if env_ip else {})

def get_blaster_dev(blaster_id="default", force=False):
    bl = load_json(BLASTERS_PATH, {})
    entry = bl.get(blaster_id) or bl.get("default") or (next(iter(bl.values())) if bl else None)
    if not entry or not entry.get("ip"): raise RuntimeError("No blaster IP configured")
    ip = entry["ip"].strip()
    key = f"{blaster_id}:{ip}"
    if not force and key in _dev_cache: return _dev_cache[key]
    d = broadlink.hello(ip); d.auth(); _dev_cache[key] = d
    return d

def send_ir_packet(blaster_id, raw, repeat=1):
    for attempt in range(2):
        try:
            d = get_blaster_dev(blaster_id, force=(attempt == 1))
            for _ in range(repeat):
                d.send_data(raw)
                if repeat > 1: time.sleep(0.15)
            return
        except Exception:
            if attempt == 1: raise

DEFAULT_THEME = {
    "shapes": {
        "pill":   {"radius": "999px", "padding": "12px 10px"},
        "rocker": {"radius": "14px",  "padding": "15px 8px"},
        "pad":    {"radius": "12px",  "padding": "13px 6px"},
        "tile":   {"radius": "10px",  "padding": "11px 6px"}
    },
    "palette": {
        "power":   {"bg": "#dc2626", "text": "#ffffff", "label": "Power (Crimson)"},
        "confirm": {"bg": "#2563eb", "text": "#ffffff", "label": "Confirm / OK (Blue)"},
        "rocker":  {"bg": "#0d9488", "text": "#ffffff", "label": "Vol / Temp (Teal)"},
        "media":   {"bg": "#6366f1", "text": "#ffffff", "label": "Channel / Media (Indigo)"},
        "source":  {"bg": "#d97706", "text": "#ffffff", "label": "Input / Mode (Amber)"},
        "eco":     {"bg": "#059669", "text": "#ffffff", "label": "Mute / Eco (Emerald)"},
        "nav":     {"bg": "#3f3f46", "text": "#f4f4f5", "label": "Navigation / Menu (Slate)"}
    },
    "auto_rules": [
        {"match": ["power", "standby", "off"],          "role": "power",   "shape": "pill"},
        {"match": ["enter", "ok", "select"],            "role": "confirm", "shape": "pill"},
        {"match": ["mute", "night", "sleep", "eco"],    "role": "eco",     "shape": "pill"},
        {"match": ["vol", "temp", "speed", "tuning"],   "role": "rocker",  "shape": "rocker"},
        {"match": ["ch", "preset", "play", "pause"],    "role": "media",   "shape": "rocker"},
        {"match": ["tv", "bd", "dvd", "sat", "hdmi", "input", "source", "mode", "sound_field", "tuner", "video", "dmport"], "role": "source", "shape": "tile"},
        {"match": ["up", "down", "left", "right", "menu", "home", "back", "return", "display", "tone"], "role": "nav", "shape": "pad"}
    ]
}

TEMPLATES = {
    "tv": [
        [{"id": "power", "label": "POWER", "role": "power", "shape": "pill"}, {"id": "mute", "label": "MUTE", "role": "eco", "shape": "pill"}],
        [{"id": "hdmi_1", "label": "HDMI 1", "role": "source", "shape": "tile"}, {"id": "hdmi_2", "label": "HDMI 2", "role": "source", "shape": "tile"}, {"id": "input", "label": "INPUT", "role": "source", "shape": "tile"}],
        [{"id": "vol_down", "label": "VOL -", "role": "rocker", "shape": "rocker"}, {"id": "vol_up", "label": "VOL +", "role": "rocker", "shape": "rocker"}],
        [{"id": "ch_down", "label": "CH -", "role": "media", "shape": "rocker"}, {"id": "ch_up", "label": "CH +", "role": "media", "shape": "rocker"}],
        [{"id": "up", "label": "▲ UP", "role": "nav", "shape": "pad"}],
        [{"id": "left", "label": "◀ LEFT", "role": "nav", "shape": "pad"}, {"id": "ok", "label": "OK", "role": "confirm", "shape": "pill"}, {"id": "right", "label": "RIGHT ▶", "role": "nav", "shape": "pad"}],
        [{"id": "down", "label": "▼ DOWN", "role": "nav", "shape": "pad"}],
        [{"id": "home", "label": "HOME", "role": "nav", "shape": "tile"}, {"id": "back", "label": "BACK", "role": "nav", "shape": "tile"}, {"id": "menu", "label": "MENU", "role": "nav", "shape": "tile"}]
    ],
    "ac": [
        [{"id": "power", "label": "POWER ON/OFF", "role": "power", "shape": "pill"}],
        [{"id": "temp_down", "label": "TEMP -", "role": "rocker", "shape": "rocker"}, {"id": "temp_up", "label": "TEMP +", "role": "rocker", "shape": "rocker"}],
        [{"id": "mode", "label": "MODE", "role": "source", "shape": "tile"}, {"id": "fan", "label": "FAN SPEED", "role": "rocker", "shape": "tile"}],
        [{"id": "swing", "label": "SWING", "role": "nav", "shape": "tile"}, {"id": "sleep", "label": "SLEEP / ECO", "role": "eco", "shape": "pill"}]
    ],
    "blank": [
        [{"id": "power", "label": "POWER", "role": "power", "shape": "pill"}]
    ]
}

theme_path = os.path.join(DATA_DIR, "theme.json")
if not os.path.exists(theme_path):
    with open(theme_path, "w") as f:
        json.dump(DEFAULT_THEME, f, indent=2)

def sanitize(text):
    return re.sub(r"[^a-z0-9_-]", "", text.lower().strip().replace(" ", "_")) or "default"

def get_file_path(vendor, product):
    return os.path.join(DATA_DIR, sanitize(vendor), f"{sanitize(product)}.json")


try:
    import blaster_pro
    blaster_pro.init_pro(app, load_json, ROOMS_PATH)
except ImportError:
    if os.getenv("REQUIRE_PRO", "").strip() in ("1", "true", "yes"):
        raise RuntimeError("REQUIRE_PRO is enabled but blaster_pro module is missing!")

@app.route("/")
def index():
    return render_template("index.html", guest_mode=False, room_slug="")

@app.route("/r/<room_slug>")
def room_guest_view(room_slug):
    return render_template("index.html", guest_mode=True, room_slug=sanitize(room_slug))

@app.route("/admin")
def admin_view():
    return render_template("admin.html")

@app.route("/api/blasters", methods=["GET", "POST"])
def api_blasters():
    bl = load_json(BLASTERS_PATH, {})
    if request.method == "POST":
        b = request.json or {}
        ip = b.get("ip", "").strip()
        if not ip: return jsonify({"error": "IP required"}), 400
        name = b.get("name", f"Blaster ({ip})").strip()
        bid = sanitize(b.get("id") or name)
        bl[bid] = {"name": name, "ip": ip, "room": sanitize(b.get("room") or "default")}
        save_json(BLASTERS_PATH, bl); _dev_cache.clear()
        return jsonify({"id": bid, "blasters": bl})
    return jsonify(bl)

@app.route("/api/blasters/<bid>", methods=["DELETE"])
def del_blaster(bid):
    bl = load_json(BLASTERS_PATH, {})
    bl.pop(bid, None); save_json(BLASTERS_PATH, bl); _dev_cache.clear()
    return jsonify({"status": "ok", "blasters": bl})

@app.route("/api/blasters/discover", methods=["POST"])
def disc_blasters():
    found = broadlink.discover(timeout=3)
    bl = load_json(BLASTERS_PATH, {})
    ips = {v.get("ip") for v in bl.values()}
    added = []
    for d in found:
        ip = d.host[0]
        if ip not in ips:
            bid = sanitize(f"rm_{ip.replace('.', '_')}")
            bl[bid] = {"name": f"BroadLink ({ip})", "ip": ip, "room": "unassigned"}
            added.append(bl[bid])
    save_json(BLASTERS_PATH, bl)
    return jsonify({"discovered": len(found), "added": added, "blasters": bl})

@app.route("/api/theme", methods=["GET"])
def get_theme():
    with open(theme_path, "r") as f:
        return jsonify(json.load(f))

@app.route("/api/rooms", methods=["GET", "POST"])
def api_rooms():
    rm = load_json(ROOMS_PATH, {})
    if request.method == "POST":
        b = request.json or {}
        name = b.get("name", "").strip()
        if not name: return jsonify({"error": "Name required"}), 400
        slug = sanitize(b.get("slug") or name)
        rm[slug] = {"name": name, "blaster_id": b.get("blaster_id", "default"), "remotes": b.get("remotes", [])}
        save_json(ROOMS_PATH, rm)
        return jsonify({"slug": slug, "rooms": rm})
    return jsonify(rm)

@app.route("/api/rooms/<slug>", methods=["DELETE"])
def del_room(slug):
    rm = load_json(ROOMS_PATH, {})
    rm.pop(sanitize(slug), None); save_json(ROOMS_PATH, rm)
    return jsonify({"status": "ok", "rooms": rm})

@app.route("/api/room/<slug>/qr.png")
def room_qr_png(slug):
    url = f"{request.host_url.rstrip('/')}/r/{sanitize(slug)}"
    img = qrcode.make(url, box_size=8, border=2)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    return send_file(buf, mimetype="image/png")

@app.route("/api/room/<slug>/all_on", methods=["POST"])
def room_all_on(slug):
    rm = load_json(ROOMS_PATH, {}).get(sanitize(slug))
    if not rm: return jsonify({"error": "Not found"}), 404
    bid = rm.get("blaster_id", "default")
    sent = []
    for rem in rm.get("remotes", []):
        if "/" not in rem: continue
        v, prod = rem.split("/", 1)
        codes = load_json(get_file_path(v, prod), {}).get("codes", {})
        k = "power_on" if codes.get("power_on") else ("power" if codes.get("power") else None)
        if k:
            send_ir_packet(bid, bytes.fromhex(codes[k]), 1)
            sent.append(rem); time.sleep(0.25)
    return jsonify({"room": slug, "powered_on": sent})

@app.route("/api/room/<slug>/all_off", methods=["POST"])
def room_all_off(slug):
    rm = load_json(ROOMS_PATH, {}).get(sanitize(slug))
    if not rm: return jsonify({"error": "Not found"}), 404
    bid = rm.get("blaster_id", "default")
    sent = []
    for rem in rm.get("remotes", []):
        if "/" not in rem: continue
        v, prod = rem.split("/", 1)
        codes = load_json(get_file_path(v, prod), {}).get("codes", {})
        k = "power_off" if codes.get("power_off") else ("power" if codes.get("power") else None)
        if k:
            send_ir_packet(bid, bytes.fromhex(codes[k]), 1)
            sent.append(rem); time.sleep(0.25)
    return jsonify({"room": slug, "powered_off": sent})

def pick_blaster(obj):
    if request.args.get("blaster"): return request.args.get("blaster")
    rslug = request.args.get("room")
    if rslug:
        rm = load_json(ROOMS_PATH, {}).get(sanitize(rslug))
        if rm: return rm.get("blaster_id", "default")
    return obj.get("blaster_id", "default")

@app.route("/api/remotes", methods=["GET"])
def list_remotes():
    remotes = []
    for vendor_dir in sorted(os.listdir(DATA_DIR)):
        v_path = os.path.join(DATA_DIR, vendor_dir)
        if not os.path.isdir(v_path):
            continue
        for fn in sorted(os.listdir(v_path)):
            if fn.endswith(".json"):
                product_slug = fn[:-5]
                with open(os.path.join(v_path, fn), "r") as f:
                    obj = json.load(f)
                remotes.append({
                    "vendor": vendor_dir,
                    "vendor_label": obj.get("vendor", vendor_dir.upper()),
                    "product": product_slug,
                    "name": obj.get("name", product_slug)
                })
    return jsonify(remotes)

@app.route("/api/remotes", methods=["POST"])
def create_remote():
    body = request.json
    vendor_raw = body.get("vendor", "Generic").strip()
    name_raw = body.get("name", "Device").strip()
    tpl = body.get("template", "tv")

    v_slug = sanitize(vendor_raw)
    p_slug = sanitize(name_raw)
    path = get_file_path(v_slug, p_slug)

    if os.path.exists(path):
        p_slug = f"{p_slug}_{int(time.time())}"
        path = get_file_path(v_slug, p_slug)

    os.makedirs(os.path.dirname(path), exist_ok=True)
    obj = {
        "vendor": vendor_raw,
        "name": name_raw,
        "type": tpl,
        "state": {},
        "rows": TEMPLATES.get(tpl, TEMPLATES["blank"]),
        "codes": {}
    }
    with open(path, "w") as f:
        json.dump(obj, f, indent=2)

    return jsonify({"vendor": v_slug, "product": p_slug, "name": name_raw})

@app.route("/api/remotes/import", methods=["POST"])
def import_remote():
    obj = request.json or {}
    vendor_raw = (obj.get("vendor") or "").strip()
    name_raw = (obj.get("name") or "").strip()
    if not vendor_raw or not name_raw or "rows" not in obj or "codes" not in obj:
        return jsonify({"error": "Invalid remote JSON (requires vendor, name, rows, codes)"}), 400
    v_slug = sanitize(vendor_raw)
    p_slug = sanitize(name_raw)
    path = get_file_path(v_slug, p_slug)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    obj["state"] = {}
    save_json(path, obj)
    return jsonify({"vendor": v_slug, "product": p_slug, "name": name_raw})

@app.route("/api/remote/<vendor>/<product>", methods=["GET"])
def get_remote(vendor, product):
    path = get_file_path(vendor, product)
    if not os.path.exists(path):
        return jsonify({"error": "Not found"}), 404
    with open(path, "r") as f:
        return jsonify(json.load(f))

@app.route("/api/remote/<vendor>/<product>/clean_export", methods=["GET"])
def clean_export_remote(vendor, product):
    path = get_file_path(vendor, product)
    if not os.path.exists(path):
        return jsonify({"error": "Remote not found"}), 404
    obj = load_json(path, {})
    obj["state"] = {}
    obj.pop("blaster_id", None)
    v_slug = sanitize(vendor)
    p_slug = sanitize(product)
    return jsonify({
        "filename": f"data/{v_slug}/{p_slug}.json",
        "content": json.dumps(obj, indent=2) + "\n"
    })

@app.route("/api/remote/<vendor>/<product>/state", methods=["POST"])
def update_state(vendor, product):
    path = get_file_path(vendor, product)
    if not os.path.exists(path):
        return jsonify({"error": "Not found"}), 404
    with open(path, "r") as f:
        obj = json.load(f)
    obj.setdefault("state", {}).update(request.json or {})
    with open(path, "w") as f:
        json.dump(obj, f, indent=2)
    return jsonify(obj["state"])

@app.route("/api/remote/<vendor>/<product>/add_button", methods=["POST"])
def add_button(vendor, product):
    path = get_file_path(vendor, product)
    if not os.path.exists(path):
        return jsonify({"error": "Not found"}), 404
    body = request.json or {}
    label = body.get("label", "").strip()
    if not label:
        return jsonify({"error": "Label required"}), 400
    btn_id = sanitize(label)
    btn_obj = {"id": btn_id, "label": label.upper()}
    if body.get("role"):
        btn_obj["role"] = body["role"]
    if body.get("shape"):
        btn_obj["shape"] = body["shape"]

    with open(path, "r") as f:
        obj = json.load(f)
    if not obj["rows"] or len(obj["rows"][-1]) >= 3:
        obj["rows"].append([])
    obj["rows"][-1].append(btn_obj)
    with open(path, "w") as f:
        json.dump(obj, f, indent=2)
    return jsonify(obj)

@app.route("/api/remote/<vendor>/<product>/send/<btn>")
def send_cmd(vendor, product, btn):
    path = get_file_path(vendor, product)
    if not os.path.exists(path):
        return jsonify(status="missing"), 404
    with open(path, "r") as f:
        obj = json.load(f)
    macros = obj.get("macros", {})
    if btn in macros:
        bid = pick_blaster(obj)
        steps = macros[btn]
        for step in steps:
            if step in obj.get("codes", {}) and obj["codes"][step]:
                send_ir_packet(bid, bytes.fromhex(obj["codes"][step]), 1)
                time.sleep(0.28)
        return jsonify(status="ok", button=btn, steps=steps)

    if btn in obj.get("codes", {}):
        send_ir_packet(pick_blaster(obj), bytes.fromhex(obj["codes"][btn]), 1)
        return jsonify(status="ok", button=btn)
    return jsonify(status="missing", button=btn), 404

@app.route("/api/remote/<vendor>/<product>/send_hold/<btn>")
def send_hold_cmd(vendor, product, btn):
    path = get_file_path(vendor, product)
    if not os.path.exists(path):
        return jsonify(status="missing"), 404
    with open(path, "r") as f:
        obj = json.load(f)
    if btn in obj.get("codes", {}):
        send_ir_packet(pick_blaster(obj), bytes.fromhex(obj["codes"][btn]), 6)
        return jsonify(status="ok", button=btn)
    return jsonify(status="missing", button=btn), 404

@app.route("/api/remote/<vendor>/<product>/learn/<btn>")
def learn_cmd(vendor, product, btn):
    path = get_file_path(vendor, product)
    if not os.path.exists(path):
        return jsonify(status="missing"), 404
    dev = get_blaster_dev(pick_blaster(obj)); dev.enter_learning()
    for _ in range(16):
        time.sleep(0.5)
        try:
            packet = dev.check_data()
            if packet:
                with open(path, "r") as f:
                    obj = json.load(f)
                obj.setdefault("codes", {})[btn] = packet.hex()
                with open(path, "w") as f:
                    json.dump(obj, f, indent=2)
                return jsonify(status="ok", button=btn)
        except Exception:
            pass
    return jsonify(status="timeout", button=btn), 408

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
