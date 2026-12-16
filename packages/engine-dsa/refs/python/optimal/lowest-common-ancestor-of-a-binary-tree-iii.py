from typing import Any, List, Optional


def solve(p: Optional[TreeNode], q: Optional[TreeNode]) -> int:
    a, b = p, q
    while a is not b:
        a = q if a.parent is None else a.parent
        b = p if b.parent is None else b.parent
    return a.val
