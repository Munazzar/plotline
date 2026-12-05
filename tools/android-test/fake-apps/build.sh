#!/bin/bash
# Builds three stand-in apps (com.google.android.youtube, com.instagram.android, com.facebook.katana) for reels-test.sh
# into out/. They only exist on the emulator; never on a real phone that has the real apps.
set -e
export JAVA_HOME="$(cygpath -w ${ANDROID_ROOT:-/c/Users/PORTAL/Android}/jdk)"   # apksigner.bat needs it; targetSdk 29 so a jar-written resources.arsc may be compressed
A=${ANDROID_ROOT:-/c/Users/PORTAL/Android}; B=$A/sdk/build-tools/34.0.0; J=$A/sdk/platforms/android-34/android.jar
cd "$(dirname "$0")"; W(){ cygpath -w "$1"; }; rm -rf out; mkdir -p out/c out/cls
$B/aapt2.exe compile --dir res -o out/res.zip
for P in com.google.android.youtube com.instagram.android com.facebook.katana; do
  rm -rf out/gen out/cls; mkdir -p out/gen out/cls
  sed "s/package=\"fake.shorts\"/package=\"$P\"/" AndroidManifest.xml > out/m.xml   # the real package, so view ids read $P:id/...
  $B/aapt2.exe link -I "$(W $J)" --manifest out/m.xml --custom-package fake --java out/gen -o out/$P.u.apk out/res.zip
  $A/jdk/bin/javac --release 8 -nowarn -cp "$(W $J)" -d out/cls out/gen/fake/R.java src/fake/*.java
  (cd out/cls && $A/jdk/bin/jar cf ../c.jar fake)
  $A/jdk/bin/java -cp "$(W $B/lib/d8.jar)" com.android.tools.r8.D8 --min-api 29 --lib "$(W $J)" --output out "$(W out/c.jar)"
  (cd out && $A/jdk/bin/jar uf $P.u.apk classes.dex && rm classes.dex)
  $B/zipalign.exe -f 4 out/$P.u.apk out/$P.a.apk
  cmd //c "$(W $B/apksigner.bat)" sign --ks "$(W ~/.android/debug.keystore)" --ks-pass pass:android --out "$(W out/$P.apk)" "$(W out/$P.a.apk)"
  rm out/$P.u.apk out/$P.a.apk
done
ls -la out/*.apk
