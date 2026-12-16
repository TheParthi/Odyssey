from collections import deque
from typing import Any, List, Optional


def solve(root: Optional[TreeNode], leaf: Optional[TreeNode]) -> List[List[Optional[int]]]:
    cur = leaf
    below = None
    while cur is not root:
        up = cur.parent
        if up.left is cur:
            up.left = None
        else:
            up.right = None
        if cur.left is not None:
            cur.right = cur.left
        cur.left = up
        cur.parent = below
        below = cur
        cur = up
    root.parent = below
    v = lambda t: None if t is None else t.val
    out = []
    queue = deque([leaf])
    while queue:
        n = queue.popleft()
        out.append([n.val, v(n.left), v(n.right), v(n.parent)])
        if n.left is not None:
            queue.append(n.left)
        if n.right is not None:
            queue.append(n.right)
    return out
