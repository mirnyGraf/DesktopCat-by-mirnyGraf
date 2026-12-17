"""Opt-in Windows Raw Input backend for Desktop Cat.

The native sink receives input notifications even when another app has focus.
No input is suppressed, injected, logged, saved or sent anywhere. Key identity
is discarded before the animation callback in private mode. The sink is
registered only while the cat is visible, and uses no global keyboard hooks.
"""
import ctypes as C
import sys

# Explicit Win32 widths keep the decoding tests portable (ctypes.wintypes.LONG
# uses the host C long on Linux, which differs from Win32 LONG).
WORD = C.c_uint16
DWORD = C.c_uint32
LONG = C.c_int32
UINT = C.c_uint32
HWND = C.c_void_p
WPARAM = C.c_size_t
LPARAM = C.c_ssize_t

WM_INPUT = 0x00FF
RIM_TYPEMOUSE = 0
RIM_TYPEKEYBOARD = 1
RID_INPUT = 0x10000003
RIDEV_REMOVE = 0x00000001
RIDEV_INPUTSINK = 0x00000100
RI_KEY_BREAK = 0x0001
MOUSE_MOVE_ABSOLUTE = 0x0001


class RAWINPUTDEVICE(C.Structure):
    _fields_ = [('usUsagePage', WORD), ('usUsage', WORD),
                ('dwFlags', DWORD), ('hwndTarget', HWND)]


class RAWINPUTHEADER(C.Structure):
    _fields_ = [('dwType', DWORD), ('dwSize', DWORD),
                ('hDevice', C.c_void_p), ('wParam', WPARAM)]


class RAWKEYBOARD(C.Structure):
    _fields_ = [('MakeCode', WORD), ('Flags', WORD), ('Reserved', WORD),
                ('VKey', WORD), ('Message', UINT), ('ExtraInformation', DWORD)]


class RAWMOUSE(C.Structure):
    # The usButtonFlags/usButtonData union is aligned to ULONG (4 bytes).
    _fields_ = [('usFlags', WORD), ('_padding', WORD),
                ('usButtonFlags', WORD), ('usButtonData', WORD),
                ('ulRawButtons', DWORD), ('lLastX', LONG), ('lLastY', LONG),
                ('ulExtraInformation', DWORD)]


class POINT(C.Structure):
    _fields_ = [('x', LONG), ('y', LONG)]


class MSG(C.Structure):
    _fields_ = [('hwnd', HWND), ('message', UINT), ('wParam', WPARAM),
                ('lParam', LPARAM), ('time', DWORD), ('pt', POINT),
                ('lPrivate', DWORD)]


_SPECIAL_KEYS = {
    0x08: '⌫', 0x09: '⇥', 0x0D: '↵', 0x10: 'Shift', 0x11: 'Ctrl',
    0x12: 'Alt', 0x14: 'Caps', 0x1B: 'Esc', 0x20: '␣',
    0x5B: 'Win', 0x5C: 'Win',
    0xA0: 'Shift', 0xA1: 'Shift', 0xA2: 'Ctrl', 0xA3: 'Ctrl',
    0xA4: 'Alt', 0xA5: 'Alt',
    0xBA: ';', 0xBB: '=', 0xBC: ',', 0xBD: '-', 0xBE: '.',
    0xBF: '/', 0xC0: '`', 0xDB: '[', 0xDC: '\\', 0xDD: ']', 0xDE: "'",
    0x6A: '*', 0x6B: '+', 0x6D: '-', 0x6E: '.', 0x6F: '/',
}


def key_label(code):
    """Animation labels for the original US-style keyboard drawing.

    This maps virtual-key identities, not text, so no ToUnicode/IME/password
    translation occurs. Unmapped keys get neutral animation.
    """
    if code is None:
        return None
    if 0x30 <= code <= 0x39 or 0x41 <= code <= 0x5A:
        return chr(code)
    if 0x60 <= code <= 0x69:
        return str(code - 0x60)
    if 0x70 <= code <= 0x87:
        return f'F{code - 0x6F}'
    return _SPECIAL_KEYS.get(code, '•')


def decode_raw_input(data, show_keys=False):
    """Return one transient animation event or None for ignored input."""
    header_size = C.sizeof(RAWINPUTHEADER)
    if len(data) < header_size:
        return None
    header = RAWINPUTHEADER.from_buffer_copy(data)
    if not header_size <= header.dwSize <= len(data):
        return None
    if header.dwType == RIM_TYPEKEYBOARD:
        if header.dwSize < header_size + C.sizeof(RAWKEYBOARD):
            return None
        key = RAWKEYBOARD.from_buffer_copy(data, header_size)
        if key.Flags & RI_KEY_BREAK or key.VKey in (0, 0xFF):
            return None
        return ([int(key.VKey) if show_keys else None], [], 0, 0, False)
    if header.dwType == RIM_TYPEMOUSE:
        if header.dwSize < header_size + C.sizeof(RAWMOUSE):
            return None
        mouse = RAWMOUSE.from_buffer_copy(data, header_size)
        clicks = [button for mask, button in
                  ((0x0001, 'L'), (0x0004, 'R'), (0x0010, 'M'),
                   (0x0C00, 'W'))
                  if mouse.usButtonFlags & mask]
        moved = bool(mouse.lLastX or mouse.lLastY or
                     mouse.usFlags & MOUSE_MOVE_ABSOLUTE)
        if clicks or moved:
            # Win32 deltas are physical counts or absolute coordinates, not
            # Qt logical pixels. The UI samples QCursor.pos() for mixed DPI.
            return ([], clicks, 0, 0, moved)
    return None


class _RawInputAPI:
    def __init__(self):
        if sys.platform != 'win32':
            raise OSError('Windows Raw Input is only available on Windows')
        user32 = C.WinDLL('user32', use_last_error=True)
        self.register_devices = user32.RegisterRawInputDevices
        self.register_devices.argtypes = [C.POINTER(RAWINPUTDEVICE), UINT, UINT]
        self.register_devices.restype = C.c_int
        self.get_data = user32.GetRawInputData
        self.get_data.argtypes = [C.c_void_p, UINT, C.c_void_p,
                                  C.POINTER(UINT), UINT]
        self.get_data.restype = UINT

    def register(self, hwnd, enabled):
        flags = RIDEV_INPUTSINK if enabled else RIDEV_REMOVE
        target = hwnd if enabled else None
        devices = (RAWINPUTDEVICE * 2)(
            RAWINPUTDEVICE(1, 6, flags, target),  # keyboard
            RAWINPUTDEVICE(1, 2, flags, target),  # mouse
        )
        if not self.register_devices(devices, len(devices), C.sizeof(RAWINPUTDEVICE)):
            raise C.WinError(C.get_last_error())

    def read(self, handle):
        size = UINT()
        header_size = C.sizeof(RAWINPUTHEADER)
        if self.get_data(handle, RID_INPUT, None, C.byref(size), header_size) != 0:
            return None
        # The registered fixed-size keyboard and mouse packets are small.
        if not header_size <= size.value <= 4096:
            return None
        data = C.create_string_buffer(size.value)
        capacity = size.value
        count = self.get_data(handle, RID_INPUT, data, C.byref(size), header_size)
        if count == 0xFFFFFFFF or not header_size <= count <= capacity:
            return None
        return data.raw[:count]


class _NativeSink:
    """Hidden Qt native window, independent of the visible cat HWND.

    Window flag or DPI changes can recreate the cat's HWND without invalidating
    the raw-input target. Neither this window nor its filter accepts focus.
    """
    def __init__(self, owner):
        from PySide6.QtCore import QAbstractNativeEventFilter, Qt
        from PySide6.QtGui import QGuiApplication, QWindow

        class EventFilter(QAbstractNativeEventFilter):
            def nativeEventFilter(self, event_type, message):
                return owner._native_event(event_type, message)

        self.app = QGuiApplication.instance()
        if self.app is None:
            raise RuntimeError('A Qt application is required for Windows input')
        self.window = QWindow()
        self.window.setFlags(Qt.WindowType.Tool | Qt.WindowType.FramelessWindowHint |
                             Qt.WindowType.WindowDoesNotAcceptFocus)
        self.window.create()
        self.hwnd = int(self.window.winId())
        if not self.hwnd:
            raise RuntimeError('Could not create Windows input sink')
        self.filter = EventFilter()
        self.app.installNativeEventFilter(self.filter)

    def close(self):
        self.app.removeNativeEventFilter(self.filter)
        self.window.destroy()


class WindowsInput:
    def __init__(self, callback, parent=None, show_keys=lambda: False):
        self.callback = callback
        self.show_keys = show_keys
        self.active = False
        self.last_error = ''
        self._api = None
        self._sink = None
        self._hwnd = None
        if parent is not None:
            parent.destroyed.connect(self.close)

    def start(self):
        """Register background notifications once. Return False on failure."""
        if self.active:
            return True
        self.last_error = ''
        try:
            self._api = _RawInputAPI()
            self._sink = _NativeSink(self)
            self._hwnd = self._sink.hwnd
            self._api.register(self._hwnd, True)
            self.active = True
            return True
        except (OSError, RuntimeError) as exc:
            self.last_error = str(exc)
            self.close()
            return False

    def _native_event(self, event_type, message):
        if self.active and bytes(event_type) in (
                b'windows_generic_MSG', b'windows_dispatcher_MSG'):
            try:
                address = int(message)
                if address:
                    msg = MSG.from_address(address)
                    if msg.message == WM_INPUT and msg.hwnd == self._hwnd:
                        self._deliver(msg.lParam)
            except (ValueError, TypeError, OSError):
                # Ignore malformed/invalid transient messages. Do not
                # consume events or expose input data in diagnostics.
                pass
        # Always allow the native window proc to handle/clean up WM_INPUT.
        return False, 0

    def _deliver(self, handle):
        if not self.active:
            return
        data = self._api.read(handle)
        if data is not None:
            event = decode_raw_input(data, bool(self.show_keys()))
            if event is not None:
                self.callback(*event)

    def close(self, *_):
        """Disable delivery first, then unregister and destroy the sink."""
        self.active = False
        try:
            if self._api is not None and self._hwnd is not None:
                self._api.register(self._hwnd, False)
        except OSError as exc:
            if not self.last_error:
                self.last_error = str(exc)
        finally:
            try:
                if self._sink is not None:
                    self._sink.close()
            finally:
                self._api = self._sink = self._hwnd = None
