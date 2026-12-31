package com.logchamp.phonelab;

import android.content.pm.ApplicationInfo;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(CardPlugin.class);
        super.onCreate(savedInstanceState);
        // The GitHub test run starts a workout this way, so nobody has to tap through the page.
        boolean test = (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        if (test && getIntent().getBooleanExtra("lab", false)) {
            Workout.start(this, Workout.example(), getIntent().getBooleanExtra("holdMic", true));
            CardService.send(this, CardService.SHOW);
        }
    }
}
