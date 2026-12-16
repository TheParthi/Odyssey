from typing import Any, List, Optional

def solve(tree: Optional[TreeNode], p: int, q: int) -> int:
    def path_to(node, x, path):
        if node is None:
            return False
        path.append(node)
        if node.val == x:
            return True
        if path_to(node.left, x, path) or path_to(node.right, x, path):
            return True
        path.pop()
        return False

    a, b = [], []
    path_to(tree, p, a)
    path_to(tree, q, b)
    i = 0
    while i < len(a) and i < len(b) and a[i] is b[i]:
        i += 1
    return a[i - 1].val
