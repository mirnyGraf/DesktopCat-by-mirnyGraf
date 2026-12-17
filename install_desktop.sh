#!/usr/bin/env bash
# Creates a per-user desktop launcher for Desktop Cat.
set -euo pipefail
APP_DIR="$(cd "$(dirname "$0")" && pwd)"
PYTHON="${PYTHON:-$APP_DIR/.venv/bin/python}"
if [ ! -x "$PYTHON" ]; then PYTHON="$(command -v python3)"; fi
DESKTOP_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
mkdir -p "$DESKTOP_DIR"
TARGET="$DESKTOP_DIR/desktop-cat.desktop"
cat > "$TARGET" <<EOF
[Desktop Entry]
Type=Application
Name=Desktop Cat
Comment=Интерактивный кот на рабочем столе
Exec=env QT_QPA_PLATFORM=xcb "$PYTHON" "$APP_DIR/cat.py" --evdev
Path=$APP_DIR
Icon=applications-games
Terminal=false
Categories=Game;
StartupNotify=false
EOF
chmod +x "$TARGET"
echo "Создан ярлык: $TARGET"
