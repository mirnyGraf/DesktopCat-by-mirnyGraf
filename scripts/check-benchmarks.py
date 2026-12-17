"""Require complete and finite Windows performance diagnostics; no host-specific speed threshold."""
import json
import math
from pathlib import Path

PHASES = ("static", "idle", "typing", "mouse", "mixed", "hidden")

for renderer in ("web", "raster", "quick"):
    path = Path(f"benchmark_{renderer}.json")
    rows = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(rows, list) or tuple(row.get("phase") for row in rows) != PHASES:
        raise SystemExit(f"{path}: missing or out-of-order benchmark phases")
    for row in rows:
        phase = row["phase"]
        for key in ("seconds", "cpu", "rss_mib", "fps"):
            value = row.get(key)
            if isinstance(value, bool) or not isinstance(value, (float, int)) or not math.isfinite(value) or value < 0:
                raise SystemExit(f"{path}: invalid {key} in {phase}: {value!r}")
            if key in ("seconds", "rss_mib") and value <= 0:
                raise SystemExit(f"{path}: measurement unavailable ({key}, {phase})")
        if phase in ("typing", "mouse", "mixed") and row["fps"] <= 0:
            raise SystemExit(f"{path}: renderer did not draw any frames in {phase}")
    print(f"{renderer}: all six phases measured")
