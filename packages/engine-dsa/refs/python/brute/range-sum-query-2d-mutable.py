from typing import Any, List, Optional


class BruteGrid:
    def __init__(self, matrix):
        self.cells = [list(row) for row in matrix]

    def update(self, row, col, val):
        self.cells[row][col] = val

    def sumRegion(self, row1, col1, row2, col2):
        total = 0
        for r in range(row1, row2 + 1):
            for c in range(col1, col2 + 1):
                total += self.cells[r][c]
        return total


def solve(matrix: List[List[int]], ops: List[Op]) -> List[Optional[int]]:
    grid = BruteGrid(matrix)
    out = []
    for o in ops:
        if o.op == 'update':
            grid.update(o.a1, o.a2, o.a3)
            out.append(None)
        else:
            out.append(grid.sumRegion(o.a1, o.a2, o.a3, o.a4))
    return out
