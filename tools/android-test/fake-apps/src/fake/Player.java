package fake;

import android.app.Activity;
import android.content.Context;
import android.os.Bundle;
import android.view.SurfaceView;
import android.view.accessibility.AccessibilityNodeInfo;
import android.widget.FrameLayout;
import android.widget.TextView;

/* Stand-in for the full-screen Shorts / Reels player:
   YouTube: reel_player_page_container; Instagram: clips_viewer_view_pager;
   Facebook (no ids): a full-screen scrollable "RecyclerView" > long-clickable "Button" > SurfaceView. */
public class Player extends Activity {
    static class Pager extends FrameLayout {
        Pager(Context c) { super(c); }
        @Override public void onInitializeAccessibilityNodeInfo(AccessibilityNodeInfo i) { super.onInitializeAccessibilityNodeInfo(i); i.setClassName("androidx.recyclerview.widget.RecyclerView"); i.setScrollable(true); }
    }
    static class Item extends FrameLayout {
        Item(Context c) { super(c); setLongClickable(true); setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_YES); }
        @Override public void onInitializeAccessibilityNodeInfo(AccessibilityNodeInfo i) { super.onInitializeAccessibilityNodeInfo(i); i.setClassName("android.widget.Button"); }
    }
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        String p = getPackageName();
        FrameLayout root;
        if (p.contains("facebook")) {
            root = new Pager(this); Item it = new Item(this);
            it.addView(new SurfaceView(this), new FrameLayout.LayoutParams(-1, -1));
            root.addView(it, new FrameLayout.LayoutParams(-1, -1));
        } else {
            root = new FrameLayout(this); root.setId(p.contains("youtube") ? R.id.reel_player_page_container : R.id.clips_viewer_view_pager);
        }
        TextView t = new TextView(this); t.setText("PLAYER " + p); t.setTextSize(30); root.addView(t);
        setContentView(root);
    }
    /* --ez stuck true: Back does nothing here (a player that keeps you in it), for ReelGuard's reopen (1.83.4) */
    @Override public void onBackPressed() { if (!getIntent().getBooleanExtra("stuck", false)) super.onBackPressed(); }
}
