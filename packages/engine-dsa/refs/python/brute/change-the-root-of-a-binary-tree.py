from collections import deque
from typing import List, Optional


def solve(root: Optional[TreeNode], leaf: Optional[TreeNode]) -> List[List[Optional[int]]]:
    path = []
    node = leaf
    while node is not None:
        path.append(node)
        node = node.parent
    for k in range(len(path) - 1):
        node = path[k]
        if path[k + 1].left is node:
            path[k + 1].left = None
        else:
            path[k + 1].right = None
        if node.left is not None:
            node.right = node.left
        node.left = path[k + 1]
        node.parent = None if k == 0 else path[k - 1]
    root.parent = path[-2] if len(path) >= 2 else None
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
