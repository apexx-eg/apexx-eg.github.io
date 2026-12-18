#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
AEGIS-NET — درع الشبكة الذكية
فخ شبكة (Honeypot) + كاشف أجهزة وتنبيهات، بمكتبة بايثون القياسية فقط.

يعمل على أي جهاز فيه Python 3.8 أو أحدث: كمبيوتر قديم، Raspberry Pi Zero 2 W، لابتوب.
لا يحتاج أي تثبيت ولا إنترنت ولا صلاحيات مدير (بورتات عالية افتراضياً).

    python3 aegisnet.py
    python3 aegisnet.py --decoys camera:554,files:445,admin:80     (يحتاج sudo)
    python3 aegisnet.py --simulate                                  (عرض بدون شبكة)

الاستخدام: للشبكة التي تملكها فقط.
"""

from __future__ import annotations

import argparse
import json
import os
import platform
import re
import shutil
import socket
import subprocess
import sys
import threading
import time
import webbrowser
from collections import deque
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

VERSION = "1.0"

# ----------------------------------------------------------------------------
# ألوان السجل (اختياري، للطرفية فقط)
# ----------------------------------------------------------------------------


class C:
    OK = "\033[92m"
    WARN = "\033[93m"
    BAD = "\033[91m"
    DIM = "\033[2m"
    BLUE = "\033[94m"
    END = "\033[0m"


def now_local() -> datetime:
    return datetime.now(timezone.utc).astimezone()


def stamp(dt: datetime) -> str:
    return dt.strftime("%H:%M:%S")


# ----------------------------------------------------------------------------
# شبكة: عنوان الجهاز، الشبكة الفرعية، جدول ARP
# ----------------------------------------------------------------------------


def local_ip() -> str:
    """عنوان الجهاز على الشبكة المحلية (بدون إرسال أي حزمة)."""
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("8.8.8.8", 80))
        return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        s.close()


def guess_subnet(ip: str) -> str:
    """أغلب الشبكات المنزلية /24. نستنتج البادئة من عنوان الجهاز."""
    parts = ip.split(".")
    if len(parts) == 4 and not ip.startswith("127."):
        return ".".join(parts[:3]) + ".0/24"
    return "192.168.1.0/24"


def subnet_prefix(subnet: str) -> str:
    return subnet.split("/")[0].rsplit(".", 1)[0]


def default_gateway() -> str:
    """عنوان الراوتر إن أمكن معرفته."""
    system = platform.system()
    try:
        if system == "Linux":
            out = subprocess.run(["ip", "route"], capture_output=True, text=True, timeout=4).stdout
            m = re.search(r"default via (\d+\.\d+\.\d+\.\d+)", out)
            if m:
                return m.group(1)
        elif system == "Darwin":
            out = subprocess.run(["route", "-n", "get", "default"], capture_output=True, text=True, timeout=4).stdout
            m = re.search(r"gateway:\s*(\d+\.\d+\.\d+\.\d+)", out)
            if m:
                return m.group(1)
        elif system == "Windows":
            out = subprocess.run(["ipconfig"], capture_output=True, text=True, timeout=6).stdout
            m = re.search(r"(?:Default Gateway|Gateway)\s*[.:]+\s*(\d+\.\d+\.\d+\.\d+)", out)
            if m:
                return m.group(1)
    except (OSError, subprocess.SubprocessError):
        pass
    return ""


BAD_MACS = {"00:00:00:00:00:00", "ff:ff:ff:ff:ff:ff"}


def read_arp() -> dict:
    """جدول ARP: ip -> mac. يعمل على لينكس وماك وويندوز."""
    found = {}
    try:
        if os.path.exists("/proc/net/arp"):
            with open("/proc/net/arp", "r", encoding="utf-8", errors="ignore") as fh:
                next(fh, None)
                for line in fh:
                    cols = line.split()
                    if len(cols) >= 4:
                        ip, mac = cols[0], cols[3].lower()
                        if mac not in BAD_MACS:
                            found[ip] = mac
            return found
    except OSError:
        pass
    for cmd in (["arp", "-an"], ["arp", "-a"]):
        if not shutil.which(cmd[0]):
            continue
        try:
            out = subprocess.run(cmd, capture_output=True, text=True, timeout=5).stdout
        except (OSError, subprocess.SubprocessError):
            continue
        for m in re.finditer(r"(\d+\.\d+\.\d+\.\d+)\D+([0-9a-fA-F]{2}(?:[:-][0-9a-fA-F]{2}){5})", out):
            ip, mac = m.group(1), m.group(2).replace("-", ":").lower()
            if mac not in BAD_MACS:
                found[ip] = mac
        if found:
            break
    return found


def ping_cmd(ip: str):
    system = platform.system()
    if system == "Windows":
        return ["ping", "-n", "1", "-w", "1000", ip]
    if system == "Darwin":
        return ["ping", "-c", "1", "-W", "1000", ip]
    return ["ping", "-c", "1", "-W", "1", ip]


def ping_alive(ip: str) -> bool:
    try:
        res = subprocess.run(ping_cmd(ip), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=3)
        return res.returncode == 0
    except (OSError, subprocess.SubprocessError):
        return False


def ping_sweep(prefix: str, workers: int = 64) -> set:
    """مسح سريع للشبكة: أي جهاز بيرد على ping."""
    hosts = ["%s.%d" % (prefix, i) for i in range(1, 255)]
    alive = set()
    if not shutil.which("ping"):
        return alive
    with ThreadPoolExecutor(max_workers=workers) as pool:
        for ip, ok in zip(hosts, pool.map(ping_alive, hosts)):
            if ok:
                alive.add(ip)
    return alive


# ----------------------------------------------------------------------------
# بصمة الشركة المصنّعة من عنوان MAC
# ----------------------------------------------------------------------------

OUI = {
    "00:1a:11": "Google", "3c:5a:b4": "Google", "f4:f5:d8": "Google",
    "b8:27:eb": "Raspberry Pi", "dc:a6:32": "Raspberry Pi", "e4:5f:01": "Raspberry Pi",
    "24:0a:c4": "Espressif (IoT)", "30:ae:a4": "Espressif (IoT)", "84:0d:8e": "Espressif (IoT)",
    "7c:9e:bd": "Espressif (IoT)", "a4:cf:12": "Espressif (IoT)", "8c:aa:b5": "Espressif (IoT)",
    "b4:e6:2d": "Espressif (IoT)", "cc:50:e3": "Espressif (IoT)",
    "f0:18:98": "Apple", "3c:22:fb": "Apple", "a4:83:e7": "Apple", "d0:81:7a": "Apple",
    "f4:0f:24": "Apple", "dc:2c:6e": "Apple", "8c:85:90": "Apple", "ac:bc:32": "Apple",
    "00:1b:63": "Apple", "9c:35:eb": "Apple", "84:fc:fe": "Apple", "70:3e:ac": "Apple",
    "5c:aa:fd": "Samsung", "8c:77:12": "Samsung", "34:23:87": "Samsung", "78:1f:db": "Samsung",
    "bc:14:85": "Samsung", "d8:57:ef": "Samsung", "e8:50:8b": "Samsung",
    "64:b4:73": "Xiaomi", "78:11:dc": "Xiaomi", "f8:a4:5f": "Xiaomi", "50:8f:4c": "Xiaomi",
    "34:ce:00": "Xiaomi", "9c:99:a0": "Xiaomi",
    "50:c7:bf": "TP-Link", "a4:2b:b0": "TP-Link", "c0:25:e9": "TP-Link", "ec:08:6b": "TP-Link",
    "98:da:c4": "TP-Link", "14:cc:20": "TP-Link", "b0:be:76": "TP-Link",
    "00:e0:4c": "Realtek", "52:54:00": "Virtual machine", "00:15:5d": "Virtual machine",
    "00:1c:42": "Virtual machine", "08:00:27": "Virtual machine",
    "48:5b:39": "Huawei", "70:54:f5": "Huawei", "00:9a:cd": "Huawei", "e0:19:1d": "Huawei",
    "00:1e:58": "D-Link", "1c:7e:e5": "D-Link", "78:32:1b": "D-Link",
    "00:0c:29": "VMware", "00:1a:a0": "Dell", "f8:bc:12": "Dell", "b8:2a:72": "Dell",
    "00:1b:21": "Intel", "3c:97:0e": "Intel", "8c:16:45": "Intel", "a0:36:9f": "Intel",
    "44:65:0d": "Amazon", "68:54:fd": "Amazon", "74:c2:46": "Amazon", "fc:65:de": "Amazon",
    "00:17:88": "Philips Hue", "ec:b5:fa": "Philips Hue",
    "bc:ad:28": "Hikvision (كاميرا)", "44:19:b6": "Hikvision (كاميرا)", "c0:56:e3": "Hikvision (كاميرا)",
    "3c:ef:8c": "Dahua (كاميرا)", "e0:50:8b": "Dahua (كاميرا)", "9c:14:63": "Dahua (كاميرا)",
    "18:69:d8": "Tuya (IoT)", "10:d5:61": "Tuya (IoT)", "50:02:91": "Tuya (IoT)",
    "00:04:4b": "NVIDIA", "48:b0:2d": "NVIDIA",
    "00:26:bb": "Apple", "f0:ee:10": "Cisco", "00:1a:2b": "Cisco", "00:18:39": "Cisco",
    "70:ee:50": "Netatmo", "00:24:e4": "Withings", "00:62:6e": "Ring",
    "f0:9f:c2": "Ubiquiti", "78:8a:20": "Ubiquiti", "24:5a:4c": "Ubiquiti",
    "00:11:32": "Synology", "00:1e:06": "Wistron", "ac:84:c6": "TP-Link",
}


def vendor_of(mac: str) -> str:
    if not mac:
        return "غير معروف"
    return OUI.get(mac[:8].lower(), "غير معروف")


def kind_of(vendor: str, ip: str, gateway: str) -> str:
    v = vendor.lower()
    if ip and ip == gateway:
        return "راوتر"
    if "camera" in v or "كاميرا" in vendor:
        return "كاميرا"
    if "raspberry" in v or "espressif" in v or "tuya" in v or "hue" in v or "ring" in v or "netatmo" in v:
        return "جهاز IoT"
    if "samsung" in v or "lg" in v or "sony" in v or "philips" in v:
        return "تلفزيون / شاشة"
    if "apple" in v or "xiaomi" in v or "huawei" in v:
        return "موبايل / تابلت"
    if "intel" in v or "dell" in v or "nvidia" in v or "vmware" in v:
        return "كمبيوتر"
    if "tp-link" in v or "d-link" in v or "ubiquiti" in v or "cisco" in v:
        return "شبكة"
    return "جهاز"


# ----------------------------------------------------------------------------
# الفخاخ: خدمات وهمية تسجّل أي حد يلمسها
# ----------------------------------------------------------------------------

DECOY_CATALOG = {
    "camera": ("كاميرا مراقبة وهمية", "rtsp", 8554),
    "files": ("مشاركة ملفات وهمية", "smb", 1445),
    "admin": ("لوحة تحكم وهمية", "http", 8081),
    "printer": ("طابعة وهمية", "raw", 9100),
    "ssh": ("سيرفر SSH وهمي", "ssh", 2222),
}


def fingerprint(data: bytes):
    """نوع البروتوكول من أول بايتات الجلسة."""
    d = data or b""
    head = d[:64]
    if head.startswith((b"OPTIONS ", b"DESCRIBE ", b"SETUP ", b"PLAY ", b"TEARDOWN ", b"GET_PARAMETER ")):
        return "RTSP", "طلب RTSP"
    if head.startswith((b"GET ", b"POST ", b"HEAD ", b"PUT ", b"DELETE ", b"OPTIONS /")):
        return "HTTP", "طلب HTTP"
    if head.startswith(b"\x00\x00\x00") and (b"SMB" in d[:24] or b"\xfeSMB" in d[:24]):
        return "SMB", "جلسة SMB"
    if head.startswith(b"SSH-"):
        return "SSH", "بصمة SSH"
    if head.startswith(b"\x03\x00\x00"):
        return "RDP", "طلب RDP"
    if head.startswith((b"EHLO", b"HELO")):
        return "SMTP", "طلب SMTP"
    if head.startswith(b"\x16\x03"):
        return "TLS", "مصافحة TLS"
    if head.startswith(b"\x00\x00\x00"):
        return "BIN", "بيانات ثنائية"
    if not d:
        return "EMPTY", "اتصال بدون بيانات"
    return "RAW", "بيانات غير معروفة"


FAKE_ADMIN = (
    "HTTP/1.1 200 OK\r\n"
    "Server: lighttpd/1.4.35\r\n"
    "Content-Type: text/html; charset=utf-8\r\n"
    "Connection: close\r\n\r\n"
    "<!doctype html><html><head><title>Router Admin</title></head>"
    "<body style='font-family:sans-serif'><h2>Login</h2>"
    "<form method='post'><input name='u' placeholder='user'><br><br>"
    "<input name='p' type='password' placeholder='password'><br><br>"
    "<button>Sign in</button></form></body></html>"
)

FAKE_RTSP = (
    "RTSP/1.0 200 OK\r\n"
    "CSeq: 1\r\n"
    "Server: Hipcam RealServer/V1.0\r\n"
    "Public: OPTIONS, DESCRIBE, SETUP, TEARDOWN, PLAY, PAUSE\r\n\r\n"
)

FAKE_SSH = b"SSH-2.0-OpenSSH_7.4\r\n"


class Decoy(threading.Thread):
    """خدمة وهمية على بورت: أي اتصال عليها = حدث + تنبيه."""

    def __init__(self, core, did, label, proto, port):
        super().__init__(daemon=True, name="decoy-%s" % did)
        self.core = core
        self.id = did
        self.label = label
        self.proto = proto
        self.port = port
        self.stop_evt = threading.Event()
        self.sock = None
        self.error = ""

    def start_listening(self):
        try:
            s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            s.bind(("0.0.0.0", self.port))
            s.listen(32)
            self.sock = s
            return True
        except OSError as exc:
            self.error = str(exc)
            hint = " (البورت محتاج صلاحيات مدير)" if self.port < 1024 else ""
            self.core.emit(
                "system",
                "تعذر تشغيل فخ %s" % self.label,
                "المنفذ %d%s: %s" % (self.port, hint, exc),
                "error",
                port=self.port,
                service=self.id,
            )
            return False

    def run(self):
        while not self.stop_evt.is_set() and self.sock:
            try:
                conn, addr = self.sock.accept()
            except OSError:
                break
            threading.Thread(target=self.handle, args=(conn, addr), daemon=True).start()

    def handle(self, conn, addr):
        ip = addr[0]
        src_port = addr[1]
        data = b""
        try:
            conn.settimeout(2.0)
            try:
                data = conn.recv(1024)
            except (socket.timeout, OSError):
                data = b""
            proto, what = fingerprint(data)
            preview = data[:48].decode("utf-8", "replace").replace("\r", " ").replace("\n", " ").strip()
            preview = "".join(ch if 32 <= ord(ch) < 127 or "\u0600" <= ch <= "\u06ff" else "." for ch in preview)
            # ردّ وهمي مقنع
            try:
                if proto == "RTSP":
                    conn.sendall(FAKE_RTSP.encode())
                elif proto == "HTTP":
                    conn.sendall(FAKE_ADMIN.encode())
                elif proto == "SSH":
                    conn.sendall(FAKE_SSH)
            except OSError:
                pass
            self.core.register_hit(self.id, self.label, self.port, ip, src_port, proto, what, preview)
        finally:
            try:
                conn.close()
            except OSError:
                pass

    def stop(self):
        self.stop_evt.set()
        if self.sock:
            try:
                self.sock.close()
            except OSError:
                pass


# ----------------------------------------------------------------------------
# النواة: الحالة، السجل، قواعد التنبيه
# ----------------------------------------------------------------------------


class Core:
    def __init__(self, args):
        self.args = args
        self.lock = threading.Lock()
        self.events = deque(maxlen=4000)
        self.next_id = 1
        self.devices = {}
        self.decoys = {}
        self.hits_by_ip = {}
        self.started = time.time()
        self.mode = "simulate" if args.simulate else "live"
        self.host_ip = local_ip()
        self.subnet = args.subnet or guess_subnet(self.host_ip)
        self.gateway = "" if args.simulate else default_gateway()
        if not args.subnet and self.gateway and not self.gateway.startswith("127."):
            gw_subnet = ".".join(self.gateway.split(".")[:3]) + ".0/24"
            if gw_subnet != self.subnet:
                self.subnet = gw_subnet
        self.log_path = args.log
        self.total_hits = 0
        self.scan_cache = {}
        self.scan_alerted = {}
        self._log_lock = threading.Lock()

    # ---- سجل -------------------------------------------------------------
    def emit(self, etype, title, detail="", severity="info", ip=None, mac=None,
             port=None, service=None, extra=None):
        with self.lock:
            ev = {
                "id": self.next_id,
                "ts": now_local().isoformat(timespec="seconds"),
                "t": stamp(now_local()),
                "epoch": round(time.time(), 3),
                "type": etype,
                "severity": severity,
                "title": title,
                "detail": detail,
                "ip": ip,
                "mac": mac,
                "port": port,
                "service": service,
            }
            if extra:
                ev.update(extra)
            self.next_id += 1
            self.events.append(ev)
        self._write_log(ev)
        self._print(ev)
        return ev

    def _write_log(self, ev):
        if not self.log_path:
            return
        try:
            with self._log_lock:
                with open(self.log_path, "a", encoding="utf-8") as fh:
                    fh.write(json.dumps(ev, ensure_ascii=False) + "\n")
        except OSError as exc:
            print("تحذير: تعذر الكتابة في ملف السجل: %s" % exc, file=sys.stderr)

    def _print(self, ev):
        color = {"info": C.DIM, "warn": C.WARN, "critical": C.BAD, "error": C.BAD}.get(ev["severity"], C.DIM)
        where = ""
        if ev.get("ip"):
            where = " ← %s" % ev["ip"]
        print("%s%s%s %s%s%s%s" % (C.DIM, ev["t"], C.END, color, ev["title"], where, C.END))

    # ---- فخ ---------------------------------------------------------------
    def register_hit(self, did, label, port, ip, src_port, proto, what, preview):
        severity = "critical" if did == "camera" else "warn"
        detail = "%s من %s:%d" % (what, ip, src_port)
        if preview:
            detail += " · أول بايتات: %s" % preview[:40]
        self.emit(
            "decoy_hit",
            "محاولة وصول لـ%s" % label,
            detail,
            severity,
            ip=ip,
            port=port,
            service=did,
            extra={"proto": proto, "src_port": src_port},
        )
        with self.lock:
            self.total_hits += 1
            self.hits_by_ip.setdefault(ip, deque(maxlen=200)).append((time.time(), port))
            window = [h for h in self.hits_by_ip[ip] if time.time() - h[0] <= 60]
            ports = {h[1] for h in window}
            count = len(window)
        last_alert = self.scan_alerted.get(ip, 0)
        if len(ports) >= 2 and time.time() - last_alert > 60:
            self.scan_alerted[ip] = time.time()
            self.emit(
                "alert",
                "مسح بورتات محتمل من %s" % ip,
                "لمس %d فخاخ مختلفة (%s) خلال دقيقة" % (len(ports), "، ".join(str(p) for p in sorted(ports))),
                "critical",
                ip=ip,
                extra={"rule": "port_scan"},
            )
        elif count >= 6 and time.time() - self.scan_alerted.get(ip, 0) > 60:
            self.scan_alerted[ip] = time.time()
            self.emit(
                "alert",
                "هجوم متكرر من %s" % ip,
                "%d محاولة خلال دقيقة — يبدو كسكربت آلي" % count,
                "critical",
                ip=ip,
                extra={"rule": "flood"},
            )

    # ---- أجهزة ------------------------------------------------------------
    def update_devices(self, seen: dict):
        """seen: ip -> mac"""
        joined, left = [], []
        with self.lock:
            t = time.time()
            for ip, mac in seen.items():
                if ip in self.devices:
                    d = self.devices[ip]
                    if mac and mac != d["mac"]:
                        d["mac"] = mac
                        d["vendor"] = vendor_of(mac)
                        d["kind"] = kind_of(d["vendor"], ip, self.gateway)
                    d["last_seen"] = t
                    d["misses"] = 0
                else:
                    vendor = vendor_of(mac)
                    self.devices[ip] = {
                        "ip": ip,
                        "mac": mac or "",
                        "vendor": vendor,
                        "kind": kind_of(vendor, ip, self.gateway),
                        "first_seen": t,
                        "last_seen": t,
                        "misses": 0,
                        "is_new": True,
                        "is_self": ip == self.host_ip,
                        "gateway": ip == self.gateway,
                    }
                    joined.append(self.devices[ip])
            for ip in list(self.devices):
                if ip in seen:
                    continue
                d = self.devices[ip]
                d["misses"] = d.get("misses", 0) + 1
                if d["misses"] >= 3:
                    left.append(d)
                    del self.devices[ip]
        for d in joined:
            known = d["vendor"] != "غير معروف"
            self.emit(
                "device_join",
                "جهاز جديد على الشبكة: %s" % (d["vendor"] if known else d["ip"]),
                "%s · %s · %s" % (d["ip"], d["mac"] or "بدون MAC", d["kind"]),
                "warn" if not known else "info",
                ip=d["ip"],
                mac=d["mac"],
            )
        for d in left:
            self.emit(
                "device_leave",
                "جهاز انقطع: %s" % (d["vendor"] if d["vendor"] != "غير معروف" else d["ip"]),
                "%s · %s" % (d["ip"], d["mac"] or "بدون MAC"),
                "info",
                ip=d["ip"],
                mac=d["mac"],
            )
        # أول مسح فقط: نعلن الأجهزة الموجودة بدون تنبيهات مزعجة
        return joined, left

    def baseline(self, seen: dict):
        """تسجيل الأجهزة الموجودة عند التشغيل بصمت (بدون تنبيهات)."""
        with self.lock:
            t = time.time()
            for ip, mac in seen.items():
                vendor = vendor_of(mac)
                self.devices[ip] = {
                    "ip": ip, "mac": mac or "", "vendor": vendor,
                    "kind": kind_of(vendor, ip, self.gateway),
                    "first_seen": t, "last_seen": t, "misses": 0,
                    "is_new": False, "is_self": ip == self.host_ip,
                    "gateway": ip == self.gateway,
                }
        return len(self.devices)

    # ---- لقطة للوحة التحكم -----------------------------------------------
    def snapshot(self, since: int = 0, limit: int = 300):
        with self.lock:
            events = [e for e in self.events if e["id"] > since][-limit:]
            devices = sorted(
                (dict(d) for d in self.devices.values()),
                key=lambda d: tuple(int(p) for p in d["ip"].split(".") if p.isdigit()),
            )
            alerts = [dict(e) for e in list(self.events) if e["severity"] in ("warn", "critical", "error")][-40:][::-1]
            total = len(self.events)
            hits = self.total_hits
            uptime = int(time.time() - self.started)
            decoys = []
            for did, d in self.decoys.items():
                decoys.append({
                    "id": did,
                    "label": d["label"],
                    "port": d["port"],
                    "proto": d["proto"],
                    "state": d["state"],
                    "hits": d["hits"],
                    "error": d.get("error", ""),
                })
            # رسم زمني: محاولات في كل دقيقة لآخر 20 دقيقة
            buckets = {}
            cutoff = time.time() - 20 * 60
            for e in self.events:
                if e["type"] == "decoy_hit" and e["epoch"] >= cutoff:
                    minute = int(e["epoch"] // 60) * 60
                    buckets[minute] = buckets.get(minute, 0) + 1
            timeline = []
            base = int(time.time() // 60) * 60
            for i in range(19, -1, -1):
                m = base - i * 60
                timeline.append({"t": datetime.fromtimestamp(m).strftime("%H:%M"), "n": buckets.get(m, 0)})
        critical = len([a for a in alerts if a["severity"] == "critical"])
        return {
            "ok": True,
            "version": VERSION,
            "now": now_local().isoformat(timespec="seconds"),
            "host": {
                "name": socket.gethostname(),
                "ip": self.host_ip,
                "subnet": self.subnet,
                "gateway": self.gateway,
                "mode": self.mode,
                "started": datetime.fromtimestamp(self.started).isoformat(timespec="seconds"),
                "platform": "%s %s" % (platform.system(), platform.machine()),
            },
            "stats": {
                "devices": len(devices),
                "hits": hits,
                "alerts": len([e for e in self.events if e["type"] == "alert"]),
                "critical": critical,
                "uptime": uptime,
                "events": total,
                "decoys_up": len([d for d in decoys if d["state"] == "listening"]),
                "decoys_total": len(decoys),
            },
            "devices": devices,
            "decoys": decoys,
            "events": events,
            "alerts": alerts,
            "timeline": timeline,
            "next_id": self.next_id,
        }


# ----------------------------------------------------------------------------
# كاشف الأجهزة (دورة كل N ثانية)
# ----------------------------------------------------------------------------


class DeviceScanner(threading.Thread):
    def __init__(self, core, interval):
        super().__init__(daemon=True, name="scanner")
        self.core = core
        self.interval = max(10, interval)
        self.stop_evt = threading.Event()
        self.first = True

    def run(self):
        # أول مسح: نسجّل الموجود بهدوء
        try:
            seen = self.scan()
            n = self.core.baseline(seen)
            self.core.emit("scan", "بدء المراقبة", "%d جهاز على الشبكة %s" % (n, self.core.subnet), "info")
        except Exception as exc:  # noqa: BLE001
            self.core.emit("system", "تعذر المسح الأول", str(exc), "error")
        self.first = False
        while not self.stop_evt.wait(self.interval):
            try:
                seen = self.scan()
                self.core.update_devices(seen)
                self.core.emit("scan", "تم مسح الشبكة", "%d جهاز ظاهر" % len(seen), "info",
                               extra={"quiet": True})
            except Exception as exc:  # noqa: BLE001
                self.core.emit("system", "خطأ في مسح الشبكة", str(exc), "error")

    def scan(self):
        prefix = subnet_prefix(self.core.subnet)
        alive = ping_sweep(prefix)
        arp = read_arp()
        seen = {}
        for ip, mac in arp.items():
            if ip.startswith(prefix + "."):
                seen[ip] = mac
        for ip in alive:
            seen.setdefault(ip, arp.get(ip, ""))
        seen[self.core.host_ip] = seen.get(self.core.host_ip, "")
        return seen

    def stop(self):
        self.stop_evt.set()


# ----------------------------------------------------------------------------
# وضع المحاكاة (للعرض بدون شبكة)
# ----------------------------------------------------------------------------

SIM_DEVICES = [
    ("192.168.1.1", "50:c7:bf:1a:2b:3c", "TP-Link"),
    ("192.168.1.4", "f0:18:98:aa:11:22", "Apple"),
    ("192.168.1.7", "bc:ad:28:3d:44:55", "Hikvision (كاميرا)"),
    ("192.168.1.9", "5c:aa:fd:66:77:88", "Samsung"),
    ("192.168.1.12", "24:0a:c4:99:aa:bb", "Espressif (IoT)"),
    ("192.168.1.15", "3c:97:0e:cc:dd:ee", "Intel"),
]

SIM_HITS = [
    ("camera", "OPTIONS", "185.220.101.42"),
    ("files", "SMB", "45.155.205.233"),
    ("admin", "HTTP", "103.75.11.9"),
    ("camera", "DESCRIBE", "185.220.101.42"),
    ("printer", "RAW", "45.155.205.233"),
    ("admin", "HTTP", "185.220.101.42"),
]


class Simulator(threading.Thread):
    def __init__(self, core, interval=4.0):
        super().__init__(daemon=True, name="sim")
        self.core = core
        self.interval = interval
        self.stop_evt = threading.Event()
        self.i = 0

    def run(self):
        for ip, mac, _ in SIM_DEVICES:
            self.core.devices[ip] = {
                "ip": ip, "mac": mac, "vendor": vendor_of(mac),
                "kind": kind_of(vendor_of(mac), ip, "192.168.1.1"),
                "first_seen": time.time() - 900, "last_seen": time.time(),
                "misses": 0, "is_new": False, "gateway": ip == "192.168.1.1",
            }
        self.core.emit("scan", "بدء المراقبة (محاكاة)", "%d جهاز على الشبكة" % len(SIM_DEVICES), "info")
        while not self.stop_evt.wait(self.interval):
            did, proto, ip = SIM_HITS[self.i % len(SIM_HITS)]
            self.i += 1
            label, _, port = DECOY_CATALOG.get(did, ("فخ", "raw", 0))
            self.core.register_hit(did, label, port, ip, 40000 + self.i, proto, "طلب %s" % proto, "")

    def stop(self):
        self.stop_evt.set()


# ----------------------------------------------------------------------------
# سيرفر لوحة التحكم
# ----------------------------------------------------------------------------


class DashboardHandler(BaseHTTPRequestHandler):
    core = None
    root = ""

    def _send(self, code, body, ctype):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        try:
            self.wfile.write(body)
        except OSError:
            pass

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path
        if path in ("/", "/index.html"):
            index = os.path.join(self.root, "index.html")
            try:
                with open(index, "rb") as fh:
                    self._send(200, fh.read(), "text/html; charset=utf-8")
            except OSError:
                self._send(500, b"index.html not found", "text/plain; charset=utf-8")
            return
        if path == "/api/snapshot":
            qs = parse_qs(parsed.query)
            try:
                since = int(qs.get("since", ["0"])[0] or 0)
            except ValueError:
                since = 0
            body = json.dumps(self.core.snapshot(since), ensure_ascii=False).encode("utf-8")
            self._send(200, body, "application/json; charset=utf-8")
            return
        if path == "/api/health":
            self._send(200, b'{"ok":true}', "application/json")
            return
        self._send(404, b"not found", "text/plain; charset=utf-8")

    def log_message(self, fmt, *args):  # اهدأ في الطرفية
        return


def serve(core, port, root):
    handler = type("H", (DashboardHandler,), {"core": core, "root": root})
    httpd = ThreadingHTTPServer(("0.0.0.0", port), handler)
    t = threading.Thread(target=httpd.serve_forever, daemon=True, name="http")
    t.start()
    return httpd


# ----------------------------------------------------------------------------
# التشغيل
# ----------------------------------------------------------------------------


def parse_decoys(spec: str):
    out = []
    for item in spec.split(","):
        item = item.strip()
        if not item:
            continue
        if ":" in item:
            did, port = item.split(":", 1)
            did = did.strip()
            try:
                port = int(port)
            except ValueError:
                continue
        else:
            did = item
            port = DECOY_CATALOG.get(did, ("فخ", "raw", 0))[2]
        label, proto, _ = DECOY_CATALOG.get(did, ("فخ شبكة (%s)" % did, "raw", port))
        out.append((did, label, proto, port))
    return out


def human_uptime(sec: int) -> str:
    if sec < 60:
        return "%d ثانية" % sec
    if sec < 3600:
        return "%d دقيقة" % (sec // 60)
    return "%d ساعة %d دقيقة" % (sec // 3600, (sec % 3600) // 60)


def main(argv=None):
    ap = argparse.ArgumentParser(
        description="AEGIS-NET — فخ شبكة وكاشف أجهزة (بدون أي تثبيت)",
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    ap.add_argument("--http-port", type=int, default=8080, help="بورت لوحة التحكم (افتراضي 8080)")
    ap.add_argument("--decoys", default="camera:8554,files:1445,admin:8081",
                    help="الفخاخ: id:port مفصولة بفاصلة")
    ap.add_argument("--interval", type=int, default=45, help="كل كام ثانية يمسح الشبكة (افتراضي 45)")
    ap.add_argument("--subnet", default="", help="الشبكة الفرعية يدوياً، مثال 192.168.1.0/24")
    ap.add_argument("--log", default="aegis-events.jsonl", help="ملف السجل (JSONL)")
    ap.add_argument("--no-scan", action="store_true", help="فخاخ فقط، بدون مسح أجهزة")
    ap.add_argument("--no-decoys", action="store_true", help="مسح أجهزة فقط، بدون فخاخ")
    ap.add_argument("--simulate", action="store_true", help="بيانات محاكاة للعرض بدون شبكة")
    ap.add_argument("--open", action="store_true", help="يفتح لوحة التحكم في المتصفح")
    args = ap.parse_args(argv)

    try:
        sys.stdout.reconfigure(line_buffering=True)
    except (AttributeError, ValueError):
        pass
    root = os.path.dirname(os.path.abspath(__file__))
    core = Core(args)
    if args.simulate:
        core.gateway = "192.168.1.1"
        core.subnet = "192.168.1.0/24"

    banner = [
        "",
        "  %s╔══════════════════════════════════════════════════╗%s" % (C.BLUE, C.END),
        "  %s║   AEGIS-NET  ·  درع الشبكة الذكية  v%s        ║%s" % (C.BLUE, VERSION, C.END),
        "  %s╚══════════════════════════════════════════════════╝%s" % (C.BLUE, C.END),
        "",
        "  الجهاز      : %s  (%s)" % (socket.gethostname(), core.host_ip),
        "  الشبكة      : %s" % core.subnet,
        "  الراوتر     : %s" % (core.gateway or "غير معروف"),
        "  الوضع       : %s" % ("محاكاة (بيانات تجريبية)" if args.simulate else "مراقبة حقيقية"),
        "",
    ]
    print("\n".join(banner))

    decoy_threads = []
    if not args.no_decoys:
        for did, label, proto, port in parse_decoys(args.decoys):
            decoy = Decoy(core, did, label, proto, port)
            if decoy.start_listening():
                decoy.start()
                decoy_threads.append(decoy)
                core.decoys[did] = {"label": label, "port": port, "proto": proto,
                                    "state": "listening", "hits": 0, "thread": decoy}
                print("  %s✓%s فخ شغال: %-28s المنفذ %-5d (%s)" % (C.OK, C.END, label, port, proto))
            else:
                core.decoys[did] = {"label": label, "port": port, "proto": proto,
                                    "state": "error", "hits": 0, "error": decoy.error}
                print("  %s✗%s فخ متوقف: %-28s المنفذ %-5d" % (C.BAD, C.END, label, port))

    # عدّاد الضربات لكل فخ
    def hit_counter():
        seen_ids = set()
        while True:
            time.sleep(1)
            with core.lock:
                for e in core.events:
                    if e["type"] == "decoy_hit" and e["id"] not in seen_ids:
                        seen_ids.add(e["id"])
                        d = core.decoys.get(e.get("service") or "")
                        if d:
                            d["hits"] = d.get("hits", 0) + 1
    threading.Thread(target=hit_counter, daemon=True).start()

    scanner = None
    if not args.no_scan and not args.simulate:
        scanner = DeviceScanner(core, args.interval)
        scanner.start()

    sim = None
    if args.simulate:
        sim = Simulator(core)
        sim.start()

    httpd = serve(core, args.http_port, root)
    lan = "http://%s:%d" % (core.host_ip, args.http_port)
    print("")
    print("  %sلوحة التحكم:%s http://localhost:%d   ·   من الموبايل: %s" % (C.OK, C.END, args.http_port, lan))
    print("  السجل: %s" % os.path.abspath(args.log))
    print("  %sاضغط Ctrl+C للإيقاف%s" % (C.DIM, C.END))
    print("")
    if args.open:
        threading.Timer(1.2, lambda: webbrowser.open("http://localhost:%d" % args.http_port)).start()

    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        print("\n  إيقاف...")
        for d in decoy_threads:
            d.stop()
        if scanner:
            scanner.stop()
        if sim:
            sim.stop()
        httpd.shutdown()
        print("  تم الإيقاف. الأحداث محفوظة في %s" % os.path.abspath(args.log))
    return 0


if __name__ == "__main__":
    sys.exit(main())
