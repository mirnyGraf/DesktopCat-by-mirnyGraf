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

    def test_stage_api_and_interaction_hooks(self):
        source = (WEB / 'stage.js').read_text(encoding='utf-8')
        for token in ('applySettings', 'mouseActivity', 'bubbleOrigin', 'getFrames',
                      'setGaze', 'press(', 'mouse(', 'pet(', 'resizeStage'):
            self.assertIn(token, source)
        self.assertIn('mouseHoldUntil', source)
        self.assertIn('STAGE_K', source)

    def test_js_syntax_with_node(self):
        node = shutil.which('node')
        if not node:
            self.skipTest('node is not installed')
        for name in REQUIRED[1:]:
            result = subprocess.run([node, '--check', str(WEB / name)], capture_output=True, text=True)
            self.assertEqual(result.returncode, 0, f'{name}: {result.stderr}')

if __name__ == '__main__':
    unittest.main()
