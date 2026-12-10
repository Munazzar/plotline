package com.munazzar.plotline;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import org.json.JSONArray;
import org.json.JSONObject;

/* Instant reactions (LiveShare, a dataSync foreground service) on Android 15 (1.85.0). Android 15 gives a dataSync service
   6 hours in any 24, so instead of running all day it runs in stretches spread through the day: 14 minutes on, then
   off until an exact alarm an hour after it started brings it back (about 5.6 hours a day). The alarm goes to
   ShareCheck's receiver, whose onReceive now calls LiveShare.start first. Opening the app starts a stretch too.
   It only runs for someone who is in a share (cfg "seen" has ids); everyone else sees new shares when they open the app.
   If Android's limit is reached anyway, onTimeout stops it cleanly. A start Android refuses (say, at boot) is retried by
   the same alarm a minute later, where an exact alarm is allowed to start it.
   Smali side (classes2.dex): LiveShare.wanted -> LiveCycle.wanted, LiveShare.onStartCommand -> started(),
   LiveShare.onTimeout(II) -> timeout(), LiveShare.start's catch -> later(), ShareCheck.onReceive -> LiveShare.start. */
final class LiveCycle implements Runnable {
    static final long ON = 14L * 60000L, EVERY = 60L * 60000L, RETRY = 60000L;
    static final Handler H = new Handler(Looper.getMainLooper());
    static LiveCycle cur;
    final Service s;
    LiveCycle(Service s) { this.s = s; }
    public void run() { if (cur == this) cur = null; try { s.stopSelf(); } catch (Exception e) { } }

    static boolean wanted(Context c) {
        try {
            JSONObject o = ShareCheck.cfg(c);
            JSONArray seen = o.optJSONArray("seen");
            return LiveShare.on(c) && o.optBoolean("on") && o.optString("rt").length() > 0 && o.optString("email").length() > 0
                && seen != null && seen.length() > 0;
        } catch (Exception e) { return false; }
    }

    /* the service is in the foreground: stop it in 14 minutes, come back an hour after this start */
    static void started(Service s) {
        if (cur != null) H.removeCallbacks(cur);
        cur = new LiveCycle(s);
        H.postDelayed(cur, ON);
        arm(s, System.currentTimeMillis() + EVERY);
    }

    /* Android's 6 hours are used up: stop now, try again in an hour */
    static void timeout(Service s) {
        if (cur != null) { H.removeCallbacks(cur); cur = null; }
        try { s.stopSelf(); } catch (Exception e) { }
        arm(s, System.currentTimeMillis() + EVERY);
    }

    /* Android didn't let it start here (in the background, at boot): the alarm tries again in a minute */
    static void later(Context c) { if (wanted(c)) arm(c, System.currentTimeMillis() + RETRY); }

    static void arm(Context c, long at) {
        try {
            AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
            Intent i = new Intent("com.munazzar.plotline.SHARE_CHECK").setClassName(c, "com.munazzar.plotline.ShareCheck");
            PendingIntent pi = PendingIntent.getBroadcast(c, 0x3cc, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
            else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        } catch (Exception e) { }
    }
}
