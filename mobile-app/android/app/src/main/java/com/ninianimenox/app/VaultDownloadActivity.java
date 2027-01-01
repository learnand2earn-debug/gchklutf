package com.ninianimenox.app;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.os.Message;
import android.view.Gravity;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.io.ByteArrayInputStream;

public class VaultDownloadActivity extends Activity {

    private WebView webView;
    private boolean captured = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        String url = getIntent().getStringExtra("url");
        String title = getIntent().getStringExtra("title");

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.parseColor("#0D0F14"));

        // Top Bar
        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setBackgroundColor(Color.parseColor("#151923"));
        int pad = (int) (14 * getResources().getDisplayMetrics().density);
        bar.setPadding(pad, pad, pad, pad);

        TextView back = new TextView(this);
        back.setText("✕ Close");
        back.setTextColor(Color.parseColor("#FF4757"));
        back.setTextSize(14f);
        back.setPadding(0, 0, pad, 0);
        back.setOnClickListener(v -> {
            setResult(Activity.RESULT_CANCELED);
            finish();
        });
        bar.addView(back);

        TextView heading = new TextView(this);
        heading.setText("Save Privately to App · " + (title != null ? title : "Download"));
        heading.setTextColor(Color.WHITE);
        heading.setTextSize(14f);
        heading.setSingleLine(true);
        bar.addView(heading, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        root.addView(bar);

        TextView hint = new TextView(this);
        hint.setText("Tap Download on the page — NiniAnimeNox will automatically save it privately inside the app (hidden from Gallery).");
        hint.setTextColor(Color.parseColor("#98A3B8"));
        hint.setTextSize(12f);
        hint.setBackgroundColor(Color.parseColor("#1C2230"));
        hint.setPadding(pad, pad / 2, pad, pad / 2);
        root.addView(hint);

        webView = new WebView(this);
        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setSupportMultipleWindows(true);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        String ua = s.getUserAgentString();
        if (ua != null) s.setUserAgentString(ua.replace("; wv)", "").replace(" Version/4.0", ""));

        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true);

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture, Message resultMsg) {
                return false; // Block ad popups
            }
        });

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                String reqUrl = request.getUrl().toString();
                if (MainActivity.isBlockedAdUrl(reqUrl)) {
                    return new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
                }
                return super.shouldInterceptRequest(view, request);
            }
        });

        // Intercept file download directly into private app vault!
        webView.setDownloadListener((downloadUrl, userAgent, contentDisposition, mimetype, contentLength) -> {
            if (captured || downloadUrl == null || downloadUrl.isEmpty()) return;
            captured = true;
            String cookies = CookieManager.getInstance().getCookie(downloadUrl);
            Intent data = new Intent();
            data.putExtra("downloadUrl", downloadUrl);
            data.putExtra("cookies", cookies != null ? cookies : "");
            data.putExtra("referer", webView.getUrl() != null ? webView.getUrl() : "");
            setResult(Activity.RESULT_OK, data);
            finish();
        });

        root.addView(webView, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        setContentView(root);

        if (url != null && !url.isEmpty()) {
            webView.loadUrl(url);
        } else {
            finish();
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
        }
        super.onDestroy();
    }
}
