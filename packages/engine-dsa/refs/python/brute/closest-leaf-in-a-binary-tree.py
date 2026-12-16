import sys
from typing import List, Optional


def solve(root: Optional[TreeNode], k: int) -> int:
    sys.setrecursionlimit(100000)
    leaf_paths: List[List[int]] = []
    path_k: List[int] = []

    def walk(node, path):
        nonlocal path_k
        if node is None:
            return
        here = path + [node.val]
        if node.val == k:
            path_k = here
        if node.left is None and node.right is None:
            leaf_paths.append(here)
        walk(node.left, here)
        walk(node.right, here)

    walk(root, [])
    best = -1
    best_dist = float("inf")
    for leaf in leaf_paths:
        common = 0
        while common < len(leaf) and common < len(path_k) and leaf[common] == path_k[common]:
            common += 1
        dist = len(leaf) + len(path_k) - 2 * common
        val = leaf[-1]
        if dist < best_dist or (dist == best_dist and val < best):
            best = val
            best_dist = dist
    return best
