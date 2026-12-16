from typing import List


class StockPrice:
    def __init__(self):
        self.price = {}
        self.latest = 0

    def update(self, timestamp, price):
        self.price[timestamp] = price
        self.latest = max(self.latest, timestamp)

    def current(self):
        return self.price[self.latest]

    def maximum(self):
        best = 0
        for p in self.price.values():
            best = max(best, p)
        return best

    def minimum(self):
        best = None
        for p in self.price.values():
            if best is None or p < best:
                best = p
        return best


def solve(ops: List[Op]) -> List[int]:
    sp = StockPrice()
    out = []
    for o in ops:
        if o.op == 'update':
            sp.update(o.a1, o.a2)
        elif o.op == 'current':
            out.append(sp.current())
        elif o.op == 'maximum':
            out.append(sp.maximum())
        else:
            out.append(sp.minimum())
    return out
