import sys
from typing import Optional


def solve(root: Optional[TreeNode]) -> int:
    sys.setrecursionlimit(100000)

    def sum_at(node, depth):
        if node is None:
            return 0
        if depth == 1:
            return node.val
        return sum_at(node.left, depth - 1) + sum_at(node.right, depth - 1)

    best = 0
    best_sum = float("inf")
    d = 1
    s = sum_at(root, 1)
    while s > 0:
        if s < best_sum:
            best_sum = s
            best = d
        d += 1
        s = sum_at(root, d)
    return best
