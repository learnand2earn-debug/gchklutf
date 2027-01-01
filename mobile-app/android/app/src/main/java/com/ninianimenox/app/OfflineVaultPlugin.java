package com.ninianimenox.app;

import android.app.Activity;
import android.content.Intent;
import android.os.Handler;
import android.os.Looper;
import android.webkit.CookieManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.BufferedReader;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URI;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@CapacitorPlugin(name = "OfflineVault")
public class OfflineVaultPlugin extends Plugin {

    private static final String VAULT_DIR_NAME = "offline_vault";
    private static final String INDEX_FILE_NAME = "index.json";
    private static final String MOBILE_UA =
        "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36";

    private static final ExecutorService executor = Executors.newFixedThreadPool(2);
    private static final Map<String, AtomicBoolean> cancelFlags = new ConcurrentHashMap<>();

    // Stores the latest playable HLS/MP4 URL observed in the active Watch Player
    private static volatile String lastCapturedStreamUrl = "";
    private static volatile String lastCapturedReferer = "";
    private static volatile long lastCapturedAt = 0L;

    // Pending metadata when launching VaultDownloadActivity for mirror-only titles
    private JSONObject pendingMirrorMeta = null;

    public static void recordCapturedStream(String url, String referer) {
        if (url == null || url.isEmpty()) return;
        String lower = url.toLowerCase();
        if (lower.contains(".m3u8") || lower.contains(".mp4") || lower.contains(".mkv")) {
            // Skip thumbnail/subtitle playlists
            if (lower.contains("subs/") || lower.contains("thumbs") || lower.contains(".vtt")) return;
            lastCapturedStreamUrl = url;
            lastCapturedReferer = referer != null ? referer : "";
            lastCapturedAt = System.currentTimeMillis();
        }
    }

    private File getVaultDir() {
        File dir = new File(getContext().getFilesDir(), VAULT_DIR_NAME);
        if (!dir.exists()) {
            dir.mkdirs();
        }
        // Strictly hide from any media scanner (belt-and-suspenders on top of private getFilesDir())
        File nomedia = new File(dir, ".nomedia");
        if (!nomedia.exists()) {
            try {
                nomedia.createNewFile();
            } catch (Exception ignored) {}
        }
        return dir;
    }

    private synchronized JSONArray readIndex() {
        File idxFile = new File(getVaultDir(), INDEX_FILE_NAME);
        if (!idxFile.exists()) return new JSONArray();
        try (FileInputStream fis = new FileInputStream(idxFile)) {
            byte[] bytes = new byte[(int) idxFile.length()];
            int read = fis.read(bytes);
            if (read <= 0) return new JSONArray();
            return new JSONArray(new String(bytes, 0, read, StandardCharsets.UTF_8));
        } catch (Exception e) {
            return new JSONArray();
        }
    }

    private synchronized void writeIndex(JSONArray arr) {
        File idxFile = new File(getVaultDir(), INDEX_FILE_NAME);
        try (FileOutputStream fos = new FileOutputStream(idxFile)) {
            fos.write(arr.toString().getBytes(StandardCharsets.UTF_8));
        } catch (Exception ignored) {}
    }

    private synchronized void upsertIndexItem(JSONObject item) {
        JSONArray arr = readIndex();
        JSONArray next = new JSONArray();
        String key = item.optString("key");
        next.put(item);
        for (int i = 0; i < arr.length(); i++) {
            JSONObject cur = arr.optJSONObject(i);
            if (cur != null && !key.equals(cur.optString("key"))) {
                next.put(cur);
            }
        }
        writeIndex(next);
    }

    @PluginMethod
    public void listDownloads(PluginCall call) {
        JSONArray arr = readIndex();
        JSONArray valid = new JSONArray();
        JSArray out = new JSArray();
        long totalBytes = 0L;
        File vault = getVaultDir();
        boolean pruned = false;

        for (int i = 0; i < arr.length(); i++) {
            JSONObject item = arr.optJSONObject(i);
            if (item == null) continue;
            String fname = item.optString("fileName");
            File f = new File(vault, fname);
            if (fname.isEmpty() || !f.exists() || f.length() < 4096) {
                pruned = true;
                continue;
            }
            long sz = f.length();
            try {
                item.put("sizeBytes", sz);
            } catch (Exception ignored) {}
            totalBytes += sz;
            valid.put(item);
            try {
                out.put(JSObject.fromJSONObject(item));
            } catch (Exception ignored) {}
        }
        if (pruned) writeIndex(valid);

        JSObject res = new JSObject();
        res.put("items", out);
        res.put("totalBytes", totalBytes);
        call.resolve(res);
    }

    @PluginMethod
    public void deleteDownload(PluginCall call) {
        String key = call.getString("key", "");
        if (key == null || key.isEmpty()) {
            call.reject("Missing key");
            return;
        }
        JSONArray arr = readIndex();
        JSONArray next = new JSONArray();
        File vault = getVaultDir();
        for (int i = 0; i < arr.length(); i++) {
            JSONObject item = arr.optJSONObject(i);
            if (item == null) continue;
            if (key.equals(item.optString("key"))) {
                String fname = item.optString("fileName");
                if (!fname.isEmpty()) {
                    new File(vault, fname).delete();
                }
            } else {
                next.put(item);
            }
        }
        writeIndex(next);
        call.resolve();
    }

    @PluginMethod
    public void clearAllDownloads(PluginCall call) {
        File vault = getVaultDir();
        File[] files = vault.listFiles();
        if (files != null) {
            for (File f : files) {
                if (!".nomedia".equals(f.getName())) {
                    f.delete();
                }
            }
        }
        writeIndex(new JSONArray());
        call.resolve();
    }

    @PluginMethod
    public void cancelDownload(PluginCall call) {
        String key = call.getString("key", "");
        if (key != null && cancelFlags.containsKey(key)) {
            cancelFlags.get(key).set(true);
        }
        call.resolve();
    }

    @PluginMethod
    public void playOffline(PluginCall call) {
        String key = call.getString("key", "");
        if (key == null || key.isEmpty()) {
            call.reject("Missing key");
            return;
        }
        JSONArray arr = readIndex();
        File vault = getVaultDir();
        for (int i = 0; i < arr.length(); i++) {
            JSONObject item = arr.optJSONObject(i);
            if (item != null && key.equals(item.optString("key"))) {
                File f = new File(vault, item.optString("fileName"));
                if (!f.exists()) {
                    call.reject("Offline video file not found");
                    return;
                }
                Intent intent = new Intent(getContext(), OfflinePlayerActivity.class);
                intent.putExtra("filePath", f.getAbsolutePath());
                intent.putExtra("title", item.optString("title", "NiniAnimeNox"));
                intent.putExtra("epLabel", item.optString("epLabel", ""));
                getActivity().startActivity(intent);
                call.resolve();
                return;
            }
        }
        call.reject("Download entry not found");
    }

    @PluginMethod
    public void startDownload(PluginCall call) {
        String key = call.getString("key", "");
        int animeId = call.getInt("animeId", 0);
        String title = call.getString("title", "Anime");
        String epLabel = call.getString("epLabel", "Full Video");
        String poster = call.getString("poster", "");
        String quality = call.getString("quality", "720p");
        String dub = call.getString("dub", "Official Hindi Dub");
        String directUrl = call.getString("directUrl", "");
        String embedUrl = call.getString("embedUrl", "");
        String fallbackUrl = call.getString("fallbackUrl", "");
        boolean useCaptured = Boolean.TRUE.equals(call.getBoolean("useCaptured", false));

        if (key == null || key.isEmpty()) {
            call.reject("Missing download key");
            return;
        }

        JSONObject meta = new JSONObject();
        try {
            meta.put("key", key);
            meta.put("animeId", animeId);
            meta.put("title", title);
            meta.put("epLabel", epLabel);
            meta.put("poster", poster);
            meta.put("quality", quality);
            meta.put("dub", dub);
        } catch (Exception ignored) {}

        // 1. Direct Pixeldrain or direct MP4/MKV/M3U8 URL
        String resolvedDirect = normalizeDirectUrl(directUrl);
        if (!resolvedDirect.isEmpty()) {
            beginBackgroundDownload(meta, resolvedDirect, "", "");
            JSObject ret = new JSObject();
            ret.put("started", true);
            ret.put("mode", "direct");
            call.resolve(ret);
            return;
        }

        // 2. Live-captured stream from active Watch Player (captured within last 30 mins)
        if (useCaptured && !lastCapturedStreamUrl.isEmpty() && (System.currentTimeMillis() - lastCapturedAt) < 30 * 60 * 1000L) {
            beginBackgroundDownload(meta, lastCapturedStreamUrl, lastCapturedReferer, "");
            JSObject ret = new JSObject();
            ret.put("started", true);
            ret.put("mode", "captured-hls");
            call.resolve(ret);
            return;
        }

        // 3. Headless WebView stream sniffer for Live Watch embed URL
        if (embedUrl != null && !embedUrl.isEmpty() && !embedUrl.contains("youtube.com")) {
            extractFromEmbedAndDownload(meta, embedUrl, fallbackUrl);
            JSObject ret = new JSObject();
            ret.put("started", true);
            ret.put("mode", "embed-sniffer");
            call.resolve(ret);
            return;
        }

        // 4. Mirror-only title: open In-App Private Mirror Downloader (saves strictly inside private vault!)
        if (fallbackUrl != null && !fallbackUrl.isEmpty()) {
            pendingMirrorMeta = meta;
            Intent intent = new Intent(getContext(), VaultDownloadActivity.class);
            intent.putExtra("url", fallbackUrl);
            intent.putExtra("title", title);
            startActivityForResult(call, intent, "handleMirrorDownloadResult");
            return;
        }

        call.reject("No downloadable video source available for this title.");
    }

    @ActivityCallback
    private void handleMirrorDownloadResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() == Activity.RESULT_OK && result.getData() != null && pendingMirrorMeta != null) {
            String mediaUrl = result.getData().getStringExtra("downloadUrl");
            String cookies = result.getData().getStringExtra("cookies");
            String referer = result.getData().getStringExtra("referer");
            JSONObject meta = pendingMirrorMeta;
            pendingMirrorMeta = null;
            if (mediaUrl != null && !mediaUrl.isEmpty()) {
                beginBackgroundDownload(meta, normalizeDirectUrl(mediaUrl), referer != null ? referer : "", cookies != null ? cookies : "");
                JSObject ret = new JSObject();
                ret.put("started", true);
                ret.put("mode", "mirror-intercept");
                call.resolve(ret);
                return;
            }
        }
        pendingMirrorMeta = null;
        JSObject ret = new JSObject();
        ret.put("started", false);
        ret.put("cancelled", true);
        call.resolve(ret);
    }

    private String normalizeDirectUrl(String raw) {
        if (raw == null || raw.trim().isEmpty()) return "";
        String url = raw.trim();
        // Convert Pixeldrain share links directly to 1-click binary download endpoint!
        Matcher pd = Pattern.compile("https?://(?:www\\.)?pixeldrain\\.com/u/([A-Za-z0-9_-]+)", Pattern.CASE_INSENSITIVE).matcher(url);
        if (pd.find()) {
            return "https://pixeldrain.com/api/file/" + pd.group(1) + "?download";
        }
        String lower = url.toLowerCase();
        if (lower.contains(".mp4") || lower.contains(".mkv") || lower.contains(".webm") || lower.contains(".m3u8") || lower.contains("pixeldrain.com/api/file/")) {
            return url;
        }
        return "";
    }

    private void emitProgress(String key, String status, int percent, double downloadedMb, double totalMb, String error) {
        JSObject ev = new JSObject();
        ev.put("key", key);
        ev.put("status", status);
        ev.put("percent", percent);
        ev.put("downloadedMb", Math.round(downloadedMb * 10.0) / 10.0);
        ev.put("totalMb", Math.round(totalMb * 10.0) / 10.0);
        if (error != null && !error.isEmpty()) {
            ev.put("error", error);
        }
        notifyListeners("downloadProgress", ev);
    }

    private void extractFromEmbedAndDownload(JSONObject meta, String embedUrl, String fallbackUrl) {
        String key = meta.optString("key");
        emitProgress(key, "preparing", 2, 0, 0, "");

        new Handler(Looper.getMainLooper()).post(() -> {
            final AtomicBoolean found = new AtomicBoolean(false);
            final WebView sniffer = new WebView(getContext());
            WebSettings s = sniffer.getSettings();
            s.setJavaScriptEnabled(true);
            s.setDomStorageEnabled(true);
            s.setMediaPlaybackRequiresUserGesture(false);
            s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
            s.setUserAgentString(MOBILE_UA);
            CookieManager.getInstance().setAcceptThirdPartyCookies(sniffer, true);

            final Runnable cleanup = () -> {
                try {
                    sniffer.stopLoading();
                    sniffer.loadUrl("about:blank");
                    sniffer.destroy();
                } catch (Exception ignored) {}
            };

            final Handler timeoutHandler = new Handler(Looper.getMainLooper());
            timeoutHandler.postDelayed(() -> {
                if (found.compareAndSet(false, true)) {
                    cleanup.run();
                    if (fallbackUrl != null && !fallbackUrl.isEmpty()) {
                        emitProgress(key, "needs-mirror", 0, 0, 0, "Tap Download again to fetch via in-app mirror");
                    } else {
                        emitProgress(key, "error", 0, 0, 0, "Stream timed out. Play episode for 2 seconds then tap Download.");
                    }
                }
            }, 18000);

            sniffer.setWebViewClient(new WebViewClient() {
                @Override
                public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                    String reqUrl = request.getUrl().toString();
                    if (MainActivity.isBlockedAdUrl(reqUrl)) {
                        return new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
                    }
                    String lower = reqUrl.toLowerCase();
                    if (!found.get()
                        && (lower.contains(".m3u8") || lower.contains(".mp4"))
                        && !lower.contains("subs/")
                        && !lower.contains("thumbs")
                        && !lower.contains(".vtt")) {
                        if (found.compareAndSet(false, true)) {
                            String ref = request.getRequestHeaders() != null ? request.getRequestHeaders().get("Referer") : embedUrl;
                            new Handler(Looper.getMainLooper()).post(() -> {
                                timeoutHandler.removeCallbacksAndMessages(null);
                                cleanup.run();
                            });
                            beginBackgroundDownload(meta, reqUrl, ref != null ? ref : embedUrl, "");
                        }
                    }
                    return super.shouldInterceptRequest(view, request);
                }
            });

            // Embed inside a minimal HTTPS iframe so iframe-only players (like vidly.pro) load cleanly!
            String safeEmbed = embedUrl.replace("\"", "&quot;");
            String html = "<!doctype html><html><body style='margin:0;background:#000'>"
                + "<iframe src=\"" + safeEmbed + "\" allow=\"autoplay; encrypted-media; fullscreen\" style=\"width:100vw;height:100vh;border:0\"></iframe>"
                + "</body></html>";
            sniffer.loadDataWithBaseURL("https://ninianimenox.app/", html, "text/html", "UTF-8", null);
        });
    }

    private void beginBackgroundDownload(JSONObject meta, String mediaUrl, String referer, String cookies) {
        String key = meta.optString("key");
        AtomicBoolean cancelled = new AtomicBoolean(false);
        cancelFlags.put(key, cancelled);

        executor.execute(() -> {
            try {
                emitProgress(key, "downloading", 4, 0, 0, "");
                if (mediaUrl.toLowerCase().contains(".m3u8")) {
                    downloadHlsStream(meta, mediaUrl, referer, cookies, cancelled);
                } else {
                    downloadDirectFile(meta, mediaUrl, referer, cookies, cancelled);
                }
            } catch (Exception e) {
                emitProgress(key, "error", 0, 0, 0, e.getMessage() != null ? e.getMessage() : "Download failed");
            } finally {
                cancelFlags.remove(key);
            }
        });
    }

    private HttpURLConnection openConn(String urlStr, String referer, String cookies) throws Exception {
        HttpURLConnection conn = (HttpURLConnection) new URL(urlStr).openConnection();
        conn.setInstanceFollowRedirects(true);
        conn.setConnectTimeout(15000);
        conn.setReadTimeout(25000);
        conn.setRequestProperty("User-Agent", MOBILE_UA);
        if (referer != null && !referer.isEmpty()) {
            conn.setRequestProperty("Referer", referer);
        }
        if (cookies != null && !cookies.isEmpty()) {
            conn.setRequestProperty("Cookie", cookies);
        }
        return conn;
    }

    private void downloadDirectFile(JSONObject meta, String urlStr, String referer, String cookies, AtomicBoolean cancelled) throws Exception {
        String key = meta.optString("key");
        String safeKey = key.replaceAll("[^a-zA-Z0-9_-]", "_");
        String fileName = safeKey + ".noxvid";
        File outFile = new File(getVaultDir(), fileName);
        File tmpFile = new File(getVaultDir(), fileName + ".part");

        HttpURLConnection conn = openConn(urlStr, referer, cookies);
        int code = conn.getResponseCode();
        if (code < 200 || code >= 300) {
            throw new Exception("Server returned HTTP " + code);
        }
        long total = conn.getContentLengthLong();
        long downloaded = 0L;
        int lastPct = 4;

        try (InputStream in = new BufferedInputStream(conn.getInputStream());
             FileOutputStream fos = new FileOutputStream(tmpFile)) {
            byte[] buf = new byte[32768];
            int n;
            while ((n = in.read(buf)) != -1) {
                if (cancelled.get()) {
                    tmpFile.delete();
                    emitProgress(key, "cancelled", 0, 0, 0, "");
                    return;
                }
                fos.write(buf, 0, n);
                downloaded += n;
                int pct = total > 0 ? (int) Math.min(99, (downloaded * 100L) / total) : Math.min(95, 10 + (int) (downloaded / (1024 * 1024)));
                if (pct > lastPct) {
                    lastPct = pct;
                    emitProgress(key, "downloading", pct, downloaded / 1048576.0, total > 0 ? total / 1048576.0 : 0, "");
                }
            }
        } finally {
            conn.disconnect();
        }

        if (downloaded < 16384) {
            tmpFile.delete();
            throw new Exception("Downloaded file was not a valid video");
        }
        if (outFile.exists()) outFile.delete();
        tmpFile.renameTo(outFile);

        meta.put("fileName", fileName);
        meta.put("sizeBytes", downloaded);
        meta.put("downloadedAt", System.currentTimeMillis());
        meta.put("isTs", false);
        upsertIndexItem(meta);
        emitProgress(key, "done", 100, downloaded / 1048576.0, downloaded / 1048576.0, "");
    }

    private String fetchText(String urlStr, String referer, String cookies) throws Exception {
        HttpURLConnection conn = openConn(urlStr, referer, cookies);
        try {
            int code = conn.getResponseCode();
            if (code < 200 || code >= 300) throw new Exception("HLS playlist HTTP " + code);
            StringBuilder sb = new StringBuilder();
            try (BufferedReader br = new BufferedReader(new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8))) {
                String line;
                while ((line = br.readLine()) != null) {
                    sb.append(line).append('\n');
                }
            }
            return sb.toString();
        } finally {
            conn.disconnect();
        }
    }

    private String resolveRelativeUrl(String baseUrl, String rel) {
        try {
            return new URI(baseUrl).resolve(rel.trim()).toString();
        } catch (Exception e) {
            return rel.trim();
        }
    }

    private void downloadHlsStream(JSONObject meta, String m3u8Url, String referer, String cookies, AtomicBoolean cancelled) throws Exception {
        String key = meta.optString("key");
        String targetQuality = meta.optString("quality", "720p").replace("p", "");
        String playlistUrl = m3u8Url;
        String text = fetchText(playlistUrl, referer, cookies);

        // If master playlist, pick variant closest to requested quality (360/480/720/1080)
        if (text.contains("#EXT-X-STREAM-INF")) {
            String[] lines = text.split("\n");
            String chosen = null;
            int bestDiff = Integer.MAX_VALUE;
            int desiredH = 720;
            try { desiredH = Integer.parseInt(targetQuality); } catch (Exception ignored) {}

            for (int i = 0; i < lines.length; i++) {
                String line = lines[i].trim();
                if (line.startsWith("#EXT-X-STREAM-INF")) {
                    int h = 720;
                    Matcher rm = Pattern.compile("RESOLUTION=\\d+x(\\d+)").matcher(line);
                    if (rm.find()) {
                        try { h = Integer.parseInt(rm.group(1)); } catch (Exception ignored) {}
                    }
                    // Find next non-comment URI line
                    for (int j = i + 1; j < lines.length; j++) {
                        String u = lines[j].trim();
                        if (!u.isEmpty() && !u.startsWith("#")) {
                            int diff = Math.abs(h - desiredH);
                            if (chosen == null || diff < bestDiff) {
                                bestDiff = diff;
                                chosen = resolveRelativeUrl(playlistUrl, u);
                            }
                            break;
                        }
                    }
                }
            }
            if (chosen != null) {
                playlistUrl = chosen;
                text = fetchText(playlistUrl, referer, cookies);
            }
        }

        List<String> segments = new ArrayList<>();
        for (String rawLine : text.split("\n")) {
            String line = rawLine.trim();
            if (!line.isEmpty() && !line.startsWith("#")) {
                segments.add(resolveRelativeUrl(playlistUrl, line));
            }
        }
        if (segments.isEmpty()) {
            throw new Exception("No video segments found in stream");
        }

        String safeKey = key.replaceAll("[^a-zA-Z0-9_-]", "_");
        String fileName = safeKey + ".noxts";
        File outFile = new File(getVaultDir(), fileName);
        File tmpFile = new File(getVaultDir(), fileName + ".part");
        long downloaded = 0L;
        int totalSegs = segments.size();

        try (FileOutputStream fos = new FileOutputStream(tmpFile)) {
            byte[] buf = new byte[32768];
            for (int idx = 0; idx < totalSegs; idx++) {
                if (cancelled.get()) {
                    tmpFile.delete();
                    emitProgress(key, "cancelled", 0, 0, 0, "");
                    return;
                }
                HttpURLConnection segConn = openConn(segments.get(idx), referer, cookies);
                try (InputStream in = new BufferedInputStream(segConn.getInputStream())) {
                    int n;
                    while ((n = in.read(buf)) != -1) {
                        fos.write(buf, 0, n);
                        downloaded += n;
                    }
                } finally {
                    segConn.disconnect();
                }
                int pct = Math.max(5, Math.min(99, ((idx + 1) * 100) / totalSegs));
                if (idx % 3 == 0 || idx == totalSegs - 1) {
                    emitProgress(key, "downloading", pct, downloaded / 1048576.0, 0, "");
                }
            }
        }

        if (downloaded < 16384) {
            tmpFile.delete();
            throw new Exception("Stream download incomplete");
        }
        if (outFile.exists()) outFile.delete();
        tmpFile.renameTo(outFile);

        meta.put("fileName", fileName);
        meta.put("sizeBytes", downloaded);
        meta.put("downloadedAt", System.currentTimeMillis());
        meta.put("isTs", true);
        upsertIndexItem(meta);
        emitProgress(key, "done", 100, downloaded / 1048576.0, downloaded / 1048576.0, "");
    }
}
