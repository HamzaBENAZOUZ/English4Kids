import { DAYS, PLAN, personalize, NAMES } from "./content.js";
import { ARCADE } from "./arcade.js";
import { STORIES } from "./stories.js";
import { emojiFor, qEmoji } from "./emoji.js";
import * as PH from "./phoneme.js";
import * as S from "./speech.js";
import * as DB from "./db.js";
import * as FX from "./fx.js";

const $app = document.getElementById("app");
// Version de l'app web : à changer en même temps que version.json à chaque mise en ligne.
const WEB_VERSION = "2026.12.25-1";
const SITE_TITLE = document.title;
const APK_RELEASE_API = "https://api.github.com/repos/HamzaBENAZOUZ/English4Kids/releases/tags/apk-latest";
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const dayOf = n => DAYS[n - 1];

// ---------- Noms personnalisables (stockés sur l'appareil) ----------
function customNames() { try { return JSON.parse(localStorage.getItem("e4k_names")) || {}; } catch { return {}; } }
function fighterName() { return customNames().fighter || DB.playerName(); }
function bossName(d) { return customNames()["boss" + d.day] || d.boss.name; }
// Photos personnalisées (chargées au démarrage) : clé "fighter" ou "boss1".."boss8"
const PHOTOS = {};
async function loadPhotos() {
  for (const k of ["logo", "fighter", ...DAYS.map(d => "boss" + d.day)]) {
    const b = await FX.getPhoto(k);
    if (PHOTOS[k]) URL.revokeObjectURL(PHOTOS[k]);
    if (b) PHOTOS[k] = URL.createObjectURL(b); else delete PHOTOS[k];
  }
}
const SLOTS = () => ["fighter", ...DAYS.map(d => "boss" + d.day)];
const blobToDataUrl = b => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });
async function pushFighter(slot, photoAction) {
  const c = customNames();
  if (photoAction === "set") { const b = await FX.getPhoto(slot); return DB.setFighter(slot, c[slot], c["emoji_" + slot], b ? await blobToDataUrl(b) : null, true); }
  if (photoAction === "delete") return DB.setFighter(slot, c[slot], c["emoji_" + slot], null, true);
  return DB.setFighter(slot, c[slot], c["emoji_" + slot]);
}
// Synchronise avec la base : envoie d'abord ce qui n'existe que sur cet appareil, puis récupère la version de la base.
async function syncFighters() {
  if (!DB.playerKey()) return;
  if (!localStorage.getItem("e4k_fighters_synced")) {
    const known = await DB.getFighters(); if (!known) return;
    for (const slot of SLOTS()) {
      if (known.some(r => r.slot === slot)) continue; // la version de la base est prioritaire
      const c = customNames();
      if (c[slot] || c["emoji_" + slot] || PHOTOS[slot]) await pushFighter(slot, PHOTOS[slot] ? "set" : null);
    }
  }
  const rows = await DB.getFighters(); if (!rows) return;
  localStorage.setItem("e4k_fighters_synced", "1");
  const c = customNames();
  for (const r of rows) {
    if (r.name) c[r.slot] = r.name; else delete c[r.slot];
    if (r.emoji) c["emoji_" + r.slot] = r.emoji; else delete c["emoji_" + r.slot];
    if (r.photo) { const b = await (await fetch(r.photo)).blob(); await FX.savePhoto(r.slot, b); }
    else await FX.deletePhoto(r.slot);
  }
  localStorage.setItem("e4k_names", JSON.stringify(c));
  await loadPhotos();
}
// Titre et logo de l'accueil, modifiables dans Parents → Accueil
const homeTitle = () => localStorage.getItem("e4k_title") || "";
function logoHtml(id) {
  const t = homeTitle();
  if (PHOTOS.logo) return `<h1 class="logo has-img"${id ? ` id="${id}" title="Check for updates"` : ""}><img src="${PHOTOS.logo}" alt="${esc(t || "English Fighter")}"></h1>${t ? `<p class="home-title">${esc(t)}</p>` : ""}`;
  const words = (t || "ENGLISH FIGHTER").toUpperCase().split(/\s+/);
  const half = Math.ceil(words.length / 2);
  return `<h1 class="logo"${id ? ` id="${id}" title="Check for updates"` : ""}>${esc(words.slice(0, half).join(" "))}${words.length > 1 ? "<br>" + esc(words.slice(half).join(" ")) : ""}</h1>`;
}
async function syncSettings() {
  const r = await DB.getSettings(); if (!r) return;
  if (r.title) localStorage.setItem("e4k_title", r.title); else localStorage.removeItem("e4k_title");
  if (r.logo) await FX.savePhoto("logo", await (await fetch(r.logo)).blob()); else await FX.deletePhoto("logo");
  await loadPhotos();
}
function avatar(key, emoji) {
  if (PHOTOS[key]) return `<img class="avatar" src="${PHOTOS[key]}" alt="">`;
  return esc(customNames()["emoji_" + key] || emoji);
}

// ---------- Score d'un stage ----------
const GROUPS = [
  { id: "word", label: "Sound training" }, { id: "ear", label: "Ear battle" }, { id: "pair", label: "Mouth battle" },
  { id: "speak", label: "Speak attack" }, { id: "listen", label: "Listening" }, { id: "read", label: "Reading" },
  { id: "story", label: "Arcade story" }, { id: "aloud", label: "Read aloud" }, { id: "puzzle", label: "Gaps & puzzles" }, { id: "boss", label: "Boss challenge" }
];
function groupItems(d, g) {
  switch (g) {
    case "word": return d.sound.words.map(w => ["word", w]);
    case "ear": return d.sound.pairs.map(p => ["ear", p.join("/")]);
    case "pair": return d.sound.pairs.flatMap(p => [["pair", p[0]], ["pair", p[1]]]);
    case "speak": return d.sentences.map(s => ["speak", s]);
    case "listen": return d.listening.questions.map((q, i) => ["listen", "q" + i]);
    case "read": return [...d.reading.questions.map((q, i) => ["read", "q" + i]), ...spellItems(d).map(x => ["spell", x.w])];
    case "story": return arcadeOf(d).questions.map((q, i) => ["story", "q" + i]);
    case "aloud": return aloudSentences(d).map(s => ["aloud", s]);
    case "puzzle": return [...storyGaps(d).map((q, i) => ["sgap", "q" + i]), ...fillItems(d).map(x => ["fill", x.s]), ...d.sentences.map(s => ["order", s]), ...dictItems(d).map(s => ["dict", s])];
    case "boss": return [["twister", d.sound.twister], ["challenge", "mission"]];
  }
}
function groupScore(d, g) {
  const items = groupItems(d, g);
  const sum = items.reduce((a, [act, it]) => a + (DB.best(d.day, act, it) || 0), 0);
  return Math.round(sum / items.length);
}
function stageScore(d) { return Math.round(GROUPS.reduce((a, g) => a + groupScore(d, g.id), 0) / GROUPS.length); }
const KO_AT = 70;

// ---------- Retour visuel et combo ----------
let combo = 0;
// ---- Pièces 🪙 et trophées : récompenses gardées sur l'appareil et sauvegardées dans la base
const coins = DB.coins;
function addCoins(n, el) {
  DB.earnCoins(n);
  const r = el ? el.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
  FX.coinPop(r.left + r.width / 2, r.top, n);
  document.querySelectorAll(".coins-n").forEach(e => e.textContent = coins());
}
const trophies = DB.trophies;
function addTrophy(key, title, sub) {
  if (!DB.earnTrophy(key)) return false;
  FX.trophy(title, sub); addCoins(30); return true;
}
const PRAISE = ["AWESOME! 🤩", "SUPER! 💪", "BRILLIANT! 🌟", "WELL DONE! 👏", "AMAZING! 🔥", "YES! 🎯", "FANTASTIC! 🚀", "GREAT JOB! 🙌"];
const praise = () => PRAISE[Math.floor(Math.random() * PRAISE.length)];
function hit(score) {
  // Indulgent : on récompense l'effort de parler, jamais de message « raté ».
  const label = score >= 80 ? praise() : score >= 55 ? "GREAT! 👍" : score >= 30 ? "GOOD TRY! 🙂" : "KEEP GOING! 💪";
  if (score >= 55) combo++; else combo = 0;
  if (current && combo > 0 && combo % 3 === 0) {
    // Coup spécial du stage : tous les 3 coups réussis d'affilée
    FX.special(current.special);
    document.querySelector(".fighter.player")?.classList.remove("lunge"); void document.body.offsetWidth;
    document.querySelector(".fighter.player")?.classList.add("lunge");
  } else FX.flash(label, "good", combo >= 2 ? `${combo} HIT COMBO!` : "");
  if (!hit.noCoin) addCoins(score >= 80 ? 5 : score >= 55 ? 3 : 1);
  if (score >= 30) { FX.sfx("hit"); document.querySelector(".boss-sprite")?.classList.remove("hurt"); void document.body.offsetWidth; document.querySelector(".boss-sprite")?.classList.add("hurt"); }
  else FX.sfx("miss");
  updateHud();
}
function starStr(n) { return "★".repeat(n) + "☆".repeat(3 - n); }

// ---------- HUD (barres de vie) ----------
let current = null; // jour en cours
function hud(d) {
  const hp = Math.max(0, 100 - Math.round(stageScore(d) * 100 / KO_AT));
  return `<div class="hud">
    <div class="hud-side"><div class="hud-name">${esc(fighterName())}</div><div class="bar you"><i style="width:100%"></i></div></div>
    <div class="hud-mid">STAGE<br><b>${d.day}</b><span class="hud-coins">🪙 <span class="coins-n">${coins()}</span></span></div>
    <div class="hud-side right"><div class="hud-name">${esc(bossName(d))}</div><div class="bar boss"><i id="bossbar" style="width:${hp}%"></i></div></div>
  </div>`;
}
function updateHud() {
  if (!current) return;
  const hp = Math.max(0, 100 - Math.round(stageScore(current) * 100 / KO_AT));
  const b = document.getElementById("bossbar"); if (b) b.style.width = hp + "%";
}

// ---------- Minuteur de bloc ----------
let timerInt = null;
function timerHtml(min) { return `<button class="timer" data-min="${min}">⏱ ${String(min).padStart(2, "0")}:00</button>`; }
function bindTimer(root) {
  clearInterval(timerInt);
  const t = root.querySelector(".timer"); if (!t) return;
  let left = +t.dataset.min * 60, running = false;
  t.onclick = () => {
    running = !running; t.classList.toggle("on", running);
    clearInterval(timerInt);
    if (running) timerInt = setInterval(() => {
      left--; t.textContent = `⏱ ${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;
      if (left <= 0) { clearInterval(timerInt); t.classList.add("done"); t.textContent = "⏱ TIME!"; FX.sfx("bell"); }
    }, 1000);
  };
}

// ---------- Vérification de la prononciation ----------
// Mode expert (modèle open source dans le téléphone) si activé et chargé, sinon reconnaissance vocale de Chrome.
async function check(text, trap, isWord, out) {
  FX.sfx("ready");
  try {
    if (PH.enabled() && PH.ready()) {
      out.textContent = "Listening… speak now!";
      const audio = await PH.capture();
      if (!audio) { out.textContent = "I didn't hear anything. Try again, louder!"; return null; }
      out.textContent = "🔬 Checking your sounds…";
      const ipa = await PH.recognize(audio);
      const r = PH.score(text, ipa, trap);
      out.innerHTML = `🔬 You: <b>/${esc(r.heard)}/</b><br>Target: /${esc(r.expected)}/ · ${r.score}%`
        + (r.trap ? `<br>That sounds like <b>${esc(trap)}</b>!` : "")
        + r.tips.map(t => `<div class="tip-line">💡 ${esc(t)}</div>`).join("");
      return { score: r.score, heard: "ipa:" + r.heard, words: isWord ? null : r.words };
    }
    out.textContent = "Listening… speak now!";
    const alts = await S.listen();
    if (!alts.length) { out.textContent = "I didn't hear anything. Try again, louder!"; return null; }
    if (isWord) {
      const r = S.scoreWord(text, trap, alts);
      out.innerHTML = `I heard: <b>${esc(r.heard)}</b>` + (r.trap ? ` — that's <b>${esc(trap)}</b>, not <b>${esc(text)}</b>!` : "");
      return { score: r.score, heard: r.heard, words: null };
    }
    const r = S.scoreSentence(text, alts, NAMES);
    const cheer = r.score >= 80 ? "🌟 Great reading!" : r.score >= 55 ? "👍 Very good! Polish the red words." : "💪 Good effort! Listen 🔊 and say the red words again.";
    out.innerHTML = `${cheer}<br><span class="hint">I heard: ${esc(r.heard)}</span>`;
    return { score: r.score, heard: r.heard, words: r.words };
  } catch (e) {
    const m = e && e.message;
    out.textContent = m === "not-allowed" || (e && e.name === "NotAllowedError") ? "Please allow the microphone (ask a parent)." :
      m === "network" ? "No internet: the speech check needs a connection." : "Oops, try again.";
    return null;
  }
}

// ---------- Composant : dire une phrase / un mot ----------
// 3 essais au plus par mot ou phrase, puis on passe au suivant (le meilleur score est gardé).
const MAX_TRIES = 3;
function triesLeft(card, btn, tries, score) {
  let tag = card.querySelector(".tries");
  if (!tag) { tag = document.createElement("span"); tag.className = "tries"; btn.after(tag); }
  if (tries < MAX_TRIES && score < 100) { tag.textContent = ` ${tries}/${MAX_TRIES}`; return; }
  btn.disabled = true; btn.classList.add("used");
  tag.textContent = score >= 100 && tries < MAX_TRIES ? " ✔" : ` ${MAX_TRIES}/${MAX_TRIES} ✔ Well done, next!`;
  const all = [...document.querySelectorAll(".card.speak, .sent")];
  const next = all.slice(all.indexOf(card) + 1).find(c => { const m = c.querySelector(".mic, .sread"); return m && !m.disabled; });
  if (next) setTimeout(() => next.scrollIntoView({ block: "center", behavior: "smooth" }), 900);
}
function speakCard({ text, day, activity, item, trap = null, small = false, showFr = "" }) {
  const id = "c" + Math.random().toString(36).slice(2);
  const b = DB.best(day, activity, item);
  const words = text.split(/\s+/).map(w => `<span class="w">${esc(w)}</span>`).join(" ");
  return `<div class="card speak ${small ? "small" : ""}" id="${id}" data-text="${esc(text)}" data-day="${day}" data-act="${activity}" data-item="${esc(item)}" data-trap="${esc(trap || "")}">
    <div class="say">${words}</div>${showFr ? `<div class="fr help">${esc(showFr)}</div>` : ""}
    <div class="row">
      <button class="btn listen" title="Listen">🔊</button>
      <button class="btn slow" title="Slow">🐢</button>
      ${(S.canRecognize || PH.enabled()) ? `<button class="btn mic">${PH.enabled() ? "🔬" : "🎙️"} ${small ? "" : "SAY IT!"}</button>`
        : `<button class="btn ok">👍</button><button class="btn ko">🔁</button>`}
      <span class="stars">${b != null ? starStr(S.stars(b)) : ""}</span>
    </div>
    <div class="heard"></div>
  </div>`;
}
function bindSpeakCards(root) {
  root.querySelectorAll(".card.speak").forEach(card => {
    const text = card.dataset.text, day = +card.dataset.day, act = card.dataset.act, item = card.dataset.item, trap = card.dataset.trap;
    const isWord = act === "word" || act === "pair";
    const out = card.querySelector(".heard"), st = card.querySelector(".stars");
    card.querySelector(".listen").onclick = () => S.speak(text, 0.9);
    card.querySelector(".slow").onclick = () => S.speak(text, 0.55);
    const done = (score, heard, detail) => {
      DB.record(day, act, item, score, heard);
      const bb = Math.max(score, DB.best(day, act, item) || 0);
      st.textContent = starStr(S.stars(bb));
      hit(score);
      if (detail) card.querySelectorAll(".w").forEach((w, i) => { w.className = "w " + (detail[i]?.ok ? "ok" : "bad"); });
    };
    const mic = card.querySelector(".mic");
    let tries = 0;
    if (mic) mic.onclick = async () => {
      if (mic.classList.contains("rec") || tries >= MAX_TRIES) return;
      mic.classList.add("rec");
      const r = await check(text, trap || null, isWord, out);
      mic.classList.remove("rec");
      if (!r) return; // rien entendu : l'essai ne compte pas
      tries++;
      done(r.score, r.heard, r.words);
      triesLeft(card, mic, tries, r.score);
    };
    const ok = card.querySelector(".ok"), ko = card.querySelector(".ko");
    if (ok) { ok.onclick = () => { out.textContent = "Parent says: good!"; done(100, "parent"); }; ko.onclick = () => { out.textContent = "Parent says: try again"; done(40, "parent"); }; }
  });
}

// ---------- Composant : QCM ----------
// Indices automatiques : type de réponse attendu (d'après le mot interrogatif) et phrase du texte qui contient la réponse.
const HINTS = [
  [/^how old/i, "The answer is an age (a number).", "La réponse est un âge."],
  [/^how many|^how much/i, "The answer is a number or a quantity.", "La réponse est un nombre ou une quantité."],
  [/^where/i, "The answer is a place.", "La réponse est un lieu."],
  [/^when|what time|what day/i, "The answer is a time or a day.", "La réponse est un moment ou un jour."],
  [/^who/i, "The answer is a person or an animal.", "La réponse est une personne ou un animal."],
  [/^why/i, "Look for 'because'.", "Cherche « because » (parce que)."],
  [/^what .*(job|work)/i, "The answer is a job.", "La réponse est un métier."],
  [/^what/i, "The answer is a thing or an action.", "La réponse est une chose ou une action."]
];
const stem = w => w.toLowerCase().replace(/[^a-z0-9']/g, "").replace(/(ing|ed|es|s)$/, "");
function sourceSentence(text, q, answer) {
  if (!text) return "";
  const sents = text.match(/[^.!?]+[.!?]+/g) || [text];
  const key = new Set((answer + " " + q).split(/\s+/).map(stem).filter(w => w.length > 2 && !/^(the|and|what|who|where|when|how|does|did|his|her|they|this|that|with|from|are|was|she|for)$/.test(w)));
  const ans = new Set(answer.split(/\s+/).map(stem).filter(w => w.length > 1));
  let best = "", bestScore = 0;
  for (const s of sents) {
    const ws = s.split(/\s+/).map(stem);
    const score = ws.filter(w => ans.has(w)).length * 3 + ws.filter(w => key.has(w)).length;
    if (score > bestScore) { bestScore = score; best = s.trim(); }
  }
  return bestScore >= 2 ? best : "";
}
function quiz(qs, day, activity, readAloud = false, text = "") {
  return qs.map((q, i) => {
    const b = DB.best(day, activity, "q" + i);
    const h = q.hint ? [null, q.hint, q.hintFr] : HINTS.find(([re]) => re.test(q.q)) || [null, "Read the question again slowly.", "Relis la question lentement."];
    const src = q.src || sourceSentence(text, q.q, q.options[q.answer]);
    return `<div class="card quiz" data-day="${day}" data-act="${activity}" data-i="${i}" data-ans="${q.answer}"
      data-h1="${esc(h[1])}" data-h1fr="${esc(h[2])}" data-src="${esc(src)}"${q.src ? ` data-listen-only="1"` : ""}>
      <div class="q"><span class="q-emo">${qEmoji(q.q)}</span> <span class="q-txt">${i + 1}. ${esc(q.q)}</span> ${readAloud ? `<button class="mini qsay">🔊</button>` : ""} <span class="stars">${b != null ? starStr(S.stars(b)) : ""}</span></div>
      <div class="opts">${q.options.map((o, j) => `<button class="opt" data-j="${j}">${emojiFor(o) ? `<span class="o-emo">${emojiFor(o)}</span> ` : ""}<span class="o-txt">${esc(o)}</span></button>`).join("")}</div>
      <div class="qhint"></div>
    </div>`;
  }).join("");
}
// ---------- Arcade Story, textes à trous, mots en ordre, dictée ----------
// Découpe en phrases sans couper à l'intérieur d'une réplique entre apostrophes ('HELLO! HAPPY!').
// ---------- Round « Read Aloud » : l'enfant lit tout le texte de l'écoute, une phrase à la fois ----------
// Le but est qu'il parle beaucoup : chaque phrase doit être dite au moins une fois pour avancer, la notation est
// indulgente (2 étoiles dès 55 %), et on passe à la suivante après une bonne lecture ou au bout de 3 essais.
function aloudSentences(d) { return sentencesOf(d.listening.text); }
function readAloudBlock(d, n) {
  const ss = aloudSentences(d);
  return `<div class="card aloud" data-n="${n}">
      <h3>📣 ${esc(d.listening.title)}</h3>
      <div class="al-prog"><div class="al-bar"><i style="width:0%"></i></div><span class="al-count">0/${ss.length}</span></div>
      <div class="al-sent say"></div>
      <div class="row"><button class="btn al-listen">🔊</button><button class="btn al-slow">🐢</button>
        <button class="btn mic al-mic">🎙️ READ IT!</button></div>
      <div class="heard al-out"></div>
      <div class="row al-nav"><button class="mini al-prev">◀</button><span class="al-tries hint"></span><button class="mini al-next" disabled>NEXT ▶</button></div>
      <div class="fr help">Lis chaque phrase à voix haute avec 🎙️. Tu peux d'abord l'écouter avec 🔊. Tu as 3 essais par phrase ; après une bonne lecture, on passe tout seul à la suivante. Le but : lire TOUT le texte !</div>
    </div>
    <div class="card"><h3>THE WHOLE TEXT</h3><ol class="al-list">${ss.map((s, i) => `<li data-i="${i}"><span class="stxt">${esc(s)}</span> <span class="al-st"></span></li>`).join("")}</ol></div>`;
}
function bindReadAloud(root, n) {
  const box = root.querySelector(".card.aloud"); if (!box) return;
  const d = DAYS[n - 1], ss = aloudSentences(d);
  const st = ss.map(s => ({ tries: 0, best: DB.best(n, "aloud", s) }));
  const q = c => box.querySelector(c), out = q(".al-out"), mic = q(".al-mic"), nextB = q(".al-next");
  let i = Math.max(0, st.findIndex(x => x.best == null)); if (st.every(x => x.best != null)) i = 0;
  const spoken = () => st.filter(x => x.best != null).length;
  const paintList = () => root.querySelectorAll(".al-list li").forEach((li, k) => {
    li.classList.toggle("now", k === i); li.querySelector(".al-st").textContent = st[k].best != null ? starStr(S.stars(st[k].best)) : "";
  });
  const show = () => {
    const x = st[i];
    q(".al-sent").innerHTML = ss[i].split(/\s+/).map(w => `<span class="w">${esc(w)}</span>`).join(" ");
    q(".al-count").textContent = `${spoken()}/${ss.length}`;
    q(".al-bar i").style.width = Math.round(100 * spoken() / ss.length) + "%";
    q(".al-tries").textContent = `Sentence ${i + 1}/${ss.length}` + (x.tries ? ` · try ${x.tries}/${MAX_TRIES}` : "");
    mic.disabled = x.tries >= MAX_TRIES; mic.classList.toggle("used", mic.disabled);
    nextB.disabled = x.best == null || i >= ss.length - 1; q(".al-prev").disabled = i === 0;
    out.textContent = x.best != null ? `Best: ${starStr(S.stars(x.best))}` : "";
    paintList();
  };
  const go = k => { i = Math.max(0, Math.min(ss.length - 1, k)); show(); };
  q(".al-listen").onclick = () => S.speak(ss[i], 0.85);
  q(".al-slow").onclick = () => S.speak(ss[i], 0.55);
  q(".al-prev").onclick = () => go(i - 1);
  nextB.onclick = () => go(i + 1);
  root.querySelectorAll(".al-list li").forEach(li => li.onclick = () => go(+li.dataset.i));
  mic.onclick = async () => {
    const x = st[i], k = i;
    if (mic.classList.contains("rec") || x.tries >= MAX_TRIES) return;
    mic.classList.add("rec");
    const r = await check(ss[k], null, false, out);
    mic.classList.remove("rec");
    if (!r) return; // rien entendu : l'essai ne compte pas
    x.tries++; x.best = Math.max(x.best || 0, r.score);
    DB.record(n, "aloud", ss[k], r.score, r.heard); hit(r.score);
    if (r.words) q(".al-sent").querySelectorAll(".w").forEach((w, j) => { w.className = "w " + (r.words[j]?.ok ? "ok" : "bad"); });
    const all = spoken() === ss.length;
    const msg = out.innerHTML; show(); out.innerHTML = msg; // garde le message encourageant de check()
    if (all && !box.dataset.done) { box.dataset.done = "1"; addTrophy("aloud" + n, "📣 STORY READER", "You read the whole text aloud!"); }
    const finished = r.score >= 55 || x.tries >= MAX_TRIES;
    if (finished && k === i && k < ss.length - 1) setTimeout(() => { if (i === k) go(k + 1); }, 1800);
  };
  show();
}
function sentencesOf(t) {
  const out = []; let cur = "", inQ = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i], prev = t[i - 1] || " ", next = t[i + 1] || " ";
    cur += c;
    if (c === "'" && !(/[A-Za-z]/.test(prev) && /[A-Za-z]/.test(next))) inQ = !inQ;
    if (!inQ && /\s/.test(next) && /[.!?]'?$/.test(cur) && !/\.\.\.$/.test(cur) && !/^\s+[a-z]/.test(t.slice(i + 1))) { out.push(cur.trim()); cur = ""; }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
// Histoire du jour avec le nom du combattant, du boss et des amis.
function arcadeOf(d) {
  const a = ARCADE[d.day];
  const sub = t => t.replace(/\{P\}/g, fighterName()).replace(/\{B\}/g, bossName(d)).replace(/\{F(\d)\}/g, (m, k) => NAMES[+k - 1] || "");
  return { ...a, title: sub(a.title), text: sub(a.text), questions: a.questions.map(q => ({ ...q, q: sub(q.q), options: q.options.map(sub) })) };
}
// Trous dans l'histoire : la phrase où le mot apparaît, avec 3 choix (le bon + 2 autres mots de la liste).
function storyGaps(d) {
  const a = arcadeOf(d), sents = sentencesOf(a.text);
  return a.gaps.map((w, i) => {
    const re = new RegExp(`\\b${w}\\b`);
    const s = sents.find(x => re.test(x)) || w;
    const opts = [w, a.gaps[(i + 1) % a.gaps.length], a.gaps[(i + 3) % a.gaps.length]];
    const rot = i % 3, options = [...opts.slice(3 - rot), ...opts.slice(0, 3 - rot)];
    return { q: s.replace(re, "_____"), options, answer: options.indexOf(w), src: s,
      hint: "Listen to the sentence from the story 🔊", hintFr: "Écoute la phrase de l'histoire : le mot manquant est dedans." };
  });
}
// Phrases du jour à compléter au clavier : on cache le mot le plus long (jamais un prénom).
const NOT_GAP = new Set(["sam", "biscuit", "smith", "thomas", "hannah", "helen", "harry", "emma"]);
function fillItems(d) {
  return d.sentences.map(s => {
    const words = s.split(/\s+/).map(w => w.replace(/^[^A-Za-z']+|[^A-Za-z']+$/g, ""));
    const names = new Set(NAMES.map(x => x.toLowerCase()));
    let best = "";
    for (const w of words) if (w.length >= 3 && !NOT_GAP.has(w.toLowerCase()) && !names.has(w.toLowerCase()) && w.length > best.length) best = w;
    return { s, w: best, masked: s.replace(new RegExp(`\\b${best}\\b`), "_____") };
  }).filter(x => x.w);
}
// Dictée : 4 phrases courtes de l'histoire (sans prénom ni réplique).
function dictItems(d) {
  const sents = sentencesOf(ARCADE[d.day].text).filter(s => !/[{}'"]/.test(s.replace(/\b\w+'\w+\b/g, "")) && !/[{}]/.test(s)).filter(s => { const n = s.split(/\s+/).length; return n >= 4 && n <= 9; });
  if (sents.length <= 4) return sents;
  return [0, 1, 2, 3].map(i => sents[Math.floor(i * (sents.length - 1) / 3)]);
}
// Mélange stable (même ordre à chaque ouverture), jamais identique à l'original.
function shuffleStable(arr, seed) {
  const a = arr.map((x, i) => [x, i]); let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  for (let i = a.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = h % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  if (a.length > 1 && a.every(([x, i], k) => i === k)) a.push(a.shift());
  return a.map(([x]) => x);
}
const wordsOf = t => norm(t).replace(/[^a-z0-9' ]/g, " ").split(/\s+/).filter(Boolean);
function lcs(a, b) {
  const m = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) m[i][j] = a[i - 1] === b[j - 1] ? m[i - 1][j - 1] + 1 : Math.max(m[i - 1][j], m[i][j - 1]);
  return m[a.length][b.length];
}
function storyCard(a) {
  return `<div class="card reading arcade"><h3>📜 ${esc(a.title)}</h3>
    <div class="row"><button class="btn as-play">▶ READ TO ME</button> <button class="btn as-slow">🐢 SLOW</button> <button class="btn as-stop">⏹</button></div>
    <p class="hint">Follow the text with your eyes 👀. Tap a sentence to hear it again. 🎙️ = read it aloud yourself.</p>
    <div class="fr help">L'histoire se lit toute seule à l'ouverture : suis le texte des yeux (la phrase lue s'allume). Ensuite, relis chaque phrase à voix haute avec 🎙️.</div>
    ${sentencesOf(a.text).map(s => `<div class="sent"><span class="stxt">${esc(s)}</span>
      <button class="mini ssay">🔊</button>${(S.canRecognize || PH.enabled()) ? `<button class="mini sread" data-s="${esc(s)}">🎙️</button>` : ""}<span class="sres"></span></div>`).join("")}</div>`;
}
// Lecture automatique phrase par phrase, avec la phrase en cours surlignée.
function bindStoryReader(root) {
  const card = root.querySelector(".card.arcade"); if (!card) return;
  let run = 0;
  const stop = () => { run++; card.querySelectorAll(".sent.now").forEach(x => x.classList.remove("now")); };
  const go = async rate => {
    const me = ++run; S.stopSpeaking();
    for (const el of card.querySelectorAll(".sent")) {
      if (me !== run || !card.isConnected) return;
      card.querySelectorAll(".sent.now").forEach(x => x.classList.remove("now"));
      el.classList.add("now"); el.scrollIntoView({ block: "nearest", behavior: "smooth" });
      await S.speak(el.querySelector(".stxt").textContent, rate);
    }
    if (me === run) { stop(); FX.flash("YOUR TURN! 🎙️", "good"); }
  };
  card.querySelector(".as-play").onclick = () => go(0.85);
  card.querySelector(".as-slow").onclick = () => go(0.6);
  card.querySelector(".as-stop").onclick = () => { stop(); S.stopSpeaking(); };
  // Toucher une phrase ou un bouton 🔊/🎙️ arrête la lecture automatique.
  card.addEventListener("click", e => { if (e.target.closest(".stxt, .ssay, .sread")) stop(); }, true);
  setTimeout(() => { if (card.isConnected) go(0.85); }, 1300);
}
function fillBlock(d, n) {
  return fillItems(d).map((x, k) => {
    const b = DB.best(n, "fill", x.s);
    return `<div class="card fill" data-s="${esc(x.s)}" data-w="${esc(x.w)}">
      <div class="q"><span class="q-emo">🧩</span> <span class="q-txt">${k + 1}. ${esc(x.masked)}</span> <button class="mini fl-say">🔊</button> <span class="stars">${b != null ? starStr(S.stars(b)) : ""}</span></div>
      <div class="row"><input class="sp-full fl-in" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="missing word…"><button class="btn fl-ok">OK</button></div>
      <div class="qhint"></div></div>`;
  }).join("");
}
function bindFill(root, n) {
  root.querySelectorAll(".card.fill").forEach(c => {
    const s = c.dataset.s, w = c.dataset.w, inp = c.querySelector(".fl-in"), box = c.querySelector(".qhint");
    let tries = 0;
    c.querySelector(".fl-say").onclick = () => S.speak(s);
    const done = score => {
      DB.record(n, "fill", s, score, inp.value.trim());
      c.querySelector(".stars").textContent = starStr(S.stars(Math.max(score, DB.best(n, "fill", s) || 0)));
      hit.noCoin = true; hit(score); hit.noCoin = false;
      c.querySelector(".q-txt").textContent = c.querySelector(".q-txt").textContent.replace("_____", w);
      inp.readOnly = true; c.classList.add("solved");
    };
    const ok = () => {
      if (c.classList.contains("solved")) return;
      const v = norm(inp.value).replace(/[^a-z']/g, "");
      if (!v) { box.textContent = "✏️ Type the missing word first!"; inp.focus(); return; }
      tries++;
      if (v === norm(w).replace(/[^a-z']/g, "")) {
        inp.classList.add("ok"); const score = tries === 1 ? 100 : tries === 2 ? 60 : 30;
        addCoins(tries === 1 ? 10 : 5, inp); FX.confetti(innerWidth / 2, inp.getBoundingClientRect().top, tries === 1 ? 30 : 12);
        box.innerHTML = tries === 1 ? `🎉 <b>${praise()}</b> +10 🪙` : `👍 <b>Good!</b> +5 🪙`;
        S.speak(s); done(score);
      } else if (tries === 1) {
        FX.sfx("miss"); combo = 0;
        box.innerHTML = `💡 <b>Try again!</b> Listen 🔊 to the sentence. The word starts with <b>${esc(w[0])}</b> and has <b>${w.length}</b> letters: <b>${esc(w[0] + " _".repeat(w.length - 1))}</b><div class="fr help">Écoute la phrase : le mot commence par « ${esc(w[0])} » et a ${w.length} lettres.</div>`;
        S.speak(s, 0.7);
      } else if (tries === 2) {
        FX.sfx("miss");
        box.innerHTML = `💡 <b>Almost!</b> <b>${esc(w.slice(0, Math.ceil(w.length / 2)) + " _".repeat(w.length - Math.ceil(w.length / 2)))}</b> 🔊 Listen again.<div class="fr help">Voici la moitié du mot. Dernier essai !</div>`;
        S.speak(w, 0.6);
      } else {
        inp.value = w; inp.classList.add("shown");
        box.innerHTML = `✅ <b>The answer is: ${esc(w)}</b><div class="fr help">Pas grave ! Écris la phrase entière sur ta feuille.</div>`;
        S.speak(s); done(0);
      }
    };
    c.querySelector(".fl-ok").onclick = ok;
    inp.onkeydown = e => { if (e.key === "Enter") ok(); };
  });
}
function orderBlock(d, n) {
  return d.sentences.map((s, k) => {
    const b = DB.best(n, "order", s);
    return `<div class="card order" data-s="${esc(s)}">
      <div class="q"><span class="q-emo">🔀</span> <span class="q-txt">${k + 1}.</span> <button class="mini or-say">🔊</button> <span class="stars">${b != null ? starStr(S.stars(b)) : ""}</span></div>
      <div class="or-line"></div>
      <div class="or-bank">${shuffleStable(s.split(/\s+/), s).map(w => `<button class="or-w">${esc(w)}</button>`).join("")}</div>
      <div class="row"><button class="btn or-ok">CHECK ✔</button> <button class="btn or-reset">↺</button></div>
      <div class="qhint"></div></div>`;
  }).join("");
}
function bindOrder(root, n) {
  root.querySelectorAll(".card.order").forEach(c => {
    const s = c.dataset.s, line = c.querySelector(".or-line"), bank = c.querySelector(".or-bank"), box = c.querySelector(".qhint");
    let tries = 0;
    c.querySelector(".or-say").onclick = () => S.speak(s);
    c.addEventListener("click", e => {
      const w = e.target.closest(".or-w"); if (!w || c.classList.contains("solved")) return;
      (w.parentElement === bank ? line : bank).appendChild(w); FX.sfx("hit");
    });
    c.querySelector(".or-reset").onclick = () => { if (!c.classList.contains("solved")) line.querySelectorAll(".or-w").forEach(w => bank.appendChild(w)); };
    c.querySelector(".or-ok").onclick = () => {
      if (c.classList.contains("solved")) return;
      if (bank.children.length) { box.textContent = "✏️ Use all the words first!"; return; }
      tries++;
      const got = [...line.children].map(x => x.textContent).join(" ");
      if (got === s) {
        const score = tries === 1 ? 100 : tries === 2 ? 60 : 30;
        c.classList.add("solved"); line.classList.add("ok");
        DB.record(n, "order", s, score, got);
        c.querySelector(".stars").textContent = starStr(S.stars(Math.max(score, DB.best(n, "order", s) || 0)));
        hit.noCoin = true; hit(score); hit.noCoin = false; addCoins(tries === 1 ? 10 : 5, line);
        box.innerHTML = tries === 1 ? `🎉 <b>${praise()}</b> +10 🪙` : `👍 <b>Good!</b> +5 🪙`; S.speak(s);
      } else if (tries < 3) {
        FX.sfx("miss"); combo = 0;
        const right = [...line.children].findIndex((x, i) => x.textContent !== s.split(/\s+/)[i]);
        // Les mots bien placés au début restent, les autres retournent dans la réserve.
        [...line.children].slice(right).forEach(w => bank.appendChild(w));
        box.innerHTML = `💡 <b>Try again!</b> The first ${right} word${right > 1 ? "s are" : " is"} right. ${tries === 1 ? "Listen 🔊 to the sentence." : `Next word: <b>${esc(s.split(/\s+/)[right])}</b>`}<div class="fr help">${tries === 1 ? "Écoute la phrase pour trouver l'ordre." : "Je te donne le mot suivant."}</div>`;
        if (tries === 1) S.speak(s, 0.7);
      } else {
        c.classList.add("solved"); line.innerHTML = s.split(/\s+/).map(w => `<button class="or-w">${esc(w)}</button>`).join(""); bank.innerHTML = ""; line.classList.add("shown");
        DB.record(n, "order", s, 0, got); box.innerHTML = `✅ <b>${esc(s)}</b><div class="fr help">Voici la bonne phrase. Lis-la à voix haute 2 fois.</div>`; S.speak(s);
      }
    };
  });
}
function dictBlock(d, n) {
  return dictItems(d).map((s, k) => {
    const b = DB.best(n, "dict", s);
    return `<div class="card dict" data-s="${esc(s)}">
      <div class="q"><span class="q-emo">✍️</span> <span class="q-txt">${k + 1}.</span> <button class="btn dc-say">🔊 PLAY</button> <button class="btn dc-slow">🐢</button> <span class="stars">${b != null ? starStr(S.stars(b)) : ""}</span></div>
      <textarea class="sp-full dc-in" rows="2" autocomplete="off" autocapitalize="sentences" spellcheck="false" placeholder="write what you hear…"></textarea>
      <div class="row"><button class="btn dc-ok">CHECK ✔</button></div>
      <div class="qhint"></div></div>`;
  }).join("");
}
function bindDict(root, n) {
  root.querySelectorAll(".card.dict").forEach(c => {
    const s = c.dataset.s, inp = c.querySelector(".dc-in"), box = c.querySelector(".qhint");
    let tries = 0;
    c.querySelector(".dc-say").onclick = () => S.speak(s, 0.8);
    c.querySelector(".dc-slow").onclick = () => S.speak(s, 0.55);
    c.querySelector(".dc-ok").onclick = () => {
      if (c.classList.contains("solved")) return;
      if (!inp.value.trim()) { box.textContent = "✏️ Press PLAY and write the sentence first!"; return; }
      tries++;
      const t = wordsOf(s), g = wordsOf(inp.value), ok = lcs(t, g);
      const score = Math.round(100 * ok / Math.max(t.length, g.length));
      const gs = new Set(g);
      const diff = s.split(/\s+/).map(w => `<span class="w ${gs.has(wordsOf(w)[0]) ? "ok" : "bad"}">${esc(w)}</span>`).join(" ");
      if (score === 100 || tries >= 2) {
        c.classList.add("solved"); inp.readOnly = true;
        DB.record(n, "dict", s, score, inp.value.trim());
        c.querySelector(".stars").textContent = starStr(S.stars(Math.max(score, DB.best(n, "dict", s) || 0)));
        hit.noCoin = true; hit(score); hit.noCoin = false; if (score >= 70) addCoins(score === 100 ? 10 : 5, inp);
        box.innerHTML = `${score === 100 ? `🎉 <b>${praise()}</b> Perfect dictation!` : `✅ <b>${score}%</b> Here is the sentence:`}<div class="say">${diff}</div><div class="fr help">${score === 100 ? "Bravo, aucune faute !" : "Les mots en rouge sont à revoir : recopie-les sur ta feuille."}</div>`;
      } else {
        FX.sfx("miss"); combo = 0;
        box.innerHTML = `💡 <b>${ok}/${t.length} words right.</b> Listen again 🐢 and fix your sentence.<div class="fr help">Réécoute (bouton tortue) et corrige ta phrase. Attention à l'orthographe de chaque mot.</div>`;
        S.speak(s, 0.6);
      }
    };
  });
}
// ---------- Orthographe : lettres manquantes + mot entier ----------
const norm = t => String(t).toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, " ").trim();
function spellItems(d) {
  const gaps = d.sound.words.filter((w, i, a) => /[aeiou]/i.test(w.slice(1)) && a.indexOf(w) === i).slice(0, 5).map(w => ({ kind: "gap", w }));
  const full = d.reading.vocab.map(([en, fr]) => ({ kind: "full", w: en, fr }));
  return [...gaps, ...full];
}
// Lettres cachées : les voyelles (sauf la 1re lettre), au moins une, pas plus de la moitié.
function gapMask(w) {
  // Voyelles a e i o u (jamais la 1re lettre, jamais deux cases vides collées)
  const idx = [];
  [...w].forEach((ch, i) => { if (i > 0 && /[aeiou]/i.test(ch) && !idx.includes(i - 1)) idx.push(i); });
  return idx.length ? idx : [w.length - 1];
}
function spellBlock(d, n) {
  const items = spellItems(d);
  const card = (it, k) => {
    const b = DB.best(n, "spell", it.w), emo = emojiFor(it.w);
    const head = `<div class="q"><span class="q-emo">${emo || (it.kind === "gap" ? "🧩" : "✍️")}</span> <span class="q-txt">${k + 1}.</span>
      <button class="mini sp-say">🔊</button> <span class="stars">${b != null ? starStr(S.stars(b)) : ""}</span></div>`;
    let body;
    if (it.kind === "gap") {
      const mask = gapMask(it.w);
      body = `<div class="sp-word">${[...it.w].map((ch, i) => mask.includes(i)
        ? `<input class="sp-l" data-i="${i}" maxlength="1" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="text">`
        : `<span class="sp-c${ch === " " ? " sp-sp" : ""}">${esc(ch)}</span>`).join("")}</div>`;
    } else {
      body = `<p class="sp-fr">🇫🇷 <b>${esc(it.fr)}</b> → in English?</p>
        <input class="sp-full" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="type the word…">`;
    }
    return `<div class="card spell" data-kind="${it.kind}" data-w="${esc(it.w)}">${head}${body}
      <button class="btn sp-check">✔ CHECK</button><div class="qhint"></div></div>`;
  };
  const gaps = items.filter(x => x.kind === "gap"), full = items.filter(x => x.kind === "full");
  return `<h3 class="sec">✍️ SPELLING 1 · MISSING LETTERS <small>Listen 🔊 and fill in the missing letters.</small></h3>
    <div class="fr help">Écoute le mot et complète les lettres qui manquent.</div>
    <div class="sp-block">${gaps.map(card).join("")}</div>
    <h3 class="sec">✍️ SPELLING 2 · WRITE THE WORD <small>Write the English word.</small></h3>
    <div class="fr help">Écris le mot anglais en entier. Tu peux écouter 🔊 si tu bloques.</div>
    <div class="sp-block">${full.map((it, k) => card(it, k)).join("")}</div>`;
}
// Affiche un mot lettre par lettre ; show(ch, i) dit si la lettre est visible. Les mots restent groupés.
function spellPattern(t, show) {
  let i = -1;
  return `<div class="sp-pat">${t.split(" ").map(word => `<span class="sp-pw">${[...word].map(ch => { i++; return show(ch, i) ? `<b class="ok-t">${esc(ch)}</b>` : "<span>_</span>"; }).join("")}</span>${(i++, "")}`).join("")}</div>`;
}
function bindSpell(root, n) {
  root.querySelectorAll(".card.spell").forEach(c => {
    let tries = 0;
    const w = c.dataset.w, gap = c.dataset.kind === "gap", box = c.querySelector(".qhint");
    const boxes = [...c.querySelectorAll(".sp-l")], full = c.querySelector(".sp-full");
    c.querySelector(".sp-say").onclick = () => S.speak(w);
    // Cases lettres : passe à la suivante, retour arrière revient
    boxes.forEach((b, k) => {
      b.addEventListener("input", () => { b.value = b.value.slice(-1); b.classList.remove("bad"); if (b.value && boxes[k + 1]) boxes.slice(k + 1).find(x => !x.readOnly)?.focus(); });
      b.addEventListener("keydown", e => { if (e.key === "Backspace" && !b.value && k > 0) boxes[k - 1].focus(); if (e.key === "Enter") check(); });
    });
    full?.addEventListener("keydown", e => { if (e.key === "Enter") check(); });
    c.querySelector(".sp-check").onclick = check;
    function done(score) {
      c.classList.add("solved"); boxes.forEach(b => b.readOnly = true); if (full) full.readOnly = true;
      c.querySelector(".sp-check").disabled = true;
      DB.record(n, "spell", w, score, gap ? w : full.value);
      c.querySelector(".stars").textContent = starStr(S.stars(Math.max(score, DB.best(n, "spell", w) || 0)));
    }
    function check() {
      if (c.classList.contains("solved")) return;
      let ok, wrongIdx = [];
      if (gap) {
        if (boxes.some(b => !b.value.trim())) { box.innerHTML = `✏️ Fill in every box first!`; boxes.find(b => !b.value.trim()).focus(); return; }
        boxes.forEach(b => { const good = norm(b.value) === norm(w[+b.dataset.i]); b.classList.toggle("ok", good); b.classList.toggle("bad", !good); if (good) b.readOnly = true; else wrongIdx.push(+b.dataset.i); });
        ok = !wrongIdx.length;
      } else {
        if (!full.value.trim()) { box.innerHTML = `✏️ Type the word first!`; full.focus(); return; }
        ok = norm(full.value) === norm(w);
      }
      tries++;
      if (ok) {
        const score = tries === 1 ? 100 : tries === 2 ? 60 : 30;
        if (full) full.classList.add("ok");
        done(score);
        hit.noCoin = true; hit(Math.max(score, 55)); hit.noCoin = false;
        const r = c.getBoundingClientRect(); FX.confetti(r.left + r.width / 2, r.top + 40, tries === 1 ? 30 : 12);
        addCoins(tries === 1 ? 10 : 5, c.querySelector(".sp-check"));
        box.innerHTML = tries === 1 ? `🎉 <b>${praise()}</b> Perfect spelling: +10 🪙` : `👍 <b>Good!</b> You got it: +5 🪙`;
        S.speak(w); c.dataset.first = tries === 1 ? "1" : "0";
        const all = [...c.parentElement.querySelectorAll(".card.spell")];
        if (all.length > 1 && all.every(x => x.classList.contains("solved"))) {
          if (all.every(x => x.dataset.first === "1")) addTrophy(`${n}-spell-${gap ? "gap" : "full"}`, "SPELLING MASTER!", "Every word right the first time · +30 🪙");
          else setTimeout(() => FX.flash("ROUND CLEAR! ✅", "good"), 900);
        }
        return;
      }
      FX.sfx("miss"); combo = 0;
      if (tries === 1) {
        // Indice 1 : ce qui est juste/faux + écoute
        if (gap) {
          box.innerHTML = `💡 <b>Try again!</b> The <span class="bad-t">red</span> letters are wrong. Listen 🔊 to the sound again.
            <button class="mini fr-hint">🇫🇷</button><div class="fr qfr hidden">Les lettres en rouge sont fausses. Réécoute bien le son du mot.</div>`;
          boxes.find(b => !b.readOnly)?.select();
        } else {
          const g = norm(full.value), t = norm(w);
          const nw = t.split(" ").length, nl = t.replace(/ /g, "").length;
          box.innerHTML = `💡 <b>Try again!</b> ${nw > 1 ? `It's <b>${nw} words</b>, ${nl} letters` : `The word has <b>${nl} letters</b>`} and starts with <b>${esc(t[0].toUpperCase())}</b>.
            ${spellPattern(t, (ch, i) => i === 0 || g[i] === ch)}<span class="hint">Green = right letter in the right place.</span>
            <button class="mini fr-hint">🇫🇷</button><div class="fr qfr hidden">Le mot a ${t.replace(/ /g, "").length} lettres et commence par « ${esc(t[0])} ». Les lettres vertes sont bien placées.</div>`;
          full.select();
        }
        box.querySelector(".fr-hint").onclick = () => box.querySelector(".qfr").classList.toggle("hidden");
        S.speak(w);
      } else if (tries === 2) {
        // Indice 2 : lettres à utiliser / une lettre sur deux révélée
        if (gap) {
          const left = wrongIdx.map(i => w[i]).sort(() => Math.random() - .5);
          box.innerHTML = `🆘 <b>Last try!</b> Use these letters: ${left.map(l => `<span class="sp-tile">${esc(l)}</span>`).join(" ")}
            <div class="fr help">Utilise ces lettres, dans le bon ordre.</div>`;
          boxes.find(b => !b.readOnly)?.select();
        } else {
          const t = norm(w);
          const half = spellPattern(t, (ch, i) => i % 2 === 0);
          const tiles = [...t.replace(/ /g, "")].sort(() => Math.random() - .5);
          box.innerHTML = `🆘 <b>Last try!</b> ${half}
            Letters: ${tiles.map(l => `<span class="sp-tile">${esc(l)}</span>`).join(" ")}
            <div class="fr help">Voici une lettre sur deux, et toutes les lettres du mot en désordre.</div>`;
          full.select();
        }
        S.speak(w);
      } else {
        // Correction
        if (gap) boxes.forEach(b => { if (!b.readOnly) { b.value = w[+b.dataset.i]; b.classList.remove("bad"); b.classList.add("shown"); } });
        else { full.value = w; full.classList.add("shown"); }
        box.innerHTML = `✅ <b>The answer is: ${esc(w)}</b> <button class="mini sp-say2">🔊</button>
          <div class="fr help">Pas grave ! Écris-le 3 fois sur une feuille pour le retenir.</div>`;
        box.querySelector(".sp-say2").onclick = () => S.speak(w);
        S.speak(w); c.dataset.first = "0"; done(0);
      }
    }
  });
}
function bindQuiz(root) {
  root.querySelectorAll(".card.quiz").forEach(c => {
    let tries = 0;
    const day = +c.dataset.day, act = c.dataset.act, i = c.dataset.i, ans = +c.dataset.ans;
    c.querySelector(".qsay")?.addEventListener("click", () => S.speak(c.querySelector(".q-txt").textContent.replace(/^\d+\.\s*/, "")));
    c.querySelectorAll(".opt").forEach(o => o.onclick = () => {
      if (c.classList.contains("solved")) return;
      tries++;
      if (+o.dataset.j === ans) {
        o.classList.add("right"); c.classList.add("solved");
        const score = tries === 1 ? 100 : tries === 2 ? 50 : 20;
        DB.record(day, act, "q" + i, score, o.querySelector(".o-txt").textContent);
        c.querySelector(".stars").textContent = starStr(S.stars(Math.max(score, DB.best(day, act, "q" + i) || 0)));
        hit.noCoin = true; hit(score); hit.noCoin = false;
        const r = o.getBoundingClientRect(); FX.confetti(r.left + r.width / 2, r.top + r.height / 2, tries === 1 ? 30 : 12);
        addCoins(tries === 1 ? 10 : 5, o);
        c.querySelector(".qhint").innerHTML = tries === 1 ? `🎉 <b>${praise()}</b> First try: +10 🪙` : `👍 <b>Good!</b> You found it: +5 🪙`;
        c.dataset.first = tries === 1 ? "1" : "0";
        // Trophée : toutes les questions du bloc justes du premier coup
        const block = c.parentElement, all = [...block.querySelectorAll(".card.quiz")];
        if (all.length > 1 && all.every(x => x.classList.contains("solved"))) {
          if (all.every(x => x.dataset.first === "1")) addTrophy(`${day}-${act}`, "PERFECT ROUND!", `All answers right the first time · +30 🪙`);
          else setTimeout(() => FX.flash("ROUND CLEAR! ✅", "good"), 900);
        }
      } else {
        o.classList.add("wrong"); o.disabled = true; FX.sfx("miss"); combo = 0;
        const box = c.querySelector(".qhint"), src = c.dataset.src;
        if (tries === 1) {
          box.innerHTML = `💡 <b>Try again!</b> ${esc(c.dataset.h1)}
            ${src ? `<br>🔎 The answer is in this part: <button class="mini src-say">🔊 Listen</button>${c.dataset.listenOnly ? "" : ` <button class="mini src-show">👀 Read</button><div class="src hidden"><i>« ${esc(src)} »</i></div>`}` : ""}
            <button class="mini fr-hint">🇫🇷</button><div class="fr qfr hidden">${esc(c.dataset.h1fr)}${src ? " La réponse se trouve dans la phrase à écouter." : ""}</div>`;
          box.querySelector(".fr-hint").onclick = () => box.querySelector(".qfr").classList.toggle("hidden");
          if (src) { box.querySelector(".src-say").onclick = () => S.speak(src); if (!c.dataset.listenOnly) box.querySelector(".src-show").onclick = () => box.querySelector(".src").classList.toggle("hidden"); }
        } else {
          const right = c.querySelector(`.opt[data-j="${ans}"]`);
          right.classList.add("right", "shown"); c.classList.add("solved");
          box.innerHTML = `✅ <b>The answer is: ${esc(right.querySelector(".o-txt").textContent)}</b>${src ? `<br><i>« ${esc(src)} »</i>` : ""}<div class="fr help">Pas grave ! Retiens bien cette réponse, elle reviendra.</div>`;
          S.speak("The answer is: " + right.querySelector(".o-txt").textContent);
          DB.record(day, act, "q" + i, 0, "shown");
        }
      }
    });
  });
}

// ---------- Vidéo YouTube + LibreTube ----------
export function youtubeId(url) {
  const m = String(url || "").match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}
function libreTubePkg() { return localStorage.getItem("e4k_lt_pkg") || "com.github.libretube.debug"; }
const NATIVE = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
const EF = NATIVE ? ((window.Capacitor.Plugins && window.Capacitor.Plugins.EnglishFighter) || (window.Capacitor.registerPlugin && window.Capacitor.registerPlugin("EnglishFighter")) || null) : null;
// Dans l'app native : bouton LibreTube via le pont natif, et fichiers partagés reçus d'Android.
document.addEventListener("click", e => {
  const a = e.target.closest && e.target.closest("[data-lt]");
  if (a && EF) { e.preventDefault(); EF.openLibreTube({ videoId: a.dataset.lt, pkg: libreTubePkg() }).catch(() => {}); }
  const x = e.target.closest && e.target.closest("a[target=_blank]");
  if (x && EF && !a) { e.preventDefault(); EF.openUrl({ url: x.href }).catch(() => {}); }
});
async function pullSharedFiles() {
  if (!EF) return;
  try {
    const r = await EF.getShared();
    if (!r.files || !r.files.length) return;
    const files = [];
    for (const f of r.files) {
      const blob = await (await fetch(window.Capacitor.convertFileSrc(f.path))).blob();
      const ext = (f.name.split(".").pop() || "").toLowerCase();
      const type = /^(mp4|m4v|webm|mkv|3gp)$/.test(ext) ? "video/" + (ext === "m4v" ? "mp4" : ext) : /^(m4a|mp3|opus|ogg)$/.test(ext) ? "audio/" + ext : /txt|vtt|srt/.test(ext) ? "text/plain" : blob.type;
      files.push(new File([blob], f.name, { type }));
    }
    await FX.putInbox(files);
    await EF.clearShared();
    location.hash = "#/import";
    if (location.hash === "#/import") importScreen();
  } catch (e) { console.log("share import failed", e); }
}
if (EF) EF.addListener("shared", pullSharedFiles);
function libreTubeIntent(id) {
  return `intent://www.youtube.com/watch?v=${id}#Intent;scheme=https;package=${libreTubePkg()};S.browser_fallback_url=${encodeURIComponent("https://github.com/HamzaBENAZOUZ/LibreTube/actions")};end`;
}
function storyIntro(day) {
  const st = STORIES[day]; if (!st) return "";
  return `<div class="story-head"><div class="big">${st.emoji}</div><h3>${esc(st.title)}</h3>
      <p class="hint">${esc(st.channel)} · ${st.min} min</p></div>
    <p>${esc(st.about)}</p><div class="fr help">${esc(st.aboutFr)}</div>
    <details class="words"><summary>📝 Before you watch: ${st.words.length} words</summary><ul>${st.words.map(w => `<li>${esc(w)}</li>`).join("")}</ul></details>`;
}
function videoCard(day) {
  const id = youtubeId(DB.videos()[day]);
  return `<div class="card center video"><h3>🎬 STORY OF THE DAY · English subtitles</h3>
    ${storyIntro(day)}
    <a class="btn big" href="#/day/${day}/video">🎬 WATCH</a> <span class="vbadge" data-day="${day}">${id ? "" : "coming soon"}</span>
    ${id ? `<div style="margin-top:10px"><a class="btn" href="${libreTubeIntent(id)}" data-lt="${id}">📥 Download (LibreTube)</a></div>` : ""}
    <div class="fr help">La vidéo s'ouvre dans le lecteur de l'app, sur un écran à part. Pour l'avion : « Download (LibreTube) » ouvre la vidéo dans LibreTube → Télécharger (qualité + sous-titres English) → onglet Téléchargements → ⋮ → « Send to English Fighter » → choisir English Fighter. La vidéo arrive ici, hors connexion.</div></div>`;
}

async function videoScreen(n) {
  const d = dayOf(n); current = d;
  const local = await FX.getMedia(n);
  const id = youtubeId(DB.videos()[n]);
  const hasLocal = !!(local && local.video);
  // Choix du lecteur (barre sous la vidéo) : 📦 hors ligne, ▶ YouTube, 📺 LibreTube. Mémorisé sur l'appareil.
  let pref = localStorage.getItem("e4k_player") || (hasLocal ? "off" : "yt");
  if (pref === "off" && !hasLocal) pref = "yt";
  if (pref === "lt" && !EF) pref = "yt";
  let media = pref === "off" ? local : null, streamErr = "";
  if (pref === "lt" && id) {
    $app.innerHTML = `<div class="screen stage-bg st${n}"><div class="card center"><div class="big">📺</div><p>Loading the video…</p><div class="fr help">Chargement avec le lecteur LibreTube intégré…</div></div></div>`;
    try {
      const r = await EF.resolveStream({ videoId: id });
      if (r.url) media = { videoUrl: r.url, subs: r.subs || null, online: true, quality: r.quality };
      else streamErr = "No playable stream";
    } catch (e) { streamErr = e.message || String(e); }
    if (location.hash !== `#/day/${n}/video`) return;
  }
  const sw = (k, label) => `<button class="psw-b ${pref === k ? "on" : ""}" data-p="${k}">${label}</button>`;
  const bar = id || hasLocal ? `<div class="psw">${hasLocal ? sw("off", "📦 Offline") : ""}${id ? sw("yt", "▶ YouTube") : ""}${id && EF ? sw("lt", "📺 LibreTube") : ""}</div>` : "";
  const dlBtn = id && !hasLocal ? `<p class="center"><button class="btn" id="v-dl">📥 DOWNLOAD for offline (video + subtitles)</button></p><div id="v-dlstate" class="hint"></div>` : "";
  let body;
  if (media && (media.video || media.videoUrl)) {
    body = `<div class="player"><video id="vp" controls playsinline preload="metadata"></video></div>
      ${bar}
      <div class="row vctl">
        <button class="btn" id="v-back5">⏪ 5 s</button>
        <button class="btn" id="v-speed">🐢 x1</button>
        <button class="btn" id="v-cc">CC: ON</button>
        ${S.canRecognize || PH.enabled() ? `<button class="btn mic" id="v-say">🎙️ SAY THIS LINE</button>` : ""}
      </div>
      <div class="heard" id="v-heard"></div>
      <div class="card"><h3>📜 SUBTITLES</h3><p class="hint">Tap a line to jump there.</p><div id="cues" class="cues">${media.subs ? "" : "<p class='hint'>No subtitle file.</p>"}</div></div>
      <p class="hint">${media.online ? `📺 LibreTube player · ${esc(media.quality || "")}${media.subs ? " · English subtitles ON" : " · no English subtitles found"}` : "📦 Offline video ✔"}</p>
      ${dlBtn}`;
  } else if (id && pref === "lt") {
    body = `<div class="card center"><p class="warn">⚠️ LibreTube can't play this video right now.</p><p class="hint">${esc(streamErr)}</p>
        <div class="fr help">YouTube bloque en ce moment le moteur LibreTube. Choisis ▶ YouTube dans la barre ci-dessous.</div></div>
      ${bar}${dlBtn}`;
  } else if (id) {
    body = `<div class="yt"><iframe src="https://www.youtube-nocookie.com/embed/${id}?cc_load_policy=1&cc_lang_pref=en&hl=en&rel=0&modestbranding=1&playsinline=1"
      title="Video" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>
      ${bar}
      <p class="hint">▶ YouTube player · English subtitles ON (CC)</p>
      ${dlBtn}
      <div class="fr help">Barre sous la vidéo : choisis le lecteur YouTube ou LibreTube. 📥 télécharge la vidéo avec ses sous-titres pour la regarder sans internet.</div>`;
  } else {
    body = `<div class="card center"><div class="big">🎬</div><p>Your video is coming soon!</p><div class="fr help">Le parent ajoute la vidéo dans l'espace Parents.</div></div>`;
  }
  const vp = PLAN.find(x => x.id === "video"), vnext = PLAN[PLAN.indexOf(vp) + 1];
  if (!sessionStorage.getItem("e4k_vintro" + n)) { sessionStorage.setItem("e4k_vintro" + n, "1"); FX.roundIntro(`ROUND ${PLAN.indexOf(vp) + 1}`, "WATCH!"); }
  $app.innerHTML = `<div class="screen stage-bg st${n} video-screen">
    ${hud(d)}
    <div class="act-head"><a href="#/day/${n}" class="back">◀</a><h2>🎬 Story Video</h2>${timerHtml(vp.min)}${helpBtn()}</div>
    ${STORIES[n] ? `<div class="card center">${storyIntro(n)}</div>` : ""}
    ${body}
    ${STORIES[n] ? `<h3 class="after">✅ After the video</h3>${quiz(STORIES[n].questions, n, "story", false, STORIES[n].about)}
      <div class="card"><h3>🗣️ Your turn</h3><p>${esc(STORIES[n].tell)}</p></div>` : ""}
    <div class="foot"><a class="btn next" href="#/day/${n}/${vnext.id}">NEXT: ${esc(vnext.en)} ▶</a></div></div>`;
  const root = $app.firstElementChild; bindHelp(root); bindTimer(root); if (STORIES[n]) bindQuiz(root);
  root.querySelectorAll(".psw-b").forEach(b => b.onclick = () => { localStorage.setItem("e4k_player", b.dataset.p); videoScreen(n); });
  const vplay = document.getElementById("v-play");
  if (vplay) vplay.onclick = () => EF.openPlayer({ videoId: id, title: STORIES[n] ? STORIES[n].title : "" }).catch(e => FX.flash("ERROR", "bad"));
  const dl = document.getElementById("v-dl");
  if (dl) dl.onclick = async () => {
    const st = document.getElementById("v-dlstate");
    localStorage.setItem("e4k_autoimport", String(n));
    if (!EF) { location.href = libreTubeIntent(id); return; }
    try { await EF.downloadWithLibreTube({ videoId: id, pkg: libreTubePkg() }); st.textContent = "⏳ LibreTube is downloading… the video will come back here."; }
    catch (e) {
      st.innerHTML = `Install or update <b>LibreTube English Fighter</b> first.<div class="fr help">Installe ou mets à jour LibreTube (ton fork) : la version avec le téléchargement en un appui.</div>`;
      EF.openUrl({ url: "https://github.com/HamzaBENAZOUZ/LibreTube/releases/tag/english-fighter-latest" }).catch(() => {});
    }
  };
  const on = document.getElementById("v-online");
  if (on) on.onclick = () => { document.getElementById("v-yt").innerHTML = `<div class="yt"><iframe src="https://www.youtube-nocookie.com/embed/${id}?cc_load_policy=1&cc_lang_pref=en&hl=en&rel=0&modestbranding=1&playsinline=1&autoplay=1"
      title="Video" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`; on.remove(); };
  if (!(media && (media.video || media.videoUrl))) return;
  const v = document.getElementById("vp");
  const vurl = media.video ? URL.createObjectURL(media.video) : media.videoUrl; v.src = vurl;
  let track = null;
  if (media.subs) {
    const t = document.createElement("track");
    t.kind = "subtitles"; t.srclang = "en"; t.label = "English"; t.default = true;
    t.src = URL.createObjectURL(new Blob([media.subs], { type: "text/vtt" }));
    v.appendChild(t); track = t.track; track.mode = "showing";
    t.addEventListener("load", () => {
      const box = document.getElementById("cues");
      box.innerHTML = Array.from(track.cues).map((c, i) => `<div class="cue" data-i="${i}" data-t="${c.startTime}">${esc(c.text.replace(/<[^>]+>/g, ""))}</div>`).join("");
      box.querySelectorAll(".cue").forEach(el => el.onclick = () => { v.currentTime = +el.dataset.t + 0.01; v.play(); });
    });
    track.oncuechange = () => {
      const act = track.activeCues && track.activeCues[0];
      document.querySelectorAll(".cue.on").forEach(e => e.classList.remove("on"));
      if (act) { const i = Array.from(track.cues).indexOf(act); const el = document.querySelector(`.cue[data-i="${i}"]`); if (el) { el.classList.add("on"); el.scrollIntoView({ block: "nearest" }); } }
    };
  }
  document.getElementById("v-back5").onclick = () => { v.currentTime = Math.max(0, v.currentTime - 5); v.play(); };
  const speeds = [1, 0.75, 0.5]; let si = 0;
  document.getElementById("v-speed").onclick = e => { si = (si + 1) % speeds.length; v.playbackRate = speeds[si]; e.target.textContent = `🐢 x${speeds[si]}`; };
  document.getElementById("v-cc").onclick = e => { if (!track) return; track.mode = track.mode === "showing" ? "hidden" : "showing"; e.target.textContent = "CC: " + (track.mode === "showing" ? "ON" : "OFF"); };
  const say = document.getElementById("v-say");
  if (say) say.onclick = async () => {
    const cue = track && (track.activeCues[0] || Array.from(track.cues).filter(c => c.startTime <= v.currentTime).pop());
    const out = document.getElementById("v-heard");
    if (!cue) { out.textContent = "Play the video first!"; return; }
    v.pause();
    const line = cue.text.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
    out.innerHTML = `Say: <b>${esc(line)}</b>`;
    say.classList.add("rec");
    const r = await check(line, null, false, out);
    say.classList.remove("rec");
    if (r) { DB.record(n, "video", line.slice(0, 120), r.score, r.heard); hit(r.score); }
  };
}

// ---------- Écrans ----------
function helpBtn() { return `<button class="btn help-toggle" title="Aide en français">🇫🇷 Help</button>`; }
function bindHelp(root) { root.querySelectorAll(".help-toggle").forEach(b => b.onclick = () => root.classList.toggle("show-help")); }

function homeScreen() {
  current = null;
  const key = DB.playerKey();
  $app.innerHTML = `<div class="screen home">
    ${logoHtml("logo")}
    <p class="ver">v${WEB_VERSION}${localStorage.getItem("e4k_apk") ? " · APK " + localStorage.getItem("e4k_apk") : ""} · tap the logo to check for updates</p>
    <div id="update-box"></div>
    <p class="sub">ENGLISH BOOTCAMP · 8 STAGES</p>
    ${key ? `<p class="welcome">Welcome, <b>${esc(fighterName())}</b>! Choose your stage.</p>
      <div class="rewards"><span>🪙 <b class="coins-n">${coins()}</b> coins</span><span>🏆 <b>${trophies().length}</b> ${trophies().length === 1 ? "trophy" : "trophies"}</span><span>⭐ <b>${DAYS.filter(d => stageScore(d) >= KO_AT).length}</b>/8 K.O.</span></div>`
      : `<p class="welcome warn">No player code yet. Ask a parent to open the player link.</p>`}
    <div class="stages">
      ${DAYS.map(d => {
        const sc = stageScore(d), ko = sc >= KO_AT;
        return `<a class="stage st${d.day} ${ko ? "ko" : ""}" href="#/day/${d.day}">
          <span class="boss-mini">${avatar("boss" + d.day, d.boss.emoji)}</span>
          <span class="stage-n">STAGE ${d.day}</span>
          <span class="stage-t">${esc(d.title)}</span>
          <span class="stage-s">${ko ? "K.O. ✔" : sc ? sc + "%" : "NEW"}</span>
        </a>`;
      }).join("")}
    </div>
    <div class="foot"><a href="#/names">✏️ Fighters</a> · <a href="#/voice">🗣️ Voice</a> · <a href="#/parent">👨‍👦 Parents</a></div>
  </div>`;
  document.getElementById("logo").onclick = () => { FX.sfx("round"); checkUpdates(); };
}

// ---------- Mises à jour : app web (version.json) et APK (release GitHub) ----------
// App native : cherche le dernier APK publié, le télécharge dans l'app puis ouvre l'installeur Android.
const NATIVE_RELEASE_API = "https://api.github.com/repos/HamzaBENAZOUZ/English4Kids/releases/tags/native-latest";
async function nativeUpdate(box, quiet) {
  if (!box) return;
  let mine = 0, latest = 0, url = "";
  try {
    mine = (await EF.appInfo()).build || 0;
    const r = await (await fetch(NATIVE_RELEASE_API, { cache: "no-store" })).json();
    latest = +((r.name || "").match(/build (\d+)/) || [])[1] || 0;
    const a = (r.assets || []).find(x => x.name === "english-fighter-native.apk"); url = a ? a.browser_download_url : "";
  } catch (e) { if (!quiet) box.innerHTML = `<div class="card center">No internet: can't check for updates.</div>`; return; }
  if (!url || latest <= mine) { if (!quiet) box.innerHTML = `<div class="card center">✅ You have the latest version! (build ${mine})</div>`; return; }
  box.innerHTML = `<div class="card center"><p>🆕 New version: build <b>${latest}</b> (you have ${mine})</p>
    <button class="btn big" id="upd-install">⬆️ INSTALL UPDATE</button><div id="upd-state" class="hint">Your progress, names and photos are kept.</div></div>`;
  document.getElementById("upd-install").onclick = async () => {
    const st = document.getElementById("upd-state"), btn = document.getElementById("upd-install");
    if (!(await EF.canInstall()).allowed) {
      st.innerHTML = `Android needs your OK once: allow <b>English Fighter</b> to install apps, then come back and tap again.<div class="fr help">Une seule fois : autorise English Fighter à installer des applis, puis reviens et appuie à nouveau.</div>`;
      await EF.openInstallSettings(); return;
    }
    btn.disabled = true;
    const h = await EF.addListener("updateProgress", p => { st.textContent = p.percent >= 0 ? `Downloading… ${p.percent}%` : "Downloading…"; });
    try { await EF.installUpdate({ url }); st.textContent = "Tap INSTALL / UPDATE on the Android screen."; }
    catch (e) { st.textContent = "Download failed: " + (e.message || e); btn.disabled = false; }
    h.remove();
  };
}
async function checkUpdates() {
  const box = document.getElementById("update-box"); if (!box) return;
  box.innerHTML = `<div class="card center">🔎 Checking for updates…</div>`;
  if (NATIVE) return nativeUpdate(box, false);
  const parts = [];
  try {
    const v = await (await fetch("version.json?t=" + Date.now(), { cache: "no-store" })).json();
    if (v.web && v.web !== WEB_VERSION) parts.push(`<p>🆕 New app version <b>${esc(v.web)}</b></p><button class="btn" id="upd-web">⬆️ UPDATE NOW</button>`);
  } catch (e) { parts.push(`<p>No internet: can't check the app version.</p>`); }
  const apk = localStorage.getItem("e4k_apk");
  try {
    const r = await (await fetch(APK_RELEASE_API, { cache: "no-store" })).json();
    const build = +((r.name || "").match(/build (\d+)/) || [])[1] || 0;
    const asset = (r.assets || []).find(a => /\.apk$/.test(a.name));
    if (asset && build && (!apk || build > +apk)) {
      parts.push(`<p>📱 ${apk ? `New Android app <b>build ${build}</b> (you have ${esc(apk)})` : `Android app available (build ${build})`}</p>
        <a class="btn" href="${esc(asset.browser_download_url)}">📥 DOWNLOAD APK</a>
        <div class="hint">Open the downloaded file to install it over the current app.</div>`);
    }
  } catch (e) {}
  box.innerHTML = `<div class="card center">${parts.length ? parts.join("<hr>") : "✅ You have the latest version!"}</div>`;
  document.getElementById("upd-web")?.addEventListener("click", async () => {
    box.innerHTML = `<div class="card center">⏳ Updating…</div>`;
    try {
      const regs = await navigator.serviceWorker?.getRegistrations?.() || [];
      await Promise.all(regs.map(r => r.update().catch(() => {})));
      const keys = await caches.keys(); await Promise.all(keys.map(k => caches.delete(k)));
    } catch (e) {}
    location.reload();
  });
}

function dayScreen(n) {
  const d = dayOf(n); current = d;
  $app.innerHTML = `<div class="screen stage-bg st${n}">
    ${hud(d)}
    <div class="arena">
      <div class="fighter player">${avatar("fighter", "🥋")}</div>
      <div class="vs">VS</div>
      <div class="fighter boss-sprite">${avatar("boss" + d.day, d.boss.emoji)}</div>
    </div>
    <div class="card intro"><b>${esc(bossName(d))}</b>: ${esc(d.boss.intro)}<br>⚡ Special move: <b>${esc(d.special)}</b> <span class="hint">(3 hits in a row)</span> <div class="fr help">${esc(d.boss.introFr)} · Thème : ${esc(d.titleFr)}</div></div>
    ${helpBtn()}
    <div class="rounds">
      ${PLAN.map((p, i) => `<a class="round" href="#/day/${n}/${p.id}">
        <span class="r-i">${p.icon}</span><span class="r-n">ROUND ${i + 1}</span>
        <span class="r-t">${esc(p.en)}</span><span class="r-m">${p.min} min</span>
        <span class="fr help r-fr">${esc(p.fr)}</span></a>`).join("")}
    </div>
    <div class="foot"><a href="#/">◀ Stage select</a></div>
  </div>`;
  bindHelp($app.firstElementChild);
}

function actShell(d, p, body) {
  const idx = PLAN.indexOf(p);
  const next = PLAN[idx + 1];
  return `<div class="screen stage-bg st${d.day}">
    ${hud(d)}
    <div class="act-head"><a href="#/day/${d.day}" class="back">◀</a><h2>${p.icon} ${esc(p.en)}</h2>${timerHtml(p.min)}${helpBtn()}</div>
    <div class="act-body">${body}</div>
    <div class="foot">${next ? `<a class="btn next" href="#/day/${d.day}/${next.id}">NEXT: ${esc(next.en)} ▶</a>` : `<a class="btn next" href="#/">STAGE SELECT ▶</a>`}</div>
  </div>`;
}

function actScreen(n, id) {
  const d = dayOf(n); current = d;
  const p = PLAN.find(x => x.id === id);
  if (!p) return dayScreen(n);
  let body = "";
  if (id === "warmup") {
    const prev = n > 1 ? dayOf(n - 1) : null;
    body = prev ? `<p class="lead">Remember yesterday? Say these again!</p>
      ${prev.sentences.slice(0, 4).map(s => speakCard({ text: s, day: n, activity: "review", item: s })).join("")}
      ${speakCard({ text: prev.sound.twister, day: n, activity: "review", item: prev.sound.twister })}`
      : `<p class="lead">First stage! Listen and repeat these words to warm up your mouth.</p>
      ${["Hello", "Thank you", "Yes, please", "Good morning", "My name is ..."].map(s => speakCard({ text: s, day: n, activity: "review", item: s, small: true })).join("")}`;
  } else if (id === "sound") {
    const s = d.sound;
    body = `<div class="card tip"><h3>${esc(s.name)} <span class="ipa">${esc(s.ipa)}</span></h3><div class="fr help">${esc(s.tip)}</div>
        <p class="hint">Tap 🇫🇷 Help for the secret technique.</p></div>
      <h3 class="sec">1 · TRAINING</h3><div class="grid">${s.words.map(w => speakCard({ text: w, day: n, activity: "word", item: w, small: true })).join("")}</div>
      <h3 class="sec">2 · EAR BATTLE <small>Listen: which word is it?</small></h3>
      ${s.pairs.map((pr, i) => `<div class="card ear" data-i="${i}"><button class="btn play">🔊 PLAY</button>
        <button class="opt" data-w="${esc(pr[0])}">${esc(pr[0])}</button><button class="opt" data-w="${esc(pr[1])}">${esc(pr[1])}</button><span class="stars"></span></div>`).join("")}
      <h3 class="sec">3 · MOUTH BATTLE <small>Say each word. Don't fall into the trap!</small></h3>
      ${s.pairs.map(pr => `<div class="pair">${speakCard({ text: pr[0], day: n, activity: "pair", item: pr[0], trap: pr[1], small: true })}${speakCard({ text: pr[1], day: n, activity: "pair", item: pr[1], trap: pr[0], small: true })}</div>`).join("")}`;
  } else if (id === "speak") {
    body = `<p class="lead">Listen 🔊, then SAY IT! Green words = hit. Red words = try again.</p>
      ${d.sentences.map(s => speakCard({ text: s, day: n, activity: "speak", item: s })).join("")}`;
  } else if (id === "break") {
    body = `<div class="card center"><div class="big">🧃</div><h3>BREAK TIME!</h3>
      <p>Stand up! Do 10 jumping jacks and count in English: one, two, three…</p>
      <p>Drink some water. No screens for 10 minutes!</p>
      <div class="fr help">Pause de 10 minutes : bouger, boire de l'eau, pas d'écran. Lance le minuteur en haut.</div></div>`;
  } else if (id === "listen") {
    const L = d.listening;
    body = `<div class="card center"><h3>🎧 ${esc(L.title)}</h3>
        <p>Listen to the story. Don't look at the text! You can listen 3 times.</p>
        <button class="btn big play-story">▶ PLAY</button> <button class="btn slow-story">🐢 SLOW</button> <button class="btn stop-story">⏹</button>
        <div class="plays">Plays: <b>0</b>/3</div>
        <div class="fr help">Écoute l'histoire sans lire le texte (3 écoutes maximum), puis réponds aux questions. Le texte apparaît à la fin.</div></div>
      <div class="qs">${quiz(L.questions, n, "listen", true, L.text)}</div>
      <button class="btn reveal">📜 Show the text</button><div class="card transcript hidden">${esc(L.text)}</div>`;
  } else if (id === "read") {
    const R = d.reading;
    const sents = R.text.match(/[^.!?]+[.!?]+['"]?/g) || [R.text];
    body = `<div class="card reading"><h3>📖 ${esc(R.title)}</h3>
        <p class="hint">Read it alone first. Tap a sentence to hear it. 🎙️ = read it aloud.</p>
        ${sents.map(s => s.trim()).map(s => `<div class="sent"><span class="stxt">${esc(s)}</span>
          <button class="mini ssay">🔊</button>${(S.canRecognize || PH.enabled()) ? `<button class="mini sread" data-s="${esc(s)}">🎙️</button>` : ""}<span class="sres"></span></div>`).join("")}</div>
      <div class="card vocab"><h3>WORD BANK</h3>${R.vocab.map(([en, fr]) => `<span class="chip" title="${esc(fr)}"><b>${esc(en)}</b> <span class="fr help">= ${esc(fr)}</span></span>`).join(" ")}</div>
      <div class="qs">${quiz(R.questions, n, "read", false, R.text)}</div>
      ${spellBlock(d, n)}`;
  } else if (id === "arcade") {
    const a = arcadeOf(d);
    body = `${storyCard(a)}
      <div class="card vocab"><h3>WORD BANK</h3>${a.vocab.map(([en, fr]) => `<span class="chip" title="${esc(fr)}"><b>${esc(en)}</b> <button class="mini vsay" data-w="${esc(en)}">🔊</button> <span class="fr help">= ${esc(fr)}</span></span>`).join(" ")}</div>
      <h3 class="sec">❓ QUESTIONS <small>Answer with the story.</small></h3>
      <div class="qs">${quiz(a.questions, n, "story", true, a.text)}</div>
      <div class="card"><h3>🎙️ YOUR TURN</h3><p>Read the whole story aloud: tap 🎙️ on each sentence. Get ⭐⭐ or more on every line!</p>
        <div class="fr help">À toi : lis toute l'histoire à voix haute, phrase par phrase, avec 🎙️. Vise 2 étoiles ou plus partout. Puis raconte l'histoire en français à un parent en 1 minute.</div></div>`;
  } else if (id === "readaloud") {
    body = readAloudBlock(d, n);
  } else if (id === "gaps") {
    const a = arcadeOf(d);
    body = `<h3 class="sec">🧩 1 · STORY GAPS <small>« ${esc(a.title)} » : choose the missing word.</small></h3>
      <div class="qs">${quiz(storyGaps(d), n, "sgap", false, "")}</div>
      <h3 class="sec">✏️ 2 · COMPLETE THE SENTENCES <small>Type the missing word. 🔊 = listen to the sentence.</small></h3>
      <div class="fr help">Écris le mot qui manque. Si tu bloques, écoute la phrase avec 🔊 : le mot est dedans.</div>
      ${fillBlock(d, n)}`;
  } else if (id === "order") {
    body = `<h3 class="sec">🔀 1 · WORD PUZZLE <small>Tap the words in the right order.</small></h3>
      <div class="fr help">Touche les mots dans le bon ordre pour reconstruire la phrase. Touche un mot placé pour le renvoyer.</div>
      ${orderBlock(d, n)}
      <h3 class="sec">✍️ 2 · DICTATION <small>Listen and write the sentence from the Arcade Story.</small></h3>
      <div class="fr help">Dictée : écoute (autant de fois que tu veux) et écris la phrase. Tu as 2 essais.</div>
      ${dictBlock(d, n)}`;
  } else if (id === "challenge") {
    const C = d.challenge;
    body = `<h3 class="sec">TONGUE TWISTER</h3>${speakCard({ text: d.sound.twister, day: n, activity: "twister", item: d.sound.twister })}
      <h3 class="sec">MISSION</h3>
      <div class="card"><p><b>${esc(C.en)}</b></p><div class="fr help">${esc(C.fr)}</div>
        <p class="hint">Useful phrases:</p>${C.model.map(m => `<div class="sent"><span class="stxt">${esc(m)}</span><button class="mini ssay">🔊</button></div>`).join("")}</div>
      <div class="card center rec-card"><h3>🎤 RECORD YOURSELF</h3>
        <button class="btn rec-start">🔴 REC</button> <button class="btn rec-stop" disabled>⏹ STOP</button> <button class="btn rec-play" disabled>▶ PLAY</button>
        ${n > 1 ? `<button class="btn rec-day1">⏪ Day 1</button>` : ""}<div class="rec-status"></div>
        <div class="fr help">Enregistre-toi pendant la mission. L'enregistrement reste sur le téléphone. Au jour 8, compare avec le jour 1 !</div></div>
      <div class="card center"><h3>PARENT JUDGE</h3><p>How was the mission?</p>
        <button class="btn judge" data-s="40">⭐</button> <button class="btn judge" data-s="75">⭐⭐</button> <button class="btn judge" data-s="100">⭐⭐⭐</button>
        <div class="fr help">Parent : note la mission (aisance, prononciation, effort). Sois généreux sur l'effort !</div></div>`;
  } else if (id === "wrapup") {
    const sc = stageScore(d), ko = sc >= KO_AT;
    body = `<div class="card center result ${ko ? "win" : ""}">
        <div class="big">${ko ? "K.O.!" : avatar("boss" + d.day, esc(d.boss.emoji))}</div>
        <h3>${ko ? `YOU WIN! ${esc(bossName(d))} is down!` : `${esc(bossName(d))} is still standing!`}</h3>
        <p>Stage score: <b>${sc}%</b> ${ko ? "" : `(K.O. at ${KO_AT}%)`}</p></div>
      <div class="card"><table class="scores">${GROUPS.map(g => { const v = groupScore(d, g.id); return `<tr><td>${g.label}</td><td>${starStr(S.stars(v))}</td><td>${v}%</td></tr>`; }).join("")}</table></div>
      <div class="card"><h3>3 NEW WORDS I LEARNED</h3>${[0, 1, 2].map(i => `<input class="learned" data-i="${i}" placeholder="word ${i + 1}" value="${esc((JSON.parse(localStorage.getItem("e4k_learned_" + n) || "[]"))[i] || "")}">`).join("")}
        <div class="fr help">${ko ? "Bravo ! Stage terminé." : "Refais les rounds où tu as peu d'étoiles pour mettre le boss K.O."}</div></div>`;
    if (ko) setTimeout(() => { FX.flash("K.O.!", "good", "YOU WIN"); FX.sfx("win"); }, 300);
  }
  $app.innerHTML = actShell(d, p, body);
  const root = $app.firstElementChild;
  bindHelp(root); bindTimer(root); bindSpeakCards(root); bindQuiz(root); bindSpell(root, n);
  bindFill(root, n); bindOrder(root, n); bindDict(root, n); bindStoryReader(root); bindReadAloud(root, n);
  root.querySelectorAll(".vsay").forEach(b => b.onclick = () => S.speak(b.dataset.w));
  root.querySelectorAll(".ssay").forEach(b => b.onclick = () => S.speak(b.parentElement.querySelector(".stxt").textContent));
  root.querySelectorAll(".stxt").forEach(t => t.onclick = () => S.speak(t.textContent));
  root.querySelectorAll(".sread").forEach(b => b.onclick = async () => {
    if (b.classList.contains("rec") || b.disabled) return;
    const res = b.parentElement.querySelector(".sres");
    let box = b.parentElement.nextElementSibling;
    if (!box || !box.classList.contains("heard")) { box = document.createElement("div"); box.className = "heard"; b.parentElement.after(box); }
    b.classList.add("rec");
    const r = await check(b.dataset.s, null, false, box);
    b.classList.remove("rec");
    if (r) {
      b.tries = (b.tries || 0) + 1; b.best = Math.max(b.best || 0, r.score);
      res.textContent = ` ${starStr(S.stars(b.best))}`; DB.record(n, "readaloud", b.dataset.s, r.score, r.heard); hit(r.score);
      triesLeft(b.parentElement, b, b.tries, r.score);
    }
  });
  // Ear battle
  root.querySelectorAll(".card.ear").forEach(c => {
    const pr = d.sound.pairs[+c.dataset.i]; let target = null, tries = 0;
    const st = c.querySelector(".stars"); const b0 = DB.best(n, "ear", pr.join("/")); if (b0 != null) st.textContent = starStr(S.stars(b0));
    c.querySelector(".play").onclick = () => { if (!target) target = pr[Math.random() < 0.5 ? 0 : 1]; S.speak(target, 0.8); };
    c.querySelectorAll(".opt").forEach(o => o.onclick = () => {
      if (!target) { FX.flash("PRESS PLAY!", "bad"); return; }
      tries++;
      const ok = o.dataset.w === target;
      o.classList.add(ok ? "right" : "wrong");
      const score = ok ? (tries === 1 ? 100 : 50) : 0;
      if (ok || tries === 1) DB.record(n, "ear", pr.join("/"), score, o.dataset.w);
      if (ok) { st.textContent = starStr(S.stars(Math.max(score, DB.best(n, "ear", pr.join("/")) || 0))); hit(score); setTimeout(() => { target = null; tries = 0; c.querySelectorAll(".opt").forEach(x => x.classList.remove("right", "wrong")); }, 1200); }
      else { FX.sfx("miss"); combo = 0; }
    });
  });
  // Écoute de l'histoire
  const play = root.querySelector(".play-story");
  if (play) {
    let plays = 0;
    const go = async (rate) => {
      if (plays >= 3) { FX.flash("3 PLAYS MAX", "bad"); return; }
      plays++; root.querySelector(".plays b").textContent = plays;
      await S.speak(d.listening.text, rate);
    };
    play.onclick = () => go(0.85);
    root.querySelector(".slow-story").onclick = () => go(0.65);
    root.querySelector(".stop-story").onclick = () => S.stopSpeaking();
    root.querySelector(".reveal").onclick = () => root.querySelector(".transcript").classList.toggle("hidden");
  }
  // Enregistrement + juge parent
  bindRecorder(root, n);
  root.querySelectorAll(".judge").forEach(b => b.onclick = () => { DB.record(n, "challenge", "mission", +b.dataset.s, "parent"); hit(+b.dataset.s); });
  root.querySelectorAll(".learned").forEach(inp => inp.onchange = () => {
    const arr = JSON.parse(localStorage.getItem("e4k_learned_" + n) || "[]"); arr[+inp.dataset.i] = inp.value;
    localStorage.setItem("e4k_learned_" + n, JSON.stringify(arr));
    if (inp.value.trim()) DB.record(n, "learned", "w" + inp.dataset.i, 100, inp.value.trim());
  });
  window.scrollTo(0, 0);
  FX.roundIntro(`ROUND ${PLAN.indexOf(p) + 1}`, id === "break" ? "REST!" : id === "wrapup" ? "RESULTS" : id === "arcade" ? "STORY!" : id === "readaloud" ? "READ!" : "FIGHT!");
}

function bindRecorder(root, day) {
  const start = root.querySelector(".rec-start"); if (!start) return;
  const stop = root.querySelector(".rec-stop"), play = root.querySelector(".rec-play"), status = root.querySelector(".rec-status");
  let mr = null, chunks = [];
  FX.getRecording(day).then(b => { if (b) { play.disabled = false; status.textContent = "Saved recording found."; } });
  start.onclick = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mr = new MediaRecorder(stream); chunks = [];
      mr.ondataavailable = e => chunks.push(e.data);
      mr.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(chunks, { type: mr.mimeType || "audio/webm" });
        await FX.saveRecording(day, blob); play.disabled = false; status.textContent = "Saved! Press PLAY.";
      };
      mr.start(); start.disabled = true; stop.disabled = false; status.textContent = "🔴 Recording…";
    } catch (e) { status.textContent = "Microphone not available."; }
  };
  stop.onclick = () => { mr?.stop(); start.disabled = false; stop.disabled = true; };
  play.onclick = async () => { const b = await FX.getRecording(day); if (b) new Audio(URL.createObjectURL(b)).play(); };
  root.querySelector(".rec-day1")?.addEventListener("click", async () => {
    const b = await FX.getRecording(1); if (b) new Audio(URL.createObjectURL(b)).play(); else status.textContent = "No Day 1 recording.";
  });
}

async function importScreen() {
  current = null;
  const inbox = await FX.getInbox();
  const files = (inbox && inbox.files) || [];
  const isSub = f => /\.(vtt|srt)(\.txt)?$/i.test(f.name) || /^text\//.test(f.type) || /subrip|vtt/.test(f.type);
  const video = files.find(f => !isSub(f) && (/^(video|audio)\//.test(f.type) || /\.(mp4|webm|m4a|mkv|3gp)$/i.test(f.name)));
  const sub = files.find(isSub);
  const vid = video && (video.name.match(/([A-Za-z0-9_-]{11})\./) || [])[1];
  const guess = Object.entries(DB.videos()).find(([d, u]) => youtubeId(u) === vid);
  $app.innerHTML = `<div class="screen parent"><h2>📥 Import</h2>
    ${!files.length ? `<div class="card">Nothing received. In LibreTube: Downloads → ⋮ → « Send to English Fighter ».</div>` : `
    <div class="card"><p>🎬 Video: <b>${video ? esc(video.name) + " (" + Math.round(video.size / 1e6) + " MB)" : "—"}</b></p>
      <p>💬 Subtitles: <b>${sub ? esc(sub.name) : "— (choisissez « English » dans le téléchargement LibreTube)"}</b></p>
      <label>Jour <select id="imp-day">${DAYS.map(d => `<option value="${d.day}" ${guess && +guess[0] === d.day ? "selected" : ""}>Jour ${d.day} · ${esc(d.titleFr)}</option>`).join("")}</select></label>
      ${guess ? `<p class="hint">Jour reconnu automatiquement grâce au lien YouTube.</p>` : ""}
      <button class="btn" id="imp-go" ${video ? "" : "disabled"}>✅ Importer</button> <span id="imp-res"></span></div>`}
    <div class="foot"><a href="#/">◀ Retour</a></div></div>`;
  const go = document.getElementById("imp-go"); if (!go) return;
  const auto = localStorage.getItem("e4k_autoimport");
  if (auto && !guess) document.getElementById("imp-day").value = auto;
  go.onclick = async () => {
    const day = +document.getElementById("imp-day").value;
    document.getElementById("imp-res").textContent = "⏳…";
    const m = (await FX.getMedia(day)) || {};
    const subs = sub ? FX.srtToVtt(await sub.text()) : m.subs;
    try { await FX.saveMedia(day, { video, subs, name: video.name }); } catch (e) { document.getElementById("imp-res").textContent = "Espace insuffisant ?"; return; }
    await FX.clearInbox(); localStorage.removeItem("e4k_autoimport"); FX.flash("SAVED!", "good"); location.hash = `#/day/${day}/video`;
  };
  // Vidéo demandée depuis le bouton DOWNLOAD (ou jour reconnu) : import automatique, sans clic.
  if (video && (guess || auto)) go.click();
}

function voiceScreen() {
  current = null;
  const all = localStorage.getItem("e4k_voice_all") === "1";
  const vs = S.listVoices().filter(v => all || /^en[-_]/i.test(v.lang)).sort((a, b) => a.lang.localeCompare(b.lang) || a.name.localeCompare(b.name));
  const cur = S.getVoiceName(), rate = S.getRate();
  const rates = []; for (let r = 0.5; r <= 1.201; r += 0.05) rates.push(Math.round(r * 100) / 100);
  $app.innerHTML = `<div class="screen home"><h2 class="logo small">VOICE</h2>
    <div class="card"><h3>🗣️ Voice</h3>
      ${!S.canSpeak ? "<p>Speech is not available on this device.</p>" : !vs.length ? `<p>No voice found yet. <button class="mini" id="v-reload">🔄 Reload</button></p>
        <div class="fr">Sur Android : Paramètres → Système → Langues → Synthèse vocale → installez les voix anglaises de « Services vocaux Google ».</div>` : `
      <div class="voices">
        <label class="voice ${!cur ? "sel" : ""}"><input type="radio" name="voice" value="" ${!cur ? "checked" : ""}> <b>Automatic</b> <span class="hint">(${esc(S.getAccent())})</span></label>
        ${vs.map(v => `<label class="voice ${v.name === cur ? "sel" : ""}"><input type="radio" name="voice" value="${esc(v.name)}" ${v.name === cur ? "checked" : ""}>
          <b>${esc(v.name)}</b> <span class="hint">${esc(v.lang)}${v.localService ? " · offline ✔" : " · online"}</span>
          <button class="mini v-try" data-v="${esc(v.name)}">▶</button></label>`).join("")}
      </div>`}
      <label class="inline"><input type="checkbox" id="v-all" ${all ? "checked" : ""} style="width:auto"> Show all languages</label></div>
    <div class="card"><h3>⏩ Speed: <span id="v-rate-val">${rate.toFixed(2)}</span></h3>
      <div class="rates">${rates.map(r => `<button class="mini v-rate ${Math.abs(r - rate) < 0.001 ? "sel" : ""}" data-r="${r}">${r.toFixed(2)}</button>`).join("")}</div>
      <p class="hint">0.90 = normal speed for the bootcamp. The 🐢 button is always slower than this.</p></div>
    <div class="card center"><button class="btn big" id="v-test">🔊 TEST</button>
      <p class="hint">"Hello ${esc(DB.playerName())}! Three thin thinkers think on Thursday."</p>
      <div class="fr help">Les voix « offline ✔ » marchent sans Internet (avion).</div></div>
    <div class="foot"><a href="#/">◀ Stage select</a> · <a href="#/parent">👨‍👦 Parents</a></div></div>`;
  const sample = () => `Hello ${DB.playerName()}! Three thin thinkers think on Thursday.`;
  document.querySelectorAll('input[name="voice"]').forEach(r => r.onchange = () => {
    S.setVoiceName(r.value);
    const v = S.listVoices().find(x => x.name === r.value);
    if (v && /^en[-_](GB|US)/i.test(v.lang)) S.setAccent(v.lang.replace("_", "-").slice(0, 5));
    document.querySelectorAll(".voice").forEach(l => l.classList.toggle("sel", l.contains(r)));
    S.speak(sample());
  });
  document.querySelectorAll(".v-try").forEach(b => b.onclick = e => {
    e.preventDefault(); const prev = S.getVoiceName(); S.setVoiceName(b.dataset.v); S.speak(sample()); S.setVoiceName(prev);
  });
  document.querySelectorAll(".v-rate").forEach(b => b.onclick = () => {
    S.setRate(+b.dataset.r); document.getElementById("v-rate-val").textContent = (+b.dataset.r).toFixed(2);
    document.querySelectorAll(".v-rate").forEach(x => x.classList.toggle("sel", x === b)); S.speak(sample());
  });
  document.getElementById("v-all").onchange = e => { localStorage.setItem("e4k_voice_all", e.target.checked ? "1" : "0"); voiceScreen(); };
  document.getElementById("v-test").onclick = () => S.speak(sample());
  document.getElementById("v-reload")?.addEventListener("click", voiceScreen);
}

function namesScreen() {
  current = null;
  const c = customNames();
  const row = (key, label, emoji, placeholder) => `<div class="name-row">
      <div class="name-pic">${avatar(key, emoji)}</div>
      <div class="name-fields"><label>${label}<input id="n-${key}" value="${esc(c[key] || "")}" placeholder="${esc(placeholder)}"></label>
        <div class="emoji-pick">${["🥋","🦸","🐯","🦁","🐉","🤖","👻","🐍","🦖","🦊","🐼","🦅","⚡","🔥","🥷","👑"].map(e => `<button class="mini n-emoji ${(c["emoji_" + key] || emoji) === e ? "sel" : ""}" data-key="${key}" data-e="${e}">${e}</button>`).join("")}
          <input class="n-emoji-free" data-key="${key}" maxlength="4" placeholder="✏️" value="" title="Any emoji"></div>
        <label class="filebtn">📷 Photo<input type="file" accept="image/*" class="n-photo" data-key="${key}" hidden></label>
        ${PHOTOS[key] ? `<button class="mini n-del" data-key="${key}">🗑 Photo</button>` : ""}</div></div>`;
  $app.innerHTML = `<div class="screen home"><h2 class="logo small">FIGHTERS</h2>
    <div class="card">${row("fighter", "Your fighter", "🥋", DB.playerName())}
    ${DAYS.map(d => row("boss" + d.day, `Stage ${d.day} boss`, d.boss.emoji, d.boss.name)).join("")}
    <button class="btn" id="n-save">💾 SAVE NAMES</button>
    <p class="hint">Photos and names are saved in your account and come back on every device.</p></div>
    <div class="foot"><a href="#/">◀ Stage select</a></div></div>`;
  const saveNames = () => {
    const o = { ...customNames(), fighter: document.getElementById("n-fighter").value.trim().slice(0, 24) };
    DAYS.forEach(d => o["boss" + d.day] = document.getElementById("n-boss" + d.day).value.trim().slice(0, 24));
    localStorage.setItem("e4k_names", JSON.stringify(o));
  };
  document.querySelectorAll(".n-photo").forEach(inp => inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    saveNames();
    try { await FX.savePhoto(inp.dataset.key, await FX.squarePhoto(f)); } catch (e) { FX.flash("ERROR", "bad"); return; }
    await loadPhotos(); FX.flash("PHOTO!", "good"); namesScreen();
    pushFighter(inp.dataset.key, "set");
  });
  const setEmoji = (key, e) => { saveNames(); const o = customNames(); o["emoji_" + key] = e; localStorage.setItem("e4k_names", JSON.stringify(o)); namesScreen(); pushFighter(key); };
  document.querySelectorAll(".n-emoji").forEach(b => b.onclick = () => setEmoji(b.dataset.key, b.dataset.e));
  document.querySelectorAll(".n-emoji-free").forEach(inp => inp.onchange = () => { const v = inp.value.trim(); if (v) setEmoji(inp.dataset.key, Array.from(v).slice(0, 2).join("")); });
  document.querySelectorAll(".n-del").forEach(b => b.onclick = async () => { saveNames(); await FX.deletePhoto(b.dataset.key); await loadPhotos(); namesScreen(); pushFighter(b.dataset.key, "delete"); });
  document.getElementById("n-save").onclick = async () => {
    saveNames(); FX.flash("SAVED!", "good");
    await Promise.all(SLOTS().map(sl => pushFighter(sl)));
    location.hash = "#/";
  };
}

async function savePlayerCode() {
  if (!DB.setPlayerKey(document.getElementById("p-key").value)) return FX.flash("CODE ?", "bad");
  await DB.loadPlayer(); personalize(DB.friends()); await DB.loadVideos(); await DB.syncDown();
  localStorage.removeItem("e4k_fighters_synced"); await syncFighters().catch(() => {}); parentScreen();
}
// Sans joueur connecté, l'espace parent ne propose que la saisie du code joueur.
function playerCodeScreen() {
  $app.innerHTML = `<div class="screen parent">
    <h2>Espace parent</h2>
    <div class="card"><h3>Joueur</h3>
      <label>Code joueur<input id="p-key" placeholder="collez le code reçu"></label>
      <button class="btn" id="p-savekey">Enregistrer le code</button>
      <p class="hint">Vous avez un identifiant ? <a href="#/login">Se connecter</a></p></div></div>`;
  document.getElementById("p-savekey").onclick = savePlayerCode;
}

function parentScreen() {
  current = null;
  const key = DB.playerKey() || "";
  if (!key) return playerCodeScreen();
  const link = key ? `${location.origin}${location.pathname}?k=${key}` : "";
  $app.innerHTML = `<div class="screen parent">
    <h2>Espace parent</h2>
    <div class="card"><h3>Joueur</h3>
      <p>Prénom (lu dans la base) : <b>${esc(DB.playerName())}</b></p>
      <label>Code joueur<input id="p-key" value="${esc(key)}" placeholder="collez le code reçu"></label>
      <button class="btn" id="p-savekey">Enregistrer le code</button>
      ${link ? `<p class="hint">Lien à ouvrir sur un autre appareil pour retrouver la progression : <br><code>${esc(link)}</code></p>` : ""}
      <p class="hint">Envois en attente : ${DB.pendingCount()} · <button class="mini" id="p-sync">🔄 Synchroniser</button></p></div>
    ${key ? `<div class="card"><h3>🔐 Compte</h3>
      <p>Identifiant : <b id="p-acct">${esc(localStorage.getItem("e4k_account") || "aucun")}</b></p>
      <label>Identifiant<input id="p-user" autocapitalize="none" value="${esc(localStorage.getItem("e4k_account") || "")}"></label>
      <label>Nouveau mot de passe<input id="p-pass" type="password" autocomplete="new-password" minlength="6"></label>
      <button class="btn" id="p-setpass">💾 Enregistrer l'identifiant et le mot de passe</button> <span id="p-passres"></span>
      <p><button class="btn" id="p-logout">🚪 Se déconnecter</button></p>
      <p class="hint">Avec cet identifiant, tu retrouves la progression, les vidéos, les noms et les photos sur n'importe quel appareil.</p></div>` : ""}
    <div class="card"><h3>🎬 Vidéos du round « Écoute » (une par jour)</h3>
      <p class="hint">Pour chaque jour : collez le lien YouTube (lecture en ligne dans l'app, sous-titres anglais forcés) et/ou importez le fichier vidéo + ses sous-titres anglais (.srt ou .vtt) pour la lecture <b>hors connexion</b>, dans le lecteur de l'app.</p>
      ${DAYS.map(d => `<div class="vday"><b>Jour ${d.day} · ${esc(d.titleFr)}</b>
        <input class="p-vid" data-day="${d.day}" value="${esc(DB.videos()[d.day] || "")}" placeholder="https://youtu.be/...">
        <div class="row"><label class="filebtn">📂 Vidéo<input type="file" accept="video/*" class="p-vfile" data-day="${d.day}" hidden></label>
        <label class="filebtn">💬 Sous-titres<input type="file" accept=".srt,.vtt,text/vtt" class="p-sfile" data-day="${d.day}" hidden></label>
        <button class="mini p-vdel" data-day="${d.day}">🗑</button> <span class="p-vstat" data-day="${d.day}">…</span></div></div>`).join("")}
      <button class="btn" id="p-vsave">💾 Enregistrer les liens</button> <span id="p-vres"></span>
      <label style="margin-top:10px">Application LibreTube utilisée <select id="p-lt"><option value="com.github.libretube.debug">LibreTube English Fighter (ton fork, build GitHub Actions)</option><option value="com.github.libretube">LibreTube officiel (F-Droid)</option></select></label>
      <p class="hint">Mode avion avec ton LibreTube : bouton « Download (LibreTube) » du round Écoute → Télécharger (qualité + sous-titres English) → Téléchargements → ⋮ → « Send to English Fighter » → English Fighter. Le jour est reconnu automatiquement si le lien YouTube est renseigné ci-dessus.</p>
      <p class="hint">Les liens sont enregistrés dans la base ; les fichiers restent dans le téléphone (pas assez de place dans la base, et inutile en avion). Pour obtenir le fichier et les sous-titres, téléchargez-les avec l'outil de votre choix (par exemple LibreTube, puis exportez le fichier).</p></div>
    <div class="card"><h3>🏠 Accueil : nom et logo</h3>
      <label>Nom affiché à l'accueil<input id="p-title" value="${esc(homeTitle())}" placeholder="ENGLISH FIGHTER"></label>
      <div class="row">${PHOTOS.logo ? `<img src="${PHOTOS.logo}" alt="" style="max-height:70px;max-width:160px">` : ""}
        <label class="filebtn">🖼️ Nouveau logo<input type="file" accept="image/*" id="p-logo" hidden></label>
        ${PHOTOS.logo ? `<button class="mini" id="p-logodel">🗑 Logo d'origine</button>` : ""}</div>
      <button class="btn" id="p-titlesave">💾 Enregistrer le nom</button> <span id="p-titleres"></span>
      <p class="hint">Enregistrés dans la base : tu les retrouves sur tous tes appareils. L'icône sur l'écran d'accueil du téléphone reste celle de l'APK.</p></div>
    <div class="card"><h3>🎙️ Reconnaissance vocale : état</h3><div id="p-feat"></div></div>
    <div class="card"><h3>Voix et micro</h3><p><a class="btn" href="#/voice">🗣️ Choisir la voix et la vitesse</a></p>
      <label>Accent <select id="p-accent"><option value="en-GB">Britannique (en-GB)</option><option value="en-US">Américain (en-US)</option></select></label>
      <label>Langue de la reconnaissance vocale <select id="p-asr"><option value="en-US">Américain (en-US) : plus tolérant, conseillé</option><option value="en-GB">Britannique (en-GB)</option></select></label>
      <p class="hint">Indépendant de l'accent de la voix. Le moteur américain reconnaît mieux les accents d'enfants francophones.</p>
      <p>Reconnaissance vocale : ${S.canRecognize ? "✅ disponible" : "❌ indisponible sur ce navigateur (utilisez Chrome sur Android). Le parent jugera avec 👍/🔁."}</p>
      <button class="btn" id="p-test">🎙️ Tester le micro</button> <span id="p-testres"></span></div>
    <div class="card"><h3>🔬 Mode expert : analyse son par son (open source)</h3>
      <p>Un modèle de reconnaissance de <b>phonèmes</b> (wav2vec2, licence Apache-2.0) tourne directement dans le téléphone : il écrit les sons réellement prononcés (ex. /sɪŋk/ au lieu de /θɪŋk/), et l'app les compare à la prononciation de référence. Rien n'est envoyé sur un serveur.</p>
      <p class="hint">Téléchargement unique d'environ 355 Mo (à faire en Wi-Fi), puis il reste en cache. Analyse en 1 à 5 s selon le téléphone. Référence : accent américain.</p>
      <label><input type="checkbox" id="p-expert" ${PH.enabled() ? "checked" : ""} style="width:auto"> Activer le mode expert</label>
      <div id="p-expert-state"></div>
      <h3 style="margin-top:12px">Adapter à la voix de ${esc(DB.playerName())}</h3>
      <label>Sévérité <select id="p-level"><option value="easy">Indulgent (pour démarrer)</option><option value="normal">Normal</option><option value="strict">Exigeant</option></select></label>
      <p class="hint">Calibrage : il dit 8 mots faciles. L'app mesure combien le modèle se trompe sur sa voix quand il prononce bien, et retire cette marge des scores. Les sons ciblés (TH, H, ship/sheep…) restent vérifiés. Calibrage actuel : <b id="p-base">${PH.baseline() ? Math.round(PH.baseline() * 100) + " %" : "aucun"}</b></p>
      <button class="btn" id="p-calib">🎯 Calibrer sur sa voix</button>
      <div id="p-calib-box"></div></div>
    <div class="card"><h3>Progression</h3><table class="scores"><tr><th>Jour</th>${GROUPS.map(g => `<th>${g.label}</th>`).join("")}<th>Total</th></tr>
      ${DAYS.map(d => `<tr><td>${d.day}. ${esc(d.titleFr)}</td>${GROUPS.map(g => `<td>${groupScore(d, g.id)}%</td>`).join("")}<td><b>${stageScore(d)}%</b>${stageScore(d) >= KO_AT ? " ✔" : ""}</td></tr>`).join("")}</table></div>
    <div class="card"><h3>Déroulé d'une séance (2 h)</h3><ol>${PLAN.map(p => `<li><b>${p.min} min</b> · ${p.icon} ${esc(p.fr)}</li>`).join("")}</ol>
      <p class="hint">Asseyez-vous à côté de lui pour le round « Boss Challenge » (défi oral) : c'est vous l'adversaire et le juge.</p></div>
    <div class="card"><h3>Fiabilité de la vérification de prononciation</h3>
      <p>L'app utilise la reconnaissance vocale de Google intégrée à Chrome. Elle répond à la question « est-ce qu'un moteur anglophone a compris ce mot ? », pas « chaque son est-il parfait ? ».</p>
      <ul><li><b>Fiable</b> pour repérer une phrase incompréhensible ou un mot oublié.</li>
      <li><b>Trop gentille</b> parfois : le moteur devine les mots grâce au contexte. « I sink zat… » peut être compris « I think that » dans une phrase. Les paires minimales (un mot seul) sont plus exigeantes.</li>
      <li><b>Parfois trop sévère</b> : voix d'enfant, bruit, micro loin, connexion lente.</li></ul>
      <p>Utilisez le score comme un indicateur, et votre oreille comme juge final.</p></div>
    <div class="foot"><a href="#/">◀ Retour</a></div></div>`;
  // Résumé : ce qui est activé d'un côté, ce qui ne l'est pas de l'autre.
  const paintFeat = () => {
    const el = document.getElementById("p-feat"); if (!el) return;
    const F = [
      [S.canRecognize, "Reconnaissance vocale (micro)", "indisponible sur ce navigateur : utilisez l'APK ou Chrome sur Android"],
      [S.isNative, "Écoute améliorée Android (garde ce qui a été entendu, attend les hésitations)", "seulement dans l'APK"],
      [true, "Comparaison tolérante (homophones, petites fautes d'orthographe du moteur, pièges toujours refusés)", ""],
      [S.getAsrLang() === "en-US", "Moteur américain (en-US), plus tolérant", "moteur britannique (en-GB) choisi ci-dessous"],
      [PH.enabled(), "Mode expert : analyse son par son", "à activer plus bas"],
      [PH.baseline() > 0, "Calibrage sur la voix de " + DB.playerName(), "pas encore fait (mode expert)"],
      [!S.canRecognize && !PH.enabled(), "Le parent juge avec 👍 / 🔁", "inutile : l'app vérifie elle-même"]
    ];
    const on = F.filter(f => f[0]), off = F.filter(f => !f[0]);
    el.innerHTML = `<h4 class="on">✅ Activé (${on.length})</h4><ul>${on.map(f => `<li>${esc(f[1])}</li>`).join("")}</ul>
      <h4 class="off">⛔ Désactivé (${off.length})</h4><ul>${off.map(f => `<li>${esc(f[1])}${f[2] ? ` <span class="hint">· ${esc(f[2])}</span>` : ""}</li>`).join("")}</ul>`;
  };
  paintFeat();
  const stEl = document.getElementById("p-expert-state");
  const paint = st => { stEl.textContent = !PH.enabled() ? "Désactivé : l'app utilise la reconnaissance vocale de Chrome." :
    st.status === "ready" ? "✅ Modèle prêt. Les boutons 🔬 utilisent l'analyse des sons." :
    st.status === "loading" ? `⏳ Téléchargement / chargement du modèle : ${st.progress} %` :
    st.status === "error" ? "❌ Erreur : " + st.error : "…"; };
  paint(PH.state); const off = PH.onState(st => document.body.contains(stEl) ? paint(st) : off());
  document.getElementById("p-expert").onchange = e => { PH.setEnabled(e.target.checked); paint(PH.state); paintFeat(); document.getElementById("p-accent").value = S.getAccent(); };
  const lvl = document.getElementById("p-level"); lvl.value = PH.level(); lvl.onchange = () => PH.setLevel(lvl.value);
  document.getElementById("p-calib").onclick = async () => {
    const box = document.getElementById("p-calib-box");
    if (!PH.enabled()) { box.textContent = "Activez d'abord le mode expert."; return; }
    if (!PH.ready()) { box.textContent = "Patientez : le modèle n'est pas encore chargé."; return; }
    const res = [];
    for (const w of PH.CALIB_WORDS) {
      box.innerHTML = `<p class="say" style="font-size:2em">${w}</p><p>Écoute, puis dis le mot…</p>`;
      await S.speak(w, 0.8);
      try {
        const audio = await PH.capture({ maxMs: 5000 });
        if (!audio) { res.push(null); continue; }
        box.innerHTML += "<p>🔬 …</p>";
        const ipa = await PH.recognize(audio);
        res.push(PH.rawCost(w, ipa));
      } catch (e) { box.textContent = "Erreur micro : " + (e.message || e); return; }
    }
    const b = PH.setBaselineFrom(res);
    document.getElementById("p-base").textContent = Math.round(b * 100) + " %"; paintFeat();
    box.innerHTML = `<p>✅ Calibrage terminé (${res.filter(Boolean).length}/8 mots entendus). Marge retenue : ${Math.round(b * 100)} %.</p>`;
  };
  const vstat = async day => {
    const el = document.querySelector(`.p-vstat[data-day="${day}"]`); const m = await FX.getMedia(day);
    el.textContent = m && m.video ? `📦 hors ligne : ${Math.round(m.video.size / 1e6)} Mo${m.subs ? " + sous-titres" : " (sans sous-titres)"}` : "—";
  };
  DAYS.forEach(d => vstat(d.day));
  document.querySelectorAll(".p-vfile").forEach(inp => inp.onchange = async () => {
    const day = +inp.dataset.day, f = inp.files[0]; if (!f) return;
    const m = (await FX.getMedia(day)) || {};
    document.querySelector(`.p-vstat[data-day="${day}"]`).textContent = "⏳ import…";
    try { await FX.saveMedia(day, { ...m, video: f, name: f.name }); } catch (e) { alertBox("Import impossible (espace insuffisant ?)"); }
    vstat(day);
  });
  document.querySelectorAll(".p-sfile").forEach(inp => inp.onchange = async () => {
    const day = +inp.dataset.day, f = inp.files[0]; if (!f) return;
    const m = (await FX.getMedia(day)) || {};
    await FX.saveMedia(day, { ...m, subs: FX.srtToVtt(await f.text()) }); vstat(day);
  });
  document.querySelectorAll(".p-vdel").forEach(b => b.onclick = async () => { await FX.deleteMedia(+b.dataset.day); vstat(+b.dataset.day); });
  function alertBox(t) { FX.flash("ERREUR", "bad"); document.getElementById("p-vres").textContent = t; }
  document.getElementById("p-vsave").onclick = async () => {
    const res = document.getElementById("p-vres"); let bad = 0, ok = true;
    for (const inp of document.querySelectorAll(".p-vid")) {
      const v = inp.value.trim();
      if (v && !youtubeId(v)) { bad++; inp.style.borderColor = "red"; continue; }
      inp.style.borderColor = ""; ok = (await DB.saveVideo(+inp.dataset.day, v)) && ok;
    }
    res.textContent = bad ? `${bad} lien(s) non reconnu(s).` : ok ? "✅ Enregistré dans la base." : "Enregistré sur le téléphone (base injoignable).";
  };
  const lt = document.getElementById("p-lt"); lt.value = libreTubePkg(); lt.onchange = () => localStorage.setItem("e4k_lt_pkg", lt.value);
  const acc = document.getElementById("p-accent"); acc.value = S.getAccent(); acc.onchange = () => S.setAccent(acc.value);
  const asr = document.getElementById("p-asr"); asr.value = S.getAsrLang(); asr.onchange = () => { S.setAsrLang(asr.value); paintFeat(); };
  const blobToUrl = b => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });
  document.getElementById("p-titlesave").onclick = async () => {
    const t = document.getElementById("p-title").value.trim();
    if (t) localStorage.setItem("e4k_title", t); else localStorage.removeItem("e4k_title");
    const ok = await DB.setSettings(t);
    document.getElementById("p-titleres").textContent = ok ? "✅ enregistré" : "✅ enregistré sur ce téléphone (base injoignable)";
  };
  document.getElementById("p-logo").onchange = async ev => {
    const f = ev.target.files[0]; if (!f) return;
    try { await FX.savePhoto("logo", await FX.fitImage(f)); } catch (e) { FX.flash("ERROR", "bad"); return; }
    await loadPhotos(); FX.flash("LOGO!", "good");
    const b = await FX.getPhoto("logo");
    DB.setSettings(document.getElementById("p-title").value.trim(), b ? await blobToUrl(b) : null, true);
    parentScreen();
  };
  const ld = document.getElementById("p-logodel");
  if (ld) ld.onclick = async () => { await FX.deletePhoto("logo"); await loadPhotos(); DB.setSettings(homeTitle(), null, true); parentScreen(); };
  const sp = document.getElementById("p-setpass");
  if (sp) {
    sp.onclick = async () => {
      const r = document.getElementById("p-passres");
      try { const ok = await DB.setPassword(document.getElementById("p-user").value, document.getElementById("p-pass").value); r.textContent = ok ? "✅ enregistré" : "❌ code joueur inconnu"; if (ok) document.getElementById("p-acct").textContent = localStorage.getItem("e4k_account"); }
      catch (e) { r.textContent = "❌ identifiant déjà pris ou mot de passe trop court (6 min.)"; }
    };
    document.getElementById("p-logout").onclick = () => { DB.logout(); location.hash = "#/login"; };
    DB.accountName().then(u => { const el = document.getElementById("p-acct"); if (u && el) { el.textContent = u; document.getElementById("p-user").value = u; } });
  }
  document.getElementById("p-savekey").onclick = savePlayerCode;
  document.getElementById("p-sync").onclick = async () => { await DB.flush(); const ok = await DB.syncDown(); FX.flash(ok ? "SYNC OK" : "OFFLINE", ok ? "good" : "bad"); parentScreen(); };
  document.getElementById("p-test").onclick = async () => {
    const r = document.getElementById("p-testres"); r.textContent = "Dites « hello »…";
    try { const a = await S.listen(); r.textContent = a.length ? "Entendu : " + a.slice(0, 3).join(" / ") : "Rien entendu."; } catch (e) { r.textContent = "Erreur : " + e.message; }
  };
}


// ---------- Connexion ----------
function loginScreen(mode = "login") {
  current = null;
  const su = mode === "signup";
  const title = su ? "Créer un compte English Fighter" : "Connexion à English Fighter";
  document.title = title; document.documentElement.lang = "fr";
  $app.innerHTML = `<div class="screen login">
    <div class="card login-card"><h1>${title}</h1>
      <p>English Fighter propose aux enfants des exercices d'anglais : écoute, lecture et prononciation.</p>
      <form id="l-form" autocomplete="on">
        ${su ? `<label>Prénom du joueur<input id="l-name" autocomplete="given-name" required></label>` : ""}
        <label>Identifiant<input id="l-user" autocomplete="username" autocapitalize="none" spellcheck="false" required pattern="[A-Za-z0-9._\\-]{3,30}"></label>
        <label>Mot de passe<input id="l-pass" type="password" autocomplete="${su ? "new-password" : "current-password"}" required minlength="6"></label>
        <button class="btn big" type="submit">${su ? "Créer le compte" : "Se connecter"}</button>
        <p id="l-err" class="warn"></p>
      </form>
      <p class="hint">${su ? `Déjà un compte ? <a href="#/login">Se connecter</a>` : `Pas encore de compte ? <a href="#/signup">Créer un compte</a>`}</p>
      ${su ? "" : `<details class="hint"><summary>Mot de passe oublié ?</summary>Sur un appareil où vous êtes encore connecté, ouvrez « Parents », puis « Compte » pour choisir un nouveau mot de passe. Aucun e-mail n'est envoyé.</details>`}
      <p class="hint">Votre mot de passe sert uniquement à ce compte, commun à English Fighter et English Heroes.</p>
    </div></div>`;
  document.getElementById("l-form").onsubmit = async ev => {
    ev.preventDefault();
    const user = document.getElementById("l-user").value, pass = document.getElementById("l-pass").value, err = document.getElementById("l-err");
    err.textContent = "…";
    try {
      const ok = su ? await DB.signup(user, pass, document.getElementById("l-name").value) : await DB.login(user, pass);
      if (!ok) { err.textContent = "Identifiant ou mot de passe incorrect."; FX.sfx("miss"); return; }
    } catch (e) {
      const m = String(e.message || e);
      err.textContent = m.includes("400") || m.includes("P0001") ? (su ? "Identifiant déjà pris ou mot de passe trop court (6 caractères minimum)." : "Trop d'essais : réessaie dans 10 minutes.") : "Pas de connexion internet.";
      return;
    }
    FX.flash("READY? FIGHT!", "good");
    await DB.loadPlayer(); personalize(DB.friends()); await DB.loadVideos(); await DB.syncDown();
    await syncFighters().catch(() => {}); await syncSettings().catch(() => {});
    location.hash = "#/"; route();
  };
}

// ---------- Barre de navigation fixe en bas ----------
function navBar(parts) {
  let nav = document.getElementById("navbar");
  if (!nav) { nav = document.createElement("nav"); nav.id = "navbar"; document.body.appendChild(nav); }
  const login = !DB.playerKey() && parts[0] !== "parent" || parts[0] === "login" || parts[0] === "signup";
  if (login) { nav.innerHTML = ""; document.body.classList.remove("has-nav"); return; }
  document.body.classList.add("has-nav");
  const day = parts[0] === "day" ? +parts[1] : 0, rid = parts[2] || "";
  const i = PLAN.findIndex(p => p.id === rid);
  const prev = day && i > 0 ? PLAN[i - 1] : null, next = day && i >= 0 && i < PLAN.length - 1 ? PLAN[i + 1] : null;
  const b = (href, icon, label, cls = "") => `<a class="nb ${cls}" href="${href}"><span>${icon}</span><small>${label}</small></a>`;
  nav.innerHTML = `<button class="nb" id="nb-back"><span>◀</span><small>Back</small></button>
    ${b("#/", "🏠", "Home", parts.length === 0 ? "on" : "")}
    ${day ? b(`#/day/${day}`, "🥊", `Stage ${day}`, !rid ? "on" : "") : b("#/names", "✏️", "Fighters", parts[0] === "names" ? "on" : "")}
    ${prev ? b(`#/day/${day}/${prev.id}`, "⏮", prev.en.split(" ")[0]) : day && !rid && day > 1 ? b(`#/day/${day - 1}`, "⏮", `Stage ${day - 1}`) : b("#/voice", "🗣️", "Voice", parts[0] === "voice" ? "on" : "")}
    ${next ? b(`#/day/${day}/${next.id}`, "⏭", next.en.split(" ")[0], "go") : day && !rid ? b(`#/day/${day}/${PLAN[0].id}`, "▶", "Start", "go") : b("#/parent", "👨‍👦", "Parents", parts[0] === "parent" ? "on" : "")}`;
  document.getElementById("nb-back").onclick = () => { if (history.length > 1) history.back(); else location.hash = day ? `#/day/${day}` : "#/"; };
}

// ---------- Routeur ----------
function route() {
  S.stopSpeaking(); clearInterval(timerInt);
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  document.title = SITE_TITLE; document.documentElement.lang = "en";
  navBar(parts); window.scrollTo(0, 0);
  if (parts[0] === "signup") return loginScreen("signup");
  if (parts[0] === "login" || (!DB.playerKey() && parts[0] !== "parent")) return loginScreen();
  if (parts[0] === "day" && +parts[1] >= 1 && +parts[1] <= 8) return parts[2] === "video" ? videoScreen(+parts[1]) : parts[2] ? actScreen(+parts[1], parts[2]) : dayScreen(+parts[1]);
  if (parts[0] === "parent") return parentScreen();
  if (parts[0] === "names") return namesScreen();
  if (parts[0] === "import") return importScreen();
  if (parts[0] === "voice") return voiceScreen();
  homeScreen();
}
window.addEventListener("hashchange", route);
window.addEventListener("e4k-voices", () => { if (location.hash.startsWith("#/voice")) voiceScreen(); });

(async function init() {
  const u = new URL(location.href), apkV = u.searchParams.get("apk");
  if (apkV && /^\d+$/.test(apkV)) { localStorage.setItem("e4k_apk", apkV); u.searchParams.delete("apk"); history.replaceState(null, "", u.pathname + u.search + u.hash); }
  DB.captureKeyFromUrl();
  personalize(DB.friends());
  route();
  loadPhotos().then(() => { if (Object.keys(PHOTOS).length) route(); }).catch(() => {});
  if (PH.enabled()) PH.load();
  pullSharedFiles();
  if (DB.playerKey()) {
    await DB.loadPlayer(); personalize(DB.friends()); await DB.loadVideos(); await DB.flush(); await DB.syncDown();
    await loadPhotos().catch(() => {}); await syncFighters().catch(() => {}); await syncSettings().catch(() => {});
    route();
  }
  if (NATIVE && EF && location.hash.replace(/^#\/?/, "") === "") setTimeout(() => nativeUpdate(document.getElementById("update-box"), true).catch(() => {}), 1500);
  if ("serviceWorker" in navigator && !NATIVE) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
