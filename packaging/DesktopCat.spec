# -*- mode: python ; coding: utf-8 -*-
"""Build a relocatable Windows x64 Desktop Cat directory with PyInstaller."""
from pathlib import Path
import sys

if sys.platform != "win32":
    raise SystemExit("Build DesktopCat.exe on Windows; cross-compiling is not supported.")

root = Path(SPECPATH).resolve().parent
a = Analysis(
    [str(root / "cat.py")],
    pathex=[str(root)],
    binaries=[],
    datas=[
        (str(root / "web"), "web"),
        (str(root / "clips"), "clips"),
        (str(root / "purr.wav"), "."),
        (str(root / "Scene.qml"), "."),
    ],
    hiddenimports=[
        "input_windows",
        "PySide6.QtWebEngineCore",
        "PySide6.QtWebEngineWidgets",
        "PySide6.QtMultimedia",
        "PySide6.QtQuick",
        "PySide6.QtQml",
    ],
    excludes=["input_linux", "evdev", "Xlib"],
    noarchive=False,
)
# PyInstaller's Qt hooks collect Qt DLLs, platform plugins, the QML runtime
# and QtWebEngineProcess.exe with its matching locales and resource packs.
pyz = PYZ(a.pure)
exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name="DesktopCat",
    debug=False,
    strip=False,
    upx=False,
    console=False,
)
coll = COLLECT(
    exe,
    a.binaries,
    a.datas,
    strip=False,
    upx=False,
    name="DesktopCat",
)
