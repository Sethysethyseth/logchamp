package com.logchamp.phonelab;

import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** The workout both the page and the lock screen card read and change. Made up: nothing here reaches LogChamp's server. */
final class Workout {
    static final int REST_MS = 150_000;
    static final int FLASH_MS = 3_500;
    static final int ASK_MS = 60_000;
    private static final int KEEP_HEARS = 200;

    private Workout() {}

    private static SharedPreferences store(Context c) {
        return c.getSharedPreferences("workout", Context.MODE_PRIVATE);
    }

    static synchronized JSONObject read(Context c) {
        try {
            return new JSONObject(store(c).getString("state", "{}"));
        } catch (JSONException e) {
            return new JSONObject();
        }
    }

    interface Change { void on(JSONObject state) throws JSONException; }

    static synchronized JSONObject change(Context c, Change change) {
        JSONObject s = read(c);
        try {
            change.on(s);
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
        store(c).edit().putString("state", s.toString()).apply();
        return s;
    }

    static JSONArray example() {
        try {
            return new JSONArray("[{'name':'deadlift','last':315,'lastReps':3},{'name':'bench press','last':185,'lastReps':8},{'name':'barbell row','last':155,'lastReps':10}]".replace('\'', '"'));
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    static void start(Context c, JSONArray lifts, boolean holdMic) {
        change(c, s -> {
            s.put("lifts", lifts).put("open", true).put("holdMic", holdMic).put("logged", new JSONArray()).put("restUntil", 0);
            tell(s, "", 0);
            if (!s.has("hears")) s.put("hears", new JSONArray());
            moveTo(s, 0);
        });
    }

    static JSONObject lift(JSONObject s) {
        JSONArray lifts = s.optJSONArray("lifts");
        JSONObject l = lifts == null ? null : lifts.optJSONObject(s.optInt("on"));
        return l == null ? new JSONObject() : l;
    }

    static void moveTo(JSONObject s, int at) throws JSONException {
        s.put("on", at);
        JSONObject l = lift(s);
        s.put("weight", l.optDouble("last", 45)).put("reps", l.optInt("lastReps", 8)).put("rpe", JSONObject.NULL).put("pick", "weight");
    }

    static int liftNamed(JSONObject s, String name) {
        JSONArray lifts = s.optJSONArray("lifts");
        for (int i = 0; lifts != null && i < lifts.length(); i += 1) if (name.equals(lifts.optJSONObject(i).optString("name"))) return i;
        return s.optInt("on");
    }

    /** A line on the card. The small card shows it in place of the numbers for `ms`, then the numbers are back. */
    static void tell(JSONObject s, String text, long ms) throws JSONException {
        s.put("say", text).put("sayUntil", text.isEmpty() ? 0 : System.currentTimeMillis() + ms);
    }

    static void step(JSONObject s, int way) throws JSONException {
        if ("reps".equals(s.optString("pick"))) s.put("reps", Math.max(1, s.optInt("reps") + way));
        else s.put("weight", Math.max(0, s.optDouble("weight") + way * 5));
        tell(s, "", 0);
    }

    static void log(JSONObject s, String how) throws JSONException {
        long now = System.currentTimeMillis();
        s.getJSONArray("logged").put(new JSONObject()
            .put("lift", lift(s).optString("name")).put("weight", s.optDouble("weight")).put("reps", s.optInt("reps"))
            .put("rpe", s.isNull("rpe") ? JSONObject.NULL : s.opt("rpe")).put("how", how).put("at", now));
        lift(s).put("last", s.optDouble("weight")).put("lastReps", s.optInt("reps"));
        tell(s, "Logged " + setText(s), FLASH_MS);
        s.put("restUntil", now + REST_MS).put("rpe", JSONObject.NULL);
    }

    static void undo(JSONObject s) throws JSONException {
        JSONArray logged = s.getJSONArray("logged");
        if (logged.length() == 0) return;
        logged.remove(logged.length() - 1);
        s.put("restUntil", 0);
        tell(s, "Undone", FLASH_MS);
    }

    static int setsOf(JSONObject s) {
        JSONArray logged = s.optJSONArray("logged");
        int n = 0;
        for (int i = 0; logged != null && i < logged.length(); i += 1) if (lift(s).optString("name").equals(logged.optJSONObject(i).optString("lift"))) n += 1;
        return n;
    }

    static void heard(JSONObject s, JSONObject hear) throws JSONException {
        JSONArray hears = s.optJSONArray("hears");
        if (hears == null) hears = new JSONArray();
        hears.put(hear);
        while (hears.length() > KEEP_HEARS) hears.remove(0);
        s.put("hears", hears);
    }

    static String number(double n) {
        return n == Math.rint(n) ? String.valueOf((long) n) : String.valueOf(n);
    }

    static String setText(JSONObject s) {
        String set = number(s.optDouble("weight")) + " x " + s.optInt("reps") + (s.isNull("rpe") ? "" : " @ " + number(s.optDouble("rpe")));
        return set.replace(' ', '\u00A0'); // never broken over two lines
    }
}
