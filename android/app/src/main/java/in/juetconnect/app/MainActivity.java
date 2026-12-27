package in.juetconnect.app;

import android.graphics.Color;
import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.WindowCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    @SuppressWarnings("deprecation")
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Keep WebView cleanly below the status bar and above the gesture/navigation bar
        WindowCompat.setDecorFitsSystemWindows(getWindow(), true);
        getWindow().setStatusBarColor(Color.parseColor("#1b4d3e"));
        getWindow().setNavigationBarColor(Color.parseColor("#141311"));

        // Handle hardware/gesture back inside the React SPA instead of exiting immediately
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView webView = getBridge() != null ? getBridge().getWebView() : null;
                if (webView == null) {
                    finish();
                    return;
                }
                webView.evaluateJavascript(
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
}
