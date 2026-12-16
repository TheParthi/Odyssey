from typing import Any, List, Optional


def pair(a, b):
    if a is None or b is None:
        return a is b
    if a.val != b.val:
        return False
    return pair(a.left, b.right) and pair(a.right, b.left)


def solve(tree: Optional[TreeNode]) -> bool:
    return tree is None or pair(tree.left, tree.right)
