"""Pure Python action scheduler; no Qt or graphics dependencies."""
class Actions:
    def __init__(self): self.current='idle'; self.pending=None
    def request(self,name):
        if name=='pet': self.pending=None; self.current=name; return name
        if self.current=='pet': return None
        if self.current in ('idle','breath','blink','tail'):
            self.current=name; return name
        self.pending=name; return None
    def finish(self):
        self.current=self.pending or 'idle'; self.pending=None; return self.current
    def reset(self): self.current='idle'; self.pending=None

def typing_clip(target,side):
    row='upper_' if target[1]>277 else 'lower_' if target[1]<263 else ''
    return row+('right' if side else 'left')
