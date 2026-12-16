from typing import Optional


def solve(root: Optional[TreeNode]) -> bool:
    sums = []

    def total(node):
        if node is None:
            return 0
        s = node.val + total(node.left) + total(node.right)
        sums.append(s)
        return s

    whole = total(root)
    sums.pop()
    if whole % 2 != 0:
        return False
    return whole // 2 in sums
