"""Transparent Qt WebEngine view that hosts the interactive Canvas pet."""
import json
from pathlib import Path
from PySide6.QtCore import Qt, QUrl, QTimer
from PySide6.QtGui import QColor
from PySide6.QtWebEngineWidgets import QWebEngineView
from PySide6.QtWebEngineCore import QWebEngineSettings

WEB_DIR = Path(__file__).with_name('web')
REQUIRED_FILES = ('pet.html','stage.js','theme.js','accessories.js','props.js','ink.js','pixel.js','anime.js')

class WebStage:
    def __init__(self, owner):
        missing = [name for name in REQUIRED_FILES if not (WEB_DIR / name).is_file()]
        if missing:
            raise FileNotFoundError('Не найдены файлы Canvas-сцены: ' + ', '.join(missing))
        self.owner = owner
        self.frames = 0
        self._failed = False
        self._last_gaze = None
        self.view = QWebEngineView(owner)
        self.view.setContextMenuPolicy(Qt.ContextMenuPolicy.NoContextMenu)
        self.view.setAttribute(Qt.WidgetAttribute.WA_TranslucentBackground, True)
        self.view.setAttribute(Qt.WidgetAttribute.WA_TransparentForMouseEvents, True)
        self.view.setStyleSheet('background: transparent;')
        page = self.view.page()
        page.setBackgroundColor(QColor(0, 0, 0, 0))
        try:
            settings = self.view.settings()
            settings.setAttribute(QWebEngineSettings.WebAttribute.LocalContentCanAccessFileUrls, True)
            settings.setAttribute(QWebEngineSettings.WebAttribute.JavascriptEnabled, True)
        except Exception:
            pass
        self.loaded = False
        self.queue = []
        self.frames_timer = QTimer(self.view)
        self.frames_timer.timeout.connect(self._poll_frames)
        self.view.loadFinished.connect(self._loaded)
        self.view.load(QUrl.fromLocalFile(str(WEB_DIR / 'pet.html')))
        self.frames_timer.start(500)

    def _loaded(self, ok):
        if not ok:
            if not self._failed:
                self._failed = True
                self.queue.clear()
                self.frames_timer.stop()
                if hasattr(self.owner, 'web_failed'):
                    self.owner.web_failed('ошибка загрузки web/pet.html')
            return
        self.loaded = True
        pending, self.queue = self.queue, []
        for script in pending:
            self.view.page().runJavaScript(script)

    def _poll_frames(self):
        if not self.loaded or self._failed:
            return
        self.view.page().runJavaScript("window.PetStage?PetStage.getFrames():0", self._got_frames)

    def _got_frames(self, value):
        try:
            self.frames = int(value)
        except Exception:
            pass

    def call(self, method, *args):
        script = "window.PetStage && window.PetStage.%s(%s);" % (
            method, ",".join(json.dumps(a, ensure_ascii=False) for a in args))
        if self.loaded:
            self.view.page().runJavaScript(script)
        else:
            self.queue.append(script)

    def _config(self):
        v = self.owner.prefs.values
        return {
            'style': v['style'], 'coat': v['coat'], 'eyes': v['eyes'],
            'keyboard': v['keyboard'], 'mouseColor': v['mouse_color'],
            'accessory': v['accessory'], 'prop': v['prop'],
            'showKeys': bool(v['show_keys']), 'profile': v['profile'],
        }

    def apply_settings(self):
        self.call('applySettings', self._config())

    def set_geometry(self, width, height):
        self.view.setGeometry(0, 0, width, height)

    def press(self, label, side):
        self.call('press', str(label), side)

    def mouse(self, button):
        self.call('mouse', str(button or 'L'))

    def mouse_activity(self):
        self.call('mouseActivity')

    def pet(self):
        self.call('pet')

    def set_gaze(self, x, y):
        value = (round(x * 0.5, 2), round(y * 0.5, 2))
        if value == self._last_gaze:
            return
        self._last_gaze = value
        self.call('setGaze', value[0], value[1])

    def set_active(self, value):
        self.call('setActive', bool(value))

    def shutdown(self):
        self.view.stop()
        self.view.deleteLater()
