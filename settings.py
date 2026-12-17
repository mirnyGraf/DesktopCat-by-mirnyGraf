# Комментарии: настройки хранятся локально через QSettings.
from PySide6.QtCore import QSettings
from PySide6.QtWidgets import (QDialog, QVBoxLayout, QGroupBox, QFormLayout, QComboBox,
                               QSpinBox, QCheckBox, QDialogButtonBox, QApplication,
                               QScrollArea, QWidget, QLabel, QMessageBox, QFrame)

# Legacy palette used by the old clip renderers.
SKINS={'Чёрный':('#080809','#c3c3c7','#c9ef55'), 'Серый':('#777980','#e8e8ed','#b8ec68'),
       'Рыжий':('#c96d32','#fff0d6','#91d85e'), 'Белый':('#f0efea','#55555d','#75b9ed'),
       'Шоколадный':('#50382c','#e4c7ad','#f4c76a')}

SURFACES={'Сливочная':'cream','Графит':'graphite','Мята':'mint','Розовая':'rose',
          'Голубая':'sky','Праздничная':'festive','Хвойная':'pine','Снежная':'snow'}
CHOICES={
    'style':{'Тушь':'ink','Пиксель':'pixel','Аниме':'anime'},
    'coat':{'Рыжий':'ginger','Серый табби':'gray','Кремовый':'cream',
            'Черепаховый':'tortie','Угольно-чёрный':'black','Белый':'white'},
    'eyes':{'Как у окраса':'auto','Зелёные':'green','Янтарные':'amber',
            'Голубые':'blue','Серые':'gray','Медные':'copper'},
    'keyboard':dict(SURFACES),
    'mouse_color':dict(SURFACES),
    'accessory':{'Без украшения':'none','Ошейник с бубенчиком':'collar','Бант':'bow',
                 'Цветок':'flower','Новогодний колпак':'hat','Новогодний шарф':'scarf',
                 'Снежинка':'snowflake'},
    'prop':{'Без предмета':'none','Новогодняя ёлочка':'tree','Ёлочный шарик':'ornament',
            'Подарок':'gift','Клубок пряжи':'yarn','Комнатный цветок':'plant'},
}
DEFAULTS={'style':'ink','coat':'ginger','eyes':'auto','keyboard':'cream','mouse_color':'cream',
          'accessory':'none','prop':'none','scale':100,'opacity':100,'monitor':0,
          'profile':'Balanced','volume':45,'mute':False,'show_keys':False,'top':True,'margin':24,
          'pos_x':-1,'pos_y':-1,'position_saved':False}

class Preferences:
    # Used only by the automated smoke test; normal launches use native settings.
    test_ini = None

    @classmethod
    def make_store(cls):
        if cls.test_ini is not None:
            return QSettings(str(cls.test_ini), QSettings.Format.IniFormat)
        return QSettings('DesktopCat','DesktopCat')

    def __init__(self):
        self.store=self.make_store()
        try:
            values={k:self.store.value(k,v,type=type(v)) for k,v in DEFAULTS.items()}
            if not self.store.contains('position_saved'):
                values['position_saved'] = (values['pos_x'], values['pos_y']) != (-1, -1)
            if not self.store.contains('coat'):
                legacy=self.store.value('skin','')
                migrated={'Чёрный':'black','Серый':'gray','Рыжий':'ginger','Белый':'white','Шоколадный':'cream'}.get(legacy)
                if migrated:values['coat']=migrated
        except Exception:
            values=dict(DEFAULTS)
        self.values=values
    def save(self, values=None):
        target=self.values if values is None else values
        store=self.make_store()
        for k,v in target.items():store.setValue(k,v)
        store.sync()
        status=store.status()
        if status!=QSettings.Status.NoError:
            raise OSError(f'Ошибка записи настроек: {status}')
        self.store=store

class SettingsDialog(QDialog):
    def __init__(self,cat):
        super().__init__(cat)
        self.setWindowTitle('Desktop Cat — настройки')
        self.setWindowOpacity(0.9)
        self._reset_position=False
        self.cat=cat;self.fields={};self.maps={}
        self.legacy=not bool(getattr(cat,'web',None))
        layout=QVBoxLayout(self);layout.setContentsMargins(10,10,10,10)
        scroll=QScrollArea(self);scroll.setWidgetResizable(True);scroll.setFrameShape(QFrame.Shape.NoFrame)
        content=QWidget();content_layout=QVBoxLayout(content);content_layout.setContentsMargins(4,4,4,4)
        appearance=QGroupBox('Внешний вид',content);form=QFormLayout(appearance)
        if self.legacy:
            note=QLabel('Резервный режим (--renderer raster/quick): доступны окрас, размер, окно и звук. Стили, цвет глаз, цвета клавиатуры и мыши, украшения и предметы требуют основного режима (--renderer auto/web).')
            note.setWordWrap(True);form.addRow(note)
        def combo(k,title,items,target=form):
            w=QComboBox();self.fields[k]=w
            if isinstance(items,dict):
                self.maps[k]=items;w.addItems(list(items))
                current=cat.prefs.values.get(k);vals=list(items.values())
                w.setCurrentIndex(vals.index(current) if current in vals else 0)
            else:
                w.addItems(items);w.setCurrentText(str(cat.prefs.values[k]))
            target.addRow(title,w);return w
        def spin(k,title,lo,hi,target=form):
            w=QSpinBox();w.setRange(lo,hi);w.setValue(cat.prefs.values[k]);self.fields[k]=w;target.addRow(title,w)
        def check(k,title,target=form):
            w=QCheckBox();w.setChecked(cat.prefs.values[k]);self.fields[k]=w;target.addRow(title,w)
        combo('style','Стиль',CHOICES['style']);combo('coat','Окрас',CHOICES['coat'])
        combo('eyes','Цвет глаз',CHOICES['eyes'])
        combo('keyboard','Клавиатура',CHOICES['keyboard']);combo('mouse_color','Мышь',CHOICES['mouse_color'])
        combo('accessory','Украшение',CHOICES['accessory']);combo('prop','Предмет рядом',CHOICES['prop'])
        if self.legacy:
            for key in ('style','eyes','keyboard','mouse_color','accessory','prop'):
                self.fields[key].setEnabled(False)
                self.fields[key].setToolTip('Доступно в основном web-рендерере (--renderer auto или web).')
        content_layout.addWidget(appearance)
        window=QGroupBox('Окно и звук',content);form2=QFormLayout(window)
        spin('scale','Размер, %',50,200,form2);spin('opacity','Прозрачность, %',20,100,form2)
        spin('monitor','Монитор (с 0)',0,max(0,len(QApplication.screens())-1),form2)
        spin('margin','Отступ от края, px',0,200,form2)
        combo('profile','Производительность',['Eco','Balanced','Smooth'],form2)
        spin('volume','Громкость, %',0,100,form2);check('mute','Без звука',form2)
        check('show_keys','Показывать клавиши (включая пароли)',form2)
        if getattr(cat, 'show_keys_override', None) is not None:
            self.fields['show_keys'].setToolTip('В этом запуске действует параметр командной строки.')
        check('top','Поверх окон',form2)
        content_layout.addWidget(window);content_layout.addStretch(1)
        scroll.setWidget(content);layout.addWidget(scroll,1)
        buttons=QDialogButtonBox(QDialogButtonBox.StandardButton.Save|QDialogButtonBox.StandardButton.Cancel|QDialogButtonBox.StandardButton.RestoreDefaults)
        layout.addWidget(buttons)
        buttons.accepted.connect(self.accept);buttons.rejected.connect(self.reject)
        buttons.button(QDialogButtonBox.StandardButton.RestoreDefaults).clicked.connect(self.reset)
    def showEvent(self,e):
        super().showEvent(e)
        if not getattr(self,'_placed',False):
            self._placed=True
            cat=self.cat
            screen=QApplication.screenAt(cat.frameGeometry().center()) or QApplication.primaryScreen()
            area=screen.availableGeometry()
            w=min(430,max(300,area.width()-20));h=min(620,max(220,area.height()-20))
            self.resize(w,h)
            x=cat.x()-w-14
            if x<area.left():x=cat.x()+cat.width()+14
            x=max(area.left(),min(area.right()-w+1,x))
            y=max(area.top(),min(area.bottom()-h+1,cat.y()+cat.height()-h))
            self.move(x,y)
    def reset(self):
        self._reset_position=True
        for k,w in self.fields.items():
            v=DEFAULTS[k]
            if isinstance(w,QCheckBox):w.setChecked(v)
            elif isinstance(w,QComboBox):
                if k in self.maps:w.setCurrentIndex(list(self.maps[k].values()).index(v))
                else:w.setCurrentText(str(v))
            else:w.setValue(v)
    def accept(self):
        new_values=dict(self.cat.prefs.values)
        for k,w in self.fields.items():
            if isinstance(w,QCheckBox):value=w.isChecked()
            elif isinstance(w,QComboBox):
                value=self.maps[k][w.currentText()] if k in self.maps else w.currentText()
            else:value=w.value()
            new_values[k]=value
        if self._reset_position or new_values['monitor'] != self.cat.prefs.values['monitor']:
            new_values.update(pos_x=-1, pos_y=-1, position_saved=False)
        while True:
            try:
                self.cat.prefs.save(new_values)
                break
            except OSError as exc:
                box=QMessageBox(self)
                box.setIcon(QMessageBox.Icon.Warning)
                box.setWindowTitle('Не удалось сохранить настройки')
                box.setText('Не удалось записать настройки на диск.')
                box.setInformativeText(f'{exc}\n\nПроверьте доступ к каталогу настроек и попробуйте ещё раз.')
                retry=box.addButton('Повторить',QMessageBox.ButtonRole.AcceptRole)
                box.addButton('Отмена',QMessageBox.ButtonRole.RejectRole)
                box.exec()
                if box.clickedButton() is retry:
                    continue
                return
        self.cat.prefs.values.update(new_values)
        self.cat.apply_settings()
        super().accept()
