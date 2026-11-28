package com.lazypu.app;

import android.graphics.Color;
import android.os.Bundle;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        int navyColor = Color.parseColor("#09204e");
        getWindow().getDecorView().setBackgroundColor(navyColor);
        getWindow().setStatusBarColor(navyColor);

        WindowInsetsControllerCompat controller =
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            // false = light (white) status bar icons on dark navy background
            controller.setAppearanceLightStatusBars(false);
        }
    }
}
