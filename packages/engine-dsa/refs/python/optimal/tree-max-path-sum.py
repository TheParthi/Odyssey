from typing import Any, List, Optional


def solve(tree: Optional[TreeNode]) -> int:
    best = float('-inf')

    def gain(node):
        nonlocal best
        if node is None:
            return 0
        left = max(0, gain(node.left))
        right = max(0, gain(node.right))
        best = max(best, node.val + left + right)
        return node.val + max(left, right)

    gain(tree)
    return best
