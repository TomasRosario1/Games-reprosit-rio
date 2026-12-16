package pt.odiopuro.albumexperimental;

import android.annotation.SuppressLint;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.activity.OnBackPressedCallback;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.webkit.WebViewAssetLoader;

import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

public class MainActivity extends AppCompatActivity {

    private static final String START_URL = "https://appassets.androidplatform.net/assets/web/index.html";
    private WebView webView;
    private WebViewAssetLoader assetLoader;
    private long lastBackPressMs = 0L;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }

        webView = new WebView(this);
        webView.setBackgroundColor(Color.BLACK);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setHorizontalScrollBarEnabled(false);
        webView.setVerticalScrollBarEnabled(false);
        webView.setHapticFeedbackEnabled(false);
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);
        setContentView(webView);

        WebSettings ws = webView.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setDatabaseEnabled(true);
        ws.setMediaPlaybackRequiresUserGesture(false);
        ws.setAllowFileAccess(false);
        ws.setAllowContentAccess(true);
        ws.setUseWideViewPort(true);
        ws.setLoadWithOverviewMode(true);
        ws.setSupportZoom(false);
        ws.setBuiltInZoomControls(false);
        ws.setDisplayZoomControls(false);
        ws.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        ws.setCacheMode(WebSettings.LOAD_DEFAULT);

        assetLoader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new OfflineWebPathHandler(getAssets()))
                .build();

        webView.addJavascriptInterface(new AndroidBridge(), "AndroidApp");
        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient() {
            @Nullable
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String host = request.getUrl().getHost();
                return host != null && !"appassets.androidplatform.net".equalsIgnoreCase(host);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                view.evaluateJavascript("window.__ANDROID_APP__ = true;", null);
            }
        });

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                handleAndroidBack();
            }
        });

        hideSystemBars();
        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl(START_URL);
        }
    }

    private void handleAndroidBack() {
        if (webView == null) {
            finish();
            return;
        }
        String url = webView.getUrl();
        if (url != null && url.contains("/versao-a/")) {
            String js = "(function(){"
                    + "if(window.Rhythm5Lane && window.Rhythm5Lane.isActive && window.Rhythm5Lane.isActive()){"
                    + "  window.Rhythm5Lane.handleKeyDown('Escape'); return;"
                    + "}"
                    + "if(window.UIShell && window.UIShell.isShopOpen && window.UIShell.isShopOpen()){"
                    + "  window.UIShell.closeShop(); return;"
                    + "}"
                    + "if(window.UIShell && window.UIShell.setPause && window.UIShell.isPaused){"
                    + "  window.UIShell.setPause(!window.UIShell.isPaused()); return;"
                    + "}"
                    + "window.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape'}));"
                    + "})();";
            webView.evaluateJavascript(js, null);
            return;
        }
        if (webView.canGoBack()) {
            webView.goBack();
            return;
        }
        long now = System.currentTimeMillis();
        if (now - lastBackPressMs < 2000L) {
            finish();
        } else {
            lastBackPressMs = now;
            Toast.makeText(this, "Prime outra vez para sair", Toast.LENGTH_SHORT).show();
        }
    }

    private void hideSystemBars() {
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            controller.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            controller.hide(WindowInsetsCompat.Type.systemBars());
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            hideSystemBars();
        }
    }

    @Override
    protected void onSaveInstanceState(@NonNull Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) {
            webView.saveState(outState);
        }
    }

    @Override
    protected void onPause() {
        if (webView != null) {
            webView.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        hideSystemBars();
        if (webView != null) {
            webView.onResume();
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.loadUrl("about:blank");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (event.getKeyCode() == KeyEvent.KEYCODE_BACK && event.getAction() == KeyEvent.ACTION_UP) {
            handleAndroidBack();
            return true;
        }
        return super.dispatchKeyEvent(event);
    }

    private final class AndroidBridge {
        @JavascriptInterface
        public boolean isAndroidApp() {
            return true;
        }

        @JavascriptInterface
        public void exitApp() {
            runOnUiThread(MainActivity.this::finish);
        }
    }

    private static final class OfflineWebPathHandler implements WebViewAssetLoader.PathHandler {
        private static final Map<String, String> MIME_TYPES = new HashMap<>();

        static {
            MIME_TYPES.put("html", "text/html");
            MIME_TYPES.put("htm", "text/html");
            MIME_TYPES.put("js", "application/javascript");
            MIME_TYPES.put("mjs", "application/javascript");
            MIME_TYPES.put("css", "text/css");
            MIME_TYPES.put("json", "application/json");
            MIME_TYPES.put("csv", "text/csv");
            MIME_TYPES.put("png", "image/png");
            MIME_TYPES.put("jpg", "image/jpeg");
            MIME_TYPES.put("jpeg", "image/jpeg");
            MIME_TYPES.put("webp", "image/webp");
            MIME_TYPES.put("svg", "image/svg+xml");
            MIME_TYPES.put("ico", "image/x-icon");
            MIME_TYPES.put("glb", "model/gltf-binary");
            MIME_TYPES.put("gltf", "model/gltf+json");
            MIME_TYPES.put("ogg", "audio/ogg");
            MIME_TYPES.put("mp3", "audio/mpeg");
            MIME_TYPES.put("m4a", "audio/mp4");
            MIME_TYPES.put("wav", "audio/wav");
            MIME_TYPES.put("otf", "font/otf");
            MIME_TYPES.put("ttf", "font/ttf");
            MIME_TYPES.put("woff", "font/woff");
            MIME_TYPES.put("woff2", "font/woff2");
        }

        private final AssetManager assets;

        OfflineWebPathHandler(AssetManager assets) {
            this.assets = assets;
        }

        @Nullable
        @Override
        public WebResourceResponse handle(@NonNull String path) {
            String clean = path;
            int q = clean.indexOf('?');
            if (q >= 0) clean = clean.substring(0, q);
            int h = clean.indexOf('#');
            if (h >= 0) clean = clean.substring(0, h);
            while (clean.startsWith("/")) clean = clean.substring(1);
            if (clean.isEmpty() || clean.endsWith("/")) clean += "index.html";
            if (!hasExtension(clean)) clean += "/index.html";
            if (clean.contains("..")) return null;

            InputStream is;
            try {
                is = assets.open(clean);
            } catch (IOException e) {
                return null;
            }

            String mime = guessMimeType(clean);
            boolean isText = mime.startsWith("text/")
                    || "application/javascript".equals(mime)
                    || "application/json".equals(mime)
                    || "image/svg+xml".equals(mime);
            Map<String, String> headers = new HashMap<>();
            headers.put("Access-Control-Allow-Origin", "*");
            headers.put("Cache-Control", "no-store");
            return new WebResourceResponse(mime, isText ? "UTF-8" : null, 200, "OK", headers, is);
        }

        private static boolean hasExtension(String p) {
            int slash = p.lastIndexOf('/');
            int dot = p.lastIndexOf('.');
            return dot > slash;
        }

        private static String guessMimeType(String p) {
            int dot = p.lastIndexOf('.');
            if (dot < 0 || dot >= p.length() - 1) return "application/octet-stream";
            String ext = p.substring(dot + 1).toLowerCase(Locale.ROOT);
            String m = MIME_TYPES.get(ext);
            return m != null ? m : "application/octet-stream";
        }
    }
}
