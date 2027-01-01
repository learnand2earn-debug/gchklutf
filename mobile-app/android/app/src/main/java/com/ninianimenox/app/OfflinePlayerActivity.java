package com.ninianimenox.app;

import android.app.Activity;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.MediaController;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;
import android.widget.VideoView;

import java.io.File;

public class OfflinePlayerActivity extends Activity {

    private VideoView videoView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
        );

        String filePath = getIntent().getStringExtra("filePath");
        String title = getIntent().getStringExtra("title");
        String epLabel = getIntent().getStringExtra("epLabel");

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);

        videoView = new VideoView(this);
        FrameLayout.LayoutParams vp = new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT
        );
        vp.gravity = Gravity.CENTER;
        root.addView(videoView, vp);

        ProgressBar spinner = new ProgressBar(this);
        FrameLayout.LayoutParams sp = new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.WRAP_CONTENT,
            ViewGroup.LayoutParams.WRAP_CONTENT
        );
        sp.gravity = Gravity.CENTER;
        root.addView(spinner, sp);

        // Sleek translucent top bar with Back button & Offline Vault badge
        LinearLayout topBar = new LinearLayout(this);
        topBar.setOrientation(LinearLayout.HORIZONTAL);
        topBar.setGravity(Gravity.CENTER_VERTICAL);
        topBar.setBackgroundColor(Color.parseColor("#B30D0F14"));
        int pad = (int) (12 * getResources().getDisplayMetrics().density);
        topBar.setPadding(pad, pad, pad, pad);

        TextView backBtn = new TextView(this);
        backBtn.setText("← Back");
        backBtn.setTextColor(Color.WHITE);
        backBtn.setTextSize(15f);
        backBtn.setPadding(pad / 2, pad / 3, pad, pad / 3);
        backBtn.setOnClickListener(v -> finish());
        topBar.addView(backBtn);

        TextView titleView = new TextView(this);
        String fullTitle = (title != null ? title : "NiniAnimeNox")
            + (epLabel != null && !epLabel.isEmpty() ? "  ·  " + epLabel : "");
        titleView.setText(fullTitle);
        titleView.setTextColor(Color.WHITE);
        titleView.setTextSize(15f);
        titleView.setSingleLine(true);
        LinearLayout.LayoutParams tp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        topBar.addView(titleView, tp);

        TextView badge = new TextView(this);
        badge.setText("OFFLINE VAULT");
        badge.setTextColor(Color.parseColor("#4ADE80"));
        badge.setTextSize(11f);
        topBar.addView(badge);

        FrameLayout.LayoutParams barParams = new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.WRAP_CONTENT
        );
        barParams.gravity = Gravity.TOP;
        root.addView(topBar, barParams);

        setContentView(root);

        if (filePath == null || !new File(filePath).exists()) {
            Toast.makeText(this, "Offline video file missing.", Toast.LENGTH_SHORT).show();
            finish();
            return;
        }

        MediaController controller = new MediaController(this);
        controller.setAnchorView(videoView);
        videoView.setMediaController(controller);
        videoView.setVideoURI(Uri.fromFile(new File(filePath)));

        videoView.setOnPreparedListener(mp -> {
            spinner.setVisibility(View.GONE);
            mp.start();
        });
        videoView.setOnErrorListener((mp, what, extra) -> {
            spinner.setVisibility(View.GONE);
            Toast.makeText(this, "Unable to decode this offline video format.", Toast.LENGTH_LONG).show();
            return true;
        });
        videoView.setOnCompletionListener(mp -> finish());
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (videoView != null && videoView.isPlaying()) {
            videoView.pause();
        }
    }
}
