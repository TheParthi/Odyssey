from typing import Any, List, Optional


def solve(root: Optional[TreeNode]) -> float:
    best = 0.0

    def dfs(node):
        nonlocal best
        if node is None:
            return (0, 0)
        left = dfs(node.left)
        right = dfs(node.right)
        s = left[0] + right[0] + node.val
        c = left[1] + right[1] + 1
        best = max(best, s / c)
        return (s, c)

    dfs(root)
    return best
