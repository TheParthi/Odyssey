from typing import Any, List, Optional


def solve(root: Optional[TreeNode], k: int) -> str:
    def text(node):
        if node is None:
            return ''
        if node.len == 0:
            return node.val
        return text(node.left) + text(node.right)

    whole = text(root)
    return whole[k - 1]
