from typing import Any, List, Optional


def solve(root: Optional[TreeNode], k: int) -> str:
    node = root
    pos = k
    while node.len != 0:
        left_size = 0
        if node.left is not None:
            left_size = len(node.left.val) if node.left.len == 0 else node.left.len
        if pos <= left_size:
            node = node.left
        else:
            pos -= left_size
            node = node.right
    return node.val[pos - 1]
