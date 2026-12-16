from typing import Any, List, Optional


class RowPrefixGrid:
    def __init__(self, matrix):
        self.cells = [list(row) for row in matrix]
        self.pre = [[0] * (len(row) + 1) for row in self.cells]
        for r in range(len(self.cells)):
            self._rebuild(r, 0)

    def _rebuild(self, r, start):
        for c in range(start, len(self.cells[r])):
            self.pre[r][c + 1] = self.pre[r][c] + self.cells[r][c]

    def update(self, row, col, val):
        self.cells[row][col] = val
        self._rebuild(row, col)

    def sumRegion(self, row1, col1, row2, col2):
        total = 0
        for r in range(row1, row2 + 1):
            total += self.pre[r][col2 + 1] - self.pre[r][col1]
        return total


def solve(matrix: List[List[int]], ops: List[Op]) -> List[Optional[int]]:
    grid = RowPrefixGrid(matrix)
    out = []
    for o in ops:
        if o.op == 'update':
            grid.update(o.a1, o.a2, o.a3)
            out.append(None)
        else:
            out.append(grid.sumRegion(o.a1, o.a2, o.a3, o.a4))
    return out
