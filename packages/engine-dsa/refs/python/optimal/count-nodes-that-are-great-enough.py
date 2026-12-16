from typing import Optional


def solve(root: Optional[TreeNode], k: int) -> int:
    count = 0

    def smallest(node):
        nonlocal count
        if node is None:
            return []
        keep = sorted(smallest(node.left) + smallest(node.right) + [node.val])[:k]
        if len(keep) == k and keep[k - 1] < node.val:
            count += 1
        return keep

    smallest(root)
    return count
