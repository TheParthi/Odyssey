from typing import Any, List, Optional

def solve(root: Optional[TreeNode], targetSum: int) -> List[List[int]]:
    all_paths = []
    path = []

    def walk(node):
        if node is None:
            return
        path.append(node.val)
        if node.left is None and node.right is None:
            all_paths.append(path[:])
        walk(node.left)
        walk(node.right)
        path.pop()

    walk(root)
    return [p for p in all_paths if sum(p) == targetSum]
