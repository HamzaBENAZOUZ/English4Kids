package io.github.hamzabenazouz.englishfighter.app;

import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;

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
 *    (LibreTube « Send to English Fighter » : vidéo + sous-titres).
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

    @PluginMethod
    public void openUrl(PluginCall call) {
        Intent web = new Intent(Intent.ACTION_VIEW, Uri.parse(call.getString("url")));
        web.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try { getContext().startActivity(web); call.resolve(); } catch (Exception e) { call.reject(e.getMessage()); }
    }
}
