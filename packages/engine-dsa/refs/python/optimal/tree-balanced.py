from typing import Any, List, Optional


def check(node):
    if node is None:
        return 0
    lh = check(node.left)
    if lh == -1:
        return -1
    rh = check(node.right)
    if rh == -1:
        return -1
    if abs(lh - rh) > 1:
        return -1
    return 1 + max(lh, rh)


def solve(tree: Optional[TreeNode]) -> bool:
    return check(tree) != -1
