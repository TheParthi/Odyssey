from typing import Optional


def solve(root: Optional[TreeNode]) -> int:
    def go(n):
        if n is None:
            return 0, 0
        l, r = go(n.left), go(n.right)
        return n.val + l[1] + r[1], max(l) + max(r)
    return max(go(root))
