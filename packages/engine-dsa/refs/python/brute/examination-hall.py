from typing import List


class ExamRoom:
    def __init__(self, n):
        self.n = n
        self.taken = []

    def seat(self):
        best = 0
        best_dist = -1
        for c in range(self.n):
            d = float('inf')
            for q in self.taken:
                d = min(d, abs(c - q))
            if d > best_dist:
                best = c
                best_dist = d
        self.taken.append(best)
        return best

    def leave(self, p):
        self.taken = [q for q in self.taken if q != p]


def solve(n: int, ops: List[Op]) -> List[int]:
    room = ExamRoom(n)
    out = []
    for o in ops:
        if o.op == 'leave':
            room.leave(o.a1)
        else:
            out.append(room.seat())
    return out
