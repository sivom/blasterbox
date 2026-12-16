let activeVendor = localStorage.getItem("bb_vendor") || "sony";
let activeProduct = localStorage.getItem("bb_product") || "ht_is100";
let learnMode = false;
let syncMode = false;
let currentSfIdx = 1;
let themeConfig = null;

const soundFields = [
  "A.F.D. STD", "A.F.D. MULTI", "PLII MOVIE", "PLII MUSIC",
  "SPORTS", "NEWS", "P. AUDIO", "OMNI-DIR"
];

const SVG_ICONS = {
  "power": '<path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.77.04"/>',
  "volume-x": '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><line x1="22" x2="16" y1="9" y2="15"/><line x1="16" x2="22" y1="9" y2="15"/>',
  "volume-1": '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path d="M16 9a5 5 0 0 1 0 6"/>',
  "volume-2": '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.364 18.364a9 9 0 0 0 0-12.728"/>',
  "skip-back": '<polygon points="19 20 9 12 19 4 19 20"/><line x1="5" x2="5" y1="19" y2="5"/>',
  "skip-forward": '<polygon points="5 4 15 12 5 20 5 4"/><line x1="19" x2="19" y1="5" y2="19"/>',
  "rewind": '<polygon points="11 19 2 12 11 5 11 19"/><polygon points="22 19 13 12 22 5 22 19"/>',
  "fast-forward": '<polygon points="13 19 22 12 13 5 13 19"/><polygon points="2 19 11 12 2 5 2 19"/>',
  "moon": '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  "moon-star": '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9"/><path d="M20 3v4"/><path d="M22 5h-4"/>',
  "sliders-horizontal": '<line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/>',
  "menu": '<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>',
  "info": '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  "audio-waveform": '<path d="M2 13a2 2 0 0 0 2-2V7a2 2 0 0 1 4 0v13a2 2 0 0 0 4 0V4a2 2 0 0 1 4 0v13a2 2 0 0 0 4 0v-4a2 2 0 0 1 2-2"/>',
  "undo-2": '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/>',
  "home": '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  "snowflake": '<line x1="2" x2="22" y1="12" y2="12"/><line x1="12" x2="12" y1="2" y2="22"/><path d="m20 16-4-4 4-4"/><path d="m4 8 4 4-4 4"/><path d="m16 4-4 4-4-4"/><path d="m8 20 4-4 4 4"/>',
  "flame": '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  "chevron-up": '<path d="m18 15-6-6-6 6"/>',
  "chevron-down": '<path d="m6 9 6 6 6-6"/>',
  "chevrons-left": '<path d="m11 17-5-5 5-5"/><path d="m18 17-5-5 5-5"/>',
  "chevrons-right": '<path d="m6 17 5-5-5-5"/><path d="m13 17 5-5-5-5"/>'

};

function renderSvg(name) {
  const paths = SVG_ICONS[name];
  if (!paths) return "";
  return `<svg xmlns="http://w3.org" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
}

function resolveStyle(btn) {
  let role = btn.role;
  let shape = btn.shape;
  const idLower = (btn.id || "").toLowerCase();

  if ((!role || !shape) && themeConfig && themeConfig.auto_rules) {
    for (const rule of themeConfig.auto_rules) {
      if (rule.match.some(kw => idLower.includes(kw))) {
        if (!role) role = rule.role;
        if (!shape) shape = rule.shape;
        break;
      }
    }
  }
  role = role || "nav";
  shape = shape || "tile";

  const pal = (themeConfig && themeConfig.palette && themeConfig.palette[role]) || { bg: "#383a42", text: "#f4f4f5" };
  const shp = (themeConfig && themeConfig.shapes && themeConfig.shapes[shape]) || { radius: "10px", padding: "10px 6px" };
  const iconDef = (themeConfig && themeConfig.icons && themeConfig.icons[idLower]) || null;
  return { bg: pal.bg, text: pal.text, radius: shp.radius, padding: shp.padding, iconDef: iconDef, shape: shape };
}


function applyButtonContent(el, btn, st) {
  el.title = btn.label;
  el.style.display = "inline-flex";
  el.style.alignItems = "center";
  el.style.justifyContent = "center";
  el.style.gap = "5px";

  if (st.iconDef) {
    const iconHtml = st.iconDef.icon ? renderSvg(st.iconDef.icon) : "";
    const textHtml = st.iconDef.text ? `<span>${st.iconDef.text}</span>` : "";
    el.innerHTML = iconHtml + textHtml;
  } else {
    el.innerText = btn.label;
  }
}

let allRooms = {}, allRemotesCache = [];
let activeRoomSlug = window.BB_ROOM_SLUG || localStorage.getItem("bb_room") || "";

function populateRemoteDropdown(list) {
  const sel = document.getElementById("remoteSelect");
  sel.innerHTML = "";
  const groups = {};
  list.forEach(r => {
    if (!groups[r.vendor_label]) {
      const og = document.createElement("optgroup");
      og.label = r.vendor_label;
      groups[r.vendor_label] = og;
      sel.appendChild(og);
    }
    const opt = document.createElement("option");
    opt.value = `${r.vendor}/${r.product}`;
    opt.innerText = `${r.vendor_label} — ${r.name}`;
    groups[r.vendor_label].appendChild(opt);
  });
  if (!list.some(r => `${r.vendor}/${r.product}` === `${activeVendor}/${activeProduct}`) && list.length) {
    activeVendor = list[0].vendor; activeProduct = list[0].product;
  }
  sel.value = `${activeVendor}/${activeProduct}`;
}

function updateRoomPowerBar() {
  const bar = document.getElementById("roomPowerBar");
  if (bar) bar.style.display = activeRoomSlug ? "flex" : "none";
}

async function triggerRoomPower(action) {
  if (!activeRoomSlug) return;
  const st = document.getElementById("status");
  if (st) st.innerText = action === "all_on" ? "Powering ON all room devices..." : "Powering OFF all room devices...";
  const res = await fetch(`/api/room/${encodeURIComponent(activeRoomSlug)}/${action}`, { method: "POST" });
  const data = await res.json();
  const count = (data.powered_on || data.powered_off || []).length;
  if (st) st.innerText = `Room ${action === "all_on" ? "All On" : "All Off"}: sent to ${count} device(s).`;
}

async function onRoomChange(slug) {
  activeRoomSlug = slug;
  localStorage.setItem("bb_room", slug); updateRoomPowerBar();
  const rm = allRooms[slug];
  const filtered = (rm && rm.remotes && rm.remotes.length)
    ? allRemotesCache.filter(r => rm.remotes.includes(`${r.vendor}/${r.product}`)) : allRemotesCache;
  populateRemoteDropdown(filtered);
  if (filtered.length) await loadRemote(activeVendor, activeProduct);
}

async function init() {
  const [tR, rR, rmR] = await Promise.all([fetch("/api/theme"), fetch("/api/remotes"), fetch("/api/rooms")]);
  themeConfig = await tR.json(); allRemotesCache = await rR.json(); allRooms = await rmR.json();
  if (window.BB_GUEST_MODE && window.BB_ROOM_SLUG) {
    activeRoomSlug = window.BB_ROOM_SLUG;
    const rm = allRooms[activeRoomSlug];
    const badge = document.getElementById("roomBadge");
    if (badge) { badge.innerText = rm ? rm.name : activeRoomSlug; badge.style.display = "inline-block"; }
    const filtered = (rm && rm.remotes && rm.remotes.length)
      ? allRemotesCache.filter(r => rm.remotes.includes(`${r.vendor}/${r.product}`)) : allRemotesCache;
    populateRemoteDropdown(filtered);
  } else {
    const keys = Object.keys(allRooms), rSel = document.getElementById("roomSelect");
    if (rSel && keys.length) {
      rSel.style.display = "inline-block";
      rSel.innerHTML = '<option value="">All Remotes</option>' + keys.map(k => `<option value="${k}">${allRooms[k].name}</option>`).join("");
      if (activeRoomSlug && allRooms[activeRoomSlug]) { rSel.value = activeRoomSlug; return onRoomChange(activeRoomSlug); }
    }
    populateRemoteDropdown(allRemotesCache);
  }
  updateRoomPowerBar();
  if (allRemotesCache.length) await loadRemote(activeVendor, activeProduct);
}

function onSelectChange(val) {
  const [v, p] = val.split("/");
  loadRemote(v, p);
}

async function loadRemote(vendor, product) {
  activeVendor = vendor;
  activeProduct = product;
  localStorage.setItem("bb_vendor", vendor);
  localStorage.setItem("bb_product", product);

  const res = await fetch(`/api/remote/${vendor}/${product}`);
  const data = await res.json();
  renderRemote(data);
}

function renderRemote(data) {
  document.getElementById("vendorBadge").innerText = data.vendor || activeVendor.toUpperCase();
  document.getElementById("remoteTitle").innerText = data.name;
  document.getElementById("sonyGuide").style.display = data.type === "sony_avr" ? "block" : "none";

  if (data.type === "sony_avr") {
    const serverIdx = data.state && typeof data.state.sound_field_idx === "number" ? data.state.sound_field_idx : 1;
    currentSfIdx = serverIdx;
    renderSoundFields();
  }

  const container = document.getElementById("buttonRows");
  container.innerHTML = "";
  const savedCodes = Object.assign({}, data.codes || {}, data.macros || {});

  const allBtns = {};
  (data.rows || []).forEach(r => r.forEach(b => { allBtns[b.id] = b; }));
  const centerKey = allBtns["enter"] ? "enter" : (allBtns["ok"] ? "ok" : null);
  const hasDpad = allBtns["up"] && allBtns["down"] && allBtns["left"] && allBtns["right"] && centerKey;
  const dpadIds = new Set(hasDpad ? ["up", "down", "left", "right", centerKey] : []);

  const hasVol = allBtns["vol_up"] && allBtns["vol_down"];
  const chUpKey = allBtns["ch_up"] ? "ch_up" : (allBtns["preset_up"] ? "preset_up" : null);
  const chDnKey = allBtns["ch_down"] ? "ch_down" : (allBtns["preset_down"] ? "preset_down" : null);
  const hasCh = chUpKey && chDnKey;
  const chLabel = allBtns["ch_up"] ? "CH" : "PRESET";

  const rockerIds = new Set();
  if (hasVol) {
    rockerIds.add("vol_up");
    rockerIds.add("vol_down");
    if (allBtns["mute"]) rockerIds.add("mute");
  }
  if (hasCh) {
    rockerIds.add(chUpKey);
    rockerIds.add(chDnKey);
  }

  const makePill = (topBtn, bottomBtn, labelText) => {
    const pill = document.createElement("div");
    pill.className = "rocker-pill";
    const stTop = resolveStyle(topBtn);
    pill.style.backgroundColor = stTop.bg;

    const bTop = document.createElement("button");
    bTop.id = "btn-" + topBtn.id;
    bTop.className = "ir-btn";
    bTop.style.backgroundColor = stTop.bg;
    bTop.style.color = stTop.text;
    bTop.innerText = labelText === "VOL" ? "+" : "▲";
    bTop.title = topBtn.label;
    if (savedCodes[topBtn.id]) bTop.classList.add("saved");
    bTop.onclick = () => handleBtn(topBtn.id, topBtn.label);

    const lbl = document.createElement("div");
    lbl.className = "rocker-label";
    lbl.innerText = labelText;

    const bBot = document.createElement("button");
    bBot.id = "btn-" + bottomBtn.id;
    bBot.className = "ir-btn";
    bBot.style.backgroundColor = stTop.bg;
    bBot.style.color = stTop.text;
    bBot.innerText = labelText === "VOL" ? "−" : "▼";
    bBot.title = bottomBtn.label;
    if (savedCodes[bottomBtn.id]) bBot.classList.add("saved");
    bBot.onclick = () => handleBtn(bottomBtn.id, bottomBtn.label);

    pill.appendChild(bTop);
    pill.appendChild(lbl);
    pill.appendChild(bBot);
    return pill;
  };

  const makeCircleBtn = (cBtn) => {
    const cb = document.createElement("button");
    cb.id = "btn-" + cBtn.id;
    cb.className = "ir-btn shape-circle rocker-sub-circle";
    const stC = resolveStyle(cBtn);
    cb.style.backgroundColor = stC.bg;
    cb.style.color = stC.text;
    applyButtonContent(cb, cBtn, stC);
    if (savedCodes[cBtn.id]) cb.classList.add("saved");
    cb.onclick = () => handleBtn(cBtn.id, cBtn.label);
    return cb;
  };

  let dpadInserted = false;
  let rockerInserted = false;

  (data.rows || []).forEach(row => {
    if (row.length > 0 && row.every(b => b.shape === "capsule")) {
      const grid = document.createElement("div");
      grid.className = "capsule-grid";
      row.forEach(b => {
        const upObj = { id: b.up_id, label: b.up_label || (b.label + " +"), role: b.role };
        const dnObj = { id: b.down_id, label: b.down_label || (b.label + " -"), role: b.role };
        const pill = makeRockerPill(upObj, dnObj, b.label);
        if (b.up_label) pill.children[0].innerText = b.up_label;
        if (b.down_label) pill.children[2].innerText = b.down_label;
        grid.appendChild(pill);
      });
      container.appendChild(grid);
      return;
    }
    const regularBtns = row.filter(b => !dpadIds.has(b.id) && !rockerIds.has(b.id) && !(b.id || "").startsWith("_sp"));
    const hasDpadInRow = row.some(b => dpadIds.has(b.id));
    const hasRockerInRow = row.some(b => rockerIds.has(b.id));

    if (hasDpad && hasDpadInRow && !dpadInserted) {
      dpadInserted = true;
      rockerInserted = true;

      const deck = document.createElement("div");
      deck.className = "nav-rocker-deck";

      // Left of circle: CH / PRESET pill
      if (hasCh) {
        const leftSide = document.createElement("div");
        leftSide.className = "rocker-side";
        leftSide.appendChild(makePill(allBtns[chUpKey], allBtns[chDnKey], chLabel));
        deck.appendChild(leftSide);
      }

      // Center: D-Pad Wheel
      const wheel = document.createElement("div");
      wheel.className = "dpad-wheel";

      const wheelMap = [
        { btn: allBtns["up"],      cls: "dpad-up",    text: "▲" },
        { btn: allBtns["down"],    cls: "dpad-down",  text: "▼" },
        { btn: allBtns["left"],    cls: "dpad-left",  text: "◀" },
        { btn: allBtns["right"],   cls: "dpad-right", text: "▶" },
        { btn: allBtns[centerKey], cls: "dpad-ok",    isCenter: true }
      ];

      wheelMap.forEach(item => {
        const b = document.createElement("button");
        b.id = "btn-" + item.btn.id;
        b.className = `ir-btn ${item.cls}`;
        const st = resolveStyle(item.btn);
        b.style.backgroundColor = st.bg;
        b.style.color = st.text;
        if (item.isCenter) {
          applyButtonContent(b, item.btn, st);
        } else {
          b.innerText = item.text;
          b.title = item.btn.label;
        }
        if (savedCodes[item.btn.id]) b.classList.add("saved");
        b.onclick = () => handleBtn(item.btn.id, item.btn.label);
        wheel.appendChild(b);
      });
      deck.appendChild(wheel);

      // Right of circle: VOL pill + MUTE underneath
      if (hasVol) {
        const rightSide = document.createElement("div");
        rightSide.className = "rocker-side";
        rightSide.appendChild(makePill(allBtns["vol_up"], allBtns["vol_down"], "VOL"));
        if (allBtns["mute"]) {
          rightSide.appendChild(makeCircleBtn(allBtns["mute"]));
        }
        deck.appendChild(rightSide);
      }

      container.appendChild(deck);
    } else if (!hasDpad && (hasVol || hasCh) && hasRockerInRow && !rockerInserted) {
      rockerInserted = true;
      const standalone = document.createElement("div");
      standalone.className = "rocker-standalone";
      if (hasCh) standalone.appendChild(makePill(allBtns[chUpKey], allBtns[chDnKey], chLabel));
      if (allBtns["mute"]) standalone.appendChild(makeCircleBtn(allBtns["mute"]));
      if (hasVol) standalone.appendChild(makePill(allBtns["vol_up"], allBtns["vol_down"], "VOL"));
      container.appendChild(standalone);
    }

    if (regularBtns.length > 0) {
      const rowDiv = document.createElement("div");
      rowDiv.className = "row";
      regularBtns.forEach(btn => {
        const b = document.createElement("button");
        b.id = "btn-" + btn.id;
        b.className = "ir-btn";

        const st = resolveStyle(btn);
        b.classList.add("shape-" + st.shape);
        b.style.backgroundColor = st.bg;
        b.style.color = st.text;
        b.style.borderRadius = st.radius;
        b.style.padding = st.padding;
        applyButtonContent(b, btn, st);

      const isLearned = savedCodes[btn.id]
        || (btn.id === "auto_tune_down" && savedCodes["tuning_down"])
        || (btn.id === "auto_tune_up" && savedCodes["tuning_up"]);
      if (isLearned) b.classList.add("saved");
        b.onclick = () => handleBtn(btn.id, btn.label);
        rowDiv.appendChild(b);
      });
      container.appendChild(rowDiv);
    }
  });

  document.getElementById("status").innerText = "Ready (Bright buttons = learned)";
}

async function saveServerState(patch) {
  await fetch(`/api/remote/${activeVendor}/${activeProduct}/state`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch)
  });
}

function toggleDrawer() {
  const d = document.getElementById("menuDrawer");
  d.style.display = d.style.display === "block" ? "none" : "block";
}

async function createRemote() {
  const vendor = document.getElementById("newVendor").value.trim();
  const name = document.getElementById("newName").value.trim();
  const template = document.getElementById("newTemplate").value;
  if (!vendor || !name) return;

  const res = await fetch("/api/remotes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ vendor, name, template })
  });
  const created = await res.json();
  document.getElementById("newVendor").value = "";
  document.getElementById("newName").value = "";
  document.getElementById("menuDrawer").style.display = "none";
  activeVendor = created.vendor;
  activeProduct = created.product;
  await init();
}

async function addCustomButton() {
  const input = document.getElementById("customBtnLabel");
  const role = document.getElementById("customBtnRole").value;
  const shape = document.getElementById("customBtnShape").value;
  const label = input.value.trim();
  if (!label) return;

  const res = await fetch(`/api/remote/${activeVendor}/${activeProduct}/add_button`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ label, role, shape })
  });
  const updated = await res.json();
  input.value = "";
  document.getElementById("customBtnRole").value = "";
  document.getElementById("customBtnShape").value = "";
  renderRemote(updated);
}

function toggleMode() {
  learnMode = !learnMode;
  document.getElementById("modeLabel").innerText = learnMode ? "LEARN (Click button -> press physical remote)" : "SEND";
  document.getElementById("learnBtn").innerText = learnMode ? "Switch to SEND" : "Switch to LEARN";
  document.getElementById("remoteBox").classList.toggle("learn-active", learnMode);
}

function handleBtn(btnId, label) {
  const status = document.getElementById("status");
  if (learnMode) {
    status.style.color = "#fbbf24";
    status.innerText = `Point physical remote at RM Mini 3 and press ${label} now...`;
    fetch(`/api/remote/${activeVendor}/${activeProduct}/learn/${btnId}`)
      .then(r => r.json())
      .then(d => {
        if (d.status === "ok") {
          status.style.color = "#4ade80";
          status.innerText = `Learned & saved to ${activeVendor}/${activeProduct}.json: ${label}!`;
          document.getElementById("btn-" + btnId).classList.add("saved");
        } else {
          status.style.color = "#f87171";
          status.innerText = `Timeout: No IR signal detected for ${label}.`;
        }
      });
  } else {
    let endpoint = `/api/remote/${activeVendor}/${activeProduct}/send/${btnId}`;
    if (btnId === "auto_tune_down") endpoint = `/api/remote/${activeVendor}/${activeProduct}/send_hold/tuning_down`;
    if (btnId === "auto_tune_up") endpoint = `/api/remote/${activeVendor}/${activeProduct}/send_hold/tuning_up`;
    if (endpoint.includes("/send_hold/")) {
      status.style.color = "#fbbf24";
      status.innerText = `Scanning FM (${label})...`;
    }
    fetch(endpoint)
      .then(r => r.json())
      .then(async d => {
        status.style.color = d.status === "ok" ? "#38bdf8" : "#f87171";
        if (d.status === "ok" && activeVendor === "sony" && activeProduct === "ht_is100" && btnId === "sound_field") {
          currentSfIdx = (currentSfIdx + 1) % soundFields.length;
          renderSoundFields();
          await saveServerState({ sound_field_idx: currentSfIdx });
          status.innerText = `Sound Field -> ${soundFields[currentSfIdx]}`;
        } else {
          status.innerText = d.status === "ok" ? `Sent: ${label}` : `Not learned yet: switch to LEARN mode first!`;
        }
      });
  }
}


function renderSoundFields() {
  const grid = document.getElementById("sfGrid");
  if (!grid) return;
  grid.innerHTML = "";
  soundFields.forEach((name, idx) => {
    const div = document.createElement("div");
    div.className = "sf-chip" + (idx === currentSfIdx ? " active" : "");
    div.innerText = name;
    div.onclick = () => selectSoundField(idx);
    grid.appendChild(div);
  });
}

function toggleSync() {
  syncMode = !syncMode;
  document.getElementById("syncHint").style.display = syncMode ? "block" : "none";
}

async function selectSoundField(targetIdx) {
  if (syncMode) {
    currentSfIdx = targetIdx;
    syncMode = false;
    document.getElementById("syncHint").style.display = "none";
    renderSoundFields();
    await saveServerState({ sound_field_idx: currentSfIdx });
    document.getElementById("status").innerText = `Synced display across all devices: ${soundFields[currentSfIdx]}`;
    return;
  }
  const steps = (targetIdx - currentSfIdx + soundFields.length) % soundFields.length;
  if (steps === 0) return;
  document.getElementById("status").innerText = `Switching to ${soundFields[targetIdx]}...`;
  await fetch(`/api/remote/${activeVendor}/${activeProduct}/send/sound_field`);
  for (let i = 0; i < steps; i++) {
    await new Promise(r => setTimeout(r, 350));
    await fetch(`/api/remote/${activeVendor}/${activeProduct}/send/sound_field`);
  }
  currentSfIdx = targetIdx;
  renderSoundFields();
  await saveServerState({ sound_field_idx: currentSfIdx });
  document.getElementById("status").innerText = `Active Sound Field: ${soundFields[currentSfIdx]}`;
}

setInterval(async () => {
  if (learnMode || syncMode) return;
  try {
    const res = await fetch(`/api/remote/${activeVendor}/${activeProduct}`);
    const data = await res.json();
    if (data.type === "sony_avr" && data.state && typeof data.state.sound_field_idx === "number") {
      if (data.state.sound_field_idx !== currentSfIdx) {
        currentSfIdx = data.state.sound_field_idx;
        renderSoundFields();
      }
    }
  } catch (e) {}
}, 3000);

init();


async function exportRemoteJson() {
  const res = await fetch(`/api/remote/${activeVendor}/${activeProduct}`);
  const data = await res.json();
  data.state = {};
  delete data.blaster_id;
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${activeVendor}_${activeProduct}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  const st = document.getElementById("status");
  if (st) st.innerText = `Exported ${activeVendor}_${activeProduct}.json — ready for GitHub PR!`;
}

async function importRemoteJson(ev) {
  const file = ev.target.files[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const res = await fetch("/api/remotes/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed)
    });
    const out = await res.json();
    if (!res.ok) throw new Error(out.error || "Import failed");
    activeVendor = out.vendor;
    activeProduct = out.product;
    await init();
    const st = document.getElementById("status");
    if (st) st.innerText = `Imported ${out.name}!`;
  } catch (err) {
    alert("Import error: " + err.message);
  }
  ev.target.value = "";
}


async function shareToCommunity() {
  const st = document.getElementById("status");
  if (st) st.innerText = "Preparing clean JSON & opening GitHub...";
  const res = await fetch(`/api/remote/${activeVendor}/${activeProduct}/clean_export`);
  const data = await res.json();
  if (!res.ok) {
    if (st) st.innerText = data.error || "Export failed.";
    return;
  }
  try {
    await navigator.clipboard.writeText(data.content);
  } catch (e) {
    const ta = document.createElement("textarea");
    ta.value = data.content;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
  }
  const ghUrl = `https://github.com{encodeURIComponent(data.filename)}`;
  if (st) st.innerText = `Copied ${data.filename} to clipboard! Paste on GitHub & submit PR.`;
  window.location.href = ghUrl;
}
