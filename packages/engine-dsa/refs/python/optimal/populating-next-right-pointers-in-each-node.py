from typing import Any, List, Optional


def solve(root: Optional[TreeNode]) -> Optional[TreeNode]:
    leftmost = root
    while leftmost is not None and leftmost.left is not None:
        cur = leftmost
        while cur is not None:
            cur.left.next = cur.right
            if cur.next is not None:
                cur.right.next = cur.next.left
            cur = cur.next
        leftmost = leftmost.left
    return root
