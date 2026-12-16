from typing import Any, List, Optional

def solve(root: Optional[TreeNode], targetSum: int) -> bool:
    paths = []
    path = []

    def walk(node):
        if node is None:
            return
        path.append(node.val)
        if node.left is None and node.right is None:
            paths.append(path[:])
        walk(node.left)
        walk(node.right)
        path.pop()

    walk(root)
    for p in paths:
        if sum(p) == targetSum:
            return True
    return False
