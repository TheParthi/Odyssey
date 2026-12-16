from typing import List, Optional


class NumMatrix:
    def __init__(self, matrix):
        self.m = len(matrix)
        self.n = len(matrix[0])
        self.vals = [[0] * self.n for _ in range(self.m)]
        self.tree = [[0] * (self.n + 1) for _ in range(self.m + 1)]
        for r in range(self.m):
            for c in range(self.n):
                self.update(r, c, matrix[r][c])

    def update(self, row, col, val):
        delta = val - self.vals[row][col]
        self.vals[row][col] = val
        i = row + 1
        while i <= self.m:
            j = col + 1
            tr = self.tree[i]
            while j <= self.n:
                tr[j] += delta
                j += j & -j
            i += i & -i

    def prefix(self, rows, cols):
        t = 0
        i = rows
        while i > 0:
            j = cols
            tr = self.tree[i]
            while j > 0:
                t += tr[j]
                j -= j & -j
            i -= i & -i
        return t

    def sum_region(self, r1, c1, r2, c2):
        return self.prefix(r2 + 1, c2 + 1) - self.prefix(r1, c2 + 1) - self.prefix(r2 + 1, c1) + self.prefix(r1, c1)


def solve(matrix: List[List[int]], ops: List[Op]) -> List[Optional[int]]:
    g = NumMatrix(matrix)
    out = []
    for o in ops:
        if o.op == 'update':
            g.update(o.a1, o.a2, o.a3)
            out.append(None)
        else:
            out.append(g.sum_region(o.a1, o.a2, o.a3, o.a4))
    return out
