from typing import Any, List, Optional


def solve(root: Optional[TreeNode], arr: List[int]) -> bool:
    paths = []

    def collect(node, path):
        if node is None:
            return
        path.append(node.val)
        if node.left is None and node.right is None:
            paths.append(list(path))
        collect(node.left, path)
        collect(node.right, path)
        path.pop()

    collect(root, [])
    for p in paths:
        if p == arr:
            return True
    return False
