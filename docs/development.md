# Разработка Desktop Cat

## Проверки

В активированном окружении из корня проекта:

```bash
python -m unittest -v
python -m compileall -q -x '(^|/)\.venv(/|$)' .
```

Тесты проверяют автомат действий, атласы, сохранение настроек и восстановление позиции. При наличии Node.js проверяются синтаксис JavaScript и приватный режим печати. Эти проверки также запускает GitHub Actions. Для Windows используйте [инструкции](windows.md). Для проверки интерфейса отдельно запустите `--demo`, смените стиль, сохраните настройки, скройте и верните кота через трей.

## Сравнение резервных режимов

Закройте другие экземпляры и выполните по очереди:

```bash
QT_QPA_PLATFORM=xcb python cat.py --renderer raster --benchmark --seconds 30
QSG_INFO=1 QT_QPA_PLATFORM=xcb python cat.py --renderer quick --benchmark --seconds 30
python compare_benchmarks.py
```

Каждый запуск проходит шесть фаз: `static`, `idle`, `typing`, `mouse`, `mixed`, `hidden`. Результаты записываются в `benchmark_raster.json` и `benchmark_quick.json`. Для замеров Canvas запустите `QT_QPA_PLATFORM=xcb python cat.py --renderer web --benchmark --seconds 30`: получится `benchmark_web.json`. CPU указан в процентах одного логического ядра, RSS — в МиБ основного процесса, FPS Canvas — число отрисовок сцены в секунду.

## Где искать код

| Компонент | Файлы |
|---|---|
| Окно, трей, управление и статистика | `cat.py`, `app.py` |
| Настройки и глобальный ввод | `settings.py`, `input_linux.py`, `input_windows.py` |
| Основная сцена | `web_view.py`, `web/stage.js`, `web/` |
| Резервные режимы | `engine.py`, `player.py`, `quick_view.py`, `Scene.qml`, `clips/` |
| Визуальный прототип | `prototypes/review-11/index.html` |

Готовые атласы входят в репозиторий. Для повторной генерации через `bake_clips.py` нужны Pillow, CairoSVG и исходные атласы v1.0 Alpha, которых в репозитории нет.
