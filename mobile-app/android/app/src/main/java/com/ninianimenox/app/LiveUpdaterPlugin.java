package com.ninianimenox.app;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URI;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

@CapacitorPlugin(name = "LiveUpdater")
public class LiveUpdaterPlugin extends Plugin {

    public static final String MANIFEST_URL =
        "https://raw.githubusercontent.com/learnand2earn-debug/gchklutf/main/mobile-app/ota/manifest.json";
    public static final String PREFS_NAME = "ninianimenox_ota_prefs";
    public static final String KEY_OTA_VERSION = "ota_version";
    public static final String KEY_VERSION_NAME = "version_name";
    public static final String KEY_NOTIFIED_VERSION = "notified_version";
    public static final int BUILTIN_OTA_VERSION = 1;
    public static final String BUILTIN_VERSION_NAME = "1.1.0";

    private static final String CHANNEL_ID = "ninianimenox_updates";
    private static final int NOTIFICATION_ID = 4091;
    private static final int JOB_ID = 4092;
    private static final ExecutorService executor = Executors.newSingleThreadExecutor();

    public static int getCurrentOtaVersion(Context ctx) {
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        int saved = prefs.getInt(KEY_OTA_VERSION, BUILTIN_OTA_VERSION);
        File activeIndex = new File(new File(ctx.getFilesDir(), "ota_bundles/active"), "index.html");
        if (saved > BUILTIN_OTA_VERSION && !activeIndex.exists()) {
            return BUILTIN_OTA_VERSION;
        }
        return Math.max(saved, BUILTIN_OTA_VERSION);
    }

    public static String getCurrentVersionName(Context ctx) {
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        return prefs.getString(KEY_VERSION_NAME, BUILTIN_VERSION_NAME);
    }

    public static void scheduleBackgroundChecks(Context ctx) {
        try {
            JobScheduler scheduler = (JobScheduler) ctx.getSystemService(Context.JOB_SCHEDULER_SERVICE);
            if (scheduler == null) return;
            ComponentName comp = new ComponentName(ctx, UpdateCheckJobService.class);
            JobInfo job = new JobInfo.Builder(JOB_ID, comp)
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPeriodic(6 * 60 * 60 * 1000L) // Check every 6 hours in background
                .setPersisted(true)
                .build();
            scheduler.schedule(job);
        } catch (Exception ignored) {}
    }

    public static JSONObject fetchRemoteManifest() throws Exception {
        String urlWithBust = MANIFEST_URL + "?t=" + System.currentTimeMillis();
        HttpURLConnection conn = (HttpURLConnection) new URL(urlWithBust).openConnection();
        conn.setInstanceFollowRedirects(true);
        conn.setConnectTimeout(10000);
        conn.setReadTimeout(12000);
        conn.setRequestProperty("Cache-Control", "no-cache");
        conn.setRequestProperty("User-Agent", "NiniAnimeNox-Android/" + BUILTIN_VERSION_NAME);
        try {
            int code = conn.getResponseCode();
            if (code < 200 || code >= 300) throw new Exception("HTTP " + code);
            StringBuilder sb = new StringBuilder();
            try (BufferedReader br = new BufferedReader(new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8))) {
                String line;
                while ((line = br.readLine()) != null) sb.append(line).append('\n');
            }
            return new JSONObject(sb.toString());
        } finally {
            conn.disconnect();
        }
    }

    public static void showUpdateNotification(Context ctx, String versionName, String notes, int otaVersion) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                if (ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED) {
                    return;
                }
            }
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                NotificationChannel ch = new NotificationChannel(
                    CHANNEL_ID,
                    "App Updates & New Releases",
                    NotificationManager.IMPORTANCE_HIGH
                );
                ch.setDescription("Notifies when a new NiniAnimeNox update or episode pack is ready to install inside the app.");
                nm.createNotificationChannel(ch);
            }

            Intent openIntent = new Intent(ctx, MainActivity.class);
            openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            openIntent.putExtra("open_update_prompt", true);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                flags |= PendingIntent.FLAG_IMMUTABLE;
            }
            PendingIntent pi = PendingIntent.getActivity(ctx, 0, openIntent, flags);

            String body = (notes != null && !notes.isEmpty())
                ? notes
                : "New features, design improvements & latest anime episodes ready. Tap to update instantly!";

            NotificationCompat.Builder builder = new NotificationCompat.Builder(ctx, CHANNEL_ID)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle("NiniAnimeNox Update Available (v" + versionName + ")")
                .setContentText(body)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setAutoCancel(true)
                .setContentIntent(pi);

            nm.notify(NOTIFICATION_ID, builder.build());

            SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit().putInt(KEY_NOTIFIED_VERSION, otaVersion).apply();
        } catch (Exception ignored) {}
    }

    public static void cancelUpdateNotification(Context ctx) {
        try {
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.cancel(NOTIFICATION_ID);
        } catch (Exception ignored) {}
    }

    // Transparent OTA overlay: serves updated OTA files from internal storage and falls back to APK assets automatically!
    public static WebResourceResponse serveOtaOverride(Context ctx, String reqUrl) {
        if (reqUrl == null || !reqUrl.startsWith("https://localhost")) return null;
        try {
            File activeDir = new File(ctx.getFilesDir(), "ota_bundles/active");
            if (!activeDir.exists()) return null;

            URI uri = new URI(reqUrl);
            String path = uri.getPath();
            if (path == null || path.isEmpty() || "/".equals(path)) {
                path = "/index.html";
            }
            if (path.startsWith("/")) path = path.substring(1);
            if (path.contains("..")) return null;

            File target = new File(activeDir, path);
            if (!target.exists() || !target.isFile()) return null;

            String mime = guessMime(path);
            String enc = isTextMime(mime) ? "UTF-8" : null;
            return new WebResourceResponse(mime, enc, new FileInputStream(target));
        } catch (Exception e) {
            return null;
        }
    }

    private static String guessMime(String path) {
        String p = path.toLowerCase();
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js") || p.endsWith(".mjs")) return "application/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".json")) return "application/json";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".woff2")) return "font/woff2";
        if (p.endsWith(".webp")) return "image/webp";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".jpg") || p.endsWith(".jpeg")) return "image/jpeg";
        return "application/octet-stream";
    }

    private static boolean isTextMime(String mime) {
        return mime.startsWith("text/")
            || mime.equals("application/javascript")
            || mime.equals("application/json")
            || mime.equals("image/svg+xml");
    }

    @PluginMethod
    public void requestNotificationPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(getContext(), Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(
                    getActivity(),
                    new String[]{Manifest.permission.POST_NOTIFICATIONS},
                    4095
                );
            }
        }
        call.resolve();
    }

    @PluginMethod
    public void getVersionInfo(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("versionName", getCurrentVersionName(getContext()));
        ret.put("otaVersion", getCurrentOtaVersion(getContext()));
        File activeIndex = new File(new File(getContext().getFilesDir(), "ota_bundles/active"), "index.html");
        ret.put("hasOtaBundle", activeIndex.exists());
        call.resolve(ret);
    }

    @PluginMethod
    public void checkForUpdate(PluginCall call) {
        boolean sendNotif = Boolean.TRUE.equals(call.getBoolean("notify", true));
        executor.execute(() -> {
            try {
                JSONObject manifest = fetchRemoteManifest();
                int latestOta = manifest.optInt("otaVersion", BUILTIN_OTA_VERSION);
                String latestName = manifest.optString("versionName", BUILTIN_VERSION_NAME);
                String notes = manifest.optString("releaseNotes", "");
                String bundleUrl = manifest.optString("bundleUrl", "");
                int sizeKb = manifest.optInt("sizeKb", 0);

                int currentOta = getCurrentOtaVersion(getContext());
                String currentName = getCurrentVersionName(getContext());
                boolean available = latestOta > currentOta && !bundleUrl.isEmpty();

                if (available && sendNotif) {
                    showUpdateNotification(getContext(), latestName, notes, latestOta);
                }

                JSObject res = new JSObject();
                res.put("updateAvailable", available);
                res.put("currentVersion", currentName);
                res.put("currentOtaVersion", currentOta);
                res.put("latestVersion", latestName);
                res.put("latestOtaVersion", latestOta);
                res.put("releaseNotes", notes);
                res.put("bundleUrl", bundleUrl);
                res.put("sizeKb", sizeKb);
                call.resolve(res);
            } catch (Exception e) {
                JSObject res = new JSObject();
                res.put("updateAvailable", false);
                res.put("currentVersion", getCurrentVersionName(getContext()));
                res.put("currentOtaVersion", getCurrentOtaVersion(getContext()));
                res.put("error", e.getMessage() != null ? e.getMessage() : "Offline");
                call.resolve(res);
            }
        });
    }

    private void emitOtaProgress(String stage, int percent, String message) {
        JSObject ev = new JSObject();
        ev.put("stage", stage);
        ev.put("percent", percent);
        ev.put("message", message);
        notifyListeners("otaProgress", ev);
    }

    private void deleteRecursive(File f) {
        if (f == null || !f.exists()) return;
        if (f.isDirectory()) {
            File[] children = f.listFiles();
            if (children != null) {
                for (File c : children) deleteRecursive(c);
            }
        }
        f.delete();
    }

    @PluginMethod
    public void applyUpdate(PluginCall call) {
        String bundleUrl = call.getString("bundleUrl", "");
        int targetOta = call.getInt("otaVersion", 0);
        String targetName = call.getString("versionName", BUILTIN_VERSION_NAME);

        if (bundleUrl == null || bundleUrl.isEmpty() || targetOta <= 0) {
            call.reject("Invalid update bundle metadata");
            return;
        }

        executor.execute(() -> {
            File otaRoot = new File(getContext().getFilesDir(), "ota_bundles");
            File zipFile = new File(otaRoot, "update.zip");
            File stagingDir = new File(otaRoot, "staging");
            File activeDir = new File(otaRoot, "active");
            File backupDir = new File(otaRoot, "backup");

            try {
                otaRoot.mkdirs();
                deleteRecursive(stagingDir);
                stagingDir.mkdirs();

                emitOtaProgress("downloading", 5, "Downloading update...");
                String dlUrl = bundleUrl + (bundleUrl.contains("?") ? "&" : "?") + "t=" + System.currentTimeMillis();
                HttpURLConnection conn = (HttpURLConnection) new URL(dlUrl).openConnection();
                conn.setInstanceFollowRedirects(true);
                conn.setConnectTimeout(15000);
                conn.setReadTimeout(30000);
                conn.setRequestProperty("User-Agent", "NiniAnimeNox-Android/" + BUILTIN_VERSION_NAME);

                int code = conn.getResponseCode();
                if (code < 200 || code >= 300) throw new Exception("Update server HTTP " + code);
                long total = conn.getContentLengthLong();
                long readBytes = 0L;
                int lastPct = 5;

                try (InputStream in = new BufferedInputStream(conn.getInputStream());
                     FileOutputStream fos = new FileOutputStream(zipFile)) {
                    byte[] buf = new byte[16384];
                    int n;
                    while ((n = in.read(buf)) != -1) {
                        fos.write(buf, 0, n);
                        readBytes += n;
                        int pct = total > 0 ? (int) Math.min(75, 5 + (readBytes * 70L) / total) : 45;
                        if (pct > lastPct) {
                            lastPct = pct;
                            emitOtaProgress("downloading", pct, "Downloading update (" + pct + "%)...");
                        }
                    }
                } finally {
                    conn.disconnect();
                }

                emitOtaProgress("extracting", 80, "Installing update inside app...");
                String canonicalStaging = stagingDir.getCanonicalPath();
                try (ZipInputStream zis = new ZipInputStream(new BufferedInputStream(new FileInputStream(zipFile)))) {
                    ZipEntry entry;
                    byte[] buf = new byte[16384];
                    while ((entry = zis.getNextEntry()) != null) {
                        String name = entry.getName();
                        if (name == null || name.isEmpty()) continue;
                        File out = new File(stagingDir, name);
                        if (!out.getCanonicalPath().startsWith(canonicalStaging + File.separator)
                            && !out.getCanonicalPath().equals(canonicalStaging)) {
                            throw new Exception("Blocked unsafe archive path");
                        }
                        if (entry.isDirectory()) {
                            out.mkdirs();
                        } else {
                            File parent = out.getParentFile();
                            if (parent != null) parent.mkdirs();
                            try (FileOutputStream fos = new FileOutputStream(out)) {
                                int n;
                                while ((n = zis.read(buf)) != -1) fos.write(buf, 0, n);
                            }
                        }
                        zis.closeEntry();
                    }
                }
                zipFile.delete();

                File indexCheck = new File(stagingDir, "index.html");
                if (!indexCheck.exists() || indexCheck.length() < 80) {
                    throw new Exception("Update package missing index.html");
                }

                emitOtaProgress("applying", 94, "Activating v" + targetName + "...");
                deleteRecursive(backupDir);
                if (activeDir.exists()) activeDir.renameTo(backupDir);
                if (!stagingDir.renameTo(activeDir)) {
                    if (backupDir.exists()) backupDir.renameTo(activeDir);
                    throw new Exception("Failed to activate update bundle");
                }
                deleteRecursive(backupDir);

                SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
                prefs.edit()
                    .putInt(KEY_OTA_VERSION, targetOta)
                    .putString(KEY_VERSION_NAME, targetName)
                    .apply();

                cancelUpdateNotification(getContext());
                emitOtaProgress("done", 100, "Update installed! Reloading app...");

                JSObject ok = new JSObject();
                ok.put("applied", true);
                ok.put("otaVersion", targetOta);
                ok.put("versionName", targetName);
                call.resolve(ok);

                // Smoothly reload WebView in-place with cleared cache so ALL new changes appear immediately!
                new Handler(Looper.getMainLooper()).postDelayed(() -> {
                    WebView wv = getBridge() != null ? getBridge().getWebView() : null;
                    if (wv != null) {
                        wv.clearCache(true);
                        wv.loadUrl("https://localhost/");
                    }
                }, 450);
            } catch (Exception e) {
                deleteRecursive(stagingDir);
                if (zipFile.exists()) zipFile.delete();
                emitOtaProgress("error", 0, e.getMessage() != null ? e.getMessage() : "Update failed");
                call.reject(e.getMessage() != null ? e.getMessage() : "Update failed");
            }
        });
    }
}
