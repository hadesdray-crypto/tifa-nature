package fr.tifanature.app.silence.potoken

import android.content.Context
import android.os.Handler
import android.os.Looper
import fr.tifanature.app.silence.Guard
import org.schabi.newpipe.extractor.NewPipe
import org.schabi.newpipe.extractor.services.youtube.InnertubeClientRequestInfo
import org.schabi.newpipe.extractor.services.youtube.PoTokenProvider
import org.schabi.newpipe.extractor.services.youtube.PoTokenResult
import org.schabi.newpipe.extractor.services.youtube.YoutubeParsingHelper
import java.util.concurrent.TimeUnit

/**
 * Donne à l'extracteur les poTokens du client « web » : visitorData + jeton de lecture + jeton de flux.
 * Sans eux, YouTube répond « Sign in to confirm you're not a bot » et coupe les flux (HTTP 403).
 */
object PoTokenProviderImpl : PoTokenProvider {
    private lateinit var app: Context
    @Volatile private var webViewBroken = false
    private val lock = Any()
    private var generator: PoTokenWebView? = null
    private var visitorData: String? = null
    private var streamingPot: String? = null

    fun install(context: Context) { app = context.applicationContext }

    override fun getWebClientPoToken(videoId: String): PoTokenResult? {
        if (webViewBroken || !::app.isInitialized) return null
        if (Looper.myLooper() == Looper.getMainLooper()) return null   // on bloque : jamais sur le thread principal
        return try {
            obtain(videoId, forceRecreate = false)
        } catch (e: BadWebViewException) {
            Guard.log("poToken : WebView inutilisable, on continue sans (${e.message?.take(120)})")
            webViewBroken = true; null
        } catch (e: Throwable) {
            Guard.log("poToken : échec ${e.javaClass.simpleName} ${e.message?.take(120)}")
            null
        }
    }

    private fun obtain(videoId: String, forceRecreate: Boolean): PoTokenResult {
        val (gen, visitor, streaming, recreated) = synchronized(lock) {
            val recreate = generator == null || forceRecreate || generator!!.isExpired()
            if (recreate) {
                val info = InnertubeClientRequestInfo.ofWebClient()
                info.clientInfo.clientVersion = YoutubeParsingHelper.getClientVersion()
                val v = YoutubeParsingHelper.getVisitorDataFromInnertube(
                    info, NewPipe.getPreferredLocalization(), NewPipe.getPreferredContentCountry(),
                    YoutubeParsingHelper.getYouTubeHeaders(), YoutubeParsingHelper.YOUTUBEI_V1_URL, null, false,
                )
                generator?.let { old -> Handler(Looper.getMainLooper()).post { old.close() } }
                val g = unwrap { PoTokenWebView.create(app).get(40, TimeUnit.SECONDS) }
                val s = unwrap { g.generatePoToken(v).get(20, TimeUnit.SECONDS) }   // le jeton de flux se génère en premier, une fois
                generator = g; visitorData = v; streamingPot = s
                Guard.log("poToken : générateur prêt")
            }
            Quad(generator!!, visitorData!!, streamingPot!!, recreate)
        }
        val playerPot = try {
            unwrap { gen.generatePoToken(videoId).get(20, TimeUnit.SECONDS) }
        } catch (t: Throwable) {
            if (recreated || t is BadWebViewException) throw t
            Guard.log("poToken : nouvel essai avec un générateur neuf (${t.javaClass.simpleName})")
            return obtain(videoId, forceRecreate = true)
        }
        return PoTokenResult(visitor, playerPot, streaming)
    }

    private data class Quad(val g: PoTokenWebView, val v: String, val s: String, val r: Boolean)

    /** Les futures emballent l'erreur réelle dans ExecutionException : on la ressort. */
    private inline fun <T> unwrap(block: () -> T): T = try { block() } catch (e: java.util.concurrent.ExecutionException) { throw e.cause ?: e }
}
