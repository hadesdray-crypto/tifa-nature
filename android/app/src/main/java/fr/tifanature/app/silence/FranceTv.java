package fr.tifanature.app.silence;

import java.io.IOException;
import java.net.URLEncoder;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.Response;

/**
 * Émissions complètes (France.tv) et version pour les enfants (Lumni) de « Silence, ça pousse ! » :
 * liste des vidéos et adresse de lecture directe (flux découpé, sans pub, sans protection).
 */
public final class FranceTv {
    public static final String EMISSIONS = "https://www.france.tv/france-5/silence-ca-pousse/";
    public static final String ENFANTS = "https://www.lumni.fr/programme/silence-ca-pousse-junior";
    private static final Map<String, Video> infos = new ConcurrentHashMap<>();
    private static final Map<String, String> idsPages = new ConcurrentHashMap<>();

    public static final class Video { public String id, page, titre, sousTitre, image, date, domaine; public long duree; }

    static OkHttpClient http() { return DownloaderOk.instance().client; }

    static String texte(String url) throws IOException {
        Request r = new Request.Builder().url(url).header("User-Agent", DownloaderOk.UA).header("Accept-Language", "fr-FR,fr;q=0.9").build();
        try (Response rr = http().newCall(r).execute()) {
            if (!rr.isSuccessful() || rr.body() == null) throw new IOException("réponse " + rr.code());
            return rr.body().string();
        }
    }

    /** rubrique : "emissions" (France.tv) ou "enfants" (Lumni). */
    public static List<Video> liste(String rubrique) throws Exception {
        boolean enfants = "enfants".equals(rubrique);
        String page = texte(enfants ? ENFANTS : EMISSIONS);
        Pattern p = enfants ? Pattern.compile("/video/([a-z0-9-]+)") : Pattern.compile("/france-5/silence-ca-pousse/([0-9]+-[a-z0-9-]+)\\.html");
        Map<String, String> pages = new LinkedHashMap<>();
        Matcher m = p.matcher(page);
        while (m.find()) {
            String u = enfants ? "https://www.lumni.fr/video/" + m.group(1) : "https://www.france.tv/france-5/silence-ca-pousse/" + m.group(1) + ".html";
            pages.put(u, m.group(1));
        }
        ExecutorService ex = Executors.newFixedThreadPool(6);
        List<Future<Video>> fs = new ArrayList<>();
        for (String u : pages.keySet()) fs.add(ex.submit(() -> infoPage(u, enfants ? "www.lumni.fr" : "www.france.tv")));
        List<Video> out = new ArrayList<>();
        for (Future<Video> f : fs) { try { Video v = f.get(25, TimeUnit.SECONDS); if (v != null) out.add(v); } catch (Exception e) { /* vidéo ignorée */ } }
        ex.shutdownNow();
        return out;
    }

    /** Identifiant de la vidéo sur la page, puis ses informations (titre, durée, image). */
    static Video infoPage(String pageUrl, String domaine) throws Exception {
        String id = idsPages.get(pageUrl);
        if (id == null) {
            String h = texte(pageUrl);
            Matcher m = Pattern.compile("data-factoryid\\s*=\\s*[\"']([0-9a-f-]{36})").matcher(h);
            if (m.find()) id = m.group(1);
            else {
                m = Pattern.compile("options\\\\?\"\\s*:\\s*\\{\\\\?\"id\\\\?\"\\s*:\\s*\\\\?\"([0-9a-f-]{36})").matcher(h);
                if (m.find()) id = m.group(1);
            }
            if (id == null) return null;
            idsPages.put(pageUrl, id);
        }
        Video v = infos.get(id);
        if (v != null) return v;
        String js = texte("https://k7.ftven.fr/videos/" + id + "?device_type=mobile&browser=safari&domain=" + domaine);
        v = new Video();
        v.id = id; v.page = pageUrl; v.domaine = domaine;
        int im = js.indexOf("\"meta\""); String meta = im >= 0 ? js.substring(im) : js;
        int iv = js.indexOf("\"video\""); String vid = iv >= 0 ? js.substring(iv) : js;
        v.titre = SilenceCore.champJson(meta, "title");
        v.sousTitre = SilenceCore.champJson(meta, "additional_title");
        v.image = SilenceCore.champJson(meta, "image_url");
        v.date = SilenceCore.champJson(meta, "broadcasted_at");
        String d = nombre(vid, "duration");
        v.duree = d != null ? Long.parseLong(d) : 0;
        if (js.contains("\"drm\":true")) return null;   /* vidéo protégée : on ne la montre pas */
        infos.put(id, v);
        return v;
    }

    static String nombre(String js, String cle) {
        Matcher m = Pattern.compile("\"" + cle + "\"\\s*:\\s*([0-9]+)").matcher(js);
        return m.find() ? m.group(1) : null;
    }

    /** Adresse signée du flux (valable quelques heures). */
    public static String flux(String id, String domaine) throws Exception {
        String js = texte("https://k7.ftven.fr/videos/" + id + "?device_type=mobile&browser=safari&domain=" + (domaine == null ? "www.france.tv" : domaine));
        if (js.contains("\"drm\":true")) throw new IOException("vidéo protégée");
        int iv = js.indexOf("\"video\""); if (iv < 0) throw new IOException("vidéo indisponible");
        String url = SilenceCore.champJson(js.substring(js.indexOf("\"url\"", iv) - 1), "url");
        if (url == null) throw new IOException("adresse introuvable");
        String jeton = SilenceCore.champJson(js, "akamai");
        if (jeton == null) { Matcher m = Pattern.compile("\"token\"\\s*:\\s*\"(https[^\"]+)\"").matcher(js); if (m.find()) jeton = m.group(1).replace("\\/", "/"); }
        if (jeton != null) {
            String sep = jeton.contains("?") ? "&" : "?";
            String s = texte(jeton + sep + "url=" + URLEncoder.encode(url, "UTF-8"));
            String signe = SilenceCore.champJson(s, "url");
            if (signe != null) url = signe;
        }
        return url;
    }
}
