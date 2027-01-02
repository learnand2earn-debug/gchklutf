package com.ninianimenox.app;

import android.app.job.JobParameters;
import android.app.job.JobService;
import android.content.SharedPreferences;

import org.json.JSONObject;

import java.util.concurrent.Executors;

public class UpdateCheckJobService extends JobService {

    @Override
    public boolean onStartJob(JobParameters params) {
        Executors.newSingleThreadExecutor().execute(() -> {
            try {
                JSONObject manifest = LiveUpdaterPlugin.fetchRemoteManifest();
                int latestOta = manifest.optInt("otaVersion", LiveUpdaterPlugin.BUILTIN_OTA_VERSION);
                String latestName = manifest.optString("versionName", LiveUpdaterPlugin.BUILTIN_VERSION_NAME);
                String notes = manifest.optString("releaseNotes", "");

                int currentOta = LiveUpdaterPlugin.getCurrentOtaVersion(getApplicationContext());
                SharedPreferences prefs = getApplicationContext()
                    .getSharedPreferences(LiveUpdaterPlugin.PREFS_NAME, MODE_PRIVATE);
                int lastNotified = prefs.getInt(LiveUpdaterPlugin.KEY_NOTIFIED_VERSION, 0);

                if (latestOta > currentOta && latestOta > lastNotified) {
                    LiveUpdaterPlugin.showUpdateNotification(
                        getApplicationContext(),
                        latestName,
                        notes,
                        latestOta
                    );
                }
            } catch (Exception ignored) {
            } finally {
                jobFinished(params, false);
            }
        });
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) {
        return false;
    }
}
