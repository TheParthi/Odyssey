import sys
from typing import Optional


def solve(root: Optional[TreeNode]) -> Result:
    sys.setrecursionlimit(10000)
    order = []

    def inorder(node):
        if node is None:
            return
        inorder(node.left)
        order.append(node)
        inorder(node.right)

    inorder(root)
    forward, backward = [], []
    if not order:
        return Result(forward, backward)
    n = len(order)
    for k in range(n):
        order[k].right = order[(k + 1) % n]
        order[k].left = order[(k + n - 1) % n]
    head = order[0]
    cur = head
    forward.append(cur.val)
    cur = cur.right
    while cur is not head:
        forward.append(cur.val)
        cur = cur.right
    cur = head.left
    for _ in range(len(forward)):
        backward.append(cur.val)
        cur = cur.left
    return Result(forward, backward)
