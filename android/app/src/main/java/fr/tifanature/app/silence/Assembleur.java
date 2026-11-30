package fr.tifanature.app.silence;

import android.media.MediaCodec;
import android.media.MediaExtractor;
import android.media.MediaFormat;
import android.media.MediaMuxer;

import java.io.File;
import java.io.IOException;
import java.nio.ByteBuffer;

/** Assemble une image seule (mp4) et un son seul (m4a) en une seule vidéo mp4, sans réencodage. */
final class Assembleur {
    static void assembler(File video, File audio, File sortie) throws IOException {
        MediaExtractor ev = new MediaExtractor(), ea = new MediaExtractor();
        MediaMuxer mx = null;
        try {
            ev.setDataSource(video.getAbsolutePath()); ea.setDataSource(audio.getAbsolutePath());
            int pv = piste(ev, "video/"), pa = piste(ea, "audio/");
            if (pv < 0 || pa < 0) throw new IOException("pistes introuvables");
            ev.selectTrack(pv); ea.selectTrack(pa);
            mx = new MediaMuxer(sortie.getAbsolutePath(), MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4);
            int tv = mx.addTrack(ev.getTrackFormat(pv)), ta = mx.addTrack(ea.getTrackFormat(pa));
            mx.start();
            ByteBuffer buf = ByteBuffer.allocate(4 * 1024 * 1024);
            copier(ev, mx, tv, buf); copier(ea, mx, ta, buf);
            mx.stop();
        } finally {
            try { if (mx != null) mx.release(); } catch (Exception e) { /* rien */ }
            ev.release(); ea.release();
        }
    }

    private static int piste(MediaExtractor e, String type) {
        for (int i = 0; i < e.getTrackCount(); i++) {
            String m = e.getTrackFormat(i).getString(MediaFormat.KEY_MIME);
            if (m != null && m.startsWith(type)) return i;
        }
        return -1;
    }

    private static void copier(MediaExtractor e, MediaMuxer mx, int piste, ByteBuffer buf) {
        MediaCodec.BufferInfo info = new MediaCodec.BufferInfo();
        while (true) {
            buf.clear();
            int n = e.readSampleData(buf, 0);
            if (n < 0) break;
            info.offset = 0; info.size = n; info.presentationTimeUs = e.getSampleTime();
            info.flags = (e.getSampleFlags() & MediaExtractor.SAMPLE_FLAG_SYNC) != 0 ? MediaCodec.BUFFER_FLAG_KEY_FRAME : 0;
            mx.writeSampleData(piste, buf, info);
            e.advance();
        }
    }
}
