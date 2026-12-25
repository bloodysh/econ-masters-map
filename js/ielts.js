// IELTS section: score log, exam countdown, per-university targets and practice resources.
// Scores are kept in their own localStorage entry so resetting the university list never deletes them.

function createIeltsModule({ t, getLang, esc, toast, getUniversities, displayName, onChange }) {
  const KEY = "econMastersMap.ielts.v1";
  const SKILLS = ["l", "r", "w", "s"];
  const SKILL_LABEL = { l: "listening", r: "reading", w: "writing", s: "speaking" };
  const BANDS = Array.from({ length: 19 }, (_, i) => 9 - i * 0.5);
  const INACTIVE = ["Rejected", "Not applying"];
  const $ = (sel) => document.querySelector(sel);

  let data = load();

  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY));
      if (d && Array.isArray(d.scores)) return sanitize(d);
    } catch (err) {
      console.warn("Could not read IELTS data.", err);
    }
    return { scores: [], examDate: "" };
  }

  function sanitize(d) {
    const scores = (d.scores || [])
      .map((s) => ({
        id: s.id || `s-${Date.now()}-${Math.random().toString(16).slice(2)}`,
        date: String(s.date || ""),
        type: s.type === "official" ? "official" : "practice",
        l: Number(s.l), r: Number(s.r), w: Number(s.w), s: Number(s.s),
      }))
      .filter((s) => s.date && SKILLS.every((k) => Number.isFinite(s[k]) && s[k] >= 0 && s[k] <= 9));
    return { scores, examDate: typeof d.examDate === "string" ? d.examDate : "" };
  }

  function save() {
    localStorage.setItem(KEY, JSON.stringify(data));
    render();
    onChange();
  }

  // IELTS rounds the average of the four skills to the nearest half band (.25 → .5, .75 → next whole band).
  const overall = (s) => Math.round(((s.l + s.r + s.w + s.s) / 4) * 2) / 2;
  const fmt = (n) => (n == null ? "–" : Number(n).toFixed(1));
  const byDate = () => [...data.scores].sort((a, b) => a.date.localeCompare(b.date));
  const typeLabel = (type) => t(type === "official" ? "ieltsOfficial" : "ieltsPractice");

  // Universities accept official results; practice scores are used until an official one exists.
  function reference() {
    const official = data.scores.filter((s) => s.type === "official");
    const pool = official.length ? official : data.scores;
    if (!pool.length) return null;
    return { band: Math.max(...pool.map(overall)), official: official.length > 0 };
  }

  function meets(required) {
    const ref = reference();
    return ref != null && required != null && ref.band >= required;
  }

  const activeWithRequirement = () =>
    getUniversities().filter((u) => !INACTIVE.includes(u.status) && u.ielts != null);

  // ───────── Cards ─────────

  function daysUntil(dateStr) {
    if (!dateStr) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const exam = new Date(`${dateStr}T00:00:00`);
    return Math.round((exam - today) / 86400000);
  }

  function renderCards() {
    const active = activeWithRequirement();
    const target = active.length ? Math.max(...active.map((u) => u.ielts)) : null;

    const ref = reference();
    const bestPractice = Math.max(-1, ...data.scores.filter((s) => s.type !== "official").map(overall));
    const bestSub = !ref
      ? t("ieltsNoScores")
      : typeLabel(ref.official ? "official" : "practice") +
        (ref.official && bestPractice > ref.band ? ` · ${t("ieltsBestPractice", { band: fmt(bestPractice) })}` : "");
    const met = ref ? active.filter((u) => ref.band >= u.ielts).length : 0;

    const days = daysUntil(data.examDate);
    const countdown =
      days == null ? "" : days > 0 ? t("ieltsDaysLeft", { n: days }) : days === 0 ? t("ieltsToday") : t("ieltsPast", { n: -days });

    $("#ielts-cards").innerHTML = `
      <div class="stat">
        <span class="stat-label">${esc(t("ieltsTarget"))}</span>
        <span class="stat-value">${fmt(target)}</span>
        <span class="stat-sub">${esc(t("ieltsTargetSub"))}</span>
      </div>
      <div class="stat">
        <span class="stat-label">${esc(t("ieltsBest"))}</span>
        <span class="stat-value">${ref ? fmt(ref.band) : "–"}</span>
        <span class="stat-sub">${esc(bestSub)}</span>
      </div>
      <div class="stat">
        <span class="stat-label">${esc(t("ieltsMet"))}</span>
        <span class="stat-value">${ref ? `${met}/${active.length}` : "–"}</span>
        <span class="stat-sub">${esc(
          ref ? t("ieltsMetSub", { met, total: active.length }) + (ref.official ? "" : ` · ${t("ieltsMetPracticeNote")}`) : t("ieltsNoScores")
        )}</span>
      </div>
      <div class="stat">
        <span class="stat-label">${esc(t("ieltsExam"))}</span>
        <input type="date" id="ielts-exam-date" value="${esc(data.examDate)}" />
        <span class="stat-sub countdown">${esc(countdown)}</span>
      </div>`;
  }

  // ───────── Progress chart + history ─────────

  function chartSvg(scores, target) {
    const W = 640, H = 170, padL = 34, padR = 16, padT = 14, padB = 26;
    const values = scores.map(overall);
    const yMin = Math.max(0, Math.floor(Math.min(...values, target ?? 9, 9) - 0.5));
    const yMax = 9;
    const x = (i) => (scores.length === 1 ? (padL + W - padR) / 2 : padL + (i * (W - padL - padR)) / (scores.length - 1));
    const y = (v) => padT + ((yMax - v) * (H - padT - padB)) / (yMax - yMin);

    let grid = "";
    for (let v = yMin; v <= yMax; v++) {
      grid += `<line x1="${padL}" x2="${W - padR}" y1="${y(v)}" y2="${y(v)}" class="grid"/>
               <text x="${padL - 8}" y="${y(v) + 4}" class="axis" text-anchor="end">${v}</text>`;
    }
    const targetLine =
      target != null
        ? `<line x1="${padL}" x2="${W - padR}" y1="${y(target)}" y2="${y(target)}" class="target"/>
           <text x="${W - padR}" y="${y(target) - 5}" class="target-label" text-anchor="end">${esc(t("ieltsTarget"))} ${fmt(target)}</text>`
        : "";
    const path = values.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join(" ");
    const dots = scores
      .map(
        (s, i) => `<circle cx="${x(i)}" cy="${y(values[i])}" r="5" class="${s.type}"><title>${esc(s.date)} · ${fmt(values[i])}</title></circle>
                   <text x="${x(i)}" y="${H - 8}" class="axis" text-anchor="middle">${esc(s.date.slice(5))}</text>`
      )
      .join("");

    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">${grid}${targetLine}
      ${scores.length > 1 ? `<path d="${path}" class="line"/>` : ""}${dots}</svg>`;
  }

  function focusHint(scores) {
    const recent = scores.slice(-3);
    const avgs = SKILLS.map((k) => ({ k, avg: recent.reduce((sum, s) => sum + s[k], 0) / recent.length }));
    const weakest = avgs.reduce((a, b) => (b.avg < a.avg ? b : a));
    return t("ieltsFocus", { skill: t(SKILL_LABEL[weakest.k]), avg: weakest.avg.toFixed(1) });
  }

  function renderProgress() {
    const el = $("#ielts-progress");
    const scores = byDate();
    if (!scores.length) {
      el.innerHTML = `<p class="muted">${esc(t("ieltsHistoryEmpty"))}</p>`;
      return;
    }
    const active = activeWithRequirement();
    const target = active.length ? Math.max(...active.map((u) => u.ielts)) : null;

    const rows = [...scores]
      .reverse()
      .map(
        (s) => `<tr>
          <td>${esc(s.date)}</td>
          <td><span class="badge ${s.type === "official" ? "reach" : ""}">${esc(typeLabel(s.type))}</span></td>
          ${SKILLS.map((k) => `<td class="num">${fmt(s[k])}</td>`).join("")}
          <td class="num overall">${fmt(overall(s))}</td>
          <td><button class="icon-btn" data-delete-score="${esc(s.id)}" title="${esc(t("delete"))}" aria-label="${esc(t("delete"))}">✕</button></td>
        </tr>`
      )
      .join("");

    el.innerHTML = `
      ${chartSvg(scores, target)}
      <p class="focus">💡 ${esc(focusHint(scores))}</p>
      <div class="table-wrap"><table class="scores">
        <thead><tr>
          <th>${esc(t("ieltsDate"))}</th><th>${esc(t("ieltsType"))}</th>
          ${SKILLS.map((k) => `<th class="num">${esc(t(SKILL_LABEL[k]))}</th>`).join("")}
          <th class="num">${esc(t("ieltsOverall"))}</th><th></th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table></div>`;
  }

  // ───────── Targets ─────────

  function renderTargets() {
    const ref = reference();
    const unis = [...getUniversities()].sort(
      (a, b) => (b.ielts ?? -1) - (a.ielts ?? -1) || displayName(a).localeCompare(displayName(b))
    );
    $("#ielts-targets").innerHTML = unis
      .map((u) => {
        const inactive = INACTIVE.includes(u.status);
        let state = "";
        if (u.ielts == null) state = `<span class="muted">${esc(t("ieltsNotSet"))}</span>`;
        else if (ref && ref.band >= u.ielts) state = `<span class="badge safer">✓ ${esc(t("ieltsReached"))}</span>`;
        else if (ref) state = `<span class="badge target">${esc(t("ieltsGap", { gap: fmt(u.ielts - ref.band) }))}</span>`;
        return `<div class="target-row ${inactive ? "inactive" : ""}">
          <span class="target-name">${esc(displayName(u))}</span>
          <span class="target-req">${u.ielts != null ? fmt(u.ielts) : ""}</span>
          <span class="target-state">${state}</span>
        </div>`;
      })
      .join("");
  }

  // ───────── Resources ─────────

  function renderResources() {
    const lang = getLang();
    $("#ielts-resources").innerHTML = IELTS_RESOURCES.map((r) => {
      const builtIn = r.local && atlasAvailable;
      return `<article class="resource">
        <div class="resource-head">
          <h4>${esc(r.title[lang])}</h4>
          <span class="badge">${esc(r.tag[lang])}</span>
        </div>
        <p>${esc((builtIn ? r.descLocal : r.desc)[lang])}</p>
        <div class="resource-links">${
          builtIn ? `<button type="button" class="btn primary" data-open-practice>${esc(t("practiceHere"))}</button>` : ""
        }${r.links
          .map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label[lang])} ↗</a>`)
          .join("")}</div>
      </article>`;
    }).join("");
  }

  function renderGlossary() {
    const lang = getLang();
    $("#practice-glossary").innerHTML = ATLAS_GLOSSARY.map(
      (g) => `<tr><th lang="zh-CN">${esc(g.zh)}</th><td>${esc(g[lang])}</td></tr>`
    ).join("");
  }

  // ───────── IELTS Atlas practice app ─────────
  // The app folder is git-ignored (its author asks it not be hosted publicly), so it only exists in local copies.

  const ATLAS_URL = "ielts-atlas/index.html";
  const practiceView = $("#practice-view");
  const practiceFrame = $("#practice-frame");
  let atlasAvailable = false;

  const probe = new Image();
  probe.onload = () => {
    atlasAvailable = true;
    $("#practice-btn").hidden = false;
    renderResources();
  };
  probe.src = "ielts-atlas/assets/images/logo.svg";

  function openPractice() {
    if (!atlasAvailable) return;
    if ($("#ielts-dialog").open) $("#ielts-dialog").close();
    if (!practiceFrame.getAttribute("src")) practiceFrame.src = ATLAS_URL;
    practiceView.hidden = false;
  }

  $("#practice-btn").addEventListener("click", openPractice);
  $("#practice-back").addEventListener("click", () => (practiceView.hidden = true));
  $("#practice-log").addEventListener("click", () => openDialog());
  $("#practice-guide-btn").addEventListener("click", () => {
    renderGlossary();
    $("#practice-guide").showModal();
  });
  $("#ielts-resources").addEventListener("click", (e) => {
    if (e.target.closest("[data-open-practice]")) openPractice();
  });

  // ───────── Form ─────────

  const form = $("#ielts-form");

  function renderFormOptions() {
    const f = form.elements;
    const type = f.type.value || "practice";
    f.type.innerHTML = ["practice", "official"]
      .map((v) => `<option value="${v}" ${v === type ? "selected" : ""}>${esc(typeLabel(v))}</option>`)
      .join("");
    for (const k of SKILLS) {
      const current = f[k].value;
      f[k].innerHTML =
        `<option value="">–</option>` +
        BANDS.map((b) => `<option value="${b}" ${String(b) === current ? "selected" : ""}>${b.toFixed(1)}</option>`).join("");
    }
    if (!f.date.value) f.date.value = new Date().toISOString().slice(0, 10);
  }

  function updatePreview() {
    const f = form.elements;
    const vals = SKILLS.map((k) => f[k].value);
    $("#ielts-overall").textContent = vals.every((v) => v !== "")
      ? fmt(overall({ l: +vals[0], r: +vals[1], w: +vals[2], s: +vals[3] }))
      : "–";
  }

  form.addEventListener("change", updatePreview);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = form.elements;
    if (SKILLS.some((k) => f[k].value === "")) {
      toast(t("ieltsFillAll"));
      return;
    }
    data.scores.push({
      id: `s-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      date: f.date.value,
      type: f.type.value,
      l: +f.l.value, r: +f.r.value, w: +f.w.value, s: +f.s.value,
    });
    SKILLS.forEach((k) => (f[k].value = ""));
    updatePreview();
    save();
    toast(t("ieltsAdded"));
  });

  $("#ielts-cards").addEventListener("change", (e) => {
    if (e.target.id !== "ielts-exam-date") return;
    data.examDate = e.target.value;
    save();
  });

  $("#ielts-progress").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-delete-score]");
    if (!btn || !confirm(t("ieltsConfirmDelete"))) return;
    data.scores = data.scores.filter((s) => s.id !== btn.dataset.deleteScore);
    save();
  });

  function render() {
    renderFormOptions();
    updatePreview();
    renderCards();
    renderProgress();
    renderTargets();
    renderResources();
    renderGlossary();
  }

  function openDialog() {
    render();
    $("#ielts-dialog").showModal();
    $("#ielts-dialog").scrollTop = 0;
  }

  return {
    render,
    meets,
    open: openDialog,
    exportData: () => data,
    importData(d) {
      data = sanitize(d || {});
      save();
    },
  };
}
