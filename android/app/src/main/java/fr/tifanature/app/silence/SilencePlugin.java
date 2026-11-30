package fr.tifanature.app.silence;

import android.content.Intent;
import android.os.Handler;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.annotation.ActivityCallback;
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

    @Override
    public void load() {
        /* jetons de preuve demandés par YouTube (repris de YouPub) : sans eux certains flux sont coupés */
        try {
            SilenceCore.init();
            fr.tifanature.app.silence.potoken.PoTokenProviderImpl.INSTANCE.install(getContext());
            org.schabi.newpipe.extractor.services.youtube.extractors.YoutubeStreamExtractor.setPoTokenProvider(fr.tifanature.app.silence.potoken.PoTokenProviderImpl.INSTANCE);
        } catch (Throwable e) { Guard.log("poToken : installation impossible " + e); }
    }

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
        final boolean hd = "720".equals(call.getString("qualite", "360"));
        enregistrement.execute(() -> {
            final Handler h = new Handler(Looper.getMainLooper());
            final long[] dernier = { -1 };
            try {
                File f = new File(dossier(), id + ".mp4");
                SilenceCore.Progres pr = (fait, total) -> {
                    int pc = total > 0 ? (int) Math.min(99, fait * 100 / total) : 0;
                    if (pc != dernier[0]) {
                        dernier[0] = pc;
                        JSObject e = new JSObject(); e.put("id", id); e.put("pourcent", pc);
                        h.post(() -> notifyListeners("progression", e));
                    }
                };
                long taille;
                if (hd) {
                    File v = new File(dossier(), id + ".v.tmp"), a = new File(dossier(), id + ".a.tmp"), o = new File(dossier(), id + ".mp4.part");
                    try {
                        core.telechargerHD(id, v, a, pr);
                        Assembleur.assembler(v, a, o);
                        if (f.exists()) f.delete();
                        if (!o.renameTo(f)) throw new java.io.IOException("enregistrement impossible");
                    } finally { v.delete(); a.delete(); o.delete(); }
                    taille = f.length();
                } else taille = core.telecharger(id, f, pr);
                JSObject fin = new JSObject(); fin.put("id", id); fin.put("pourcent", 100);
                h.post(() -> notifyListeners("progression", fin));
                JSObject r = new JSObject(); r.put("chemin", "file://" + f.getAbsolutePath()); r.put("taille", taille);
                call.resolve(r);
            } catch (Throwable e) { call.reject("Enregistrement impossible : " + e.getMessage()); }
        });
    }

    /** Émissions complètes (France.tv) ou vidéos pour les enfants (Lumni). */
    @PluginMethod
    public void francetv(PluginCall call) {
        final String rub = "enfants".equals(call.getString("rubrique")) ? "enfants" : "emissions";
        travail.execute(() -> {
            try {
                JSArray a = new JSArray();
                for (FranceTv.Video v : FranceTv.liste(rub)) {
                    JSObject o = new JSObject();
                    o.put("id", v.id); o.put("page", v.page); o.put("titre", v.titre); o.put("sousTitre", v.sousTitre);
                    o.put("image", v.image); o.put("date", v.date); o.put("duree", v.duree); o.put("domaine", v.domaine);
                    a.put(o);
                }
                JSObject r = new JSObject(); r.put("videos", a); call.resolve(r);
            } catch (Throwable e) { call.reject("Liste indisponible : " + e.getMessage()); }
        });
    }

    @PluginMethod
    public void capacites(PluginCall call) {
        JSObject r = new JSObject(); r.put("lecteur", true); r.put("hd", true); r.put("francetv", true); call.resolve(r);
    }

    /** Ouvre le lecteur plein écran ; se résout à la fermeture avec { position (secondes), fini }. */
    @PluginMethod
    public void lire(PluginCall call) {
        if (Boolean.TRUE.equals(call.getBoolean("ftv", false))) {
            String fid = call.getString("id");
            if (fid == null || !fid.matches("[0-9a-f-]{36}")) { call.reject("identifiant de vidéo invalide"); return; }
            Intent it = new Intent(getContext(), LecteurActivity.class);
            it.putExtra("ftvId", fid);
            it.putExtra("domaine", call.getString("domaine", "www.france.tv"));
            it.putExtra("page", call.getString("page"));
            it.putExtra("position", (long) (call.getDouble("position", 0.0) * 1000));
            startActivityForResult(call, it, "lectureFinie");
            return;
        }
        final String id = call.getString("id");
        if (id == null || !id.matches("[A-Za-z0-9_-]{6,20}")) { call.reject("identifiant de vidéo invalide"); return; }
        double posS = call.getDouble("position", 0.0);
        String chemin = call.getString("chemin");
        File local = new File(dossier(), id + ".mp4");
        if (chemin == null && local.exists()) chemin = "file://" + local.getAbsolutePath();
        Intent it = new Intent(getContext(), LecteurActivity.class);
        it.putExtra("id", id);
        it.putExtra("position", (long) (posS * 1000));
        it.putExtra("qualite", call.getString("qualite", "720"));
        if (chemin != null) it.putExtra("chemin", chemin);
        startActivityForResult(call, it, "lectureFinie");
    }

    @ActivityCallback
    private void lectureFinie(PluginCall call, ActivityResult res) {
        if (call == null) return;
        JSObject r = new JSObject();
        Intent d = res.getData();
        r.put("position", d != null ? d.getLongExtra("position", 0) / 1000.0 : 0);
        r.put("fini", d != null && d.getBooleanExtra("fini", false));
        call.resolve(r);
    }

    @PluginMethod
    public void supprimer(PluginCall call) {
        String id = call.getString("id");
        if (id == null || !id.matches("[A-Za-z0-9_-]{6,20}")) { call.reject("identifiant de vidéo invalide"); return; }
        File f = new File(dossier(), id + ".mp4");
        boolean ok = !f.exists() || f.delete();
        new File(dossier(), id + ".mp4.part").delete(); new File(dossier(), id + ".v.tmp").delete(); new File(dossier(), id + ".a.tmp").delete();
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
