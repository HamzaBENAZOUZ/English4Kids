# Tape sur l'élément dont le texte (ou content-desc) contient l'argument, via uiautomator.
import re, subprocess, sys, time
want = sys.argv[1]; idx = int(sys.argv[2]) if len(sys.argv) > 2 else 0
xml = ""
for attempt in range(8):
    subprocess.run(["adb", "shell", "uiautomator", "dump", "/sdcard/ui.xml"], capture_output=True)
    xml = subprocess.run(["adb", "shell", "cat", "/sdcard/ui.xml"], capture_output=True, text=True).stdout
    nodes = re.findall(r'<node [^>]*>', xml)
    def label(n):
        t = re.search(r'text="([^"]*)"', n); d = re.search(r'content-desc="([^"]*)"', n)
        return ((t.group(1) if t else "") + " " + (d.group(1) if d else "")).lower()
    def visible(n):
        b = list(map(int, re.findall(r'\d+', re.search(r'bounds="([^"]*)"', n).group(1))))
        return b[2] > b[0] and b[3] > b[1] and b[1] > 60 and b[3] < 1900
    hits = [n for n in nodes if want.lower() in label(n) and visible(n)]
    if len(hits) > idx:
        b = list(map(int, re.findall(r'\d+', re.search(r'bounds="([^"]*)"', hits[idx]).group(1))))
        x, y = (b[0] + b[2]) // 2, (b[1] + b[3]) // 2
        print(f"tap '{want}' at {x},{y}"); subprocess.run(["adb", "shell", "input", "tap", str(x), str(y)]); sys.exit(0)
    # pas visible : on fait défiler vers le bas puis on réessaie
    subprocess.run(["adb", "shell", "input", "swipe", "500", "1500", "500", "700", "300"])
    time.sleep(2)
print(f"NOT FOUND: {want}"); print(" | ".join(re.findall(r'text="([^"]+)"', xml))[:1500])
