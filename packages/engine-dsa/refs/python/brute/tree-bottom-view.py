from typing import Any, List, Optional

def solve(tree: Optional[TreeNode]) -> List[int]:
    cells = []

    def walk(node, col, row):
        if node is None:
            return
        cells.append((col, row, len(cells), node.val))
        walk(node.left, col - 1, row + 1)
        walk(node.right, col + 1, row + 1)

    walk(tree, 0, 0)
    cells.sort()
    out = []
    for i, c in enumerate(cells):
        if i == len(cells) - 1 or c[0] != cells[i + 1][0]:
            out.append(c[3])
    return out
