# Комментарии: событийное чтение evdev, без записи ввода на диск.
from evdev import InputDevice, ecodes as E
from PySide6.QtCore import QObject, QSocketNotifier, QTimer

class LinuxInput(QObject):
    def __init__(self, paths, callback, parent=None):
        super().__init__(parent)
        self.callback = callback
        self.paths = tuple(dict.fromkeys(paths))
        self.devices = {}
        self.notifiers = {}
        self.scan_timer = QTimer(self)
        self.scan_timer.timeout.connect(self.scan)
        self.start()

    def start(self):
        if not self.scan_timer.isActive():
            self.scan()
            self.scan_timer.start(3000)

    def scan(self):
        for path in self.paths:
            if path in self.devices: continue
            dev = None
            try:
                dev = InputDevice(path)
                caps = dev.capabilities()
                keys, rel = caps.get(E.EV_KEY, []), caps.get(E.EV_REL, [])
                keyboard = E.KEY_A in keys and E.KEY_Z in keys
                mouse = E.REL_X in rel and E.REL_Y in rel
                touchpad = E.BTN_TOOL_FINGER in keys and E.EV_ABS in caps
                if not (keyboard or mouse or touchpad):
                    dev.close(); continue
                notifier = QSocketNotifier(dev.fd, QSocketNotifier.Type.Read, self)
                notifier.activated.connect(lambda *_, path=path: self.read_ready(path))
                self.devices[path] = (dev, keyboard)
                self.notifiers[path] = notifier
                print(f'Input: {path} {dev.name}', flush=True)
            except OSError:
                if dev is not None: dev.close()

    def read_ready(self, path):
        if path not in self.devices: return
        dev, keyboard = self.devices[path]
        presses, clicks = [], []
        dx = dy = 0
        moved = False
        buttons = {E.BTN_LEFT:'L', E.BTN_RIGHT:'R', E.BTN_MIDDLE:'M'}
        try:
            for event in dev.read():
                if event.type == E.EV_KEY and event.value in (1,2):
                    if event.code in buttons: clicks.append(buttons[event.code])
                    elif keyboard and event.code < E.BTN_MISC: presses.append(event.code)
                elif event.type == E.EV_REL:
                    if event.code == E.REL_X: dx += event.value; moved = True
                    elif event.code == E.REL_Y: dy += event.value; moved = True
                    elif event.code in (E.REL_WHEEL,E.REL_HWHEEL): clicks.append('W')
                elif event.type == E.EV_ABS: moved = True
        except BlockingIOError: pass
        except OSError: self.remove(path)
        if presses or clicks or moved: self.callback(presses,clicks,dx,dy,moved)

    def remove(self,path):
        notifier = self.notifiers.pop(path,None)
        if notifier is not None:
            notifier.setEnabled(False); notifier.deleteLater()
        entry = self.devices.pop(path,None)
        if entry: entry[0].close()

    def close(self):
        self.scan_timer.stop()
        for path in list(self.devices): self.remove(path)
