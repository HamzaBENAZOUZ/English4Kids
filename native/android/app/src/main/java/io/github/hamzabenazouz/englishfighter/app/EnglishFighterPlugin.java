package io.github.hamzabenazouz.englishfighter.app;

import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.provider.OpenableColumns;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import java.net.HttpURLConnection;
import java.net.URL;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;

/**
 * Pont natif d'English Fighter :
 *  - openLibreTube : ouvre une vidéo YouTube dans LibreTube (pour la télécharger hors ligne) ;
 *  - getShared / clearShared : fichiers reçus via le menu Partager d'Android
 *    (LibreTube « Send to English Fighter » : vidéo + sous-titres) ;
 *  - listen : reconnaissance vocale tolérante pour une voix d'enfant (garde les résultats partiels
 *    si Android répond « No match », laisse plus de temps avant et après la parole).
 */
@CapacitorPlugin(name = "EnglishFighter")
public class EnglishFighterPlugin extends Plugin {

    static File inboxDir(Context ctx) {
        File d = new File(ctx.getFilesDir(), "inbox");
        if (!d.exists()) d.mkdirs();
        return d;
    }

    /** Copie les fichiers d'un Intent SEND / SEND_MULTIPLE dans files/inbox. Renvoie true si des fichiers ont été reçus. */
    static boolean receiveShare(Context ctx, Intent intent) {
        if (intent == null) return false;
        String action = intent.getAction();
        ArrayList<Uri> uris = new ArrayList<>();
        if (Intent.ACTION_SEND.equals(action)) {
            Uri u = intent.getParcelableExtra(Intent.EXTRA_STREAM);
            if (u != null) uris.add(u);
        } else if (Intent.ACTION_SEND_MULTIPLE.equals(action)) {
            ArrayList<Uri> list = intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
            if (list != null) uris.addAll(list);
        }
        if (uris.isEmpty()) return false;
        File dir = inboxDir(ctx);
        File[] old = dir.listFiles();
        if (old != null) for (File f : old) f.delete();
        int i = 0;
        for (Uri u : uris) {
            String name = displayName(ctx, u);
            if (name == null) name = "file" + (i++);
            File out = new File(dir, name.replaceAll("[/\\\\]", "_"));
            try (InputStream in = ctx.getContentResolver().openInputStream(u); OutputStream os = new FileOutputStream(out)) {
                if (in == null) continue;
                byte[] buf = new byte[64 * 1024];
                int n;
                while ((n = in.read(buf)) > 0) os.write(buf, 0, n);
            } catch (Exception e) {
                out.delete();
            }
        }
        return true;
    }

    static String displayName(Context ctx, Uri u) {
        try (Cursor c = ctx.getContentResolver().query(u, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst()) return c.getString(0);
        } catch (Exception ignored) { }
        return u.getLastPathSegment();
    }

    void notifyShared() {
        notifyListeners("shared", new JSObject(), true);
    }

    @PluginMethod
    public void getShared(PluginCall call) {
        JSArray arr = new JSArray();
        File[] files = inboxDir(getContext()).listFiles();
        if (files != null) for (File f : files) {
            JSObject o = new JSObject();
            o.put("name", f.getName());
            o.put("path", Uri.fromFile(f).toString());
            o.put("size", f.length());
            arr.put(o);
        }
        JSObject ret = new JSObject();
        ret.put("files", arr);
        call.resolve(ret);
    }

    @PluginMethod
    public void clearShared(PluginCall call) {
        File[] files = inboxDir(getContext()).listFiles();
        if (files != null) for (File f : files) f.delete();
        call.resolve();
    }

    @PluginMethod
    public void openLibreTube(PluginCall call) {
        String id = call.getString("videoId");
        String pkg = call.getString("pkg", "com.github.libretube.debug");
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("https://www.youtube.com/watch?v=" + id));
        i.setPackage(pkg);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            getContext().startActivity(i);
            call.resolve();
        } catch (ActivityNotFoundException e) {
            // LibreTube absent : on ouvre la page de téléchargement de l'APK
            Intent web = new Intent(Intent.ACTION_VIEW, Uri.parse(call.getString("fallback",
                    "https://github.com/HamzaBENAZOUZ/LibreTube/releases/tag/english-fighter-latest")));
            web.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(web);
            call.reject("LibreTube not installed");
        }
    }

    // Lecture dans la page : le moteur LibreTube trouve un flux MP4 lisible par <video> + sous-titres anglais (WebVTT).
    @PluginMethod
    public void resolveStream(PluginCall call) {
        final String id = call.getString("videoId");
        new Thread(() -> {
            try {
                org.json.JSONObject o = com.github.libretube.ef.EfInline.resolve(getContext(), id);
                call.resolve(JSObject.fromJSONObject(o));
            } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
        }).start();
    }

    // Lecteur vidéo intégré (moteur LibreTube embarqué dans l'appli), sous-titres anglais activés.
    @PluginMethod
    public void openPlayer(PluginCall call) {
        Intent i = new Intent(getContext(), com.github.libretube.ef.EfPlayerActivity.class);
        i.putExtra("videoId", call.getString("videoId"));
        i.putExtra("title", call.getString("title", ""));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try { getContext().startActivity(i); call.resolve(); } catch (Exception e) { call.reject(e.getMessage()); }
    }

    // Un appui : LibreTube télécharge la vidéo + les sous-titres anglais puis renvoie les fichiers ici automatiquement.
    @PluginMethod
    public void downloadWithLibreTube(PluginCall call) {
        String id = call.getString("videoId"), pkg = call.getString("pkg", "com.github.libretube.debug");
        Intent i = new Intent("io.github.hamzabenazouz.englishfighter.DOWNLOAD");
        i.setPackage(pkg);
        i.putExtra("videoId", id);
        i.putExtra("returnPackage", getContext().getPackageName());
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try { getContext().startActivity(i); call.resolve(); }
        catch (ActivityNotFoundException e) { call.reject("LIBRETUBE_OLD"); }
    }

    @PluginMethod
    public void openUrl(PluginCall call) {
        Intent web = new Intent(Intent.ACTION_VIEW, Uri.parse(call.getString("url")));
        web.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try { getContext().startActivity(web); call.resolve(); } catch (Exception e) { call.reject(e.getMessage()); }
    }

    // ---- Mise à jour intégrée : télécharge l'APK puis ouvre l'installeur Android (une confirmation reste obligatoire).
    @PluginMethod
    public void appInfo(PluginCall call) {
        JSObject r = new JSObject();
        try {
            android.content.pm.PackageInfo pi = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0);
            r.put("build", Build.VERSION.SDK_INT >= 28 ? pi.getLongVersionCode() : pi.versionCode);
            r.put("version", pi.versionName);
        } catch (Exception e) { r.put("build", 0); }
        call.resolve(r);
    }

    @PluginMethod
    public void canInstall(PluginCall call) {
        JSObject r = new JSObject();
        r.put("allowed", Build.VERSION.SDK_INT < 26 || getContext().getPackageManager().canRequestPackageInstalls());
        call.resolve(r);
    }

    @PluginMethod
    public void openInstallSettings(PluginCall call) {
        try {
            Intent i = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName()));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i); call.resolve();
        } catch (Exception e) { call.reject(e.getMessage()); }
    }

    @PluginMethod
    public void installUpdate(PluginCall call) {
        final String url = call.getString("url");
        if (url == null || !url.startsWith("https://github.com/HamzaBENAZOUZ/English4Kids/releases/")) { call.reject("bad url"); return; }
        new Thread(() -> {
            try {
                File dir = new File(getContext().getCacheDir(), "update"); dir.mkdirs();
                File apk = new File(dir, "english-fighter.apk"); apk.delete();
                HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                c.setInstanceFollowRedirects(true); c.setConnectTimeout(20000); c.setReadTimeout(60000);
                int code = c.getResponseCode();
                for (int hops = 0; hops < 5 && code >= 300 && code < 400; hops++) {
                    String loc = c.getHeaderField("Location"); c.disconnect();
                    c = (HttpURLConnection) new URL(loc).openConnection(); c.setConnectTimeout(20000); c.setReadTimeout(60000);
                    code = c.getResponseCode();
                }
                if (code != 200) throw new Exception("HTTP " + code);
                long total = c.getContentLengthLong(), done = 0; int lastPct = -1;
                try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(apk)) {
                    byte[] buf = new byte[65536]; int n;
                    while ((n = in.read(buf)) > 0) {
                        out.write(buf, 0, n); done += n;
                        int pct = total > 0 ? (int) (done * 100 / total) : -1;
                        if (pct != lastPct) { lastPct = pct; JSObject p = new JSObject(); p.put("percent", pct); notifyListeners("updateProgress", p); }
                    }
                }
                Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", apk);
                Intent i = new Intent(Intent.ACTION_VIEW);
                i.setDataAndType(uri, "application/vnd.android.package-archive");
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(i);
                call.resolve();
            } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
        }).start();
    }

    // ---- Reconnaissance vocale « tolérante » ----
    // Le plugin communautaire rejette tout dès qu'Android répond ERROR_NO_MATCH / SPEECH_TIMEOUT, même si des
    // résultats partiels corrects ont été entendus, et coupe très vite après un silence (les enfants hésitent).
    // Ici on garde les partiels, on demande 5 hypothèses avec leur confiance et on laisse plus de silence.
    private SpeechRecognizer recognizer;
    private final Handler main = new Handler(Looper.getMainLooper());

    @PluginMethod
    public void listen(PluginCall call) {
        final String lang = call.getString("language", "en-US");
        final int maxResults = call.getInt("maxResults", 5);
        final int timeoutMs = call.getInt("timeoutMs", 10000);
        main.post(() -> {
            if (!SpeechRecognizer.isRecognitionAvailable(getContext())) { call.reject("unsupported"); return; }
            if (recognizer != null) { try { recognizer.destroy(); } catch (Exception ignored) {} }
            recognizer = SpeechRecognizer.createSpeechRecognizer(getContext());
            final SpeechRecognizer rec = recognizer;
            final ArrayList<String> partials = new ArrayList<>();
            final boolean[] done = { false };
            final Runnable stopper = () -> { if (!done[0]) { try { rec.stopListening(); } catch (Exception ignored) {} } };
            final Runnable killer = () -> finishListen(call, rec, done, null, null, partials, "timeout");
            Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, lang);
            intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, maxResults);
            intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
            intent.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getContext().getPackageName());
            intent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 1500L);
            intent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 1200L);
            intent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS, 800L);
            if (Build.VERSION.SDK_INT >= 33) intent.putExtra(RecognizerIntent.EXTRA_MASK_OFFENSIVE_WORDS, false);
            rec.setRecognitionListener(new RecognitionListener() {
                @Override public void onReadyForSpeech(Bundle b) {}
                @Override public void onBeginningOfSpeech() {}
                @Override public void onRmsChanged(float v) {}
                @Override public void onBufferReceived(byte[] b) {}
                @Override public void onEndOfSpeech() {}
                @Override public void onEvent(int t, Bundle b) {}
                @Override public void onPartialResults(Bundle b) {
                    ArrayList<String> m = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    if (m != null) for (String x : m) if (x != null && !x.trim().isEmpty() && !partials.contains(x.trim())) partials.add(x.trim());
                }
                @Override public void onResults(Bundle b) {
                    finishListen(call, rec, done, b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION),
                        b.getFloatArray(SpeechRecognizer.CONFIDENCE_SCORES), partials, null);
                }
                @Override public void onError(int err) {
                    String e = err == SpeechRecognizer.ERROR_NO_MATCH ? "no-match"
                        : err == SpeechRecognizer.ERROR_SPEECH_TIMEOUT ? "no-speech"
                        : err == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS ? "not-allowed"
                        : (err == SpeechRecognizer.ERROR_NETWORK || err == SpeechRecognizer.ERROR_NETWORK_TIMEOUT || err == SpeechRecognizer.ERROR_SERVER) ? "network"
                        : "error-" + err;
                    finishListen(call, rec, done, null, null, partials, e);
                }
            });
            try { rec.startListening(intent); } catch (Exception ex) { finishListen(call, rec, done, null, null, partials, String.valueOf(ex.getMessage())); return; }
            main.postDelayed(stopper, timeoutMs);
            main.postDelayed(killer, timeoutMs + 2500);
        });
    }

    private void finishListen(PluginCall call, SpeechRecognizer rec, boolean[] done, ArrayList<String> matches, float[] conf, ArrayList<String> partials, String error) {
        if (done[0]) return;
        done[0] = true;
        main.removeCallbacksAndMessages(null);
        JSArray m = new JSArray(), c = new JSArray(), p = new JSArray();
        if (matches != null) for (String x : matches) if (x != null && !x.trim().isEmpty()) m.put(x.trim());
        if (conf != null) for (float f : conf) { try { c.put((double) f); } catch (Exception ignored) {} }
        for (String x : partials) p.put(x);
        JSObject r = new JSObject();
        r.put("matches", m); r.put("confidence", c); r.put("partials", p);
        if (error != null) r.put("error", error);
        call.resolve(r);
        main.post(() -> { try { rec.destroy(); } catch (Exception ignored) {} if (recognizer == rec) recognizer = null; });
    }

    @PluginMethod
    public void stopListen(PluginCall call) {
        main.post(() -> { if (recognizer != null) { try { recognizer.stopListening(); } catch (Exception ignored) {} } call.resolve(); });
    }
}
