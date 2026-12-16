from typing import Optional


def solve(node: Optional[TreeNode]) -> Optional[int]:
    cur = node
    if cur.right is not None:
        cur = cur.right
        while cur.left is not None:
            cur = cur.left
        return cur.val
    while cur.parent is not None and cur.parent.right is cur:
        cur = cur.parent
    if cur.parent is None:
        return None
    return cur.parent.val
