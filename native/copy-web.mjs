// Copie l'app web (racine du dépôt) dans native/www pour l'embarquer dans l'APK.
import { cpSync, rmSync, mkdirSync } from "fs";
const root = new URL("../", import.meta.url).pathname;
const out = new URL("./www/", import.meta.url).pathname;
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
for (const f of ["index.html", "manifest.webmanifest", "version.json"]) cpSync(root + f, out + f);
for (const d of ["css", "js", "icons"]) cpSync(root + d, out + d, { recursive: true });
console.log("web copied to", out);
