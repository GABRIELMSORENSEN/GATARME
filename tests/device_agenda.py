"""Opt-in UI/native integration checks. Uses only an emulator, never a physical device.

Install a debug APK, open GATARME, then run with websocket-client installed:
  python tests/device_agenda.py --serial emulator-5554 --output <evidence-folder>
The emulator's existing JSON is backed up before creating/removing test entries.
"""
import argparse
import json
import os
import re
from pathlib import Path
import subprocess
import time
import urllib.request
import websocket

parser = argparse.ArgumentParser()
parser.add_argument("--serial", required=True)
parser.add_argument("--output", required=True)
args = parser.parse_args()
if not args.serial.startswith("emulator-"):
    raise SystemExit("Use a disposable Android emulator.")
output = Path(args.output)
output.mkdir(parents=True, exist_ok=True)
adb_path = Path(os.environ["LOCALAPPDATA"]) / "Android/Sdk/platform-tools/adb.exe"
base = [str(adb_path), "-s", args.serial]
port = 9234

def adb(*cmd):
    return subprocess.check_output(base + list(cmd), text=True, encoding="utf-8")

def connect():
    pid = adb("shell", "pidof", "com.gatarme.app").strip()
    adb("forward", f"tcp:{port}", "localabstract:webview_devtools_remote_" + pid)

def js(expression):
    pages = json.load(urllib.request.urlopen(f"http://127.0.0.1:{port}/json"))
    page = next(p for p in pages if "index.html" in p.get("url", ""))
    ws = websocket.create_connection(page["webSocketDebuggerUrl"], suppress_origin=True, timeout=30)
    try:
        ws.send(json.dumps({"id": 1, "method": "Runtime.evaluate", "params": {
            "expression": expression, "awaitPromise": True, "returnByValue": True}}))
        while True:
            result = json.loads(ws.recv())
            if result.get("id") == 1:
                if "exceptionDetails" in result.get("result", {}):
                    raise AssertionError(result["result"]["exceptionDetails"])
                return result.get("result", {}).get("result", {}).get("value")
    finally:
        ws.close()

checks = []
def check(expression, name):
    result = js(expression)
    if result is not True:
        raise AssertionError(f"{name}: {result}")
    checks.append(name)
    print("PASS:", name, flush=True)

def screen(name):
    (output / (name + ".png")).write_bytes(subprocess.check_output(base + ["exec-out", "screencap", "-p"]))

connect()
before = js("JSON.parse(Native.state())")
(output / "before.json").write_text(json.dumps(before, ensure_ascii=False, indent=2), encoding="utf-8")
check("Native.save(JSON.stringify({jobs:[],events:[],theme:{}})) === 'ok'", "clean isolated emulator fixture")
js("document.querySelectorAll('dialog[open]').forEach(d=>d.close());refresh();tab('alarms');edit();$('#name').value='Hospital Aurora';$('#anchor').value='2026-12-30';$('#start').value='19:00';saveEditor()")
check("data.jobs.length===1 && !$('#editor').open", "create shift through editor and native persistence")
js("window.qaJob=data.jobs[0].id;edit();$('#name').value='Clínica Horizonte';$('#anchor').value='2026-12-31';$('#start').value='07:00';saveEditor()")
check("data.jobs.length===2", "independent second job")
check("(()=>{const c=JSON.parse(Native.calendar('2026-12')).find(c=>c.date==='2026-12-31');return c.jobs.length===2 && c.shifts.some(s=>s.id===qaJob&&s.continuation&&s.end==='2026-12-31T07:00')})()", "native calendar exact overnight overlap")
js("tab('calendar');month=new Date('2026-12-01T12:00');render();day('2026-12-31')")
check("$('#dayContent').textContent.includes('CONTINUA DO DIA ANTERIOR') && $('#dayContent').textContent.includes('30/12 às 19:00')", "calendar explains continuation and exact start")
js("editEvent(null,'note');$('#eventName').value='Aniversário';$('#eventNote').value='Encontro com a família <3';$('#eventRepeat').value='yearly';$('#eventReminder').checked=true;$('#eventCountdown').checked=true;saveEvent()")
check("data.events.length===1 && data.events[0].mode==='yearly' && data.events[0].next>0", "annual event schedules a native alarm")
check("JSON.parse(Native.calendar('2027-12')).find(c=>c.date==='2027-12-31').events.length===1", "annual event in next year's calendar")
check("$('#dayContent .event-note').textContent==='Encontro com a família <3'", "note text escaped without losing content")
js("editEvent();$('#eventName').value='Lembrança';$('#eventNote').value='Uma única vez';$('#eventDate').value='2026-12-31';saveEvent()")
check("data.events.length===2 && data.events.find(e=>e.name==='Lembrança').next===0", "one-time note without alarm")
check("JSON.parse(Native.calendar('2027-12')).find(c=>c.date==='2027-12-31').events.length===1", "one-time event does not recur")
js("editEvent();$('#eventName').value='Data passada';$('#eventDate').value='2020-01-01';$('#eventReminder').checked=true;saveEvent()")
check("$('#eventEditor').open && $('#eventEditor .feedback').textContent.includes('futuro') && data.events.length===2", "past alarm rejected with visible feedback")
js("closeEvent();editEvent(data.events.find(e=>e.name==='Lembrança').id);$('#eventNote').value='Nota editada';saveEvent()")
check("data.events.find(e=>e.name==='Lembrança').note==='Nota editada'", "edit existing event")
screen("agenda-day")
js("closeDay();edit(qaJob);removeJob()")
check("$('#confirmation').open && data.jobs.length===2", "delete asks using working HTML dialog")
js("$('#confirmation').close()")
check("data.jobs.length===2", "cancel deletion preserves schedule")
js("removeJob();$('#confirmDelete').click()")
check("!$('#confirmation').open && !$('#editor').open && data.jobs.length===1 && data.events.length===2", "confirmed delete preserves other work and events")
native_alarms = adb("shell", "dumpsys", "alarm")
(output / "alarms-after-delete.txt").write_text(native_alarms, encoding="utf-8")
assert len(re.findall(r"RTC_WAKEUP #\d+: Alarm\{[^\n]*com.gatarme.app", native_alarms)) == 2
checks.append("Android AlarmManager retains only surviving shift and yearly alarm")
check("(()=>{const bad=JSON.parse(Native.state());bad.events[0].mode='invalid';const result=Native.save(JSON.stringify(bad));const actual=JSON.parse(Native.state());return result!=='ok' && actual.events[0].mode==='yearly' && actual.jobs.length===1})()", "failed validation preserves existing data")
js("day('2026-12-31');editEvent(data.events.find(e=>e.name==='Lembrança').id);removeEvent();$('#confirmDelete').click()")
check("data.events.length===1 && data.jobs.length===1 && !$('#eventEditor').open", "delete event preserves shift and yearly event")
js("closeDay();setColor('accent','#ff304f');edit(data.jobs[0].id);$('#name').value='Clínica Horizonte · revisada';saveEditor()")
check("data.events.length===1 && data.events[0].name==='Aniversário'", "theme and shift saves preserve agenda")
js("tab('calendar');month=new Date('2026-12-01T12:00');render()")
screen("calendar")
check("document.documentElement.scrollWidth<=innerWidth", "calendar has no horizontal overflow")
js("window.qaSaved=JSON.parse(Native.state());true")
expected = js("({jobs:data.jobs.map(e=>e.id),events:data.events.map(e=>e.id)})")
adb("shell", "am", "force-stop", "com.gatarme.app")
adb("shell", "am", "start", "-n", "com.gatarme.app/.MainActivity")
time.sleep(2)
connect()
check(f"JSON.stringify((()=>{{let s=JSON.parse(Native.state());return {{jobs:s.jobs.map(e=>e.id),events:s.events.map(e=>e.id)}}}})()) === {json.dumps(json.dumps(expected,separators=(',',':')))}", "deletion and events survive process restart")
(output / "results.json").write_text(json.dumps({"passed": checks, "final": js("JSON.parse(Native.state())")}, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"PASS: {len(checks)} emulator integration checks")
