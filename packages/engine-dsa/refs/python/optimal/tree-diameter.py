from typing import Any, List, Optional


def solve(tree: Optional[TreeNode]) -> int:
    best = 0

    def height(node):
        nonlocal best
        if node is None:
            return 0
        lh, rh = height(node.left), height(node.right)
        best = max(best, lh + rh)
        return 1 + max(lh, rh)

    height(tree)
    return best
