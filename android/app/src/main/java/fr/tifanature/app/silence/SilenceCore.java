package fr.tifanature.app.silence;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.Response;

import org.schabi.newpipe.extractor.InfoItem;
import org.schabi.newpipe.extractor.ListExtractor;
import org.schabi.newpipe.extractor.NewPipe;
import org.schabi.newpipe.extractor.Page;
import org.schabi.newpipe.extractor.ServiceList;
import org.schabi.newpipe.extractor.channel.ChannelInfo;
import org.schabi.newpipe.extractor.channel.tabs.ChannelTabInfo;
import org.schabi.newpipe.extractor.channel.tabs.ChannelTabs;
import org.schabi.newpipe.extractor.linkhandler.ListLinkHandler;
import org.schabi.newpipe.extractor.localization.ContentCountry;
import org.schabi.newpipe.extractor.localization.Localization;
import org.schabi.newpipe.extractor.stream.DeliveryMethod;
import org.schabi.newpipe.extractor.stream.StreamInfo;
import org.schabi.newpipe.extractor.stream.StreamInfoItem;
import org.schabi.newpipe.extractor.stream.VideoStream;

/**
 * Cœur « Silence, ça pousse ! » (sans Android) : liste des vidéos d'une chaîne, adresse de lecture sans pub,
 * petit relais local (127.0.0.1) qui transmet la vidéo au lecteur avec les bons en-têtes, et enregistrement sur le téléphone.
 */
public final class SilenceCore {
    public static final String CHAINE = "https://www.youtube.com/channel/UClDjpetF1cOldIxuwyeOF5A";
    private static boolean pret = false;
    private static DownloaderOk dl;

    private ListLinkHandler onglet;
    private Page suite;
    private final Map<String, String> adresses = new ConcurrentHashMap<>();
    private final Map<String, String[]> adressesHD = new ConcurrentHashMap<>();
    /** En-tête « navigateur » qui a marché pour lire les vidéos (pour le lecteur plein écran). */
    public String uaLecture() { return UAS[uaBon >= 0 ? uaBon : 0]; }
    private ServerSocket serveur;
    private int port = 0;
    /* en-têtes essayés dans l'ordre pour lire la vidéo ; le premier qui marche est gardé */
    private static final String[] UAS = {
        "com.google.ios.youtube/20.10.4 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X;)",
        "com.google.android.youtube/20.10.38 (Linux; U; Android 14) gzip",
        DownloaderOk.UA
    };
    private volatile int uaBon = -1;

    public static synchronized void init() {
        if (pret) return;
        dl = DownloaderOk.instance();
        NewPipe.init(dl, new Localization("fr"), new ContentCountry("FR"));
        pret = true;
    }

    /** Une vidéo de la liste. */
    public static final class Video {
        public String id, titre, date, description, miniature; public long duree;
    }

    /** page 0 = depuis le début ; sinon la suite. Rend la liste et s'il y a encore une suite. */
    public synchronized List<Video> chaine(boolean depuisDebut, boolean[] encore) throws Exception {
        init();
        List<? extends InfoItem> items;
        if (depuisDebut || onglet == null) {
            ChannelInfo ci = ChannelInfo.getInfo(ServiceList.YouTube, CHAINE);
            onglet = null;
            for (ListLinkHandler t : ci.getTabs()) {
                if (t.getContentFilters().contains(ChannelTabs.VIDEOS)) { onglet = t; break; }
            }
            if (onglet == null) throw new IOException("onglet des vidéos introuvable");
            ChannelTabInfo ti = ChannelTabInfo.getInfo(ServiceList.YouTube, onglet);
            items = ti.getRelatedItems(); suite = ti.getNextPage();
        } else {
            if (suite == null) { encore[0] = false; return new ArrayList<>(); }
            ListExtractor.InfoItemsPage<InfoItem> p = ChannelTabInfo.getMoreItems(ServiceList.YouTube, onglet, suite);
            items = p.getItems(); suite = p.getNextPage();
        }
        encore[0] = Page.isValid(suite);
        List<Video> out = new ArrayList<>();
        for (InfoItem it : items) {
            if (!(it instanceof StreamInfoItem)) continue;
            StreamInfoItem s = (StreamInfoItem) it;
            Video v = new Video();
            v.id = idDe(s.getUrl()); v.titre = s.getName(); v.duree = s.getDuration();
            v.date = s.getUploadDate() != null ? s.getUploadDate().offsetDateTime().toLocalDate().toString() : (s.getTextualUploadDate() != null ? s.getTextualUploadDate() : "");
            v.description = s.getShortDescription() != null ? s.getShortDescription() : "";
            v.miniature = "https://i.ytimg.com/vi/" + v.id + "/mqdefault.jpg";
            if (v.id != null) out.add(v);
        }
        /* le site traduit parfois les titres : on reprend le titre d'origine, en parallèle */
        java.util.concurrent.ExecutorService ex = java.util.concurrent.Executors.newFixedThreadPool(6);
        List<java.util.concurrent.Future<?>> fs = new ArrayList<>();
        for (Video v : out) fs.add(ex.submit(() -> { String t = titreOriginal(v.id); if (t != null) v.titre = t; }));
        for (java.util.concurrent.Future<?> f : fs) { try { f.get(15, java.util.concurrent.TimeUnit.SECONDS); } catch (Exception e) { /* titre traduit gardé */ } }
        ex.shutdownNow();
        return out;
    }

    private static final Map<String, String> titres = new ConcurrentHashMap<>();
    /** Titre d'origine (en français) d'une vidéo, par la fiche publique d'intégration du site. */
    static String titreOriginal(String id) {
        String t = titres.get(id); if (t != null) return t;
        try {
            OkHttpClient c = dl != null ? dl.client : new OkHttpClient();
            Request r = new Request.Builder().url("https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=" + id).header("User-Agent", DownloaderOk.UA).build();
            try (Response rr = c.newCall(r).execute()) {
                if (!rr.isSuccessful() || rr.body() == null) return null;
                String o = champJson(rr.body().string(), "title");
                if (o != null) { titres.put(id, o); return o; }
            }
        } catch (Exception e) { /* rien */ }
        return null;
    }

    /** Lit un champ texte simple d'un JSON (échappements \\uXXXX, \\", \\\\ gérés). */
    public static String champJson(String js, String cle) {
        int i = js.indexOf("\"" + cle + "\""); if (i < 0) return null;
        i = js.indexOf(':', i); if (i < 0) return null;
        i++; while (i < js.length() && Character.isWhitespace(js.charAt(i))) i++;
        if (i >= js.length() || js.charAt(i) != '"') return null;   /* valeur nulle ou non texte */
        StringBuilder b = new StringBuilder();
        for (int k = i + 1; k < js.length(); k++) {
            char c = js.charAt(k);
            if (c == '"') return b.toString();
            if (c == '\\' && k + 1 < js.length()) {
                char n = js.charAt(++k);
                if (n == 'u' && k + 4 < js.length()) { b.append((char) Integer.parseInt(js.substring(k + 1, k + 5), 16)); k += 4; }
                else if (n == 'n') b.append('\n'); else if (n == 't') b.append('\t'); else b.append(n);
            } else b.append(c);
        }
        return null;
    }

    static String idDe(String url) {
        if (url == null) return null;
        int i = url.indexOf("v=");
        if (i >= 0) { String s = url.substring(i + 2); int a = s.indexOf('&'); return a >= 0 ? s.substring(0, a) : s; }
        int j = url.lastIndexOf('/'); return j >= 0 ? url.substring(j + 1) : url;
    }

    /** Informations d'une vidéo et meilleure adresse « tout en un » (image + son), 720p au plus. */
    public static final class Flux { public String id, url, titre, description, resolution, videoHD, audioHD, resolutionHD; public long duree; }

    public Flux flux(String id) throws Exception {
        init();
        StreamInfo si = StreamInfo.getInfo(ServiceList.YouTube, "https://www.youtube.com/watch?v=" + id);
        VideoStream best = null; int bestH = -1;
        for (VideoStream v : si.getVideoStreams()) {
            if (v.isVideoOnly() || v.getDeliveryMethod() != DeliveryMethod.PROGRESSIVE_HTTP || !v.isUrl()) continue;
            int h = hauteur(v.getResolution());
            boolean mp4 = v.getFormat() != null && "mp4".equalsIgnoreCase(v.getFormat().getSuffix());
            int score = (h > 720 ? -1 : h) + (mp4 ? 5000 : 0);
            if (score > bestH) { bestH = score; best = v; }
        }
        /* haute qualité : image seule (mp4, 720p au plus) + son seul (m4a), assemblés par le lecteur ou à l'enregistrement */
        VideoStream hv = null; int hh = -1;
        for (VideoStream v : si.getVideoOnlyStreams()) {
            if (v.getDeliveryMethod() != DeliveryMethod.PROGRESSIVE_HTTP || !v.isUrl() || v.getFormat() == null) continue;
            if (!"mp4".equalsIgnoreCase(v.getFormat().getSuffix())) continue;
            String codec = v.getCodec() == null ? "" : v.getCodec().toLowerCase(Locale.ROOT);
            if (!codec.isEmpty() && !codec.startsWith("avc")) continue;
            int h = hauteur(v.getResolution()); if (h > 720) continue;
            if (h > hh) { hh = h; hv = v; }
        }
        org.schabi.newpipe.extractor.stream.AudioStream ha = null; int hb = -1;
        for (org.schabi.newpipe.extractor.stream.AudioStream a : si.getAudioStreams()) {
            if (a.getDeliveryMethod() != DeliveryMethod.PROGRESSIVE_HTTP || !a.isUrl() || a.getFormat() == null) continue;
            if (!"m4a".equalsIgnoreCase(a.getFormat().getSuffix())) continue;
            String piste = a.getAudioTrackId();
            if (piste != null && a.getAudioTrackType() != null && a.getAudioTrackType() != org.schabi.newpipe.extractor.stream.AudioTrackType.ORIGINAL) continue;
            if (a.getAverageBitrate() > hb) { hb = a.getAverageBitrate(); ha = a; }
        }
        if (best == null && (hv == null || ha == null)) throw new IOException("aucun flux lisible");
        Flux f = new Flux();
        if (hv != null && ha != null) { f.videoHD = hv.getContent(); f.audioHD = ha.getContent(); f.resolutionHD = hv.getResolution(); adressesHD.put(id, new String[] { f.videoHD, f.audioHD }); }
        if (best == null) { f.id = id; f.titre = si.getName(); String t0 = titreOriginal(id); if (t0 != null) f.titre = t0; f.duree = si.getDuration(); f.description = si.getDescription() != null ? si.getDescription().content() : ""; return f; }
        f.id = id; f.url = best.getContent(); f.titre = si.getName(); String to = titreOriginal(id); if (to != null) f.titre = to; f.duree = si.getDuration(); f.resolution = best.getResolution();
        f.description = si.getDescription() != null ? si.getDescription().content() : "";
        adresses.put(id, f.url);
        return f;
    }

    static int hauteur(String r) {
        if (r == null) return 0; StringBuilder b = new StringBuilder();
        for (char c : r.toCharArray()) { if (Character.isDigit(c)) b.append(c); else if (b.length() > 0) break; }
        try { return Integer.parseInt(b.toString()); } catch (Exception e) { return 0; }
    }

    /* ---------------- Relais local : http://127.0.0.1:port/v/ID ---------------- */
    public synchronized int relais() throws IOException {
        if (serveur != null && !serveur.isClosed()) return port;
        serveur = new ServerSocket(0, 16, InetAddress.getByName("127.0.0.1"));
        port = serveur.getLocalPort();
        Thread t = new Thread(() -> {
            while (!serveur.isClosed()) {
                try { Socket s = serveur.accept(); new Thread(() -> servir(s), "silence-relais").start(); } catch (IOException e) { /* fermé */ }
            }
        }, "silence-ecoute");
        t.setDaemon(true); t.start();
        return port;
    }

    private void servir(Socket s) {
        try (Socket so = s; InputStream in = so.getInputStream(); OutputStream out = so.getOutputStream()) {
            so.setSoTimeout(60000);
            String ligne = lireLigne(in); if (ligne == null) return;
            String range = null, l;
            while ((l = lireLigne(in)) != null && l.length() > 0) {
                if (l.toLowerCase(Locale.ROOT).startsWith("range:")) range = l.substring(6).trim();
            }
            String[] p = ligne.split(" ");
            String chemin = p.length > 1 ? p[1] : "/";
            String id = chemin.startsWith("/v/") ? chemin.substring(3).split("[?#]")[0] : null;
            String url = id != null ? adresses.get(id) : null;
            if (url == null) { out.write("HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n".getBytes()); return; }
            Response r = ouvrir(url, range);
            if (r == null) { out.write("HTTP/1.1 502 Bad Gateway\r\nContent-Length: 0\r\nConnection: close\r\n\r\n".getBytes()); return; }
            try (Response rr = r) {
                StringBuilder h = new StringBuilder();
                h.append("HTTP/1.1 ").append(rr.code()).append(rr.code() == 206 ? " Partial Content" : " OK").append("\r\n");
                h.append("Content-Type: video/mp4\r\nAccept-Ranges: bytes\r\nAccess-Control-Allow-Origin: *\r\nConnection: close\r\n");
                String cl = rr.header("Content-Length"), cr = rr.header("Content-Range");
                if (cl != null) h.append("Content-Length: ").append(cl).append("\r\n");
                if (cr != null) h.append("Content-Range: ").append(cr).append("\r\n");
                h.append("\r\n");
                out.write(h.toString().getBytes());
                if (rr.body() != null) {
                    InputStream bi = rr.body().byteStream(); byte[] buf = new byte[65536]; int n;
                    while ((n = bi.read(buf)) > 0) out.write(buf, 0, n);
                }
                out.flush();
            }
        } catch (Exception e) { /* lecteur fermé ou réseau coupé */ }
    }

    private static String lireLigne(InputStream in) throws IOException {
        StringBuilder b = new StringBuilder(); int c;
        while ((c = in.read()) >= 0) { if (c == '\n') break; if (c != '\r') b.append((char) c); }
        return (c < 0 && b.length() == 0) ? null : b.toString();
    }

    /** Ouvre l'adresse de la vidéo en essayant les en-têtes connus ; garde celui qui marche. */
    Response ouvrir(String url, String range) {
        OkHttpClient c = dl != null ? dl.client : new OkHttpClient();
        int depart = uaBon >= 0 ? uaBon : 0;
        for (int k = 0; k < UAS.length; k++) {
            int i = (depart + k) % UAS.length;
            try {
                Request.Builder b = new Request.Builder().url(url).header("User-Agent", UAS[i]);
                if (range != null) b.header("Range", range);
                Response r = c.newCall(b.build()).execute();
                if (r.isSuccessful()) { uaBon = i; return r; }
                r.close();
            } catch (IOException e) { /* suivant */ }
        }
        return null;
    }

    /** Enregistre la vidéo dans un fichier, par morceaux de 8 Mo (le site freine les gros morceaux). */
    public interface Progres { void p(long fait, long total); }

    public long telecharger(String id, File dest, Progres pr) throws Exception {
        String url = adresses.get(id);
        if (url == null) url = flux(id).url;
        if (url == null) throw new IOException("pas de version normale pour cette vidéo");
        return telechargerUrl(url, dest, pr);
    }

    /** Haute qualité : enregistre l'image et le son à part (l'assemblage se fait sur le téléphone). */
    public long[] telechargerHD(String id, File video, File audio, Progres pr) throws Exception {
        String[] u = adressesHD.get(id);
        if (u == null) { flux(id); u = adressesHD.get(id); }
        if (u == null) throw new IOException("pas de haute qualité pour cette vidéo");
        final long[] tv = { 0 };
        long a = telechargerUrl(u[0], video, (f, t) -> { tv[0] = t; if (pr != null) pr.p(f, t * 11 / 10); });
        long b = telechargerUrl(u[1], audio, (f, t) -> { if (pr != null) pr.p(tv[0] + f / 10, tv[0] * 11 / 10); });
        return new long[] { a, b };
    }

    public long telechargerUrl(String url, File dest, Progres pr) throws Exception {
        File tmp = new File(dest.getPath() + ".part");
        long total = -1, fait = 0, morceau = 8L * 1024 * 1024;
        try (OutputStream o = new FileOutputStream(tmp)) {
            while (total < 0 || fait < total) {
                Response r = ouvrir(url, "bytes=" + fait + "-" + (fait + morceau - 1));
                if (r == null) throw new IOException("téléchargement refusé");
                try (Response rr = r) {
                    String cr = rr.header("Content-Range");
                    if (cr != null && cr.contains("/")) total = Long.parseLong(cr.substring(cr.lastIndexOf('/') + 1).trim());
                    else if (total < 0) { String cl = rr.header("Content-Length"); total = cl != null ? Long.parseLong(cl) : 0; }
                    InputStream bi = rr.body().byteStream(); byte[] buf = new byte[65536]; int n; long avant = fait;
                    while ((n = bi.read(buf)) > 0) { o.write(buf, 0, n); fait += n; if (pr != null) pr.p(fait, total); }
                    if (fait == avant) throw new IOException("téléchargement interrompu");
                    if (rr.code() == 200) break;   /* le serveur a tout envoyé d'un coup */
                }
            }
        }
        if (dest.exists()) dest.delete();
        if (!tmp.renameTo(dest)) throw new IOException("enregistrement impossible");
        return dest.length();
    }

    public Map<String, Object> etat() { Map<String, Object> m = new HashMap<>(); m.put("port", port); m.put("ua", uaBon); return m; }
}
