package com.munazzar.plotline;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.AccessibilityServiceInfo;
import android.content.ComponentName;
import android.content.Context;
import android.graphics.Rect;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.provider.Settings;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import android.widget.Toast;
import java.text.SimpleDateFormat;
import java.util.ArrayDeque;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import org.json.JSONObject;

/* Blocks, parts of apps (1.80.0): YouTube Shorts, Instagram Reels and Facebook Reels, while the rest of each app works.
   An accessibility service (res/xml/reel_guard.xml) watches only those three apps. When the screen in front is the
   full-screen Shorts or Reels player it presses Back. 1.83.4: if Back didn't get you out (the player is still
   there and you haven't tapped anything since), it reopens the app at its start screen; it never presses Home (that
   closed the app, and with picture-in-picture on, YouTube kept playing the Short in a small window). It re-checks after every action, so swiping to the next Short or tapping
   the tab again is caught too. Which parts are on comes from the Blocks rules ("sect":{"yt","ig","fb"} in Blocker's
   cfg, sent by blocks.js); with none on the service asks Android for no events at all.
   How the screens are recognised (the apps' own view ids and labels, which can change with their updates):
     YouTube   the Shorts player: reel_player_page_container, reel_player_underlay or reel_progress_bar on screen
     Instagram the Reels viewer: clips_viewer_view_pager on screen
     Facebook  the Reels viewer: its Reels composer stickers, the selected "Reels, ..." tab, or the viewer's shape (a
               full-screen scrolling list holding a full-screen long-pressable item holding a full-screen video view)
   Feeds with a Short or Reel inside them are left alone on purpose: matching those would press Back on the home feed. */
public class ReelGuard extends AccessibilityService implements Runnable {
    static final String[] PKG = { "com.google.android.youtube", "com.instagram.android", "com.facebook.katana" };
    static final String[] KEY = { "yt", "ig", "fb" };
    static final String[] WHAT = { "Shorts", "Reels", "Reels" };
    static final String[][] IDS = {
        { "reel_player_page_container", "reel_player_underlay", "reel_progress_bar" },
        { "clips_viewer_view_pager" },
        {}
    };
    static final String[] FB_DESC = { "FbShortsComposerAttachmentComponentSpec_STICKER", "FbShortsComposerAttachmentComponentSpec_GIF" };
    static final long COOL = 650, STUCK = 3000, REOPEN_GAP = 5000, TOAST_GAP = 4000, SCROLL_GAP = 1000, LOOK1 = 700, LOOK2 = 1800;
    /* 1.81.1: what makes it look. Not content changes: a playing video or a loading feed sends those many times a
       second, and every look reads the app's screen (that drained the battery). Opening the app or a new screen, a
       tap, a tab, or a swipe does. */
    static final int EVENTS = AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED | AccessibilityEvent.TYPE_VIEW_CLICKED
        | AccessibilityEvent.TYPE_VIEW_SELECTED | AccessibilityEvent.TYPE_VIEW_SCROLLED;
    static final int NODE_CAP = 4000;
    static volatile ReelGuard me;

    final Handler h = new Handler(Looper.getMainLooper());
    final boolean[] on = new boolean[3];
    long lastCheck, coolUntil, lastToast, backAt, reopenAt;
    boolean moved;           /* you tapped or picked a tab since our last Back, or a look found no Short */

    /* is the service switched on in Android's accessibility settings? */
    static boolean enabled(Context c) {
        try {
            String s = Settings.Secure.getString(c.getContentResolver(), Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
            if (s == null) return false;
            ComponentName me = new ComponentName(c, ReelGuard.class);
            for (String x : s.split(":")) { ComponentName n = ComponentName.unflattenFromString(x); if (me.equals(n)) return true; }
        } catch (Exception e) { }
        return false;
    }
    static boolean running() { return me != null; }

    /* the rules changed (Blocker.set) */
    static void reload() { final ReelGuard g = me; if (g != null) g.h.post(new Reload(g)); }
    static class Reload implements Runnable { final ReelGuard g; Reload(ReelGuard g) { this.g = g; } public void run() { g.load(); } }

    @Override protected void onServiceConnected() { me = this; load(); }
    /* switched off in Android settings: while it's locked, note when (the Blocks page shows it) and let Blocker take over */
    @Override public boolean onUnbind(android.content.Intent i) {
        if (me == this) me = null; h.removeCallbacksAndMessages(null);
        try { if (Blocker.guardLocked(Blocker.cfg(this), System.currentTimeMillis())) { Blocker.log(this, "", "sect", "off", 0); Blocker.ensure(this); } } catch (Exception e) { }
        return super.onUnbind(i);
    }
    @Override public void onDestroy() { if (me == this) me = null; h.removeCallbacksAndMessages(null); super.onDestroy(); }
    @Override public void onInterrupt() { }

    void load() {
        JSONObject s = Blocker.cfg(this).optJSONObject("sect");
        boolean any = false;
        for (int i = 0; i < 3; i++) { on[i] = s != null && s.optBoolean(KEY[i], false); any |= on[i]; }
        try {
            AccessibilityServiceInfo info = getServiceInfo();
            if (info != null) {
                info.eventTypes = any ? EVENTS : 0;
                setServiceInfo(info);
            }
        } catch (Exception e) { }
        if (any) h.post(this);
    }

    static int which(CharSequence p) { if (p == null) return -1; String s = p.toString(); for (int i = 0; i < 3; i++) if (PKG[i].equals(s)) return i; return -1; }

    @Override public void onAccessibilityEvent(AccessibilityEvent e) {
        if (e == null) return;
        int w = which(e.getPackageName());
        if (w < 0 || !on[w]) return;
        long now = SystemClock.uptimeMillis();
        int t = e.getEventType();
        if (t == AccessibilityEvent.TYPE_VIEW_CLICKED || t == AccessibilityEvent.TYPE_VIEW_SELECTED) moved = true;
        /* a swipe: one look at most every SCROLL_GAP (a feed sends scrolls the whole time you scroll it) */
        if (e.getEventType() == AccessibilityEvent.TYPE_VIEW_SCROLLED) { if (now - lastCheck >= SCROLL_GAP) check(); return; }
        /* the app opened, a new screen, a tap or a tab: look now, and twice more while the new screen loads */
        h.removeCallbacks(this); check();
        h.postDelayed(this, LOOK1); h.postDelayed(this, LOOK2);
    }

    public void run() { check(); }

    void check() {
        long now = SystemClock.uptimeMillis();
        if (now < coolUntil) { h.postDelayed(this, coolUntil - now); return; }
        lastCheck = now;
        AccessibilityNodeInfo root;
        try { root = getRootInActiveWindow(); } catch (Exception e) { return; }
        if (root == null) return;
        int w = which(root.getPackageName());
        if (w < 0 || !on[w]) return;
        boolean hit;
        try { hit = w == 2 ? facebook(root) : byId(root, PKG[w], IDS[w]); } catch (Exception e) { hit = false; }
        if (hit) act(w, now); else { moved = true; backAt = 0; }
    }

    void act(int w, long now) {
        /* Back didn't leave the player: you're still on it and did nothing in between */
        boolean stuck = backAt > 0 && !moved && now - backAt < STUCK;
        if (stuck && now - reopenAt > REOPEN_GAP && reopen(w)) { reopenAt = now; backAt = 0; }
        else { performGlobalAction(GLOBAL_ACTION_BACK); backAt = now; }
        moved = false;
        coolUntil = now + COOL;
        /* look again once the app has moved: swiping on to the next Short, or Back landing on another Reel */
        h.removeCallbacks(this); h.postDelayed(this, COOL);
        count(w);
        if (now - lastToast > TOAST_GAP) {
            lastToast = now;
            try { Toast.makeText(this, WHAT[w] + " blocked by Plotlines", Toast.LENGTH_SHORT).show(); } catch (Exception e) { }
        }
    }

    /* the app again, from its start screen (its own task cleared, so nothing is left in the background to keep playing) */
    boolean reopen(int w) {
        try {
            android.content.Intent i = getPackageManager().getLaunchIntentForPackage(PKG[w]);
            if (i == null) return false;
            i.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK | android.content.Intent.FLAG_ACTIVITY_CLEAR_TASK);
            startActivity(i);
            return true;
        } catch (Exception e) { return false; }
    }

    /* today's count per app, for the Blocks page: prefs "sectn" = {"d":"2026-12-05","yt":3,...} */
    void count(int w) {
        try {
            String d = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
            JSONObject o = Blocker.obj(this, "sectn");
            if (!d.equals(o.optString("d"))) { o = new JSONObject(); o.put("d", d); }
            o.put(KEY[w], o.optInt(KEY[w]) + 1);
            Blocker.put(this, "sectn", o);
        } catch (Exception e) { }
    }

    static boolean shown(AccessibilityNodeInfo n) {
        if (n == null || !n.isVisibleToUser()) return false;
        Rect r = new Rect(); n.getBoundsInScreen(r);
        return r.width() > 0 && r.height() > 0;
    }

    static boolean byId(AccessibilityNodeInfo root, String pkg, String[] ids) {
        for (String id : ids) {
            List<AccessibilityNodeInfo> L = root.findAccessibilityNodeInfosByViewId(pkg + ":id/" + id);
            if (L != null) for (AccessibilityNodeInfo n : L) if (shown(n)) return true;
        }
        return false;
    }

    /* Facebook gives most views no ids and changes its labels with the language, so: its Reels-only stickers, the
       selected Reels tab, or the shape of the full-screen Reels viewer */
    static boolean facebook(AccessibilityNodeInfo root) {
        Rect scr = new Rect(); root.getBoundsInScreen(scr);
        if (scr.width() <= 0 || scr.height() <= 0) return false;
        ArrayDeque<AccessibilityNodeInfo> q = new ArrayDeque<AccessibilityNodeInfo>();
        q.add(root);
        int seen = 0;
        while (!q.isEmpty() && seen++ < NODE_CAP) {
            AccessibilityNodeInfo n = q.pollFirst();
            if (n == null) continue;
            if (shown(n)) {
                CharSequence cd = n.getContentDescription();
                if (cd != null) {
                    String s = cd.toString();
                    for (String x : FB_DESC) if (x.equalsIgnoreCase(s)) return true;
                    if (n.isSelected() && s.regionMatches(true, 0, "Reels,", 0, 6)) return true;
                }
                if (big(n, scr, "androidx.recyclerview.widget.RecyclerView") && n.isScrollable()
                    && has(n, scr, 1, 0)) return true;
            }
            for (int i = 0, c = n.getChildCount(); i < c; i++) q.add(n.getChild(i));
        }
        return false;
    }

    /* below n: level 1 = a full-screen long-pressable Button holding (level 2) a full-screen SurfaceView */
    static boolean has(AccessibilityNodeInfo n, Rect scr, int level, int depth) {
        if (depth > 25) return false;
        for (int i = 0, c = n.getChildCount(); i < c; i++) {
            AccessibilityNodeInfo k = n.getChild(i);
            if (k == null) continue;
            if (level == 1 && big(k, scr, "android.widget.Button") && k.isLongClickable() && has(k, scr, 2, depth + 1)) return true;
            /* the video: Android's own SurfaceView and TextureView report themselves as a plain View */
            if (level == 2 && (big(k, scr, "android.view.SurfaceView") || big(k, scr, "android.view.TextureView") || big(k, scr, "android.view.View"))) return true;
            if (has(k, scr, level, depth + 1)) return true;
        }
        return false;
    }

    static boolean big(AccessibilityNodeInfo n, Rect scr, String cls) {
        CharSequence c = n.getClassName();
        if (c == null || !cls.contentEquals(c) || !shown(n)) return false;
        Rect r = new Rect(); n.getBoundsInScreen(r);
        return r.width() >= scr.width() * 0.9f && r.height() >= scr.height() * 0.75f;
    }
}
