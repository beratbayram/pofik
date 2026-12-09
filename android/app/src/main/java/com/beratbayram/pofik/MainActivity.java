package com.beratbayram.pofik;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // Immersive game: a swipe from the edge shows the system bars for a moment only.
        insetsController().setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        // Dialogs and the share sheet can bring the bars back.
        if (hasFocus) insetsController().hide(WindowInsetsCompat.Type.systemBars());
    }

    private WindowInsetsControllerCompat insetsController() {
        return WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
    }
}
