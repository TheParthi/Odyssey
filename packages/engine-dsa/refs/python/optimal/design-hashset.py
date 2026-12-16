from typing import Any, List, Optional

class MyHashSet:
    def __init__(self):
        self.size = 5
        self.buckets = [[] for _ in range(self.size)]

    def add(self, key):
        bucket = self.buckets[key % self.size]
        if key not in bucket:
            bucket.append(key)

    def remove(self, key):
        bucket = self.buckets[key % self.size]
        if key in bucket:
            bucket.remove(key)

    def contains(self, key):
        return key in self.buckets[key % self.size]

def solve(ops: List[Op]) -> List[bool]:
    s = MyHashSet()
    out = []
    for op in ops:
        if op.op == 'add':
            s.add(op.a1)
        elif op.op == 'remove':
            s.remove(op.a1)
        else:
            out.append(s.contains(op.a1))
    return out
