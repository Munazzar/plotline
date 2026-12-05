package fake;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

/* Stand-in for the home feed of YouTube, Instagram or Facebook (built once per package name by build.sh).
   It holds a feed-embedded Shorts shelf / Reel (reel_recycler, clips_video_container): ReelGuard must leave it alone. */
public class Feed extends Activity implements View.OnClickListener {
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        LinearLayout l = new LinearLayout(this); l.setOrientation(LinearLayout.VERTICAL); l.setId(R.id.feed);
        TextView t = new TextView(this); t.setText("FEED " + getPackageName()); t.setTextSize(24); l.addView(t);
        FrameLayout shelf = new FrameLayout(this); shelf.setId(getPackageName().contains("youtube") ? R.id.reel_recycler : R.id.clips_video_container);
        TextView s = new TextView(this); s.setText("feed shelf with a short in it"); shelf.addView(s); l.addView(shelf, new LinearLayout.LayoutParams(-1, 400));
        Button go = new Button(this); go.setText("Open player"); go.setOnClickListener(this); l.addView(go);
        if (getPackageName().contains("facebook")) {
            /* Facebook's feed is itself a full-screen scrolling list with long-pressable posts holding videos, just not full-screen ones */
            Player.Item post = new Player.Item(this); post.addView(new android.view.SurfaceView(this), new FrameLayout.LayoutParams(-1, -1));
            l.addView(post, new LinearLayout.LayoutParams(-1, 900));
            Player.Pager p = new Player.Pager(this); p.addView(l); setContentView(p);
        } else setContentView(l);
    }
    public void onClick(View v) { startActivity(new Intent(this, Player.class)); }
}
