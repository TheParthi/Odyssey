from typing import Optional


def solve(p: Optional[TreeNode], q: Optional[TreeNode]) -> int:
    seen = set()
    a = p
    while a is not None:
        seen.add(a.val)
        a = a.parent
    b = q
    while b.val not in seen:
        b = b.parent
    return b.val
