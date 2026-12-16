from typing import Any, List, Optional


def solve(p: Optional[TreeNode], q: Optional[TreeNode]) -> bool:
    if p is None or q is None:
        return p is q
    if p.val != q.val:
        return False
    return solve(p.left, q.left) and solve(p.right, q.right)
