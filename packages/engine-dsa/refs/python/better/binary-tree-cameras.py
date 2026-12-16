from typing import Any, List, Optional

def solve(root: Optional[TreeNode]) -> int:
    def count(t):
        return 0 if t is None else 1 + count(t.left) + count(t.right)
    NONE = count(root) + 1

    def dp(node):
        if node is None:
            return [NONE, 0, 0]
        l = dp(node.left)
        r = dp(node.right)
        cam = 1 + min(l) + min(r)
        seen = min(l[0] + min(r[0], r[1]), r[0] + min(l[0], l[1]))
        open_ = l[1] + r[1]
        return [cam, seen, open_]

    top = dp(root)
    return min(top[0], top[1])
