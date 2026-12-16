from typing import Any, List, Optional

def solve(tree: Optional[TreeNode]) -> List[List[int]]:
    cells = []

    def walk(node, col, row):
        if node is None:
            return
        cells.append((col, row, node.val))
        walk(node.left, col - 1, row + 1)
        walk(node.right, col + 1, row + 1)

    walk(tree, 0, 0)
    cells.sort()
    out = []
    for i, c in enumerate(cells):
        if i == 0 or c[0] != cells[i - 1][0]:
            out.append([])
        out[-1].append(c[2])
    return out
