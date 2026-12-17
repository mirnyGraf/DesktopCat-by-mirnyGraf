import unittest

try:
    from PySide6.QtCore import QSettings
    import settings as app_settings
    HAVE_QT = True
except Exception:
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
                    'pos_x', 'pos_y', 'scale', 'opacity', 'top'):
            self.assertIn(key, app_settings.DEFAULTS)
            self.assertIn(key, app_settings.DEFAULTS)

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
                if FakeSettings.fail:
                    raise OSError('AccessError')
                FakeSettings.saved = dict(self.store)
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
            with self.assertRaises(Exception):
                prefs.save(values)
            fake.fail = False
            prefs.save(values)
            self.assertEqual(fake.saved.get('style'), 'anime')
        finally:
            app_settings.QSettings = orig

if __name__ == '__main__':
    unittest.main()
