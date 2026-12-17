"""Standalone transparent Qt Quick window (loaded only in GPU mode)."""
from pathlib import Path
from PySide6.QtCore import QUrl
from PySide6.QtGui import QColor,QSurfaceFormat
from PySide6.QtWidgets import QApplication
from PySide6.QtQuick import QQuickView,QQuickWindow

QQuickWindow.setDefaultAlphaBuffer(True)
class QuickView(QQuickView):
    def __init__(self,owner):
        super().__init__();self.owner=owner;self.setColor(QColor(0,0,0,0));fmt=QSurfaceFormat();fmt.setAlphaBufferSize(8);self.setFormat(fmt)
        self.setResizeMode(QQuickView.ResizeMode.SizeRootObjectToView)
        self.rootContext().setContextProperty('bridge',owner.bridge)
        self.setSource(QUrl.fromLocalFile(str(Path(__file__).with_name('Scene.qml'))))
        if self.status()!=QQuickView.Status.Ready:raise RuntimeError('; '.join(e.toString() for e in self.errors()))
    def mousePressEvent(self,e):self.owner.mousePressEvent(e)
    def mouseMoveEvent(self,e):self.owner.mouseMoveEvent(e)
    def mouseReleaseEvent(self,e):self.owner.mouseReleaseEvent(e)
    def keyPressEvent(self,e):self.owner.keyPressEvent(e)
    def closeEvent(self,e):
        e.accept();QApplication.instance().quit()

