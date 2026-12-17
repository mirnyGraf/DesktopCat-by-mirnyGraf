"""Shared clip assets, event-driven raster and standalone Quick renderers."""
import json,time,math
from pathlib import Path
from collections import OrderedDict
from PySide6.QtCore import QObject, Signal, Slot, Property, QTimer, QRectF, Qt, QUrl
from PySide6.QtGui import QPixmap,QPainter,QColor,QFont
ROOT=Path(__file__).with_name('clips')
SKINS={'Чёрный':'black','Серый':'gray','Рыжий':'ginger','Белый':'white','Шоколадный':'chocolate'}
class Bridge(QObject):
    clipChanged=Signal(); gazeChanged=Signal(); keyChanged=Signal(); buttonChanged=Signal(); finished=Signal(); cleared=Signal()
    def __init__(self):
        super().__init__();self.c={};self.g=[0.,0.];self.k={};self.b='';self.serial=0
    @Property('QVariantMap',notify=clipChanged)
    def clip(self):return self.c
    @Property('QVariantList',notify=gazeChanged)
    def gaze(self):return self.g
    @Property('QVariantMap',notify=keyChanged)
    def key(self):return self.k
    @Property(str,notify=buttonChanged)
    def button(self):return self.b
    def set_clip(self,c):self.c=c;self.clipChanged.emit()
    def set_gaze(self,x,y):
        if self.g!=[x,y]:self.g=[x,y];self.gazeChanged.emit()
    def set_key(self,label,rects):
        self.serial+=1;self.k=dict(label=label,rects=rects,serial=self.serial);self.keyChanged.emit()
    def set_button(self,b):self.b=b;self.buttonChanged.emit()
    def clear(self):
        self.k={};self.b='';self.cleared.emit()
    @Slot()
    def done(self):self.finished.emit()

class RasterPlayer:
    def __init__(self,cat,bridge):
        self.cat=cat;self.bridge=bridge;self.index=0;self.begin=0;self.labels=[];self.button_at=0;self.cache=OrderedDict();self.frames=0
        self.timer=QTimer(cat);self.timer.timeout.connect(self.step)
        bridge.clipChanged.connect(self.start);bridge.gazeChanged.connect(cat.update);bridge.keyChanged.connect(self.key);bridge.buttonChanged.connect(self.button);bridge.cleared.connect(self.clear)
    def pix(self,url):
        if url not in self.cache:
            self.cache[url]=QPixmap(url); 
            while len(self.cache)>6:self.cache.popitem(last=False)
        self.cache.move_to_end(url);return self.cache[url]
    def start(self):
        self.index=0;self.begin=time.monotonic();self.cat.update();self.timer.stop();self.arm()
    def key(self):
        k=self.bridge.k;self.labels.append((time.monotonic(),k));self.labels=self.labels[-8:];self.cat.update();self.arm()
    def button(self):self.button_at=time.monotonic();self.cat.update();self.arm()
    def arm(self):
        if self.cat.isVisible():
            interval=self.bridge.c.get('interval',42)
            if not self.timer.isActive() or self.timer.interval()!=interval:self.timer.start(interval)
    def step(self):
        now=time.monotonic();c=self.bridge.c
        if not c:return
        self.labels=[(t,k) for t,k in self.labels if now-t<1.2]
        if len(c['frames'])>1:
            idx=int((now-self.begin)*1000/c['interval'])
            if idx>=len(c['frames']):self.bridge.done();return
            self.index=idx
        self.cat.update()
        if len(c['frames'])==1 and not self.labels and now-self.button_at>.23:self.timer.stop()
    def clear(self):self.labels.clear();self.button_at=0;self.cat.update()
    def stop(self):self.timer.stop();self.clear();self.cache.clear()
    def paint(self):
        c=self.bridge.c
        if not c:return
        self.frames+=1;p=QPainter(self.cat);p.setRenderHint(QPainter.RenderHint.SmoothPixmapTransform);p.scale(self.cat.scale,self.cat.scale)
        def draw(name,x,y,w,h):p.drawPixmap(QRectF(x,y,w,h),self.pix(str(ROOT/(name+'.png'))),QRectF(0,0,w,h))
        draw('keyboard',75,251,250,54);draw('mouse',43,251,45,50)
        now=time.monotonic();p.setPen(Qt.PenStyle.NoPen)
        if self.labels and now-self.labels[-1][0]<.20:
            p.setBrush(QColor('#80e7b749'))
            for r in self.labels[-1][1]['rects']:p.drawRoundedRect(QRectF(*r,5.6),.8,.8)
        if now-self.button_at<.23:
            b=self.bridge.b;p.setBrush(QColor('#e5b64a'))
            if b in ('L','R'):p.drawRoundedRect(QRectF(66 if b=='L' else 48,275,16,19),5,5)
            elif b:p.drawRoundedRect(QRectF(63,277,5,12),2,2)
        u,v,hx,hy,closed=c['frames'][min(self.index,len(c['frames'])-1)]
        p.drawPixmap(QRectF(25,25,280,280),self.pix(c['path']),QRectF(u,v,280,280))
        if not closed:
            for x in (147,198):draw('pupil',x+hx+self.bridge.g[0],90+hy+self.bridge.g[1],12,23)
        if c['name']=='pet':
            draw('smile',166+hx,131+hy,26,10);p.setPen(QColor('#e8a4b8'));p.setFont(QFont('Sans Serif',12));p.drawText(QRectF(242,70,30,30),Qt.AlignmentFlag.AlignCenter,'♥')
        for i,(t,k) in enumerate(self.labels):
            age=now-t
            if age>=1.2 or not k['label']:continue
            p.setOpacity(1-age/1.2);r=QRectF(91+i*25,245-age*85,24,22);p.setPen(Qt.PenStyle.NoPen);p.setBrush(QColor('#f3f4ed'));p.drawRoundedRect(r,4,4);p.setPen(QColor('#222222'));p.setFont(QFont('Sans Serif',10,QFont.Weight.Bold));p.drawText(r,Qt.AlignmentFlag.AlignCenter,k['label'])
        p.end()
