#!/usr/bin/env python3
"""Fails if the APK lacks something the app needs. Usage: check-apk.py app.apk abi [aapt]"""
import re, subprocess, sys, tempfile, zipfile

SYSTEM = set('''libc.so libm.so libdl.so liblog.so libandroid.so libz.so libEGL.so libGLESv1_CM.so libGLESv2.so libGLESv3.so
libOpenSLES.so libOpenMAXAL.so libvulkan.so libjnigraphics.so libmediandk.so libnativewindow.so libaaudio.so
libcamera2ndk.so libsync.so libstdc++.so libbinder_ndk.so libicu.so libamidi.so libneuralnetworks.so'''.split())

apk, abi = sys.argv[1], sys.argv[2]
problems = []
with zipfile.ZipFile(apk) as z, tempfile.TemporaryDirectory() as tmp:
    names = set(z.namelist())
    for f in ('assets/compat.ini', 'assets/tekken6/buttons.svg', 'assets/index.android.bundle'):
        if f not in names:
            problems.append(f'missing file {f}')
    libs = {n.split('/')[-1]: n for n in names if n.startswith(f'lib/{abi}/') and n.endswith('.so')}
    for required in ('libppsspp_jni.so', 'libc++_shared.so', 'libreactnative.so'):
        if required not in libs:
            problems.append(f'missing native library {required} for {abi}')
    for name, path in libs.items():
        out = subprocess.run(['readelf', '-d', z.extract(path, tmp)], capture_output=True, text=True, check=True).stdout
        for needed in re.findall(r'\(NEEDED\).*\[(.+?)\]', out):
            if needed not in libs and needed not in SYSTEM:
                problems.append(f'{name} needs {needed}, which is not in the APK')
if len(sys.argv) > 3:
    tree = subprocess.run([sys.argv[3], 'dump', 'xmltree', apk, 'AndroidManifest.xml'], capture_output=True, text=True, check=True).stdout
    for cls in ('MainActivity', 'org.ppsspp.ppsspp.PpssppActivity', 'expo.modules.ppsspp.CrashReportActivity', 'expo.modules.ppsspp.CrashRecorder'):
        if cls not in tree:
            problems.append(f'not declared in the manifest: {cls}')
print('\n'.join(problems) or f'APK check passed: {len(libs)} native libraries for {abi}')
sys.exit(1 if problems else 0)
