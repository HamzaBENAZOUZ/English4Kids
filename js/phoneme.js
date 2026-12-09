// Mode expert : analyse son par son avec un modèle open source qui tourne DANS le téléphone.
// Modèle : robg/speako-phoneme-recognizer (wav2vec2 XLS-R 300M entraîné sur TIMIT, licence Apache-2.0),
// exécuté avec Transformers.js (Apache-2.0). Références : CMUdict (BSD). Aucun son n'est envoyé sur un serveur.
import { PHONES } from "./phonedict.js";

const MODEL = "robg/speako-phoneme-recognizer";
const TFJS = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3";
const TOKENS = ["aɪ", "aʊ", "eɪ", "oʊ", "ɔɪ", "b", "d", "f", "g", "h", "i", "j", "k", "l", "m", "n", "p", "s", "t", "u", "v", "w", "z",
  "æ", "ð", "ŋ", "ɑ", "ə", "ɛ", "ɝ", "ɪ", "ɹ", "ɾ", "ʃ", "ʊ", "ʤ", "ʧ", "θ"];
const VOWELS = new Set(["aɪ", "aʊ", "eɪ", "oʊ", "ɔɪ", "i", "u", "æ", "ɑ", "ə", "ɛ", "ɝ", "ɪ", "ʊ"]);

export function enabled() { return localStorage.getItem("e4k_expert") === "1"; }
// En mode expert, la voix de l'app passe en anglais américain : c'est l'accent de référence du modèle.
export function setEnabled(v) {
  localStorage.setItem("e4k_expert", v ? "1" : "0");
  if (v) { localStorage.setItem("e4k_accent", "en-US"); load(); }
}

let asr = null, loading = null;
export const state = { status: "off", progress: 0, error: "" }; // off | loading | ready | error
const listeners = new Set();
export function onState(fn) { listeners.add(fn); return () => listeners.delete(fn); }
const emit = () => listeners.forEach(f => f(state));
export function ready() { return !!asr; }

export function load() {
  if (asr || loading) return loading;
  state.status = "loading"; state.progress = 0; emit();
  const files = {};
  loading = (async () => {
    try {
      const { pipeline, env } = await import(TFJS);
      env.allowLocalModels = false;
      asr = await pipeline("automatic-speech-recognition", MODEL, {
        dtype: "q8", device: "wasm",
        progress_callback: p => {
          if (p.status === "progress" && p.total) {
            files[p.file] = [p.loaded, p.total];
            const v = Object.values(files); const l = v.reduce((a, x) => a + x[0], 0), t = v.reduce((a, x) => a + x[1], 0);
            state.progress = Math.round(100 * l / t); emit();
          }
        }
      });
      state.status = "ready"; state.progress = 100; emit();
    } catch (e) {
      state.status = "error"; state.error = String(e && e.message || e); loading = null; emit();
    }
    return asr;
  })();
  return loading;
}

// ---------- Micro : enregistre jusqu'à un silence (ou 10 s), renvoie de l'audio 16 kHz mono ----------
export async function capture({ maxMs = 10000, silenceMs = 1100, onLevel } = {}) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const src = ctx.createMediaStreamSource(stream);
  const proc = ctx.createScriptProcessor(4096, 1, 1);
  const chunks = []; let floor = null, spoke = false, lastLoud = 0; const t0 = performance.now();
  await new Promise(resolve => {
    proc.onaudioprocess = e => {
      const d = new Float32Array(e.inputBuffer.getChannelData(0)); chunks.push(d);
      let s = 0; for (let i = 0; i < d.length; i++) s += d[i] * d[i];
      const rms = Math.sqrt(s / d.length), now = performance.now() - t0;
      if (now < 300) { floor = floor == null ? rms : Math.max(floor, rms); return; }
      const thr = Math.max(0.015, (floor || 0) * 2.5);
      onLevel?.(Math.min(1, rms / (thr * 3)));
      if (rms > thr) { spoke = true; lastLoud = now; }
      if ((spoke && now - lastLoud > silenceMs) || now > maxMs || (!spoke && now > 6000)) resolve();
    };
    src.connect(proc); proc.connect(ctx.destination);
  });
  proc.disconnect(); src.disconnect(); stream.getTracks().forEach(t => t.stop());
  const sr = ctx.sampleRate; await ctx.close();
  if (!spoke) return null;
  const len = chunks.reduce((a, c) => a + c.length, 0), all = new Float32Array(len);
  let o = 0; for (const c of chunks) { all.set(c, o); o += c.length; }
  const off = new OfflineAudioContext(1, Math.ceil(len * 16000 / sr), 16000);
  const buf = off.createBuffer(1, len, sr); buf.copyToChannel(all, 0);
  const s = off.createBufferSource(); s.buffer = buf; s.connect(off.destination); s.start();
  return (await off.startRendering()).getChannelData(0);
}

export async function recognize(audio16k) {
  const model = asr || await load();
  if (!model) throw new Error("model");
  const { text } = await model(audio16k);
  return text || "";
}

// ---------- Alignement des phonèmes ----------
export function tokenize(ipa) {
  const out = []; const s = ipa.replace(/\s+/g, "");
  for (let i = 0; i < s.length;) {
    const two = s.slice(i, i + 2);
    if (TOKENS.includes(two)) { out.push(two); i += 2; }
    else { if (TOKENS.includes(s[i])) out.push(s[i]); i += 1; }
  }
  return out;
}
const wordKey = w => w.toLowerCase().replace(/[’]/g, "'").replace(/^[^a-z']+|[^a-z']+$/g, "");
export function expected(text) {
  const words = text.split(/\s+/);
  const ph = []; const known = [];
  words.forEach((w, wi) => {
    const p = PHONES[wordKey(w)] || PHONES[wordKey(w).replace(/'/g, "")];
    known.push(!!p);
    if (p) p.forEach(x => ph.push({ p: x, wi }));
  });
  return { words, ph, known };
}
const NEAR = [["t", "d"], ["t", "ɾ"], ["d", "ɾ"], ["ɝ", "ə"], ["ə", "ɪ"], ["ɑ", "oʊ"]];
function subCost(a, b) {
  if (a === b) return 0;
  if (NEAR.some(([x, y]) => (a === x && b === y) || (a === y && b === x))) return 0.35;
  return 1;
}
function delCost(a) { return a === "ɹ" ? 0.4 : a === "ə" ? 0.5 : 1; }
const INS = 0.6;
export function align(E, H) {
  const n = E.length, m = H.length;
  const D = Array.from({ length: n + 1 }, () => new Float32Array(m + 1));
  for (let i = 1; i <= n; i++) D[i][0] = D[i - 1][0] + delCost(E[i - 1]);
  for (let j = 1; j <= m; j++) D[0][j] = j * INS;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++)
    D[i][j] = Math.min(D[i - 1][j - 1] + subCost(E[i - 1], H[j - 1]), D[i - 1][j] + delCost(E[i - 1]), D[i][j - 1] + INS);
  const res = new Array(n); let i = n, j = m;
  while (i > 0) {
    if (j > 0 && Math.abs(D[i][j] - (D[i - 1][j - 1] + subCost(E[i - 1], H[j - 1]))) < 1e-4) { const c = subCost(E[i - 1], H[j - 1]); res[i - 1] = { exp: E[i - 1], got: H[j - 1], cost: c }; i--; j--; }
    else if (Math.abs(D[i][j] - (D[i - 1][j] + delCost(E[i - 1]))) < 1e-4) { res[i - 1] = { exp: E[i - 1], got: null, cost: delCost(E[i - 1]) }; i--; }
    else j--;
  }
  return { cost: D[n][m], steps: res };
}

const TIPS = {
  "θ": "TH: put your tongue between your teeth and blow!", "ð": "TH: tongue between your teeth, and use your voice!",
  "h": "Don't forget the H: breathe out like on a cold window!", "i": "Long EE: smile and make it long (sheep)!",
  "ɪ": "Short I: quick and relaxed (ship)!", "ɹ": "English R: not in the throat! Round your lips.",
  "æ": "Open your mouth wide for A (cat, cap)!", "ə": "Short UH: small and relaxed (cup, fun)!",
  "ɝ": "BIRD sound: relaxed lips, long sound!", "t": "Say the end of the word: T!", "d": "Say the end of the word: D!",
  "l": "L: tongue behind your top teeth.", "w": "W: round your lips like OO."
};

// ---------- Adaptation à la voix de l'enfant ----------
// Sévérité : divise le coût des erreurs. Calibrage : bruit moyen du modèle sur des mots faciles, retiré du coût.
const FOCUS = new Set(["θ", "ð", "h", "i", "ɪ", "ɹ", "æ", "ɝ"]);
export const LEVELS = { easy: 1.6, normal: 1.25, strict: 1 };
export function level() { return localStorage.getItem("e4k_ph_level") || "normal"; }
export function setLevel(l) { localStorage.setItem("e4k_ph_level", l); }
export function baseline() { return parseFloat(localStorage.getItem("e4k_ph_base") || "0"); }
export const CALIB_WORDS = ["dog", "big", "sun", "bed", "milk", "ten", "blue", "nose"];
// Mesure : moyenne du coût par son sur les mots de calibrage (plafonnée pour ne pas tout accepter).
export function setBaselineFrom(results) {
  const v = results.filter(r => r && r.n).map(r => r.cost / r.n);
  const b = v.length ? Math.min(0.3, v.reduce((a, x) => a + x, 0) / v.length) : 0;
  localStorage.setItem("e4k_ph_base", String(Math.round(b * 1000) / 1000));
  return b;
}
export function rawCost(text, heardIpa) {
  const E = expected(text).ph.map(x => x.p);
  return { cost: align(E, tokenize(heardIpa)).cost, n: E.length };
}

// Score d'une phrase ou d'un mot (0-100) + détail par mot + conseils.
export function score(text, heardIpa, trap = null) {
  const H = tokenize(heardIpa);
  const ex = expected(text);
  const E = ex.ph.map(x => x.p);
  if (!E.length) return { score: 0, words: ex.words.map(w => ({ w, ok: true })), heard: heardIpa, tips: [] };
  const a = align(E, H);
  // Les sons ciblés par le bootcamp gardent leur coût ; la marge de calibrage ne s'applique qu'aux autres sons.
  const focus = a.steps.reduce((t, st) => t + (st && FOCUS.has(st.exp) ? st.cost : 0), 0);
  const other = a.cost - focus;
  const k = LEVELS[level()] || 1.25;
  const adj = focus / (level() === "easy" ? 1.25 : 1) + Math.max(0, other - baseline() * E.length) / k;
  let sc = Math.round(100 * Math.max(0, 1 - adj / E.length));
  let trapHit = false;
  if (trap) {
    const T = expected(trap).ph.map(x => x.p);
    if (T.length && align(T, H).cost < a.cost) { trapHit = true; sc = Math.min(sc, 30); }
  }
  const bad = new Set(); const tips = [];
  a.steps.forEach((s, k) => {
    if (s.cost >= (level() === "strict" ? 0.5 : level() === "easy" ? 0.9 : 0.6)) { bad.add(ex.ph[k].wi); if (TIPS[s.exp] && !tips.includes(TIPS[s.exp])) tips.push(TIPS[s.exp]); }
  });
  const words = ex.words.map((w, wi) => ({ w, ok: !bad.has(wi), skip: !ex.known[wi] }));
  const expIpa = ex.words.map((w, wi) => ex.ph.filter(x => x.wi === wi).map(x => x.p).join("")).filter(Boolean).join(" ");
  return { score: sc, words, heard: heardIpa.trim(), expected: expIpa, tips: tips.slice(0, 2), trap: trapHit, steps: a.steps };
}
