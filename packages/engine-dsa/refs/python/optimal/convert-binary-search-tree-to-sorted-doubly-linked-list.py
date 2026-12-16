from typing import Optional


def solve(root: Optional[TreeNode]) -> Result:
    head = None
    prev = None

    def link(node):
        nonlocal head, prev
        if node is None:
            return
        link(node.left)
        if prev is None:
            head = node
        else:
            prev.right = node
            node.left = prev
        prev = node
        link(node.right)

    link(root)
    forward, backward = [], []
    if head is not None:
        head.left = prev
        prev.right = head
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
