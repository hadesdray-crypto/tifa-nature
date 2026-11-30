package fr.tifanature.app.silence;

import android.os.Handler;
import android.os.Looper;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Pont entre l'appli (JavaScript) et le cœur « Silence, ça pousse ! ». */
@CapacitorPlugin(name = "Silence")
public class SilencePlugin extends Plugin {
    private final SilenceCore core = new SilenceCore();
    private final ExecutorService travail = Executors.newFixedThreadPool(2);
    private final ExecutorService enregistrement = Executors.newSingleThreadExecutor();

    private File dossier() { File d = new File(getContext().getFilesDir(), "silence"); d.mkdirs(); return d; }

    @PluginMethod
    public void chaine(PluginCall call) {
        Integer pg = null;
        try { pg = call.getInt("page"); } catch (Exception e) { pg = null; }
        final int page = pg == null ? 1 : pg;
        final boolean debut = page <= 1;
        travail.execute(() -> {
            try {
                boolean[] encore = new boolean[1];
                List<SilenceCore.Video> l = core.chaine(debut, encore);
                JSArray a = new JSArray();
                for (SilenceCore.Video v : l) {
                    JSObject o = new JSObject();
                    o.put("id", v.id); o.put("titre", v.titre); o.put("date", v.date); o.put("duree", v.duree);
                    o.put("description", v.description); o.put("miniature", v.miniature);
                    a.put(o);
                }
                JSObject r = new JSObject(); r.put("videos", a); r.put("suite", encore[0] ? (Object) (page + 1) : org.json.JSONObject.NULL);
                call.resolve(r);
            } catch (Throwable e) { call.reject("Liste indisponible : " + e.getMessage()); }
        });
    }

    @PluginMethod
    public void flux(PluginCall call) {
        final String id = call.getString("id");
        if (id == null || !id.matches("[A-Za-z0-9_-]{6,20}")) { call.reject("identifiant de vidéo invalide"); return; }
        travail.execute(() -> {
            try {
                SilenceCore.Flux f = core.flux(id);
                int port = core.relais();
                JSObject r = new JSObject();
                r.put("url", "http://127.0.0.1:" + port + "/v/" + id);
                r.put("direct", f.url); r.put("titre", f.titre); r.put("description", f.description);
                r.put("duree", f.duree); r.put("resolution", f.resolution);
                call.resolve(r);
            } catch (Throwable e) { call.reject("Lecture sans pub indisponible : " + e.getMessage()); }
        });
    }

    @PluginMethod
    public void telecharger(PluginCall call) {
        final String id = call.getString("id");
        if (id == null || !id.matches("[A-Za-z0-9_-]{6,20}")) { call.reject("identifiant de vidéo invalide"); return; }
        call.setKeepAlive(false);
        enregistrement.execute(() -> {
            final Handler h = new Handler(Looper.getMainLooper());
            final long[] dernier = { -1 };
            try {
                File f = new File(dossier(), id + ".mp4");
                long taille = core.telecharger(id, f, (fait, total) -> {
                    int pc = total > 0 ? (int) (fait * 100 / total) : 0;
                    if (pc != dernier[0]) {
                        dernier[0] = pc;
                        JSObject e = new JSObject(); e.put("id", id); e.put("pourcent", pc);
                        h.post(() -> notifyListeners("progression", e));
                    }
                });
                JSObject r = new JSObject(); r.put("chemin", "file://" + f.getAbsolutePath()); r.put("taille", taille);
                call.resolve(r);
            } catch (Throwable e) { call.reject("Enregistrement impossible : " + e.getMessage()); }
        });
    }

    @PluginMethod
    public void supprimer(PluginCall call) {
        String id = call.getString("id");
        if (id == null || !id.matches("[A-Za-z0-9_-]{6,20}")) { call.reject("identifiant de vidéo invalide"); return; }
        File f = new File(dossier(), id + ".mp4");
        boolean ok = !f.exists() || f.delete();
        new File(dossier(), id + ".mp4.part").delete();
        JSObject r = new JSObject(); r.put("ok", ok); call.resolve(r);
    }

    @PluginMethod
    public void liste(PluginCall call) {
        JSArray a = new JSArray(); long tot = 0;
        File[] fs = dossier().listFiles();
        if (fs != null) for (File f : fs) {
            if (!f.getName().endsWith(".mp4")) continue;
            JSObject o = new JSObject();
            o.put("id", f.getName().replace(".mp4", "")); o.put("chemin", "file://" + f.getAbsolutePath()); o.put("taille", f.length());
            a.put(o); tot += f.length();
        }
        JSObject r = new JSObject(); r.put("videos", a); r.put("total", tot); call.resolve(r);
    }
}
