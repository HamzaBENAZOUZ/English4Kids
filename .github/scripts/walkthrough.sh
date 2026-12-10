#!/bin/sh
# Parcours sur émulateur : connexion avec le compte de test (emutest, sans données réelles),
# puis lecture de la vidéo du jour 1 dans le lecteur intégré (moteur LibreTube).
T=".github/scripts/tap.py"
python3 $T "Identifiant"; sleep 1; adb shell input text emutest
python3 $T "Mot de passe"; sleep 1; adb shell input text emulator-only-1; adb shell input keyevent 66
sleep 12; adb exec-out screencap -p > shot2.png
python3 $T "STAGE 1"; sleep 4
python3 $T "Story Video"; sleep 5; adb exec-out screencap -p > shot3.png
python3 $T "PLAY THE VIDEO"; sleep 40; adb exec-out screencap -p > video1.png
sleep 30; adb exec-out screencap -p > video2.png
adb logcat -d | grep -E "EfPlayer|ExoPlayer|PoToken|Sabr|AndroidRuntime|FATAL" | tail -60
