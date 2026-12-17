"""Compare two benchmark JSON files. No third-party dependencies."""
import json,sys
from pathlib import Path

def main():
    raster=json.loads(Path('benchmark_raster.json').read_text());quick=json.loads(Path('benchmark_quick.json').read_text())
    q={x['phase']:x for x in quick}
    print(f'{"phase":<10} {"CPU raster":>12} {"CPU quick":>12} {"RSS raster":>12} {"RSS quick":>12} {"FPS raster":>12} {"FPS quick":>12}')
    for r in raster:
        x=q[r['phase']]
        if abs(r['seconds']-x['seconds'])>1:print(f'Warning: duration differs for {r["phase"]}',file=sys.stderr)
        print(f'{r["phase"]:<10} {r["cpu"]:>11.2f}% {x["cpu"]:>11.2f}% {r["rss_mib"]:>9.1f}MiB {x["rss_mib"]:>9.1f}MiB {r["fps"]:>12.1f} {x["fps"]:>12.1f}')
if __name__=='__main__':main()
