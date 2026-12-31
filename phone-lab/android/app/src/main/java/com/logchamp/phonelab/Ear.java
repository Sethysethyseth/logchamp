package com.logchamp.phonelab;

import android.annotation.SuppressLint;
import android.content.Context;
import android.content.Intent;
import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.AudioRecordingConfiguration;
import android.media.MediaRecorder;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognitionSupport;
import android.speech.RecognitionSupportCallback;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.util.Log;
import android.webkit.WebView;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Collections;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Listens once, then lets understand.js (the same file the page and the tests use) turn what was heard into a set.
 * Sure: logs it, with Undo on the card. Not sure: fills in the row and waits for the check.
 */
final class Ear implements RecognitionListener {
    private final CardService card;
    private final Handler main = new Handler(Looper.getMainLooper());
    private SpeechRecognizer phone;
    private SpeechRecognizer pack;
    private boolean hasPack = true; // until told otherwise
    private boolean onPhone;
    private WebView brain;
    private JSONObject now;
    private long since;
    private float loudest; // how loud it got, by the listener's own scale

    Ear(CardService card) {
        this.card = card;
        main.post(this::wake);
        main.post(this::packUp);
    }

    private static Intent ask(Context c) {
        return new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE, "en-US")
            .putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, c.getPackageName())
            .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5);
    }

    /** Listening on the phone itself needs its English pack. Look when the workout starts, and fetch it if it is missing. */
    private void packUp() {
        if (Build.VERSION.SDK_INT < 33 || !SpeechRecognizer.isOnDeviceRecognitionAvailable(card)) return;
        pack = SpeechRecognizer.createOnDeviceSpeechRecognizer(card);
        pack.checkRecognitionSupport(ask(card), card.getMainExecutor(), new RecognitionSupportCallback() {
            @Override
            public void onSupportResult(RecognitionSupport has) {
                hasPack = has.getInstalledOnDeviceLanguages().contains("en-US");
                Log.i(CardService.TAG, "pack installed=" + has.getInstalledOnDeviceLanguages() + " pending=" + has.getPendingOnDeviceLanguages() + " can fetch en-US=" + has.getSupportedOnDeviceLanguages().contains("en-US"));
                if (!hasPack && pack != null) pack.triggerModelDownload(ask(card));
            }

            @Override
            public void onError(int code) {
                Log.i(CardService.TAG, "pack check failed=" + code);
            }
        });
    }

    boolean listening() {
        return now != null;
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void wake() {
        if (brain != null) return;
        try (InputStream in = card.getAssets().open("public/understand.js")) {
            ByteArrayOutputStream all = new ByteArrayOutputStream();
            byte[] part = new byte[8192];
            for (int n; (n = in.read(part)) > 0; ) all.write(part, 0, n);
            brain = new WebView(card.getApplicationContext());
            brain.getSettings().setJavaScriptEnabled(true);
            brain.evaluateJavascript(all.toString("UTF-8").replaceAll("(?m)^export ", ""), null);
            // Once for nothing, so the first real set is quick.
            brain.evaluateJavascript("understand('100 for 5', { on: 'a', lifts: [{ name: 'a', last: 100, lastReps: 5 }] }).weight", ok -> Log.i(CardService.TAG, "brain ready=" + ok));
        } catch (IOException | RuntimeException e) {
            Log.e(CardService.TAG, "no brain", e);
        }
    }

    private void begin(JSONObject s, boolean locked) {
        since = System.currentTimeMillis();
        loudest = -99;
        now = new JSONObject();
        try {
            now.put("at", since).put("locked", locked).put("on", Workout.lift(s).optString("name")).put("lifts", s.optJSONArray("lifts"));
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    /** As if the listener had written this. */
    void pretend(JSONObject s, boolean locked, String text) {
        cancel();
        begin(s, locked);
        put("ear", "pretend");
        Bundle results = new Bundle();
        results.putStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION, new ArrayList<>(Collections.singletonList(text)));
        onResults(results);
    }

    void listen(JSONObject s, boolean locked) {
        begin(s, locked);
        onPhone = hasPack && Build.VERSION.SDK_INT >= 31 && SpeechRecognizer.isOnDeviceRecognitionAvailable(card);
        put("ear", onPhone ? "on the phone" : SpeechRecognizer.isRecognitionAvailable(card) ? "phone's default" : "none");
        Log.i(CardService.TAG, "ear=" + now.optString("ear"));
        if ("none".equals(now.optString("ear"))) failed("This phone has no listener");
        else open();
    }

    private void open() {
        if (phone != null) phone.destroy();
        phone = onPhone && Build.VERSION.SDK_INT >= 31 ? SpeechRecognizer.createOnDeviceSpeechRecognizer(card) : SpeechRecognizer.createSpeechRecognizer(card);
        phone.setRecognitionListener(this);
        Intent ask = ask(card).putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, onPhone);
        if (Build.VERSION.SDK_INT >= 33) ask.putStringArrayListExtra(RecognizerIntent.EXTRA_BIASING_STRINGS, hints(Workout.read(card)));
        phone.startListening(ask);
    }

    private void put(String key, String value) {
        try {
            now.put(key, value);
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    /** The words to expect: today's lifts, RPE, and the weights around last time's. */
    private static ArrayList<String> hints(JSONObject s) {
        ArrayList<String> out = new ArrayList<>();
        JSONArray lifts = s.optJSONArray("lifts");
        for (int i = 0; lifts != null && i < lifts.length(); i += 1) out.add(lifts.optJSONObject(i).optString("name"));
        Collections.addAll(out, "RPE", "reps", "pounds");
        double last = Workout.lift(s).optDouble("last", 0);
        for (int d = -4; d <= 6; d += 1) if (last + d * 5 > 0) out.add(Workout.number(last + d * 5));
        return out;
    }

    void stop() {
        if (phone != null) phone.stopListening();
    }

    void cancel() {
        now = null;
        if (phone != null) phone.destroy();
        phone = null;
    }

    void close() {
        cancel();
        main.removeCallbacksAndMessages(null);
        if (pack != null) pack.destroy();
        pack = null;
        if (brain != null) brain.destroy();
        brain = null;
    }

    @Override
    public void onResults(Bundle results) {
        ArrayList<String> said = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        JSONObject hear = now;
        if (hear == null) return;
        if (said == null || said.isEmpty() || brain == null) {
            failed("Didn't catch that");
            return;
        }
        try {
            float[] sure = results.getFloatArray(SpeechRecognizer.CONFIDENCE_SCORES);
            hear.put("heard", new JSONArray(said)).put("phoneSure", sure != null && sure.length > 0 ? (double) sure[0] : JSONObject.NULL);
            JSONObject today = new JSONObject().put("on", hear.opt("on")).put("lifts", hear.opt("lifts"));
            String code = "(() => { const s = understand(" + new JSONArray(said) + ", " + today + "); return s && { ...s, log: s.sure >= SURE }; })()";
            brain.evaluateJavascript(code, json -> understood(hear, json));
        } catch (JSONException e) {
            failed("Didn't catch that");
        }
    }

    private void understood(JSONObject hear, String json) {
        if (hear != now) return; // another button was tapped meanwhile
        JSONObject got;
        try {
            got = new JSONObject(json);
        } catch (JSONException e) {
            failed("Didn't catch that");
            return;
        }
        Workout.change(card, s -> {
            hear.put("got", got).put("loudest", loudest).put("ms", System.currentTimeMillis() - since);
            int at = Workout.liftNamed(s, got.getString("lift"));
            boolean moved = at != s.optInt("on");
            if (moved) Workout.moveTo(s, at);
            s.put("weight", got.getDouble("weight")).put("reps", got.getInt("reps")).put("rpe", got.isNull("rpe") ? JSONObject.NULL : got.get("rpe"));
            String set = (moved ? got.getString("lift") + " " : "") + Workout.setText(s); // a new lift is always named
            boolean log = got.optBoolean("log");
            if (log) Workout.log(s, "voice");
            Workout.tell(s, log ? "Logged " + set : set + "?", log ? Workout.FLASH_MS : Workout.ASK_MS);
            Workout.heard(s, hear);
        });
        Log.i(CardService.TAG, "heard=" + hear);
        cancel();
        card.draw();
    }

    @Override
    public void onError(int code) {
        if (now == null) return;
        if (onPhone && (code == SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED || code == SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE)) {
            // No English pack on this phone yet: use its other listener now.
            Log.i(CardService.TAG, "no pack (" + code + "), trying the default");
            hasPack = onPhone = false;
            put("ear", "phone's default");
            open();
            return;
        }
        failed(code == SpeechRecognizer.ERROR_NO_MATCH || code == SpeechRecognizer.ERROR_SPEECH_TIMEOUT ? "Didn't catch that" : "Listening failed (" + code + ")");
    }

    /** Says so on the card, and notes whether the mic itself gave us sound: that tells a blocked mic from a missing listener. */
    private void failed(String why) {
        JSONObject hear = now;
        cancel();
        new Thread(() -> {
            String mic = tryMic();
            Log.i(CardService.TAG, "failed=" + why + " locked=" + hear.optBoolean("locked") + " rawMic=" + mic + " loudest=" + loudest);
            Workout.change(card, s -> {
                Workout.heard(s, hear.put("error", why).put("rawMic", mic).put("loudest", loudest));
                Workout.tell(s, why, Workout.FLASH_MS);
            });
            main.post(card::draw);
        }).start();
    }

    @SuppressLint("MissingPermission") // the service only gets here once it holds the mic
    private String tryMic() {
        AudioRecord mic = null;
        try {
            int size = Math.max(6400, AudioRecord.getMinBufferSize(16000, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT));
            mic = new AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION, 16000, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, size);
            mic.startRecording();
            short[] sound = new short[8000];
            int got = mic.read(sound, 0, sound.length);
            AudioRecordingConfiguration live = Build.VERSION.SDK_INT >= 29 ? mic.getActiveRecordingConfiguration() : null;
            int peak = 0;
            for (int i = 0; i < got; i += 1) peak = Math.max(peak, Math.abs(sound[i]));
            return "read " + got + ", peak " + peak + (live == null ? "" : live.isClientSilenced() ? ", SILENCED by Android" : ", allowed");
        } catch (RuntimeException e) {
            return "refused: " + e.getMessage();
        } finally {
            if (mic != null) mic.release();
        }
    }

    @Override public void onReadyForSpeech(Bundle params) { Log.i(CardService.TAG, "listening after ms=" + (System.currentTimeMillis() - since)); }
    @Override public void onBeginningOfSpeech() {}
    @Override public void onRmsChanged(float db) { loudest = Math.max(loudest, db); }
    @Override public void onBufferReceived(byte[] buffer) {}
    @Override public void onEndOfSpeech() {}
    @Override public void onPartialResults(Bundle partial) {}
    @Override public void onEvent(int type, Bundle params) {}
}
