from typing import Any, List, Optional

class MyHashSet:
    def __init__(self):
        self.keys = []

    def add(self, key):
        if not self.contains(key):
            self.keys.append(key)

    def remove(self, key):
        if key in self.keys:
            self.keys.remove(key)

    def contains(self, key):
        for k in self.keys:
            if k == key:
                return True
        return False

def solve(ops: List[Op]) -> List[bool]:
    s = MyHashSet()
    out = []
    for op in ops:
        if op.op == "add":
            s.add(op.a1)
        elif op.op == "remove":
            s.remove(op.a1)
        else:
            out.append(s.contains(op.a1))
    return out
