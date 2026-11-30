package fr.tifanature.app.silence

import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.content.pm.ActivityInfo
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import com.google.android.exoplayer2.ExoPlayer
import com.google.android.exoplayer2.MediaItem
import com.google.android.exoplayer2.PlaybackException
import com.google.android.exoplayer2.Player
import com.google.android.exoplayer2.source.MediaSource
import com.google.android.exoplayer2.ui.StyledPlayerView
import org.schabi.newpipe.extractor.ServiceList
import org.schabi.newpipe.extractor.stream.AudioStream
import org.schabi.newpipe.extractor.stream.AudioTrackType
import org.schabi.newpipe.extractor.stream.StreamInfo
import org.schabi.newpipe.extractor.stream.VideoStream

/**
 * Lecteur plein écran « Silence, ça pousse ! » (même moteur que YouPub) : tous les formats (mp4, webm, flux
 * découpés, direct), choix de la qualité, secours automatique par d'autres serveurs, sans pub.
 * En dernier recours seulement, propose YouTube en disant clairement qu'il peut y avoir de la pub.
 */
class LecteurActivity : Activity() {
    private var joueur: ExoPlayer? = null
    private var fini = false
    private lateinit var msg: TextView
    private lateinit var attente: ProgressBar
    private lateinit var btnQualite: Button
    private lateinit var btnYoutube: Button
    private val ui = Handler(Looper.getMainLooper())
    private var info: StreamInfo? = null
    private var hauteurVoulue = 720
    private var etape = 0          // 0 = image + son choisis, 1 = version tout-en-un, 2 = secours serveurs
    private var id = ""

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_SENSOR
        id = intent.getStringExtra("id") ?: ""
        hauteurVoulue = if (intent.getStringExtra("qualite") == "360") 360 else 720

        val racine = FrameLayout(this).apply { setBackgroundColor(Color.BLACK) }
        val vue = StyledPlayerView(this)
        racine.addView(vue, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        attente = ProgressBar(this)
        racine.addView(attente, FrameLayout.LayoutParams(dp(56), dp(56), Gravity.CENTER))
        val haut = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; setPadding(dp(8), dp(8), dp(8), dp(8)) }
        btnQualite = bouton("Qualité") { choisirQualite() }
        haut.addView(btnQualite)
        racine.addView(haut, FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.TOP or Gravity.END))
        val bas = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(20), dp(20), dp(20), dp(20)); gravity = Gravity.CENTER }
        msg = TextView(this).apply { setTextColor(Color.WHITE); setTextSize(TypedValue.COMPLEX_UNIT_SP, 18f); gravity = Gravity.CENTER; visibility = View.GONE }
        btnYoutube = bouton("Ouvrir dans YouTube (il peut y avoir de la pub)") {
            val page = intent.getStringExtra("page")
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(page ?: "https://www.youtube.com/watch?v=$id")))
        }.apply { visibility = View.GONE }
        bas.addView(msg); bas.addView(btnYoutube)
        racine.addView(bas, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER))
        setContentView(racine)

        val j = ExoPlayer.Builder(this).build()
        joueur = j
        vue.player = j
        j.addListener(object : Player.Listener {
            override fun onPlaybackStateChanged(s: Int) {
                if (s == Player.STATE_READY) attente.visibility = View.GONE
                if (s == Player.STATE_BUFFERING) attente.visibility = View.VISIBLE
                if (s == Player.STATE_ENDED) { fini = true; rendre() }
            }
            override fun onPlayerError(e: PlaybackException) { Guard.log("lecture : ${e.errorCodeName}"); suivant() }
        })

        val ftvId = intent.getStringExtra("ftvId")
        if (ftvId != null) { lireFranceTv(ftvId, intent.getLongExtra("position", 0), false); return }
        val local = intent.getStringExtra("chemin")
        if (local != null) {
            btnQualite.visibility = View.GONE
            demarrer(com.google.android.exoplayer2.source.ProgressiveMediaSource.Factory(
                com.google.android.exoplayer2.upstream.DefaultDataSource.Factory(this)).createMediaSource(MediaItem.fromUri(Uri.parse(local))),
                intent.getLongExtra("position", 0))
            return
        }
        charger(intent.getLongExtra("position", 0))
    }

    /** Émissions France.tv / Lumni : adresse signée demandée à chaque lecture, flux découpé lu directement (sans pub). */
    private fun lireFranceTv(fid: String, pos: Long, nouvelEssai: Boolean) {
        btnQualite.visibility = View.GONE
        attente.visibility = View.VISIBLE
        val page = intent.getStringExtra("page")
        if (page != null) btnYoutube.text = "Ouvrir sur le site officiel (il peut y avoir de la pub)"
        Thread {
            try {
                SilenceCore.init()
                val u = FranceTv.flux(fid, intent.getStringExtra("domaine"))
                val src = com.google.android.exoplayer2.source.hls.HlsMediaSource.Factory(
                    com.google.android.exoplayer2.upstream.DefaultHttpDataSource.Factory().setUserAgent(DownloaderOk.UA).setAllowCrossProtocolRedirects(true)
                ).createMediaSource(MediaItem.fromUri(u))
                ui.post {
                    etapeFtv = if (nouvelEssai) 2 else 1
                    demarrer(src, pos)
                }
            } catch (e: Throwable) {
                Guard.log("France.tv : ${e.message}")
                ui.post { if (!nouvelEssai) lireFranceTv(fid, pos, true) else echec() }
            }
        }.start()
    }
    private var etapeFtv = 0

    private fun dp(v: Int) = (v * resources.displayMetrics.density).toInt()
    private fun bouton(t: String, f: () -> Unit) = Button(this).apply {
        text = t; isAllCaps = false; setTextColor(Color.WHITE); setBackgroundColor(0x99000000.toInt()); minHeight = dp(48)
        setOnClickListener { f() }
    }

    /** Lit les informations de la vidéo (hors du fil principal) puis lance la lecture. */
    private fun charger(pos: Long) {
        attente.visibility = View.VISIBLE
        Thread {
            try {
                SilenceCore.init()
                val i = info ?: StreamInfo.getInfo(ServiceList.YouTube, "https://www.youtube.com/watch?v=$id")
                info = i
                val src = construire(i, etape)
                ui.post { if (src != null) demarrer(src, pos) else suivant() }
            } catch (e: Throwable) {
                Guard.log("informations : ${e.javaClass.simpleName} ${e.message}")
                ui.post { etape = 1; suivant() }
            }
        }.start()
    }

    private fun meilleurSon(i: StreamInfo): AudioStream? =
        i.audioStreams.filter { it.audioTrackType == null || it.audioTrackType == AudioTrackType.ORIGINAL }
            .sortedWith(compareByDescending<AudioStream> { it.format?.suffix == "m4a" }.thenByDescending { it.averageBitrate })
            .firstOrNull() ?: i.audioStreams.maxByOrNull { it.averageBitrate }

    private fun hauteur(v: VideoStream): Int = v.resolution?.takeWhile { it.isDigit() }?.toIntOrNull() ?: v.height

    private fun construire(i: StreamInfo, e: Int): MediaSource? {
        if (SourceBuilder.isLive(i) && !i.hlsUrl.isNullOrEmpty()) return SourceBuilder.build(i, null, null, null)
        return when (e) {
            0 -> {
                val v = i.videoOnlyStreams.filter { hauteur(it) in 1..hauteurVoulue }
                    .sortedWith(compareByDescending<VideoStream> { hauteur(it) }.thenByDescending { it.format?.suffix == "mp4" })
                    .firstOrNull()
                val a = meilleurSon(i)
                if (v != null && a != null) SourceBuilder.build(i, v, a, null) else null
            }
            1 -> {
                val v = i.videoStreams.filter { !it.isVideoOnly }.maxByOrNull { hauteur(it) }
                if (v != null) SourceBuilder.build(i, v, null, null) else null
            }
            else -> null
        }
    }

    private fun demarrer(src: MediaSource, pos: Long) {
        val j = joueur ?: return
        msg.visibility = View.GONE; btnYoutube.visibility = View.GONE
        j.setMediaSource(src)
        if (pos > 0) j.seekTo(pos)
        j.prepare(); j.playWhenReady = true
        majQualite()
    }

    private fun majQualite() {
        btnQualite.text = when (etape) { 0 -> "Qualité : jusqu'à ${hauteurVoulue}p"; 1 -> "Qualité : normale"; else -> "Qualité : secours" }
    }

    /** Étape suivante de la cascade, sans jamais afficher de pub. */
    private fun suivant() {
        val pos = joueur?.currentPosition ?: 0
        val f = intent.getStringExtra("ftvId")
        if (f != null) { if (etapeFtv < 2) lireFranceTv(f, pos, true) else echec(); return }
        etape++
        when (etape) {
            1 -> { if (info != null) charger(pos) else secours(pos) }
            2 -> secours(pos)
            else -> echec()
        }
    }

    private fun secours(pos: Long) {
        etape = 2; majQualite(); attente.visibility = View.VISIBLE
        msg.text = "Recherche d'un autre chemin sans pub…"; msg.visibility = View.VISIBLE
        Thread {
            val p = try { Rescue.trouver(id) } catch (e: Throwable) { null }
            ui.post { if (p != null) { demarrer(p.source, pos); btnQualite.text = "Qualité : via ${p.via}" } else echec() }
        }.start()
    }

    private fun echec() {
        attente.visibility = View.GONE
        msg.text = if (intent.getStringExtra("ftvId") != null)
            "Cette émission ne peut pas être lue ici pour le moment (elle n'est peut-être plus disponible). Vous pouvez réessayer plus tard, ou la regarder sur le site officiel."
        else "Cette vidéo ne peut pas être lue sans pub pour le moment (YouTube bloque les autres chemins). Vous pouvez réessayer plus tard, ou la regarder sur YouTube."
        msg.visibility = View.VISIBLE; btnYoutube.visibility = View.VISIBLE
    }

    private fun choisirQualite() {
        val i = info ?: return
        val hs = (i.videoOnlyStreams.map { hauteur(it) } + i.videoStreams.map { hauteur(it) }).filter { it > 0 }.distinct().sortedDescending()
        if (hs.isEmpty()) return
        val noms = hs.map { "${it}p" }.toTypedArray()
        AlertDialog.Builder(this).setTitle("Qualité de l'image").setItems(noms) { _, k ->
            hauteurVoulue = hs[k]; etape = 0
            val pos = joueur?.currentPosition ?: 0
            charger(pos)
        }.setNegativeButton("Fermer", null).show()
    }

    private fun rendre() {
        val r = Intent().putExtra("position", joueur?.currentPosition ?: 0L).putExtra("fini", fini)
        setResult(RESULT_OK, r); finish()
    }

    @Deprecated("Retour Android")
    override fun onBackPressed() { rendre() }
    override fun onDestroy() { joueur?.release(); joueur = null; super.onDestroy() }
}
