from typing import List


class TimeMap:
    def __init__(self):
        self.log = []

    def set(self, key, value, time):
        self.log.append((key, time, value))

    def get(self, key, time):
        best = 0
        ans = ''
        for k, t, v in self.log:
            if k == key and t <= time and t > best:
                best = t
                ans = v
        return ans


def solve(ops: List[Op]) -> List[str]:
    tm = TimeMap()
    out = []
    for o in ops:
        if o.op == 'set':
            tm.set(o.a1, o.a2, o.a3)
        else:
            out.append(tm.get(o.a1, o.a3))
    return out
