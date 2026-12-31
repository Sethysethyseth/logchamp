package com.logchamp.phonelab;

import android.Manifest;
import android.os.Build;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.lang.ref.WeakReference;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** What the page can ask of the phone. */
@CapacitorPlugin(name = "Card", permissions = {
    @Permission(alias = "mic", strings = { Manifest.permission.RECORD_AUDIO }),
    @Permission(alias = "notes", strings = { "android.permission.POST_NOTIFICATIONS" })
})
public class CardPlugin extends Plugin {
    private static WeakReference<CardPlugin> page = new WeakReference<>(null);

    @Override
    public void load() {
        page = new WeakReference<>(this);
    }

    /** Tells the page, if it is there, that something changed. */
    static void tellPage() {
        CardPlugin p = page.get();
        if (p != null) p.notifyListeners("changed", new JSObject());
    }

    private JSObject state() throws JSONException {
        return JSObject.fromJSONObject(Workout.read(getContext()));
    }

    @PluginMethod
    public void read(PluginCall call) throws JSONException {
        call.resolve(state());
    }

    @PluginMethod
    public void start(PluginCall call) throws JSONException {
        boolean askNotes = Build.VERSION.SDK_INT >= 33 && getPermissionState("notes") != PermissionState.GRANTED;
        if (getPermissionState("mic") != PermissionState.GRANTED || askNotes) requestPermissionForAliases(askNotes ? new String[] { "mic", "notes" } : new String[] { "mic" }, call, "begin");
        else begin(call);
    }

    @PermissionCallback
    private void begin(PluginCall call) throws JSONException {
        JSArray lifts = call.getArray("lifts");
        Workout.start(getContext(), lifts == null || lifts.length() == 0 ? Workout.example() : new JSONArray(lifts.toString()), Boolean.TRUE.equals(call.getBoolean("holdMic", true)));
        CardService.send(getContext(), CardService.SHOW);
        call.resolve(state());
    }

    /** The same taps the card has: say, up, down, weight, reps, log, undo, next, stop. */
    @PluginMethod
    public void tap(PluginCall call) throws JSONException {
        CardService.send(getContext(), call.getString("what", CardService.SHOW));
        call.resolve(state());
    }

    /** Right or wrong, and what was meant: this is the test score. */
    @PluginMethod
    public void mark(PluginCall call) throws JSONException {
        double at = call.getDouble("at", 0.0);
        JSONObject meant = call.getObject("meant");
        Workout.change(getContext(), s -> {
            JSONArray hears = s.getJSONArray("hears");
            for (int i = 0; i < hears.length(); i += 1) if (hears.getJSONObject(i).optDouble("at") == at) hears.getJSONObject(i).put("right", call.getBoolean("right")).put("meant", meant == null ? JSONObject.NULL : meant);
        });
        call.resolve(state());
    }
}
