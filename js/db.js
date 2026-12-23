// Progression : stockée sur l'appareil et synchronisée avec Supabase (fonctions RPC e4k_*).
// Aucune donnée personnelle dans le code : le prénom est lu dans la base grâce au code joueur.
const SUPABASE_URL = "https://jmmwzrwdavufrzwaigrc.supabase.co";
const SUPABASE_KEY = "sb_publishable_xsxn3KTwZw2IN82lyuJQ_Q_BKHrZdLD"; // clé publique (publishable)

const LS = { key: "e4k_player_key", name: "e4k_player_name", prog: "e4k_progress", queue: "e4k_queue" };
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function rpc(fn, args) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(args)
  });
  if (!r.ok) throw new Error(`${fn}: ${r.status}`);
  const txt = await r.text();
  return txt ? JSON.parse(txt) : null;
}

export function playerKey() { return localStorage.getItem(LS.key); }
export function friends() { try { return JSON.parse(localStorage.getItem("e4k_friends")) || []; } catch { return []; } }
export function playerName() { return localStorage.getItem(LS.name) || "Player 1"; }

// Lit le code joueur dans l'URL (?k=...) la première fois, puis le garde sur l'appareil.
export function captureKeyFromUrl() {
  const u = new URL(location.href);
  const k = u.searchParams.get("k");
  if (k && UUID_RE.test(k)) {
    if (k.toLowerCase() !== playerKey()) setPlayerKey(k);
    u.searchParams.delete("k");
    history.replaceState(null, "", u.pathname + u.search + u.hash);
  }
  return playerKey();
}
// Récompenses, mots appris et essais non envoyés sont gardés sur l'appareil, séparément pour chaque joueur.
const OWN = ["e4k_coins", "e4k_coins_dev", "e4k_trophies", LS.queue, ...[1, 2, 3, 4, 5, 6, 7, 8].map(n => "e4k_learned_" + n)];
function stashOwn(k) {
  const bag = {};
  for (const id of OWN) { const v = localStorage.getItem(id); if (v !== null) { bag[id] = v; localStorage.removeItem(id); } }
  if (Object.keys(bag).length) localStorage.setItem("e4k_bag_" + (k || "unknown"), JSON.stringify(bag));
}
function restoreOwn(k) {
  try { Object.entries(JSON.parse(localStorage.getItem("e4k_bag_" + k)) || {}).forEach(([id, v]) => localStorage.setItem(id, v)); } catch {}
  localStorage.removeItem("e4k_bag_" + k);
}

export function setPlayerKey(k) {
  if (!UUID_RE.test(k.trim())) return false;
  const old = playerKey(), next = k.trim().toLowerCase();
  if (old !== next) { stashOwn(old); restoreOwn(next); }
  localStorage.setItem(LS.key, next);
  localStorage.removeItem(LS.prog);
  return true;
}

export async function loadPlayer() {
  const k = playerKey(); if (!k) return null;
  try {
    const rows = await rpc("e4k_get_learner_v2", { p_key: k });
    if (rows && rows[0]) {
      localStorage.setItem(LS.name, rows[0].name);
      localStorage.setItem("e4k_friends", JSON.stringify(rows[0].friends || []));
    }
  } catch (e) { /* hors ligne : on garde le prénom en cache */ }
  return playerName();
}

// ---- progression locale : { "day|activity|item": bestScore }
export function progress() { try { return JSON.parse(localStorage.getItem(LS.prog)) || {}; } catch { return {}; } }
function saveProgress(p) { localStorage.setItem(LS.prog, JSON.stringify(p)); }
export function best(day, activity, item) { return progress()[`${day}|${activity}|${item}`]; }

export function record(day, activity, item, score, transcript = "") {
  const p = progress();
  const id = `${day}|${activity}|${item}`;
  if (!(id in p) || score > p[id]) { p[id] = score; saveProgress(p); }
  const q = JSON.parse(localStorage.getItem(LS.queue) || "[]");
  q.push({ p_day: day, p_activity: activity, p_item: item, p_score: Math.round(score), p_transcript: (transcript || "").slice(0, 300) });
  localStorage.setItem(LS.queue, JSON.stringify(q));
  flush();
}

let flushing = false;
export async function flush() {
  const k = playerKey(); if (!k || flushing || !navigator.onLine) return;
  flushing = true;
  try {
    let q = JSON.parse(localStorage.getItem(LS.queue) || "[]");
    while (q.length) {
      await rpc("e4k_log_attempt", { p_key: k, ...q[0] });
      q.shift(); localStorage.setItem(LS.queue, JSON.stringify(q));
    }
  } catch (e) { /* on réessaiera plus tard */ }
  flushing = false;
}
export function pendingCount() { return JSON.parse(localStorage.getItem(LS.queue) || "[]").length; }

export async function syncDown() {
  const k = playerKey(); if (!k) return false;
  try {
    const rows = await rpc("e4k_get_progress", { p_key: k });
    const p = progress();
    for (const r of rows || []) {
      const id = `${r.day}|${r.activity}|${r.item}`;
      if (!(id in p) || r.best_score > p[id]) p[id] = r.best_score;
    }
    saveProgress(p);
    await syncRewards();
    return true;
  } catch (e) { return false; }
}
window.addEventListener("online", flush);

// ---- Pièces et trophées sauvegardés dans la base (table fighter_rewards).
// Chaque appareil envoie le total qu'il a gagné lui-même : le renvoyer ne compte jamais deux fois. La base additionne les appareils.
function deviceId() {
  let d = localStorage.getItem("e4k_device");
  if (!d) {
    const h = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, "0")).join("");
    d = `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20)}`;
    localStorage.setItem("e4k_device", d);
  }
  return d;
}
export const coins = () => +localStorage.getItem("e4k_coins") || 0;
export const trophies = () => { try { return JSON.parse(localStorage.getItem("e4k_trophies")) || []; } catch { return []; } };
// Avant la première synchronisation, toutes les pièces affichées viennent de cet appareil.
const earnedHere = () => +(localStorage.getItem("e4k_coins_dev") ?? coins());
let rewardsTimer = null;
function rewardsLater() { clearTimeout(rewardsTimer); rewardsTimer = setTimeout(syncRewards, 2000); }
export function earnCoins(n) {
  localStorage.setItem("e4k_coins_dev", earnedHere() + n);
  localStorage.setItem("e4k_coins", coins() + n);
  rewardsLater();
}
export function earnTrophy(key) {
  const t = trophies(); if (t.includes(key)) return false;
  t.push(key); localStorage.setItem("e4k_trophies", JSON.stringify(t));
  rewardsLater(); return true;
}
export async function syncRewards() {
  const k = playerKey(); if (!k) return false;
  const sent = earnedHere();
  localStorage.setItem("e4k_coins_dev", sent);
  try {
    const rows = await rpc("fighter_sync_rewards", { p_key: k, p_device: deviceId(), p_coins: sent, p_trophies: trophies() });
    if (!rows || !rows[0] || playerKey() !== k) return false;
    localStorage.setItem("e4k_coins", +rows[0].coins + earnedHere() - sent); // + pièces gagnées pendant l'envoi
    localStorage.setItem("e4k_trophies", JSON.stringify([...new Set([...rows[0].trophies, ...trophies()])]));
    return true;
  } catch (e) { return false; }
}
window.addEventListener("online", syncRewards);

// ---- Vidéos YouTube du round d'écoute (liens saisis par le parent, stockés dans la base)
export function videos() { try { return JSON.parse(localStorage.getItem("e4k_videos")) || {}; } catch { return {}; } }
export async function loadVideos() {
  const k = playerKey(); if (!k) return videos();
  try {
    const rows = await rpc("e4k_get_videos", { p_key: k });
    const v = {}; (rows || []).forEach(r => v[r.day] = r.url);
    localStorage.setItem("e4k_videos", JSON.stringify(v));
  } catch (e) {}
  return videos();
}
export async function saveVideo(day, url) {
  const v = videos(); if (url) v[day] = url; else delete v[day];
  localStorage.setItem("e4k_videos", JSON.stringify(v));
  const k = playerKey(); if (!k) return false;
  try { await rpc("e4k_set_video", { p_key: k, p_day: day, p_url: url || "" }); return true; } catch (e) { return false; }
}

// ---- Combattants personnalisés (noms, emojis, photos) sauvegardés dans la base
export async function getFighters() {
  const k = playerKey(); if (!k) return null;
  try { return await rpc("e4k_get_fighters", { p_key: k }); } catch (e) { return null; }
}
export async function setFighter(slot, name, emoji, photo = null, setPhoto = false) {
  const k = playerKey(); if (!k) return false;
  try { await rpc("e4k_set_fighter", { p_key: k, p_slot: slot, p_name: name || null, p_emoji: emoji || null, p_photo: photo, p_set_photo: setPhoto }); return true; }
  catch (e) { return false; }
}

// ---- Comptes (identifiant + mot de passe) : retrouver le joueur sur n'importe quel appareil
export async function login(user, pass) {
  const k = await rpc("fighter_login", { p_user: user, p_pass: pass });
  if (!k) return false;
  setPlayerKey(k); localStorage.removeItem("e4k_fighters_synced"); localStorage.setItem("e4k_account", user.trim().toLowerCase());
  return true;
}
export async function signup(user, pass, name) {
  const k = await rpc("fighter_signup", { p_user: user, p_pass: pass, p_name: name });
  setPlayerKey(k); localStorage.setItem("e4k_account", user.trim().toLowerCase());
  return true;
}
export async function setPassword(user, pass) {
  const ok = await rpc("fighter_set_password", { p_key: playerKey(), p_user: user, p_pass: pass });
  if (ok) localStorage.setItem("e4k_account", user.trim().toLowerCase());
  return ok;
}
export async function accountName() {
  const k = playerKey(); if (!k) return null;
  try { const u = await rpc("fighter_account_name", { p_key: k }); if (u) localStorage.setItem("e4k_account", u); return u; }
  catch { return localStorage.getItem("e4k_account"); }
}
export function logout() {
  if (playerKey()) { syncRewards(); stashOwn(playerKey()); }
  ["e4k_player_key","e4k_player_name","e4k_progress","e4k_queue","e4k_friends","e4k_names","e4k_fighters_synced","e4k_account"].forEach(k => localStorage.removeItem(k));
}

// ---- Réglages d'accueil (titre + logo), table fighter_settings
export async function getSettings() {
  const k = playerKey(); if (!k) return null;
  try { const r = await rpc("fighter_get_settings", { p_key: k }); return (r && r[0]) || {}; } catch { return null; }
}
export async function setSettings(title, logo = null, setLogo = false) {
  const k = playerKey(); if (!k) return false;
  try { return await rpc("fighter_set_settings", { p_key: k, p_title: title || null, p_logo: logo, p_set_logo: setLogo }); } catch { return false; }
}
