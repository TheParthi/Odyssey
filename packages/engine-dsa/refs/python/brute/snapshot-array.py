from typing import List


class SnapshotArray:
    def __init__(self, length):
        self.cur = [0] * length
        self.snaps = []

    def set(self, index, val):
        self.cur[index] = val

    def snap(self):
        self.snaps.append(list(self.cur))
        return len(self.snaps) - 1

    def get(self, index, snap_id):
        return self.snaps[snap_id][index]


def solve(length: int, ops: List[Op]) -> List[int]:
    arr = SnapshotArray(length)
    out = []
    for o in ops:
        if o.op == 'set':
            arr.set(o.a1, o.a2)
        elif o.op == 'snap':
            out.append(arr.snap())
        else:
            out.append(arr.get(o.a1, o.a2))
    return out
