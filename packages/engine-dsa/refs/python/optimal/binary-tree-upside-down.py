from typing import Optional


def solve(root: Optional[TreeNode]) -> Optional[TreeNode]:
    cur, prev, prev_right = root, None, None
    while cur is not None:
        nxt, keep = cur.left, cur.right
        cur.left = prev_right
        cur.right = prev
        prev_right = keep
        prev = cur
        cur = nxt
    return prev
