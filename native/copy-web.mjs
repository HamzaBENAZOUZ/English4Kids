// Copie l'app web (racine du dépôt) dans native/www pour l'embarquer dans l'APK.
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync } from "fs";
const root = new URL("../", import.meta.url).pathname;
const out = new URL("./www/", import.meta.url).pathname;
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
for (const f of ["index.html", "manifest.webmanifest", "version.json"]) cpSync(root + f, out + f);
for (const d of ["css", "js", "icons"]) cpSync(root + d, out + d, { recursive: true });
// Runtime JS de Capacitor (registerPlugin, etc.) : indispensable sans bundler, sinon l'app reste sur « Loading… ».
cpSync(new URL("./node_modules/@capacitor/core/dist/capacitor.js", import.meta.url).pathname, out + "js/capacitor.js");
const html = readFileSync(out + "index.html", "utf8").replace('<script type="module" src="js/app.js">', '<script src="js/capacitor.js"></script>\n  <script type="module" src="js/app.js">');
if (!html.includes("js/capacitor.js")) throw new Error("capacitor.js not injected");
writeFileSync(out + "index.html", html);
console.log("web copied to", out);
