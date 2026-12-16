from typing import Optional


def solve(root: Optional[TreeNode]) -> int:
    cams = 0

    def go(n):
        nonlocal cams
        if n is None:
            return 2
        l, r = go(n.left), go(n.right)
        if l == 0 or r == 0:
            cams += 1
            return 1
        return 2 if l == 1 or r == 1 else 0

    return cams + 1 if go(root) == 0 else cams
