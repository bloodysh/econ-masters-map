// TOEFL section: interactive practice test player and result history.
// The test content is ETS-copyrighted and lives in the git-ignored toefl-tests/ folder, so the player
// only appears in local copies; the public site links to the official ETS practice test instead.

function createToeflModule({ t, getLang, esc, toast }) {
  const KEY = "econMastersMap.toefl.v1";
  const TEST_FILES = ["toefl-tests/practice-test-1.js"];
  const SECTIONS = ["reading", "listening", "writing", "speaking"];
  const ICON = { reading: "📖", listening: "🎧", writing: "✍️", speaking: "🎤" };
  const LETTERS = ["A", "B", "C", "D"];
  const BASE_MINUTES = { reading: 30, listening: 29, writing: 23, speaking: 8 };
  const REPEAT_SECONDS = 12;
  const INTERVIEW_SECONDS = 45;
  const $ = (sel) => document.querySelector(sel);
  const uid = () => `t-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  let data = load();
  let tests = [];

  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY));
      if (d && Array.isArray(d.attempts)) return sanitize(d);
    } catch (err) {
      console.warn("Could not read TOEFL data.", err);
    }
    return { attempts: [] };
  }

  function sanitize(d) {
    const num = (v) => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));
    const attempts = (d.attempts || [])
      .map((a) => ({
        id: a.id || uid(),
        date: String(a.date || ""),
        test: String(a.test || ""),
        title: String(a.title || ""),
        section: SECTIONS.includes(a.section) ? a.section : null,
        correct: num(a.correct),
        total: num(a.total),
      }))
      .filter((a) => a.date && a.section);
    return { attempts };
  }

  function save() {
    localStorage.setItem(KEY, JSON.stringify(data));
    render();
  }

  function loadTests() {
    for (const src of TEST_FILES) {
      const s = document.createElement("script");
      s.src = src;
      s.charset = "utf-8";
      s.onload = () => {
        tests = (window.TOEFL_TESTS || []).filter((x) => x && x.id);
        render();
      };
      document.head.appendChild(s);
    }
  }

  const testById = (id) => tests.find((x) => x.id === id);
  const testTitle = (a) => (testById(a.test) || {}).title || a.title || a.test;
  const pct = (a) => Math.round((a.correct / a.total) * 100);
  const scoreText = (a) => (a.total ? `${a.correct}/${a.total}` : t("toeflDone"));

  function lastAttempt(testId, section) {
    const list = data.attempts.filter((a) => a.test === testId && a.section === section);
    return list.length ? list[list.length - 1] : null;
  }

  // ───────── Dialog ─────────

  function countQuestions(test, section) {
    if (section === "reading" || section === "listening") return buildSteps(test, section).questions.length;
    if (section === "writing") return test.writing.sentences.length + 2;
    return test.speaking.repeat.lines.length + test.speaking.interview.questions.length;
  }

  function sectionInfo(test, section) {
    const n = countQuestions(test, section);
    if (section === "reading") return t("toeflInfoModules", { n, m: test.reading.length });
    if (section === "listening") return t("toeflInfoModules", { n, m: test.listening.length });
    return t("toeflInfoTasks", { n });
  }

  function renderTest() {
    const el = $("#toefl-test");
    if (!tests.length) {
      el.innerHTML = `<div class="toefl-missing">
        <p>${esc(t("toeflNotLocal"))}</p>
        <div class="resource-links">
          <a href="${esc(TOEFL_PDF_URL)}" target="_blank" rel="noopener">${esc(t("toeflPdf"))} ↗</a>
        </div>
      </div>`;
      return;
    }
    el.innerHTML = tests
      .map(
        (test) => `<article class="toefl-test-card">
        <div class="resource-head">
          <h4>${esc(test.title)}</h4>
          <span class="badge">${esc(t("toeflNewFormat"))}</span>
        </div>
        <p>${esc(t("toeflIntro"))}</p>
        <div class="toefl-sections">${SECTIONS.map((sec) => {
          const last = lastAttempt(test.id, sec);
          return `<button type="button" class="toefl-section-btn" data-start="${esc(test.id)}" data-section="${sec}">
            <span class="ts-icon">${ICON[sec]}</span>
            <strong>${esc(t(sec))}</strong>
            <small>${esc(sectionInfo(test, sec))}</small>
            <small>${esc(t("toeflInfoTime", { min: BASE_MINUTES[sec] }))}</small>
            <small class="ts-last">${last ? esc(t("toeflLast", { score: scoreText(last) })) : "&nbsp;"}</small>
          </button>`;
        }).join("")}</div>
        <p class="muted">${esc(t("toeflChrome"))} ${esc(test.source || "")}</p>
      </article>`
      )
      .join("");
  }

  function renderHistory() {
    const el = $("#toefl-history");
    if (!data.attempts.length) {
      el.innerHTML = `<p class="muted">${esc(t("toeflResultsEmpty"))}</p>`;
      return;
    }
    const rows = [...data.attempts]
      .reverse()
      .map(
        (a) => `<tr>
          <td>${esc(a.date)}</td>
          <td>${ICON[a.section]} ${esc(t(a.section))}</td>
          <td class="muted">${esc(testTitle(a))}</td>
          <td class="num overall">${esc(scoreText(a))}</td>
          <td class="num">${a.total ? `${pct(a)}%` : ""}</td>
          <td><button class="icon-btn" data-delete-attempt="${esc(a.id)}" title="${esc(t("delete"))}" aria-label="${esc(t("delete"))}">✕</button></td>
        </tr>`
      )
      .join("");
    el.innerHTML = `<div class="table-wrap"><table class="scores">
      <thead><tr>
        <th>${esc(t("ieltsDate"))}</th><th>${esc(t("toeflSection"))}</th><th>${esc(t("toeflTest"))}</th>
        <th class="num">${esc(t("toeflScore"))}</th><th class="num">%</th><th></th>
      </tr></thead>
      <tbody>${rows}</tbody>
    </table></div>`;
  }

  function renderResources() {
    const lang = getLang();
    $("#toefl-resources").innerHTML = TOEFL_RESOURCES.map(
      (r) => `<article class="resource">
        <div class="resource-head"><h4>${esc(r.title[lang])}</h4></div>
        <p>${esc(r.desc[lang])}</p>
        <div class="resource-links"><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(t("open"))} ↗</a></div>
      </article>`
    ).join("");
  }

  $("#toefl-test").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-start]");
    if (btn) startRun(btn.dataset.start, btn.dataset.section);
  });

  $("#toefl-history").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-delete-attempt]");
    if (!btn || !confirm(t("toeflConfirmDelete"))) return;
    data.attempts = data.attempts.filter((a) => a.id !== btn.dataset.deleteAttempt);
    save();
  });

  // ───────── Speech (listening audio is read aloud by the browser) ─────────

  const synth = window.speechSynthesis;
  const canSpeak = !!(synth && window.SpeechSynthesisUtterance);
  const FEMALE = /samantha|karen|moira|tessa|serena|victoria|allison|ava|susan|zira|aria|jenny|libby|sonia|kate|fiona|catherine|\bfemale/i;
  const MALE = /daniel|\balex\b|fred|\btom\b|aaron|arthur|oliver|\bguy\b|david|mark|ryan|george|gordon|rishi|evan|nathan|\bmale/i;
  const ABBR = /\b(?:Dr|Mr|Mrs|Ms|St|[A-Z])\.$/;
  let voices = [];
  let speakToken = 0;

  function loadVoices() {
    voices = canSpeak ? synth.getVoices().filter((v) => /^en([-_]|$)/i.test(v.lang)) : [];
  }
  if (canSpeak) {
    loadVoices();
    synth.addEventListener("voiceschanged", loadVoices);
  }

  function pickVoice(gender) {
    const local = voices.filter((v) => v.localService);
    const pool = local.length ? local : voices;
    const re = gender === "female" ? FEMALE : MALE;
    const other = gender === "female" ? MALE : FEMALE;
    return (
      pool.find((v) => re.test(v.name) && !other.test(v.name) && /en[-_]US/i.test(v.lang)) ||
      pool.find((v) => re.test(v.name) && !other.test(v.name)) ||
      pool[gender === "female" ? 0 : Math.min(1, pool.length - 1)] ||
      null
    );
  }

  // Long utterances get cut off in some Chrome voices, so speak sentence by sentence.
  function sentences(text) {
    const out = [];
    let buf = "";
    for (const part of text.split(/(?<=[.!?…])\s+/)) {
      buf = buf ? `${buf} ${part}` : part;
      if (!ABBR.test(buf)) {
        out.push(buf);
        buf = "";
      }
    }
    if (buf) out.push(buf);
    return out;
  }

  function speak(lines, voiceMap = {}) {
    if (!canSpeak) return Promise.reject(new Error("unsupported"));
    synth.cancel();
    const token = ++speakToken;
    const female = pickVoice("female");
    const male = pickVoice("male");
    const chunks = [];
    lines.forEach(([speaker, text], li) => {
      const gender = voiceMap[speaker] || (speaker === "Woman" ? "female" : "male");
      sentences(text).forEach((s, si) => chunks.push({ gender, text: s, pause: li > 0 && si === 0 ? 450 : 120 }));
    });
    return new Promise((resolve, reject) => {
      let i = 0;
      const next = () => {
        if (token !== speakToken) return reject(new Error("cancelled"));
        if (i >= chunks.length) return resolve();
        const c = chunks[i++];
        const u = new SpeechSynthesisUtterance(c.text);
        const voice = c.gender === "female" ? female : male;
        if (voice) {
          u.voice = voice;
          u.lang = voice.lang;
        } else u.lang = "en-US";
        if (!voice || female === male) u.pitch = c.gender === "female" ? 1.2 : 0.75;
        u.rate = 0.95;
        u.onend = () => setTimeout(next, chunks[i] ? chunks[i].pause : 0);
        u.onerror = (e) =>
          e.error === "interrupted" || e.error === "canceled" ? reject(new Error("cancelled")) : setTimeout(next, 0);
        synth.speak(u);
      };
      next();
    });
  }

  function stopAudio() {
    speakToken++;
    if (canSpeak) synth.cancel();
  }

  // ───────── Test player ─────────

  const view = $("#toefl-view");
  const stage = $("#toefl-stage");
  const nextBtn = $("#toefl-next");
  const backBtn = $("#toefl-back");
  let run = null;
  let clock = null;

  function buildSteps(test, section) {
    const steps = [];
    const questions = [];
    if (section === "reading" || section === "listening") {
      test[section].forEach((mod, m) => {
        let num = 0;
        mod.items.forEach((item, i) => {
          const qs = [];
          const id = (k) => `${section}-${m}-${i}-${k}`;
          if (item.type === "words") {
            [...item.text.matchAll(/([A-Za-z]*)\{([^}]+)\}/g)].forEach((mm, k) =>
              qs.push({ id: id(k), num: ++num, kind: "letters", pre: mm[1], answer: mm[2] })
            );
          } else if (item.type === "response") {
            qs.push({ id: id(0), num: ++num, kind: "mc", q: item.prompt, speaker: item.speaker, options: item.options, answer: item.answer, hideQ: true });
          } else {
            item.questions.forEach((q, k) => qs.push({ id: id(k), num: ++num, kind: "mc", q: q.q, options: q.options, answer: q.answer }));
          }
          qs.forEach((q) => questions.push({ ...q, module: m, step: steps.length }));
          steps.push({ kind: item.type, item, qs, module: m, back: section === "reading" });
        });
        if (m < test[section].length - 1) steps.push({ kind: "break", qs: [], module: m, back: false });
      });
    } else if (section === "writing") {
      const w = test.writing;
      w.sentences.forEach((s, i) => {
        const q = { id: `writing-${i}`, num: i + 1, kind: "build", q: s.context, item: s, answer: s.answer, module: 0, step: steps.length };
        questions.push(q);
        steps.push({ kind: "build", item: s, qs: [q], module: 0, back: true, n: i, of: w.sentences.length });
      });
      steps.push({ kind: "email", item: w.email, qs: [], module: 1, back: false });
      steps.push({ kind: "discussion", item: w.discussion, qs: [], module: 2, back: false });
    } else if (section === "speaking") {
      const sp = test.speaking;
      sp.repeat.lines.forEach((line, i) =>
        steps.push({ kind: "repeat", part: sp.repeat, line, n: i, of: sp.repeat.lines.length, qs: [], module: i, back: false, seconds: REPEAT_SECONDS })
      );
      sp.interview.questions.forEach((line, i) =>
        steps.push({ kind: "interview", part: sp.interview, line, n: i, of: sp.interview.questions.length, qs: [], module: 100 + i, back: false, seconds: INTERVIEW_SECONDS })
      );
    }
    return { steps, questions };
  }

  function startRun(testId, section) {
    const test = testById(testId);
    if (!test) return;
    const { steps, questions } = buildSteps(test, section);
    run = {
      test,
      section,
      steps,
      questions,
      index: 0,
      answers: {},
      texts: {},
      heard: {},
      deadlines: {},
      recordings: {},
      started: Date.now(),
      finished: false,
      stream: null,
      recorder: null,
    };
    if ($("#toefl-dialog").open) $("#toefl-dialog").close();
    view.hidden = false;
    document.body.classList.add("toefl-open");
    clearInterval(clock);
    clock = setInterval(tick, 500);
    renderStep();
  }

  function cleanup() {
    stopAudio();
    stopRecording();
    clearInterval(clock);
    if (run) {
      if (run.stream) run.stream.getTracks().forEach((tr) => tr.stop());
      Object.values(run.recordings).forEach((url) => URL.revokeObjectURL(url));
    }
    run = null;
  }

  function exitRun(force) {
    if (!force && run && !run.finished && !confirm(t("toeflConfirmExit"))) return;
    cleanup();
    view.hidden = true;
    document.body.classList.remove("toefl-open");
    openDialog();
  }

  const step = () => run.steps[run.index];
  const canBack = () => {
    if (!run || run.finished || run.index === 0) return false;
    const cur = step();
    const prev = run.steps[run.index - 1];
    return cur.back && prev.back && prev.module === cur.module;
  };

  const mmss = (ms) => {
    const s = Math.max(0, Math.round(ms / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };

  function partLabel(st) {
    if (run.section === "reading" || run.section === "listening") return t("toeflModule", { n: st.module + 1 });
    if (st.kind === "build") return `${t("toeflBuild")} ${st.n + 1}/${st.of}`;
    if (st.kind === "email") return t("toeflEmail");
    if (st.kind === "discussion") return t("toeflDiscussion");
    if (st.kind === "repeat") return `${t("toeflRepeat")} ${st.n + 1}/${st.of}`;
    return `${t("toeflInterview")} ${st.n + 1}/${st.of}`;
  }

  function updateBar() {
    if (!run) return;
    if (run.finished) {
      $("#toefl-title").textContent = `${t(run.section)} · ${t("toeflResultsShort")}`;
      $("#toefl-progress").textContent = "";
      $("#toefl-timer").textContent = "";
      nextBtn.hidden = true;
      backBtn.hidden = true;
      return;
    }
    const st = step();
    $("#toefl-title").textContent = `${t(run.section)} · ${partLabel(st)}`;
    $("#toefl-progress").textContent = `${run.index + 1} / ${run.steps.length}`;
    nextBtn.hidden = false;
    nextBtn.textContent = run.index === run.steps.length - 1 ? t("toeflFinish") : t("toeflNext");
    backBtn.hidden = !canBack();
    backBtn.textContent = t("toeflBack");
    tick();
  }

  function tick() {
    if (!run || run.finished) return;
    const timer = $("#toefl-timer");
    const deadline = run.deadlines[run.index];
    if (deadline) {
      const left = deadline - Date.now();
      timer.textContent = `⏳ ${mmss(left)}`;
      timer.classList.toggle("warn", left < 60000);
      if (left <= 0) timeUp();
    } else {
      timer.textContent = `⏱ ${mmss(Date.now() - run.started)}`;
      timer.classList.remove("warn");
    }
    const rec = run.recorder;
    if (rec) {
      const left = rec.end - Date.now();
      const status = stage.querySelector(".t-rec-status");
      if (status) status.textContent = t("toeflRecording", { s: Math.max(0, Math.ceil(left / 1000)) });
      if (left <= 0) stopRecording();
    }
  }

  function timeUp() {
    const area = stage.querySelector("textarea[data-text]");
    if (area && !area.readOnly) {
      area.readOnly = true;
      toast(t("toeflTimeUp"));
    }
  }

  function go(delta) {
    if (!run) return;
    stopAudio();
    stopRecording();
    const target = run.index + delta;
    if (target >= run.steps.length) return finish();
    run.index = Math.max(0, target);
    renderStep();
  }

  nextBtn.addEventListener("click", () => go(1));
  backBtn.addEventListener("click", () => canBack() && go(-1));
  $("#toefl-exit").addEventListener("click", () => exitRun(false));

  // ───────── Step rendering ─────────

  const paras = (list) => list.map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`).join("");

  function docHtml(doc) {
    if (doc.kind === "notice") {
      return `<div class="t-doc t-notice"><h4>${esc(doc.title)}</h4><p class="t-sub">${esc(doc.subtitle || "")}</p>${paras(doc.body)}</div>`;
    }
    if (doc.kind === "post") {
      return `<div class="t-doc t-post"><div class="t-post-author"><span class="t-avatar"></span>${esc(doc.author)}</div>${paras(doc.body)}
        <div class="t-post-actions"><span>👍 Like</span><span>💬 Comment</span></div></div>`;
    }
    if (doc.kind === "email") {
      const head = [["To", doc.to], ["From", doc.from], ["Date", doc.date], ["Subject", doc.subject]]
        .filter(([, v]) => v)
        .map(([k, v]) => `<div><span>${k}:</span>${esc(v)}</div>`)
        .join("");
      return `<div class="t-doc t-email"><div class="t-email-head">${head}</div><div class="t-email-body">${paras(doc.body)}</div></div>`;
    }
    return `<div class="t-doc t-academic"><h4>${esc(doc.title)}</h4>${paras(doc.body)}</div>`;
  }

  function mcHtml(q) {
    const legend = q.hideQ ? esc(t("toeflChooseResponse")) : esc(q.q);
    return `<fieldset class="tq">
      <legend><span class="tq-num">${q.num}</span>${legend}</legend>
      ${q.options
        .map(
          (o, k) => `<label class="tq-opt">
            <input type="radio" name="${q.id}" value="${LETTERS[k]}" ${run.answers[q.id] === LETTERS[k] ? "checked" : ""} />
            <span class="tq-letter">${LETTERS[k]}</span><span>${esc(o)}</span>
          </label>`
        )
        .join("")}
    </fieldset>`;
  }

  function wordsHtml(st) {
    let k = 0;
    const text = esc(st.item.text).replace(/([A-Za-z]*)\{([^}]+)\}/g, (_, pre, missing) => {
      const q = st.qs[k++];
      return `${pre}<input class="tw-blank" data-qid="${q.id}" maxlength="${missing.length}" style="width:${missing.length * 1.25 + 0.8}ch"
        value="${esc(run.answers[q.id] || "")}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="${q.num}" />`;
    });
    return `<div class="t-single"><h3>${esc(st.item.heading)}</h3><p class="t-words">${text}</p>
      <p class="muted">${esc(t("toeflWordsHint"))}</p></div>`;
  }

  const transcriptHtml = (lines) =>
    lines.map(([speaker, text]) => `<p><b>${esc(speaker)}:</b> ${esc(text)}</p>`).join("");

  const scriptOf = (st) => (st.kind === "response" ? [[st.item.speaker, st.item.prompt]] : st.item.script);

  function listeningHtml(st) {
    const heard = run.heard[run.index] || !canSpeak;
    return `<div class="t-single">
      <h3>${esc(st.kind === "response" ? t("toeflChooseResponse") : st.item.heading)}</h3>
      <div class="t-audio">
        <button type="button" class="btn primary" data-play>${esc(heard ? t("toeflReplay") : t("toeflPlay"))}</button>
        <span class="t-audio-status muted">${esc(canSpeak ? (heard ? "" : t("toeflListenFirst")) : t("toeflNoAudio"))}</span>
      </div>
      ${canSpeak ? "" : `<div class="t-transcript">${transcriptHtml(scriptOf(st))}</div>`}
      <div class="t-questions" ${heard ? "" : "hidden"}>${st.qs.map(mcHtml).join("")}</div>
    </div>`;
  }

  function buildHtml(st) {
    const q = st.qs[0];
    const placed = run.answers[q.id] || [];
    let slot = 0;
    const sentence = st.item.template
      .map((part) => {
        if (part !== "_") return `<span class="tb-fixed">${esc(part)}</span>`;
        const j = slot++;
        const chip = placed[j];
        return chip == null
          ? `<button type="button" class="tb-slot" data-slot="${j}" aria-label="${j + 1}"></button>`
          : `<button type="button" class="tb-slot filled" data-slot="${j}">${esc(st.item.words[chip])}</button>`;
      })
      .join("");
    const bank = st.item.words
      .map((w, c) => (placed.includes(c) ? "" : `<button type="button" class="tb-chip" data-chip="${c}">${esc(w)}</button>`))
      .join("");
    return `<div class="t-single">
      <h3>${esc(t("toeflBuildTitle"))}</h3>
      <p class="t-context">${esc(st.item.context)}</p>
      <div class="tb-sentence">${sentence}</div>
      <div class="tb-bank">${bank}</div>
      <p class="muted">${esc(t("toeflBuildHint"))}</p>
    </div>`;
  }

  const wordCount = (s) => (s.trim().match(/\S+/g) || []).length;

  function emailHtml(st) {
    const e = st.item;
    return `<div class="t-split">
      <div class="t-task">
        <h3>${esc(t("toeflEmail"))}</h3>
        <p>${esc(e.situation)}</p>
        <p>${esc(e.instruction)}</p>
        <ul>${e.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>
        <p>${esc(t("toeflWriteMuch"))}</p>
      </div>
      <div class="t-mail">
        <div class="t-mail-head"><div><span>${esc(t("toeflEmailTo"))}:</span>${esc(e.to)}</div><div><span>${esc(t("toeflEmailSubject"))}:</span>${esc(e.subject)}</div></div>
        <textarea data-text="email" spellcheck="false">${esc(run.texts.email || "")}</textarea>
        <div class="t-wc">${esc(t("toeflWords", { n: wordCount(run.texts.email || "") }))}</div>
      </div>
    </div>`;
  }

  function discussionHtml(st) {
    const d = st.item;
    return `<div class="t-split">
      <div class="t-task">
        <h3>${esc(t("toeflDiscussion"))}</h3>
        <p>${esc(d.intro)}</p>
        <ul>${d.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>
        <p class="muted">${esc(t("toeflMinWords", { n: d.minWords }))}</p>
        <div class="t-post-q"><b>${esc(t("toeflProfessor"))}</b><p>${esc(d.professor)}</p></div>
        ${d.students.map((s, i) => `<div class="t-post-a"><b>${esc(t("toeflStudent", { n: i + 1 }))}</b><p>${esc(s)}</p></div>`).join("")}
      </div>
      <div class="t-mail">
        <textarea data-text="discussion" spellcheck="false">${esc(run.texts.discussion || "")}</textarea>
        <div class="t-wc">${esc(t("toeflWords", { n: wordCount(run.texts.discussion || "") }))}</div>
      </div>
    </div>`;
  }

  function speakingHtml(st) {
    const url = run.recordings[run.index];
    const title = st.kind === "repeat" ? t("toeflRepeat") : t("toeflInterview");
    return `<div class="t-single">
      <p class="t-context">${esc(st.part.context)}</p>
      <h3>${esc(title)} · ${st.n + 1}/${st.of}</h3>
      <div class="t-audio">
        <button type="button" class="btn" data-play>${esc(t("toeflPlay"))}</button>
        <span class="t-audio-status muted">${esc(canSpeak ? "" : t("toeflNoAudio"))}</span>
      </div>
      ${canSpeak ? "" : `<div class="t-transcript"><p>${esc(st.line)}</p></div>`}
      <div class="t-rec">
        <button type="button" class="btn primary" data-rec>${esc(t("toeflRecord"))}</button>
        <span class="t-rec-status muted">${esc(t("toeflRecordHint", { s: st.seconds }))}</span>
      </div>
      <div class="t-playback" ${url ? "" : "hidden"}>
        <span class="muted">${esc(t("toeflYourRecording"))}</span>
        <audio controls src="${url ? esc(url) : ""}"></audio>
      </div>
      <details class="t-reveal"><summary>${esc(t("toeflShowText"))}</summary><p>${esc(st.line)}</p></details>
    </div>`;
  }

  function breakHtml(st) {
    return `<div class="t-single t-break">
      <h3>${esc(t("toeflModuleDone", { n: st.module + 1 }))}</h3>
      <p>${esc(t("toeflModuleDoneText", { n: st.module + 1 }))}</p>
    </div>`;
  }

  function renderStep() {
    const st = step();
    let html;
    switch (st.kind) {
      case "words": html = wordsHtml(st); break;
      case "mc": html = `<div class="t-split t-reading"><div class="t-passage"><h3>${esc(st.item.heading)}</h3>${docHtml(st.item.doc)}</div><div class="t-questions">${st.qs.map(mcHtml).join("")}</div></div>`; break;
      case "response":
      case "talk": html = listeningHtml(st); break;
      case "break": html = breakHtml(st); break;
      case "build": html = buildHtml(st); break;
      case "email": html = emailHtml(st); break;
      case "discussion": html = discussionHtml(st); break;
      default: html = speakingHtml(st);
    }
    stage.innerHTML = html;
    stage.scrollTop = 0;
    if ((st.kind === "email" || st.kind === "discussion") && !run.deadlines[run.index]) {
      run.deadlines[run.index] = Date.now() + st.item.minutes * 60000;
    }
    updateBar();
    if (st.kind === "response" || st.kind === "talk") {
      if (canSpeak && !run.heard[run.index]) playListening(st);
    } else if (st.kind === "repeat" || st.kind === "interview") {
      if (!run.recordings[run.index]) playSpeaking(st);
    } else {
      const first = stage.querySelector(".tw-blank, textarea");
      if (first) first.focus();
    }
  }

  function setAudioStatus(text, playing) {
    const status = stage.querySelector(".t-audio-status");
    const btn = stage.querySelector("[data-play]");
    if (status) status.textContent = text;
    if (btn) btn.disabled = !!playing;
  }

  function playListening(st) {
    const index = run.index;
    setAudioStatus(t("toeflPlaying"), true);
    speak(scriptOf(st), st.item.voices)
      .then(() => {
        if (!run || run.index !== index) return;
        run.heard[index] = true;
        setAudioStatus("", false);
        stage.querySelector("[data-play]").textContent = t("toeflReplay");
        stage.querySelector(".t-questions").hidden = false;
      })
      .catch(() => run && run.index === index && setAudioStatus("", false));
  }

  function playSpeaking(st) {
    if (!canSpeak) return;
    const index = run.index;
    setAudioStatus(t("toeflPlaying"), true);
    speak([[st.part.speaker, st.line]], { [st.part.speaker]: st.part.speaker === "Woman" ? "female" : "male" })
      .then(() => {
        if (!run || run.index !== index) return;
        setAudioStatus("", false);
        startRecording();
      })
      .catch(() => run && run.index === index && setAudioStatus("", false));
  }

  // ───────── Recording ─────────

  async function startRecording() {
    const st = step();
    const index = run.index;
    const status = stage.querySelector(".t-rec-status");
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
      if (status) status.textContent = t("toeflMicError");
      return;
    }
    try {
      if (!run.stream) run.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      if (status) status.textContent = t("toeflMicError");
      return;
    }
    if (!run || run.index !== index || run.recorder) return;
    stopAudio();
    const chunks = [];
    const rec = new MediaRecorder(run.stream);
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = () => {
      if (!run) return;
      if (run.recordings[index]) URL.revokeObjectURL(run.recordings[index]);
      const url = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType || "audio/webm" }));
      run.recordings[index] = url;
      if (run.index === index && !run.finished) {
        const box = stage.querySelector(".t-playback");
        box.querySelector("audio").src = url;
        box.hidden = false;
        stage.querySelector(".t-reveal").open = st.kind === "repeat";
      }
    };
    rec.start();
    run.recorder = { rec, end: Date.now() + st.seconds * 1000 };
    const btn = stage.querySelector("[data-rec]");
    btn.textContent = t("toeflStop");
    btn.classList.add("recording");
    tick();
  }

  function stopRecording() {
    if (!run || !run.recorder) return;
    const { rec } = run.recorder;
    run.recorder = null;
    if (rec.state !== "inactive") rec.stop();
    const btn = stage.querySelector("[data-rec]");
    if (btn) {
      btn.textContent = t("toeflRecordAgain");
      btn.classList.remove("recording");
    }
    const status = stage.querySelector(".t-rec-status");
    if (status) status.textContent = "";
  }

  // ───────── Stage events ─────────

  stage.addEventListener("change", (e) => {
    if (run && e.target.type === "radio") run.answers[e.target.name] = e.target.value;
  });

  stage.addEventListener("input", (e) => {
    if (!run) return;
    const el = e.target;
    if (el.classList.contains("tw-blank")) {
      run.answers[el.dataset.qid] = el.value;
      if (el.value.length >= el.maxLength) {
        const blanks = [...stage.querySelectorAll(".tw-blank")];
        const nextBlank = blanks[blanks.indexOf(el) + 1];
        if (nextBlank) nextBlank.focus();
      }
    } else if (el.dataset.text) {
      run.texts[el.dataset.text] = el.value;
      stage.querySelector(".t-wc").textContent = t("toeflWords", { n: wordCount(el.value) });
    }
  });

  stage.addEventListener("keydown", (e) => {
    const el = e.target;
    if (!el.classList || !el.classList.contains("tw-blank") || e.key !== "Backspace" || el.value) return;
    const blanks = [...stage.querySelectorAll(".tw-blank")];
    const prev = blanks[blanks.indexOf(el) - 1];
    if (prev) {
      e.preventDefault();
      prev.focus();
    }
  });

  stage.addEventListener("click", (e) => {
    if (!run) return;
    const st = run.finished ? null : step();
    if (e.target.closest("[data-play]") && st) {
      if (st.kind === "response" || st.kind === "talk") playListening(st);
      else playSpeaking(st);
      return;
    }
    if (e.target.closest("[data-rec]")) {
      if (run.recorder) stopRecording();
      else startRecording();
      return;
    }
    if (e.target.closest("[data-copy]")) {
      const text = run.texts[e.target.closest("[data-copy]").dataset.copy] || "";
      navigator.clipboard.writeText(text).then(() => toast(t("toeflCopied")), () => toast(t("toeflCopyFailed")));
      return;
    }
    if (e.target.closest("[data-retry]")) {
      const { test, section } = run;
      cleanup();
      startRun(test.id, section);
      return;
    }
    if (e.target.closest("[data-results-close]")) return exitRun(true);
    if (!st || st.kind !== "build") return;
    const q = st.qs[0];
    const slots = st.item.template.filter((p) => p === "_").length;
    const placed = run.answers[q.id] || Array(slots).fill(null);
    const chip = e.target.closest("[data-chip]");
    const slot = e.target.closest("[data-slot]");
    if (chip) {
      const free = placed.indexOf(null);
      if (free === -1) return;
      placed[free] = Number(chip.dataset.chip);
    } else if (slot) {
      placed[Number(slot.dataset.slot)] = null;
    } else return;
    run.answers[q.id] = placed;
    renderStep();
  });

  // ───────── Scoring + results ─────────

  const norm = (s) => String(s || "").trim().toLowerCase();

  function userAnswer(q) {
    const a = run.answers[q.id];
    if (q.kind === "build") {
      const words = (a || []).map((c) => (c == null ? "…" : q.item.words[c]));
      let j = 0;
      return a && a.some((c) => c != null)
        ? q.item.template.map((p) => (p === "_" ? words[j++] || "…" : p)).join(" ").replace(/\s+([?.!])/g, "$1")
        : "";
    }
    if (q.kind === "letters") return a ? q.pre + a : "";
    return a ? `${a}. ${q.options[LETTERS.indexOf(a)]}` : "";
  }

  function correctAnswer(q) {
    if (q.kind === "build") return q.item.sentence;
    if (q.kind === "letters") return q.pre + q.answer;
    return `${q.answer}. ${q.options[LETTERS.indexOf(q.answer)]}`;
  }

  function isCorrect(q) {
    const a = run.answers[q.id];
    if (q.kind === "build") return !!a && a.length === q.answer.length && a.every((c, j) => c != null && norm(q.item.words[c]) === norm(q.answer[j]));
    if (q.kind === "letters") return norm(a) === norm(q.answer);
    return a === q.answer;
  }

  function finish() {
    stopAudio();
    stopRecording();
    run.finished = true;
    const qs = run.questions;
    const correct = qs.length ? qs.filter(isCorrect).length : null;
    data.attempts.push({
      id: uid(),
      date: today(),
      test: run.test.id,
      title: run.test.title,
      section: run.section,
      correct,
      total: qs.length || null,
    });
    save();
    renderResults(correct);
  }

  function reviewTable(qs) {
    return `<div class="table-wrap"><table class="scores t-review">
      <thead><tr><th>#</th><th>${esc(t("toeflQuestionCol"))}</th><th>${esc(t("toeflYour"))}</th><th>${esc(t("toeflAnswer"))}</th><th></th></tr></thead>
      <tbody>${qs
        .map((q) => {
          const ok = isCorrect(q);
          const question = q.kind === "letters" ? t("toeflCompleteWord") : q.hideQ ? `${q.speaker}: “${q.q}”` : q.q;
          return `<tr class="${ok ? "ok" : "bad"}">
            <td class="num">${q.num}</td>
            <td>${esc(question)}</td>
            <td>${esc(userAnswer(q) || t("toeflNoAnswer"))}</td>
            <td>${ok ? "" : esc(correctAnswer(q))}</td>
            <td class="num">${ok ? "✓" : "✗"}</td>
          </tr>`;
        })
        .join("")}</tbody>
    </table></div>`;
  }

  function writtenTaskHtml(kind, task) {
    const text = run.texts[kind] || "";
    return `<section class="t-result-block">
      <h3>${esc(t(kind === "email" ? "toeflEmail" : "toeflDiscussion"))} · ${esc(t("toeflWords", { n: wordCount(text) }))}</h3>
      <div class="t-written">${text ? esc(text).replace(/\n/g, "<br>") : `<span class="muted">${esc(t("toeflNoAnswer"))}</span>`}</div>
      <p class="muted">${esc(t("toeflSelfCheck"))}</p>
      <ul class="t-checklist">${task.bullets.map((b) => `<li><label><input type="checkbox" /> ${esc(b)}</label></li>`).join("")}
        ${task.minWords ? `<li><label><input type="checkbox" ${wordCount(text) >= task.minWords ? "checked" : ""} /> ${esc(t("toeflMinWords", { n: task.minWords }))}</label></li>` : ""}</ul>
      ${text ? `<button type="button" class="btn small" data-copy="${kind}">${esc(t("toeflCopy"))}</button>` : ""}
    </section>`;
  }

  function renderResults(correct) {
    const qs = run.questions;
    let html = `<div class="t-single t-results"><h2>${ICON[run.section]} ${esc(t(run.section))} · ${esc(t("toeflResultsShort"))}</h2>`;
    if (qs.length) {
      const modules = [...new Set(qs.map((q) => q.module))];
      const label = run.section === "writing" ? t("toeflBuild") : null;
      html += `<div class="t-score">
        <span class="t-score-big">${correct} / ${qs.length}</span>
        <span class="t-score-pct">${Math.round((correct / qs.length) * 100)}% ${esc(t("toeflCorrect"))}${label ? ` · ${esc(label)}` : ""}</span>
        ${modules.length > 1 ? `<span class="muted">${modules
          .map((m) => {
            const mq = qs.filter((q) => q.module === m);
            return `${esc(t("toeflModule", { n: m + 1 }))}: ${mq.filter(isCorrect).length}/${mq.length}`;
          })
          .join(" · ")}</span>` : ""}
      </div>`;
    }
    html += `<p class="muted">${esc(t("toeflSavedNote"))}${run.section === "writing" || run.section === "speaking" ? ` ${esc(t("toeflSelfScoreNote"))}` : ""}</p>`;

    if (run.section === "writing") {
      html += writtenTaskHtml("email", run.test.writing.email) + writtenTaskHtml("discussion", run.test.writing.discussion);
    }
    if (run.section === "speaking") {
      html += `<section class="t-result-block">${run.steps
        .map((st, i) => {
          const url = run.recordings[i];
          return `<div class="t-rec-review">
            <b>${esc(st.kind === "repeat" ? t("toeflRepeat") : t("toeflInterview"))} ${st.n + 1}</b>
            <p>${esc(st.line)}</p>
            ${url ? `<audio controls src="${esc(url)}"></audio>` : `<span class="muted">${esc(t("toeflNoRecording"))}</span>`}
          </div>`;
        })
        .join("")}</section>`;
    }
    if (qs.length) html += `<section class="t-result-block"><h3>${esc(t("toeflReview"))}</h3>${reviewTable(qs)}</section>`;
    if (run.section === "listening") {
      html += `<section class="t-result-block"><h3>${esc(t("toeflTranscripts"))}</h3>${run.steps
        .filter((st) => st.kind === "response" || st.kind === "talk")
        .map((st) => {
          const nums = st.qs.map((q) => q.num);
          const range = nums.length > 1 ? `${nums[0]}–${nums[nums.length - 1]}` : nums[0];
          return `<details class="t-transcript-item"><summary>${esc(t("toeflModule", { n: st.module + 1 }))} · ${esc(t("toeflQuestionsN", { n: range }))}</summary>${transcriptHtml(scriptOf(st))}</details>`;
        })
        .join("")}</section>`;
    }
    html += `<div class="t-result-actions">
      <button type="button" class="btn" data-retry>${esc(t("toeflRetry"))}</button>
      <button type="button" class="btn primary" data-results-close>${esc(t("toeflBackToToefl"))}</button>
    </div></div>`;
    stage.innerHTML = html;
    stage.scrollTop = 0;
    updateBar();
  }

  // ───────── Public API ─────────

  function render() {
    renderTest();
    renderHistory();
    renderResources();
    updateBar();
  }

  function openDialog() {
    render();
    $("#toefl-dialog").showModal();
    $("#toefl-dialog").scrollTop = 0;
  }

  loadTests();

  return {
    render,
    open: openDialog,
    exportData: () => data,
    importData(d) {
      data = sanitize(d || {});
      save();
    },
  };
}
