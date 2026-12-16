import sys
from typing import List, Optional


def solve(root: Optional[TreeNode]) -> Result:
    sys.setrecursionlimit(100000)
    order: List[TreeNode] = []

    def inorder(node):
        if node is None:
            return
        inorder(node.left)
        order.append(node)
        inorder(node.right)

    inorder(root)
    if not order:
        return Result([], [])
    for k in range(len(order)):
        order[k].left = order[k - 1] if k > 0 else None
        order[k].right = order[k + 1] if k + 1 < len(order) else None
    forward, backward = [], []
    cur, tail = order[0], None
    while cur is not None:
        forward.append(cur.val)
        tail = cur
        cur = cur.right
    while tail is not None:
        backward.append(tail.val)
        tail = tail.left
    return Result(forward, backward)
