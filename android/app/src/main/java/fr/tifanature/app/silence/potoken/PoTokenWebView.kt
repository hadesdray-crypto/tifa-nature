package fr.tifanature.app.silence.potoken

import android.annotation.SuppressLint
import android.content.Context
import android.os.Handler
import android.os.Looper
import android.webkit.ConsoleMessage
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import fr.tifanature.app.silence.DownloaderOk
import fr.tifanature.app.silence.Guard
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.CompletableFuture
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors

class PoTokenException(message: String) : Exception(message)
/** Le WebView du système est trop vieux ou cassé : inutile de réessayer. */
class BadWebViewException(message: String) : Exception(message)

/**
 * Fabrique les « poTokens » exigés par YouTube (preuve que la demande vient d'un vrai navigateur).
 * Un WebView invisible charge le programme BotGuard de YouTube (po_token.html), l'exécute, obtient un
 * jeton d'intégrité, puis peut signer autant d'identifiants (visitorData, id de vidéo) qu'on veut.
 * Adapté de NewPipe (GPLv3), sans RxJava.
 */
@SuppressLint("SetJavaScriptEnabled")
class PoTokenWebView private constructor(context: Context, private val ready: CompletableFuture<PoTokenWebView>) {

    private val webView = WebView(context)
    private val pending = ConcurrentHashMap<String, CompletableFuture<String>>()
    @Volatile private var expiresAt = 0L
    @Volatile private var closed = false

    init {
        val s = webView.settings
        s.javaScriptEnabled = true
        try { s.safeBrowsingEnabled = false } catch (_: Throwable) { }
        s.userAgentString = USER_AGENT
        s.blockNetworkLoads = true   // la page n'a pas besoin du réseau : les requêtes passent par OkHttp
        webView.addJavascriptInterface(this, JS_INTERFACE)
        webView.webChromeClient = object : WebChromeClient() {
            override fun onConsoleMessage(m: ConsoleMessage): Boolean {
                if (m.message().contains("Uncaught")) {
                    val e = BadWebViewException("\"${m.message()}\", source: ${m.sourceId()} (${m.lineNumber()})")
                    Guard.log("poToken : WebView cassé : ${e.message}")
                    failInit(e)
                    pending.values.forEach { it.completeExceptionally(e) }; pending.clear()
                }
                return super.onConsoleMessage(m)
            }
        }
    }

    private fun loadHtml(context: Context) {
        io.execute {
            try {
                val html = context.assets.open("po_token.html").bufferedReader().use { it.readText() }
                main.post {
                    try {
                        webView.loadDataWithBaseURL(
                            "https://www.youtube.com",
                            html.replaceFirst("</script>", "\n$JS_INTERFACE.downloadAndRunBotguard()</script>"),
                            "text/html", "utf-8", null,
                        )
                    } catch (t: Throwable) { failInit(t) }
                }
            } catch (t: Throwable) { failInit(t) }
        }
    }

    // ---- appelé par la page ----

    @JavascriptInterface
    fun downloadAndRunBotguard() {
        botguardRequest("https://www.youtube.com/api/jnn/v1/Create", "[ \"$REQUEST_KEY\" ]") { body ->
            val data = parseChallengeData(body)
            webView.evaluateJavascript(
                """try {
                    data = $data
                    runBotGuard(data).then(function (result) {
                        this.webPoSignalOutput = result.webPoSignalOutput
                        $JS_INTERFACE.onRunBotguardResult(result.botguardResponse)
                    }, function (error) {
                        $JS_INTERFACE.onJsInitializationError(error + "\n" + error.stack)
                    })
                } catch (error) {
                    $JS_INTERFACE.onJsInitializationError(error + "\n" + error.stack)
                }""", null,
            )
        }
    }

    @JavascriptInterface
    fun onJsInitializationError(error: String) { failInit(jsError(error)) }

    @JavascriptInterface
    fun onRunBotguardResult(botguardResponse: String) {
        botguardRequest("https://www.youtube.com/api/jnn/v1/GenerateIT", "[ \"$REQUEST_KEY\", \"$botguardResponse\" ]") { body ->
            val (integrityToken, seconds) = parseIntegrityTokenData(body)
            expiresAt = System.currentTimeMillis() + (seconds - 600) * 1000L   // 10 min de marge
            webView.evaluateJavascript("this.integrityToken = $integrityToken") { ready.complete(this) }
        }
    }

    @JavascriptInterface
    fun onObtainPoTokenError(identifier: String, error: String) { pending.remove(identifier)?.completeExceptionally(jsError(error)) }

    @JavascriptInterface
    fun onObtainPoTokenResult(identifier: String, poTokenU8: String) {
        val f = pending.remove(identifier) ?: return
        try { f.complete(u8ToBase64(poTokenU8)) } catch (t: Throwable) { f.completeExceptionally(t) }
    }

    // ---- API ----

    fun generatePoToken(identifier: String): CompletableFuture<String> {
        val f = CompletableFuture<String>()
        pending[identifier] = f
        if (!main.post {
            if (closed) { pending.remove(identifier); f.completeExceptionally(PoTokenException("fermé")); return@post }
            webView.evaluateJavascript(
                """try {
                        identifier = "$identifier"
                        u8Identifier = ${stringToU8(identifier)}
                        poTokenU8 = obtainPoToken(webPoSignalOutput, integrityToken, u8Identifier)
                        poTokenU8String = ""
                        for (i = 0; i < poTokenU8.length; i++) {
                            if (i != 0) poTokenU8String += ","
                            poTokenU8String += poTokenU8[i]
                        }
                        $JS_INTERFACE.onObtainPoTokenResult(identifier, poTokenU8String)
                    } catch (error) {
                        $JS_INTERFACE.onObtainPoTokenError(identifier, error + "\n" + error.stack)
                    }""", null,
            )
        }) { pending.remove(identifier); f.completeExceptionally(PoTokenException("thread principal indisponible")) }
        return f
    }

    fun isExpired() = System.currentTimeMillis() > expiresAt

    /** À appeler sur le thread principal. */
    fun close() {
        if (closed) return
        closed = true
        try {
            webView.clearHistory()
            webView.loadUrl("about:blank")
            webView.onPause()
            webView.removeAllViews()
            webView.destroy()
        } catch (_: Throwable) { }
    }

    // ---- interne ----

    private fun failInit(t: Throwable) {
        main.post { close(); ready.completeExceptionally(t) }
    }

    private fun botguardRequest(url: String, data: String, handle: (String) -> Unit) {
        io.execute {
            try {
                val req = okhttp3.Request.Builder().url(url)
                    .header("User-Agent", USER_AGENT)
                    .header("Accept", "application/json")
                    .header("Content-Type", "application/json+protobuf")
                    .header("x-goog-api-key", GOOGLE_API_KEY)
                    .header("x-user-agent", "grpc-web-javascript/0.1")
                    .post(data.toByteArray().toRequestBody("application/json+protobuf".toMediaType()))
                    .build()
                DownloaderOk.instance().client.newCall(req).execute().use { r ->
                    if (r.code != 200) { failInit(PoTokenException("BotGuard : réponse HTTP ${r.code}")); return@execute }
                    val body = r.body?.string() ?: ""
                    main.post { try { handle(body) } catch (t: Throwable) { failInit(t) } }
                }
            } catch (t: Throwable) { failInit(t) }
        }
    }

    companion object {
        private const val GOOGLE_API_KEY = "AIzaSyDyT5W0Jh49F30Pqqtyfdf7pDLFKLJoAnw" // clé publique utilisée par BotGuard
        private const val REQUEST_KEY = "O43z0dpjhgX20SCx4KAo"
        private const val USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.3"
        private const val JS_INTERFACE = "PoTokenWebView"
        private val main = Handler(Looper.getMainLooper())
        private val io = Executors.newCachedThreadPool()

        /** Crée un générateur ; la future se termine quand BotGuard est chargé et le jeton d'intégrité obtenu. */
        fun create(context: Context): CompletableFuture<PoTokenWebView> {
            val f = CompletableFuture<PoTokenWebView>()
            if (!main.post {
                try {
                    val wv = PoTokenWebView(context.applicationContext, f)
                    wv.loadHtml(context.applicationContext)
                } catch (t: Throwable) { f.completeExceptionally(BadWebViewException("WebView indisponible : $t")) }
            }) f.completeExceptionally(PoTokenException("thread principal indisponible"))
            return f
        }

        private fun jsError(error: String): Exception =
            if (error.contains("SyntaxError")) BadWebViewException(error) else PoTokenException(error)

        // ---- conversions (reprises de NewPipe) ----

        /** Transforme la réponse brute de Create en objet JS prêt pour runBotGuard(). */
        fun parseChallengeData(raw: String): String {
            val scrambled = JSONArray(raw)
            val challenge = if (scrambled.length() > 1 && scrambled.opt(1) is String) JSONArray(descramble(scrambled.getString(1)))
                            else scrambled.getJSONArray(0)
            fun firstString(a: JSONArray?): String? { if (a == null) return null; for (i in 0 until a.length()) (a.opt(i) as? String)?.let { return it }; return null }
            val o = JSONObject()
            o.put("messageId", challenge.getString(0))
            o.put("interpreterJavascript", JSONObject()
                .put("privateDoNotAccessOrElseSafeScriptWrappedValue", firstString(challenge.optJSONArray(1)) ?: JSONObject.NULL)
                .put("privateDoNotAccessOrElseTrustedResourceUrlWrappedValue", firstString(challenge.optJSONArray(2)) ?: JSONObject.NULL))
            o.put("interpreterHash", challenge.getString(3))
            o.put("program", challenge.getString(4))
            o.put("globalName", challenge.getString(5))
            o.put("clientExperimentsStateBlob", challenge.getString(7))
            return o.toString()
        }

        /** Réponse de GenerateIT → (Uint8Array JS du jeton d'intégrité, durée en secondes). */
        fun parseIntegrityTokenData(raw: String): Pair<String, Long> {
            val a = JSONArray(raw)
            return u8(base64ToBytes(a.getString(0))) to a.getLong(1)
        }

        fun stringToU8(s: String) = u8(s.toByteArray())

        fun u8ToBase64(poToken: String): String =
            android.util.Base64.encodeToString(poToken.split(",").map { it.trim().toInt().toByte() }.toByteArray(), android.util.Base64.NO_WRAP)
                .replace("+", "-").replace("/", "_")

        private fun descramble(s: String) = base64ToBytes(s).map { (it + 97).toByte() }.toByteArray().decodeToString()

        private fun u8(b: ByteArray) = "new Uint8Array([" + b.joinToString(",") { (it.toInt() and 0xFF).toString() } + "])"

        private fun base64ToBytes(s: String): ByteArray {
            val std = s.replace('-', '+').replace('_', '/').replace('.', '=')
            val padded = if (std.length % 4 == 0) std else std + "=".repeat(4 - std.length % 4)
            return try { android.util.Base64.decode(padded, android.util.Base64.NO_WRAP) } catch (t: Throwable) { throw PoTokenException("base64 illisible : $t") }
        }
    }
}
