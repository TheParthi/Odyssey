from typing import Any, List, Optional

def solve(root: Optional[TreeNode], low: int, high: int) -> int:
    def total(node):
        if node is None:
            return 0
        if node.val < low:
            return total(node.right)
        if node.val > high:
            return total(node.left)
        return node.val + total(node.left) + total(node.right)
    return total(root)
