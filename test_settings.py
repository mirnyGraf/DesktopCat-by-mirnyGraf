import unittest
from types import SimpleNamespace
from unittest.mock import Mock, patch

try:
    from PySide6.QtCore import QRect, QSettings
    from cat import Cat
    import settings as app_settings
    HAVE_QT = True
except ImportError:
    HAVE_QT = False

@unittest.skipUnless(HAVE_QT, 'PySide6 is not installed')
class TestSettingsLogic(unittest.TestCase):
    def test_choices_cover_defaults_and_are_unique(self):
        for key, choices in app_settings.CHOICES.items():
            self.assertIn(app_settings.DEFAULTS[key], choices.values(), key)
            self.assertEqual(len(set(choices.values())), len(choices.values()), key)
            self.assertEqual(len(set(choices.keys())), len(choices.keys()), key)

    def test_defaults_have_position_and_reserved_keys(self):
        for key in ('style', 'coat', 'eyes', 'keyboard', 'mouse_color', 'accessory', 'prop',
                     'pos_x', 'pos_y', 'position_saved', 'scale', 'opacity', 'top'):
            self.assertIn(key, app_settings.DEFAULTS)

    def test_existing_position_with_negative_coordinates_is_migrated(self):
        stored = dict(pos_x=-400, pos_y=-1)
        store = Mock()
        store.contains.side_effect = stored.__contains__
        store.value.side_effect = lambda key, default, **kwargs: stored.get(key, default)
        with patch.object(app_settings, 'QSettings', return_value=store):
            prefs = app_settings.Preferences()
        self.assertTrue(prefs.values['position_saved'])
        cat = SimpleNamespace(prefs=prefs, width=lambda: 300, height=lambda: 200, move=Mock())
        Cat.place_window(cat, QRect(-800, -600, 800, 600))
        cat.move.assert_called_once_with(-400, -200)

    def test_save_error_is_reported_and_retry_works(self):
        orig = app_settings.QSettings
        class FakeSettings:
            Status = QSettings.Status
            fail = True
            saved = {}
            def __init__(self, *args, **kwargs):
                self.store = {}
            def setValue(self, key, value):
                self.store[key] = value
            def sync(self):
                if not FakeSettings.fail:
                    FakeSettings.saved.update(self.store)
            def status(self):
                return QSettings.Status.NoError if not FakeSettings.fail else QSettings.Status.AccessError
            def contains(self, key):
                return False
            def value(self, key, default=None, type=None):
                return default
        fake = FakeSettings
        fake.fail = True
        def factory(*a, **k):
            return fake(*a, **k)
        factory.Status = QSettings.Status
        app_settings.QSettings = factory
        try:
            prefs = app_settings.Preferences.__new__(app_settings.Preferences)
            prefs.values = dict(app_settings.DEFAULTS)
            prefs.store = None
            values = dict(prefs.values)
            values['style'] = 'anime'
            with self.assertRaisesRegex(OSError, 'AccessError'):
                prefs.save(values)
            fake.fail = False
            prefs.save(values)
            self.assertEqual(fake.saved.get('style'), 'anime')
            prefs.save({'pos_x': -400, 'pos_y': 20, 'position_saved': True})
            self.assertEqual(fake.saved['pos_x'], -400)
            self.assertEqual(fake.saved['style'], 'anime')
        finally:
            app_settings.QSettings = orig

if __name__ == '__main__':
    unittest.main()
