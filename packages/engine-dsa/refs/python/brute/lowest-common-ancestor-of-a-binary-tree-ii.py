import sys
from typing import List, Optional


def solve(root: Optional[TreeNode], p: int, q: int) -> Optional[int]:
    sys.setrecursionlimit(100000)

    def path_to(node, target, path):
        if node is None:
            return False
        path.append(node.val)
        if node.val == target:
            return True
        if path_to(node.left, target, path) or path_to(node.right, target, path):
            return True
        path.pop()
        return False

    path_p: List[int] = []
    path_q: List[int] = []
    found_p = path_to(root, p, path_p)
    found_q = path_to(root, q, path_q)
    if not found_p or not found_q:
        return None
    i = 0
    while i + 1 < len(path_p) and i + 1 < len(path_q) and path_p[i + 1] == path_q[i + 1]:
        i += 1
    return path_p[i]
