from typing import Optional


def solve(root: Optional[TreeNode]) -> int:
    count = 0

    def total(node):
        nonlocal count
        if node is None:
            return 0
        below = total(node.left) + total(node.right)
        if below == node.val:
            count += 1
        return below + node.val

    total(root)
    return count
