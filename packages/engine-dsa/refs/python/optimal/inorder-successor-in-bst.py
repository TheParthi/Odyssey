from typing import Optional


def solve(root: Optional[TreeNode], p: int) -> Optional[int]:
    succ = None
    node = root
    while node is not None:
        if p < node.val:
            succ = node.val
            node = node.left
        else:
            node = node.right
    return succ
