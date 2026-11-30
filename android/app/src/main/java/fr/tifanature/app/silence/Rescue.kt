package fr.tifanature.app.silence

import com.google.android.exoplayer2.MediaItem
import com.google.android.exoplayer2.source.MediaSource
import com.google.android.exoplayer2.source.ProgressiveMediaSource
import com.google.android.exoplayer2.source.hls.HlsMediaSource
import com.google.android.exoplayer2.upstream.DefaultHttpDataSource
import okhttp3.Request
import org.json.JSONObject
import java.util.concurrent.TimeUnit

/**
 * Plan B de lecture (repris de YouPub) : quand l'extraction directe échoue, on demande la vidéo
 * à un serveur Piped ou Invidious qui répond, et on lit le flux qu'il donne. Sans pub.
 */
object Rescue {
    data class Plan(val via: String, val source: MediaSource)

    private val http by lazy {
        DownloaderOk.instance().client.newBuilder()
            .connectTimeout(6, TimeUnit.SECONDS).readTimeout(8, TimeUnit.SECONDS).callTimeout(10, TimeUnit.SECONDS).build()
    }
    private val factory = DefaultHttpDataSource.Factory().setUserAgent(DownloaderOk.UA).setAllowCrossProtocolRedirects(true)
    private val pipedStatic = listOf("https://pipedapi.kavin.rocks", "https://pipedapi.adminforge.de", "https://pipedapi.leptons.xyz")
    private val invidiousStatic = listOf("https://yt.chocolatemoo53.com", "https://inv.nadeko.net", "https://invidious.nerdvpn.de", "https://yewtu.be")
    @Volatile private var pipedApis: List<String> = pipedStatic
    @Volatile private var invidious: List<String> = invidiousStatic
    private var majTime = 0L
    @Volatile var dernier: String? = null

    /** Listes à jour des serveurs (pages publiques), gardées 12 h. */
    private fun rafraichir() {
        if (System.currentTimeMillis() - majTime < 12 * 3600_000L) return
        majTime = System.currentTimeMillis()
        try {
            val t = texte("https://raw.githubusercontent.com/TeamPiped/documentation/main/content/docs/public-instances/index.md")
            if (t != null) {
                val f = Regex("https://[a-z0-9.-]*pipedapi[a-z0-9.-]*|https://api\\.piped[a-z0-9.-]*").findAll(t).map { it.value.trimEnd('/') }.distinct().toList()
                if (f.size >= 2) pipedApis = (f + pipedStatic).distinct()
            }
        } catch (e: Throwable) { Guard.log("Secours : liste Piped non mise à jour") }
        try {
            val t = texte("https://api.invidious.io/instances.json?sort_by=health")
            if (t != null) {
                val f = Regex("\\[\"([a-z0-9.-]+)\",\\{[^\\[]*?\"type\":\"https\"").findAll(t).map { "https://" + it.groupValues[1] }.distinct().toList()
                if (f.isNotEmpty()) invidious = (f + invidiousStatic).distinct()
            }
        } catch (e: Throwable) { Guard.log("Secours : liste Invidious non mise à jour") }
    }

    private fun texte(url: String): String? =
        http.newCall(Request.Builder().url(url).header("User-Agent", DownloaderOk.UA).build()).execute().use { if (it.isSuccessful) it.body?.string() else null }

    private fun get(url: String): JSONObject? = texte(url)?.let { try { JSONObject(it) } catch (e: Exception) { null } }

    /** À appeler hors du fil principal. Rend le premier flux utilisable, ou null. */
    fun trouver(id: String): Plan? {
        rafraichir()
        val ordre = (listOfNotNull(dernier) + pipedApis + invidious).distinct()
        val debut = System.currentTimeMillis()
        for (base in ordre) {
            if (System.currentTimeMillis() - debut > 45_000) break
            val p = try { if (base in pipedApis) piped(base, id) else inv(base, id) } catch (e: Throwable) { null }
            if (p != null) { dernier = base; Guard.log("Secours OK via ${p.via}"); return p }
        }
        return null
    }

    private fun piped(api: String, id: String): Plan? {
        val o = get("$api/streams/$id") ?: return null
        if (o.has("error")) return null
        val hls = o.optString("hls")
        if (hls.isNotEmpty() && hls != "null") return Plan(api.removePrefix("https://"), HlsMediaSource.Factory(factory).createMediaSource(MediaItem.fromUri(hls)))
        val vids = o.optJSONArray("videoStreams") ?: return null
        var u: String? = null; var h = -1
        for (i in 0 until vids.length()) {
            val v = vids.getJSONObject(i); if (v.optBoolean("videoOnly")) continue
            val q = v.optString("quality").removeSuffix("p").toIntOrNull() ?: 0
            if (q in (h + 1)..720) { h = q; u = v.optString("url") }
        }
        return u?.let { Plan(api.removePrefix("https://"), ProgressiveMediaSource.Factory(factory).createMediaSource(MediaItem.fromUri(it))) }
    }

    private fun inv(base: String, id: String): Plan? {
        val o = get("$base/api/v1/videos/$id?local=true") ?: return null
        if (o.has("error")) return null
        val fs = o.optJSONArray("formatStreams") ?: return null
        var u: String? = null; var h = -1
        for (i in 0 until fs.length()) {
            val f = fs.getJSONObject(i)
            val q = f.optString("qualityLabel").removeSuffix("p").substringBefore(' ').toIntOrNull() ?: 0
            if (q > h && f.optString("type").startsWith("video/mp4")) { h = q; u = f.optString("url") }
        }
        return u?.let { Plan(base.removePrefix("https://"), ProgressiveMediaSource.Factory(factory).createMediaSource(MediaItem.fromUri(if (it.startsWith("/")) base + it else it))) }
    }
}
