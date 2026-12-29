package in.juetconnect.app;

import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.WindowCompat;
import com.getcapacitor.BridgeActivity;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    private static final String OAUTH_SCHEME = "in.juetconnect.app";
    private String pendingOAuthUrl = null;

    @Override
    @SuppressWarnings("deprecation")
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Keep WebView cleanly below the status bar and above the gesture/navigation bar
        WindowCompat.setDecorFitsSystemWindows(getWindow(), true);
        getWindow().setStatusBarColor(Color.parseColor("#1b4d3e"));
        getWindow().setNavigationBarColor(Color.parseColor("#141311"));

        WebView webView = getBridge() != null ? getBridge().getWebView() : null;
        if (webView != null) {
            webView.addJavascriptInterface(new JuetNativeBridge(), "JuetNative");
        }

        captureOAuthIntent(getIntent());

        // Handle hardware/gesture back inside the React SPA instead of exiting immediately
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView currentWebView = getBridge() != null ? getBridge().getWebView() : null;
                if (currentWebView == null) {
                    finish();
                    return;
                }
                currentWebView.evaluateJavascript(
                    "(function(){ if (window.location.pathname === '/' || window.location.pathname === '') { return 'HOME'; } if (window.history.length > 1) { window.history.back(); return 'BACK'; } window.dispatchEvent(new CustomEvent('juet-go-home')); return 'TO_HOME'; })()",
                    result -> {
                        if (result != null && result.contains("HOME") && !result.contains("TO_HOME")) {
                            finish();
                        }
                    }
                );
            }
        });
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        captureOAuthIntent(intent);
    }

    private void captureOAuthIntent(Intent intent) {
        if (intent == null || intent.getData() == null) return;
        Uri data = intent.getData();
        if (OAUTH_SCHEME.equals(data.getScheme())) {
            pendingOAuthUrl = data.toString();
            deliverPendingOAuthUrl();
        }
    }

    private void deliverPendingOAuthUrl() {
        final String url = pendingOAuthUrl;
        if (url == null) return;
        WebView webView = getBridge() != null ? getBridge().getWebView() : null;
        if (webView == null) return;
        String quoted = JSONObject.quote(url);
        String js = "(function(u){ window.__pendingJuetOAuthUrl = u; window.dispatchEvent(new CustomEvent('juet-oauth-callback', { detail: u })); })(" + quoted + ");";
        webView.post(() -> webView.evaluateJavascript(js, null));
    }

    private class JuetNativeBridge {
        @JavascriptInterface
        public void openExternal(String url) {
            if (url == null || (!url.startsWith("https://") && !url.startsWith("http://"))) return;
            runOnUiThread(() -> {
                Intent browserIntent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                startActivity(browserIntent);
            });
        }

        @JavascriptInterface
        public String consumePendingOAuthUrl() {
            String url = pendingOAuthUrl;
            pendingOAuthUrl = null;
            return url == null ? "" : url;
        }
    }
}
