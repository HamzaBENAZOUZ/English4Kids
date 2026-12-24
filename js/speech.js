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

// Langue de la reconnaissance vocale, séparée de l'accent de la voix : le modèle américain de Google
// est entraîné sur beaucoup plus d'accents (dont francophones) et rejette moins une voix d'enfant.
export function getAsrLang() { return localStorage.getItem("e4k_asr_lang") || "en-US"; }
export function setAsrLang(l) { localStorage.setItem("e4k_asr_lang", l); }

// Écoute l'enfant une fois. Renvoie la liste des transcriptions possibles (de la plus probable à la moins probable).
let nativePerm = false;
const EFP = isNative ? plug("EnglishFighter") : null;
let efListen = true; // passe à false si l'APK installé n'a pas encore la méthode listen
const uniq = a => [...new Set(a.map(x => String(x || "").trim()).filter(Boolean))];
// Si le micro échoue tout de suite (moins de 1,5 s, donc avant que l'enfant ait pu parler), on relance tout seul :
// c'est ce qui obligeait à appuyer deux fois (Android répond « occupé » quand la voix de l'app vient de s'arrêter).
export async function listen(opts = {}) {
  for (let attempt = 0; ; attempt++) {
    const t0 = Date.now();
    let alts, err = null;
    try { alts = await listenOnce(opts); } catch (e) { err = e; }
    const quick = Date.now() - t0 < 1500;
    const fatal = err && /not-allowed|unsupported|network/.test(String(err.message));
    if ((alts && alts.length) || !quick || fatal || attempt >= 2) { if (err) throw err; return alts || []; }
    await new Promise(r => setTimeout(r, 400));
  }
}
const wait = ms => new Promise(r => setTimeout(r, ms));
function listenOnce({ timeoutMs = 9000 } = {}) {
  if (isNative) return (async () => {
    // Laisse Android rendre le haut-parleur (voix de l'app, bip) avant d'ouvrir le micro.
    await NTTS.stop().catch(() => {});
    await wait(250);
    if (!nativePerm) {
      const p = await NSR.requestPermissions().catch(() => ({}));
      if (p && p.speechRecognition && p.speechRecognition !== "granted") throw new Error("not-allowed");
      nativePerm = true;
    }
    if (EFP && efListen) {
      try {
        const r = await EFP.listen({ language: getAsrLang(), maxResults: 5, timeoutMs: timeoutMs + 1000 });
        // Hypothèses finales d'abord, puis les résultats partiels (gardés même si Android répond « No match »).
        const alts = uniq([...(r.matches || []), ...(r.partials || []).slice().reverse()]);
        if (alts.length) return alts;
        if (r.error === "not-allowed") throw new Error("not-allowed");
        if (r.error === "network") throw new Error("network");
        return [];
      } catch (e) {
        if (!/not implemented|not available/i.test(String(e && e.message || e))) throw e;
        efListen = false;
      }
    }
    const r = await NSR.start({ language: getAsrLang(), maxResults: 5, partialResults: false, popup: false });
    return (r && r.matches) || [];
  })().catch(e => { const m = String(e && e.message || e); if (/no match|No speech|didn't understand/i.test(m)) return []; throw new Error(/permission|not-allowed/i.test(m) ? "not-allowed" : m); });
  return new Promise((resolve, reject) => {
    if (!SR) return reject(new Error("unsupported"));
    stopSpeaking();
    const rec = new SR();
    rec.lang = getAsrLang();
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

// ---------- Tolérance ----------
// Homophones : le moteur écrit souvent un mot qui se prononce pareil (« hare » pour « hair »). Ce n'est pas une faute.
const HOMO = [
  ["hair", "hare"], ["air", "heir", "ere"], ["right", "write", "rite", "wright"], ["fur", "fir"], ["four", "for", "fore"],
  ["word", "whirred"], ["ward", "warred"], ["born", "borne"], ["high", "hi"], ["two", "to", "too"], ["one", "won"],
  ["eight", "ate"], ["sea", "see"], ["there", "their"], ["know", "no"], ["new", "knew"], ["would", "wood"],
  ["our", "hour"], ["week", "weak"], ["made", "maid"], ["sun", "son"], ["meet", "meat"], ["pair", "pear"],
  ["bear", "bare"], ["whole", "hole"], ["i", "eye"], ["be", "bee"], ["by", "buy", "bye"], ["wear", "where"],
  ["cheap", "cheep"], ["peel", "peal"], ["road", "rode", "rowed"], ["fry", "frye"], ["pray", "prey"], ["heat", "heet"],
  ["hill", "hil"], ["hold", "holed"], ["thing", "fing"], ["mouse", "mous"], ["red", "read"], ["blue", "blew"],
  ["tail", "tale"], ["flower", "flour"], ["night", "knight"], ["not", "knot"], ["seen", "scene"], ["way", "weigh"],
  ["mum", "mom", "mam"], ["okay", "ok"], ["thursday", "thursdays"], ["biscuit", "biscuits"]
];
const HOMO_MAP = new Map();
for (const g of HOMO) for (const w of g) HOMO_MAP.set(w, (HOMO_MAP.get(w) || new Set()).add(g[0]));
const homoKey = w => HOMO_MAP.get(w) || new Set([w]);
function lev(a, b) {
  if (Math.abs(a.length - b.length) > 1) return 2;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
// Le mot entendu h correspond-il au mot attendu t ? Exact, homophone, ou (mots de 5 lettres et plus) une seule
// lettre d'écart. Jamais si h est le mot piège (paires minimales : ship/sheep, cup/cap…).
export function sameWord(t, h, traps = null) {
  if (t === h) return true;
  if (traps && traps.has(h)) return false;
  const kt = homoKey(t), kh = homoKey(h);
  for (const k of kt) if (kh.has(k)) return true;
  if (t.length >= 5 && h.length >= 4 && lev(t, h) <= 1) return true;
  // Dans une phrase (pas de mot piège), on accepte aussi une lettre d'écart sur les mots de 4 lettres.
  if (!traps && t.length === 4 && h.length >= 3 && lev(t, h) <= 1) return true;
  return false;
}
// Petits mots grammaticaux : souvent avalés par le moteur, ils comptent moitié moins dans une phrase.
const SMALL = new Set("a an the is are am to of and in on at it i he she we they you my his her its was be do does did has have for with".split(" "));

// Alignement mot à mot (plus longue sous-séquence commune) : quels mots de la cible ont été reconnus.
function lcsMatch(target, heard, traps = null) {
  const n = target.length, m = heard.length;
  const eq = (i, j) => sameWord(target[i], heard[j], traps);
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
    dp[i][j] = eq(i, j) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const ok = new Array(n).fill(false);
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (eq(i, j)) { ok[i] = true; i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++;
  }
  return ok;
}

// Compare la phrase attendue avec les transcriptions. Renvoie le meilleur score (0-100) et le détail par mot.
// ignore : prénoms (non notés, car le moteur les écrit souvent autrement).
// Un mot reconnu dans une autre hypothèse du moteur (même enregistrement) compte aussi, à moitié.
export function scoreSentence(target, alternatives, ignore = []) {
  const ig = new Set(ignore.flatMap(x => { const k = normalize(x).join(" "); return [k, k + "s"]; }));
  const tWords = target.split(/\s+/);           // mots affichés
  const tNorm = tWords.map(w => ig.has(normalize(w).join(" ")) ? [] : normalize(w)); // 0..n mots normalisés par mot affiché
  const flat = tNorm.flat();
  const runs = alternatives.map(alt => {
    const h = normalize(alt).filter(w => !ig.has(w));
    return { alt, ok: lcsMatch(flat, h), extra: Math.max(0, h.length - flat.length) };
  });
  let best = { score: 0, ok: new Array(flat.length).fill(false), heard: alternatives[0] || "" };
  for (const r of runs) {
    const wt = i => SMALL.has(flat[i]) ? 0.5 : 1, total = flat.reduce((a, _, i) => a + wt(i), 0);
    const matched = r.ok.reduce((a, v, i) => a + (v ? wt(i) : 0), 0);
    const others = r.ok.reduce((a, v, i) => a + (!v && runs.some(o => o.ok[i]) ? wt(i) : 0), 0);
    const score = total ? Math.min(100, Math.round(100 * Math.max(0, matched + others * 0.5 - r.extra * 0.1) / total)) : 0;
    if (score > best.score) best = { score, ok: r.ok.map((v, i) => v || runs.some(o => o.ok[i])), heard: r.alt };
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

// Mot seul / paire minimale : a-t-il dit le mot cible, le mot piège, ou autre chose ?
export function scoreWord(target, trap, alternatives) {
  const t = normalize(target), p = trap ? normalize(trap) : null;
  const traps = p ? new Set(p.filter(w => !t.includes(w))) : null;
  const has = (alt, ws, tr) => { const h = normalize(alt); return ws.length > 0 && lcsMatch(ws, h, tr).every(Boolean); };
  const top = alternatives[0];
  if (top && has(top, t, traps)) return { score: 100, heard: top };
  if (p && top && has(top, p, null)) return { score: 0, heard: top, trap: true };
  const anyT = alternatives.find(a => has(a, t, traps));
  // Le moteur a hésité mais a bien envisagé le bon mot : presque parfait.
  if (anyT) return { score: 90, heard: anyT };
  return { score: 20, heard: top || "" };
}

// Étoiles indulgentes : l'important est que l'enfant parle.
export function stars(score) { return score >= 80 ? 3 : score >= 55 ? 2 : score >= 30 ? 1 : 0; }
