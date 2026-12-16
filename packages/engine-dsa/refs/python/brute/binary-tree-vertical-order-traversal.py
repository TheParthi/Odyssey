import sys
from typing import List, Optional


def solve(root: Optional[TreeNode]) -> List[List[int]]:
    sys.setrecursionlimit(100000)
    cells = []

    def walk(node, row, col):
        if node is None:
            return
        cells.append((col, row, len(cells), node.val))
        walk(node.left, row + 1, col - 1)
        walk(node.right, row + 1, col + 1)

    walk(root, 0, 0)
    cells.sort()
    out = []
    last = None
    for cell in cells:
        if cell[0] != last:
            out.append([])
            last = cell[0]
        out[-1].append(cell[3])
    return out
