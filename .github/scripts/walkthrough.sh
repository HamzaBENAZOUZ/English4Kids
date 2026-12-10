#!/bin/sh
# Parcours sur émulateur : connexion avec le compte de test (emutest, sans données réelles), puis la vidéo de chaque jour.
T=".github/scripts/tap.py"
python3 $T "Identifiant"; sleep 1; adb shell input text emutest
python3 $T "Mot de passe"; sleep 1; adb shell input text emulator-only-1; adb shell input keyevent 66
sleep 12; adb exec-out screencap -p > shot2.png
for d in 1 2 3 4 5 6 7 8; do
  python3 $T "STAGE $d"; sleep 3
  python3 $T "Listening Round"; sleep 3
  python3 $T "WATCH"; sleep 18; adb exec-out screencap -p > video$d.png
  adb shell input keyevent 4; sleep 2; adb shell input keyevent 4; sleep 2; adb shell input keyevent 4; sleep 3
done
