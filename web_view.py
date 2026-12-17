"""Transparent Qt WebEngine view that hosts the interactive Canvas pet."""
import json
from pathlib import Path
from PySide6.QtCore import Qt, QUrl, QTimer
from PySide6.QtGui import QColor
from PySide6.QtWebEngineWidgets import QWebEngineView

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
        self._closed = False
        self._last_gaze = None
        self.view = QWebEngineView(owner)
        self.view.setContextMenuPolicy(Qt.ContextMenuPolicy.NoContextMenu)
        self.view.setAttribute(Qt.WidgetAttribute.WA_TranslucentBackground, True)
        self.view.setAttribute(Qt.WidgetAttribute.WA_TransparentForMouseEvents, True)
        self.view.setStyleSheet('background: transparent;')
        page = self.view.page()
        page.setBackgroundColor(QColor(0, 0, 0, 0))
        self.loaded = False
        self.pending_state = {}
        self.health_pending = False
        self.startup_timer = QTimer(self.view)
        self.startup_timer.setSingleShot(True)
        self.startup_timer.timeout.connect(lambda: self._fail('Canvas-сцена не запустилась'))
        self.frames_timer = QTimer(self.view)
        self.frames_timer.timeout.connect(self._poll_frames)
        self.view.loadFinished.connect(self._loaded)
        page.renderProcessTerminated.connect(self._process_terminated)
        self.startup_timer.start(10000)
        self.view.load(QUrl.fromLocalFile(str(WEB_DIR / 'pet.html')))

    def _loaded(self, ok):
        if self._closed or self._failed:
            return
        if not ok:
            self._fail('ошибка загрузки web/pet.html')
            return
        self._poll_frames()

    def _process_terminated(self, status, code):
        self._fail(f'процесс Canvas завершился: {status}, код {code}')

    def _fail(self, reason):
        if self._closed or self._failed:
            return
        self._failed = True
        self.pending_state.clear()
        self.startup_timer.stop()
        self.frames_timer.stop()
        QTimer.singleShot(0, lambda: self.owner.web_failed(reason) if not self._closed else None)

    def _poll_frames(self):
        if self._closed or self._failed or self.health_pending:
            return
        self.health_pending = True
        self.sample_frames(self._got_frames)

    def sample_frames(self, callback):
        if self._closed or self._failed:
            return

        def checked(value):
            if self._closed or self._failed:
                return
            if not isinstance(value, (int, float)) or value < 1:
                self._fail('ошибка выполнения JavaScript сцены')
                return
            callback(int(value))

        self.view.page().runJavaScript(
            "window.__petReady && !window.__petFailed ? PetStage.getFrames() : -1",
            checked,
        )

    def _got_frames(self, value):
        self.health_pending = False
        self.frames = value
        if not self.loaded:
            self.loaded = True
            self.startup_timer.stop()
            for script in self.pending_state.values():
                self.view.page().runJavaScript(script)
            self.pending_state.clear()
            self.frames_timer.start(500)

    def call(self, method, *args):
        if self._closed or self._failed:
            return
        script = "window.PetStage && window.PetStage.%s(%s);" % (
            method, ",".join(json.dumps(a, ensure_ascii=False) for a in args))
        if self.loaded:
            self.view.page().runJavaScript(script)
        elif method in ('applySettings', 'setActive', 'setGaze'):
            self.pending_state[method] = script

    def _config(self):
        v = self.owner.prefs.values
        return {
            'style': v['style'], 'coat': v['coat'], 'eyes': v['eyes'],
            'keyboard': v['keyboard'], 'mouseColor': v['mouse_color'],
            'accessory': v['accessory'], 'prop': v['prop'],
            'showKeys': self.owner.args.show_keys, 'profile': v['profile'],
        }

    def apply_settings(self):
        self.call('applySettings', self._config())

    def set_geometry(self, width, height):
        self.view.setGeometry(0, 0, width, height)

    def press(self, label, side):
        self.call('press', label, side)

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
        if self._closed:
            return
        self._closed = True
        self.startup_timer.stop()
        self.frames_timer.stop()
        self.pending_state.clear()
        self.view.stop()
        self.view.deleteLater()
