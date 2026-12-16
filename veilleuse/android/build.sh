#!/usr/bin/env bash
# Construit « Nous 3 Réveil » sans Gradle, avec les outils officiels du SDK Android :
# tests du lien, ressources (aapt2), Java → dex (javac, d8), alignement, signature (apksigner).
# Résultat : public/nous3-reveil.apk (servi par le site, téléchargé depuis le guide d'Android).
#
# Usage : ANDROID_SDK=… KEYSTORE=… KEYSTORE_PASS=… android/build.sh
#   (SDK : build-tools;37.0.0 et platforms;android-36 ; garder la même clé pour les mises à jour,
#   sinon Android refuse de remplacer l'appli installée : il faut alors la désinstaller d'abord.)
set -euo pipefail
cd "$(dirname "$0")"

VERSION_CODE=1
VERSION_NAME=1.0
BT="$ANDROID_SDK/build-tools/37.0.0"
JAR="$ANDROID_SDK/platforms/android-36/android.jar"
OUT="$(mktemp -d)"
trap 'rm -rf "$OUT"' EXIT

echo "→ Tests du lien"
javac -encoding UTF-8 -d "$OUT/test" src/fr/nous3/reveil/Lien.java test/LienTest.java
java -Dstdout.encoding=UTF-8 -cp "$OUT/test" fr.nous3.reveil.LienTest

echo "→ Ressources et manifeste"
"$BT/aapt2" compile --dir res -o "$OUT/res.zip"
"$BT/aapt2" link -o "$OUT/base.apk" -I "$JAR" --manifest AndroidManifest.xml --java "$OUT/gen" \
  --min-sdk-version 26 --target-sdk-version 36 --version-code "$VERSION_CODE" --version-name "$VERSION_NAME" \
  "$OUT/res.zip"

echo "→ Code"
# core-lambda-stubs.jar : les lambdas Java, réécrites ensuite par d8 pour Android.
javac -encoding UTF-8 -source 8 -target 8 -bootclasspath "$JAR" -classpath "$BT/core-lambda-stubs.jar" -Xlint:-options -d "$OUT/classes" \
  $(find src "$OUT/gen" -name '*.java')
"$BT/d8" --release --min-api 26 --lib "$JAR" --output "$OUT" $(find "$OUT/classes" -name '*.class')
(cd "$OUT" && zip -q base.apk classes.dex)

echo "→ Alignement et signature"
"$BT/zipalign" -f -p 4 "$OUT/base.apk" "$OUT/aligned.apk"
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass env:KEYSTORE_PASS --out ../public/nous3-reveil.apk "$OUT/aligned.apk"
rm -f ../public/nous3-reveil.apk.idsig
"$BT/apksigner" verify --verbose ../public/nous3-reveil.apk | grep -E "Verifies|v2 scheme|v3 scheme"
ls -l ../public/nous3-reveil.apk
