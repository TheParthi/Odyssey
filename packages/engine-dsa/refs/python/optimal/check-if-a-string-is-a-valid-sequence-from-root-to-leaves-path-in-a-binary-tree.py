from typing import Any, List, Optional


def solve(root: Optional[TreeNode], arr: List[int]) -> bool:
    def walk(node, i):
        if node is None or node.val != arr[i]:
            return False
        if i == len(arr) - 1:
            return node.left is None and node.right is None
        return walk(node.left, i + 1) or walk(node.right, i + 1)
    return walk(root, 0)
