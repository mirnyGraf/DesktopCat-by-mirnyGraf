import ctypes as C
import os
import subprocess
import sys
import unittest
from unittest.mock import Mock, patch

import input_windows as win


def packet(kind, value):
    size = C.sizeof(win.RAWINPUTHEADER) + C.sizeof(value)
    header = win.RAWINPUTHEADER(kind, size, None, 0)
    return bytes(header) + bytes(value)


class TestWindowsRawInput(unittest.TestCase):
    def test_native_struct_layout(self):
        self.assertEqual(C.sizeof(win.RAWKEYBOARD), 16)
        self.assertEqual(C.sizeof(win.RAWMOUSE), 24)
        self.assertEqual(win.RAWMOUSE.usButtonFlags.offset, 4)
        self.assertEqual(C.sizeof(win.RAWINPUTHEADER), 8 + 2*C.sizeof(C.c_void_p))

    def test_private_defaults_never_emit_key_identity(self):
        for code in (0x41, 0x5A, 0x30, 0x38, 0xA0, 0xDB):
            data = packet(win.RIM_TYPEKEYBOARD, win.RAWKEYBOARD(VKey=code))
            self.assertEqual(win.decode_raw_input(data), ([None], [], 0, 0, False))

    def test_visible_key_mode_opt_in(self):
        data = packet(win.RIM_TYPEKEYBOARD, win.RAWKEYBOARD(VKey=0x5A))
        self.assertEqual(win.decode_raw_input(data, True), ([0x5A], [], 0, 0, False))
        self.assertEqual(win.key_label(0x5A), 'Z')
        self.assertEqual(win.key_label(0x20), '␣')
        self.assertEqual(win.key_label(0xA1), 'Shift')
        self.assertEqual(win.key_label(0x7B), 'F12')
        self.assertEqual(win.key_label(0xDC), '\\')
        self.assertEqual(win.key_label(0x1234), '•')
        self.assertIsNone(win.key_label(None))

    def test_key_up_and_invalid_codes_ignored(self):
        for value in (win.RAWKEYBOARD(Flags=win.RI_KEY_BREAK, VKey=0x41),
                      win.RAWKEYBOARD(VKey=0),
                      win.RAWKEYBOARD(VKey=0xFF)):
            self.assertIsNone(win.decode_raw_input(packet(win.RIM_TYPEKEYBOARD, value), True))

    def test_click_and_wheel_mapping(self):
        for mask, button in ((0x0001, 'L'), (0x0004, 'R'), (0x0010, 'M'),
                             (0x0400, 'W'), (0x0800, 'W')):
            data = packet(win.RIM_TYPEMOUSE, win.RAWMOUSE(usButtonFlags=mask))
            self.assertEqual(win.decode_raw_input(data), ([], [button], 0, 0, False))
        self.assertIsNone(win.decode_raw_input(packet(
            win.RIM_TYPEMOUSE, win.RAWMOUSE(usButtonFlags=0x0002))))

    def test_mouse_motion_uses_qt_logical_coordinate_at_integration(self):
        for mouse in (win.RAWMOUSE(lLastX=-50, lLastY=35),
                      win.RAWMOUSE(usFlags=win.MOUSE_MOVE_ABSOLUTE)):
            self.assertEqual(win.decode_raw_input(packet(win.RIM_TYPEMOUSE, mouse)),
                             ([], [], 0, 0, True))

    def test_bad_or_unregistered_packets_are_ignored(self):
        data = packet(win.RIM_TYPEKEYBOARD, win.RAWKEYBOARD(VKey=0x41))
        self.assertIsNone(win.decode_raw_input(data[:-1], True))
        self.assertIsNone(win.decode_raw_input(b'', True))
        self.assertIsNone(win.decode_raw_input(packet(2, win.RAWKEYBOARD(VKey=65)), True))


class TestWindowsInputLifecycle(unittest.TestCase):
    def test_start_hide_resume_close_privacy(self):
        api, sink = Mock(), Mock(hwnd=123)
        show_keys = Mock(return_value=False)
        callback = Mock()
        input_source = win.WindowsInput(callback, show_keys=show_keys)
        api.read.return_value = packet(win.RIM_TYPEKEYBOARD, win.RAWKEYBOARD(VKey=65))
        with patch.object(win, '_RawInputAPI', return_value=api), \
             patch.object(win, '_NativeSink', return_value=sink):
            self.assertFalse(input_source.active)
            input_source._deliver(5)
            api.read.assert_not_called()
            self.assertTrue(input_source.start())
            self.assertTrue(input_source.start())
            api.register.assert_called_once_with(123, True)
            input_source._deliver(5)
            callback.assert_called_once_with([None], [], 0, 0, False)
            show_keys.return_value = True
            input_source._deliver(5)
            callback.assert_called_with([65], [], 0, 0, False)
            input_source.close()
            api.register.assert_called_with(123, False)
            calls = callback.call_count
            input_source._deliver(5)
            self.assertEqual(callback.call_count, calls)
            input_source.close()
            sink.close.assert_called_once()
            show_keys.return_value = False
            self.assertTrue(input_source.start())
            input_source._deliver(5)
            callback.assert_called_with([None], [], 0, 0, False)
            input_source.close()
            self.assertFalse(input_source.active)

    def test_event_filter_routes_only_target_input_and_never_consumes(self):
        source = win.WindowsInput(Mock())
        source.active = True
        source._hwnd = 123
        source._deliver = Mock()
        msg = win.MSG(hwnd=123, message=win.WM_INPUT, lParam=42)
        self.assertEqual(source._native_event(b'windows_generic_MSG', C.addressof(msg)),
                         (False, 0))
        source._deliver.assert_called_once_with(42)
        source._deliver.reset_mock()
        msg.hwnd = 321
        self.assertEqual(source._native_event(b'windows_generic_MSG', C.addressof(msg)),
                         (False, 0))
        msg.hwnd = 123
        msg.message = 0x0111
        self.assertEqual(source._native_event(b'windows_generic_MSG', C.addressof(msg)),
                         (False, 0))
        self.assertEqual(source._native_event(b'xcb_generic_event_t', 0), (False, 0))
        self.assertEqual(source._native_event(b'windows_generic_MSG', 0), (False, 0))
        source.active = False
        msg.message = win.WM_INPUT
        self.assertEqual(source._native_event(b'windows_generic_MSG', C.addressof(msg)),
                         (False, 0))
        source._deliver.assert_not_called()

    def test_native_registration_failure_cleans_sink_and_can_retry(self):
        api, sink = Mock(), Mock(hwnd=123)
        source = win.WindowsInput(Mock())
        api.register.side_effect = [OSError('registration failed'), None, None, None]
        with patch.object(win, '_RawInputAPI', return_value=api), \
             patch.object(win, '_NativeSink', return_value=sink):
            self.assertFalse(source.start())
            self.assertFalse(source.active)
            self.assertEqual(source.last_error, 'registration failed')
            sink.close.assert_called_once()
            self.assertIsNone(source._hwnd)
            self.assertTrue(source.start())
            source.close()

    def test_unregister_failure_still_disables_input_and_destroys_sink(self):
        api, sink = Mock(), Mock(hwnd=123)
        source = win.WindowsInput(Mock())
        api.register.side_effect = [None, OSError('unregister failed')]
        with patch.object(win, '_RawInputAPI', return_value=api), \
             patch.object(win, '_NativeSink', return_value=sink):
            self.assertTrue(source.start())
            source.close()
            self.assertFalse(source.active)
            self.assertEqual(source.last_error, 'unregister failed')
            sink.close.assert_called_once()
            self.assertIsNone(source._api)



class TestWindowsNativeRegistration(unittest.TestCase):
    @unittest.skipUnless(sys.platform == 'win32', 'requires native Windows')
    def test_native_registration_and_removal(self):
        # Separate process forces Qt's Windows platform even when the main
        # test suite uses offscreen. Verify the OS actually registered both
        # device classes to our hidden HWND, and removed them on hide/resume.
        script = """
import ctypes as C
from PySide6.QtWidgets import QApplication
import input_windows as win

app = QApplication([])
assert app.platformName() == 'windows', app.platformName()
user32 = C.WinDLL('user32', use_last_error=True)
get_registered = user32.GetRegisteredRawInputDevices
get_registered.argtypes = [C.POINTER(win.RAWINPUTDEVICE), C.POINTER(win.UINT), win.UINT]
get_registered.restype = win.UINT

def registered():
    count = win.UINT()
    item_size = C.sizeof(win.RAWINPUTDEVICE)
    assert get_registered(None, C.byref(count), item_size) == 0
    devices = (win.RAWINPUTDEVICE * count.value)()
    if count.value:
        received = get_registered(devices, C.byref(count), item_size)
        assert received == count.value, C.get_last_error()
    return {(d.usUsagePage, d.usUsage): (d.dwFlags, d.hwndTarget) for d in devices}

source = win.WindowsInput(lambda *args: None)
for _ in range(2):
    assert source.start(), source.last_error
    assert source.active
    assert user32.IsWindow(C.c_void_p(source._hwnd))
    assert not user32.IsWindowVisible(C.c_void_p(source._hwnd))
    devices = registered()
    for usage in (2, 6):
        assert devices[(1, usage)] == (win.RIDEV_INPUTSINK, source._hwnd), devices
    hwnd = source._hwnd
    source.close()
    assert not source.last_error, source.last_error
    assert not source.active
    assert not user32.IsWindow(C.c_void_p(hwnd))
    assert not any(key in registered() for key in [(1, 2), (1, 6)])
"""
        env = dict(os.environ, QT_QPA_PLATFORM='windows')
        completed = subprocess.run([sys.executable, '-c', script], env=env,
                                   text=True, capture_output=True, timeout=30)
        self.assertEqual(completed.returncode, 0, completed.stdout + completed.stderr)



if __name__ == '__main__':
    unittest.main()
