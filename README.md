# BlasterBox

**BlasterBox** is a local-first, open-source universal IR remote web application and multi-room controller built with Python, Flask, and `python-broadlink`.

Control TVs, AV receivers, soundbars, projectors, fans, and air conditioners from any phone, tablet, or desktop browser—with zero cloud dependencies, built-in multi-room routing, offline QR code generation, and dedicated room views.

---

## Screenshots

| Multi-Room Remote Control | Single Room & Tablet View (`/r/<room>`) |
| :---: | :---: |
| ![Multiroom View](docs/screenshots/Multiroom.png) | ![Single Room View](docs/screenshots/SingleRoom.png) |

| Multi-Blaster & Room Admin (`/admin`) | 1-Click Community Remote Sharing |
| :---: | :---: |
| ![Admin Page](docs/screenshots/AdminPage.png) | ![Share Remote Config](docs/screenshots/ShareRemoteConfig.png) |

---

## Key Features

* **Multi-Room & Multi-Blaster Admin (`/admin`):** Register one or more BroadLink IR blasters (via automatic subnet discovery or manual IP entry across VLANs), organize devices into rooms, and link each room to its dedicated blaster.
* **Dedicated Room & Tablet Views (`/r/<room_slug>`):** Every room automatically gets a dedicated URL and printable offline QR code. Opening `/r/<room_slug>` on a phone or bedside smart tablet locks the interface strictly to that room's assigned remotes—hiding admin settings, other rooms, and IR learning controls.
* **Room Master Power (`All On` / `All Off`):** Power on or shut down every device in a room with a single tap from either `/admin` or inside the room view.
* **Open-Source Core + Pro Plugin Hook:** Runs completely open out of the box for self-hosted home labs, with an optional `blaster_pro` module hook for deployments requiring admin authentication and strict room isolation.
* **Ergonomic Standardized UI:** Automatically renders an integrated control deck with a circular D-Pad wheel flanked by vertical `CH`/`PRESET` and `VOL` capsule rockers + `MUTE`, plus consistent color-coded functional button groups (`data/theme.json`).
* **Pure-JSON Community Remote Library (`data/<vendor>/<product>.json`):** Add new devices or learn IR codes directly from the web UI without writing Python or JavaScript.

---

## Quick Start (Docker)

### 1. Clone the Repository
```bash
git clone https://github.com/sivom/blasterbox
cd blasterbox
```

### 2. Create Your Local Configuration Files
Copy the example templates (these local files are ignored by `.gitignore` so your private IPs and rooms stay off Git):
```bash
cp data/blasters.example.json data/blasters.json
cp data/rooms.example.json data/rooms.json
```

Create a `.env` file in the project root to set your admin login credentials (leave `ADMIN_PASS` blank if you do not want password protection on your home LAN):
```bash
cat << 'ENVEOF' > .env
ADMIN_USER=admin
ADMIN_PASS=changeme123
ENVEOF
```

### 3. Build & Start the Container
```bash
docker compose up -d --build
```

### 4. Configure Blasters & Rooms
1. Open **`http://<your-docker-host-ip>:5000/admin`** and log in with your `ADMIN_USER` and `ADMIN_PASS`.
2. **Add an IR Blaster:**
   * Click **🔍 Auto-Discover** if your BroadLink blaster (`RM Mini 3`, `RM4 Mini`, `RM4 Pro`, etc.) is on the same subnet as the Docker host.
   * If your blaster is on a separate VLAN/subnet, enter its **Blaster Name** and **IP Address** manually (must be reachable from the Docker host).
3. **Create a Room:**
   * Enter a **Room Name** (e.g., `Living Room` or `Bedroom`), select its assigned IR blaster, search and check the remotes in that room, and click **`+ Create Room`**.
4. **Share or Print the Room View:**
   * Scan the room's QR code or open **`http://<your-docker-host-ip>:5000/r/<room_slug>`** on a phone or wall/bedside tablet.

---

## Learning New Remotes & Contributing to the Library

Want to add a remote for a TV, projector, AVR, soundbar, fan, or AC?

1. Open **`http://<your-docker-host-ip>:5000/`**, open the top-right **`☰`** menu, and create a new remote (or pick an existing one).
2. Switch **Mode** from `SEND` to **`LEARN`**, tap any button in the web UI, and press the corresponding button on your physical remote pointed at your BroadLink blaster.
3. BlasterBox saves the captured BroadLink hex code directly into `data/<vendor>/<product>.json`.
4. **Contribute back:** Submit a Pull Request with your new `data/<vendor>/<product>.json` file so anyone in the world with that device can use it immediately!

---

## Project Structure

```text
blasterbox/
├── blasterapp.py              # Flask backend, BroadLink controller, auth & API routes
├── compose.yaml               # Docker Compose configuration
├── Dockerfile                 # Container build definition
├── requirements.txt           # Python dependencies (Flask, broadlink, qrcode[pil])
├── data/
│   ├── theme.json             # Global color palette, button shapes & auto-grouping rules
│   ├── blasters.example.json  # Template for IR blaster IP registry
│   ├── rooms.example.json     # Template for room-to-blaster & remote assignments
│   └── <vendor>/<model>.json  # Community remote layouts and IR hex codes
├── static/
│   ├── remote.js              # Dynamic remote renderer, D-Pad & rocker deck builder
│   └── style.css              # Responsive dark UI styles
└── templates/
    ├── index.html             # Remote control & locked guest room (/r/<room>) view
    └── admin.html             # IR blaster discovery, room builder & QR code manager
```
