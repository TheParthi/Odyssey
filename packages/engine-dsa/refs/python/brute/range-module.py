from typing import List


class RangeModule:
    def __init__(self):
        self.cells = set()

    def add_range(self, left, right):
        for x in range(left, right):
            self.cells.add(x)

    def remove_range(self, left, right):
        for x in range(left, right):
            self.cells.discard(x)

    def query_range(self, left, right):
        for x in range(left, right):
            if x not in self.cells:
                return False
        return True


def solve(ops: List[Op]) -> List[bool]:
    rm = RangeModule()
    out = []
    for o in ops:
        if o.op == 'add':
            rm.add_range(o.a1, o.a2)
        elif o.op == 'remove':
            rm.remove_range(o.a1, o.a2)
        else:
            out.append(rm.query_range(o.a1, o.a2))
    return out
