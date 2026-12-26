(() => {
  "use strict";

  const STORAGE_KEY = "econMastersMap.v1";
  const LANG_KEY = "econMastersMap.lang";
  const STATUSES = ["Considering", "Preparing", "Applied", "Admitted", "Rejected", "Not applying"];
  const CHANCES = ["Reach", "Target", "Safer"];
  const FLAGS = {
    France: "🇫🇷", Germany: "🇩🇪", Netherlands: "🇳🇱", Belgium: "🇧🇪", Italy: "🇮🇹", Spain: "🇪🇸",
    Switzerland: "🇨🇭", Austria: "🇦🇹", Sweden: "🇸🇪", Denmark: "🇩🇰", Portugal: "🇵🇹",
    "United Kingdom": "🇬🇧", Ireland: "🇮🇪", Poland: "🇵🇱", Finland: "🇫🇮", Norway: "🇳🇴",
  };
  const SEOUL = [126.978, 37.5665];
  const EUROPE_VIEW = { center: [6.5, 48.6], zoom: 4.3 };
  const SEED = Object.fromEntries(DEFAULT_UNIVERSITIES.map((u) => [u.id, u]));

  const $ = (sel) => document.querySelector(sel);
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const slug = (s) => String(s).toLowerCase().replace(/[^a-z]+/g, "-");
  const flag = (country) => FLAGS[country] || "🎓";
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `u-${Date.now()}-${Math.random().toString(16).slice(2)}`);

  // ───────────────────────── Language ─────────────────────────

  let lang = localStorage.getItem(LANG_KEY) || ((navigator.language || "").toLowerCase().startsWith("ko") ? "ko" : "en");
  if (!UI_STRINGS[lang]) lang = "en";

  function t(key, vars = {}) {
    const s = UI_STRINGS[lang][key] ?? UI_STRINGS.en[key] ?? key;
    return s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
  }
  const statusLabel = (s) => UI_STRINGS[lang].status[s] || s;
  const chanceLabel = (c) => UI_STRINGS[lang].chance[c] || c;
  const countryLabel = (c) => UI_STRINGS[lang].countries[c] || c;

  // Korean text is used only while the field still holds the original English seed value,
  // so anything she types herself is always shown as written.
  function loc(u, field) {
    const value = u[field];
    if (lang !== "ko" || !value) return value;
    const seed = SEED[u.id];
    const ko = KO_DATA[u.id];
    if (seed && ko && ko[field] && value === seed[field]) return ko[field];
    return KO_COMMON[value] || value;
  }
  function locReq(u, text) {
    if (lang !== "ko") return text;
    const seed = SEED[u.id];
    const ko = KO_DATA[u.id];
    if (seed && ko && ko.requirements) {
      const i = seed.requirements.indexOf(text);
      if (i !== -1 && ko.requirements[i]) return ko.requirements[i];
    }
    return text;
  }
  const displayName = (u) => loc(u, "name");
  const displayShort = (u) => (u.shortName ? loc(u, "shortName") : displayName(u));

  // ───────────────────────── State & storage ─────────────────────────

  const state = {
    universities: [],
    selectedId: null,
    filter: "All",
    search: "",
    mode: null, // null | "add" | "move"
    moveId: null,
    editingId: null,
  };
  let lastSavedTime = null;

  function normalize(u) {
    const reqs = (u.requirements || []).map((r) =>
      typeof r === "string" ? { text: r, done: false } : { text: String(r.text || ""), done: !!r.done }
    );
    const rawIelts = "ielts" in u ? u.ielts : DEFAULT_IELTS[u.id];
    const ielts = rawIelts === null || rawIelts === undefined || rawIelts === "" ? null : Number(rawIelts);
    return {
      id: u.id || uid(),
      name: u.name || "Untitled university",
      shortName: u.shortName || "",
      country: u.country || "Other",
      city: u.city || "",
      lat: Number(u.lat),
      lng: Number(u.lng),
      program: u.program || "",
      language: u.language || "",
      duration: u.duration || "",
      tuition: u.tuition || "",
      deadline: u.deadline || "",
      applyVia: u.applyVia || "",
      ielts: Number.isFinite(ielts) ? ielts : null,
      competitiveness: CHANCES.includes(u.competitiveness) ? u.competitiveness : "Target",
      status: STATUSES.includes(u.status) ? u.status : "Considering",
      url: u.url || "",
      requirements: reqs.filter((r) => r.text.trim()),
      notes: u.notes || "",
    };
  }

  function defaults() {
    return DEFAULT_UNIVERSITIES.map(normalize);
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (Array.isArray(data.universities)) return data.universities.map(normalize);
      }
    } catch (err) {
      console.warn("Could not read saved data, starting from defaults.", err);
    }
    return defaults();
  }

  function renderSaveStatus() {
    $("#save-status").textContent = lastSavedTime ? t("savedAt", { time: lastSavedTime }) : t("saved");
  }

  function save() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ version: 1, savedAt: new Date().toISOString(), universities: state.universities })
      );
      lastSavedTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      renderSaveStatus();
    } catch (err) {
      toast(t("toastSaveFailed"));
    }
  }

  function commit() {
    save();
    renderList();
    updateSource();
    ielts.render();
  }

  const byId = (id) => state.universities.find((u) => u.id === id);

  const ielts = createIeltsModule({
    t,
    getLang: () => lang,
    esc,
    toast: (msg) => toast(msg),
    getUniversities: () => state.universities,
    displayName: (u) => displayName(u),
    onChange: () => {
      const selected = state.selectedId && byId(state.selectedId);
      if (selected) refreshPopup(selected);
    },
  });

  const toefl = createToeflModule({ t, getLang: () => lang, esc, toast: (msg) => toast(msg) });

  // ───────────────────────── Map ─────────────────────────

  const map = new maplibregl.Map({
    container: "map",
    style: "https://tiles.openfreemap.org/styles/positron",
    center: [75, 38],
    zoom: 1.3,
    attributionControl: { compact: true },
  });

  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "bottom-right");
  if (maplibregl.GlobeControl) map.addControl(new maplibregl.GlobeControl(), "bottom-right");

  map.on("style.load", () => {
    map.setProjection({ type: "globe" });
  });

  let popup = null;
  let hoveredId = null;
  let mapReady = false;
  const baseLabelFields = {};

  function toGeoJSON() {
    return {
      type: "FeatureCollection",
      features: visibleUniversities().map((u) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: [u.lng, u.lat] },
        properties: { id: u.id, label: displayShort(u) },
      })),
    };
  }

  function homeGeoJSON() {
    return { type: "Feature", geometry: { type: "Point", coordinates: SEOUL }, properties: { label: t("homeLabel") } };
  }

  function updateSource() {
    const src = map.getSource("unis");
    if (src) src.setData(toGeoJSON());
  }

  function applyMapLanguage() {
    if (!mapReady) return;
    map.getSource("home").setData(homeGeoJSON());
    for (const layer of map.getStyle().layers) {
      if (layer.type !== "symbol" || layer.source === "unis" || layer.source === "home") continue;
      if (!(layer.id in baseLabelFields)) baseLabelFields[layer.id] = map.getLayoutProperty(layer.id, "text-field");
      const original = baseLabelFields[layer.id];
      if (!original || !JSON.stringify(original).includes("name")) continue;
      map.setLayoutProperty(layer.id, "text-field", lang === "ko" ? ["coalesce", ["get", "name:ko"], original] : original);
    }
  }

  function addLayers() {
    map.addSource("unis", { type: "geojson", data: toGeoJSON(), promoteId: "id" });
    map.addSource("home", { type: "geojson", data: homeGeoJSON() });

    const active = ["any", ["boolean", ["feature-state", "hover"], false], ["boolean", ["feature-state", "selected"], false]];

    map.addLayer({
      id: "unis-halo",
      type: "circle",
      source: "unis",
      paint: {
        "circle-color": "#e11d48",
        "circle-opacity": ["case", active, 0.28, 0.14],
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 1, 7, 4, 13, 8, ["case", active, 24, 18]],
      },
    });
    map.addLayer({
      id: "unis-point",
      type: "circle",
      source: "unis",
      paint: {
        "circle-color": ["case", ["boolean", ["feature-state", "selected"], false], "#9f1239", "#e11d48"],
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 1, 3.5, 4, ["case", active, 8, 6], 8, ["case", active, 11, 9]],
        "circle-stroke-color": "#ffffff",
        "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 1, 1, 5, 2],
      },
    });
    map.addLayer({
      id: "unis-label",
      type: "symbol",
      source: "unis",
      minzoom: 4.6,
      layout: {
        "text-field": ["get", "label"],
        "text-font": ["Noto Sans Bold"],
        "text-size": 12,
        "text-offset": [0, 1.1],
        "text-anchor": "top",
        "text-optional": true,
      },
      paint: { "text-color": "#881337", "text-halo-color": "#ffffff", "text-halo-width": 1.6 },
    });

    map.addLayer({
      id: "home-point",
      type: "circle",
      source: "home",
      paint: {
        "circle-color": "#2563eb",
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 1, 4, 6, 8],
        "circle-stroke-color": "#ffffff",
        "circle-stroke-width": 2,
      },
    });
    map.addLayer({
      id: "home-label",
      type: "symbol",
      source: "home",
      layout: {
        "text-field": ["get", "label"],
        "text-font": ["Noto Sans Bold"],
        "text-size": 12,
        "text-offset": [0, 1],
        "text-anchor": "top",
      },
      paint: { "text-color": "#1e3a8a", "text-halo-color": "#ffffff", "text-halo-width": 1.6 },
    });
  }

  function setFeatureState(id, key, value) {
    if (!id || !map.getSource("unis") || !byId(id)) return;
    map.setFeatureState({ source: "unis", id }, { [key]: value });
  }

  function bindMapEvents() {
    map.on("mousemove", "unis-halo", (e) => {
      if (state.mode) return;
      map.getCanvas().style.cursor = "pointer";
      const id = e.features[0].properties.id;
      if (hoveredId !== id) {
        setFeatureState(hoveredId, "hover", false);
        hoveredId = id;
        setFeatureState(hoveredId, "hover", true);
      }
    });
    map.on("mouseleave", "unis-halo", () => {
      if (!state.mode) map.getCanvas().style.cursor = "";
      setFeatureState(hoveredId, "hover", false);
      hoveredId = null;
    });

    map.on("click", (e) => {
      if (state.mode === "add") {
        const lngLat = e.lngLat;
        exitMode();
        openForm(null, lngLat);
        return;
      }
      if (state.mode === "move") {
        const u = byId(state.moveId);
        exitMode();
        if (u) {
          u.lat = round(e.lngLat.lat);
          u.lng = round(e.lngLat.lng);
          commit();
          openPopup(u.id);
          toast(t("toastMoved", { name: displayShort(u) }));
        }
        return;
      }
      const hit = map.queryRenderedFeatures(e.point, { layers: ["unis-point", "unis-halo"] });
      if (hit.length) openPopup(hit[0].properties.id);
    });

    map.on("contextmenu", (e) => {
      if (state.mode) return;
      e.preventDefault();
      showAddHerePopup(e.lngLat);
    });
  }

  const round = (n) => Math.round(n * 10000) / 10000;

  function showAddHerePopup(lngLat) {
    closePopup();
    const el = document.createElement("div");
    el.style.padding = "10px 12px";
    const btn = document.createElement("button");
    btn.className = "btn primary small";
    btn.textContent = t("addHere");
    btn.onclick = () => {
      closePopup();
      openForm(null, lngLat);
    };
    el.appendChild(btn);
    popup = new maplibregl.Popup({ closeButton: false, offset: 6 }).setLngLat(lngLat).setDOMContent(el).addTo(map);
  }

  // ───────────────────────── Popup ─────────────────────────

  function closePopup() {
    if (popup) {
      const p = popup;
      popup = null;
      p.remove();
    }
  }

  function select(id) {
    setFeatureState(state.selectedId, "selected", false);
    state.selectedId = id;
    setFeatureState(id, "selected", true);
    document.querySelectorAll(".uni-item").forEach((li) => li.classList.toggle("selected", li.dataset.id === id));
  }

  function openPopup(id, { fly = false } = {}) {
    const u = byId(id);
    if (!u) return;
    closePopup();
    select(id);

    const camera = { center: [u.lng, u.lat], offset: popupOffset(), essential: true };
    if (fly) map.flyTo({ ...camera, zoom: Math.max(map.getZoom(), 5.6), speed: 1.4 });
    else map.easeTo({ ...camera, duration: 600 });

    popup = new maplibregl.Popup({ offset: 14, maxWidth: "none", className: "uni-popup", focusAfterOpen: false })
      .setLngLat([u.lng, u.lat])
      .setDOMContent(buildPopup(u))
      .addTo(map);

    const thisPopup = popup;
    popup.on("close", () => {
      if (popup === thisPopup) popup = null;
      if (state.selectedId === id) select(null);
    });

    const li = document.querySelector(`.uni-item[data-id="${CSS.escape(id)}"]`);
    if (li) li.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  // Places the selected point low and right of the sidebar so the popup opens above it, fully visible.
  function popupOffset() {
    const desktop = window.innerWidth > 720;
    const sidebarOpen = !$("#sidebar").classList.contains("collapsed");
    const x = desktop && sidebarOpen ? 190 : 0;
    const y = desktop ? Math.min(230, window.innerHeight * 0.26) : Math.min(120, window.innerHeight * 0.12);
    return [x, y];
  }

  function refreshPopup(u) {
    if (popup && state.selectedId === u.id) popup.setDOMContent(buildPopup(u));
  }

  function optionsHtml(values, labelOf, selected) {
    return values
      .map((v) => `<option value="${esc(v)}" ${v === selected ? "selected" : ""}>${esc(labelOf(v))}</option>`)
      .join("");
  }

  function buildPopup(u) {
    const done = u.requirements.filter((r) => r.done).length;
    const name = displayName(u);
    const facts = [
      [t("city"), loc(u, "city")],
      [t("language"), loc(u, "language")],
      [t("duration"), loc(u, "duration")],
      [t("tuition"), loc(u, "tuition")],
      [t("deadline"), loc(u, "deadline")],
      [t("applyVia"), loc(u, "applyVia")],
      [t("ieltsFact"), u.ielts != null ? `${u.ielts.toFixed(1)}+${ielts.meets(u.ielts) ? " ✓" : ""}` : ""],
    ].filter(([, v]) => v);

    const root = document.createElement("div");
    root.className = "popup";
    root.innerHTML = `
      <div class="popup-head">
        <h3>${flag(u.country)} ${esc(name)}</h3>
        ${name !== u.name ? `<p class="official">${esc(u.name)}</p>` : ""}
        ${u.program ? `<p class="program">${esc(loc(u, "program"))}</p>` : ""}
        <div class="badges">
          <span class="badge ${slug(u.competitiveness)}">${esc(chanceLabel(u.competitiveness))}</span>
          <span class="badge status-${slug(u.status)}">${esc(statusLabel(u.status))}</span>
        </div>
      </div>
      <div class="popup-body">
        ${facts.length ? `<dl class="facts">${facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>` : ""}
        <div>
          <div class="section-title">${esc(t("requirements"))}
            ${u.requirements.length ? `<span class="progress">${esc(t("ready", { done, total: u.requirements.length }))}</span>` : ""}
          </div>
          ${
            u.requirements.length
              ? `<ul class="reqs">${u.requirements
                  .map(
                    (r, i) => `<li class="${r.done ? "done" : ""}"><label>
                      <input type="checkbox" data-req="${i}" ${r.done ? "checked" : ""} />
                      <span>${esc(locReq(u, r.text))}</span></label></li>`
                  )
                  .join("")}</ul>`
              : `<p class="muted">${esc(t("noRequirements"))}</p>`
          }
        </div>
        ${u.notes ? `<p class="notes">${esc(loc(u, "notes"))}</p>` : ""}
        ${u.url ? `<a class="site" href="${esc(u.url)}" target="_blank" rel="noopener">${esc(t("officialPage"))}</a>` : ""}
      </div>
      <div class="popup-actions">
        <select data-action="status" title="${esc(t("statusTitle"))}">
          ${optionsHtml(STATUSES, statusLabel, u.status)}
        </select>
        <button class="btn small" data-action="edit">${esc(t("edit"))}</button>
        <button class="btn small" data-action="move" title="${esc(t("moveTitle"))}">${esc(t("move"))}</button>
        <button class="btn small danger" data-action="delete">${esc(t("delete"))}</button>
      </div>`;

    root.querySelectorAll("input[data-req]").forEach((cb) => {
      cb.addEventListener("change", () => {
        u.requirements[Number(cb.dataset.req)].done = cb.checked;
        save();
        refreshPopup(u);
      });
    });
    root.querySelector('[data-action="status"]').addEventListener("change", (e) => {
      u.status = e.target.value;
      commit();
      refreshPopup(u);
    });
    root.querySelector('[data-action="edit"]').addEventListener("click", () => openForm(u.id));
    root.querySelector('[data-action="move"]').addEventListener("click", () => {
      closePopup();
      enterMode("move", u.id);
    });
    root.querySelector('[data-action="delete"]').addEventListener("click", () => removeUniversity(u.id));
    return root;
  }

  // ───────────────────────── Modes (add / move) ─────────────────────────

  function renderModeText() {
    if (!state.mode) return;
    const u = state.moveId && byId(state.moveId);
    $("#mode-text").textContent =
      state.mode === "add" ? t("modeAdd") : t("modeMove", { name: u ? displayShort(u) : t("thisUniversity") });
  }

  function enterMode(mode, id = null) {
    state.mode = mode;
    state.moveId = id;
    renderModeText();
    $("#mode-banner").hidden = false;
    document.body.classList.add("picking");
    map.getCanvas().style.cursor = "crosshair";
  }

  function exitMode() {
    state.mode = null;
    state.moveId = null;
    $("#mode-banner").hidden = true;
    document.body.classList.remove("picking");
    map.getCanvas().style.cursor = "";
  }

  // ───────────────────────── Form ─────────────────────────

  const formDialog = $("#form-dialog");
  const form = $("#uni-form");

  function renderFormSelects() {
    const f = form.elements;
    f.status.innerHTML = optionsHtml(STATUSES, statusLabel, f.status.value || "Considering");
    f.competitiveness.innerHTML = optionsHtml(CHANCES, chanceLabel, f.competitiveness.value || "Target");
  }

  function openForm(id = null, lngLat = null) {
    const u = id ? byId(id) : null;
    state.editingId = id;
    $("#form-title").textContent = u ? t("formEdit", { name: displayShort(u) }) : t("formAdd");
    form.reset();

    const values = u || {
      country: state.filter !== "All" ? state.filter : "",
      competitiveness: "Target",
      status: "Considering",
      language: "English",
    };
    for (const key of ["name", "shortName", "country", "city", "program", "language", "duration", "tuition",
      "deadline", "applyVia", "competitiveness", "status", "url", "notes"]) {
      form.elements[key].value = values[key] || "";
    }
    form.elements.requirements.value = u ? u.requirements.map((r) => r.text).join("\n") : "";
    form.elements.ielts.value = u && u.ielts != null ? u.ielts : "";

    const lat = lngLat ? lngLat.lat : u ? u.lat : map.getCenter().lat;
    const lng = lngLat ? lngLat.lng : u ? u.lng : map.getCenter().lng;
    form.elements.lat.value = round(lat);
    form.elements.lng.value = round(lng);

    formDialog.showModal();
    form.elements.name.focus();
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = form.elements;
    const existing = state.editingId ? byId(state.editingId) : null;
    const previousDone = new Map((existing?.requirements || []).map((r) => [r.text, r.done]));

    const data = normalize({
      id: existing ? existing.id : uid(),
      name: f.name.value.trim(),
      shortName: f.shortName.value.trim(),
      country: f.country.value.trim(),
      city: f.city.value.trim(),
      lat: parseFloat(f.lat.value),
      lng: parseFloat(f.lng.value),
      program: f.program.value.trim(),
      language: f.language.value.trim(),
      duration: f.duration.value.trim(),
      tuition: f.tuition.value.trim(),
      deadline: f.deadline.value.trim(),
      applyVia: f.applyVia.value.trim(),
      ielts: f.ielts.value === "" ? null : parseFloat(f.ielts.value),
      competitiveness: f.competitiveness.value,
      status: f.status.value,
      url: f.url.value.trim(),
      notes: f.notes.value.trim(),
      requirements: f.requirements.value
        .split("\n")
        .map((x) => x.trim())
        .filter(Boolean)
        .map((text) => ({ text, done: previousDone.get(text) || false })),
    });

    if (!Number.isFinite(data.lat) || !Number.isFinite(data.lng)) {
      toast(t("toastInvalidCoords"));
      return;
    }

    if (existing) Object.assign(existing, data);
    else state.universities.push(data);

    if (state.filter !== "All" && state.filter !== data.country) state.filter = "All";

    formDialog.close();
    commit();
    openPopup(data.id, { fly: !existing });
    toast(existing ? t("toastSaved") : t("toastAdded", { name: displayShort(data) }));
  });

  function removeUniversity(id) {
    const u = byId(id);
    if (!u) return;
    if (!confirm(t("confirmDelete", { name: displayName(u) }))) return;
    closePopup();
    if (state.selectedId === id) state.selectedId = null;
    state.universities = state.universities.filter((x) => x.id !== id);
    commit();
    toast(t("toastRemoved", { name: displayShort(u) }));
  }

  // ───────────────────────── Sidebar list ─────────────────────────

  function visibleUniversities() {
    const q = state.search.trim().toLowerCase();
    return state.universities.filter((u) => {
      if (state.filter !== "All" && u.country !== state.filter) return false;
      if (!q) return true;
      return [
        u.name, u.shortName, u.city, u.program, u.country, u.notes,
        displayName(u), displayShort(u), loc(u, "city"), loc(u, "program"), countryLabel(u.country),
      ].some((v) => String(v || "").toLowerCase().includes(q));
    });
  }

  function renderFilters() {
    const counts = {};
    state.universities.forEach((u) => (counts[u.country] = (counts[u.country] || 0) + 1));
    const countries = Object.keys(counts).sort((a, b) => {
      const order = ["France", "Germany"];
      const ia = order.indexOf(a), ib = order.indexOf(b);
      if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      return a.localeCompare(b);
    });
    if (state.filter !== "All" && !counts[state.filter]) state.filter = "All";

    const chips = [["All", state.universities.length], ...countries.map((c) => [c, counts[c]])];
    $("#filters").innerHTML = chips
      .map(
        ([c, n]) =>
          `<button class="chip ${state.filter === c ? "active" : ""}" data-country="${esc(c)}">${
            c === "All" ? esc(t("all")) : `${flag(c)} ${esc(countryLabel(c))}`
          } · ${n}</button>`
      )
      .join("");
    return countries;
  }

  function renderList() {
    const countries = renderFilters();
    const list = visibleUniversities();
    const ul = $("#uni-list");
    if (!list.length) {
      ul.innerHTML = `<li class="empty">${esc(state.universities.length ? t("noMatch") : t("noUniversities"))}</li>`;
      return;
    }
    const order = { Reach: 0, Target: 1, Safer: 2 };
    let html = "";
    for (const c of countries) {
      const items = list
        .filter((u) => u.country === c)
        .sort((a, b) => order[a.competitiveness] - order[b.competitiveness] || displayName(a).localeCompare(displayName(b)));
      if (!items.length) continue;
      html += `<li class="group-title">${flag(c)} ${esc(countryLabel(c))} · ${items.length}</li>`;
      html += items
        .map(
          (u) => `
        <li class="uni-item ${u.id === state.selectedId ? "selected" : ""}" data-id="${esc(u.id)}">
          <span class="pin"></span>
          <div class="meta">
            <div class="name">${esc(displayName(u))}</div>
            <div class="sub">${esc([loc(u, "city"), loc(u, "program")].filter(Boolean).join(" · "))}</div>
            <div class="tags">
              <span class="badge ${slug(u.competitiveness)}">${esc(chanceLabel(u.competitiveness))}</span>
              <span class="badge status-${slug(u.status)}">${esc(statusLabel(u.status))}</span>
            </div>
          </div>
        </li>`
        )
        .join("");
    }
    ul.innerHTML = html;
  }

  $("#uni-list").addEventListener("click", (e) => {
    const li = e.target.closest(".uni-item");
    if (li) openPopup(li.dataset.id, { fly: true });
  });
  $("#filters").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    state.filter = chip.dataset.country;
    renderList();
    updateSource();
  });
  $("#search").addEventListener("input", (e) => {
    state.search = e.target.value;
    renderList();
    updateSource();
  });

  // ───────────────────────── Toolbar actions ─────────────────────────

  $("#add-btn").addEventListener("click", () => {
    closePopup();
    enterMode("add");
  });
  $("#mode-cancel").addEventListener("click", exitMode);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && state.mode) exitMode();
  });

  document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => b.closest("dialog").close()));

  $("#ielts-btn").addEventListener("click", () => ielts.open());
  $("#toefl-btn").addEventListener("click", () => toefl.open());

  $("#guide-btn").addEventListener("click", () => {
    updateGpa();
    $("#guide-dialog").showModal();
  });

  $("#toggle-sidebar").addEventListener("click", () => {
    $("#sidebar").classList.add("collapsed");
    $("#open-sidebar").hidden = false;
  });
  $("#open-sidebar").addEventListener("click", () => {
    $("#sidebar").classList.remove("collapsed");
    $("#open-sidebar").hidden = true;
  });

  $("#export-btn").addEventListener("click", () => {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            version: 1,
            exportedAt: new Date().toISOString(),
            universities: state.universities,
            ielts: ielts.exportData(),
            toefl: toefl.exportData(),
          },
          null,
          2
        ),
      ],
      { type: "application/json" }
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `econ-masters-map-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  $("#import-btn").addEventListener("click", () => $("#import-file").click());
  $("#import-file").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const list = Array.isArray(data) ? data : data.universities;
      if (!Array.isArray(list)) throw new Error("No universities found in file");
      if (!confirm(t("confirmImport", { count: list.length }))) return;
      closePopup();
      state.universities = list.map(normalize).filter((u) => Number.isFinite(u.lat) && Number.isFinite(u.lng));
      state.filter = "All";
      if (!Array.isArray(data) && data.ielts) ielts.importData(data.ielts);
      if (!Array.isArray(data) && data.toefl) toefl.importData(data.toefl);
      commit();
      toast(t("toastImported", { count: state.universities.length }));
    } catch (err) {
      toast(t("toastImportFailed"));
    }
  });

  $("#reset-btn").addEventListener("click", () => {
    if (!confirm(t("confirmReset"))) return;
    closePopup();
    state.universities = defaults();
    state.filter = "All";
    commit();
    map.flyTo({ ...EUROPE_VIEW, essential: true });
    toast(t("toastReset"));
  });

  // ───────────────────────── Guide: GPA calculator ─────────────────────────

  function updateGpa() {
    const g = parseFloat($("#gpa").value);
    const max = parseFloat($("#gpa-max").value);
    const min = parseFloat($("#gpa-min").value);
    const out = $("#gpa-out");
    if (![g, max, min].every(Number.isFinite) || max <= min) {
      out.textContent = "";
      return;
    }
    const german = Math.min(4, Math.max(1, 1 + (3 * (max - g)) / (max - min)));
    const verdict =
      german <= 2.0 ? t("gpaVeryCompetitive") : german <= 2.5 ? t("gpaMeets25") : german <= 2.7 ? t("gpaMeets27") : t("gpaBelow");
    out.textContent = t("gpaResult", { grade: german.toFixed(1), verdict });
  }
  ["#gpa", "#gpa-max", "#gpa-min"].forEach((s) => $(s).addEventListener("input", updateGpa));

  // ───────────────────────── Toast ─────────────────────────

  let toastTimer;
  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (el.hidden = true), 2400);
  }

  // ───────────────────────── Apply language ─────────────────────────

  function applyLanguage() {
    document.documentElement.lang = lang;
    document.title = t("pageTitle");
    document.querySelectorAll("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
    document.querySelectorAll("[data-i18n-ph]").forEach((el) => (el.placeholder = t(el.dataset.i18nPh)));
    document.querySelectorAll("[data-i18n-title]").forEach((el) => {
      el.title = t(el.dataset.i18nTitle);
      el.setAttribute("aria-label", t(el.dataset.i18nTitle));
    });
    document.querySelectorAll(".lang-switch button").forEach((b) => {
      b.classList.toggle("active", b.dataset.lang === lang);
      b.setAttribute("aria-pressed", String(b.dataset.lang === lang));
    });
    $("#data-updated").textContent = t("dataUpdated", { date: DATA_UPDATED });

    renderSaveStatus();
    renderFormSelects();
    renderModeText();
    renderList();
    updateSource();
    updateGpa();
    applyMapLanguage();
    ielts.render();
    toefl.render();
    const selected = state.selectedId && byId(state.selectedId);
    if (selected) refreshPopup(selected);
  }

  document.querySelectorAll(".lang-switch button").forEach((b) =>
    b.addEventListener("click", () => {
      if (b.dataset.lang === lang) return;
      lang = b.dataset.lang;
      localStorage.setItem(LANG_KEY, lang);
      applyLanguage();
    })
  );

  // ───────────────────────── Boot ─────────────────────────

  state.universities = load();
  if (!localStorage.getItem(STORAGE_KEY)) save();
  applyLanguage();

  map.on("load", () => {
    addLayers();
    bindMapEvents();
    mapReady = true;
    applyMapLanguage();
    setTimeout(() => map.flyTo({ ...EUROPE_VIEW, duration: 4500, curve: 1.6, essential: true }), 700);
  });
})();
