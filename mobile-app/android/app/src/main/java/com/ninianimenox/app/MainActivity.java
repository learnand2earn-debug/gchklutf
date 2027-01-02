package com.ninianimenox.app;

import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.os.Bundle;
import android.os.Message;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.FrameLayout;
import androidx.activity.OnBackPressedCallback;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebChromeClient;
import com.getcapacitor.BridgeWebViewClient;

import java.io.ByteArrayInputStream;
import java.util.Arrays;
import java.util.List;

public class MainActivity extends BridgeActivity {

    private View customVideoView;
    private WebChromeClient.CustomViewCallback customViewCallback;
    private int originalSystemUiVisibility;
    private boolean appFullscreenActive = false;

    private static final List<String> BLOCKED_AD_FRAGMENTS = Arrays.asList(
        "otakumediapanda.bond",
        "knobblyaglaos.com",
        "vinnyvower.cfd",
        "cainginplookvaluate.cfd",
        "intellipopup.com",
        "adsco.re",
        "yamaexchange.com",
        "veniammiscast.com",
        "potencetoph.cfd",
        "ixoraarsheen.rest",
        "popads.net",
        "popcash.net",
        "doubleclick.net",
        "googlesyndication.com",
        "adsterra.com",
        "propellerads.com",
        "exoclick.com",
        "juicyads.com",
        "acscdn.com",
        "histats.com",
        "onclickalgo.com",
        "monetag.com",
        "betteradsystem.com",
        "syndication.realsrv.com",
        "mc.yandex.ru"
    );

    public static boolean isBlockedAdUrl(String url) {
        if (url == null || url.isEmpty()) return false;
        String lower = url.toLowerCase();
        for (String frag : BLOCKED_AD_FRAGMENTS) {
            if (lower.contains(frag)) return true;
        }
        return false;
    }

    public void setAppFullscreen(boolean enabled) {
        runOnUiThread(() -> {
            appFullscreenActive = enabled;
            if (enabled) {
                originalSystemUiVisibility = getWindow().getDecorView().getSystemUiVisibility();
                getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                        | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                );
                setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
            } else {
                getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_VISIBLE
                );
                setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
            }
        });
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(GoogleAuthPlugin.class);
        registerPlugin(OfflineVaultPlugin.class);
        registerPlugin(LiveUpdaterPlugin.class);
        super.onCreate(savedInstanceState);

        LiveUpdaterPlugin.scheduleBackgroundChecks(this);
        getWindow().getDecorView().setBackgroundColor(Color.parseColor("#0d0f14"));

        // Hardware Back exits fullscreen landscape video cleanly first!
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (customVideoView != null) {
                    exitFullscreenVideo();
                } else if (appFullscreenActive) {
                    setAppFullscreen(false);
                    WebView wv = getBridge() != null ? getBridge().getWebView() : null;
                    if (wv != null) {
                        wv.evaluateJavascript("window.dispatchEvent(new Event('ninianimenox:exit-fullscreen'));", null);
                    }
                } else {
                    setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                    setEnabled(true);
                }
            }
        });

        WebView webView = getBridge().getWebView();
        if (webView != null) {
            WebSettings settings = webView.getSettings();
            settings.setJavaScriptEnabled(true);
            settings.setDomStorageEnabled(true);
            settings.setDatabaseEnabled(true);
            settings.setAllowFileAccess(true);
            settings.setAllowContentAccess(true);
            settings.setMediaPlaybackRequiresUserGesture(false);
            settings.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
            settings.setSupportMultipleWindows(true);
            settings.setJavaScriptCanOpenWindowsAutomatically(false);

            String defaultUa = settings.getUserAgentString();
            if (defaultUa != null && !defaultUa.isEmpty()) {
                String cleanUa = defaultUa
                    .replace("; wv)", ")")
                    .replace(" Version/4.0", "");
                settings.setUserAgentString(cleanUa);
            }

            CookieManager cookieManager = CookieManager.getInstance();
            cookieManager.setAcceptCookie(true);
            cookieManager.setAcceptThirdPartyCookies(webView, true);

            webView.setBackgroundColor(Color.parseColor("#0d0f14"));

            webView.setWebViewClient(new BridgeWebViewClient(getBridge()) {
                @Override
                public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                    String reqUrl = request.getUrl().toString();
                    // Serve Live OTA updated assets seamlessly over APK baseline
                    WebResourceResponse otaResp = LiveUpdaterPlugin.serveOtaOverride(MainActivity.this, reqUrl);
                    if (otaResp != null) {
                        return otaResp;
                    }
                    if (isBlockedAdUrl(reqUrl)) {
                        return new WebResourceResponse(
                            "text/plain",
                            "utf-8",
                            new ByteArrayInputStream(new byte[0])
                        );
                    }
                    String ref = request.getRequestHeaders() != null
                        ? request.getRequestHeaders().get("Referer")
                        : "";
                    OfflineVaultPlugin.recordCapturedStream(reqUrl, ref);
                    return super.shouldInterceptRequest(view, request);
                }
            });

            webView.setWebChromeClient(new BridgeWebChromeClient(getBridge()) {
                @Override
                public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture, Message resultMsg) {
                    return false;
                }

                @Override
                public void onPermissionRequest(PermissionRequest request) {
                    if (request == null) return;
                    for (String res : request.getResources()) {
                        if (PermissionRequest.RESOURCE_PROTECTED_MEDIA_ID.equals(res)) {
                            request.grant(new String[]{PermissionRequest.RESOURCE_PROTECTED_MEDIA_ID});
                            return;
                        }
                    }
                    super.onPermissionRequest(request);
                }

                @Override
                public void onShowCustomView(View view, CustomViewCallback callback) {
                    if (customVideoView != null) {
                        callback.onCustomViewHidden();
                        return;
                    }
                    customVideoView = view;
                    customViewCallback = callback;
                    originalSystemUiVisibility = getWindow().getDecorView().getSystemUiVisibility();

                    FrameLayout decor = (FrameLayout) getWindow().getDecorView();
                    decor.addView(
                        customVideoView,
                        new FrameLayout.LayoutParams(
                            ViewGroup.LayoutParams.MATCH_PARENT,
                            ViewGroup.LayoutParams.MATCH_PARENT
                        )
                    );
                    getWindow().getDecorView().setSystemUiVisibility(
                        View.SYSTEM_UI_FLAG_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    );
                    setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
                }

                @Override
                public void onHideCustomView() {
                    exitFullscreenVideo();
                }
            });
        }
    }

    private void exitFullscreenVideo() {
        if (customVideoView == null) return;
        FrameLayout decor = (FrameLayout) getWindow().getDecorView();
        decor.removeView(customVideoView);
        customVideoView = null;
        getWindow().getDecorView().setSystemUiVisibility(originalSystemUiVisibility);
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
        if (customViewCallback != null) {
            customViewCallback.onCustomViewHidden();
            customViewCallback = null;
        }
    }
}
