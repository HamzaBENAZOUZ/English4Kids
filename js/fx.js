// Effets d'arcade : textes qui flashent, sons synthétisés (aucun fichier audio), annonces de round, enregistrements.
let ctx = null;
function ac() { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); return ctx; }
function tone(freq, dur, type = "square", vol = 0.08, when = 0, slide = 0) {
  try {
    const a = ac(), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, a.currentTime + when);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, a.currentTime + when + dur);
    g.gain.setValueAtTime(vol, a.currentTime + when);
    g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + when + dur);
    o.connect(g).connect(a.destination); o.start(a.currentTime + when); o.stop(a.currentTime + when + dur);
  } catch (e) {}
}
export function sfx(kind) {
  if (localStorage.getItem("e4k_mute") === "1") return;
  if (kind === "hit") { tone(220, 0.08, "square", 0.1, 0, 80); tone(660, 0.12, "square", 0.06, 0.05, 990); }
  else if (kind === "miss") tone(160, 0.25, "sawtooth", 0.06, 0, 70);
  else if (kind === "ready") tone(880, 0.06, "sine", 0.06);
  else if (kind === "bell") [0, 0.25, 0.5].forEach(t => tone(1200, 0.2, "triangle", 0.08, t));
  else if (kind === "win") [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, "square", 0.07, i * 0.13));
  else if (kind === "round") { tone(330, 0.15, "square", 0.07); tone(494, 0.3, "square", 0.07, 0.18); }
}

export function flash(text, mood = "good", sub = "") {
  const d = document.createElement("div");
  d.className = "flash " + mood;
  d.innerHTML = `<span>${text}</span>${sub ? `<small>${sub}</small>` : ""}`;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 1100);
}

export function roundIntro(a, b) {
  const d = document.createElement("div");
  d.className = "round-intro";
  d.innerHTML = `<span class="ri-a">${a}</span><span class="ri-b">${b}</span>`;
  document.body.appendChild(d);
  sfx("round");
  // Ne bloque pas les touches : un appui sur 🎙️ pendant l'annonce du round doit compter.
  setTimeout(() => d.remove(), 1600);
}

// ---- Enregistrements audio dans IndexedDB (restent sur le téléphone)
function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open("e4k", 2);
    r.onupgradeneeded = () => {
      if (!r.result.objectStoreNames.contains("rec")) r.result.createObjectStore("rec");
      if (!r.result.objectStoreNames.contains("media")) r.result.createObjectStore("media");
    };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
export async function saveRecording(day, blob) {
  const db = await idb();
  return new Promise(res => { const t = db.transaction("rec", "readwrite"); t.objectStore("rec").put(blob, "day" + day); t.oncomplete = res; });
}
export async function getRecording(day) {
  try {
    const db = await idb();
    return await new Promise(res => { const r = db.transaction("rec").objectStore("rec").get("day" + day); r.onsuccess = () => res(r.result); r.onerror = () => res(null); });
  } catch { return null; }
}

// ---- Vidéos hors ligne importées par le parent : { video: Blob, subs: "WEBVTT…", name }
export async function saveMedia(day, data) {
  const db = await idb();
  try { navigator.storage?.persist?.().catch(() => {}); } catch (e) {}
  return new Promise((res, rej) => { const t = db.transaction("media", "readwrite"); t.objectStore("media").put(data, "day" + day); t.oncomplete = res; t.onerror = () => rej(t.error); });
}
export async function getMedia(day) {
  try {
    const db = await idb();
    return await new Promise(res => { const r = db.transaction("media").objectStore("media").get("day" + day); r.onsuccess = () => res(r.result || null); r.onerror = () => res(null); });
  } catch { return null; }
}
export async function deleteMedia(day) {
  const db = await idb();
  return new Promise(res => { const t = db.transaction("media", "readwrite"); t.objectStore("media").delete("day" + day); t.oncomplete = res; });
}
export function srtToVtt(text) {
  const t = text.replace(/\r/g, "").replace(/^\uFEFF/, "");
  if (/^WEBVTT/.test(t)) return t;
  return "WEBVTT\n\n" + t.replace(/(\d\d:\d\d:\d\d),(\d\d\d)/g, "$1.$2");
}

export async function getInbox() { return getMediaKey("inbox"); }
export async function clearInbox() { const db = await idb(); return new Promise(res => { const t = db.transaction("media", "readwrite"); t.objectStore("media").delete("inbox"); t.oncomplete = res; }); }
async function getMediaKey(k) {
  try { const db = await idb(); return await new Promise(res => { const r = db.transaction("media").objectStore("media").get(k); r.onsuccess = () => res(r.result || null); r.onerror = () => res(null); }); } catch { return null; }
}

// ---- Photos des combattants (restent dans le téléphone) : clé "fighter" ou "boss1".."boss8"
export async function savePhoto(key, blob) { return saveMediaKey("photo:" + key, blob); }
export async function deletePhoto(key) { const db = await idb(); return new Promise(res => { const t = db.transaction("media", "readwrite"); t.objectStore("media").delete("photo:" + key); t.oncomplete = res; }); }
export async function getPhoto(key) { return getMediaKey("photo:" + key); }
async function saveMediaKey(k, v) {
  const db = await idb();
  return new Promise((res, rej) => { const t = db.transaction("media", "readwrite"); t.objectStore("media").put(v, k); t.oncomplete = res; t.onerror = () => rej(t.error); });
}
// Recadre au centre en carré et réduit à 320 px (JPEG) pour rester léger.
export async function squarePhoto(file, size = 320) {
  const bmp = await createImageBitmap(file);
  const side = Math.min(bmp.width, bmp.height);
  const c = document.createElement("canvas"); c.width = c.height = size;
  c.getContext("2d").drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, size, size);
  return new Promise(res => c.toBlob(res, "image/jpeg", 0.85));
}

// Redimensionne une image en gardant ses proportions (logo), en PNG pour garder la transparence.
export async function fitImage(file, max = 640) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise(res => c.toBlob(res, "image/png"));
}

export function special(name) {
  const d = document.createElement("div");
  d.className = "special-move";
  d.innerHTML = `<span class="sm-tag">SPECIAL MOVE</span><span class="sm-name">${name}</span>`;
  document.body.appendChild(d);
  document.body.classList.remove("shake"); void document.body.offsetWidth; document.body.classList.add("shake");
  [0, 0.08, 0.16].forEach((t, i) => tone(300 + i * 200, 0.25, "sawtooth", 0.07, t, 1400));
  setTimeout(() => d.remove(), 1500);
}

export async function putInbox(files) { return saveMediaKey("inbox", { files, at: Date.now() }); }

// ---- Récompenses : confettis et pièces qui s'envolent depuis la bonne réponse
export function confetti(x = innerWidth / 2, y = innerHeight / 2, n = 26) {
  const colors = ["#ffcc00", "#ff2d55", "#2de1fc", "#7CFC00", "#ff8c00", "#ffffff"];
  for (let i = 0; i < n; i++) {
    const p = document.createElement("i");
    p.className = "confetti";
    const a = Math.random() * Math.PI * 2, v = 80 + Math.random() * 160;
    p.style.cssText = `left:${x}px;top:${y}px;background:${colors[i % colors.length]};--dx:${Math.cos(a) * v}px;--dy:${Math.sin(a) * v - 120}px;--r:${Math.random() * 720 - 360}deg`;
    document.body.appendChild(p); setTimeout(() => p.remove(), 1200);
  }
}
export function coinPop(x, y, n) {
  const c = document.createElement("div");
  c.className = "coin-pop"; c.textContent = `+${n} 🪙`;
  c.style.left = x + "px"; c.style.top = y + "px";
  document.body.appendChild(c); setTimeout(() => c.remove(), 1300);
  tone(988, 0.08, "square", 0.05); tone(1319, 0.12, "square", 0.05, 0.08);
}
export function trophy(title, sub) {
  const d = document.createElement("div");
  d.className = "trophy-pop";
  d.innerHTML = `<div class="t-ico">🏆</div><div class="t-title">${title}</div><div class="t-sub">${sub}</div>`;
  document.body.appendChild(d); confetti(innerWidth / 2, innerHeight / 2, 60);
  [0, .12, .24, .36].forEach((t, i) => tone([523, 659, 784, 1047][i], .18, "square", .06, t));
  setTimeout(() => d.remove(), 2400);
}
