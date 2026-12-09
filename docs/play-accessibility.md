# Google Play: Accessibility API declaration for Plotlines (1.81.0)

What Play asks for when an app that is not an accessibility tool uses `AccessibilityService`, and what to give it.
Policy: https://support.google.com/googleplay/android-developer/answer/10964491

## Already in the app

- `isAccessibilityTool` is not set (Plotlines is not a disability tool), so the disclosure-and-consent rules apply.
- **Prominent disclosure and consent inside the app:** Blocks › Block parts of apps › any switch opens "How it works".
  The screen says what the service looks at (YouTube, Instagram, Facebook only), what it does (checks for the
  Shorts/Reels player and presses Back), what it does not do (no reading or keeping messages, posts or typing;
  nothing leaves the phone), and how to turn it off. It has **Agree and continue** and **Not now**, and Android's
  setting is opened only after Agree.
- The service's description in Android settings (`reel_guard_desc`) repeats it.
- `packageNames` in `res/xml/reel_guard.xml` limits it to the three apps. It asks only for window changes, taps,
  selected tabs and scrolls (no content-change events, 1.83.2), and for no events at all while every switch is off.
- Privacy policy, section 8 (privacy.html#perms), describes the Accessibility service.

## Play Console › App content › Accessibility API

- **Is your app an accessibility tool?** No.
- **What does the AccessibilityService do?** (paste)
  > Plotlines is a habits and focus app. Its Blocks feature lets the user block short-video feeds (YouTube Shorts,
  > Instagram Reels, Facebook Reels) while keeping the rest of those apps usable. The user turns this on for each app.
  > The service is limited to those three packages. When one is in front, it checks whether the full-screen
  > Shorts/Reels player is on screen (by the player's view id or layout), and if it is, it performs the Back action,
  > or Home if Back does not leave it. It does this only in response to the user's own rule, never to carry out tasks
  > by itself. It does not read, store or transmit any screen content. It keeps only a daily count of blocks, on the
  > device. The user can lock the setting with a passcode or a locked focus session.
- **Core functionality:** Yes, blocking Shorts/Reels is part of Blocks, a core feature.
- **Data collected through the API:** none leaves the device; only a count per app per day.

## The video Play asks for (30 to 60 s, screen recording on a phone)

1. Open Plotlines › Blocks › Block parts of apps, turn on YouTube Shorts.
2. "How it works" appears: scroll it, tap Agree and continue.
3. Tap Open Accessibility, switch on "Plotlines: block Shorts and Reels", Allow.
4. Back in Plotlines: "All set".
5. Open YouTube, tap the Shorts tab: it goes back to Home with "Shorts blocked by Plotlines". Play a normal video to
   show the rest of YouTube works.

## Risks

- Play bans using the API to act autonomously. The answer above frames the Back press as the user's own rule. A
  reviewer may still ask for changes; keep the wording.
- Sideloaded builds (GitHub) hit Android's "restricted setting" screen. Play installs don't, and the setup shows
  that step only after the first try.
