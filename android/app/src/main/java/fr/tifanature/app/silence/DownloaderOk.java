package fr.tifanature.app.silence;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;

import okhttp3.OkHttpClient;
import okhttp3.RequestBody;
import okhttp3.ResponseBody;

import org.schabi.newpipe.extractor.downloader.Downloader;
import org.schabi.newpipe.extractor.downloader.Request;
import org.schabi.newpipe.extractor.downloader.Response;
import org.schabi.newpipe.extractor.exceptions.ReCaptchaException;

/** Accès internet pour l'extracteur (même principe que l'appli NewPipe). */
public final class DownloaderOk extends Downloader {
    public static final String UA = "Mozilla/5.0 (Windows NT 10.0; rv:128.0) Gecko/20100101 Firefox/128.0";
    public final OkHttpClient client;
    private static DownloaderOk seul;
    public static synchronized DownloaderOk instance() { if (seul == null) seul = new DownloaderOk(); return seul; }
    public OkHttpClient client() { return client; }

    public DownloaderOk() {
        client = new OkHttpClient.Builder().readTimeout(30, TimeUnit.SECONDS).connectTimeout(20, TimeUnit.SECONDS).build();
    }

    @Override
    public Response execute(Request request) throws IOException, ReCaptchaException {
        final String method = request.httpMethod();
        final byte[] data = request.dataToSend();
        RequestBody body = data != null ? RequestBody.create(data) : null;
        okhttp3.Request.Builder b = new okhttp3.Request.Builder().method(method, body).url(request.url()).addHeader("User-Agent", UA).addHeader("Accept-Language", "fr-FR,fr;q=0.9");
        for (Map.Entry<String, List<String>> h : request.headers().entrySet()) {
            b.removeHeader(h.getKey());
            for (String v : h.getValue()) b.addHeader(h.getKey(), v);
        }
        try (okhttp3.Response r = client.newCall(b.build()).execute()) {
            if (r.code() == 429) throw new ReCaptchaException("reCaptcha", request.url());
            ResponseBody rb = r.body();
            String text = rb != null ? rb.string() : null;
            return new Response(r.code(), r.message(), r.headers().toMultimap(), text, r.request().url().toString());
        }
    }
}
