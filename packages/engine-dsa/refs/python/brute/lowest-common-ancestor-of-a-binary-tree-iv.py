import sys
from typing import List, Optional


def solve(root: Optional[TreeNode], nodes: List[int]) -> int:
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

    common = None
    for target in nodes:
        path: List[int] = []
        path_to(root, target, path)
        if common is None:
            common = path
        else:
            k = 0
            while k < len(common) and k < len(path) and common[k] == path[k]:
                k += 1
            common = common[:k]
    return common[-1]
