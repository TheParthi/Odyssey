from typing import Any, List, Optional


def solve(root: Optional[TreeNode]) -> int:
    best = root.val

    def walk(node, path_sum, great):
        nonlocal best
        if great > best:
            best = great
        if node.left is not None:
            walk(node.left, path_sum + node.left.val, great + path_sum + node.left.val)
        if node.right is not None:
            walk(node.right, path_sum + node.right.val, great + path_sum + node.right.val)

    walk(root, root.val, root.val)
    return best
