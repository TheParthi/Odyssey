from typing import Any, List, Optional

class MyHashMap:
    def __init__(self):
        self.pairs = []

    def put(self, key, value):
        for pair in self.pairs:
            if pair[0] == key:
                pair[1] = value
                return
        self.pairs.append([key, value])

    def get(self, key):
        for pair in self.pairs:
            if pair[0] == key:
                return pair[1]
        return -1

    def remove(self, key):
        for i in range(len(self.pairs)):
            if self.pairs[i][0] == key:
                del self.pairs[i]
                return

def solve(ops: List[Op]) -> List[int]:
    m = MyHashMap()
    out = []
    for op in ops:
        if op.op == "put":
            m.put(op.a1, op.a2)
        elif op.op == "get":
            out.append(m.get(op.a1))
        else:
            m.remove(op.a1)
    return out
