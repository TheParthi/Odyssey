from typing import Any, List, Optional

class MyHashMap:
    def __init__(self):
        self.size = 7
        self.buckets = [[] for _ in range(self.size)]

    def put(self, key, value):
        bucket = self.buckets[key % self.size]
        for pair in bucket:
            if pair[0] == key:
                pair[1] = value
                return
        bucket.append([key, value])

    def get(self, key):
        for pair in self.buckets[key % self.size]:
            if pair[0] == key:
                return pair[1]
        return -1

    def remove(self, key):
        bucket = self.buckets[key % self.size]
        for i, pair in enumerate(bucket):
            if pair[0] == key:
                bucket.pop(i)
                return

def solve(ops: List[Op]) -> List[int]:
    m = MyHashMap()
    out = []
    for op in ops:
        if op.op == 'put':
            m.put(op.a1, op.a2)
        elif op.op == 'get':
            out.append(m.get(op.a1))
        else:
            m.remove(op.a1)
    return out
