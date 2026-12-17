import json,unittest
from pathlib import Path
from engine import Actions,typing_clip
class TestActions(unittest.TestCase):
    def test_idle_to_key_and_return(self):
        a=Actions();self.assertEqual(a.request('left'),'left');self.assertEqual(a.finish(),'idle')
    def test_coalesce(self):
        a=Actions();a.request('left');self.assertIsNone(a.request('right'));a.request('mouse');self.assertEqual(a.finish(),'mouse');self.assertEqual(a.finish(),'idle')
    def test_pet_priority(self):
        a=Actions();a.request('left');a.request('right');self.assertEqual(a.request('pet'),'pet');self.assertIsNone(a.request('mouse'));self.assertEqual(a.finish(),'idle')
    def test_idle_interrupt(self):
        a=Actions();a.request('breath');self.assertEqual(a.request('left'),'left');a.reset();self.assertEqual(a.current,'idle')
    def test_rows(self):
        for y,prefix in [(280,'upper_'),(269,''),(255,'lower_')]:
            for i,side in enumerate(('left','right')):self.assertEqual(typing_clip((180,y),i),prefix+side)
class TestAssets(unittest.TestCase):
    def test_every_frame(self):
        import struct
        root=Path(__file__).with_name('clips');total=0
        for skin in ('black','gray','ginger','white','chocolate'):
            folder=root/skin;data=json.loads((folder/'clips.json').read_text());self.assertEqual(len(data),12)
            for name,frames in data.items():
                b=(folder/(name+'.png')).read_bytes();self.assertEqual(b[:8],b'\x89PNG\r\n\x1a\n');w,h=struct.unpack('>II',b[16:24]);self.assertGreater(len(frames),0)
                for x,y,hx,hy,closed in frames:
                    self.assertTrue(0<=x<=w-280 and 0<=y<=h-280);self.assertIsInstance(closed,bool);total+=1
        self.assertEqual(total,600)
if __name__=='__main__':unittest.main()
