import shutil
import subprocess
import unittest
from pathlib import Path

WEB = Path(__file__).with_name('web')
REQUIRED = ('pet.html', 'stage.js', 'theme.js', 'accessories.js', 'props.js', 'ink.js', 'pixel.js', 'anime.js')

class TestWebAssets(unittest.TestCase):
    def test_required_files_exist(self):
        missing = [name for name in REQUIRED if not (WEB / name).is_file()]
        self.assertEqual(missing, [])

    def test_stage_page_connects_scene_scripts(self):
        html = (WEB / 'pet.html').read_text(encoding='utf-8')
        for name in REQUIRED[1:]:
            self.assertIn(f'src="{name}"', html)
        self.assertIn('background:transparent', html)

    def test_typing_privacy(self):
        node = shutil.which('node')
        if not node:
            self.skipTest('node is not installed')
        canvas_stub = """
            const window = {innerWidth: 560, innerHeight: 386, addEventListener() {}};
            const context = {save() {}, restore() {}, setTransform() {},
                beginPath() {}, roundRect() {}, fill() {},
                fillText(text) { window.drawnText = text; }};
            const document = {getElementById: () => ({getContext: () => context})};
            const ink = () => pose => { window.pose = pose; };
            const pixel = ink, anime = ink;
            const requestAnimationFrame = () => 1;
        """
        checks = """
            function poseFor(label) {
                PetStage.press(label, -1);
                S.time += .31;
                PetStage.redraw();
                return JSON.stringify(window.pose);
            }
            if (!window.__petReady || PetStage.getFrames() < 1)
                throw Error("Canvas did not draw the initial frame");
            S.time = 0;
            const first = poseFor("Q");
            S.time = 0;
            const second = poseFor("P");
            if (first !== second || window.pose.hit != null || window.drawnText)
                throw Error("Private mode reveals the key");
            PetStage.applySettings({showKeys: true});
            poseFor("Q");
            if (window.pose.hit == null || window.drawnText !== "Q")
                throw Error("Opt-in did not show the key");
            PetStage.applySettings({showKeys: false});
            PetStage.redraw();
            if (window.pose.hit != null || S.bubbles.length || S.target)
                throw Error("Disabling key display left previous input visible");
        """
        stage = (WEB / 'stage.js').read_text(encoding='utf-8')
        result = subprocess.run([node, '-'], input=canvas_stub + stage + checks,
                                capture_output=True, text=True, encoding="utf-8")
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_js_syntax_with_node(self):
        node = shutil.which('node')
        if not node:
            self.skipTest('node is not installed')
        for name in REQUIRED[1:]:
            result = subprocess.run([node, '--check', str(WEB / name)], capture_output=True, text=True, encoding="utf-8")
            self.assertEqual(result.returncode, 0, f'{name}: {result.stderr}')

if __name__ == '__main__':
    unittest.main()
