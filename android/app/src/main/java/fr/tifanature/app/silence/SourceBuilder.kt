package fr.tifanature.app.silence

import android.net.Uri
import com.google.android.exoplayer2.C
import com.google.android.exoplayer2.MediaItem
import com.google.android.exoplayer2.source.MediaSource
import com.google.android.exoplayer2.source.MergingMediaSource
import com.google.android.exoplayer2.source.ProgressiveMediaSource
import com.google.android.exoplayer2.source.SingleSampleMediaSource
import com.google.android.exoplayer2.source.dash.DashMediaSource
import com.google.android.exoplayer2.source.dash.DefaultDashChunkSource
import com.google.android.exoplayer2.source.dash.manifest.DashManifestParser
import com.google.android.exoplayer2.source.hls.HlsMediaSource
import com.google.android.exoplayer2.upstream.DefaultHttpDataSource
import com.google.android.exoplayer2.util.MimeTypes
import org.schabi.newpipe.extractor.MediaFormat
import org.schabi.newpipe.extractor.services.youtube.dashmanifestcreators.YoutubeOtfDashManifestCreator
import org.schabi.newpipe.extractor.services.youtube.dashmanifestcreators.YoutubeProgressiveDashManifestCreator
import org.schabi.newpipe.extractor.stream.AudioStream
import org.schabi.newpipe.extractor.stream.DeliveryMethod
import org.schabi.newpipe.extractor.stream.Stream
import org.schabi.newpipe.extractor.stream.StreamInfo
import org.schabi.newpipe.extractor.stream.StreamType
import org.schabi.newpipe.extractor.stream.SubtitlesStream
import org.schabi.newpipe.extractor.stream.VideoStream
import java.io.ByteArrayInputStream

/** Fabrique ce que le lecteur doit lire : image + son (+ sous-titres). */
object SourceBuilder {

    private val ytDash = YoutubeHttpDataSource.Factory()
        .setRangeParameterEnabled(true)
        .setRnParameterEnabled(true)

    private val ytProgressive = YoutubeHttpDataSource.Factory()
        .setRangeParameterEnabled(false)
        .setRnParameterEnabled(true)

    private val generic = DefaultHttpDataSource.Factory()
        .setUserAgent(DownloaderOk.UA)
        .setAllowCrossProtocolRedirects(true)

    /** Flux YouTube lu directement par son adresse (voie web de secours). */
    fun progressive(url: String): MediaSource =
        ProgressiveMediaSource.Factory(ytProgressive).createMediaSource(MediaItem.fromUri(url))

    fun merge(vararg parts: MediaSource): MediaSource = if (parts.size == 1) parts[0] else MergingMediaSource(true, *parts)

    fun isLive(info: StreamInfo) =
        info.streamType == StreamType.LIVE_STREAM || info.streamType == StreamType.AUDIO_LIVE_STREAM

    fun build(
        info: StreamInfo,
        video: VideoStream?,
        audio: AudioStream?,
        subtitle: SubtitlesStream?,
    ): MediaSource {
        if (isLive(info) && !info.hlsUrl.isNullOrEmpty()) {
            return HlsMediaSource.Factory(generic)
                .createMediaSource(MediaItem.fromUri(info.hlsUrl))
        }
        val parts = mutableListOf<MediaSource>()
        if (video != null) parts.add(single(info, video))
        if (audio != null && (video == null || video.isVideoOnly)) parts.add(single(info, audio))
        if (subtitle != null) subtitleSource(subtitle)?.let { parts.add(it) }
        require(parts.isNotEmpty()) { "Aucun flux à lire" }
        return if (parts.size == 1) parts[0] else MergingMediaSource(true, *parts.toTypedArray())
    }

    private fun single(info: StreamInfo, s: Stream): MediaSource {
        val uri = Uri.parse(s.content)
        val item = MediaItem.Builder().setUri(uri).build()
        val itag = s.itagItem
        val separate = (s is VideoStream && s.isVideoOnly) || s is AudioStream
        when (s.deliveryMethod) {
            DeliveryMethod.PROGRESSIVE_HTTP -> {
                if (separate && itag != null) {
                    try {
                        val manifest = YoutubeProgressiveDashManifestCreator
                            .fromProgressiveStreamingUrl(s.content, itag, info.duration)
                        return dash(manifest, uri, item)
                    } catch (e: Exception) {
                        // on retombe sur une lecture simple
                    }
                }
                return ProgressiveMediaSource.Factory(ytProgressive).createMediaSource(item)
            }
            DeliveryMethod.DASH -> {
                if (itag != null && !s.isUrl) {
                    val manifest = YoutubeOtfDashManifestCreator
                        .fromOtfStreamingUrl(s.content, itag, info.duration)
                    return dash(manifest, uri, item)
                }
                return DashMediaSource.Factory(generic).createMediaSource(item)
            }
            DeliveryMethod.HLS -> return HlsMediaSource.Factory(generic).createMediaSource(item)
            else -> return ProgressiveMediaSource.Factory(generic).createMediaSource(item)
        }
    }

    private fun dash(manifestText: String, uri: Uri, item: MediaItem): MediaSource {
        val manifest = DashManifestParser().parse(
            uri, ByteArrayInputStream(manifestText.toByteArray(Charsets.UTF_8))
        )
        return DashMediaSource.Factory(DefaultDashChunkSource.Factory(ytDash), ytDash)
            .createMediaSource(manifest, item)
    }

    fun subtitleMime(format: MediaFormat?): String? = when (format) {
        MediaFormat.VTT -> MimeTypes.TEXT_VTT
        MediaFormat.TTML -> MimeTypes.APPLICATION_TTML
        MediaFormat.SRT -> MimeTypes.APPLICATION_SUBRIP
        else -> null
    }

    private fun subtitleSource(sub: SubtitlesStream): MediaSource? {
        val mime = subtitleMime(sub.format) ?: return null
        val config = MediaItem.SubtitleConfiguration.Builder(Uri.parse(sub.content))
            .setMimeType(mime)
            .setLanguage(sub.languageTag)
            .setSelectionFlags(C.SELECTION_FLAG_DEFAULT)
            .build()
        return SingleSampleMediaSource.Factory(generic).createMediaSource(config, C.TIME_UNSET)
    }
}
