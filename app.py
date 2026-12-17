"""Desktop Cat v1.1: input/settings reused; event-driven clip player."""
import argparse,json,random,time,sys
from pathlib import Path
from PySide6.QtCore import Qt,QTimer,QPoint
from PySide6.QtGui import QCursor
from PySide6.QtWidgets import QApplication,QWidget,QSystemTrayIcon
from cat import Cat,key_label
from player import Bridge,RasterPlayer,ROOT,SKINS
from engine import Actions,typing_clip
from settings import SettingsDialog

class ClipCat(Cat):
    def __init__(self,args):
        self.ready=False;self.view=None;self.player=None;self.web=None;self.shown=False;self.rendered=0;self.stage_scale=1.0
        renderer=args.renderer;args.renderer='raster';super().__init__(args);args.renderer=renderer
        self.timer.stop();self.setMouseTracking(True)
        self.bridge=Bridge();self.actions=Actions();self.bridge.finished.connect(self.finished)
        self.idle_timer=QTimer(self);self.idle_timer.setSingleShot(True);self.idle_timer.timeout.connect(self.idle_action)
        self.gaze_timer=QTimer(self);self.gaze_timer.setSingleShot(True);self.gaze_timer.timeout.connect(self.gaze_update)
        self.poll_timer=QTimer(self);self.poll_timer.timeout.connect(self.poll_input)
        self.stats_timer=QTimer(self);self.stats_timer.timeout.connect(self.stats)
        self.last_stats=time.monotonic();self.last_cpu=time.process_time();self.last_frames=0
        self.last_mouse_action=0;self.idle_count=0;self.clip_count=0;self.last_clip_count=0
        self.drag_start=None;self.drag_origin=None;self.dragging=False;self.drag_pet=False
        if renderer in ('auto','web'):
            try:
                from web_view import WebStage
                self.web=WebStage(self);args.renderer='web'
            except Exception as e:
                if not args.benchmark:print(f'Web renderer unavailable: {e}; using raster',flush=True)
                renderer='raster';args.renderer='raster'
        if renderer=='quick':
            try:
                from quick_view import QuickView
                self.view=QuickView(self);self.view.frameSwapped.connect(self.count_frame)
            except Exception as e:
                if args.benchmark:raise RuntimeError('Quick benchmark cannot run: '+str(e)) from e
                print(f'Quick unavailable: {e}; using raster',flush=True);self.view=None;args.renderer='raster'
        if self.web is None and self.view is None:self.player=RasterPlayer(self,self.bridge)
        self.ready=True;
        if args.benchmark:self.prefs.values.update(scale=100,opacity=100,profile='Balanced',mute=True,show_keys=True,coat='black',style='ink')
        self.apply_settings();self.play('idle');print('Renderer:',args.renderer,flush=True)
        if args.stats:self.stats_timer.start(5000)
    def count_frame(self):self.rendered+=1
    def open_settings(self):
        if getattr(self,'settings_open',False):return
        self.settings_open=True
        try:
            if self.web:self.web.set_active(False)
            SettingsDialog(self).exec()
        finally:
            self.settings_open=False
            if self.web:self.web.set_active(self.isVisible())
    def web_failed(self,reason=''):
        if not self.web or getattr(self,'web_failed_done',False):return
        self.web_failed_done=True
        print(f'Canvas unavailable: {reason}; using raster',flush=True)
        try:
            self.web.set_active(False);self.web.view.hide();self.web.shutdown()
        except Exception:pass
        self.web=None;self.view=None;self.args.renderer='raster'
        if self.player is None:self.player=RasterPlayer(self,self.bridge)
        self.ready=True
        self.apply_settings();self.play('idle')
        if self.shown:self.show()
        try:self.tray.showMessage('Desktop Cat','Canvas-сцена недоступна — включён резервный рендерер.',QSystemTrayIcon.MessageIcon.Warning,5000)
        except Exception:pass
    def isVisible(self):return self.shown if getattr(self,'view',None) is not None else super().isVisible()
    def mapFromGlobal(self,pos):
        if self.view is not None:return pos-self.view.position()
        return super().mapFromGlobal(pos)
    def hit_cat(self,pos):
        if not self.web:return super().hit_cat(pos)
        q=self.mapFromGlobal(pos);x=q.x()/self.stage_scale;y=q.y()/self.stage_scale
        return ((x-280)/115)**2+((y-140)/105)**2<1 or ((x-280)/108)**2+((y-215)/68)**2<1
    def show(self):
        if not self.ready:return super().show()
        self.shown=True
        if self.web:
            super().show();self.web.view.show();self.web.set_active(True)
            if self.linux_input and not self.linux_input.scan_timer.isActive():self.linux_input.scan();self.linux_input.scan_timer.start(3000)
            if self.display:self.poll_timer.start(50)
            return
        if self.view:
            self.sync_view();self.view.show();self.input_shape(self.view.winId())
        else:super().show()
        if self.linux_input and not self.linux_input.scan_timer.isActive():self.linux_input.scan();self.linux_input.scan_timer.start(3000)
        self.actions.reset();self.play('idle');self.schedule_idle()
        if self.display:self.poll_timer.start(50)
    def hide(self):
        if not self.ready:return super().hide()
        self.shown=False;self.idle_timer.stop();self.gaze_timer.stop();self.poll_timer.stop()
        if self.linux_input:self.linux_input.close()
        if self.web:
            self.web.set_active(False);self.web.view.hide();super().hide();return
        self.actions.reset();self.bridge.clear();self.play('idle')
        if self.player:self.player.stop()
        if self.view:
            self.view.hide();self.view.releaseResources()
        else:super().hide()
    def showEvent(self,e):
        QWidget.showEvent(self,e)
        if self.ready:self.input_shape(self.winId())
    def input_shape(self,wid):
        if self.args.demo or self.args.benchmark:return
        try:
            from Xlib import display,X
            from Xlib.ext import shape
            logical=[(105,25,350,250),(80,235,355,80),(30,245,80,65),(390,210,120,100)] if self.web else [(110,34,135,125),(100,159,165,96)]
            factor=self.stage_scale if self.web else self.scale
            d=display.Display();w=d.create_resource_object('window',int(wid));w.shape_rectangles(shape.SO.Set,shape.SK.Input,X.Unsorted,0,0,[tuple(round(n*factor) for n in r) for r in logical]);d.sync();d.close()
        except Exception as e:print('Input shape:',e,flush=True)
    def sync_view(self):
        if not self.view:return
        flags=Qt.WindowType.FramelessWindowHint|Qt.WindowType.Tool
        if self.prefs.values['top']:flags|=Qt.WindowType.WindowStaysOnTopHint
        if not self.args.demo:flags|=Qt.WindowType.WindowDoesNotAcceptFocus
        self.view.setFlags(flags);self.view.resize(self.size());self.view.setPosition(self.pos());self.view.setOpacity(self.prefs.values['opacity']/100)
    def apply_settings(self):
        super().apply_settings()
        if not self.ready:return
        if self.web:
            v=self.prefs.values
            area=QApplication.screens()[min(max(v['monitor'],0),len(QApplication.screens())-1)].availableGeometry()
            self.stage_scale=self.scale*(440/560)
            w=round(560*self.stage_scale);h=round(386*self.stage_scale)
            max_w=max(160,area.width()-20);max_h=max(110,area.height()-20)
            fit=min(1.0,max_w/w,max_h/h)
            if fit<1:
                self.stage_scale*=fit;w=round(560*self.stage_scale);h=round(386*self.stage_scale)
            self.resize(w,h)
            px,py=v.get('pos_x',-1),v.get('pos_y',-1)
            if px>=0 and py>=0:
                x=max(area.left(),min(area.right()-w+1,px));y=max(area.top(),min(area.bottom()-h+1,py))
            else:
                x=area.right()-w-v['margin'];y=area.bottom()-h-v['margin']
            self.move(x,y)
            self.web.set_geometry(w,h);self.web.apply_settings()
            if self.shown:self.web.view.show()
            self.input_shape(self.winId())
            return
        coat_to_clip={'ginger':'ginger','gray':'gray','cream':'white','tortie':'ginger','black':'black','white':'white'}
        legacy=coat_to_clip.get(self.prefs.values.get('coat'),'black')
        self.meta=json.loads((ROOT/legacy/'clips.json').read_text());self.skin=legacy
        if self.player:self.player.cache.clear()
        self.bridge.clear();self.actions.reset();self.play('idle');self.sync_view()
        if self.view and self.shown:self.view.show();self.input_shape(self.view.winId())
        if self.isVisible():self.schedule_idle()
    def play(self,name):
        if not hasattr(self,'meta'):return
        self.clip_count+=1;path=ROOT/self.skin/(name+'.png');fps={'Eco':20,'Balanced':30,'Smooth':40}.get(self.prefs.values['profile'],30)
        interval=round(1000/fps) if name not in ('pet','breath','tail','blink') else {'pet':100,'breath':100,'tail':75,'blink':40}[name]
        self.bridge.set_clip(dict(name=name,path=str(path),url=path.as_uri(),frames=self.meta[name],interval=interval))
    def request(self,name):
        if not self.isVisible():return
        self.idle_timer.stop();clip=self.actions.request(name)
        if clip:self.play(clip)
    def finished(self):
        if not self.isVisible():return
        name=self.actions.finish();self.play(name)
        if name=='idle':self.schedule_idle()
    def schedule_idle(self):
        if self.isVisible() and not getattr(self,'bench_static',False):self.idle_timer.start(random.randint(1800,4200))
    def idle_action(self):
        if self.web:return
        if self.actions.current=='idle':
            self.idle_count+=1;self.request(('blink','breath','tail')[self.idle_count%3])
    def wake_animation(self):pass
    def press(self,label='•'):
        if not self.ready or not self.isVisible():return
        target=self.keyboard_centers().get(label.upper());self.side=1-self.side if target is None else int(target[0]>=180)
        if self.web:
            self.web.press(label,1 if self.side else -1)
            return
        self.request(typing_clip(target or (180,269),self.side))
        rects=[list(r) for r in self.keyboard_highlights().get(label.upper(),())] if self.args.show_keys else []
        if self.args.show_keys:self.bridge.set_key(label,rects)
    def pet(self,t):
        if t<self.pet_end-2.2:return
        super().pet(t)
        if self.web:
            self.web.pet();return
        self.request('pet')
    def on_input(self,presses,clicks,dx,dy,moved):
        if not self.ready or not self.isVisible():return
        for code in presses:self.press(key_label(code))
        if clicks:self.mouse_action(clicks[-1])
        if moved:
            self.pending_dx+=dx;self.pending_dy+=dy;self.pending_move=True
            if not self.gaze_timer.isActive():self.gaze_timer.start(50)
            if self.web:
                if not presses:self.gaze_update()
            elif not presses and time.monotonic()-self.last_mouse_action>.35 and self.actions.current not in ('pet','mouse'):self.mouse_action('')
    def mouse_action(self,b):
        self.last_mouse_action=time.monotonic()
        if self.actions.current=='pet' or (self.web and time.monotonic()<self.pet_end):return
        if self.web:
            if b:self.web.mouse(str(b))
            return
        if b:self.bridge.set_button(b)
        self.request('mouse')
    def gaze_update(self):
        pos=QCursor.pos()
        if pos!=self.last_qt_cursor:self.raw_cursor=pos
        elif self.pending_move:
            self.raw_cursor+=QPoint(self.pending_dx,self.pending_dy);bounds=QApplication.primaryScreen().virtualGeometry();self.raw_cursor=QPoint(max(bounds.left(),min(bounds.right(),self.raw_cursor.x())),max(bounds.top(),min(bounds.bottom(),self.raw_cursor.y())))
        self.last_qt_cursor=pos;self.pending_dx=self.pending_dy=0;self.pending_move=False
        if self.web:
            x=self.raw_cursor.x()-self.x();y=self.raw_cursor.y()-self.y()
            gx=round(max(-6,min(6,(x/self.stage_scale-280)/45)));gy=round(max(-5,min(5,(y/self.stage_scale-150)/50)))
            self.web.set_gaze(gx,gy);return
        p=self.mapFromGlobal(self.raw_cursor);self.bridge.set_gaze(round(max(-6,min(6,(p.x()/self.scale-178)/42))),round(max(-5,min(5,(p.y()/self.scale-100)/50))))
    def poll_input(self):
        if not self.display:return
        try:
            bitmap=self.display.query_keymap();down={i*8+j for i,b in enumerate(bitmap) for j in range(8) if (b if isinstance(b,int) else ord(b))&(1<<j)}
            for code in down-self.old_keys:
                s=self.display.keycode_to_keysym(code,0);self.press(chr(s).upper() if 32<s<127 else '•')
            self.old_keys=down;buttons=self.root.query_pointer().mask&(256|512|1024);new=buttons&~self.old_buttons
            if new:self.mouse_action('R' if new&1024 else 'M' if new&512 else 'L')
            self.old_buttons=buttons
            moved=QCursor.pos()!=self.last_qt_cursor
            if moved:
                if self.web:
                    if buttons:self.web.mouse_activity()
                elif time.monotonic()-self.last_mouse_action>.35:self.mouse_action('')
            self.gaze_update()
        except Exception as e:print('X11 input:',e,flush=True);self.poll_timer.stop()
    def local_mouse_move(self,e):
        if not self.ready or not self.args.demo or self.args.benchmark:return
        self.raw_cursor=e.globalPosition().toPoint();self.gaze_update()
        if not self.web and time.monotonic()-self.last_mouse_action>.35:self.mouse_action('')
    def mouseMoveEvent(self,e):
        if self.drag_pet and self.drag_start is not None:
            pos=e.globalPosition().toPoint();delta=pos-self.drag_start
            if not self.dragging and abs(delta.x())+abs(delta.y())>=5:self.dragging=True
            if self.dragging:
                nx=self.drag_origin.x()+delta.x();ny=self.drag_origin.y()+delta.y()
                screen=QApplication.screenAt(pos) or QApplication.primaryScreen()
                geom=screen.availableGeometry() if screen else QApplication.primaryScreen().availableGeometry()
                nx=max(geom.left(),min(geom.right()-self.width()+1,nx))
                ny=max(geom.top(),min(geom.bottom()-self.height()+1,ny))
                self.move(nx,ny)
                if self.view:self.sync_view()
                self.raw_cursor=pos;self.gaze_update()
                return
        self.local_mouse_move(e)
    def mouseReleaseEvent(self,e):
        if self.drag_pet and e.button()==Qt.MouseButton.LeftButton:
            if self.dragging:
                self.prefs.values['pos_x']=self.x();self.prefs.values['pos_y']=self.y();self.prefs.save()
            else:
                self.pet(time.monotonic()-self.t0)
            self.drag_pet=False;self.dragging=False;self.drag_start=None;self.drag_origin=None
            return
        super().mouseReleaseEvent(e)
    def mousePressEvent(self,e):
        pos=e.globalPosition().toPoint()
        if self.hit_cat(pos):
            if e.button()==Qt.MouseButton.RightButton:self.open_settings();return
            if e.button()==Qt.MouseButton.LeftButton:
                self.drag_start=pos;self.drag_origin=QPoint(self.x(),self.y());self.dragging=False;self.drag_pet=True
                return
        self.drag_pet=False
        self.mouse_action({Qt.MouseButton.LeftButton:'L',Qt.MouseButton.RightButton:'R',Qt.MouseButton.MiddleButton:'M'}.get(e.button(),'L'))
    def paintEvent(self,e):
        if self.player:self.player.paint()
    def closeEvent(self,e):
        if self.ready:
            self.idle_timer.stop();self.gaze_timer.stop();self.poll_timer.stop();self.stats_timer.stop()
            if self.player:self.player.stop()
            if self.view:self.view.hide()
            if self.web:self.web.shutdown()
        super().closeEvent(e)
    def stats(self):
        now=time.monotonic();cpu=time.process_time();elapsed=now-self.last_stats;frames=self.player.frames if self.player else self.web.frames if self.web else self.rendered
        rss=0
        try:rss=int(next(l.split()[1] for l in Path('/proc/self/status').read_text().splitlines() if l.startswith('VmRSS:')))/1024
        except Exception:pass
        print(f'CPU={100*(cpu-self.last_cpu)/elapsed:.2f}% RSS={rss:.1f}MiB FPS={(frames-self.last_frames)/elapsed:.1f} clips/s={(self.clip_count-self.last_clip_count)/elapsed:.1f} renderer={self.args.renderer}',flush=True)
        self.last_stats=now;self.last_cpu=cpu;self.last_frames=frames;self.last_clip_count=self.clip_count

class Benchmark:
    def __init__(self,cat,seconds):
        self.cat=cat;self.seconds=seconds;self.phases=['static','idle','typing','mouse','mixed','hidden'];self.index=-1;self.results=[];self.tick=QTimer(cat);self.tick.timeout.connect(self.event);self.end=QTimer(cat);self.end.setSingleShot(True);self.end.timeout.connect(self.next);self.counter=0;QTimer.singleShot(2000,self.next)
    def next(self):
        self.tick.stop();c=self.cat
        if self.index>=0:
            elapsed=time.monotonic()-self.start;rss=int(next(l.split()[1] for l in Path('/proc/self/status').read_text().splitlines() if l.startswith('VmRSS:')))/1024;frames=c.player.frames if c.player else c.rendered
            row=dict(phase=self.phases[self.index],seconds=round(elapsed,2),cpu=round(100*(time.process_time()-self.cpu)/elapsed,2),rss_mib=round(rss,1),fps=round((frames-self.frames)/elapsed,2));self.results.append(row);print('BENCH',row,flush=True)
        self.index+=1
        if self.index>=len(self.phases):
            path=Path(f'benchmark_{c.args.renderer}.json');path.write_text(json.dumps(self.results,indent=2));print('Saved',path,flush=True);QApplication.instance().quit();return
        phase=self.phases[self.index];c.bench_static=phase in ('static','hidden');c.show();c.idle_timer.stop();c.bridge.clear();c.actions.reset();c.play('idle')
        if phase=='idle':c.schedule_idle()
        elif phase=='hidden':c.hide()
        elif phase!='static':self.tick.start(120)
        self.counter=0;self.start=time.monotonic();self.cpu=time.process_time();self.frames=c.player.frames if c.player else c.rendered;self.end.start(self.seconds*1000);print('PHASE',phase,flush=True)
    def event(self):
        c=self.cat;phase=self.phases[self.index];i=self.counter;self.counter+=1
        if phase=='typing' or phase=='mixed' and i%3!=0:c.press('ASDFJKLQWERTYUIOPZXCVBNM'[i%len('ASDFJKLQWERTYUIOPZXCVBNM')])
        else:c.bridge.set_gaze((i%13)-6,(i%11)-5);c.mouse_action(('L','R','W')[i%3] if i%4==0 else '')

def main():
    p=argparse.ArgumentParser();p.add_argument('--renderer',choices=('auto','web','raster','quick'),default='auto');p.add_argument('--evdev',action='store_true');p.add_argument('--demo',action='store_true');p.add_argument('--monitor',type=int);p.add_argument('--show-keys',action=argparse.BooleanOptionalAction,default=None);p.add_argument('--mute',action='store_true',default=None);p.add_argument('--settings',action='store_true');p.add_argument('--stats',action='store_true');p.add_argument('--benchmark',action='store_true');p.add_argument('--seconds',type=int,default=30);a=p.parse_args()
    if a.seconds<1:p.error('--seconds must be positive')
    if a.benchmark:a.demo=True;a.evdev=False;a.mute=True;a.show_keys=True;random.seed(42)
    if a.benchmark and a.renderer=='auto':a.renderer='raster'
    app=QApplication([]);app.setQuitOnLastWindowClosed(False);c=ClipCat(a);app.aboutToQuit.connect(c.close);c.show()
    if a.settings:QTimer.singleShot(0,c.open_settings)
    if a.benchmark:bench=Benchmark(c,a.seconds)
    return app.exec()
if __name__=='__main__':sys.exit(main())
