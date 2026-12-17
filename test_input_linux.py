import unittest
import sys
from types import SimpleNamespace
from unittest.mock import patch

if sys.platform == "linux":
    from input_linux import LinuxInput


@unittest.skipUnless(sys.platform == "linux", "Linux evdev only")
class TestDeviceSelection(unittest.TestCase):
    def test_scan_opens_only_selected_devices(self):
        selected = '/dev/input/by-id/selected-event-kbd'
        state = SimpleNamespace(paths=(selected,), devices={})
        with patch('input_linux.InputDevice', side_effect=PermissionError) as open_device:
            LinuxInput.scan(state)
            open_device.assert_called_once_with(selected)
        self.assertEqual(state.devices, {})

    def test_scan_does_not_open_any_device_without_a_selection(self):
        state = SimpleNamespace(paths=(), devices={})
        with patch('input_linux.InputDevice') as open_device:
            LinuxInput.scan(state)
            open_device.assert_not_called()
