package com.logchamp.phonelab;

import android.Manifest;
import android.app.KeyguardManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.SystemClock;
import android.util.Log;
import android.view.View;
import android.widget.RemoteViews;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * The lock screen card, and the ear behind it. Lives for as long as the workout does.
 *
 * Android gives a service the mic if it was started while the app was open, so it is started with the workout and asks for
 * the mic there and then ("holdMic"). Android shows its green dot only while something is really listening.
 * With holdMic off it asks at the tap instead: the lab tries both.
 */
public class CardService extends Service {
    static final String TAG = "PhoneLab";
    static final String SHOW = "show";
    private static final String CHANNEL = "workout";
    private static final int ID = 1;
    private Ear ear;
    private boolean hasMic;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final Runnable later = this::draw;

    static void send(Context c, String what) {
        ContextCompat.startForegroundService(c, new Intent(c, CardService.class).setAction(what));
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        NotificationChannel channel = new NotificationChannel(CHANNEL, "Workout card", NotificationManager.IMPORTANCE_DEFAULT);
        channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        channel.setSound(null, null);
        channel.enableVibration(false);
        getSystemService(NotificationManager.class).createNotificationChannel(channel);
        ear = new Ear(this);
    }

    @Override
    public void onDestroy() {
        main.removeCallbacks(later);
        ear.close();
        super.onDestroy();
    }

    boolean locked() {
        return getSystemService(KeyguardManager.class).isKeyguardLocked();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String what = intent == null || intent.getAction() == null ? SHOW : intent.getAction();
        JSONObject s = Workout.read(this);
        boolean say = "say".equals(what);
        stand(say || s.optBoolean("holdMic", true));
        Log.i(TAG, "tap=" + what + " locked=" + locked() + " mic=" + hasMic);
        if ("stop".equals(what) || !s.optBoolean("open")) {
            Workout.change(this, x -> x.put("open", false));
            ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
            stopSelf();
            CardPlugin.tellPage();
            return START_NOT_STICKY;
        }
        if (say) {
            if (ear.listening()) ear.stop();
            else if (hasMic) ear.listen(s, locked());
            else Workout.change(this, x -> Workout.tell(x, "Open the app to use the mic", Workout.ASK_MS));
        } else if ("pretend".equals(what)) {
            ear.pretend(s, locked(), intent.getStringExtra("text")); // the GitHub test: its phone has no working mic
        } else if (!SHOW.equals(what)) {
            ear.cancel();
            Workout.change(this, x -> tapped(x, what));
        }
        draw();
        return START_NOT_STICKY;
    }

    private static void tapped(JSONObject s, String what) throws JSONException {
        switch (what) {
            case "up": Workout.step(s, 1); break;
            case "down": Workout.step(s, -1); break;
            case "weight": s.put("pick", "weight"); Workout.tell(s, "", 0); break;
            case "reps": s.put("pick", "reps"); Workout.tell(s, "", 0); break;
            case "log": Workout.log(s, "tap"); break;
            case "undo": Workout.undo(s); break;
            case "next": Workout.moveTo(s, (s.optInt("on") + 1) % Math.max(1, s.getJSONArray("lifts").length())); Workout.tell(s, "", 0); break;
            default: break;
        }
    }

    /** Puts the card up; asks for the mic with it when told to. */
    private void stand(boolean withMic) {
        int plain = Build.VERSION.SDK_INT >= 34 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE : 0;
        boolean allowed = checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED;
        if ((withMic || hasMic) && allowed && Build.VERSION.SDK_INT >= 30) {
            try {
                ServiceCompat.startForeground(this, ID, card(), plain | ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE);
                hasMic = true;
                return;
            } catch (SecurityException | IllegalStateException e) {
                Log.w(TAG, "mic refused by Android: " + e.getMessage());
            }
        }
        hasMic = allowed && Build.VERSION.SDK_INT < 30;
        ServiceCompat.startForeground(this, ID, card(), plain);
    }

    void draw() {
        getSystemService(NotificationManager.class).notify(ID, card());
        // Draw again when the line on the card has had its time, and when the rest is over.
        main.removeCallbacks(later);
        JSONObject s = Workout.read(this);
        for (String until : new String[] { "sayUntil", "restUntil" }) {
            long left = s.optLong(until) - System.currentTimeMillis();
            if (left > 0) main.postDelayed(later, left + 50);
        }
        CardPlugin.tellPage();
    }

    private PendingIntent tap(String what) {
        return PendingIntent.getForegroundService(this, what.hashCode(), new Intent(this, CardService.class).setAction(what), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private Notification card() {
        JSONObject s = Workout.read(this);
        PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
        return new NotificationCompat.Builder(this, CHANNEL)
            .setSmallIcon(R.drawable.ic_crown)
            .setContentIntent(open)
            .setContentTitle(Workout.lift(s).optString("name"))
            .setContentText(Workout.setText(s))
            .setStyle(new NotificationCompat.DecoratedCustomViewStyle())
            .setCustomContentView(row(s, R.layout.card_row))
            .setCustomBigContentView(row(s, R.layout.card_open))
            .setColor(getColor(R.color.accent))
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setCategory(NotificationCompat.CATEGORY_WORKOUT)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setShowWhen(false)
            .build();
    }

    private RemoteViews row(JSONObject s, int layout) {
        RemoteViews v = new RemoteViews(getPackageName(), layout);
        boolean listening = ear != null && ear.listening();
        boolean onReps = "reps".equals(s.optString("pick"));
        v.setTextViewText(R.id.weight, Workout.number(s.optDouble("weight", 0)));
        v.setTextViewText(R.id.reps, "x " + s.optInt("reps"));
        v.setInt(R.id.weight, "setBackgroundResource", onReps ? R.drawable.number : R.drawable.number_on);
        v.setInt(R.id.reps, "setBackgroundResource", onReps ? R.drawable.number_on : R.drawable.number);
        v.setInt(R.id.say, "setBackgroundResource", listening ? R.drawable.round_live : R.drawable.round);
        for (String[] b : new String[][] { { "down", "Less" }, { "up", "More" }, { "weight", "Weight" }, { "reps", "Reps" }, { "say", listening ? "Stop listening" : "Say your set" }, { "log", "Log set" } }) {
            int id = getResources().getIdentifier(b[0], "id", getPackageName());
            v.setOnClickPendingIntent(id, tap(b[0]));
            v.setContentDescription(id, b[1]);
        }
        if (layout == R.layout.card_row) {
            String line = listening ? "Listening..." : s.optLong("sayUntil") > System.currentTimeMillis() ? s.optString("say") : "";
            v.setTextViewText(R.id.line, line);
            v.setViewVisibility(R.id.line, line.isEmpty() ? View.GONE : View.VISIBLE);
            v.setViewVisibility(R.id.numbers, line.isEmpty() ? View.VISIBLE : View.GONE);
        }
        if (layout == R.layout.card_open) {
            String name = Workout.lift(s).optString("name");
            v.setTextViewText(R.id.lift, (name.isEmpty() ? "" : name.substring(0, 1).toUpperCase() + name.substring(1)) + ", set " + (Workout.setsOf(s) + 1));
            String say = listening ? "Listening..." : s.optString("say");
            JSONObject l = Workout.lift(s);
            v.setTextViewText(R.id.note, say.isEmpty() ? "Last: " + Workout.number(l.optDouble("last", 0)) + " x " + l.optInt("lastReps") : say);
            long left = s.optLong("restUntil") - System.currentTimeMillis();
            v.setViewVisibility(R.id.rest, left > 0 ? View.VISIBLE : View.GONE);
            v.setChronometer(R.id.rest, SystemClock.elapsedRealtime() + Math.max(0, left), null, left > 0);
            v.setChronometerCountDown(R.id.rest, true);
            JSONArray logged = s.optJSONArray("logged");
            v.setViewVisibility(R.id.undo, logged != null && logged.length() > 0 ? View.VISIBLE : View.GONE);
            v.setOnClickPendingIntent(R.id.undo, tap("undo"));
            v.setOnClickPendingIntent(R.id.next, tap("next"));
        }
        return v;
    }
}
