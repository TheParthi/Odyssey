from typing import Any, List, Optional


def solve(tree: Optional[TreeNode]) -> int:
    if tree is None:
        return 0
    return 1 + max(solve(tree.left), solve(tree.right))
