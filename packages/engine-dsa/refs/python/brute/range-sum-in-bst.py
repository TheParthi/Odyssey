from typing import Any, List, Optional


def solve(root: Optional[TreeNode], low: int, high: int) -> int:
    total = 0

    def visit(node):
        nonlocal total
        if node is None:
            return
        if low <= node.val <= high:
            total += node.val
        visit(node.left)
        visit(node.right)

    visit(root)
    return total
