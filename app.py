"""Desktop Cat renderer, input handling and runtime statistics."""
import argparse,json,random,time,sys
from pathlib import Path
from PySide6.QtCore import Qt,QTimer,QPoint
from PySide6.QtGui import QCursor
from PySide6.QtWidgets import QApplication,QWidget,QSystemTrayIcon
from cat import Cat,key_label
from player import Bridge,RasterPlayer,ROOT
from engine import Actions,typing_clip
from settings import SettingsDialog,Preferences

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
                if QApplication.platformName() in ('offscreen', 'minimal'):
                    raise RuntimeError('Canvas requires a graphical Qt platform')
                from web_view import WebStage
                self.web=WebStage(self);args.renderer='web'
            except Exception as e:
                print(f'Web renderer unavailable: {e}; using raster',flush=True)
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
        if sys.platform == 'win32' and not args.benchmark and not getattr(args,'smoke_test',False):
            self.global_action=self.tray_menu.addAction('Реакция на ввод в других окнах')
            self.global_action.setCheckable(True)
            self.global_action.setChecked(not args.demo)
            self.global_action.toggled.connect(self.toggle_global_input)
            if not args.demo:self.prepare_windows_input()
        if args.stats:self.stats_timer.start(5000)
    def prepare_windows_input(self):
        if self.windows_input is None:
            from input_windows import WindowsInput
            self.windows_input=WindowsInput(self.on_input,self,show_keys=lambda: bool(self.args.show_keys))
        return self.windows_input

    def toggle_global_input(self, enabled):
        # A check in the tray is explicit opt-in, not persisted across launches.
        was_visible=self.isVisible()
        if was_visible:self.hide()
        if enabled:self.prepare_windows_input()
        elif self.windows_input:self.windows_input.close()
        self.args.demo=not enabled
        self.setWindowFlag(Qt.WindowType.WindowDoesNotAcceptFocus, enabled)
        if was_visible:self.show()

    def start_windows_input(self):
        if self.windows_input and not self.args.demo:
            if self.windows_input.start():
                self.poll_timer.start(50)  # logical cursor; also supports touchpads
            else:
                msg='Не удалось подключить глобальный ввод: '+str(self.windows_input.last_error)
                print(msg,flush=True)
                self.tray.showMessage('Desktop Cat',msg,QSystemTrayIcon.MessageIcon.Warning)
                # Revert consent indicator and focus behaviour; no retry loop.
                if hasattr(self,'global_action'):
                    QTimer.singleShot(0,lambda: self.global_action.setChecked(False) if not self.closing else None)

    def count_frame(self):self.rendered+=1
    def open_settings(self):
        if getattr(self,'settings_open',False):return
        self.settings_open=True
        if self.windows_input:
            self.windows_input.close();self.poll_timer.stop()
        try:
            if self.web:self.web.set_active(False)
            SettingsDialog(self).exec()
        finally:
            self.settings_open=False
            if self.isVisible():self.start_windows_input()
            if self.web:self.web.set_active(self.isVisible())
    def web_failed(self,reason=''):
        if not self.web or getattr(self,'web_failed_done',False):return
        self.web_failed_done=True
        print(f'Canvas unavailable: {reason}', flush=True)
        self.web.view.hide()
        self.web.shutdown()
        if self.args.benchmark:
            print('Canvas benchmark aborted', flush=True)
            QApplication.instance().exit(1)
            return
        print('Switching to raster', flush=True)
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
        if self.linux_input:
            self.linux_input.start()
        if self.display:
            self.poll_timer.start(50)
        if not getattr(self,"settings_open",False):self.start_windows_input()
        if self.web:
            super().show();self.web.view.show();self.web.set_active(True)
            return
        if self.view:
            self.sync_view();self.view.show();self.input_shape(self.view.winId())
        else:super().show()
        self.actions.reset();self.play('idle');self.schedule_idle()
    def hide(self):
        if not self.ready:return super().hide()
        self.shown=False;self.idle_timer.stop();self.gaze_timer.stop();self.poll_timer.stop()
        if self.linux_input:self.linux_input.close()
        if self.windows_input:self.windows_input.close()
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
        if self.args.demo or self.args.benchmark or sys.platform == "win32":return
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
        if not self.args.show_keys:
            self.bridge.clear()
        if self.web:
            area = self.placement_area()
            self.stage_scale=self.scale*(440/560)
            w=round(560*self.stage_scale);h=round(386*self.stage_scale)
            max_w=max(160,area.width()-20);max_h=max(110,area.height()-20)
            fit=min(1.0,max_w/w,max_h/h)
            if fit<1:
                self.stage_scale*=fit;w=round(560*self.stage_scale);h=round(386*self.stage_scale)
            self.resize(w,h)
            self.place_window(area)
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
        if not self.args.show_keys:
            label = None
        target = self.keyboard_centers().get(label.upper()) if label is not None else None
        self.side = 1 - self.side if target is None else int(target[0] >= 180)
        if self.web:
            self.web.press(label,1 if self.side else -1)
            return
        self.request(typing_clip(target or (180,269),self.side))
        if label is not None:
            rects = [list(r) for r in self.keyboard_highlights().get(label.upper(), ())]
            self.bridge.set_key(label, rects)
    def pet(self,t):
        if t<self.pet_end-2.2:return
        super().pet(t)
        if self.web:
            self.web.pet();return
        self.request('pet')
    def on_input(self,presses,clicks,dx,dy,moved):
        if not self.ready or not self.isVisible():return
        for code in presses:
            self.press(key_label(code) if self.args.show_keys and code is not None else None)
        if clicks:self.mouse_action(clicks[-1])
        if moved:
            if sys.platform != "win32":
                self.pending_dx+=dx;self.pending_dy+=dy;self.pending_move=True
            if not self.gaze_timer.isActive():self.gaze_timer.start(50)
            if not self.web and not presses and time.monotonic()-self.last_mouse_action>.35 and self.actions.current not in ('pet','mouse'):self.mouse_action('')
    def mouse_action(self,b):
        self.last_mouse_action=time.monotonic()
        if self.actions.current=='pet' or (self.web and time.monotonic() - self.t0 < self.pet_end):return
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
        if self.windows_input and self.windows_input.active:
            if QCursor.pos()!=self.last_qt_cursor:
                if self.web:self.web.mouse_activity()
                self.gaze_update()
            return
        if not self.display:return
        try:
            bitmap=self.display.query_keymap();down={i*8+j for i,b in enumerate(bitmap) for j in range(8) if (b if isinstance(b,int) else ord(b))&(1<<j)}
            for code in down-self.old_keys:
                if self.args.show_keys:
                    keysym = self.display.keycode_to_keysym(code, 0)
                    self.press(chr(keysym).upper() if keysym and 32 < keysym < 127 else '•')
                else:
                    self.press(None)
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
                position = dict(pos_x=self.x(), pos_y=self.y(), position_saved=True)
                self.prefs.values.update(position)
                if not self.args.benchmark:
                    try:
                        self.prefs.save(position)
                    except OSError as exc:
                        message = f'Позиция не сохранена: {exc}'
                        print(message, flush=True)
                        self.tray.showMessage('Desktop Cat', message, QSystemTrayIcon.MessageIcon.Warning)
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
    def wheelEvent(self,e):
        if self.args.demo:self.mouse_action("W")
        super().wheelEvent(e)
    def paintEvent(self,e):
        if self.player:self.player.paint()
    def closeEvent(self,e):
        if self.ready:
            self.idle_timer.stop();self.gaze_timer.stop();self.poll_timer.stop();self.stats_timer.stop()
            if self.player:self.player.stop()
            if self.view:self.view.hide()
            if self.web:self.web.shutdown()
        super().closeEvent(e)
    @property
    def frame_count(self):
        if self.web:
            return self.web.frames
        if self.player:
            return self.player.frames
        return self.rendered

    def stats(self):
        now=time.monotonic();cpu=time.process_time();elapsed=now-self.last_stats;frames=self.frame_count
        rss = rss_mib()
        print(f'CPU={100*(cpu-self.last_cpu)/elapsed:.2f}% RSS={rss:.1f}MiB FPS={max(0,frames-self.last_frames)/elapsed:.1f} clips/s={(self.clip_count-self.last_clip_count)/elapsed:.1f} renderer={self.args.renderer}',flush=True)
        self.last_stats=now;self.last_cpu=cpu;self.last_frames=frames;self.last_clip_count=self.clip_count

class Benchmark:
    phases = ('static', 'idle', 'typing', 'mouse', 'mixed', 'hidden')

    def __init__(self, cat, seconds):
        self.cat = cat
        self.seconds = seconds
        self.index = -1
        self.results = []
        self.tick = QTimer(cat)
        self.tick.timeout.connect(self.event)
        self.end = QTimer(cat)
        self.end.setSingleShot(True)
        self.end.timeout.connect(self.next)
        QTimer.singleShot(2000, self.next)

    def next(self):
        self.tick.stop()
        if self.cat.web and not self.cat.web.loaded:
            QTimer.singleShot(100, self.next)
            return
        self.sample_frames(self.advance)

    def sample_frames(self, callback):
        if self.cat.web:
            self.cat.web.sample_frames(callback)
        else:
            callback(self.cat.frame_count)

    def advance(self, frames):
        c = self.cat
        if self.index >= 0:
            elapsed = time.monotonic() - self.start
            row = {
                'phase': self.phases[self.index],
                'seconds': round(elapsed, 2),
                'cpu': round(100 * (time.process_time() - self.cpu) / elapsed, 2),
                'rss_mib': round(rss_mib(), 1),
                'fps': round((frames - self.frames) / elapsed, 2),
            }
            self.results.append(row)
            print('BENCH', row, flush=True)
        self.index += 1
        if self.index >= len(self.phases):
            path = Path(f'benchmark_{c.args.renderer}.json')
            path.write_text(json.dumps(self.results, indent=2))
            print('Saved', path, flush=True)
            QApplication.instance().quit()
            return
        phase = self.phases[self.index]
        c.bench_static = phase in ('static', 'hidden')
        if phase != 'hidden':
            c.show()
        c.idle_timer.stop()
        c.bridge.clear()
        c.actions.reset()
        c.play('idle')
        if c.web and phase == 'static':
            c.web.set_active(False)
        if phase == 'idle':
            c.schedule_idle()
        elif phase == 'hidden':
            c.hide()
        self.sample_frames(self.start_phase)

    def start_phase(self, frames):
        phase = self.phases[self.index]
        self.counter = 0
        self.start = time.monotonic()
        self.cpu = time.process_time()
        self.frames = frames
        if phase in ('typing', 'mouse', 'mixed'):
            self.tick.start(120)
        self.end.start(self.seconds * 1000)
        print('PHASE', phase, flush=True)
    def event(self):
        c = self.cat
        phase = self.phases[self.index]
        i = self.counter
        self.counter += 1
        if phase == 'typing' or (phase == 'mixed' and i % 3 != 0):
            keys = 'ASDFJKLQWERTYUIOPZXCVBNM'
            c.press(keys[i % len(keys)])
        else:
            target = c.web or c.bridge
            target.set_gaze(i % 13 - 6, i % 11 - 5)
            c.mouse_action(('L', 'R', 'W')[i % 3] if i % 4 == 0 else '')


def rss_mib():
    if sys.platform == 'win32':
        import ctypes
        from ctypes import wintypes
        class Counters(ctypes.Structure):
            _fields_=[('cb',wintypes.DWORD),('PageFaultCount',wintypes.DWORD)]+[
                (name,ctypes.c_size_t) for name in (
                    'PeakWorkingSetSize','WorkingSetSize','QuotaPeakPagedPoolUsage',
                    'QuotaPagedPoolUsage','QuotaPeakNonPagedPoolUsage','QuotaNonPagedPoolUsage',
                    'PagefileUsage','PeakPagefileUsage')]
        try:
            k=ctypes.WinDLL('kernel32',use_last_error=True)
            k.GetCurrentProcess.restype=wintypes.HANDLE
            fun=ctypes.WinDLL('psapi',use_last_error=True).GetProcessMemoryInfo
            fun.argtypes=[wintypes.HANDLE,ctypes.POINTER(Counters),wintypes.DWORD]
            fun.restype=wintypes.BOOL
            counters=Counters();counters.cb=ctypes.sizeof(counters)
            if fun(k.GetCurrentProcess(),ctypes.byref(counters),counters.cb):
                return counters.WorkingSetSize/1048576
        except (OSError,ValueError):
            pass
        return 0.0
    try:
        for line in Path('/proc/self/status').read_text().splitlines():
            if line.startswith('VmRSS:'):
                return int(line.split()[1]) / 1024
    except (OSError, ValueError):
        return 0.0
    return 0.0

def main():
    p = argparse.ArgumentParser()
    p.add_argument('--renderer', choices=('auto', 'web', 'raster', 'quick'), default='auto')
    p.add_argument('--evdev', action='store_true')
    p.add_argument('--input-device', action='append', default=[], metavar='PATH',
                   help='evdev device to read; repeat for each device')
    modes=p.add_mutually_exclusive_group()
    modes.add_argument('--demo', action='store_true')
    modes.add_argument('--global-input', action='store_true',
                       help='Windows: opt in to global keyboard/mouse activity')
    p.add_argument('--smoke-test', action='store_true',help='validate selected renderer and exit')
    p.add_argument('--monitor', type=int)
    p.add_argument('--show-keys', action=argparse.BooleanOptionalAction)
    p.add_argument('--mute', action='store_true', default=None)
    p.add_argument('--settings', action='store_true')
    p.add_argument('--stats', action='store_true')
    p.add_argument('--benchmark', action='store_true')
    p.add_argument('--seconds', type=int, default=30)
    a = p.parse_args()
    if sys.platform == 'win32':
        if a.evdev or a.input_device:p.error('evdev is Linux-only')
        a.demo=not a.global_input
    elif a.global_input:p.error('--global-input is Windows-only')
    if a.smoke_test:
        if a.benchmark or a.global_input or a.settings:
            p.error('--smoke-test cannot be combined with benchmark/global-input/settings')
        a.demo=True;a.evdev=False;a.mute=True;a.show_keys=False
        if a.renderer=='auto':a.renderer='web'
        # Use a separate temporary INI root; never write normal user settings.
        import tempfile
        smoke_dir=tempfile.TemporaryDirectory()
        Preferences.test_ini=Path(smoke_dir.name)/"settings.ini"
    if a.evdev and not a.input_device and not (a.demo or a.benchmark):
        p.error('--evdev requires at least one --input-device PATH')
    if a.input_device and not a.evdev:
        p.error('--input-device requires --evdev')
    if a.seconds<1:p.error('--seconds must be positive')
    if a.benchmark:a.demo=True;a.evdev=False;a.mute=True;a.show_keys=True;random.seed(42)
    if a.benchmark and a.renderer=='auto':a.renderer='raster'
    requested_renderer = a.renderer
    app=QApplication([]);app.setQuitOnLastWindowClosed(False);c=ClipCat(a)
    if (a.benchmark or a.smoke_test) and a.renderer != requested_renderer:
        c.close()
        return 1
    app.aboutToQuit.connect(c.close);c.show()
    if a.settings:QTimer.singleShot(0,c.open_settings)
    if a.benchmark:bench=Benchmark(c,a.seconds)
    if a.smoke_test:
        deadline=time.monotonic()+22
        state={'started':False,'style':0,'frames':0}
        styles=('ink','pixel','anime')
        timer=QTimer(c)
        def finish(code):
            timer.stop()
            app.exit(code)
        def step():
            if time.monotonic()>deadline or c.args.renderer!=requested_renderer:
                finish(1);return
            if c.web:
                if not c.web.loaded:return
                if state['style']<len(styles):
                    if state['started'] and c.frame_count<=state['frames']:return
                    c.prefs.values['style']=styles[state['style']]
                    c.web.apply_settings()
                    c.press(None);c.mouse_action('L')
                    state.update(started=True,frames=c.frame_count,style=state['style']+1)
                    return
                if c.frame_count<=state['frames']:return
            elif c.frame_count<1:return
            c.hide();c.show()
            if c.isVisible():finish(0)
            else:finish(1)
        timer.timeout.connect(step);timer.start(500)
    return app.exec()
if __name__=='__main__':sys.exit(main())
