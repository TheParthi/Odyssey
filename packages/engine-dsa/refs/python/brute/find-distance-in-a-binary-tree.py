import sys
from typing import List, Optional


def solve(root: Optional[TreeNode], p: int, q: int) -> int:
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
    path_to(root, p, path_p)
    path_to(root, q, path_q)
    shared = 0
    while shared < len(path_p) and shared < len(path_q) and path_p[shared] == path_q[shared]:
        shared += 1
    return len(path_p) + len(path_q) - 2 * shared
