from typing import List


class TwoSum:
    def __init__(self):
        self.count = {}

    def add(self, number):
        self.count[number] = self.count.get(number, 0) + 1

    def find(self, value):
        for x, c in self.count.items():
            y = value - x
            if y != x and y in self.count:
                return True
            if y == x and c >= 2:
                return True
        return False


def solve(ops: List[Op]) -> List[bool]:
    sums = TwoSum()
    out = []
    for o in ops:
        if o.op == 'add':
            sums.add(o.a1)
        else:
            out.append(sums.find(o.a1))
    return out
