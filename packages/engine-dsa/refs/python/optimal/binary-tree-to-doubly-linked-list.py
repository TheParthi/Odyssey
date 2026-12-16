from typing import Any, List, Optional


def solve(root: Optional[TreeNode]) -> Result:
    head = None
    prev = None

    def convert(node):
        nonlocal head, prev
        if node is None:
            return
        convert(node.left)
        if prev is None:
            head = node
        else:
            prev.right = node
            node.left = prev
        prev = node
        convert(node.right)

    convert(root)
    forward, backward = [], []
    cur, tail = head, None
    while cur is not None:
        forward.append(cur.val)
        tail = cur
        cur = cur.right
    while tail is not None:
        backward.append(tail.val)
        tail = tail.left
    return Result(forward, backward)
