// Synthèse vocale (TTS), reconnaissance vocale (Web Speech API) et calcul du score.

// Dans l'app Android native (Capacitor), on utilise la voix et la reconnaissance vocale d'Android.
const CAP = window.Capacitor;
export const isNative = !!(CAP && CAP.isNativePlatform && CAP.isNativePlatform());
const plug = n => (CAP.Plugins && CAP.Plugins[n]) || (CAP.registerPlugin ? CAP.registerPlugin(n) : null);
const NTTS = isNative ? plug("TextToSpeech") : null;
const NSR = isNative ? plug("SpeechRecognition") : null;
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
export const canRecognize = isNative || !!SR;
export const canSpeak = isNative || "speechSynthesis" in window;

let voices = [];
function loadVoices() { voices = speechSynthesis.getVoices(); }
if (isNative) {
  NTTS.getSupportedVoices().then(r => {
    voices = (r.voices || []).map((v, i) => ({ name: v.name || v.voiceURI, lang: (v.lang || "").replace("_", "-"), localService: v.localService !== false, _i: i }));
    window.dispatchEvent(new Event("e4k-voices"));
  }).catch(() => {});
} else if ("speechSynthesis" in window) { loadVoices(); speechSynthesis.onvoiceschanged = () => { loadVoices(); window.dispatchEvent(new Event("e4k-voices")); }; }

export function getAccent() { return localStorage.getItem("e4k_accent") || "en-GB"; }
export function setAccent(a) { localStorage.setItem("e4k_accent", a); }

// Réglages choisis dans la page Voice : voix (nom exact) et vitesse de base (0.9 = vitesse prévue).
export function getVoiceName() { return localStorage.getItem("e4k_voice") || ""; }
export function setVoiceName(n) { localStorage.setItem("e4k_voice", n); }
export function getRate() { return parseFloat(localStorage.getItem("e4k_rate") || "0.9"); }
export function setRate(r) { localStorage.setItem("e4k_rate", String(r)); }
export function listVoices() { if (!isNative && "speechSynthesis" in window) voices = speechSynthesis.getVoices(); return voices; }
function pickVoice(lang) {
  const chosen = getVoiceName() && voices.find(v => v.name === getVoiceName());
  if (chosen) return chosen;
  const exact = voices.filter(v => v.lang.replace("_", "-") === lang);
  const google = exact.find(v => /google/i.test(v.name));
  return google || exact[0] || voices.find(v => v.lang.startsWith("en")) || null;
}

export function speak(text, rate = 0.9) {
  if (isNative) {
    const v = pickVoice(getAccent());
    const r = Math.max(0.3, Math.min(2, rate * getRate() / 0.9));
    return NTTS.stop().catch(() => {}).then(() => NTTS.speak({ text, lang: v ? v.lang : getAccent(), rate: r, voice: v ? v._i : undefined, queueStrategy: 0 })).catch(() => {});
  }
  return new Promise(resolve => {
    if (!canSpeak) return resolve();
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const lang = getAccent();
    const v = pickVoice(lang);
    u.lang = v ? v.lang : lang;
    if (v) u.voice = v;
    // Les vitesses du code sont prévues pour 0.9 : on les met à l'échelle du réglage choisi.
    u.rate = Math.max(0.3, Math.min(2, rate * getRate() / 0.9));
    u.onend = u.onerror = () => resolve();
    speechSynthesis.speak(u);
  });
}
export function stopSpeaking() { if (isNative) NTTS.stop().catch(() => {}); else if (canSpeak) speechSynthesis.cancel(); }

// Écoute l'enfant une fois. Renvoie la liste des transcriptions possibles (de la plus probable à la moins probable).
let nativePerm = false;
export function listen({ timeoutMs = 9000 } = {}) {
  if (isNative) return (async () => {
    stopSpeaking();
    if (!nativePerm) {
      const p = await NSR.requestPermissions().catch(() => ({}));
      if (p && p.speechRecognition && p.speechRecognition !== "granted") throw new Error("not-allowed");
      nativePerm = true;
    }
    const r = await NSR.start({ language: getAccent(), maxResults: 5, partialResults: false, popup: false });
    return (r && r.matches) || [];
  })().catch(e => { const m = String(e && e.message || e); if (/no match|No speech|didn't understand/i.test(m)) return []; throw new Error(/permission/i.test(m) ? "not-allowed" : m); });
  return new Promise((resolve, reject) => {
    if (!SR) return reject(new Error("unsupported"));
    stopSpeaking();
    const rec = new SR();
    rec.lang = getAccent();
    rec.interimResults = false;
    rec.continuous = false;
    rec.maxAlternatives = 5;
    let done = false;
    const alts = [];
    const finish = (err) => {
      if (done) return; done = true; clearTimeout(timer);
      try { rec.abort(); } catch (e) {}
      if (alts.length) resolve(alts);
      else if (err) reject(err);
      else resolve([]);
    };
    rec.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        for (let j = 0; j < r.length; j++) if (r[j].transcript) alts.push(r[j].transcript.trim());
      }
      if (alts.length) finish();
    };
    rec.onerror = (e) => finish(e.error === "no-speech" ? null : new Error(e.error));
    rec.onend = () => finish();
    const timer = setTimeout(() => finish(), timeoutMs);
    try { rec.start(); } catch (e) { finish(e); }
  });
}

// ---------- Normalisation et score ----------
const ONES = ["zero","one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve","thirteen","fourteen","fifteen","sixteen","seventeen","eighteen","nineteen"];
const TENS = ["","","twenty","thirty","forty","fifty","sixty","seventy","eighty","ninety"];
function numWords(n) {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? " " + ONES[n % 10] : "");
  if (n < 1000) return ONES[Math.floor(n / 100)] + " hundred" + (n % 100 ? " " + numWords(n % 100) : "");
  return String(n);
}
const ORD = { "1st": "first", "2nd": "second", "3rd": "third", "12th": "twelfth" };
const CONTR = [
  [/\bcan't\b/g, "can not"], [/\bcannot\b/g, "can not"], [/\bwon't\b/g, "will not"],
  [/n't\b/g, " not"], [/'re\b/g, " are"], [/'m\b/g, " am"], [/'ll\b/g, " will"],
  [/'ve\b/g, " have"], [/\b(i|you|we|they|he|she)'d\b/g, "$1 would"],
  [/\b(it|what|that|there|he|she|where|who|how)'s\b/g, "$1 is"], [/\blet's\b/g, "let us"],
  [/\bok\b/g, "okay"], [/\bmum\b/g, "mom"], [/\bfavorite\b/g, "favourite"], [/\bcolor\b/g, "colour"]
];
export function normalize(text) {
  let t = (" " + text + " ").toLowerCase().replace(/[’‘`]/g, "'");
  t = t.replace(/(\d+):00/g, "$1 o'clock").replace(/(\d+):30/g, "half past $1");
  t = t.replace(/£(\d+)/g, "$1 pounds").replace(/(\d+)\s?%/g, "$1 percent");
  t = t.replace(/\b(\d+(st|nd|rd|th))\b/g, m => ORD[m] || m);
  t = t.replace(/\d+/g, m => numWords(parseInt(m, 10)));
  for (const [re, rep] of CONTR) t = t.replace(re, rep);
  t = t.replace(/'s\b/g, "s").replace(/'/g, "").replace(/[^a-z\s-]/g, " ").replace(/-/g, " ");
  return t.split(/\s+/).filter(Boolean);
}

// Alignement mot à mot (plus longue sous-séquence commune) : quels mots de la cible ont été reconnus.
function lcsMatch(target, heard) {
  const n = target.length, m = heard.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
    dp[i][j] = target[i] === heard[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const ok = new Array(n).fill(false);
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (target[i] === heard[j]) { ok[i] = true; i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++;
  }
  return ok;
}

// Compare la phrase attendue avec les transcriptions. Renvoie le meilleur score (0-100) et le détail par mot.
// ignore : prénoms (non notés, car le moteur les écrit souvent autrement).
export function scoreSentence(target, alternatives, ignore = []) {
  const ig = new Set(ignore.flatMap(x => { const k = normalize(x).join(" "); return [k, k + "s"]; }));
  const tWords = target.split(/\s+/);           // mots affichés
  const tNorm = tWords.map(w => ig.has(normalize(w).join(" ")) ? [] : normalize(w)); // 0..n mots normalisés par mot affiché
  const flat = tNorm.flat();
  let best = { score: 0, ok: new Array(flat.length).fill(false), heard: alternatives[0] || "" };
  for (const alt of alternatives) {
    const h = normalize(alt).filter(w => !ig.has(w));
    const ok = lcsMatch(flat, h);
    const matched = ok.filter(Boolean).length;
    const extra = Math.max(0, h.length - flat.length);
    const score = flat.length ? Math.round(100 * Math.max(0, matched - extra * 0.25) / flat.length) : 0;
    if (score > best.score) best = { score, ok, heard: alt };
  }
  // Remappe sur les mots affichés
  let k = 0;
  const words = tWords.map((w, idx) => {
    const n = tNorm[idx].length;
    const good = n === 0 ? true : best.ok.slice(k, k + n).every(Boolean);
    k += n;
    return { w, ok: good };
  });
  return { score: best.score, words, heard: best.heard };
}

// Paire minimale : a-t-il dit le mot cible, le mot piège, ou autre chose ?
export function scoreWord(target, trap, alternatives) {
  const t = normalize(target).join(" "), p = trap ? normalize(trap).join(" ") : null;
  const has = (alt, w) => (" " + normalize(alt).join(" ") + " ").includes(" " + w + " ");
  if (alternatives[0] && has(alternatives[0], t)) return { score: 100, heard: alternatives[0] };
  if (p && alternatives[0] && has(alternatives[0], p)) return { score: 0, heard: alternatives[0], trap: true };
  const anyT = alternatives.find(a => has(a, t));
  if (anyT) return { score: 70, heard: anyT };
  return { score: 20, heard: alternatives[0] || "" };
}

export function stars(score) { return score >= 90 ? 3 : score >= 70 ? 2 : score >= 50 ? 1 : 0; }
