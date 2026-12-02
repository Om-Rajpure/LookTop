import subprocess
import os

edge_path = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
html_path = os.path.abspath("test.html")
with open(html_path, "w", encoding="utf-8") as f:
    f.write("<html><body style='background:#0a0a0a; color:#ff7202; font-family:sans-serif;'><h1>LOOKTOP HEADLESS TEST</h1></body></html>")

screenshot_path = os.path.abspath("test_screen.png")
cmd = [
    edge_path,
    "--headless",
    "--disable-gpu",
    f"--screenshot={screenshot_path}",
    "--window-size=800,600",
    f"file:///{html_path}"
]

res = subprocess.run(cmd, capture_output=True, text=True)
print("Exit code:", res.returncode)
print("Screenshot exists:", os.path.exists(screenshot_path))
if os.path.exists(screenshot_path):
    print("Screenshot size:", os.path.getsize(screenshot_path))
    os.remove(screenshot_path)
if os.path.exists(html_path):
    os.remove(html_path)
