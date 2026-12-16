from typing import Optional


def solve(root: Optional[TreeNode], target: float) -> int:
    best = root.val
    node = root
    while node is not None:
        d = abs(node.val - target)
        bd = abs(best - target)
        if d < bd or (d == bd and node.val < best):
            best = node.val
        node = node.left if target < node.val else node.right
    return best
