from typing import List


class SmallestInfiniteSet:
    def __init__(self):
        self.gone = set()

    def pop_smallest(self):
        x = 1
        while x in self.gone:
            x += 1
        self.gone.add(x)
        return x

    def add_back(self, num):
        self.gone.discard(num)


def solve(ops: List[Op]) -> List[int]:
    s = SmallestInfiniteSet()
    out = []
    for o in ops:
        if o.op == 'pop':
            out.append(s.pop_smallest())
        else:
            s.add_back(o.a1)
    return out
