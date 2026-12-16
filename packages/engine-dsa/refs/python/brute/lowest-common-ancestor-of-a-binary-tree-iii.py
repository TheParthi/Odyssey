from typing import Optional


def solve(p: Optional[TreeNode], q: Optional[TreeNode]) -> int:
    b = q
    while b is not None:
        a = p
        while a is not None:
            if a is b:
                return a.val
            a = a.parent
        b = b.parent
    return -1
