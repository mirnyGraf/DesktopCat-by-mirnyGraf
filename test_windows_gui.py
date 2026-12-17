"""Opt-in native Windows acceptance checks.

These require a real Windows Qt platform and WebEngine, not a Linux/offscreen
emulation. Run on a disposable desktop with DESKTOPCAT_GUI_TESTS=1.
"""
import json
import os
import sys
import time
import unittest
import uuid
from argparse import Namespace
from unittest.mock import patch

NATIVE_GUI = sys.platform == 'win32' and os.environ.get('DESKTOPCAT_GUI_TESTS') == '1'
if NATIVE_GUI:
    from shiboken6 import isValid
    from PySide6.QtCore import QEvent, QPoint, QPointF, QSettings, QTimer, Qt
    from PySide6.QtGui import QMouseEvent
    from PySide6.QtTest import QTest
    from PySide6.QtWidgets import QApplication, QSystemTrayIcon
    from app import ClipCat, rss_mib
    from settings import DEFAULTS, CHOICES, Preferences, SettingsDialog
    import settings


@unittest.skipUnless(NATIVE_GUI, 'native Windows GUI suite is opt-in (DESKTOPCAT_GUI_TESTS=1)')
class WindowsGuiAcceptance(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.app = QApplication.instance() or QApplication([])
        cls.app.setQuitOnLastWindowClosed(False)
        if cls.app.platformName().lower() != 'windows':
            raise RuntimeError('GUI acceptance requires QT_QPA_PLATFORM=windows')

    def setUp(self):
        # Exercise real native QSettings in an isolated namespace, not the
        # user's DesktopCat settings (especially important for key privacy).
        self.test_org = 'DesktopCatAcceptance'
        self.test_app = uuid.uuid4().hex
        original_qsettings = QSettings

        def test_settings(*args, **kwargs):
            return original_qsettings(QSettings.Format.NativeFormat,
                                      QSettings.Scope.UserScope,
                                      self.test_org, self.test_app)

        test_settings.Status = QSettings.Status
        self.settings_patch = patch.object(settings, 'QSettings', test_settings)
        self.settings_patch.start()
        self.addCleanup(self.settings_patch.stop)
        self.addCleanup(self.clear_settings)
        self.cat = None
        self.addCleanup(self.close_cat)

    def clear_settings(self):
        store = QSettings(QSettings.Format.NativeFormat, QSettings.Scope.UserScope,
                          self.test_org, self.test_app)
        store.clear()
        store.sync()

    def close_cat(self):
        if self.cat is not None:
            self.cat.tray.hide()
            self.cat.close()
            self.cat.deleteLater()
            self.cat = None
            self.app.processEvents()
            QTest.qWait(50)

    def wait_for(self, pred, description, timeout=12.0):
        deadline = time.monotonic() + timeout
        while not pred():
            if time.monotonic() >= deadline:
                self.fail(f'Timed out waiting for {description}')
            self.app.processEvents()
            QTest.qWait(20)

    def start_cat(self, renderer='web', global_input=False):
        self.cat = ClipCat(Namespace(
            renderer=renderer, evdev=False, input_device=[],
            demo=not global_input, global_input=global_input, monitor=None,
            show_keys=None, mute=True, settings=False, stats=False,
            benchmark=False, seconds=1, smoke_test=False,
        ))
        self.cat.show()
        self.wait_for(self.cat.isVisible, 'visible DesktopCat')
        if renderer == 'web':
            self.wait_for(lambda: self.cat.web is None or self.cat.web.loaded,
                          'WebEngine initial load')
            self.assertIsNotNone(self.cat.web, 'native Canvas fell back unexpectedly')
            self.assertEqual(self.cat.args.renderer, 'web')
        return self.cat

    def js(self, expression):
        cat = self.cat
        self.assertIsNotNone(cat.web, 'Canvas renderer unavailable')
        result = []
        cat.web.view.page().runJavaScript(
            'JSON.stringify((()=>{' + expression + '})())',
            result.append,
        )
        self.wait_for(lambda: bool(result), 'JavaScript callback', timeout=8)
        self.assertIsInstance(result[0], str, 'JavaScript execution returned no JSON')
        return json.loads(result[0])

    def snapshot(self):
        return self.js("""
            PetStage.setActive(false);
            S.time=1; PetStage.redraw();
            const ctx=canvas.getContext('2d');
            const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
            let opaque=0,clear=0,hash=2166136261;
            for(let i=0;i<data.length;i+=4){
                if(data[i+3])opaque++; else clear++;
                for(let j=0;j<4;j++)hash=Math.imul(hash^data[i+j],16777619);
            }
            return {opaque,clear,hash:hash>>>0,style:S.style,ready:window.__petReady,
                    failed:!!window.__petFailed,w:canvas.width,h:canvas.height,
                    theme:{...CatTheme.state},fps:S.fps};
        """)

    def apply_choice(self, key, value):
        self.cat.prefs.values[key] = value
        self.cat.apply_settings()
        # Qt geometry and queued JavaScript settings both need to settle.
        QTest.qWait(50)
        return self.snapshot()

    def test_native_canvas_pixels_and_all_appearance_choices(self):
        cat = self.start_cat()
        self.assertTrue(cat.testAttribute(Qt.WidgetAttribute.WA_TranslucentBackground))
        self.assertEqual(cat.web.view.page().backgroundColor().alpha(), 0)
        base = self.snapshot()
        self.assertTrue(base['ready'])
        self.assertFalse(base['failed'])
        self.assertGreater(base['clear'], 100)
        self.assertGreater(base['opaque'], 100)
        # Compare actual pixels, not just selected-value strings. Render the
        # same pose per choice and restore the original state between variants.
        # Cover each option in a fixed backdrop (no expensive Cartesian product).
        pixel_checks = {'coat': 'black', 'eyes': 'green', 'keyboard': 'mint',
                        'mouse_color': 'rose', 'accessory': 'bow', 'prop': 'tree'}
        for style in CHOICES['style'].values():
            style_frame = self.apply_choice('style', style)
            self.assertEqual(style_frame['style'], style)
            self.assertGreater(style_frame['opaque'], 100)
            self.assertGreater(style_frame['clear'], 100)
            if style != DEFAULTS['style']:
                self.assertNotEqual(base['hash'], style_frame['hash'])
            for key, choices in CHOICES.items():
                if key == 'style':
                    continue
                default_frame = self.apply_choice(key, DEFAULTS[key])
                for value in choices.values():
                    with self.subTest(style=style, setting=key, value=value):
                        changed = self.apply_choice(key, value)
                        self.assertFalse(changed['failed'])
                        theme_key = 'mouse' if key == 'mouse_color' else key
                        self.assertEqual(changed['theme'][theme_key], value)
                        self.assertGreater(changed['opaque'], 100)
                        self.assertGreater(changed['clear'], 100)
                        # Some presets legitimately share identical colors.
                        # Probe a representative visibly distinct option for
                        # each family, rather than assuming every pair differs.
                        if value == pixel_checks[key]:
                            self.assertNotEqual(changed['hash'], default_frame['hash'])
                self.apply_choice(key, DEFAULTS[key])

    def test_settings_dialog_persistence_profiles_and_geometry(self):
        cat = self.start_cat()
        dialog = SettingsDialog(cat)
        self.addCleanup(lambda: dialog.deleteLater() if isValid(dialog) else None)
        selections = {'style': 'anime', 'coat': 'black', 'eyes': 'green',
                      'keyboard': 'mint', 'mouse_color': 'rose',
                      'accessory': 'bow', 'prop': 'tree'}
        for key, value in selections.items():
            dialog.fields[key].setCurrentIndex(list(CHOICES[key].values()).index(value))
        dialog.fields['scale'].setValue(150)
        dialog.fields['opacity'].setValue(70)
        dialog.fields['volume'].setValue(23)
        dialog.fields['mute'].setChecked(True)
        dialog.fields['top'].setChecked(False)
        dialog.fields['profile'].setCurrentText('Eco')
        dialog.fields['margin'].setValue(12)
        dialog.accept()
        actual = Preferences().values
        for key, expected in {**selections, 'scale': 150, 'opacity': 70, 'volume': 23,
                              'mute': True, 'top': False, 'profile': 'Eco',
                              'margin': 12, 'show_keys': False}.items():
            self.assertEqual(actual[key], expected, key)
        self.assertAlmostEqual(cat.windowOpacity(), 0.7, delta=.01)
        self.assertFalse(cat.windowFlags() & Qt.WindowType.WindowStaysOnTopHint)
        if cat.sound:
            self.assertAlmostEqual(cat.sound.volume(), .23, delta=.01)
            self.assertFalse(cat.sound.isPlaying())
        self.assertEqual(self.snapshot()['fps'], 20)
        for profile, fps in [('Balanced', 30), ('Smooth', 40)]:
            self.assertEqual(self.apply_choice('profile', profile)['fps'], fps)
        self.assertTrue(cat.placement_area().contains(cat.geometry()))
        # Restore/clamp a stale position (e.g. disconnected monitor).
        cat.prefs.values.update(position_saved=True, pos_x=-100000, pos_y=-100000)
        cat.apply_settings()
        self.assertTrue(cat.placement_area().contains(cat.geometry()))
        self.close_cat()
        cat = self.start_cat()
        self.assertEqual(cat.prefs.values['style'], 'anime')
        self.assertEqual(cat.prefs.values['opacity'], 70)

    def test_private_typing_opt_in_and_hide_clears_state(self):
        cat = self.start_cat()
        self.assertFalse(cat.args.show_keys)
        self.snapshot()  # pause at a repeatable pose
        def private_state(label):
            cat.side = 0
            cat.press(label)
            return self.js("""
                S.time=S.start+.3; PetStage.redraw();
                return {bubbles:S.bubbles.length,hit:poseState(S.time).hit,
                        id:S.target.id,showKeys:S.showKeys,mode:S.mode};
            """)
        a, b = private_state('Q'), private_state('P')
        self.assertEqual(a, b)
        self.assertEqual(a['mode'], 'type')
        self.assertFalse(a['showKeys'])
        self.assertEqual(a['bubbles'], 0)
        self.assertIsNone(a['hit'])
        self.apply_choice('show_keys', True)
        cat.press('Q')
        shown = self.js('return {show:S.showKeys,bubbles:S.bubbles.map(b=>b.text)};')
        self.assertTrue(shown['show'])
        self.assertIn('Q', shown['bubbles'])
        self.apply_choice('show_keys', False)
        cleared = self.js('return {target:S.target,count:S.bubbles.length,show:S.showKeys};')
        self.assertEqual(cleared, {'target': None, 'count': 0, 'show': False})
        self.apply_choice('show_keys', True)
        cat.web.set_active(True)
        self.wait_for(lambda: self.js('return S.active;'), 'active Canvas before hide')
        cat.press('P')
        cat.hide()
        self.wait_for(lambda: not cat.isVisible(), 'hidden window')
        hidden = self.js('return {active:S.active,count:S.bubbles.length,target:S.target,f:S.frames};')
        self.assertFalse(hidden['active'])
        self.assertIsNone(hidden['target'])
        self.assertEqual(hidden['count'], 0)
        QTest.qWait(300)
        self.assertEqual(self.js('return S.frames;'), hidden['f'])
        cat.press('Z')
        self.assertEqual(self.js('return S.bubbles.length;'), 0)
        cat.show()
        self.wait_for(cat.isVisible, 're-shown window')
        self.wait_for(lambda: self.js('return S.active;'), 'resumed Canvas')
        self.wait_for(lambda: self.js('return S.frames;') > hidden['f'], 'new frames')

    def mouse_event(self, cat, kind, local, global_pos, button, buttons):
        QApplication.sendEvent(cat, QMouseEvent(
            kind, QPointF(local), QPointF(global_pos),
            button, buttons, Qt.KeyboardModifier.NoModifier))

    def test_click_pet_drag_gaze_and_mouse(self):
        cat = self.start_cat()
        self.snapshot()
        local = QPoint(round(280*cat.stage_scale), round(140*cat.stage_scale))
        g = cat.mapToGlobal(local)
        self.assertTrue(cat.hit_cat(g))
        left, none = Qt.MouseButton.LeftButton, Qt.MouseButton.NoButton
        self.mouse_event(cat, QEvent.Type.MouseButtonPress, local, g, left, left)
        self.mouse_event(cat, QEvent.Type.MouseButtonRelease, local, g, left, none)
        self.assertTrue(self.js('return S.petUntil>S.time;'))
        self.js('S.petUntil=-100; return true;')
        cat.pet_end = -100.
        cat.mouse_action('L')
        self.assertTrue(self.js('return S.mouseHeld;'))
        cat.web.set_gaze(4, -4)
        self.assertEqual(self.js('return S.gaze;'), [2, -2])
        old = cat.pos()
        delta = QPoint(-36, -22)
        self.mouse_event(cat, QEvent.Type.MouseButtonPress, local, g, left, left)
        self.mouse_event(cat, QEvent.Type.MouseMove, local+delta, g+delta, none, left)
        self.mouse_event(cat, QEvent.Type.MouseButtonRelease, local, g+delta, left, none)
        self.assertNotEqual(cat.pos(), old)
        self.assertTrue(cat.prefs.values['position_saved'])
        saved = Preferences().values
        self.assertEqual((saved['pos_x'], saved['pos_y']), (cat.x(), cat.y()))

    def test_tray_and_topmost(self):
        cat = self.start_cat()
        if not QSystemTrayIcon.isSystemTrayAvailable():
            self.skipTest('Windows desktop has no system tray; repeat on interactive desktop')
        self.assertTrue(cat.tray.isVisible())
        self.assertTrue(cat.windowFlags() & Qt.WindowType.WindowStaysOnTopHint)
        self.assertFalse(cat.tray.icon().isNull())
        actions = cat.tray.contextMenu().actions()
        action = next(a for a in actions if a.text() == 'Показать / скрыть')
        action.trigger()
        self.assertFalse(cat.isVisible())
        action.trigger()
        self.assertTrue(cat.isVisible())

    def test_windows_raw_input_registration_obeys_privacy_lifecycle(self):
        cat = self.start_cat()
        self.assertFalse(cat.global_action.isChecked())
        self.assertIsNone(cat.windows_input)
        cat.global_action.setChecked(True)
        backend = cat.windows_input
        self.assertIsNotNone(backend)
        self.assertTrue(backend.active, backend.last_error)
        self.assertFalse(cat.args.show_keys)
        self.assertTrue(cat.windowFlags() & Qt.WindowType.WindowDoesNotAcceptFocus)
        cat.hide()
        self.assertFalse(backend.active)
        cat.show()
        self.assertTrue(backend.active, backend.last_error)
        observations = []

        def observe_settings():
            dialog = self.app.activeModalWidget()
            observations.append(backend.active)
            if dialog is not None:
                dialog.reject()
            else:
                # Avoid leaving a modal dialog waiting indefinitely.
                for widget in self.app.topLevelWidgets():
                    if isinstance(widget, SettingsDialog):
                        widget.reject()

        QTimer.singleShot(100, observe_settings)
        cat.open_settings()
        self.assertEqual(observations, [False])
        self.assertTrue(backend.active, backend.last_error)
        cat.global_action.setChecked(False)
        self.assertFalse(backend.active)
        self.assertFalse(cat.windowFlags() & Qt.WindowType.WindowDoesNotAcceptFocus)
        self.close_cat()
        self.assertFalse(backend.active)
        # Consent to global input is not persisted.
        cat = self.start_cat()
        self.assertFalse(cat.global_action.isChecked())
        self.assertIsNone(cat.windows_input)

    def test_actual_second_monitor_placement_when_available(self):
        screens = self.app.screens()
        if len(screens) < 2:
            self.skipTest('only one actual Windows monitor; repeat on multi-monitor desktop')
        cat = self.start_cat()
        for index, screen in enumerate(screens):
            cat.prefs.values.update(monitor=index, position_saved=False, scale=200)
            cat.apply_settings()
            self.assertTrue(screen.availableGeometry().contains(cat.geometry()), screen.name())
            cat.prefs.values.update(position_saved=True, pos_x=cat.x(), pos_y=cat.y())
            cat.prefs.save()
            cat.apply_settings()
            self.assertTrue(screen.availableGeometry().contains(cat.geometry()), screen.name())

    def test_renderer_failure_recovers_to_raster(self):
        cat = self.start_cat()
        stage = cat.web
        stage._fail('acceptance: simulated renderer failure')
        self.wait_for(lambda: cat.web is None, 'raster recovery')
        self.assertEqual(cat.args.renderer, 'raster')
        self.assertIsNotNone(cat.player)
        self.assertTrue(cat.isVisible())
        self.assertTrue(stage._closed)
        # The timer belongs to the deleted WebEngine view. Destruction or a
        # stopped, still-valid timer both satisfy the shutdown contract.
        self.assertTrue(not isValid(stage.frames_timer) or not stage.frames_timer.isActive())
        cat.press('Q')
        self.assertEqual(cat.bridge.key, {})
        self.assertTrue(cat.bridge.clip['name'])
        self.assertGreater(rss_mib(), 0)


if __name__ == '__main__':
    unittest.main()
