# Комментарии: локальный питомец; события не сохраняются и не отправляются.
import argparse
import math
import random
import time
import shutil
import subprocess
import sys
from collections import deque
from functools import lru_cache
from settings import Preferences, SettingsDialog, SKINS
from pathlib import Path
from PySide6.QtCore import Qt, QTimer, QPointF, QRectF, QPoint
from PySide6.QtGui import QColor, QPainter, QCursor, QPixmap, QIcon
from PySide6.QtWidgets import QApplication, QWidget, QSystemTrayIcon, QMenu

@lru_cache(maxsize=256)
def key_label(code, enabled=True):
    if not enabled: return "•"
    if sys.platform == "win32":
        from input_windows import key_label as windows_key_label
        return windows_key_label(code)
    from evdev import ecodes as E
    name = E.KEY.get(code, "")
    if not isinstance(name, str): return "•"
    name = name.removeprefix("KEY_")
    return name if len(name) == 1 or (name.startswith("F") and name[1:].isdigit()) else {"SPACE":"␣", "ENTER":"↵", "BACKSPACE":"⌫", "TAB":"⇥", "ESC":"Esc", "LEFTSHIFT":"Shift", "RIGHTSHIFT":"Shift", "LEFTCTRL":"Ctrl", "RIGHTCTRL":"Ctrl", "LEFTALT":"Alt", "RIGHTALT":"Alt", "MINUS":"-", "EQUAL":"=", "LEFTBRACE":"[", "RIGHTBRACE":"]", "SEMICOLON":";", "APOSTROPHE":"'", "COMMA":",", "DOT":".", "SLASH":"/", "BACKSLASH":"\\", "GRAVE":"`"}.get(name, "•")

class Cat(QWidget):
    def __init__(self, args):
        super().__init__()
        self.args = args
        self.prefs = Preferences()
        self.show_keys_override = args.show_keys
        if args.monitor is not None:
            self.prefs.values['position_saved'] = False
        for k in ('monitor','mute'):
            if getattr(args,k) is not None: self.prefs.values[k]=getattr(args,k)
            setattr(args,k,self.prefs.values[k])
        self.layers = {}
        self.closing = False
        self.pending_dx = self.pending_dy = 0
        self.pending_move = False
        self.setWindowFlags(Qt.WindowType.FramelessWindowHint | Qt.WindowType.Tool | Qt.WindowType.WindowStaysOnTopHint | (Qt.WindowType.Widget if args.demo else Qt.WindowType.WindowDoesNotAcceptFocus))
        self.setAttribute(Qt.WidgetAttribute.WA_TranslucentBackground)
        self.resize(360, 320)
        screens = QApplication.screens()
        area = screens[min(max(args.monitor, 0), len(screens)-1)].availableGeometry()
        self.move(area.right()-self.width()-24, area.bottom()-self.height()-24)
        self.t0 = time.monotonic(); self.last_key = self.last_mouse = -100.; self.last_move = -100.
        self.pet_end = -100.; self.lean = 0.; self.bob = 0.; self.tap_times = [-100., -100.]; self.sound = None
        try:
            from PySide6.QtMultimedia import QSoundEffect
            from PySide6.QtCore import QUrl
            self.sound = QSoundEffect(self); self.sound.setSource(QUrl.fromLocalFile(str(Path(__file__).with_name("purr.wav")))); self.sound.setVolume(.45)
        except Exception: pass
        self.audio_process = None
        self.key_targets = [(153.,228.),(204.,228.)]
        self.paw_positions = [[153.,228.],[204.,228.]]
        self.active_label = ""
        self.mouse_blend = 0.; self.button = "L"; self.keys = deque(maxlen=8); self.side = 0; self.next_blink = 2.; self.blink_end = 0.
        self.previous = QCursor.pos(); self.old_keys = set(); self.old_buttons = 0
        self.display = None
        self.linux_input = None
        self.windows_input = None
        self.raw_cursor = self.previous
        self.last_qt_cursor = self.previous
        if args.evdev and not args.demo:
            from input_linux import LinuxInput
            self.linux_input = LinuxInput(args.input_device, self.on_input, self)
            if not self.linux_input.devices:
                print('No readable input devices. See README.', flush=True)
        elif sys.platform == "win32":
            # The Windows backend is started only when the pet is shown and
            # global input has been explicitly enabled.
            pass
        elif not args.demo:
            from Xlib import display
            self.display = display.Display()
            self.root = self.display.screen().root
        self.timer = QTimer(self)
        self.tray = QSystemTrayIcon(self)
        icon = QPixmap(48,48); icon.fill(Qt.GlobalColor.transparent)
        ip=QPainter(icon); ip.setBrush(QColor('#080809')); ip.setPen(Qt.PenStyle.NoPen); ip.drawEllipse(4,8,40,36); ip.setBrush(QColor('#c9ef55')); ip.drawEllipse(12,21,9,12); ip.drawEllipse(27,21,9,12); ip.end()
        self.tray.setIcon(QIcon(icon)); self.tray.setToolTip('Desktop Cat')
        menu=QMenu(self); self.tray_menu=menu; menu.addAction('Настройки',self.open_settings); menu.addAction('Показать / скрыть',self.toggle_visible); menu.addAction('Выход',QApplication.instance().quit); self.tray.setContextMenu(menu); self.tray.show()
        self.tray.activated.connect(lambda reason: self.open_settings() if reason==QSystemTrayIcon.ActivationReason.DoubleClick else None)
        self.apply_settings()
    def open_settings(self):
        if getattr(self,"settings_open",False): return
        self.settings_open=True
        try: SettingsDialog(self).exec()
        finally: self.settings_open=False

    def toggle_visible(self):
        if self.isVisible(): self.hide()
        else: self.show()

    def apply_settings(self):
        v=self.prefs.values
        self.layers.clear()
        self.args.mute=v['mute']; self.args.monitor=v['monitor']
        self.args.show_keys = v['show_keys'] if self.show_keys_override is None else self.show_keys_override
        if not self.args.show_keys: self.keys.clear()
        area = self.placement_area()
        self.scale=max(.5,min(2.,v['scale']/100))
        max_scale=min(area.width()/360,area.height()/320)
        if max_scale>0:self.scale=min(self.scale,max_scale)
        self.resize(round(360*self.scale),round(320*self.scale))
        self.setWindowOpacity(v['opacity']/100)
        visible=self.isVisible()
        has_top=bool(self.windowFlags() & Qt.WindowType.WindowStaysOnTopHint)
        if has_top!=bool(v['top']):self.setWindowFlag(Qt.WindowType.WindowStaysOnTopHint,v['top'])
        self.place_window(area)
        if self.sound:
            self.sound.setVolume(v['volume']/100)
            if v['mute']: self.sound.stop()
        if v['mute'] and self.audio_process and self.audio_process.poll() is None: self.audio_process.terminate()
        if visible: self.show()
        self.update()

    def placement_area(self):
        values = self.prefs.values
        if values['position_saved']:
            screen = QApplication.screenAt(QPoint(values['pos_x'], values['pos_y']))
            if screen is not None:
                return screen.availableGeometry()
        screens = QApplication.screens()
        return screens[min(max(values['monitor'], 0), len(screens) - 1)].availableGeometry()

    def place_window(self, area):
        values = self.prefs.values
        right = area.right() - self.width() + 1
        bottom = area.bottom() - self.height() + 1
        if values['position_saved']:
            x, y = values['pos_x'], values['pos_y']
        else:
            x, y = right - values['margin'], bottom - values['margin']
        self.move(max(area.left(), min(right, x)), max(area.top(), min(bottom, y)))

    def closeEvent(self,event):
        if self.closing:
            super().closeEvent(event); return
        self.closing = True
        self.timer.stop()
        if self.linux_input: self.linux_input.close()
        if self.windows_input: self.windows_input.close()
        if self.display: self.display.close()
        if self.audio_process and self.audio_process.poll() is None: self.audio_process.terminate()
        super().closeEvent(event)

    def pet(self, t):
        if t < self.pet_end - 2.2: return
        self.pet_end = t + 2.5
        self.wake_animation()
        if self.args.mute: return
        if self.audio_process and self.audio_process.poll() is None: return
        if self.sound and self.sound.isLoaded():
            self.sound.stop(); self.sound.play(); return
        if self.prefs.values['volume']==0: return
        if sys.platform == "win32":
            if self.sound:
                self.sound.stop(); self.sound.play()
            return
        path = str(Path(__file__).with_name('purr.wav'))
        for player in ('paplay', 'pw-play', 'aplay'):
            if shutil.which(player):
                try:
                    self.audio_process = subprocess.Popen([player, path])
                    return
                except OSError as exc: print(f'Audio: {exc}', flush=True)
        if self.sound:
            self.sound.stop(); self.sound.play()
        else: print('Audio unavailable: install pulseaudio-utils or use Qt Multimedia.', flush=True)

    def hit_cat(self, pos):
        q = self.mapFromGlobal(pos)
        x,y = q.x()/self.scale,q.y()/self.scale
        return ((x-178-self.lean)/65)**2+((y-102)/65)**2 < 1 or ((x-178-self.lean*.5)/63)**2+((y-191)/66)**2 < 1

    def keyPressEvent(self, e):
        if e.key() == Qt.Key.Key_Escape: QApplication.instance().quit()
        else: self.press(e.text().upper() or "•")

    @staticmethod
    @lru_cache(maxsize=1)
    def keyboard_layout():
        rows=[ [('Esc',1),('F1',1),('F2',1),('F3',1),('F4',1),('F5',1),('F6',1),('F7',1),('F8',1),('F9',1),('F10',1),('F11',1),('F12',1)], [('`',1),('1',1),('2',1),('3',1),('4',1),('5',1),('6',1),('7',1),('8',1),('9',1),('0',1),('-',1),('=',1),('⌫',2)], [('Tab',1.5),*[(c,1) for c in 'QWERTYUIOP[]'],('\\',1.5)], [('Caps',1.8),*[(c,1) for c in "ASDFGHJKL;'"],('Enter',2.2)], [('Shift',2.2),*[(c,1) for c in 'ZXCVBNM,./'],('Shift',2.8)], [('Ctrl',1.5),('Win',1.3),('Alt',1.3),('Space',6),('Alt',1.3),('Fn',1.3),('Ctrl',1.5)]]
        result=[]
        for row,items in enumerate(reversed(rows)):
            y=255+row*6.4; left=89-row*1.1; width=213+row*2.2; unit=width/sum(w for _,w in items); x=left
            for name,w in reversed(items):
                kw=unit*w-1.3
                result.append((name,x,y,kw))
                x+=unit*w
        return tuple(result)

    @classmethod
    @lru_cache(maxsize=1)
    def keyboard_centers(cls):
        result={}
        for name,x,y,w in cls.keyboard_layout():
            result[name.upper()] = (x+w/2,y+2.8)
        for alias,name in {'␣':'SPACE','↵':'ENTER','⇥':'TAB'}.items(): result[alias]=result[name]
        return result

    @classmethod
    @lru_cache(maxsize=1)
    def keyboard_highlights(cls):
        result={}
        for name,x,y,w in cls.keyboard_layout():
            result.setdefault(name.upper(),[]).append((x,y,w))
        for alias,name in {"␣":"SPACE","↵":"ENTER","⇥":"TAB"}.items(): result[alias]=result.get(name,[])
        return result

if __name__ == '__main__':
    from app import main
    raise SystemExit(main())
